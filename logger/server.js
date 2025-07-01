// Simple HTTP server using built-in Node.js modules
const http = require('http');
const winston = require('winston');
const { Kafka } = require('kafkajs');

// Configuration from environment variables
const PORT = process.env.PORT || 3000;
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'kafka:9092';
const KAFKA_TOPIC = process.env.KAFKA_TOPIC || 'kong-logs';

// Configure Winston Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    // Console logging
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ level, message, timestamp, ...rest }) => {
          return `${timestamp} ${level.toUpperCase()}: ${message} ${Object.keys(rest).length ? JSON.stringify(rest) : ''}`;
        })
      )
    })
  ]
});

// Configure Kafka client
const kafka = new Kafka({
  clientId: 'kong-logger',
  brokers: [KAFKA_BROKER],
  // Add legacy partitioner to remove warning
  createPartitioner: Kafka.defaultPartitioner
});

const producer = kafka.producer();

// Create HTTP server
const server = http.createServer((req, res) => {
  logger.info(`Received request: ${req.method} ${req.url}`);
  
  // Handle only POST requests to /logs
  if (req.method === 'POST' && req.url === '/logs') {
    let body = '';
    
    // Collect request body
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    
    // Process the complete request
    req.on('end', async () => {
      try {
        const timestamp = new Date().toISOString();
        let logData;
        
        try {
          logData = JSON.parse(body);
          logger.info('Received log data', { data: logData });
        } catch (e) {
          logger.warn('Failed to parse JSON', { raw: body, error: e.message });
          logData = { raw: body };
        }
        
        // Send to Kafka
        try {
          await producer.send({
            topic: KAFKA_TOPIC,
            messages: [{
              key: `kong-log-${Date.now()}`,
              value: JSON.stringify({
                timestamp,
                ...logData
              })
            }]
          });
          logger.info(`Log forwarded to Kafka topic: ${KAFKA_TOPIC}`);
        } catch (kafkaError) {
          logger.error('Kafka logging error', { error: kafkaError.message });
        }
        
        // Return success response
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (error) {
        logger.error('Error processing log', { error: error.message });
        
        // Return success even on error to prevent Kong from retrying
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: false, 
          error: error.message 
        }));
      }
    });
  } 
  // Health check endpoint
  else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'healthy' }));
  } 
  // Handle all other requests
  else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

// Start the application
async function start() {
  try {
    // Connect to Kafka
    await producer.connect();
    logger.info(`Connected to Kafka broker: ${KAFKA_BROKER}`);
    
    // Start server
    server.listen(PORT, () => {
      logger.info(`Logger service listening on port ${PORT}`);
      logger.info(`Forwarding logs to Kafka topic: ${KAFKA_TOPIC}`);
    });
    
    // Handle graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM signal received. Closing HTTP server...');
      server.close();
      await producer.disconnect();
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
}

// Start the server
start(); 