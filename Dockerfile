FROM node:24-bookworm-slim AS tools
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
USER node
CMD ["npm","run","db:migrate"]

FROM tools AS build
USER root
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node","server.js"]
