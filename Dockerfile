# syntax=docker/dockerfile:1

# Multi-architecture Dockerfile for linux/amd64 and linux/arm64
FROM --platform=$TARGETPLATFORM node:20-alpine AS base

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S appuser && \
    adduser -S appuser -u 1001

WORKDIR /app

# Copy dependency files first for layer caching
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev && npm cache clean --force

# Copy application source
COPY migrations/ ./migrations/
COPY src/ ./src/

# Switch to non-root user
USER appuser

# Expose application port
EXPOSE 3000

# Use dumb-init to handle PID 1 and forward signals
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "src/index.js"]
