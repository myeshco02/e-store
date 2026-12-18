# Build context: repository root (see compose.yaml)
FROM node:26-alpine AS build
RUN npm install -g pnpm@12.25.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY services/payments/package.json services/payments/
RUN pnpm install --frozen-lockfile
COPY services/payments services/payments
RUN pnpm --filter @e-store/payments build \
 && pnpm --filter @e-store/payments deploy --legacy --prod /out

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out ./
USER node
EXPOSE 3002
CMD ["node", "dist/main.js"]
