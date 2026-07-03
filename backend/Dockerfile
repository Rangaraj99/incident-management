FROM node:20-slim

WORKDIR /app
ENV NODE_ENV=production

# better-sqlite3 falls back to compiling from source when no prebuilt
# binary matches the platform, so node-gyp's toolchain must be present.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY migrations ./migrations
COPY src ./src
COPY server.js ./

RUN mkdir -p /app/data
VOLUME /app/data

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
