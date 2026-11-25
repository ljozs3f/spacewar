# Pinned base images. Change them here only.
ARG NODE_IMAGE=node:26.13.1-alpine3.24
ARG NGINX_IMAGE=nginx:1.30.8-alpine3.24

# --- dev / tools: Node only, the project is bind-mounted at /app -------------------------------
FROM ${NODE_IMAGE} AS dev
WORKDIR /app
ENV npm_config_cache=/tmp/.npm \
    npm_config_update_notifier=false
EXPOSE 5173
CMD ["npm", "run", "dev"]

# --- build: install exact dependencies and build the static site --------------------------------
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV npm_config_update_notifier=false
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build

# --- prod: static files served by nginx --------------------------------------------------------
FROM ${NGINX_IMAGE} AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
