# Multi-stage Dockerfile for AI-OJAS Full-Stack Application
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/website/package*.json ./
RUN npm ci
COPY frontend/website/ ./
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app

# Install production dependencies for backend
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend assets from builder stage
COPY --from=frontend-builder /app/frontend/dist ./frontend/website/dist

# Create uploads directory
RUN mkdir -p uploads

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "backend/src/index.js"]

