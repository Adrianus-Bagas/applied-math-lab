# syntax=docker/dockerfile:1
# Image sekali jalan untuk ingest L1 (LAB-ADR-018); konteks = root repo.
ARG NODE_IMAGE=node:26-trixie-slim

FROM ${NODE_IMAGE} AS build
RUN npm install -g pnpm@12.16.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/db/package.json packages/db/
COPY apps/ingest/package.json apps/ingest/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter ingest... --store-dir /pnpm/store
COPY packages/db packages/db
COPY apps/ingest apps/ingest
# `deploy` menyalin ingest + dependensi produksinya ke satu folder tanpa symlink ke luar.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm --filter ingest... build \
  && pnpm --filter ingest --prod --legacy --store-dir /pnpm/store deploy /out

FROM ${NODE_IMAGE}
WORKDIR /app
ENV NODE_ENV=production NO_COLOR=1
COPY --from=build --chown=node:node /out ./
USER node
ENTRYPOINT ["node", "--max-old-space-size=256", "dist/main.js"]
