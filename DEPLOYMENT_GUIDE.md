# Deployment Guide — Imran Studio

## Overview

Imran Studio is a Next.js 16 application with a SQLite database. It can be deployed to any platform that supports Node.js (Vercel, Railway, Render, Docker, etc.).

## Prerequisites

- Node.js 18 or higher
- npm or yarn
- A strong `AUTH_JWT_SECRET` (minimum 32 random characters)

## Required Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `AUTH_JWT_SECRET` | Yes | Secret key for JWT session signing | — |
| `BCRYPT_SALT_ROUNDS` | No | Password hashing cost factor | `10` |
| `NODE_ENV` | No | Set to `production` in production | `development` |

## Build & Deploy

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Environment Variables

Create a `.env` file (not committed to version control):

```env
AUTH_JWT_SECRET=your-32-character-random-secret-here
NODE_ENV=production
```

### 3. Build the Application

```bash
npm run build
```

This generates a production-ready build in the `.next` directory.

### 4. Start the Server

```bash
npm start
```

The application will be available at `http://localhost:3000`.

## Deployment Platforms

### Vercel

1. Connect your GitHub repository to Vercel.
2. Add environment variables in the Vercel dashboard.
3. Deploy on every push to the main branch.
4. The build command is `npm run build`, start command is `npm start`.

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t imran-studio .
docker run -p 3000:3000 -e AUTH_JWT_SECRET=your-secret imran-studio
```

## Database

The application uses SQLite (`prisma/dev.db`). The database is created automatically on first startup.

**Important:** For production, configure automated backups of the database file (see `DATABASE_BACKUP_GUIDE.md`).

## Security Checklist

- [ ] `AUTH_JWT_SECRET` is set to a strong random value
- [ ] `NODE_ENV=production` (enables secure cookies)
- [ ] Database backups are scheduled
- [ ] HTTPS is enabled (handled by your hosting platform)
- [ ] Default admin password is changed after first login
