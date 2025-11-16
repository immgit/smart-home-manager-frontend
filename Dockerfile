# Frontend Dockerfile - Multi-stage build for Next.js

# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Accept build argument for backend URL (used by API routes on server-side)
# This is the internal GKE backend IP (private, accessible via VPC Connector)
ARG BACKEND_URL=http://10.128.0.13
ENV BACKEND_URL=$BACKEND_URL

# NEXT_PUBLIC_API_URL is no longer needed - we use relative URLs
# All /api/* requests go to Next.js API routes which proxy to backend

# Set environment variables for build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Build Next.js application
# This will create .next/standalone and .next/static
RUN npm run build

# Stage 3: Runner (standalone output)
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone output
# Next.js standalone creates .next/standalone with server.js and node_modules
# The structure depends on the package.json name, but server.js is always at the root of standalone
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

# Copy static files to .next/static (relative to where server.js is located)
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy public folder (for static assets)
#COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start the application
# server.js is created by Next.js standalone build in the root
CMD ["node", "server.js"]
