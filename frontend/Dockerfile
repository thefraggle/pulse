# Build stage
FROM node:22-slim AS build

WORKDIR /app
COPY package*.json ./
# Clean install with legacy peer deps
RUN npm ci --legacy-peer-deps

COPY . .

# Pass API URL at build time if needed
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Serve stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
# shortcut: nginx runs as root to bind privileged port 80 required by external parent docker-compose.yml; switch to nginxinc/nginx-unprivileged:alpine on port 8080 when updating host proxy
CMD ["nginx", "-g", "daemon off;"]
