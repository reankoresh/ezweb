# Arquitectura — ezweb (Astro + React + Supabase)

> Documento de diseño previo a la implementación. Describe la estructura de carpetas,
> las rutas, el flujo de autenticación y el modelo de datos.

## 1. Visión general

Aplicación **Astro (SSR)** con componentes interactivos en **React** para una agencia de
marketing e inteligencia artificial. Dos áreas:

1. **Sitio público** (marketing): capta clientes. HTML/CSS servido por Astro, con
   interactividad puntual en React (formulario de contacto, menú móvil).
2. **Panel privado** (`/dashboard`): gestión interna de publicaciones en redes sociales
   (Facebook y WhatsApp) y calendario de publicación (Google Calendar). Acceso por roles.

Stack:

| Capa | Tecnología |
| --- | --- |
| Framework | Astro 5 (modo `server`) + `@astrojs/react` |
| Adapter | `@astrojs/node` (desplegable en Node, Vercel, Netlify, etc.) |
| UI interactiva | React 19 + Tailwind CSS 4 |
| Auth / BBDD | Supabase (`@supabase/supabase-js` + `@supabase/ssr`) |
| Integraciones | Meta Graph API, WhatsApp Business API, Google Calendar API (REST + service account) |
| Tests | Vitest |

## 2. Estructura de carpetas

```
ezweb/
├── public/                     # Assets estáticos
├── src/
│   ├── components/
│   │   ├── react/              # Componentes interactivos (islas React)
│   │   │   ├── Navbar.tsx
│   │   │   ├── ContactForm.tsx
│   │   │   ├── LoginForm.tsx
│   │   │   ├── dashboard/
│   │   │   │   ├── PostsManager.tsx
│   │   │   │   ├── PostComposer.tsx
│   │   │   │   ├── CalendarView.tsx
│   │   │   │   └── UsersManager.tsx
│   │   ├── Nav.astro          # Navegación pública (SSR)
│   │   └── Footer.astro
│   ├── layouts/
│   │   ├── BaseLayout.astro    # Layout público
│   │   └── DashboardLayout.astro # Layout privado (sidebar + topbar)
│   ├── pages/
│   │   ├── index.astro         # Home
│   │   ├── servicios.astro     # Servicios
│   │   ├── contacto.astro      # Contacto
│   │   ├── login.astro         # Login
│   │   ├── auth/
│   │   │   └── callback.ts     # Callback OAuth (Google)
│   │   ├── api/
│   │   │   ├── auth/           # signin, signout, google
│   │   │   ├── posts/          # CRUD publicaciones
│   │   │   ├── calendar/       # sync Google Calendar
│   │   │   └── users/          # gestión usuarios (admin)
│   │   └── dashboard/
│   │       ├── index.astro     # Resumen
│   │       ├── publicaciones.astro
│   │       ├── calendario.astro
│   │       └── usuarios.astro  # solo admin
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── server.ts       # Cliente SSR (lee/refresca cookies)
│   │   │   ├── admin.ts        # Cliente service-role (solo servidor)
│   │   │   └── auth.ts         # Helpers de sesión y roles
│   │   ├── integrations/
│   │   │   ├── meta.ts         # Meta Graph API (Facebook)
│   │   │   ├── whatsapp.ts     # WhatsApp Business API
│   │   │   └── google-calendar.ts # Google Calendar (service account)
│   │   ├── api/
│   │   │   └── errors.ts       # Tipos y formateo de errores externos
│   │   ├── db/
│   │   │   └── posts.ts        # Acceso a datos (abstracción sobre Supabase)
│   │   └── config.ts           # Lectura/validación de variables de entorno
│   ├── middleware.ts           # Refresca sesión + protege /dashboard
│   ├── styles/
│   │   └── global.css
│   └── env.d.ts
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql       # Esquema + RLS
│   └── seed.sql                # Roles demo
├── tests/
│   ├── auth.test.ts
│   ├── rbac.test.ts
│   └── api-errors.test.ts
├── .env.example
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## 3. Rutas

### Públicas
| Ruta | Descripción |
| --- | --- |
| `/` | Inicio |
| `/servicios` | Servicios |
| `/planes` | Opciones de servicio y cotización |
| `/casos` | Ejemplos ilustrativos de aplicaciones por sector |
| `/nosotros` | Filosofía y forma de trabajo |
| `/faq` | Preguntas frecuentes |
| `/contacto` | Contacto (formulario) |
| `/privacidad` | Política de privacidad |
| `/terminos` | Términos de servicio |
| `/login` | Inicio de sesión (Google + email) |
| `/auth/callback` | Callback OAuth de Supabase (intercambia `code` por sesión) |

### API (endpoints de servidor)
| Ruta | Método | Acceso | Descripción |
| --- | --- | --- | --- |
| `/api/auth/signin` | POST | público | email + password |
| `/api/auth/google` | GET | público | inicia OAuth Google |
| `/api/auth/signout` | POST | autenticado | cierra sesión |
| `/api/posts` | GET/POST | editor, admin | listar / crear publicaciones |
| `/api/posts/[id]` | PATCH/DELETE | editor, admin | editar / eliminar |
| `/api/posts/[id]/publish` | POST | editor, admin | publicar en Meta/WhatsApp |
| `/api/calendar/events` | GET/POST | editor, admin | listar / crear eventos |
| `/api/calendar/events/[id]` | PATCH/DELETE | editor, admin | editar / eliminar eventos |
| `/api/users` | GET | admin | listar usuarios |
| `/api/users/[id]/role` | PATCH | admin | cambiar rol |

### Dashboard (protegidas por middleware, validación en servidor)
| Ruta | Acceso | Descripción |
| --- | --- | --- |
| `/dashboard` | editor, admin | Resumen |
| `/dashboard/publicaciones` | editor, admin | Gestión de publicaciones |
| `/dashboard/calendario` | editor, admin | Calendario de publicación |
| `/dashboard/usuarios` | **admin** | Gestión de usuarios y roles |

## 4. Flujo de autenticación

```
[Cliente]  ──GET /login──►  Renderiza LoginForm (React)
   │
   ├─ Email/password ──POST /api/auth/signin──►  Supabase Auth
   │        └── responde con tokens ──► middleware los guarda en cookies (httpOnly)
   │
   └─ Google ──GET /api/auth/google──►  Supabase Auth (redirect)
            └── redirige a /auth/callback?code=...
                 └── /auth/callback intercambia code por sesión ──► guarda cookies
                      └── redirige a /dashboard

[Servidor, cada request]
   └── src/middleware.ts
        ├── Refresca la sesión con @supabase/ssr (cookies httpOnly)
        ├── Determina el rol del usuario (tabla profiles)
        └── /dashboard/*  →  401/403/redirect si no hay sesión o falta rol
```

- Las cookies de sesión son `httpOnly` y `secure` en producción: el token **nunca** se
  expone al cliente.
- Las rutas del dashboard se validan **siempre en el servidor** (middleware + página),
  nunca solo en el cliente. El guardado en cliente es una UX adicional, no la seguridad.

## 5. Modelo de datos (Supabase)

### `profiles` (tabla pública, 1:1 con `auth.users`)
| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | referencia a `auth.users.id` |
| `email` | text | email del usuario |
| `full_name` | text | nombre |
| `role` | text | `'admin'` \| `'editor'` (default `'editor'`) |
| `created_at` | timestamptz | |

### `posts` (publicaciones de redes sociales)
| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | |
| `title` | text | título interno |
| `content` | text | cuerpo del mensaje |
| `channels` | text[] | `['facebook']`, `['whatsapp']`, o ambos |
| `status` | text | `draft` \| `scheduled` \| `published` \| `failed` |
| `scheduled_for` | timestamptz | fecha programada (nullable) |
| `meta_post_id` | text | id devuelto por Meta Graph API |
| `whatsapp_message_id` | text | id devuelto por WhatsApp Business API |
| `calendar_event_id` | text | id del evento en Google Calendar |
| `created_by` | uuid FK | referencia a `auth.users.id` |
| `created_at` / `updated_at` | timestamptz | |

### Políticas RLS
- `profiles`: un usuario puede leer su propio perfil; solo `admin` puede leer/modificar
  todos los perfiles (gestión de roles).
- `posts`: `editor` y `admin` pueden leer/crear/editar/eliminar publicaciones del equipo.
- Todas las tablas tienen `enable row level security`.

## 6. Integraciones externas (variables de entorno)

| Variable | Proveedor |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase |
| `META_GRAPH_API_VERSION`, `META_ACCESS_TOKEN`, `META_PAGE_ID` | Meta Graph API (Facebook) |
| `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION` | WhatsApp Business API |
| `GOOGLE_CALENDAR_SERVICE_ACCOUNT` (JSON), `GOOGLE_CALENDAR_ID` | Google Calendar |

Ninguna credencial vive en el código fuente: se leen y validan en `src/lib/config.ts`.

## 7. Manejo de errores externos

`src/lib/api/errors.ts` define una jerarquía ligera (`ExternalApiError` con `provider`,
`code`, `status`) y un formateador que convierte tokens caducados, límites de uso y
errores de red en mensajes claros y accionables para el usuario.
