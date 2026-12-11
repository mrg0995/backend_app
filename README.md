# rejoya · backend

API de **rejoya**, una plataforma de compraventa de joyas de segunda mano entre particulares. Proyecto final del Máster de Formación Permanente en Full Stack Developer (UNIR).

Hecha con Node.js, Express 5, MySQL 8 y socket.io. El front está en el repositorio [frontend_app](https://github.com/mrg0995/frontend_app).

## Qué hace

- **Usuarios:** registro, inicio de sesión con token JWT y perfil con foto.
- **Artículos:** crear, editar, publicar, marcar como vendido y borrar, con hasta 5 fotos por artículo.
- **Búsqueda:** por texto, categoría, precio, estado de conservación, ubicación y vendedor, con orden y paginación.
- **Mensajería en tiempo real:** conversaciones entre comprador y vendedor por socket.io, con mensajes sin leer.
- **Notificaciones:** avisos en tiempo real (primer mensaje, decisiones de moderación).
- **Reportes y moderación:** cualquier usuario puede reportar un artículo, un usuario o una conversación; el moderador decide (mantener, retirar el artículo, avisar o bloquear al usuario) y queda un historial.
- **Administración:** gestión de usuarios (roles, bloqueo y baja), de categorías y estadísticas de la actividad.
- **Favoritos:** guardar artículos para verlos después.

Todos los endpoints están documentados en [`docs/api.md`](docs/api.md).

## Requisitos

- Node.js 22.9 o superior
- pnpm
- MySQL 8

## Instalación

Todos los comandos se ejecutan en la carpeta del backend.

1. **Instala las dependencias:**
   ```bash
   pnpm install
   ```
2. **Crea el fichero `.env`:** copia `.env.example` como `.env` y rellena dos valores:
   - `DB_PASSWORD`: la contraseña de tu usuario de MySQL.
   - `JWT_SECRET`: una clave para firmar los tokens. Sin ella no se puede iniciar sesión. Genera una con:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
3. **Crea la base de datos:** ejecuta `db/schema.sql` en MySQL (por ejemplo, desde MySQL Workbench). Crea la base de datos `segunda_mano` desde cero: si ya existe, la borra.
4. **Carga los datos de prueba:** ejecuta `db/seed.sql`.
5. **Copia las fotos de ejemplo** a `uploads/`:
   ```bash
   mkdir -p uploads
   cp db/fotos-seed/*.jpg uploads/
   ```
   En Windows PowerShell:
   ```powershell
   New-Item -ItemType Directory -Force uploads
   Copy-Item db/fotos-seed/*.jpg uploads/
   ```
6. **Arranca la API:**
   ```bash
   pnpm dev
   ```
7. **Comprueba que funciona:** abre http://localhost:3000/api/health. Debe salir `{"status":"ok","database":"ok"}`.

## Usuarios de prueba

La contraseña de todos es `12345678`.

| Email | Rol | Para qué sirve |
|---|---|---|
| admin@test.com | administrador | Gestión de usuarios y categorías (también modera) |
| moderador@test.com | moderador | Panel de moderación con reportes pendientes y resueltos |
| usuario@test.com | usuario | Comprador con conversaciones, favoritos y notificaciones |
| ana.joyas@test.com | usuario | Vendedora con artículos publicados |
| luis.joyas@test.com | usuario | Vendedor con artículos y conversaciones |
| sara.joyas@test.com | usuario | Vendedora con artículos publicados |
| bloqueado@test.com | usuario | Cuenta bloqueada: no puede iniciar sesión |

El seed también crea 15 joyas en distintos estados (publicadas, vendida, en revisión, retirada y borrador), conversaciones, notificaciones, reportes y favoritos. Las imágenes son ilustraciones de prueba, no fotografías reales.

## Estructura

```
db/              schema.sql, seed.sql y fotos de ejemplo
docs/api.md      contrato de todos los endpoints
src/
  config/        conexión a MySQL
  routes/        rutas de cada módulo (todas cuelgan de /api)
  middlewares/   token, roles, subida de fotos y comprobaciones de cada módulo
  controllers/   lógica de cada endpoint
  models/        consultas SQL
  socket/        servidor de socket.io: chat y notificaciones
requests/        peticiones de ejemplo para la extensión REST Client de VS Code
scripts/         pruebas de punta a punta contra la API arrancada
tests/           pruebas automáticas que no necesitan base de datos
uploads/         fotos subidas (ignorada por Git)
```

## Pruebas

- **Pruebas automáticas** (no necesitan MySQL): `pnpm test`
- **Peticiones de ejemplo:** los ficheros `.http` de `requests/`, con la extensión REST Client de VS Code. Cada uno empieza con los logins que necesita.
- **Pruebas de punta a punta:** los scripts de `scripts/` necesitan la API arrancada y el seed recién cargado. Por ejemplo:
  ```bash
  node --env-file=.env scripts/prueba-decision.mjs
  PRUEBA_SPRINT2=SI node scripts/prueba-sprint2.mjs
  ```
  Solo funcionan contra `localhost`.

## Equipo

Javier Núñez García-Bueno, Mariel Godoy Pinpin, Mario Ramírez Gallego, Pamela Olate Lopez y Adel Toutouh El Bouchti.

## Mejoras futuras

- **Valoraciones** entre comprador y vendedor. Para eso habría que guardar quién compra cada artículo.
- **Despliegue** en un servidor, con la base de datos en un servicio externo.