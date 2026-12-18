# Build context: repository root (see compose.yaml)
FROM node:26-alpine AS build
RUN npm install -g pnpm@12.25.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY services/inventory/package.json services/inventory/
RUN pnpm install --frozen-lockfile
COPY services/inventory services/inventory
RUN pnpm --filter @e-store/inventory build \
 && pnpm --filter @e-store/inventory deploy --legacy --prod /out

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out ./
USER node
EXPOSE 3003
CMD ["node", "dist/main.js"]
