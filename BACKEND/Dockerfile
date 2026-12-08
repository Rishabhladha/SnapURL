FROM node:22-alpine

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source
COPY app.js ./
COPY src ./src

# Run as non-root user
USER node

EXPOSE 3000

CMD ["npm", "start"]
