# Build from the repository root: docker build -f apps/api/Dockerfile -t angler-pocket-api .
FROM node:24.23.0-slim AS build
WORKDIR /app
RUN corepack enable

# The manifests first, so that the install layer is cached until a dependency changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter @angler-pocket/api...

COPY packages/shared packages/shared
COPY apps/api/package.json apps/api/tsconfig.json apps/api/
COPY apps/api/src apps/api/src
COPY apps/api/fixtures apps/api/fixtures
COPY apps/api/data apps/api/data
COPY apps/api/public apps/api/public

FROM node:24.23.0-slim
# The commit of the build, reported by GET /health so that a deploy can be checked.
ARG GIT_COMMIT=
ENV NODE_ENV=production \
    PORT=8787 \
    GIT_COMMIT=$GIT_COMMIT
WORKDIR /app/apps/api
# /app stays owned by root, so the process of the `node` user can read it but not change it.
COPY --from=build /app /app
USER node
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"]

# tsx runs the TypeScript sources, as in development; there is no build step.
CMD ["../../node_modules/.bin/tsx", "src/main.ts"]
