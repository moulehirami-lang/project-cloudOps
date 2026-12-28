# ─────────────────────────────────────────────
# Stage 1 : builder
# ─────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Dépendances d'abord (cache Docker)
COPY package*.json ./
RUN npm ci

# Code source
COPY . .

# Build Next.js (output: standalone configuré dans next.config.ts)
RUN npm run build

# ─────────────────────────────────────────────
# Stage 2 : image de production (légère)
# ─────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Next.js standalone embarque tout le nécessaire
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]
