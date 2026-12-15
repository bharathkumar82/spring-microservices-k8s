# Multi-stage: build the React app with Node, serve it with unprivileged nginx.
# No Node/npm is needed on the host; `docker build ui/` does everything.

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# nginx-unprivileged runs as UID 101 and listens on 8080 (no root, no :80).
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
