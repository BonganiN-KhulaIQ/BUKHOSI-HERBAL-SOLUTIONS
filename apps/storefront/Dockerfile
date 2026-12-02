# BUKHOSI storefront (Next.js). Build from the repository root:
#   docker build -f apps/storefront/Dockerfile -t bukhosi-storefront \
#     --build-arg NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://api.example.co.za \
#     --build-arg NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_... \
#     --build-arg NEXT_PUBLIC_BASE_URL=https://www.example.co.za .
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "./apps/storefront..."
ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_DEFAULT_REGION=za
ENV NEXT_PUBLIC_MEDUSA_BACKEND_URL=$NEXT_PUBLIC_MEDUSA_BACKEND_URL \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY \
    NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL \
    NEXT_PUBLIC_DEFAULT_REGION=$NEXT_PUBLIC_DEFAULT_REGION
WORKDIR /repo/apps/storefront
# The build calls the live backend (region and product lookups): the backend must be reachable at build time.
RUN pnpm build

FROM node:22-slim
ENV NODE_ENV=production
RUN corepack enable
WORKDIR /repo
COPY --from=build /repo /repo
USER node
WORKDIR /repo/apps/storefront
EXPOSE 8000
CMD ["pnpm", "start"]
