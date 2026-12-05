# Taller Final Node.js — Backend de Gestión de Personal

Backend distribuido en **tres microservicios independientes en Node.js + Express** (CommonJS), desplegados por separado en **Render**, con persistencia en **PostgreSQL (Supabase)** organizada en dos esquemas aislados y autenticación mediante **JWT (HS256)**, verificación de correo con **EmailJS** y **OAuth 2.0** (Authorization Code).

---

## 1. Arquitectura y diagrama

```mermaid
flowchart LR
  Cliente["Cliente (App / Postman / Navegador)"]

  subgraph Render["Render (3 Web Services independientes)"]
    Auth["srv-autenticacion\n(rama: srv-autenticacion)"]
    Gestion["srv-gestion\n(rama: srv-gestion)"]
    Reportes["srv-reportes\n(rama: srv-reportes)"]
  end

  subgraph Supabase["Supabase PostgreSQL"]
    SchAuth[("Esquema: authentication")]
    SchGest[("Esquema: personal_management")]
  end

  EmailJS["EmailJS API (@emailjs/nodejs)"]
  OAuth["Google / Facebook OAuth 2.0"]

  Cliente -->|"Registro, verificar, login, OAuth"| Auth
  Cliente -->|"CRUD con Bearer JWT"| Gestion
  Cliente -->|"GET /api/reportes/personas (Bearer JWT)"| Reportes
  Reportes -->|"HTTPS GET /api/usuarios/completo\n(reenvia Bearer JWT)"| Gestion

  Auth --> SchAuth
  Gestion --> SchGest
  Auth --> EmailJS
  Auth --> OAuth
```

### Microservicios y despliegue

| Servicio | Rama | Plataforma | URL desplegada | Puerto local | Esquema BD |
| --- | --- | --- | --- | --- | --- |
| `srv-autenticacion` | `srv-autenticacion` | Render | https://srv-autenticacion-bd1s.onrender.com | `3001` | `authentication` |
| `srv-gestion` | `srv-gestion` | Render | https://taller-final-node-srnb.onrender.com | `3000` | `personal_management` |
| `srv-reportes` | `srv-reportes` | Render | https://srv-reportes-31zx.onrender.com | `3002` | Sin base propia |

### Organización de ramas
- `main`: documentación (`README.md`), scripts SQL (`parametrization/`), colección Postman (`postman/`), evidencias (`docs/evidencias/`) y reporte de ejemplo (`docs/reporte_ejemplo.pdf`).
- `srv-autenticacion`, `srv-gestion`, `srv-reportes`: código fuente independiente de cada microservicio con `package.json`, `.env.example`, `.gitignore` y `src/` en la raíz. Las ramas **no se fusionan entre sí ni en `main`**.

---

## 2. Base de datos (Supabase PostgreSQL)

Los scripts de creación y datos de prueba están en [`parametrization/`](./parametrization):
1. [`parametrization/01_authentication.sql`](./parametrization/01_authentication.sql): crea el esquema `authentication` con las tablas `cuenta`, `identidad_oauth`, `verificacion_correo`, `oauth_state` y `oauth_codigo`.
2. [`parametrization/02_personal_management.sql`](./parametrization/02_personal_management.sql): crea el esquema `personal_management` con las tablas `usuario`, `telefono`, `red_social` y `perfil_social` (e incluye `TRUNCATE ... RESTART IDENTITY CASCADE` antes de los datos ficticios de prueba).

> **Nota de conexión:** En Render (servidor tradicional) se usa el **Session pooler** de Supabase (puerto `5432`) con SSL activo y consultas parametrizadas (`pg`). Cada servicio accede únicamente a su propio esquema.

---

## 3. Instalación local y despliegue

Requisitos: **Node.js >= 20.12** y acceso a PostgreSQL en Supabase.

### Ejecución local (en cada rama de servicio)
```bash
# 1. Clonar la rama deseada (ejemplo: srv-autenticacion)
git clone -b <nombre-rama> https://github.com/cristovalpayarez/taller_final_node.git <carpeta>
cd <carpeta>

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# (Editar .env con las credenciales reales, nunca subir .env al repositorio)

# 4. Ejecutar pruebas automatizadas (donde aplique) y arrancar el servicio
npm test
npm start
```

### Despliegue en Render
1. Crear un **Web Service** independiente por cada rama (`srv-autenticacion`, `srv-gestion`, `srv-reportes`) conectado al repositorio `cristovalpayarez/taller_final_node`.
2. Configurar **Build Command:** `npm install` y **Start Command:** `npm start` (dejar **Root Directory** vacío).
3. Cargar las variables de entorno de cada servicio en el panel **Environment** de Render (la plataforma inyecta `PORT` automáticamente).
4. Los servicios gratuitos de Render se suspenden tras 15 minutos de inactividad; `srv-reportes` usa `GESTION_TIMEOUT_MS=60000` para tolerar el arranque en frío de `srv-gestion`.

---

## 4. Variables de entorno

### `srv-autenticacion`
| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena PostgreSQL (Session pooler Supabase, puerto `5432`) |
| `DB_SCHEMA` | `authentication` |
| `SERVER_PORT` | Puerto local (`3001`; en Render se usa `PORT`) |
| `JWT_SECRET` | Secreto compartido HS256 (idéntico en los 3 servicios) |
| `JWT_EXPIRES_IN` | Vigencia del token (ej. `1h`) |
| `EMAILJS_SERVICE_ID` | ID del servicio configurado en EmailJS |
| `EMAILJS_TEMPLATE_ID` | ID de la plantilla de verificación en EmailJS |
| `EMAILJS_PUBLIC_KEY` | Public Key de EmailJS |
| `EMAILJS_PRIVATE_KEY` | Private Key de EmailJS |
| `OAUTH_BASE_URL` | URL pública base del servicio de autenticación |
| `APP_REDIRECT_URL` | Destino final tras el callback (`/api/auth/oauth/resultado`) |
| `GOOGLE_CLIENT_ID` | Client ID OAuth 2.0 de Google |
| `GOOGLE_CLIENT_SECRET` | Client Secret OAuth 2.0 de Google |
| `FACEBOOK_APP_ID` | Identificador de la app en Meta for Developers |
| `FACEBOOK_APP_SECRET` | Clave secreta de la app en Meta for Developers |
| `CORS_ORIGINS` | Orígenes permitidos separados por comas (vacío = cualquiera) |

### `srv-gestion`
| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena PostgreSQL (Session pooler Supabase, puerto `5432`) |
| `DB_SCHEMA` | `personal_management` |
| `SERVER_PORT` | Puerto local (`3000`; en Render se usa `PORT`) |
| `JWT_SECRET` | Secreto compartido HS256 (idéntico al de `srv-autenticacion`) |
| `CORS_ORIGINS` | Orígenes permitidos separados por comas |

### `srv-reportes`
| Variable | Descripción |
| --- | --- |
| `SERVER_PORT` | Puerto local (`3002`; en Render se usa `PORT`) |
| `JWT_SECRET` | Secreto compartido HS256 (idéntico al de `srv-autenticacion`) |
| `GESTION_BASE_URL` | URL HTTPS base de `srv-gestion` |
| `GESTION_TIMEOUT_MS` | Tiempo máximo de espera hacia gestión en ms (ej. `60000`) |
| `CORS_ORIGINS` | Orígenes permitidos separados por comas |

---

## 5. Configuración de servicios externos (EmailJS, Google y Facebook)

### EmailJS (`@emailjs/nodejs`)
1. Crear cuenta en [emailjs.com](https://www.emailjs.com/) y conectar el servicio de correo (Gmail).
2. En **Account → Security**, seleccionar **Server-side** (o **Hybrid**) para habilitar peticiones API desde backend con **Private Key**.
3. En **Email Templates**, crear una plantilla con:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Tu código de verificación`
   - **Variables en el cuerpo:** `{{nombre}}`, `{{codigo}}` y `{{minutos}}` (el backend envía 15 min, código de 6 dígitos guardado solo como hash SHA-256, máximo 5 intentos, un solo uso y anulación en reenvío).

### Google OAuth 2.0
1. En [Google Cloud Console](https://console.cloud.google.com/) → **Google Auth Platform / Pantalla de consentimiento OAuth**: crear app de tipo **Externo** y agregar los correos de prueba en **Usuarios de prueba**.
2. En **Clientes → Crear cliente (Aplicación web)**, registrar las **URIs de redireccionamiento autorizados**:
   - `https://srv-autenticacion-bd1s.onrender.com/api/auth/google/callback`
   - `http://localhost:3001/api/auth/google/callback`
3. Cargar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en variables de entorno.

### Facebook OAuth 2.0 (Meta for Developers)
1. En [developers.facebook.com](https://developers.facebook.com/) → crear app con caso de uso **Inicio de sesión con Facebook**, activar el permiso **`email`** junto a `public_profile`.
2. Registrar en **URI de redireccionamiento de OAuth válidos**:
   - `https://srv-autenticacion-bd1s.onrender.com/api/auth/facebook/callback`
3. Cargar `FACEBOOK_APP_ID` y `FACEBOOK_APP_SECRET` en variables de entorno.
4. El backend valida de forma explícita si Facebook no entrega correo electrónico (respondiendo `400` controlado). *(Nota de entrega: la lógica y pruebas unitarias de Facebook están completas en la rama `srv-autenticacion`; durante la entrega no fue posible habilitar la cuenta de Meta for Developers en el panel web por una restricción de verificación de dispositivo de Meta).*

---

## 6. Tabla de endpoints

### `srv-autenticacion`
| Método | Ruta | Auth | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/` | No | Estado del servicio | `200` |
| `POST` | `/api/auth/registro` | No | Crea cuenta sin verificar y emite código por EmailJS | `201`, `400`, `409` |
| `POST` | `/api/auth/verificar` | No | Verifica cuenta con código de 6 dígitos | `200`, `400` |
| `POST` | `/api/auth/reenviar-verificacion` | No | Anula código previo y envía uno nuevo | `200`, `400`, `502` |
| `POST` | `/api/auth/login` | No | Inicia sesión con correo y contraseña y emite JWT | `200`, `400`, `401`, `403` |
| `GET` | `/api/auth/perfil` | Bearer JWT | Devuelve los datos de la cuenta autenticada | `200`, `401`, `404` |
| `GET` | `/api/auth/google` | No | Genera `state` en BD y redirige a Google | `302`, `503` |
| `GET` | `/api/auth/google/callback` | No | Valida `state`, vincula cuenta y redirige con código de un solo uso | `302`, `400`, `403`, `409`, `502` |
| `GET` | `/api/auth/facebook` | No | Genera `state` en BD y redirige a Facebook | `302`, `503` |
| `GET` | `/api/auth/facebook/callback` | No | Valida `state`, controla ausencia de correo y redirige con código | `302`, `400`, `403`, `409`, `502` |
| `POST` | `/api/auth/oauth/token` | No | Canjea código temporal (5 min, 1 uso) por JWT | `200`, `400`, `404` |
| `GET` | `/api/auth/oauth/resultado` | No | Muestra el código OAuth recibido (o error de cancelación) | `200`, `400` |

### `srv-gestion` (todos bajo `/api` requieren `Authorization: Bearer <JWT>`)
| Método | Ruta | Descripción | Códigos HTTP |
| --- | --- | --- | --- |
| `GET` | `/` | Estado del servicio | `200` |
| `GET` | `/api/usuarios` | Lista personas activas (`estado = 1`) con edad calculada | `200`, `401` |
| `GET` | `/api/usuarios/completo` | Lista personas activas con teléfonos y perfiles (usado por reportes) | `200`, `401` |
| `GET` | `/api/usuarios/:id` | Detalle de una persona con teléfonos y perfiles | `200`, `400`, `401`, `404` |
| `POST` | `/api/usuarios` | Crea una persona | `201`, `400`, `401` |
| `PUT` | `/api/usuarios/:id` | Actualiza datos personales | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/usuarios/:id` | Borrado lógico (`estado = 0`) | `200`, `400`, `401`, `404` |
| `GET` | `/api/telefonos` | Lista todos los teléfonos | `200`, `401` |
| `GET` | `/api/telefonos/usuario/:usuarioId` | Lista teléfonos de una persona | `200`, `400`, `401` |
| `POST` | `/api/telefonos` | Registra un teléfono | `201`, `400`, `401` |
| `PUT` | `/api/telefonos/:id` | Actualiza un teléfono | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/telefonos/:id` | Elimina un teléfono | `200`, `400`, `401`, `404` |
| `GET` | `/api/redes-sociales` | Lista redes sociales | `200`, `401` |
| `POST` | `/api/redes-sociales` | Crea una red social | `201`, `400`, `401` |
| `PUT` | `/api/redes-sociales/:id` | Actualiza una red social | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/redes-sociales/:id` | Elimina una red social (`409` si tiene perfiles asociados) | `200`, `400`, `401`, `404`, `409` |
| `GET` | `/api/perfiles-sociales` | Lista perfiles sociales | `200`, `401` |
| `GET` | `/api/perfiles-sociales/usuario/:usuarioId` | Lista perfiles de una persona | `200`, `400`, `401` |
| `POST` | `/api/perfiles-sociales` | Crea perfil social (`409` si ya existe el par red/usuario) | `201`, `400`, `401`, `409` |
| `PUT` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | Actualiza la URL del perfil | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | Elimina un perfil social | `200`, `400`, `401`, `404` |

### `srv-reportes`
| Método | Ruta | Auth | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/` | No | Estado del servicio | `200` |
| `GET` | `/api/reportes/personas` | Bearer JWT | Descarga PDF (`reporte_personas_AAAA-MM-DD.pdf`) | `200`, `401`, `502`, `503` |

---

## 7. Patrones de diseño implementados

| Patrón | Servicio y archivo(s) | Problema que resuelve | Justificación |
| --- | --- | --- | --- |
| **Repository** | `srv-autenticacion`: `src/repositories/CuentaRepository.js`, `VerificacionRepository.js`, `OAuthRepository.js` | Mezclar consultas SQL de PostgreSQL con reglas de negocio en los servicios. | Aísla las consultas parametrizadas por esquema (`authentication`), usa `NOW()` de BD para vencimientos y permite probar toda la lógica con dobles en memoria sin red. |
| **Observer** | `srv-autenticacion`: `src/events/eventBus.js`, `src/container.js`, `src/services/registroService.js` | Acoplar el registro de cuenta al envío del correo de verificación (un fallo en EmailJS abortaría el alta). | Al emitir `cuenta.registrada`, el suscriptor genera y envía el código sin acoplar `RegistroService` con `CorreoService`; si EmailJS falla, la cuenta igual queda registrada e informa el reenvío. |
| **Strategy** | `srv-autenticacion`: `src/strategies/EstrategiaCorreo.js`, `EstrategiaOAuthBase.js`, `EstrategiaGoogle.js`, `EstrategiaFacebook.js`, `src/services/authService.js`, `src/services/oauthService.js` | Tener múltiples métodos de autenticación (correo/clave, Google, Facebook) con condicionales `if/else` dispersos. | Cada método implementa una estrategia intercambiable con contrato uniforme; agregar otro proveedor no modifica controladores ni la lógica de vinculación. |
| **Adapter** | `srv-autenticacion`: `src/adapters/perfilOAuthAdapter.js` (`GooglePerfilAdapter`, `FacebookPerfilAdapter`) | Google OIDC (`sub`, `email_verified`, `name`) y Facebook Graph (`id`, `email`, `name`) devuelven estructuras incompatibles. | Normaliza ambas respuestas al formato común `{ proveedor, proveedorUid, correo, nombre, correoVerificado }` para que `OAuthService` las procese igual. |
| **Facade** | `srv-reportes`: `src/services/reporteFacade.js` (`generarReporte`) | El controlador de reportes tendría que orquestar cliente HTTP, mapeo de entidades, manejo de fechas y construcción binaria PDF. | Expone una única llamada `generarReporte()` que encapsula la petición HTTPS autenticada a `srv-gestion`, la validación en `PersonaReporte` y el armado del PDF con `pdfkit`. |

---

## 8. Generación de PDF (`pdfkit`)

- **Paquete:** `pdfkit` (`^0.15.0`), declarado en `dependencies` de `srv-reportes/package.json`.
- **Justificación:** genera documentos PDF binarios directamente en memoria (`Buffer`) sin depender de binarios nativos pesados ni navegadores headless (ideal para despliegues gratuitos en Render).
- **Contenido del reporte:** título, fecha y hora en zona horaria de Colombia, correo de quien lo solicitó (extraído del JWT), total de personas, listado con nombre completo, fecha de nacimiento (`aaaa-mm-dd`), edad calculada, ciudad, teléfonos (número, tipo y estado Activo/Inactivo) y perfiles sociales (red y URL), etiqueta `"Sin registros"` cuando no hay datos, soporte completo para tildes y eñes, y paginación `"Página X de Y"`.
- **Ejemplo real generado desde Render:** [`docs/reporte_ejemplo.pdf`](./docs/reporte_ejemplo.pdf).

---

## 9. Formato uniforme de errores y seguridad

Todos los servicios responden errores en el formato estándar:
```json
{
  "error": "Mensaje descriptivo del error",
  "detalles": []
}
```
- Validación en servidor antes de tocar la base de datos (`400`, indicando el campo).
- Encapsulamiento mediante clases con campos privados (`#`) y getters/setters que validan (`Cuenta`, `Usuario`, `Telefono`, `RedSocial`, `PerfilSocial`, `PersonaReporte`).
- Manejo centralizado de errores (`errorHandler`) incluyendo JSON mal formado (`entity.parse.failed` → `400`), códigos de PostgreSQL (`23505` → `409`, `23503` → `400`/`409`) y fallos de comunicación entre microservicios (`502`/`503`).
- Consultas SQL 100 % parametrizadas y secretos gestionados únicamente mediante variables de entorno.

---

## 10. Entregables incluidos en `main`

- [`parametrization/`](./parametrization): scripts SQL idempotentes por esquema.
- [`postman/taller_final_node.postman_collection.json`](./postman/taller_final_node.postman_collection.json): colección lista para importar en Postman apuntando a los servicios desplegados (casos exitosos y de error).
- [`docs/reporte_ejemplo.pdf`](./docs/reporte_ejemplo.pdf): PDF descargado desde `srv-reportes` en Render.
- [`docs/evidencias/`](./docs/evidencias): capturas de pantalla de despliegues, flujo de autenticación, CRUD, errores controlados y reporte PDF.
