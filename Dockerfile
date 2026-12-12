FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
COPY packages/core/package.json packages/core/
COPY apps/web/package.json apps/web/
COPY apps/server/package.json apps/server/
RUN npm ci
COPY . .
ARG VITE_GOOGLE_CLIENT_ID
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app /app
RUN mkdir /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=3000 AL_DB=/data/afterlight.sqlite
EXPOSE 3000
CMD ["node","apps/server/start.ts"]
