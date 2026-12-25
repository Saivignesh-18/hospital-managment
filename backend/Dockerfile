# ---- build ----
FROM node:20-alpine AS build
# Prisma needs openssl + libc6-compat on Alpine
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- runtime ----
FROM node:20-alpine AS runtime
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY prisma ./prisma
RUN npx prisma generate
COPY --from=build /app/dist ./dist
# src + tsconfig kept so the TS seed (npx tsx prisma/seed.ts) can run at startup
COPY tsconfig.json ./
COPY src ./src
EXPOSE 4000
# entry differs per service via compose command override
CMD ["node", "dist/server.js"]
