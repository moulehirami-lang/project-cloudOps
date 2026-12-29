# ─────────────────────────────────────────────
# Stage 1 : builder
# ─────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Dépendances d'abord (cache Docker)
COPY package*.json ./
RUN npm ci

# Code source + schéma Prisma
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# Générer le client Prisma puis compiler TypeScript
RUN npx prisma generate
RUN npm run build

# ─────────────────────────────────────────────
# Stage 2 : image de production (légère)
# ─────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Dépendances, avec ts-node pour le seed
COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY tsconfig.json ./

# Récupérer le build et le client Prisma depuis le builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Schéma Prisma et migrations (nécessaires pour migrate deploy)
COPY prisma ./prisma

EXPOSE 4000

CMD ["node", "dist/main.js"]
