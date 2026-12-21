# =============================================================================
# ETAPA 1: Compilación de la aplicación Angular 22
# =============================================================================
FROM node:22-alpine AS builder
WORKDIR /app

# Copiar manifiestos de dependencias
COPY package.json package-lock.json ./

# Instalación determinista y limpia de dependencias
RUN npm ci

# Copiar código fuente y compilar bundle para producción
COPY . .
ARG API_URL=/api/v1
ENV API_URL=$API_URL
ENV NODE_ENV=production
RUN npm run build

# =============================================================================
# ETAPA 2: Servidor Web Nginx ligero para producción
# =============================================================================
FROM nginx:1.27-alpine AS runner
WORKDIR /usr/share/nginx/html

# Limpiar archivos por defecto de Nginx
RUN rm -rf ./*

# Copiar el artefacto compilado por Angular (dist/frontend/browser)
COPY --from=builder /app/dist/frontend/browser ./

# Copiar configuración HTTP SPA + proxy reverso (para SSL en Azure usar nginx.prod.conf)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Exponer puerto 80 del contenedor
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
