# Blitz.cloud / Nitro production image.
# Keep the Bun version aligned between build and runtime.
FROM oven/bun:1.2 AS builder
WORKDIR /app

# Install dependencies separately so Docker can reuse this layer between source changes.
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile

COPY . .
RUN bun run build

FROM oven/bun:1.2 AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
EXPOSE 8080

# Install only production dependencies in the final image.
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --production --frozen-lockfile

COPY --from=builder --chown=bun:bun /app/.output ./.output

USER bun

# Nitro's Node server reads PORT and HOST from the environment.
CMD ["bun", ".output/server/index.mjs"]
