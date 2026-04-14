FROM node:18-alpine

WORKDIR /app

COPY backend/package*.json ./

RUN npm ci --only=production

COPY backend/ ./

# Create uploads directory
RUN mkdir -p uploads/contracts

# Expose port
EXPOSE 3000

# Start server
CMD ["node", "server.js"]