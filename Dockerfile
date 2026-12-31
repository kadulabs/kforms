# The image of Kadu Forms: the server, the compiled page, the examples, and the Compose file of its version.
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base
WORKDIR /app

# The page is the same in every platform, so it is only compiled in the one that builds.
FROM --platform=$BUILDPLATFORM base AS build
RUN npm install --global pnpm@12.31.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY packages/api/package.json packages/api/
COPY packages/server/package.json packages/server/
COPY packages/web/package.json packages/web/
RUN pnpm install --frozen-lockfile --filter @kaduforms/web...
COPY tsconfig.base.json ./
COPY packages/core packages/core
COPY packages/api packages/api
COPY packages/web packages/web
RUN pnpm --filter @kaduforms/web build

FROM base AS dependencies
RUN npm install --global pnpm@12.31.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY packages/api/package.json packages/api/
COPY packages/server/package.json packages/server/
RUN pnpm install --frozen-lockfile --prod --filter @kaduforms/server...

FROM base
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
# The structure of the repository is kept: Node.js does not run the TypeScript of `node_modules`.
COPY --from=dependencies /app ./
COPY packages/core packages/core
COPY packages/api packages/api
COPY packages/server packages/server
COPY --from=build /app/packages/web/dist packages/web/dist
COPY examples examples
ARG RELEASE=edge
COPY compose.release.yaml /release/compose.yaml
RUN sed -i "s|\(ghcr.io/kadulabs/kaduforms[a-z-]*\):edge|\1:$RELEASE|" /release/compose.yaml
USER node
EXPOSE 3000
CMD ["node", "packages/server/src/main.ts"]
