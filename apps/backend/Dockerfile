# BUKHOSI backend (Medusa). Build from the repository root:
#   docker build -f apps/backend/Dockerfile -t bukhosi-backend .
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @dtc/backend...
WORKDIR /repo/apps/backend
RUN pnpm build
# medusa build writes a self-contained server to .medusa/server
WORKDIR /repo/apps/backend/.medusa/server
# Build fails if the shipped tree has any high or critical advisory (moderate ones are reviewed in docs/DEPLOYMENT.md)
RUN npm install --omit=dev --no-fund && npm audit --omit=dev --audit-level=high

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/apps/backend/.medusa/server /app
# Catalog photos used by the one-off seed script (deploy/setup-prototype.sh)
COPY --from=build /repo/apps/backend/assets /app/assets
# Product photos are stored on disk here: mount a persistent volume at /app/static
RUN mkdir -p /app/static && chown -R node:node /app
USER node
EXPOSE 9000
# MEDUSA_WORKER_MODE=server (API + admin) or worker (jobs/subscribers); see docs/DEPLOYMENT.md
CMD ["sh", "-c", "npx medusa db:migrate && npx medusa start"]
