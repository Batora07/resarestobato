FROM node:22-bookworm-slim AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["npm","run","dev"]

FROM base AS staging
RUN npm run build
ENV NODE_ENV=production
CMD ["npm", "start"]

FROM base AS development
