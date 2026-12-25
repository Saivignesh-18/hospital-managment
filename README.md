# Life Care — Multi-Tenant Hospital Management SaaS

A production-style, full-stack multi-tenant hospital management platform. Three isolated hospital tenants share one application: **Apollo**, **Yashoda**, **Kamineni**.

## Stack

| Layer      | Tech                                              |
| ---------- | ------------------------------------------------- |
| Frontend   | React + TypeScript + Vite + Tailwind + Recharts   |
| Backend    | Node.js + Express + TypeScript                     |
| Database   | PostgreSQL + Prisma ORM                            |
| Auth       | JWT (access + refresh) + Sessions + bcrypt + RBAC |
| Infra      | Redis, BullMQ, Socket.IO, Webhooks, Docker        |
| Realtime   | Socket.IO (tenant/user rooms)                     |
| Chatbot    | Rule-based hospital support assistant             |

## Architecture

```
React UI (light/dark)
   -> Cloudflare -> Reverse Proxy
   -> Node/Express API
        middleware: cors -> requestId -> logging -> rateLimit -> auth -> tenant -> rbac -> validation
        router -> controller -> service -> repository -> Prisma -> PostgreSQL
   -> Redis (cache, rate limit, BullMQ)
   -> BullMQ -> Worker (email, webhook, reports, notifications)
   -> Socket.IO (realtime)
   -> Object storage (documents)
```

## Quick start (Docker)

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api/v1
- Health: http://localhost:4000/health

## Local dev (without Docker)

```bash
# 1. start postgres + redis (docker compose up postgres redis)
# 2. backend
cd backend
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
# 3. frontend
cd frontend
npm install
npm run dev
# 4. worker
cd backend
npm run worker
```

## Demo accounts (after seeding)

Password for all demo users: `Password123!`

| Tenant   | Email                       | Role           |
| -------- | --------------------------- | -------------- |
| Apollo   | admin@apollo.lifecare.dev   | HOSPITAL_ADMIN |
| Apollo   | doctor@apollo.lifecare.dev  | DOCTOR         |
| Yashoda  | admin@yashoda.lifecare.dev  | HOSPITAL_ADMIN |
| Kamineni | admin@kamineni.lifecare.dev | HOSPITAL_ADMIN |

## Prisma cheatsheet

```
npx prisma studio        # visual DB UI
npx prisma migrate dev   # create/apply migrations
npx prisma generate      # generate client
npx prisma validate      # check schema
```

## Multi-tenancy guarantee

Every tenant-owned row carries `tenantId`. The tenant is derived from the authenticated
user/session server-side — never trusted from the client. Cross-tenant access returns 404.

## Postman

Import `postman/LifeCare.postman_collection.json` and `postman/LifeCare.postman_environment.json`.
