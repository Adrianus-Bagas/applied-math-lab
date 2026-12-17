# syntax=docker/dockerfile:1
# Worker komputasi Lab (LAB-ADR-018); konteks = root repo.
ARG NODE_IMAGE=node:26-trixie-slim

FROM ${NODE_IMAGE} AS build
RUN npm install -g pnpm@12.16.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/db/package.json packages/db/
COPY packages/jobqueue/package.json packages/jobqueue/
COPY packages/matematika/package.json packages/matematika/
COPY apps/worker/package.json apps/worker/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter worker... --store-dir /pnpm/store
COPY packages/db packages/db
COPY packages/jobqueue packages/jobqueue
COPY packages/matematika packages/matematika
COPY apps/worker apps/worker
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm --filter worker... build \
  && pnpm --filter worker --prod --legacy --store-dir /pnpm/store deploy /out

FROM ${NODE_IMAGE}
WORKDIR /app
COPY --from=build --chown=node:node /out ./
COPY --chown=node:node contracts/jobs contracts/jobs
ARG VERSION=dev
ENV NODE_ENV=production \
  NO_COLOR=1 \
  LAB_CONTRACTS_DIR=/app/contracts/jobs \
  LAB_VERSION=${VERSION}
USER node
# Batas heap berlaku per thread. Data numerik (Float64Array) di luar heap, jadi mem_limit
# container harus lebih besar (LAB-ADR-018 §4).
ENTRYPOINT ["node", "--max-old-space-size=1024"]
CMD ["dist/main.js"]
