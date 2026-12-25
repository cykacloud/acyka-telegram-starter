FROM oven/bun:1.4.2-alpine
WORKDIR /app
COPY package.json bun.lock .npmrc ./
RUN bun install --production --frozen-lockfile
COPY src src
RUN mkdir /data && chown bun /data
USER bun
ENV DATABASE=/data/bot.sqlite
VOLUME /data
CMD ["bun", "src/index.ts"]
