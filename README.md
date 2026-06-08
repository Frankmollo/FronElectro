# Portal unificado LOS TRES ERP

Frontend único que integra **gestión empresarial** (`frontendWeb`) y **detección de hurtos** (`frontend`), **sin modificar los backends**.

## Backends requeridos (sin cambios de código)

| Servicio | Carpeta | Puerto | Comando |
|----------|---------|--------|---------|
| ERP Hurtos | `ultimoexa/backend` | **4000** (default) | `npm run dev` |
| Gestión empresarial | `ultimoexa/ms-gestion-empresarial` | **4001** | `PORT=4001 node src/index.js` |

En **PowerShell** (Windows):

```powershell
# Terminal 1 — Hurtos
cd ultimoexa\backend
npm run dev

# Terminal 2 — Gestión empresarial (solo variable de entorno, sin editar código)
cd ultimoexa\ms-gestion-empresarial
$env:PORT=4001; node src/index.js

# Terminal 3 — Frontend unificado
cd ultimoexa\frontendWeb
npm start
```

Abrir: http://localhost:4200

## Proxy de desarrollo

El archivo `proxy.conf.json` enruta:

- `/graphql/hurtos` → `http://localhost:4000/graphql`
- `/graphql/empresarial` → `http://localhost:4001/graphql`
- `/exports` → `http://localhost:4000/exports`

## Login

Credenciales seed (si ejecutaste `seedData.js`):

- **Correo:** `superadmin@lostres.com`
- **Password:** `admin123`

## Módulos en la app

| Sección | Rutas |
|---------|-------|
| Operaciones | `/dashboard/clientes`, `/dashboard/medidores` |
| Fraude | `/dashboard/fraude/upload`, `cuentas`, `expedientes`, `reportes` |
| Admin (maestro) | `/dashboard/usuarios` |

## Nota

La carpeta `ultimoexa/frontend` queda como referencia legacy; el frontend activo es **`frontendWeb`**.
