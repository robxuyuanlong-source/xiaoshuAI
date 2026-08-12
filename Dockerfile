# syntax=docker/dockerfile:1

# Node 22 provides the built-in node:sqlite module used by the application.
FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV HOSTNAME=0.0.0.0 \
    LEARNING_SYSTEM_DATABASE_PATH=/app/data/app.db \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    PORT=3000

# The standalone output already contains the traced runtime dependencies and
# static assets prepared by scripts/prepare-standalone.mjs.
COPY --from=builder --chown=node:node /app/.next/standalone ./

# A named volume mounted at /app/data inherits this ownership on first use, so
# the unprivileged runtime user can create SQLite WAL and journal files.
RUN mkdir -p /app/data && chown node:node /app/data

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

