# Proxy reverso e balanceador, já com o site pronto dentro. Rode a partir da raiz do projeto.
FROM node:22-alpine AS site
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --ignore-scripts
COPY frontend .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY deploy/nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=site /app/dist /usr/share/nginx/html
EXPOSE 8080
