# Novamanta

Sistema de gestión para Silpanchería El Valle. El frontend Next.js consume la API
Express del backend; pedidos, comandas, inventario y costos se comparten desde el
servidor.

## Desarrollo local

1. Instala dependencias en la raíz y en los dos proyectos:

   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Copia `frontend/.env.example` como `frontend/.env.local` si la API no está en
   `http://localhost:4000/api`.
3. Inicia los dos servicios desde la raíz:

   ```bash
   npm run dev
   ```

   El frontend queda en `http://localhost:3000` y la API en
   `http://localhost:4000/api`. El backend también acepta `FRONTEND_URL` para
   configurar el origen permitido por CORS.

La pantalla de operaciones usa `/menu`, `/pedidos`, `/comandas`, `/inventario`,
`/costos` y `/dashboard`; Cocina/Barra/Admin reciben actualizaciones usando
`/eventos` (SSE). El inicio de sesión sigue siendo una demostración local y aún
no autentica las peticiones del backend.
