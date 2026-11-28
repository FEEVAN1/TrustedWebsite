FROM node:22-alpine AS build
WORKDIR /app
COPY package.json prepare-site.cjs seo-check.cjs seo-config.json build-worker.cjs ./
COPY dist ./dist
COPY worker ./worker
RUN npm run build && npm test

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/dist/server ./dist/server
COPY package.json server.mjs ./
USER node
CMD ["node", "server.mjs"]
