FROM node:16-alpine

WORKDIR /app

# Copy package.json files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application code
COPY server.js ./

EXPOSE 3000

CMD ["node", "server.js"] 