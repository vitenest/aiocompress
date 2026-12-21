# Builds the website, then runs it with only what the server needs.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
# The usage counter keeps its number here. Mount a volume on /app/server/data to keep it between deploys.
RUN mkdir -p server/data && chown -R node:node server/data
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
