FROM node:22-alpine

RUN apk add --no-cache python3 py3-pip py3-pytest

RUN addgroup -S runner && adduser -S runner -G runner
WORKDIR /app

COPY server.mjs ./server.mjs
RUN chown -R runner:runner /app

USER runner
EXPOSE 8787

CMD ["node", "server.mjs"]
