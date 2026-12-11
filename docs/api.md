# API · Documentación de endpoints

Base: `http://localhost:3000/api`

Los errores siempre devuelven `{ "message": "..." }`.

Si el body no es un JSON válido, cualquier ruta devuelve 400 con `{ "message": "El cuerpo de la petición no es un JSON válido" }`.

Las rutas protegidas necesitan la cabecera `Authorization: Bearer <token>`. Sin token devuelven 401, y con un rol sin permiso, 403.

Roles: `usuario`, `moderador`, `administrador`.

## Auth

### Registrar un usuario

Method: POST
Url: /api/auth/registro
Headers: -
Body:
```json
{
    "nombre_usuario": "anagl",
    "email": "ana@email.com",
    "password": "12345678",
    "ubicacion": "Madrid"
}
```
`ubicacion` es opcional. La contraseña debe tener al menos 8 caracteres.

Response (201): el usuario queda registrado y con la sesión iniciada.
```json
{
    "message": "Usuario registrado",
    "token": "eyJhbGciOi...",
    "usuario": {
        "id": 1,
        "nombre_usuario": "anagl",
        "email": "ana@email.com",
        "rol": "usuario",
        "foto_url": null,
        "ubicacion": "Madrid"
    }
}
```
Errores:
- 400: faltan campos obligatorios o la contraseña tiene menos de 8 caracteres
- 409: el email o el nombre de usuario ya existen

### Iniciar sesión

Method: POST
Url: /api/auth/login
Headers: -
Body:
```json
{
    "email": "ana@email.com",
    "password": "12345678"
}
```

Response (200): mismo formato que el registro.
```json
{
    "message": "Login correcto",
    "token": "eyJhbGciOi...",
    "usuario": {
        "id": 1,
        "nombre_usuario": "anagl",
        "email": "ana@email.com",
        "rol": "usuario",
        "foto_url": null,
        "ubicacion": "Madrid"
    }
}
```
Errores:
- 400: faltan campos obligatorios
- 401: email o contraseña incorrectos
- 403: la cuenta está bloqueada o eliminada

El token caduca a los 7 días y lleva dentro el `id` y el `rol` del usuario.


## Usuarios (añadido por Mariel)

### Ver el perfil público de un usuario

Method: GET
Url: /api/usuarios/:idUsuario/publico
Headers: -
Body: -

Response (200): solo los datos públicos, nunca el email.
```json
{
    "id": 3,
    "nombre_usuario": "usuario",
    "foto_url": "/uploads/foto-3.jpg",
    "ubicacion": "Sevilla"
}
```
Errores:
- 400: el id no es un número
- 404: el usuario no existe o está eliminado

### Ver mi perfil

Method: GET
Url: /api/usuarios/perfil
Headers: Authorization: Bearer <token>
Body: -

Response (200): los datos del usuario que ha iniciado sesión, en el mismo formato que el login.
```json
{
    "id": 3,
    "nombre_usuario": "usuario",
    "email": "usuario@test.com",
    "rol": "usuario",
    "foto_url": null,
    "ubicacion": "Sevilla"
}
```
Errores:
- 401: no hay token, ha caducado o el usuario está bloqueado

### Editar mi perfil

Method: PUT
Url: /api/usuarios/perfil
Headers: Authorization: Bearer <token>
Body:
```json
{
    "nombre_usuario": "usuario_nuevo",
    "ubicacion": "Granada"
}
```
Los dos campos son opcionales, pero tiene que llegar al menos uno. El que no se envíe se queda como estaba.

Response (200): el perfil actualizado.
```json
{
    "message": "Perfil actualizado",
    "usuario": {
        "id": 3,
        "nombre_usuario": "usuario_nuevo",
        "email": "usuario@test.com",
        "rol": "usuario",
        "foto_url": null,
        "ubicacion": "Granada"
    }
}
```
Errores:
- 400: no llega ningún campo o el nombre de usuario está vacío
- 401: no hay token, ha caducado o el usuario está bloqueado
- 409: el nombre de usuario ya lo tiene otra persona

### Cambiar mi foto de perfil

Method: PUT
Url: /api/usuarios/perfil/foto
Headers: Authorization: Bearer <token>
Body: `multipart/form-data` con un campo `foto` que contiene la imagen.

Solo se admiten imágenes JPG, PNG o WEBP de hasta 2 MB.

Response (200): el perfil con la foto nueva.
```json
{
    "message": "Foto actualizada",
    "usuario": {
        "id": 3,
        "nombre_usuario": "usuario",
        "email": "usuario@test.com",
        "rol": "usuario",
        "foto_url": "/uploads/foto-3.jpg",
        "ubicacion": "Sevilla"
    }
}
```
Errores:
- 400: no llega ninguna imagen, el formato no está permitido o pesa más de 2 MB
- 401: no hay token, ha caducado o el usuario está bloqueado

`foto_url` es una ruta: para mostrar la imagen hay que añadir delante `http://localhost:3000`.

## Comprobación del servicio

### Estado de la API y de MySQL

Method: GET
Url: /api/health
Headers: -
Body: -

Response (200), cuando MySQL responde:
```json
{ "status": "ok", "database": "ok" }
```

Response (503), cuando falla la conexión con MySQL:
```json
{ "status": "error", "database": "error" }
```

## Contrato con el frontend (Sprint 1)

Estos son los nombres que debe utilizar Angular según los controladores del backend actual.
No son propuestas de nuevas rutas: las he comprobado en `src/routes/` y `src/controllers/`.

| Pantalla / acción | Método y ruta | Datos que envía el front | Respuesta que utiliza |
| --- | --- | --- | --- |
| Registro | `POST /api/auth/registro` | `nombre_usuario`, `email`, `password` y `ubicacion` opcional | `token`, `usuario` |
| Login | `POST /api/auth/login` | `email`, `password` | `token`, `usuario` |
| Mi perfil | `GET /api/usuarios/perfil` | Cabecera `Authorization: Bearer <token>` | Usuario con `rol`, `foto_url`, `ubicacion` |
| Editar perfil | `PUT /api/usuarios/perfil` | `nombre_usuario` y/o `ubicacion` | `message`, `usuario` |
| Foto de perfil | `PUT /api/usuarios/perfil/foto` | FormData con archivo `foto` | `message`, `usuario` |
| Perfil público | `GET /api/usuarios/:idUsuario/publico` | Id en la URL | Usuario público, sin email |

**Importante para el equipo:**

- La propiedad de la contraseña en los cuerpos de registro y login se llama `password`, **no** `password_hash`. El hash se genera dentro del backend.
- El registro es `/api/auth/registro`, no `/api/auth/register`.
- La respuesta de registro y login trae `usuario`, no `user`.
- El rol del usuario se llama `rol`. Valores posibles: `usuario`, `moderador`, `administrador`.
- `GET /api/usuarios/perfil` devuelve directamente el usuario, mientras que el `PUT` devuelve `{ message, usuario }`.
- Las rutas protegidas necesitan el token; los permisos de cada operación deben verificarse también en el backend, no solo ocultando enlaces del menú.
- La ruta `/uploads/...` se sirve desde el backend. En desarrollo puede utilizarse el proxy de Angular, que también está configurado para `/api`.

## Artículos, categorías, fotos y búsqueda (Sprint 2)

Resumen de las rutas del sprint 2. El detalle de cada una está en las secciones siguientes.

| Método y URL | Qué hace | Quién |
|---|---|---|
| `GET /api/categorias` | Listar categorías | Todos |
| `GET /api/articulos?filtros…` | Buscar o listar artículos publicados | Todos |
| `GET /api/articulos/:idArticulo` | Detalle público | Todos |
| `POST /api/articulos` | Crear (como borrador) | Con sesión |
| `PUT /api/articulos/:idArticulo` | Editar | Dueño |
| `DELETE /api/articulos/:idArticulo` | Borrar | Dueño |
| `PATCH /api/articulos/:idArticulo/publicar` | Publicar | Dueño |
| `PATCH /api/articulos/:idArticulo/vendido` | Marcar como vendido | Dueño |
| `GET /api/usuarios/perfil/articulos` | Mis artículos, en todos los estados | Con sesión |
| `GET /api/usuarios/perfil/articulos/:idArticulo` | Un artículo mío, en cualquier estado | Dueño |
| `POST /api/fotos/articulo/:idArticulo` | Subir fotos | Dueño |
| `DELETE /api/fotos/:idFoto` | Borrar una foto | Dueño |

Los artículos de un vendedor en su perfil público usan el listado con un filtro: `GET /api/articulos?id_vendedor=4`.

Notas:
- No hay `/api/busqueda`: buscar es listar la colección de artículos con filtros, `GET /api/articulos?…`.
- «Mis artículos» cuelga del perfil, igual que `/api/usuarios/perfil`.
- Cada artículo tiene como máximo **5 fotos**, de 2 MB cada una (jpg, png o webp).

## Objetos de artículo que devuelve la API

**Artículo en un listado** (tarjeta):
```json
{
    "id": 7,
    "titulo": "Anillo de plata con circonita",
    "precio": 45,
    "estado_conservacion": "como_nuevo",
    "estado": "publicado",
    "ubicacion": "Madrid",
    "foto_portada": "/uploads/1731400000-anillo.jpg",
    "vendedor": { "id": 4, "nombre_usuario": "anagl" }
}
```
`foto_portada` es `null` si el artículo no tiene fotos.

**Artículo completo** (detalle):
```json
{
    "id": 7,
    "titulo": "Anillo de plata con circonita",
    "descripcion": "Talla 14, plata de ley 925. Usado dos veces.",
    "precio": 45,
    "estado_conservacion": "como_nuevo",
    "estado": "publicado",
    "ubicacion": "Madrid",
    "categoria": { "id": 1, "nombre": "Anillos" },
    "vendedor": { "id": 4, "nombre_usuario": "anagl", "foto_url": null, "ubicacion": "Madrid" },
    "fotos": [
        { "id": 12, "url": "/uploads/1731400000-anillo.jpg", "posicion": 0 },
        { "id": 13, "url": "/uploads/1731400001-anillo2.jpg", "posicion": 1 }
    ],
    "fecha_creacion": "2026-11-16T10:00:00.000Z",
    "fecha_actualizacion": "2026-11-16T10:05:00.000Z"
}
```
La foto con `posicion` 0 es la portada.

Valores posibles:
- `estado_conservacion`: `nuevo`, `como_nuevo`, `buen_estado`, `aceptable`
- `estado`: `borrador`, `publicado`, `en_revision`, `retirado`, `vendido`

## Categorías

### Listar categorías

Method: GET
Url: /api/categorias
Headers: -
Body: -

Response (200):
```json
[
    { "id": 1, "nombre": "Anillos" },
    { "id": 2, "nombre": "Collares" }
]
```

## Artículos

### Buscar artículos

Method: GET
Url: /api/articulos
Headers: -

Parámetros de la URL, todos opcionales:
- `q`: texto a buscar en título, descripción y categoría
- `id_categoria`
- `precio_min` y `precio_max`
- `estado_conservacion`
- `ubicacion`: busca la ciudad dentro del texto de ubicación
- `id_vendedor`: solo los artículos de ese usuario (para su perfil público)
- `orden`: `recientes` (por defecto), `precio_asc` o `precio_desc`
- `pagina`: empieza en 1 (por defecto 1)
- `por_pagina`: por defecto 12, como máximo 48

Ejemplo: `/api/articulos?q=anillo&id_categoria=1&precio_max=100&orden=precio_asc&pagina=2`

Solo devuelve artículos publicados. Sin parámetros, devuelve los más recientes (la página de inicio).

Response (200):
```json
{
    "articulos": [ "...artículos en formato tarjeta..." ],
    "total": 37,
    "pagina": 2,
    "por_pagina": 12
}
```

Errores:
- 400: algún parámetro no es válido (precio no numérico, orden desconocido…)

### Detalle de un artículo

Method: GET
Url: /api/articulos/:idArticulo
Headers: -

Response (200): el artículo completo.

Errores:
- 404: no existe, o no está publicado ni vendido (los borradores y los retirados solo los ve su dueño, con la ruta de su perfil)

### Crear un artículo

Method: POST
Url: /api/articulos
Headers: Authorization: Bearer <token>
Body:
```json
{
    "titulo": "Anillo de plata con circonita",
    "descripcion": "Talla 14, plata de ley 925. Usado dos veces.",
    "precio": 45,
    "id_categoria": 1,
    "estado_conservacion": "como_nuevo",
    "ubicacion": "Madrid"
}
```
`ubicacion` es opcional: si no llega, se usa la del perfil del usuario. El artículo se crea como `borrador`. Las fotos se suben después, con su propio endpoint.

Response (201): el artículo completo.

Errores:
- 400: faltan campos, el título tiene más de 120 caracteres, el precio es negativo, la categoría no existe o el estado de conservación no es válido
- 401: sin token

### Editar un artículo

Method: PUT
Url: /api/articulos/:idArticulo
Headers: Authorization: Bearer <token>
Body: los mismos campos que al crear.

Response (200): el artículo completo actualizado.

Errores:
- 400: datos no válidos (como al crear)
- 403: el artículo no es tuyo
- 404: el artículo no existe
- 409: el artículo está en revisión, retirado o vendido y ya no se puede editar

### Borrar un artículo

Method: DELETE
Url: /api/articulos/:idArticulo
Headers: Authorization: Bearer <token>

Response (200):
```json
{ "message": "Artículo borrado" }
```

Errores:
- 403: el artículo no es tuyo
- 404: el artículo no existe
- 409: el artículo tiene reportes o está en revisión y no se puede borrar

### Publicar un artículo

Method: PATCH
Url: /api/articulos/:idArticulo/publicar
Headers: Authorization: Bearer <token>

Pasa el artículo de `borrador` a `publicado`.

Response (200): el artículo completo.

Errores:
- 403: el artículo no es tuyo
- 404: el artículo no existe
- 409: el artículo no está en borrador, o no tiene ninguna foto

### Marcar como vendido

Method: PATCH
Url: /api/articulos/:idArticulo/vendido
Headers: Authorization: Bearer <token>

Pasa el artículo de `publicado` a `vendido`.

Response (200): el artículo completo.

Errores:
- 403: el artículo no es tuyo
- 404: el artículo no existe
- 409: el artículo no está publicado

## Mis artículos (en el perfil)

### Mis artículos

Method: GET
Url: /api/usuarios/perfil/articulos
Headers: Authorization: Bearer <token>

Response (200): array de artículos en formato tarjeta, en todos los estados, del más reciente al más antiguo.

### Un artículo mío (para editarlo)

Method: GET
Url: /api/usuarios/perfil/articulos/:idArticulo
Headers: Authorization: Bearer <token>

Response (200): el artículo completo, en cualquier estado.

Errores:
- 403: el artículo no es tuyo
- 404: el artículo no existe

## Fotos

### Subir fotos a un artículo

Method: POST
Url: /api/fotos/articulo/:idArticulo
Headers: Authorization: Bearer <token>
Body: `multipart/form-data` con uno o varios archivos en el campo `fotos`. Formatos jpg, png o webp, de 2 MB como máximo cada uno.

Las fotos se colocan detrás de las que ya hay. Si el artículo no tenía ninguna, la primera pasa a ser la portada.

Response (201): todas las fotos del artículo.
```json
[
    { "id": 12, "url": "/uploads/1731400000-anillo.jpg", "posicion": 0 }
]
```

Errores:
- 400: no llega ningún archivo, o algún archivo no es una imagen válida o pasa de 2 MB
- 403: el artículo no es tuyo
- 404: el artículo no existe
- 409: el artículo superaría las 5 fotos

### Borrar una foto

Method: DELETE
Url: /api/fotos/:idFoto
Headers: Authorization: Bearer <token>

Si se borra la portada, la siguiente foto pasa a ser la portada.

Response (200): las fotos que le quedan al artículo.

Errores:
- 403: la foto es de un artículo que no es tuyo
- 404: la foto no existe

## Mensajería y notificaciones (Sprint 3)

Resumen de las rutas del sprint 3. El detalle de cada una está en las secciones siguientes.

| Método y URL | Qué hace | Quién |
|---|---|---|
| `POST /api/conversaciones` | Abrir una conversación sobre un artículo (o recuperar la que ya existe) | Con sesión, no el dueño del artículo |
| `GET /api/conversaciones` | Bandeja de conversaciones | Con sesión |
| `GET /api/conversaciones/sin-leer` | Total de mensajes sin leer | Con sesión |
| `GET /api/conversaciones/:idConversacion` | Una conversación | Participante |
| `GET /api/conversaciones/:idConversacion/mensajes` | Mensajes de una conversación | Participante |
| `PATCH /api/conversaciones/:idConversacion/leida` | Marcar como leídos los mensajes recibidos | Participante |
| `GET /api/notificaciones` | Mis 50 notificaciones más recientes | Con sesión |
| `GET /api/notificaciones/sin-leer` | Total de notificaciones sin leer | Con sesión |
| `PATCH /api/notificaciones/:idNotificacion/leida` | Marcar una notificación como leída | Dueño |
| `PATCH /api/notificaciones/leidas` | Marcar todas como leídas | Con sesión |

Los mensajes **se envían por socket** (evento `mensaje_enviar`), no por REST. Por REST solo se leen.

Notas:
- No hay `/api/mensajes`: los mensajes cuelgan de su conversación, `/api/conversaciones/:idConversacion/mensajes`. Se quitan `mensajes.routes.js` y su línea en `api.routes.js`.
- Participante = el comprador o el vendedor de la conversación. Si no lo eres, 403; si la conversación no existe, 404.
- Solo puede haber una conversación por artículo y comprador (`UNIQUE (id_articulo, id_comprador)`).
- Nunca se devuelve el email de otro usuario.
- `/sin-leer` y `/leidas` se registran en el router antes que `/:idConversacion` y `/:idNotificacion`.

## Objetos de mensajería que devuelve la API

**Conversación** (en la bandeja y en el detalle):
```json
{
    "id": 12,
    "articulo": { "id": 7, "titulo": "Anillo de plata con circonita", "precio": 45, "estado": "publicado", "foto_portada": "/uploads/seed-01.jpg" },
    "otro_usuario": { "id": 5, "nombre_usuario": "ana_joyas", "foto_url": null },
    "soy": "comprador",
    "ultimo_mensaje": { "texto": "¿Sigue disponible?", "id_emisor": 3, "fecha_creacion": "2026-11-24T18:30:00.000Z" },
    "sin_leer": 2,
    "fecha_creacion": "2026-11-24T18:30:00.000Z"
}
```
- `otro_usuario` es el vendedor si `soy` es `comprador`, y el comprador si `soy` es `vendedor`.
- `ultimo_mensaje` es `null` si la conversación todavía no tiene mensajes.
- `sin_leer` cuenta los mensajes que me han enviado y no he leído.

**Mensaje**:
```json
{
    "id": 41,
    "id_conversacion": 12,
    "id_emisor": 3,
    "texto": "¿Sigue disponible?",
    "leido": false,
    "fecha_creacion": "2026-11-24T18:30:00.000Z"
}
```

**Notificación**:
```json
{
    "id": 9,
    "tipo": "mensaje",
    "texto": "usuario te ha escrito sobre «Anillo de plata con circonita»",
    "enlace": "/mensajes/12",
    "leida": false,
    "fecha_creacion": "2026-11-24T18:30:00.000Z"
}
```
`enlace` es la ruta del front a la que lleva la notificación (puede ser `null`).

Valores posibles de `tipo`: `mensaje`, `cambio_estado`, `moderacion`.

## Conversaciones

### Abrir una conversación


Method: POST
Url: /api/conversaciones
Headers: Authorization: Bearer <token>
Body:
```json
{ "id_articulo": 7 }
```
Es el botón «Contactar con el vendedor». Si ya existe una conversación tuya sobre ese artículo, devuelve esa en lugar de crear otra.

Response (201 si se crea, 200 si ya existía): la conversación (ver [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api)).

Errores:
- 400: falta `id_articulo` o no es un número
- 401: sin token
- 403: el artículo es tuyo
- 404: el artículo no existe o no está publicado

### Bandeja de conversaciones

Method: GET
Url: /api/conversaciones
Headers: Authorization: Bearer <token>

Response (200): array de conversaciones (como comprador y como vendedor), de la que tiene el mensaje más reciente a la más antigua. Cada una con el formato de [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api).

### Total de mensajes sin leer

Method: GET
Url: /api/conversaciones/sin-leer
Headers: Authorization: Bearer <token>

Response (200):
```json
{ "sin_leer": 3 }
```
Es el aviso de la cabecera del front.

### Una conversación

Method: GET
Url: /api/conversaciones/:idConversacion
Headers: Authorization: Bearer <token>

Response (200): la conversación (ver [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api)).

Errores:
- 400: el id de la conversación no es un número
- 403: no participas en la conversación
- 404: la conversación no existe

### Mensajes de una conversación

Method: GET
Url: /api/conversaciones/:idConversacion/mensajes
Headers: Authorization: Bearer <token>

Response (200): array de mensajes, del más antiguo al más reciente. Cada uno con el formato de [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api).

Errores:
- 400: el id de la conversación no es un número
- 403: no participas en la conversación
- 404: la conversación no existe

### Marcar una conversación como leída

Method: PATCH
Url: /api/conversaciones/:idConversacion/leida
Headers: Authorization: Bearer <token>

Marca como leídos los mensajes que te ha enviado la otra persona. Los tuyos no se tocan.

Response (200):
```json
{ "message": "Conversación marcada como leída" }
```

Errores:
- 400: el id de la conversación no es un número
- 403: no participas en la conversación
- 404: la conversación no existe

## Notificaciones

### Mis notificaciones

Method: GET
Url: /api/notificaciones
Headers: Authorization: Bearer <token>

Response (200): array con las 50 notificaciones más recientes, de la más nueva a la más antigua. Cada una con el formato de [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api).

### Total de notificaciones sin leer

Method: GET
Url: /api/notificaciones/sin-leer
Headers: Authorization: Bearer <token>

Response (200):
```json
{ "sin_leer": 2 }
```

### Marcar una notificación como leída

Method: PATCH
Url: /api/notificaciones/:idNotificacion/leida
Headers: Authorization: Bearer <token>

Response (200): la notificación actualizada (ver [Objetos de mensajería](#objetos-de-mensajería-que-devuelve-la-api)).

Errores:
- 400: el id de la notificación no es un número
- 403: la notificación no es tuya
- 404: la notificación no existe

### Marcar todas como leídas

Method: PATCH
Url: /api/notificaciones/leidas
Headers: Authorization: Bearer <token>

Response (200):
```json
{ "message": "Notificaciones marcadas como leídas" }
```

### Cuándo se crea una notificación

Las crea siempre el back con `crearNotificacion(idUsuario, tipo, texto, enlace)` (`src/socket/notificaciones.js`): la guarda en la tabla `notificacion` y se la envía al usuario con el evento `notificacion_nueva`.

| Cuándo | A quién | `tipo` | `texto` (ejemplo) | `enlace` |
|---|---|---|---|---|
| Primer mensaje de una conversación | Al vendedor | `mensaje` | usuario te ha escrito sobre «Anillo de plata con circonita» | `/mensajes/:idConversacion` |
| Un artículo se marca como vendido | A los compradores que tenían conversación sobre él | `cambio_estado` | «Anillo de plata con circonita» se ha vendido | `/articulos/:idArticulo` |
| Alguien reporta un artículo publicado | Al dueño del artículo | `moderacion` | Tu artículo «Anillo de plata con circonita» está en revisión por un reporte | `/mis-articulos` |
| Decisión de moderación | Al afectado (dueño del artículo, usuario reportado o el otro participante de la conversación) | `moderacion` | Se ha retirado «Anillo de plata con circonita»: la descripción no coincide | `/mis-articulos` en artículos, `null` en los demás |

## Tiempo real (socket.io)

El servidor de sockets está en el mismo puerto que la API: `http://localhost:3000`. Solo acepta conexiones de `http://localhost:4200`.

**Conectarse** (con el token del login):
```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:3000', { auth: { token } });
```
Si el token falta, no es válido o el usuario está bloqueado, la conexión falla con `connect_error` y uno de estos mensajes: `Debes iniciar sesión`, `La sesión no es válida o ha caducado`, `Usuario no válido`.

Cada usuario entra en su sala (`usuario:<id>`), así que recibe los eventos en todas sus pestañas abiertas.

**Eventos** (nombres en `src/socket/events.js`):

| Evento | Dirección | Datos | Cuándo |
|---|---|---|---|
| `mensaje_enviar` | Front → back | `{ "id_conversacion": 12, "texto": "¿Sigue disponible?" }` | Al enviar un mensaje |
| `mensaje_nuevo` | Back → front | El mensaje guardado | A los dos participantes, también a quien lo envía |
| `error_mensaje` | Back → front | `{ "message": "...", "id_conversacion": 12 }` | Solo a quien lo envía, si no se ha podido guardar |
| `notificacion_nueva` | Back → front | La notificación | Al usuario de la notificación |

`mensaje_enviar` falla con `error_mensaje` si el texto está vacío o tiene más de 1000 caracteres, si la conversación no existe o si no participas en ella.

Para probar los sockets no vale REST Client: hay scripts con `socket.io-client` en `scripts/` (`prueba-socket.mjs` para la conexión y `prueba-mensajes.mjs` para el chat y el aviso del primer mensaje).


## Administración · Categorías (Sprint 4)

Las tres rutas necesitan `Authorization: Bearer <token>` y rol `administrador`. Sin token devuelven 401 y con otro rol, 403. La lista sigue siendo `GET /api/categorias`.

### Crear una categoría

Method: POST
Url: /api/admin/categorias
Headers: Authorization: Bearer <token>
Body:
```json
{ "nombre": "Pulseras" }
```

Response (201):
```json
{ "message": "Categoría creada", "categoria": { "id": 5, "nombre": "Pulseras" } }
```

Errores:
- 400: falta el nombre, está vacío o tiene más de 80 caracteres
- 409: ya existe una categoría con ese nombre

### Editar una categoría

Method: PUT
Url: /api/admin/categorias/:idCategoria
Headers: Authorization: Bearer <token>
Body: `{ "nombre": "Pulseras y brazaletes" }`

Response (200):
```json
{ "message": "Categoría actualizada", "categoria": { "id": 5, "nombre": "Pulseras y brazaletes" } }
```

Errores:
- 400: el id no es un número, falta el nombre, está vacío o tiene más de 80 caracteres
- 404: la categoría no existe
- 409: ya existe otra categoría con ese nombre

### Borrar una categoría

Method: DELETE
Url: /api/admin/categorias/:idCategoria
Headers: Authorization: Bearer <token>

Response (200):
```json
{ "message": "Categoría borrada" }
```

Errores:
- 400: el id no es un número
- 404: la categoría no existe
- 409: la categoría tiene artículos y no se puede borrar

## Reportes (Sprint 4)

Cualquier usuario con sesión puede reportar un artículo, a otro usuario o una conversación en la que participa. Los reportes los revisa después un moderador (ver Moderación).

| Método y URL | Qué hace | Quién |
|---|---|---|
| `POST /api/reportes` | Reportar un artículo, un usuario o una conversación | Con sesión |

### Objeto reporte

```json
{
    "id": 9,
    "tipo": "articulo",
    "id_articulo": 13,
    "id_usuario_reportado": null,
    "id_conversacion": null,
    "motivo": "Las fotos parecen sacadas de una tienda online, no son del artículo.",
    "estado": "pendiente",
    "fecha_creacion": "2026-11-30T10:00:00.000Z"
}
```
- `tipo`: `articulo`, `usuario` o `conversacion`. Según el tipo, solo uno de los tres ids tiene valor y los otros dos son `null` (lo comprueba la tabla con `chk_reporte_destino`).
- `estado`: `pendiente` al crearlo; `resuelto` cuando lo resuelve un moderador.

### Reportar

Method: POST
Url: /api/reportes
Headers: Authorization: Bearer <token>
Body (solo va el id que corresponde al tipo):
```json
{ "tipo": "articulo", "id_articulo": 13, "motivo": "Las fotos no son del artículo." }
```
```json
{ "tipo": "usuario", "id_usuario_reportado": 7, "motivo": "Me pidió pagar fuera de la plataforma." }
```
```json
{ "tipo": "conversacion", "id_conversacion": 1, "motivo": "Mensajes insistentes." }
```
`motivo` es obligatorio, de 255 caracteres como máximo.

Qué pasa al reportar un **artículo publicado**:
- El reporte se guarda y el artículo pasa a `en_revision` en una **transacción**: si falla una de las dos cosas, no se guarda ninguna.
- Al estar en revisión deja de salir en la búsqueda y su dueño ya no puede editarlo (409).
- Al dueño le llega una notificación de tipo `moderacion` (ver «Cuándo se crea una notificación»).

Si el artículo ya estaba `en_revision` o `vendido`, el reporte se guarda igual, pero el estado no cambia.

Al reportar un usuario o una conversación solo se guarda el reporte: no cambia nada más y no se avisa a nadie.

Response (201): el reporte creado.

Errores:
- 400: el `tipo` no es válido, falta el id que corresponde al tipo (o es un número no válido), llega un id que no corresponde al tipo, o el `motivo` está vacío o pasa de 255 caracteres
- 401: sin token
- 403: te reportas a ti, reportas tu propio artículo o una conversación en la que no participas
- 404: el artículo no existe o no es visible (borrador o retirado), el usuario no existe o está eliminado, o la conversación no existe
- 409: ya tienes un reporte pendiente sobre ese mismo artículo, usuario o conversación

## Moderación (Sprint 4)

El moderador revisa los reportes pendientes, decide qué hacer con cada uno y consulta el historial de decisiones. Todas las rutas necesitan `Authorization: Bearer <token>` y rol `moderador` o `administrador`: sin token devuelven 401 y con otro rol, 403.

| Método y URL | Qué hace | Quién |
|---|---|---|
| `GET /api/moderacion/reportes?estado=pendiente` | Reportes pendientes o resueltos | Moderador o admin |
| `GET /api/moderacion/reportes/:idReporte` | Un reporte con todos sus datos | Moderador o admin |
| `POST /api/moderacion/reportes/:idReporte/accion` | Decidir sobre un reporte | Moderador o admin |
| `GET /api/moderacion/historial` | Decisiones tomadas, de la más reciente a la más antigua | Moderador o admin |

### Objeto reporte de moderación

Es el [objeto reporte](#objeto-reporte) con más datos para que el moderador pueda decidir sin hacer más peticiones:

```json
{
    "id": 9,
    "tipo": "articulo",
    "id_articulo": 13,
    "id_usuario_reportado": null,
    "id_conversacion": null,
    "motivo": "Las fotos parecen sacadas de una tienda online, no son del artículo.",
    "estado": "pendiente",
    "fecha_creacion": "2026-11-30T10:00:00.000Z",
    "denunciante": { "id": 3, "nombre_usuario": "usuario" },
    "destino": {
        "articulo": { "id": 13, "titulo": "Pendientes largos de cristal", "estado": "en_revision", "foto_portada": "/uploads/seed-13.jpg" }
    },
    "afectado": { "id": 6, "nombre_usuario": "luis_joyas", "bloqueado": false },
    "otros_pendientes": 0,
    "accion": null
}
```

- `destino` lleva una sola clave según el `tipo`:
  - `articulo`: `{ "articulo": { "id", "titulo", "estado", "foto_portada" } }`
  - `usuario`: `{ "usuario": { "id", "nombre_usuario", "foto_url" } }`
  - `conversacion`: `{ "conversacion": { "id", "articulo": { "id", "titulo" }, "comprador": { "id", "nombre_usuario" }, "vendedor": { "id", "nombre_usuario" } } }`
- `afectado` es el usuario al que le afecta la decisión (al que se avisa o se bloquea):
  - artículo: su dueño
  - usuario: el usuario reportado
  - conversación: el participante que **no** ha hecho el reporte
- `otros_pendientes`: cuántos reportes pendientes más hay sobre el mismo artículo, usuario o conversación (se resuelven todos con la misma decisión).
- `accion` es `null` si está pendiente. Si está resuelto:

```json
"accion": {
    "id": 4,
    "accion": "retirar",
    "comentario": "La descripción no coincide con el artículo.",
    "moderador": { "id": 2, "nombre_usuario": "moderador" },
    "fecha_creacion": "2026-11-27T10:00:00.000Z"
}
```

Nunca se devuelve el email de ningún usuario.

### Listar reportes

Method: GET
Url: /api/moderacion/reportes?estado=pendiente
Headers: Authorization: Bearer <token>

- `estado`: `pendiente` (por defecto) o `resuelto`.
- Pendientes: del más antiguo al más reciente (se atienden por orden de llegada).
- Resueltos: del más reciente al más antiguo.

Response (200): array de reportes con el formato de [Objeto reporte de moderación](#objeto-reporte-de-moderación).

Errores:
- 400: `estado` no es `pendiente` ni `resuelto`

### Un reporte

Method: GET
Url: /api/moderacion/reportes/:idReporte
Headers: Authorization: Bearer <token>

Response (200): el reporte con el formato de [Objeto reporte de moderación](#objeto-reporte-de-moderación). Si es de tipo `conversacion`, lleva además `mensajes`: los mensajes de la conversación, del más antiguo al más reciente, con el formato del [objeto mensaje](#objetos-de-mensajería-que-devuelve-la-api).

Errores:
- 400: el id no es un número
- 404: el reporte no existe

### Decidir sobre un reporte

Method: POST
Url: /api/moderacion/reportes/:idReporte/accion
Headers: Authorization: Bearer <token>
Body:
```json
{ "accion": "retirar", "comentario": "La descripción no coincide con el artículo." }
```

- `accion`: `mantener`, `retirar`, `avisar_usuario` o `bloquear_usuario`. `retirar` solo vale para reportes de tipo `articulo`.
- `comentario`: obligatorio, de 1000 caracteres como máximo. Se guarda en el historial y es el texto que le llega al afectado en el aviso.

Qué hace cada acción:

| `accion` | Artículo | Usuario o conversación | Aviso al afectado |
|---|---|---|---|
| `mantener` | Si estaba `en_revision`, vuelve a `publicado` | Nada | Solo en artículos: «Tu artículo «…» vuelve a estar publicado» |
| `retirar` | Pasa a `retirado` | — (400) | «Se ha retirado «…»: comentario» |
| `avisar_usuario` | Si estaba `en_revision`, vuelve a `publicado` | Nada | «Aviso de moderación: comentario» |
| `bloquear_usuario` | Se bloquea al afectado | Se bloquea al afectado | «Tu cuenta ha sido bloqueada: comentario» |

Al bloquear a un usuario: `bloqueado = true` (`setBloqueado`), sus artículos `publicado` y `en_revision` pasan a `retirado`, y si está conectado se le cierra el socket. Ya no puede entrar (el login da 403).

Todo va en una **transacción**: se guarda la acción, se marcan como `resuelto` **todos** los reportes pendientes del mismo artículo, usuario o conversación (cada uno con su fila en `accion_moderacion`, con la misma acción y comentario) y se aplica el efecto. Si algo falla, no se guarda nada. El aviso al afectado (tipo `moderacion`, enlace `/mis-articulos` en artículos y `null` en los demás) se envía cuando la transacción ha terminado bien.

Response (201):
```json
{
    "message": "Decisión guardada",
    "resueltos": 2,
    "reporte": { "...": "el reporte ya resuelto, con el formato de Objeto reporte de moderación" }
}
```
`resueltos` es el número de reportes que se han cerrado con esta decisión (este y los otros pendientes del mismo destino).

Errores:
- 400: el id no es un número, `accion` no es válida, `retirar` en un reporte que no es de un artículo, o falta el `comentario`, está vacío o pasa de 1000 caracteres
- 403: el reporte lo hiciste tú, o el afectado eres tú
- 404: el reporte no existe
- 409: el reporte ya está resuelto, o se intenta bloquear a un moderador o administrador

### Historial

Method: GET
Url: /api/moderacion/historial
Headers: Authorization: Bearer <token>

Response (200): array con las 100 decisiones más recientes:
```json
[
    {
        "id": 4,
        "accion": "retirar",
        "comentario": "La descripción no coincide con el artículo.",
        "fecha_creacion": "2026-11-27T10:00:00.000Z",
        "moderador": { "id": 2, "nombre_usuario": "moderador" },
        "reporte": {
            "id": 6,
            "tipo": "articulo",
            "motivo": "La piedra es de plástico y se anuncia como zafiro.",
            "destino": { "articulo": { "id": 12, "titulo": "Anillo ajustable con piedra azul", "estado": "retirado", "foto_portada": "/uploads/seed-12.jpg" } },
            "afectado": { "id": 5, "nombre_usuario": "ana_joyas", "bloqueado": false }
        }
    }
]
```
## Administración de usuarios (Sprint 4)

Todas las rutas requieren `Authorization: Bearer <token>` y rol `administrador`. Sin token devuelven 401; con un rol sin permiso, 403. Nunca se devuelve `password_hash`.

| Método y URL | Qué hace | Quién |
|---|---|---|
| `GET /api/admin/usuarios` | Listar usuarios con búsqueda, filtros y paginación | Administrador |
| `PATCH /api/admin/usuarios/:idUsuario/rol` | Cambiar el rol de un usuario | Administrador |
| `PATCH /api/admin/usuarios/:idUsuario/bloqueo` | Bloquear o desbloquear un usuario | Administrador |
| `DELETE /api/admin/usuarios/:idUsuario` | Borrado lógico de un usuario (`eliminado = true`) | Administrador |

### Listar usuarios

Method: GET
Url: /api/admin/usuarios
Headers: Authorization: Bearer <token>

Parámetros de la URL, todos opcionales:
- `q`: texto a buscar en `nombre_usuario` o `email`
- `rol`: `usuario`, `moderador` o `administrador`
- `bloqueado`: `true` o `false`
- `eliminado`: `true` o `false` (por defecto no se muestran los usuarios eliminados salvo que se filtre explícitamente por ellos)
- `pagina`: entero desde 1 (por defecto `1`)
- `por_pagina`: por defecto `12`, máximo `48`

Response (200):
```json
{
    "usuarios": [
        {
            "id": 3,
            "nombre_usuario": "usuario",
            "email": "usuario@test.com",
            "rol": "usuario",
            "bloqueado": false,
            "eliminado": false,
            "foto_url": null,
            "ubicacion": "Sevilla",
            "fecha_creacion": "2026-11-16T10:00:00.000Z"
        }
    ],
    "total": 15,
    "pagina": 1,
    "por_pagina": 12
}
```

Errores:
- 400: algún parámetro de filtro o paginación no es válido
- 401: sin token o token no válido
- 403: el usuario no tiene rol `administrador`

### Cambiar rol de un usuario

Method: PATCH
Url: /api/admin/usuarios/:idUsuario/rol
Headers: Authorization: Bearer <token>
Body:
```json
{ "rol": "moderador" }
```

Valores permitidos para `rol`: `usuario`, `moderador`, `administrador`.

Response (200):
```json
{
    "message": "Rol actualizado",
    "usuario": {
        "id": 3,
        "nombre_usuario": "usuario",
        "email": "usuario@test.com",
        "rol": "moderador",
        "bloqueado": false,
        "eliminado": false
    }
}
```

Errores:
- 400: `idUsuario` no es un número válido o `rol` no es válido
- 401: sin token o token no válido
- 403: el usuario no tiene rol `administrador`
- 404: el usuario no existe o está eliminado
- 409: el administrador intenta quitarse o cambiarse su propio rol

### Bloquear o desbloquear un usuario

Method: PATCH
Url: /api/admin/usuarios/:idUsuario/bloqueo
Headers: Authorization: Bearer <token>
Body:
```json
{ "bloqueado": true }
```

Response (200):
```json
{
    "message": "Estado de bloqueo actualizado",
    "usuario": {
        "id": 3,
        "nombre_usuario": "usuario",
        "email": "usuario@test.com",
        "rol": "usuario",
        "bloqueado": true,
        "eliminado": false
    }
}
```

Errores:
- 400: `idUsuario` no es un número válido o `bloqueado` no es booleano
- 401: sin token o token no válido
- 403: el usuario no tiene rol `administrador`
- 404: el usuario no existe o está eliminado
- 409: el administrador intenta bloquearse a sí mismo

### Borrar un usuario (borrado lógico)

Method: DELETE
Url: /api/admin/usuarios/:idUsuario
Headers: Authorization: Bearer <token>

Marca al usuario como `eliminado = true`. Un usuario eliminado no puede iniciar sesión (el login devuelve 403) y no aparece en la lista salvo que se filtre por él.

Response (200):
```json
{ "message": "Usuario eliminado" }
```

Errores:
- 400: `idUsuario` no es un número válido
- 401: sin token o token no válido
- 403: el usuario no tiene rol `administrador`
- 404: el usuario no existe o ya está eliminado
- 409: el administrador intenta borrarse a sí mismo

## Favoritos

Un usuario con sesión puede guardar artículos que le interesan y verlos después en «Mis favoritos». Todas las rutas necesitan `Authorization: Bearer <token>`: sin token devuelven 401.

| Método y URL | Qué hace | Quién |
|---|---|---|
| `GET /api/favoritos` | Mis favoritos | Con sesión |
| `POST /api/favoritos/:idArticulo` | Guardar un artículo en favoritos | Con sesión, no el dueño |
| `DELETE /api/favoritos/:idArticulo` | Quitar un artículo de favoritos | Con sesión |

### Mis favoritos

Method: GET
Url: /api/favoritos
Headers: Authorization: Bearer <token>

Response (200): array de artículos en formato tarjeta (ver [Objetos de artículo](#objetos-de-artículo-que-devuelve-la-api)), del guardado más reciente al más antiguo. Solo salen los `publicado` y los `vendido`: si un favorito se retira o pasa a revisión, deja de salir.

### Guardar en favoritos

Method: POST
Url: /api/favoritos/:idArticulo
Headers: Authorization: Bearer <token>

Si ya estaba en favoritos, responde igual y no lo duplica.

Response (201):
```json
{ "message": "Guardado en favoritos" }
```

Errores:
- 400: el id no es un número
- 403: el artículo es tuyo
- 404: el artículo no existe o no está publicado

### Quitar de favoritos

Method: DELETE
Url: /api/favoritos/:idArticulo
Headers: Authorization: Bearer <token>

Si no estaba en favoritos, responde igual.

Response (200):
```json
{ "message": "Quitado de favoritos" }
```

Errores:
- 400: el id no es un número

## Módulos todavía pendientes

En el código recibido hay routers de Express creados para estos módulos, pero **no contienen endpoints** todavía:

| Módulo | Prefijo previsto en el backend | Estado en el ZIP recibido |
| --- | --- | --- |
| Artículos | `/api/articulos` | Sprint 2: contrato definido arriba |
| Categorías | `/api/categorias` | Sprint 2: contrato definido arriba |
| Fotos de artículos | `/api/fotos` | Sprint 2: contrato definido arriba |
| Búsqueda | — | Se elimina: la búsqueda es `GET /api/articulos` con filtros |
| Conversaciones | `/api/conversaciones` | Sprint 3: contrato definido arriba |
| Mensajes | — | Se elimina: los mensajes son `/api/conversaciones/:idConversacion/mensajes` |
| Notificaciones | `/api/notificaciones` | Sprint 3: contrato definido arriba |
| Reportes | `/api/reportes` | Sprint 4: contrato definido arriba |
| Moderación | `/api/moderacion` | Sprint 4: contrato definido arriba |
| Administración | `/api/admin` | Sprint 4: contrato definido arriba |
| Favoritos | `/api/favoritos` | Sprint 4 (opcional): contrato definido arriba |

Cuando cada responsable implemente un endpoint, añadirá en este documento **Method, Url, Headers, Body, Response y Errores**, igual que los ejemplos de Auth y Usuarios. No hay que inventar rutas ni respuestas mientras sigan pendientes.

## Prueba manual rápida

Con el backend en marcha (`localhost:3000`) y después de ejecutar `db/schema.sql` y `db/seed.sql`:

```bash
# Iniciar sesión con una cuenta de prueba (rol usuario)
curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"usuario@test.com","password":"12345678"}'
```

El resultado debe incluir `token` y `usuario`. Después hay que copiar el token de la respuesta:

```bash
curl http://localhost:3000/api/usuarios/perfil \
  -H 'Authorization: Bearer PEGA_AQUI_EL_TOKEN'
```

También hay cuentas sembradas para `moderador@test.com` y `admin@test.com` (misma contraseña de pruebas). El registro público crea usuarios con rol `usuario`; los otros dos roles se prueban con las cuentas de `db/seed.sql`.

El script `scripts/prueba-api.mjs` automatiza estas llamadas cuando se dispone de MySQL y el servidor en marcha.

## Notas de implementación: búsqueda (Sprint 2, Adel)

**Method:** GET
**Url:** `/api/articulos`
**Headers:** no requiere sesión
**Body:** ninguno

La ruta permite listar únicamente los artículos con `estado = 'publicado'`.
Está montada en `articulos.routes.js`, no existe una ruta separada `/api/busqueda`.

| Parámetro | Tipo y valores admitidos | Por defecto |
| --- | --- | --- |
| `q` | Texto de hasta 120 caracteres; máximo 10 palabras | Sin filtro |
| `id_categoria` | Entero positivo | Sin filtro |
| `precio_min` / `precio_max` | Números entre 0 y 99999999.99, con hasta 2 decimales | Sin filtro |
| `estado_conservacion` | `nuevo`, `como_nuevo`, `buen_estado`, `aceptable` | Sin filtro |
| `ubicacion` | Texto de hasta 100 caracteres | Sin filtro |
| `id_vendedor` | Entero positivo | Sin filtro |
| `orden` | `recientes`, `precio_asc`, `precio_desc` | `recientes` |
| `pagina` | Entero de 1 a 1000000 | 1 |
| `por_pagina` | Entero de 1 a 48 | 12 |

Las palabras de `q` se buscan en **título, descripción y nombre de categoría**.
Para hacer coincidir algunos plurales se quita `es` o `s` al final de cada palabra:
`collares` busca `collar` y `anillos` busca `anillo`.
Si se buscan varias palabras, el artículo debe coincidir con todas ellas (pueden estar en distintos campos).

La búsqueda usa parámetros SQL (`?`) para todos los datos del usuario.
El orden se elige únicamente entre tres columnas predefinidas, nunca con texto libre.
Los resultados con el mismo precio se ordenan también por id, para que la paginación sea estable.

**Response (200):**
```json
{
  "articulos": [
    {
      "id": 1,
      "titulo": "Anillo de plata con circonita",
      "precio": 45,
      "estado_conservacion": "como_nuevo",
      "estado": "publicado",
      "ubicacion": "Madrid",
      "foto_portada": "/uploads/seed-01.jpg",
      "vendedor": { "id": 5, "nombre_usuario": "ana_joyas" }
    }
  ],
  "total": 1,
  "pagina": 1,
  "por_pagina": 12
}
```
`precio` se envía como número, no como cadena. Si no hay resultados, `articulos` es un array vacío y `total` es 0.

**Errores:**
- 400: cualquier filtro inválido, por ejemplo `orden=otro`, `pagina=0`, `por_pagina=49`, `precio_min=abc`, valores duplicados o `precio_min > precio_max`.
- 500: error interno o de base de datos (manejado por Express).

**Fotos de artículos:** se permiten **5 imágenes como máximo por artículo**, de **2 MB cada una**.
Formatos: JPG, PNG y WEBP; campo del formulario: `fotos`.
Las imágenes de muestra del seed se guardan en `db/fotos-seed/`; para mostrarlas se copian a `uploads/` siguiendo el README.

Para probar los filtros y sus errores, usar `requests/busqueda.http`.
Para el recorrido completo (crear borrador → subir foto → publicar → buscar → detalle → vender → borrar), usar las rutas documentadas en Artículos y Fotos y una base de datos de prueba.

## Estadísticas de administración (Sprint 4)

### Consultar estadísticas

Method: GET

Url: `/api/admin/estadisticas`

Headers: `Authorization: Bearer <token>`

Body: ninguno. Solo puede acceder un administrador.

Response (200), ejemplo de formato (los números dependen de la base de datos):

```json
{
  "usuarios": { "total": 7, "nuevos_30_dias": 5, "bloqueados": 1 },
  "articulos_por_estado": {
    "borrador": 1, "publicado": 10, "en_revision": 2, "retirado": 1, "vendido": 1
  },
  "vendidos_por_mes": [{ "mes": "2026-11", "total": 1 }],
  "reportes": { "pendiente": 3, "resuelto": 4 },
  "acciones_moderacion": {
    "mantener": 1, "retirar": 1, "avisar_usuario": 1, "bloquear_usuario": 1
  },
  "categorias": [
    { "id": 1, "nombre": "Anillos", "total": 4 },
    { "id": 2, "nombre": "Collares", "total": 3 }
  ]
}
```

| Campo | Qué devuelve |
| --- | --- |
| `usuarios.total` | Número de usuarios no eliminados, de cualquier rol. Incluye bloqueados. |
| `usuarios.nuevos_30_dias` | Usuarios no eliminados creados en los últimos 30 días (fecha del servidor). |
| `usuarios.bloqueados` | Usuarios bloqueados que no están eliminados. |
| `articulos_por_estado` | Número de artículos en cada estado: `borrador`, `publicado`, `en_revision`, `retirado`, `vendido`. |
| `vendidos_por_mes[].mes` | Mes en formato `YYYY-MM`, ordenado del más antiguo al más reciente. Solo meses con vendidos registrados. |
| `vendidos_por_mes[].total` | Número de artículos actualmente vendidos cuya última actualización corresponde a ese mes. |
| `reportes.pendiente`, `reportes.resuelto` | Número de reportes de cada estado. |
| `acciones_moderacion` | Número de acciones de cada tipo: `mantener`, `retirar`, `avisar_usuario`, `bloquear_usuario`. |
| `categorias[].id`, `categorias[].nombre`, `categorias[].total` | Hasta cinco categorías con más artículos (todos los estados), de mayor a menor total. En caso de empate, por id ascendente. |

Los contadores son números. Si no existen registros para un estado o una acción, su valor es 0. Si no hay vendidos o categorías con artículos, se devuelve un array vacío en ese campo.

**Nota sobre vendidos por mes:** el esquema actual no guarda una fecha de venta independiente. Se utiliza `articulo.fecha_actualizacion` para los artículos en estado `vendido`, como aproximación. Si una operación posterior modifica un artículo vendido, el mes puede cambiar. No es un histórico de transacciones ni incluye artículos borrados. Para tener un histórico exacto habría que acordar y guardar `fecha_venta` o una tabla de ventas.

Errores:
- 401: falta el token, no es válido o la cuenta no puede iniciar sesión.
- 403: el usuario no tiene el rol administrador.
- 500: error del servidor al consultar los datos.

Pruebas: `requests/admin-estadisticas.http`, con el backend y MySQL en funcionamiento y el seed de desarrollo cargado.
