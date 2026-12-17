# syntax=docker/dockerfile:1
# API Lab (LAB-ADR-018); konteks = root repo. Image yang sama menjalankan migrasi:
#   docker run … dist/migrate.js
ARG NODE_IMAGE=node:26-trixie-slim

FROM ${NODE_IMAGE} AS build
RUN npm install -g pnpm@12.16.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/db/package.json packages/db/
COPY packages/jobqueue/package.json packages/jobqueue/
COPY apps/api/package.json apps/api/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter api... --store-dir /pnpm/store
COPY packages/db packages/db
COPY packages/jobqueue packages/jobqueue
COPY apps/api apps/api
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm --filter api... build \
  && pnpm --filter api --prod --legacy --store-dir /pnpm/store deploy /out

FROM ${NODE_IMAGE}
WORKDIR /app
COPY --from=build --chown=node:node /out ./
COPY --chown=node:node contracts/jobs contracts/jobs
ARG VERSION=dev
ENV NODE_ENV=production \
  NO_COLOR=1 \
  PORT=8080 \
  LAB_CONTRACTS_DIR=/app/contracts/jobs \
  LAB_VERSION=${VERSION}
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/healthz`).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
ENTRYPOINT ["node", "--max-old-space-size=256"]
CMD ["dist/main.js"]
