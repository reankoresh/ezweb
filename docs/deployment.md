# Configuración y despliegue

Guía completa para configurar las integraciones y desplegar la aplicación en producción.

## 1. Variables de entorno

Copia `.env.example` a `.env` y completa todas las variables. Resumen:

| Variable | Descripción |
| --- | --- |
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_ANON_KEY` | Clave anon (pública, expuesta al cliente) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave service-role (**solo servidor**) |
| `PUBLIC_SITE_URL` | URL pública de la app (usada en el callback OAuth) |
| `META_GRAPH_API_VERSION` | Versión de la Graph API (ej. `v26.0`) |
| `META_ACCESS_TOKEN` | Page Access Token de Facebook |
| `META_PAGE_ID` | ID de la página de Facebook |
| `WHATSAPP_PHONE_NUMBER_ID` | ID del número de WhatsApp Business |
| `WHATSAPP_ACCESS_TOKEN` | Token de WhatsApp Business Cloud API |
| `WHATSAPP_API_VERSION` | Versión de la Graph API para WhatsApp |
| `WHATSAPP_TEST_RECIPIENT` | Número destino de prueba (formato internacional) |
| `GOOGLE_CALENDAR_ID` | ID del calendario (o `primary`) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | JSON de la Service Account (una línea) |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | (alternativa) ruta al archivo JSON |

> En producción define las variables en el panel de tu plataforma de hosting
> (Vercel, Netlify, Render, etc.), nunca en el código.

## 2. Supabase

### 2.1 Crear el proyecto
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Copia `URL`, `anon` y `service_role` de *Settings → API* a `.env`.

### 2.2 Aplicar el esquema
```bash
# Con Supabase CLI (desde la carpeta del proyecto)
supabase link --project-ref <REF>
supabase db push
```
O pega los archivos de `supabase/migrations/` en orden en el **SQL Editor**.

El esquema crea:
- `profiles` (1:1 con `auth.users`, con `role`).
- `posts` (publicaciones con estado, canales e ids externos).
- `contact_messages` (formulario de contacto).
- Trigger que crea el perfil automáticamente al registrarse (rol `editor`).
- Políticas RLS que restringen el acceso según el rol.

### 2.3 Habilitar Google OAuth
1. *Authentication → Providers → Google*.
2. Actívalo e introduce el **Client ID** y **Client Secret** (de Google Cloud).
3. Añade a *Redirect URLs* (o *Authorized redirect URIs*):
   - `https://<REF>.supabase.co/auth/v1/callback` (URL de Supabase)
   - `http://localhost:4321/auth/callback` (desarrollo)

### 2.4 Promover al primer administrador
Tras crear el primer usuario, ejecuta en el SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'tu@email.com';
```

## 3. Meta Graph API (Facebook)

1. Crea una app en [developers.facebook.com](https://developers.facebook.com) (tipo *Business*).
2. Añade el producto **Facebook Login for Business** o usa el **Graph API Explorer**.
3. Consigue un token con los permisos `pages_show_list`, `pages_read_engagement` y `pages_manage_posts`.
4. Convierte el token en **larga duración**:
   ```
   GET https://graph.facebook.com/v26.0/oauth/access_token
     ?grant_type=fb_exchange_token
     &client_id=APP_ID
     &client_secret=APP_SECRET
     &fb_exchange_token=TOKEN_CORTO
   ```
5. Obtén el **Page Access Token** de tu página:
   ```
   GET https://graph.facebook.com/v26.0/me/accounts?access_token=TOKEN_LARGO
   ```
   Usa el `access_token` del objeto de la página (no el del usuario).
6. Obtén el **Page ID** (campo `id` de esa misma respuesta, o en *Acerca de* la página).
7. Guarda `META_ACCESS_TOKEN` y `META_PAGE_ID` en `.env` con `META_GRAPH_API_VERSION="v26.0"` y reinicia el servidor.
8. Verifica la conexión:
   - Terminal: `pnpm check:meta`
   - Dashboard: botón **Probar conexión con Facebook** en `/dashboard`
   - API: `GET /api/integrations/meta/status` (requiere sesión de editor/admin)

> Los tokens caducan. Si ves el error "El token de acceso caducó" (código 190), regenera el token.
> El token de página de larga duración no caduca mientras la app siga activa y el usuario conserve el rol.

## 4. WhatsApp Business API

1. En [Meta Business Suite → WhatsApp Manager](https://business.facebook.com/), crea/conecta un número.
2. Obtén el **Phone Number ID** (visible en la URL de la API del número).
3. Crea un **token de acceso** con permiso `whatsapp_business_messaging`.
4. Define `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` y `WHATSAPP_TEST_RECIPIENT`.

> Para enviar a un destinatario, el número debe estar verificado o aceptar recibir mensajes
> (en sandbox solo funciona con números registrados en WhatsApp Manager).

## 5. Google Calendar (Service Account)

1. En [Google Cloud Console](https://console.cloud.google.com) crea un proyecto.
2. Habilita la **Google Calendar API**.
3. En *IAM & Admin → Service Accounts* crea una Service Account y descarga su JSON de clave.
4. Convierte el JSON a una sola línea y ponlo en `GOOGLE_SERVICE_ACCOUNT_JSON`:
   ```bash
   node -e "console.log(JSON.stringify(require('./service-account.json')))"
   ```
   (o usa `GOOGLE_SERVICE_ACCOUNT_FILE` apuntando al archivo).
5. En Google Calendar, **comparte tu calendario** con el `client_email` de la Service Account
   con rol **Editor**.
6. Define `GOOGLE_CALENDAR_ID` con el ID del calendario (visible en *Configuración del calendario*).

## 6. Build y despliegue

```bash
pnpm build      # compila el sitio (output: server)
pnpm preview    # prueba el build localmente
```

El adapter `@astrojs/node` (modo `standalone`) genera un servidor Node en `dist/`.
Puedes desplegar en cualquier plataforma que ejecute Node:

### Vercel / Netlify
1. Conecta el repositorio.
2. Build command: `pnpm build`. Output directory: `dist` (o el que indique el adapter).
3. Añade todas las variables de entorno en el panel.

### Node / Docker
```bash
pnpm build
node ./dist/server/entry.mjs
```
O usa el `Dockerfile` con una imagen `node:20-slim`, copiando `dist/` y `node_modules`.

### Nota sobre el adapter
Si prefieres desplegar en Vercel/Netlify de forma nativa, cambia el adapter en
`astro.config.mjs` a `@astrojs/vercel` o `@astrojs/netlify`. El resto del código
(middleware, endpoints y `@supabase/ssr`) es compatible sin cambios.

## 7. Verificación post-despliegue

1. `GET /` carga el sitio público.
2. `/login` permite iniciar sesión con Google y email.
3. Un editor **no** puede acceder a `/dashboard/usuarios` (redirige a `/dashboard`).
4. Un admin sí puede ver y cambiar roles.
5. Crear una publicación con canal Facebook la publica en la página (visible en Graph Explorer).
6. Crear un evento en `/dashboard/calendario` aparece en Google Calendar.
7. Las claves nunca aparecen en el HTML servido ni en el bundle del cliente.

## 8. Solución de problemas

| Problema | Causa probable | Solución |
| --- | --- | --- |
| "El token de acceso caducó" | Token de Meta/WhatsApp vencido | Regenera el token y actualiza `.env` |
| "Límite de uso alcanzado" | Rate limit de la API | Espera y reintenta; revisa cuotas |
| "No se pudo conectar con el servicio externo" | Red / URL incorrecta | Revisa conectividad y URLs |
| "Google Calendar no está configurado" | Falta `GOOGLE_SERVICE_ACCOUNT_JSON` | Configura la Service Account |
| Redirección infinita en login | `PUBLIC_SITE_URL` no coincide con la URL real | Ajusta `PUBLIC_SITE_URL` y los redirect URLs de Supabase |
| "No tienes permisos" (403) | Rol insuficiente | Verifica el rol en `profiles` |
