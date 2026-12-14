# ezweb — Marketing con Inteligencia Artificial

Sitio web moderno y panel interno de gestión de redes sociales, construido con
**Astro 5 + React 19** y **Supabase** (autenticación y base de datos).

El proyecto tiene dos áreas:

1. **Sitio público** (marketing) — `/`, `/servicios`, `/planes`, `/casos`, `/nosotros`,
   `/faq`, `/contacto`, `/privacidad`, `/terminos` y `/login`.
2. **Panel privado** — `/dashboard/*`, con control de acceso por roles.

## ✨ Funcionalidades

- Sitio de marketing responsive y optimizado, orientado a captar clientes.
- Autenticación con **Supabase Auth**: Google OAuth y email/contraseña, con sesiones
  gestionadas de forma segura en el servidor (cookies `httpOnly`).
- **Control de acceso por roles** (`admin` y `editor`) validado en servidor y
  respaldado por políticas RLS en Supabase.
- **Dashboard de publicaciones** para **Facebook** (Meta Graph API) y
  **WhatsApp** (WhatsApp Business API): crear, editar, programar, publicar y
  visualizar.
- **Calendario de publicación** integrado con **Google Calendar** (Service Account):
  las publicaciones programadas aparecen como eventos, creables/editable desde el panel.
- Manejo de errores de APIs externas (tokens caducados, límites, red) con mensajes claros.
- Pruebas automatizadas (Vitest) y documentación de configuración y despliegue.

## 🧱 Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Astro 5 (SSR) + `@astrojs/node` |
| UI interactiva | React 19 + Tailwind CSS 4 |
| Auth / BBDD | Supabase (`@supabase/ssr` + `@supabase/supabase-js`) |
| Integraciones | Meta Graph API, WhatsApp Business API, Google Calendar API |
| Tests | Vitest |

## 📁 Estructura

Consulta [`docs/architecture.md`](docs/architecture.md) para la arquitectura
completa (rutas, flujo de autenticación y modelo de datos).

```
ezweb/
├── src/
│   ├── components/        # Componentes Astro + islas React
│   ├── layouts/           # BaseLayout (público) y DashboardLayout
│   ├── pages/             # Rutas públicas, /dashboard/* y endpoints /api/*
│   ├── lib/
│   │   ├── supabase/      # Clientes SSR/service, auth, acceso (RBAC)
│   │   ├── integrations/  # Meta, WhatsApp, Google Calendar (REST)
│   │   ├── api/           # Errores externos y helpers de endpoints
│   │   ├── services/      # Orquestación (publicación multicanal)
│   │   └── db/            # Acceso a datos (posts)
│   └── middleware.ts      # Refresh de sesión + protección de rutas
├── supabase/migrations/   # Esquema + RLS
├── tests/                 # Pruebas (auth, RBAC, errores de APIs)
├── docs/                  # Arquitectura y despliegue
└── .env.example           # Plantilla de variables de entorno
```

## 🚀 Puesta en marcha

### 1. Requisitos

- Node.js 20+ (probado con 24) y pnpm 10+.

### 2. Instalación

```bash
pnpm install
```

### 3. Variables de entorno

```bash
cp .env.example .env
```

Completa el archivo `.env` con tus credenciales (ver secciones siguientes).
**Nunca** subas `.env` ni claves al repositorio.

### 4. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Copia `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` a `.env`.
3. Aplica las migraciones:

   ```bash
   supabase db push          # con Supabase CLI
   ```

   o pega el contenido de `supabase/migrations/*.sql` en el SQL Editor.

4. Habilita el proveedor **Google** en *Authentication → Providers* y configura
   los callback URLs (ver [`docs/deployment.md`](docs/deployment.md)).
5. Tras crear el primer usuario, promuévelo a administrador (SQL Editor):

   ```sql
   update public.profiles set role = 'admin' where email = 'tu@email.com';
   ```

### 5. Meta (Facebook) y WhatsApp Business

1. Crea una app en [developers.facebook.com](https://developers.facebook.com).
2. Obtén un **Page Access Token** y el **Page ID** para `META_ACCESS_TOKEN` y `META_PAGE_ID`.
3. En WhatsApp Manager obtén `WHATSAPP_PHONE_NUMBER_ID` y `WHATSAPP_ACCESS_TOKEN`.

### 6. Google Calendar

1. En Google Cloud Console crea una Service Account y habilita Google Calendar API.
2. Descarga el JSON de la clave y ponlo en `GOOGLE_SERVICE_ACCOUNT_JSON`.
3. Comparte tu calendario con el `client_email` de la Service Account (rol editor).

### 7. Ejecutar

```bash
pnpm dev        # desarrollo en http://localhost:4321
pnpm build      # build de producción (output server)
pnpm preview    # previsualizar el build
```

## ✅ Pruebas

```bash
pnpm test           # ejecuta Vitest una vez
pnpm test:watch     # modo watch
```

Cobertura: autenticación, control de acceso por rol y manejo de errores de las
APIs externas (Meta, WhatsApp, Google Calendar).

## 📚 Documentación

- [Arquitectura](docs/architecture.md)
- [Configuración y despliegue](docs/deployment.md)

## 🔒 Seguridad

- Las credenciales se leen exclusivamente de variables de entorno (`src/lib/config.ts`).
- Las rutas del dashboard se validan **en servidor** (middleware), no solo en el cliente.
- RLS en Supabase restringe los datos según el rol del usuario autenticado.
- La `service_role` key solo se usa en el servidor para operaciones de administrador.
