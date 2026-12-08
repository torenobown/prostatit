FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS build
ARG SITE_URL=http://localhost:8080
ENV NEXT_TELEMETRY_DISABLED=1 SITE_URL=${SITE_URL}
COPY . .
RUN npm run build

FROM deps AS operations
ENV NODE_ENV=production
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
COPY drizzle ./drizzle
COPY public ./public
RUN install -d -o node -g node /app/payload-media
USER node
CMD ["sh", "-ec", "npm run db:migrate && npm run search:init && npm run cms:database && npm run cms:migrate && npm run cms:owner"]

FROM node:24-bookworm-slim AS app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN install -d -o node -g node /app/payload-media
USER node
EXPOSE 3000
CMD ["node", "server.js"]
