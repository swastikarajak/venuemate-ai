# ==============================================================================
# Multi-Stage Dockerfile for VenueMate AI Frontend (React 19 + TypeScript + Vite)
# ==============================================================================

# Stage 1: Build the static bundle
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package descriptors for cached layer installation
COPY package*.json ./

# Clean installation of dependencies
RUN npm ci

# Copy application source
COPY . .

# Build production assets (TypeScript validation + Vite bundle)
RUN npm run build

# Stage 2: Serve with lightweight Nginx Alpine
FROM nginx:1.27-alpine

# Remove default nginx distribution files
RUN rm -rf /usr/share/nginx/html/*

# Copy compiled SPA bundle from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy optimized Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose HTTP port
EXPOSE 80

# Healthcheck probe
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:80/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
