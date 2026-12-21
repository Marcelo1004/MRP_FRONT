# 💻 Frontend - Sistema MRP

Frontend del sistema de Planificación de Requerimientos de Materiales (MRP), desarrollado con **Angular 22** (arquitectura standalone, signals y control flow), **Tailwind CSS v4** y consumo de API REST con **JWT**.

---

## 📋 Requisitos Previos

Asegúrate de tener instalado en tu máquina:

1. **Node.js**: Versión `18.x`, `20.x` o `22.x` (LTS recomendada).
   ```bash
   node -v
   ```
2. **npm**: Versión `10.x` o superior (se instala automáticamente con Node.js):
   ```bash
   npm -v
   ```
3. *(Opcional)* **Angular CLI** de forma global:
   ```bash
   npm install -g @angular/cli
   ```
   > ℹ️ Si no deseas instalar Angular CLI globalmente, puedes ejecutar los comandos usando `npm start` o `npx ng`.

---

## ⚙️ Configuración del Entorno (API Backend)

La URL del backend está configurada en [`src/environments/environment.ts`](file:///d:/Repositorio/MRP%20SI2/frontend/src/environments/environment.ts):

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
};
```

> ⚠️ **Importante:** Asegúrate de que el **Backend (Spring Boot)** esté en ejecución en el puerto `8080` antes de iniciar sesión en el frontend para que las peticiones y la autenticación funcionen correctamente.

---

## 🚀 Pasos para Ejecutar el Frontend

1. **Abrir la terminal en la carpeta `frontend`:**
   ```bash
   cd frontend
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Iniciar el servidor de desarrollo:**
   ```bash
   npm start
   ```
   *(o también: `npx ng serve` o `ng serve` si tienes el CLI global)*

4. **Abrir en tu navegador:**
   👉 Navega a **`http://localhost:4200`**

   El servidor cuenta con recarga en vivo (Live Reload), por lo que cualquier cambio en los archivos fuente actualizará la aplicación automáticamente.

---

## 🔑 Credenciales para Iniciar Sesión

Puedes ingresar usando los usuarios sembrados por la base de datos del backend:

| Usuario | Contraseña | Rol | Módulos disponibles |
| :--- | :--- | :--- | :--- |
| **`admin`** | `DEMO_PASSWORD` (ver `backend/.env`) | Administrador | Artículos, Proveedores, BOM, Inventario, MRP y **Usuarios** |
| **`planner_mrp`** | `DEMO_PASSWORD` (ver `backend/.env`) | Planificador | Artículos, Proveedores, BOM, Inventario y MRP |

---

## 🧭 Estructura y Módulos de la Aplicación

El frontend se divide en dos zonas arquitectónicas claramente desacopladas:

### A) Zona Pública Comercial (Glassmorphism Moderno iOS)
| Ruta | Módulo | Descripción |
| :--- | :--- | :--- |
| `/` | **Landing Page** | Presentación comercial, capacidades del sistema, planes y negocios destacados |
| `/planes` | **Planes SaaS** | Comparativa detallada de límites de planes (`BASIC`, `PROFESSIONAL`, `MAX`) |
| `/registro-negocio` | **Registro de Negocio** | Onboarding guiado en 3 pasos: Negocio, Administrador y Plan inicial |
| `/negocios` | **Directorio** | Buscador y catálogo de organizaciones públicas registradas |
| `/negocios/:code` | **Perfil y Catálogo** | Catálogo público de productos terminados por negocio (sin precios inventados) |
| `/login` | **Autenticación** | Acceso al panel operativo interno |

### B) Zona Privada (Panel Operativo con Sidebar)
| Ruta | Módulo | Descripción |
| :--- | :--- | :--- |
| `/items` | **Artículos** | Catálogo maestro de insumos y productos terminados |
| `/suppliers` | **Proveedores** | Directorio de proveedores para abastecimiento de materias primas |
| `/bom` | **BOM (Recetas)** | Gestión de listas de materiales (Bill of Materials) multinivel |
| `/inventory` | **Inventario** | Control de stock físico, almacenes y Kardex |
| `/mrp` | **Cálculo MRP** | Explosión de necesidades netas, órdenes de fabricación y compra |
| `/branches` | **Sucursales y Almacenes** | Gestión de sucursales físicas y asignación de almacenes *(solo Admin)* |
| `/organization` | **Mi Organización** | Gestión de plan, consumo de recursos, comparador, cambio de plan e historial *(solo Admin)* |
| `/customer-orders` | **Pedidos de Clientes** | Gestión y seguimiento de pedidos comerciales *(Admin / Planner)* |
| `/users` | **Usuarios** | Administración de cuentas y roles dentro del tenant *(solo Admin)* |

---

## 📦 Estructura del Código

```text
frontend/
├── src/
│   ├── app/
│   │   ├── auth/              # Guards (authGuard, adminGuard) e interceptores JWT
│   │   ├── core/              # Servicios base y comunicación HTTP con la API
│   │   ├── features/          # Componentes y páginas por funcionalidad
│   │   │   ├── auth/          # Vista y formulario de Login
│   │   │   ├── bom/           # Listado y detalle de Bill of Materials
│   │   │   ├── inventory/     # Vistas de stock y almacén
│   │   │   ├── items/         # Maestro de artículos
│   │   │   ├── mrp/           # Explosión y resultados MRP
│   │   │   ├── suppliers/     # Vistas de proveedores
│   │   │   └── users/         # Gestión de usuarios del sistema
│   │   ├── layout/            # Navbar, Sidebar y Main Layout contenedor
│   │   ├── models/            # Interfaces TypeScript y modelos de datos
│   │   ├── app.routes.ts      # Definición de rutas y protección por guards
│   │   └── app.config.ts      # Configuración de providers (Router, HttpClient, etc.)
│   ├── environments/          # Variables de entorno (API URL)
│   ├── index.html
│   ├── main.ts
│   └── styles.css             # Estilos globales y configuración de Tailwind CSS
├── angular.json
├── package.json
└── tsconfig.json
```

---

## 🛠️ Otros Comandos Útiles

- **Compilar para producción:**
  ```bash
  npm run build
  ```
  Los archivos resultantes se generarán optimizados dentro del directorio `dist/frontend`.

- **Ejecutar pruebas unitarias:**
  ```bash
  npm test
  ```

---

## ⚠️ Solución de Problemas Frecuentes

1. **Error: `Cannot GET /api/v1/...` o Error `ERR_CONNECTION_REFUSED`**
   - El backend no está iniciado. Ve a la carpeta `backend` y corre `.\mvnw.cmd spring-boot:run` (o `./mvnw spring-boot:run`).
   - Verifica que el backend esté disponible en `http://localhost:8080`.

2. **Error al instalar dependencias (`npm install` falla)**
   - Prueba limpiando la caché de npm:
     ```bash
     npm cache clean --force
     npm install
     ```

3. **El puerto 4200 está ocupado:**
   - Puedes levantar la aplicación en otro puerto con:
     ```bash
     npx ng serve --port 4300
     ```
