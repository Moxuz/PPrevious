FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5004

ENV JWT_SECRET=your-secret-key

CMD ["node", "server.js"] 