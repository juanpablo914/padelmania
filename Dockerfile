### Multi-stage Dockerfile
FROM node:24-slim AS builder
WORKDIR /app

# Copy package manifest and install deps (including dev deps for build)
COPY package.json package-lock.json* ./
RUN npm install --force

# Copy sources and build
COPY . .
RUN npm run build

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy production files
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server

EXPOSE 3000
CMD ["node", "server/index.js"]
