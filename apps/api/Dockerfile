FROM node:22-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && corepack prepare pnpm@12.14.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/package.json

RUN pnpm install --filter @incubyte/api... --frozen-lockfile

COPY apps/api ./apps/api

RUN pnpm --filter @incubyte/api build \
  && chmod +x apps/api/scripts/start-prod.sh \
  && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=4000

USER node

EXPOSE 4000

CMD ["/bin/sh", "apps/api/scripts/start-prod.sh"]
