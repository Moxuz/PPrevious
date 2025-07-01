const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');


const app = express();

// Middleware
app.use(express.json());
app.use(cors({
    origin: ['http://localhost:7000','http://localhost', 'http://localhost:80', 'http://localhost:8000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

/*app.use(cors({
    origin: ['http://localhost', 'http://localhost:80'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    credentials: true
}));*/

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: err.message
    });
});

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    console.log('Headers:', req.headers);
    console.log('Body:', req.body);
    next();
});

// MongoDB connection with error handling
const connectWithRetry = () => {
    console.log('Attempting to connect to MongoDB...');
    console.log('MongoDB URI:', process.env.MONGO_URI);
    
    mongoose.connect(process.env.MONGO_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        serverSelectionTimeoutMS: 30000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 30000,
        retryWrites: true,
        w: 'majority',
        maxPoolSize: 10,
        family: 4  // Force IPv4
    })
    .then(() => {
        console.log('Client Service MongoDB connected successfully');
    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
        console.log('Retrying in 5 seconds...');
        setTimeout(connectWithRetry, 5000);
    });
};

// Handle MongoDB connection events
mongoose.connection.on('connected', () => {
    console.log('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
    console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('Mongoose disconnected from MongoDB');
    // Try to reconnect
    setTimeout(connectWithRetry, 5000);
});

// Start the connection process
connectWithRetry();

// Client Schema
const clientSchema = new mongoose.Schema({
    client_name: { type: String, required: true },
    client_id: { type: String, required: true, unique: true },
    client_secret: { type: String, required: true },
    redirect_uris: [{ type: String, required: true }],
    application_type: { type: String, required: true },
    contact_email: { type: String, required: true },
    created_by: { type: String, required: true },
    created_at: { type: Date, default: Date.now }
});

// Authorization Code Schema
const authCodeSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    client_id: { type: String, required: true },
    user_id: { type: String, required: true },
    redirect_uri: { type: String, required: true },
    scope: { type: String, required: true },
    expires_at: { type: Date, required: true },
    created_at: { type: Date, default: Date.now }
});

const Client = mongoose.model('Client', clientSchema);
const AuthCode = mongoose.model('AuthCode', authCodeSchema);

// Auth Middleware
const authenticateJWT = (req, res, next) => {
    console.log('Authenticating request...');
    const authHeader = req.headers.authorization;
    console.log('Authorization header:', authHeader);

    if (!authHeader) {
        console.log('No authorization header found');
        return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        console.log('No token found in authorization header');
        return res.status(401).json({ message: 'Invalid token format' });
    }

    console.log('Verifying token...');
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            console.error('Token verification failed:', err.message);
            return res.status(401).json({ 
                message: 'Invalid token',
                error: err.message 
            });
        }
        console.log('Token verified successfully for user:', decoded.sub);
        req.user = decoded;
        next();
    });
};

// Generate client credentials
const generateClientCredentials = () => {
    const clientId = crypto.randomBytes(16).toString('hex');
    const clientSecret = crypto.randomBytes(32).toString('hex');
    return { clientId, clientSecret };
};

// Generate authorization code
const generateAuthCode = () => {
    return crypto.randomBytes(32).toString('hex');
};

// OAuth Endpoints
app.get('/authorize', async (req, res) => {
    try {
        const { client_id, redirect_uri, response_type, scope, state } = req.query;
        
        // Validate required parameters
        if (!client_id || !redirect_uri || !response_type || !scope || !state) {
            return res.status(400).json({ 
                error: 'invalid_request',
                error_description: 'Missing required parameters'
            });
        }

        // Validate client
        const client = await Client.findOne({ client_id });
        if (!client) {
            return res.status(400).json({ 
                error: 'invalid_client',
                error_description: 'Client not found'
            });
        }

        // Validate redirect URI
        if (!client.redirect_uris.includes(redirect_uri)) {
            return res.status(400).json({ 
                error: 'invalid_request',
                error_description: 'Invalid redirect URI'
            });
        }

        // If user is not authenticated, redirect to login
        if (!req.headers.authorization) {
            return res.redirect(`/login?${new URLSearchParams(req.query).toString()}`);
        }

        // Generate authorization code
        const code = generateAuthCode();
        const authCode = new AuthCode({
            code,
            client_id,
            user_id: req.user.sub,
            redirect_uri,
            scope,
            expires_at: new Date(Date.now() + 600000) // 10 minutes
        });

        await authCode.save();

        // Redirect with authorization code
        const redirectUrl = new URL(redirect_uri);
        redirectUrl.searchParams.append('code', code);
        redirectUrl.searchParams.append('state', state);
        
        res.redirect(redirectUrl.toString());
    } catch (err) {
        console.error('Authorization error:', err);
        res.status(500).json({ 
            error: 'server_error',
            error_description: 'Internal server error'
        });
    }
});

app.post('/token', async (req, res) => {
    try {
        const { grant_type, code, redirect_uri, client_id, client_secret } = req.body;

        // Validate grant type
        if (grant_type !== 'authorization_code') {
            return res.status(400).json({ 
                error: 'unsupported_grant_type',
                error_description: 'Only authorization_code grant type is supported'
            });
        }

        // Validate client credentials
        const client = await Client.findOne({ 
            client_id,
            client_secret
        });

        if (!client) {
            return res.status(401).json({ 
                error: 'invalid_client',
                error_description: 'Invalid client credentials'
            });
        }

        // Validate authorization code
        const authCode = await AuthCode.findOne({ 
            code,
            client_id,
            redirect_uri
        });

        if (!authCode) {
            return res.status(400).json({ 
                error: 'invalid_grant',
                error_description: 'Invalid authorization code'
            });
        }

        // Check if code is expired
        if (authCode.expires_at < new Date()) {
            await AuthCode.deleteOne({ _id: authCode._id });
            return res.status(400).json({ 
                error: 'invalid_grant',
                error_description: 'Authorization code expired'
            });
        }

        // Generate access token
        const token = jwt.sign(
            { 
                sub: authCode.user_id,
                client_id: authCode.client_id,
                scope: authCode.scope
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Delete used authorization code
        await AuthCode.deleteOne({ _id: authCode._id });

        res.json({
            access_token: token,
            token_type: 'Bearer',
            expires_in: 3600,
            scope: authCode.scope
        });
    } catch (err) {
        console.error('Token error:', err);
        res.status(500).json({ 
            error: 'server_error',
            error_description: 'Internal server error'
        });
    }
});

// Client Management Routes
app.post('/register', authenticateJWT, async (req, res) => {
    try {
        console.log('Received registration request:', req.body);
        const { client_name, redirect_uris, application_type, contact_email } = req.body;
        
        // Validate required fields
        if (!client_name || !redirect_uris || !application_type || !contact_email) {
            console.log('Missing required fields:', { client_name, redirect_uris, application_type, contact_email });
            return res.status(400).json({ 
                error: 'All fields are required',
                missing_fields: {
                    client_name: !client_name,
                    redirect_uris: !redirect_uris,
                    application_type: !application_type,
                    contact_email: !contact_email
                }
            });
        }

        // Generate client credentials
        const { clientId, clientSecret } = generateClientCredentials();
        console.log('Generated client credentials:', { clientId });

        // Create new client
        const client = new Client({
            client_name,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uris: Array.isArray(redirect_uris) ? redirect_uris : [redirect_uris],
            application_type,
            contact_email,
            created_by: req.user.sub
        });

        await client.save();
        console.log('Client saved successfully:', { clientId });

        // Return client credentials
        res.status(201).json({
            client_id: clientId,
            client_secret: clientSecret,
            message: 'Client registered successfully'
        });
    } catch (err) {
        console.error('Client registration error:', err);
        if (err.code === 11000) {
            return res.status(409).json({ 
                error: 'Client ID already exists',
                message: 'Please try again'
            });
        }
        res.status(500).json({ 
            error: 'Failed to register client',
            message: err.message
        });
    }
});

// Get client details (for authorized users)
app.get('/:clientId', authenticateJWT, async (req, res) => {
    try {
        const client = await Client.findOne({ 
            client_id: req.params.clientId,
            created_by: req.user.sub
        });

        if (!client) {
            return res.status(404).json({ error: 'Client not found' });
        }

        // Don't send client_secret in response
        const clientData = client.toObject();
        delete clientData.client_secret;

        res.json(clientData);
    } catch (err) {
        console.error('Error fetching client:', err);
        res.status(500).json({ error: 'Failed to fetch client details' });
    }
});

// List clients (for authorized users)
app.get('/', authenticateJWT, async (req, res) => {
    try {
        const clients = await Client.find({ created_by: req.user.sub })
            .select('-client_secret');
        res.json(clients);
    } catch (err) {
        console.error('Error listing clients:', err);
        res.status(500).json({ error: 'Failed to list clients' });
    }
});

const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`Client Service running on port ${PORT}`)); 