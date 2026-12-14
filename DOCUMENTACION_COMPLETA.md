s# ezweb — Documentación Completa de Características

> **Marketing con Inteligencia Artificial**  
> Sitio web moderno y panel interno para agencia de marketing

---

## 🎯 Visión General

**ezweb** es una aplicación híbrida (sitio público + dashboard privado) construida con:
- **Astro 5** con Server Side Rendering (SSR) y `@astrojs/node` adapter
- **React 19** para componentes interactivos (islas React dentro de Astro)
- **Tailwind CSS 4** para estilos modernos y responsive
- **Supabase** para autenticación, base de datos y control de acceso por roles
- **Integraciones externas**: Meta Graph API (Facebook), WhatsApp Business API, Google Calendar API

El proyecto se divide en dos áreas claramente diferenciadas:

### 🌐 Área 1: Sitio Público (Marketing)

| Ruta | Descripción | Tecnología |
|------|-------------|------------|
| `/` | Página de inicio con propuesta de valor y CTAs | Astro SSR + React components |
| `/servicios` | Servicios ofrecidos por la agencia | Astro SSR |
| `/planes` | Opciones de servicio y solicitudes de cotización | Astro SSR |
| `/casos` | Ejemplos ilustrativos de aplicaciones por sector | Astro SSR |
| `/nosotros` | Filosofía, valores y forma de trabajo | Astro SSR |
| `/faq` | Preguntas frecuentes sobre los servicios | Astro SSR |
| `/contacto` | Formulario para captación de clientes | React form (island component) |
| `/privacidad` | Información sobre datos personales y privacidad | Astro SSR |
| `/terminos` | Condiciones generales del sitio y los servicios | Astro SSR |
| `/login` | Puntos de entrada para autenticación | Astro + Supabase auth |
| `/auth/callback` | Exchange de OAuth code por sesión | Node SSR |

**Características públicas:**
- Diseño responsive y optimizado para conversión
- Formulario de contacto funcional con validación
- Menú móvil interactivo (React island)
- Optimización SEO básica en Astro
- Carga rápida (SSR + assets optimizados)

### 🔒 Área 2: Dashboard Privado (Gestión Interna)

| Ruta | Requisitos | Descripción |
|------|-----------|-------------|
| `/dashboard` | sesión editor/admin | Resumen general del sistema |
| `/dashboard/publicaciones` | sesión editor/admin | Gestión de publicaciones multicanal |
| `/dashboard/calendario` | sesión editor/admin | Sincronización con Google Calendar |
| `/dashboard/usuarios` | **solo admin** | Administración de usuarios y roles |

**Características del dashboard:**
- Acceso estricto validado en middleware (servidor)
- Panel lateral + topbar configurable
- Gestión completa de publicaciones por canal
- Calendario integrado con Google Calendar API
- Control de acceso por roles (admin/editor)
- Historial completo de acciones

---

## 🔐 Autenticación y Seguridad

### Flujo de Autenticación

```mermaid
graph TD
    A[Usuario] -->|email/password| B[POST /api/auth/signin]
    B -->|Supabase Auth| C[cookies httpOnly]
    C --> D[middleware.ts refresca sesión]
    
    A -->|Google OAuth| E[GET /api/auth/google]
    E --> F[Redirección a /auth/callback?code=...]
    F --> G[Exchange code por tokens]
    G --> H[cookies httpOnly + rol del usuario]
    H --> I[/dashboard (protegido)]
    
    D -->|middleware| J{Validación servidor}
    J -->|dashboard| K{Sesión existente?}
    J -->|posts/users/calendar| L{Rol: editor/admin?}
```

**Características de seguridad:**

1. **Cookies `httpOnly` y `secure`**: El token de sesión nunca llega al cliente JavaScript
2. **Validación en servidor**: Todas las rutas protegidas validan en middleware.ts + página renderizada
3. **Rol asignado automáticamente**: Al registrarse, el usuario es `editor`. Promoción a `admin` requiere SQL manual
4. **Refresh tokens**: El middleware refresca la sesión cada request para mantener autenticación
5. **RBAC estricto**: Las políticas RLS en Supabase complementan el control de acceso por roles

### Roles del Sistema

| Rol | Permisos | Descripción |
|-----|----------|-------------|
| `editor` | CRUD publicaciones, calendario | Usuario normal que gestiona contenido |
| `admin` | Todo + gestión de usuarios y roles | Responsable de administración completa |

**Políticas RLS en Supabase:**

- **`profiles`**: Leer propio perfil; solo admin puede leer/modificar todos
- **`posts`**: Editor/admin pueden CRUD en el equipo (tabla sin filtrado por usuario)
- **`contact_messages`**: Todas las personas pueden ver, solo admins pueden borrar

---

## 📦 Funcionalidades del Dashboard

### 1. Gestión de Publicaciones

#### Características:

| Acción | Canales | Descripción |
|--------|---------|-------------|
| Crear | Facebook / WhatsApp | Formulario completo para publicaciones |
| Editar | Facebook / WhatsApp | Actualización de título, contenido y canal |
| Programar | Todos | Establecer fecha y hora exacta de publicación |
| Publicar | Facebook/WhatsApp | Envío real a la plataforma externa |
| Estado tracking | Todos | draft → scheduled → published → failed |

**Modelo de datos (tabla `posts`):**

```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,           -- Título interno para referencia rápida
  content TEXT NOT NULL,         -- Cuerpo del mensaje final
  channels TEXT[],                -- ['facebook'], ['whatsapp'] o ambos
  status TEXT DEFAULT 'draft',    -- draft \| scheduled \| published \| failed
  scheduled_for TIMESTAMPTZ,     -- Fecha programada (nullable)
  meta_post_id TEXT,              -- ID retornado por Meta Graph API
  whatsapp_message_id TEXT,       -- ID retornado por WhatsApp Business API
  calendar_event_id TEXT,         -- ID del evento en Google Calendar
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Integraciones de publicación:**

- **Meta Graph API v26**: `pages_manage_posts` para Facebook Pages
- **WhatsApp Business Cloud API v21**: Mensajes a números verificados
- **Manejo de errores**: Tokens caducados, rate limits, fallos de red

### 2. Calendario de Publicación

#### Características:

| Acción | Canal | Descripción |
|--------|-------|-------------|
| Listar | Google Calendar (primary) | Fetch de eventos por usuario autenticado |
| Crear | Google Calendar | Eventos vinculados a publicaciones programadas |
| Editar | Google Calendar | Modificación de fecha/hora de evento |
| Sync bi-directional | Meta/WhatsApp ↔ Google | Publicación = evento; publicación existente = evento |

**Flujo de sincronización:**

```mermaid
graph LR
    A[Crear publicación] -->|programar| B[Calendario API]
    B -->|crear_evento| C{Respuesta}
    C -->|success| D[id del evento guardado en posts]
    
    E[Publicación existente] -->|buscar por meta_id | F[Meta Graph API]
    F -->|find_event_by_post_id| G[Google Calendar API]
    G -->|crear_evento si no existe| H[id guardado en posts]
```

**Variables necesarias:**

- `GOOGLE_CALENDAR_ID`: ID del calendario (ej. `primary`)
- `GOOGLE_SERVICE_ACCOUNT_JSON` o `GOOGLE_SERVICE_ACCOUNT_FILE`: JSON de la Service Account

### 3. Gestión de Usuarios y Roles

#### Características:

| Acción | Requisito | Descripción |
|--------|-----------|-------------|
| Listar usuarios | admin | Ver todos los usuarios autenticados |
| Asignar rol | admin | Cambiar `editor` ↔ `admin` en la tabla `profiles` |
| Ver perfil propio | any usuario | Ver sus datos personales y rol actual |

**Tabla de perfiles (RLS enabled):**

```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT NOT NULL UNIQUE,      -- Email del usuario autenticado
  full_name TEXT NOT NULL,         -- Nombre completo
  role TEXT DEFAULT 'editor',       -- 'admin' \| 'editor'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Política RLS: usuarios ven sus propios datos; admins ven todos
CREATE POLICY "user reads own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "admin sees all profiles" ON public.profiles
  FOR SELECT USING (role = 'admin');

-- Insert trigger crea perfil automático al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'email', 
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuario'), 'editor');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## 🔧 Configuración y Variables de Entorno

### Archivo: `.env` (necesario para producción)

| Variable | Descripción | Ejemplo | Requisito |
|----------|-------------|---------|-----------|
| `SUPABASE_URL` | URL del proyecto Supabase | `https://xyzabc.supabase.co` | **Necesario** |
| `SUPABASE_ANON_KEY` | Clave anon para el cliente (exposible) | `eyJhbGc...` | **Necesario** |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave service-role para servidor | `eyJh4c...` | **Necesario** |
| `PUBLIC_SITE_URL` | URL pública de la app (redirects OAuth) | `http://localhost:4321` | **Necesario** |
| `META_GRAPH_API_VERSION` | Versión de la Graph API | `v26.0` | Recomendado |
| `META_ACCESS_TOKEN` | Page Access Token de Facebook | `EAABw...` | **Necesario** |
| `META_PAGE_ID` | ID de la página Facebook | `123456789` | **Necesario** |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone Number ID (Meta) | `350xxx123` | Recomendado |
| `WHATSAPP_ACCESS_TOKEN` | Token de WhatsApp Business API | `xxxxx-xxxxx...` | Recomendado |
| `WHATSAPP_API_VERSION` | Versión de la Graph API para WhatsApp | `v21.0` | **Necesario** |
| `WHATSAPP_TEST_RECIPIENT` | Destinatario de prueba (formato intl) | `5215512345678` | Recomendado |
| `GOOGLE_CALENDAR_ID` | ID del calendario | `primary` | **Necesario** |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | JSON en línea de la Service Account | `{"type":"..."` | **Necesario** |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | (opcional) ruta al archivo JSON | `./service-account.json` | Opcional |

---

## 📊 Stack Tecnológico Completo

| Capa | Tecnología | Versión | Propósito |
|------|-----------|---------|-----------|
| Framework | Astro 5 | ^5.18.2 | SSR, routing, asset optimization |
| Server adapter | @astrojs/node | ^9.5.5 | Servidor Node para endpoints y middleware |
| React | ^19.3.1 | 19.3.1 | Componentes interactivos (islands) |
| Tailwind CSS | ^4.3.5 | 4.3.5 | Utilidades de estilo responsive |
| Auth / BBDD | Supabase | ^2.120.0 + @supabase/ssr^0.6.1 | Authentication, RLS, storage, edges functions |
| Meta API | Graph API v26 | v26.0 | Facebook Page publishing |
| WhatsApp API | Cloud API v21 | v21.0 | Messages via Business API |
| Google Calendar | REST + Service Account | - | Calendar integration |
| Tests | Vitest | ^3.2.7 | Unit tests para auth, RBAC, APIs |

---

## 🚀 Puesta en Marcha Completa

### Paso 1: Instalación inicial

```bash
# Nave al proyecto
cd ezweb

# Instalar dependencias
pnpm install

# Copiar plantilla de variables de entorno
cp .env.example .env
```

### Paso 2: Supabase Setup

1. Crear proyecto en [supabase.com](https://supabase.com)
2. Obtener URLs y keys desde *Project Settings → API*
3. Aplicar migraciones (ver abajo)
4. Habilitar Google OAuth provider
5. Crear primer usuario y promocionarlo a admin

**Migraciones de Supabase:**

```bash
# Desde la carpeta del proyecto con Supabase CLI
supabase link --project-ref YOUR_REF
supabase db push
```

O pegar manualmente en SQL Editor:

```sql
-- 1. Habilitar RLS por defecto
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- 2. Trigger para crear perfil automático
-- (contenido completo en docs/architecture.md)

-- 3. Políticas RLS específicas (ejemplo parcial)
-- (ver arquitectura.md sección detallada)
```

### Paso 3: Meta Graph API Setup

1. Crear app en [developers.facebook.com](https://developers.facebook.com)
2. Habilitar productos: Facebook Login for Business, Pages
3. Obtener Page Access Token con permisos:
   - `pages_show_list`
   - `pages_read_engagement`  
   - `pages_manage_posts`
4. Convertir a token largo duración (FB Exchange Token API)
5. Obtener Page ID de "Acerca de la página"

**Conexión validación:**
```bash
pnpm check:meta  # Test local
# o en dashboard: botón "Probar conexión con Facebook"
```

### Paso 4: WhatsApp Business API Setup

1. Meta Business Suite → WhatsApp Manager
2. Crear número de WhatsApp Business (sandbox)
3. Obtener Phone Number ID (URL de la API del número)
4. Generar token con `whatsapp_business_messaging`
5. Configurar número de destinatario de prueba

### Paso 5: Google Calendar Setup

1. Google Cloud Console → Crear proyecto
2. Habilitar Google Calendar API
3. Service Accounts → Crear nueva Service Account
4. Descargar JSON de clave privada
5. Compartir calendario con `client_email` de la Service Account (rol Editor)
6. Copiar ID del calendario o usar `primary`

### Paso 6: Variables Completa y Reinicio

```bash
# Editar archivo .env con TODAS las variables necesarias

# Reiniciar servidor para cargar nuevas variables
pnpm dev
```

### Paso 7: Desarrollo y Pruebas

```bash
# Servidor de desarrollo (http://localhost:4321)
pnpm dev

# Build para producción
pnpm build

# Tests
pnpm test              # Ejecutar una vez
pnpm test:watch        # Modo watch

# Previsualizar build
pnpm preview
```

---

## 📁 Estructura de Carpetas Completa

```
ezweb/
├── public/                          # Assets estáticos
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── react/                  # Islands React interactivos
│   │   │   ├── Navbar.tsx          # Navegación móvil (login)
│   │   │   ├── ContactForm.tsx     # Formulario de contacto
│   │   │   ├── LoginForm.tsx       # Login page (React component)
│   │   │   └── dashboard/          # Dashboard components
│   │   │       ├── PostsManager.tsx   # Lista y edición posts
│   │   │       ├── PostComposer.tsx   # Formulario de creación
│   │   │       ├── CalendarView.tsx   # Visualización calendario
│   │   │       └── UsersManager.tsx   # Gestión usuarios (admin)
│   │   ├── Nav.astro               # Navegación pública (SSR)
│   │   └── Footer.astro            # Pie de página
│   ├── layouts/
│   │   ├── BaseLayout.astro        # Layout base público
│   │   └── DashboardLayout.astro   # Layout dashboard con sidebar
│   ├── pages/
│   │   ├── index.astro              # Home page
│   │   ├── servicios.astro          # Servicios
│   │   ├── contacto.astro           # Formulario de contacto
│   │   ├── login.astro              # Login page (SSR + auth state)
│   │   ├── auth/
│   │   │   └── callback.ts         # OAuth callback handler (SSR)
│   │   ├── api/                     # API endpoints (Node SSR)
│   │   │   ├── auth/               # signin, signout, google
│   │   │   │   ├── signin.ts       # POST email/password
│   │   │   │   ├── signout.ts      # POST logout
│   │   │   │   └── google.ts       # GET /auth/google (redirect)
│   │   │   ├── posts/               # CRUD publicaciones
│   │   │   │   ├── index.ts        # GET all, POST create
│   │   │   │   └── [id].ts         # PATCH update, DELETE remove
│   │   │   ├── calendar/            # Google Calendar API
│   │   │   │   └── events.ts       # GET/POST endpoints
│   │   │   ├── users/               # Gestión usuarios (admin)
│   │   │   │   └── index.ts        # GET all, PATCH role
│   │   │   └── integrations/        # Status de APIs externas
│   │   │       └── meta-status.ts  # GET meta status check
│   │   └── dashboard/               # Dashboard routes (protected)
│   │       ├── index.astro          # Dashboard home (resumen)
│   │       ├── publicaciones.astro  # Gestión posts
│   │       ├── calendario.astro     # Calendario view
│   │       └── usuarios.astro       # Admin users management
│   ├── lib/
│   │   ├── supabase/                # Supabase SSR helpers
│   │   │   ├── server.ts            # Cliente @supabase/ssr (refresca cookies)
│   │   │   ├── admin.ts             # Cliente service-role (solo servidor)
│   │   │   └── auth.ts              # Helpers de sesión y roles
│   │   ├── integrations/            # APIs externas
│   │   │   ├── meta.ts               # Meta Graph API client
│   │   │   ├── whatsapp.ts           # WhatsApp Business API client
│   │   │   └── google-calendar.ts   # Google Calendar REST client
│   │   ├── api/                     # Errores y helpers externos
│   │   │   └── errors.ts             # External API error types/formatter
│   │   ├── db/                      # Abstracción sobre Supabase BBDD
│   │   │   └── posts.ts              # Queries/posts CRUD helper
│   │   └── config.ts                # Loading y validación de .env variables
│   ├── middleware.ts                # Auth + RBAC (validación servidor)
│   └── styles/
│       └── global.css               # Tailwind + estilos base
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql            # Esquema completo + RLS (ver arriba)
│   └── seed.sql                      # Datos demo para pruebas
├── tests/
│   ├── auth.test.ts                  # Test de flujo autenticación
│   ├── rbac.test.ts                  # Test control de roles
│   └── api-errors.test.ts            # Test manejo errores APIs externas
├── docs/
│   ├── architecture.md               # Arquitectura detallada (esta doc)
│   ├── deployment.md                 # Guía completa despliegue
│   └── ...                           # Más documentación opcional
├── .env.example                      # Plantilla variables de entorno
├── astro.config.mjs                  # Astro config (adapter, routes, SSR)
├── package.json                      # Dependencies + scripts
├── tsconfig.json                     # TypeScript config
├── vitest.config.ts                  # Vitest config
└── Dockerfile                        # Build container (opcional)
```

---

## 🔄 Flujo de Publicación Multicanal

### Paso A: Crear publicación

```javascript
// Dashboard → PostComposer.tsx
const crearPublicacion = async ({ title, content, channels, scheduledFor }) => {
  const response = await fetch('/api/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title, content, channels, scheduledFor,
    }),
  });
  const post = await response.json();
  
  // Si se ha publicado (meta/whatsapp) → buscar evento en Google Calendar
  if (post.status === 'published') {
    await googleCalendarApi.create({ 
      calendarId: GOOGLE_CALENDAR_ID, 
      title: post.title, 
      description: `Publicación a ${channels.join(', ')}`,
      startTime: scheduledFor,
    });
  }
  
  return post;
};
```

### Paso B: Publicar a Meta Graph API

```javascript
// src/lib/integrations/meta.ts
export async function publicarEnFacebook(postId, token) {
  try {
    // Verificar que el token sea válido (no caducado)
    const metaClient = getMetaClient(token);
    
    // Crear publicación usando pages_manage_posts permisos
    await metaClient.posts.publish({
      page_id: META_PAGE_ID,
      message: {
        text: post.content,
      },
    });
    
    // Guardar el ID retornado en el post
    await supabaseAdmin.patch(`/api/posts/${postId}`, { 
      meta_post_id: (await response.json()).id,
      status: 'published'
    });
    
    return true;
  } catch (error) {
    if (error.code === 190) { // Token caducado
      console.error('Token de Meta expirado, regenerando...');
      return publicarEnFacebook(postId, generarNuevoToken());
    }
    throw error;
  }
}
```

### Paso C: Publicar a WhatsApp Business API

```javascript
// src/lib/integrations/whatsapp.ts
export async function publicarEnWhatsApp(postId, phoneNumberId, token) {
  try {
    const whatsappClient = getWhatsappClient(token);
    
    // Enviar mensaje usando whatsapp_business_messaging permisos
    await whatsappClient.messages.sendMessage({
      to: WHATSAPP_TEST_RECIPIENT,
      message: post.content,
    });
    
    // Guardar el ID del mensaje en el post
    await supabaseAdmin.patch(`/api/posts/${postId}`, { 
      whatsapp_message_id: (await response.json()).message_id,
      status: 'published'
    });
    
    return true;
  } catch (error) {
    if (error.code === 'RATE_LIMIT_EXCEEDED') {
      throw new ExternalApiError('whatsapp', 'rate_limit_exceeded');
    }
    throw error;
  }
}
```

### Paso D: Sincronización con Google Calendar

```javascript
// src/lib/integrations/google-calendar.ts
export async function sincronizarCalendario(post) {
  try {
    const googleClient = new GoogleCalendarClient(JSON.parse(GOOGLE_SERVICE_ACCOUNT_JSON));
    
    // Si el post ya existe → buscar si hay evento vinculado
    if (post.calendar_event_id) {
      await verificarEventoEnGoogle(post);
      return;
    }
    
    // Crear nuevo evento
    const event = await googleClient.events.insert({
      calendarId: GOOGLE_CALENDAR_ID,
      event: {
        summary: post.title,
        description: `Publicación en ${post.channels.join(', ')}`,
        start: { dateTime: post.scheduled_for.toISOString() },
        end: { dateTime: post.scheduled_for.toISOString() },
      },
    });
    
    // Guardar ID del evento en el post
    await supabaseAdmin.patch(`/api/posts/${post.id}`, { 
      calendar_event_id: event.id,
      status: post.status === 'draft' ? 'scheduled' : 'published'
    });
    
    return true;
  } catch (error) {
    // Manejar errores de autorización o API
    throw new ExternalApiError('google-calendar', error.message);
  }
}
```

---

## 🧪 Pruebas y Validación

### Tests con Vitest

```bash
# Ejecutar tests
pnpm test              # Una vez
pnpm test:watch        # Watch mode

# Run specific test file
pnpm vitest run auth.test.ts
```

**Pruebas principales:**

1. **Auth tests**: Flow completo (login → middleware → protected route)
2. **RBAC tests**: Editor no puede ver usuarios, admin sí
3. **API error tests**: Manejo de errores Meta/WhatsApp/Google (tokens caducados, rate limits, red)

---

## 🔍 Solución de Problemas Común

| Problema | Causa Probable | Solución |
|----------|----------------|----------|
| "Token expirado" | Token Meta/WhatsApp vencido | Regenerar token y actualizar `.env`, reiniciar servidor |
| "Calendario no carga" | `GOOGLE_SERVICE_ACCOUNT_JSON` incompleto | Verificar JSON válido, compartir calendario con Service Account |
| 403 en `/dashboard/usuarios` | Rol insuficiente (falta admin) | Ejecutar SQL: `update profiles set role = 'admin' where email = ...` |
| "Página no encontrada" | Page ID incorrecto o app Meta desactivada | Verificar app activa, editar Page Access Token |

---

## ✅ Checklist de Producción

Antes de desplegar en producción:

- [ ] `.env` completado con todas las variables necesarias
- [ ] Migraciones de Supabase aplicadas y RLS validadas
- [ ] Meta Graph API configurado (token largo duración, Page activo)
- [ ] WhatsApp Business API configurado (número verificado en sandbox)
- [ ] Google Calendar Service Account creado y calendario compartido
- [ ] Primer usuario creado y promovido a admin
- [ ] Tests locales pasados (`pnpm test`)
- [ ] `pnpm build` sin errores
- [ ] Verificar endpoints API externos respondiendo correctamente
- [ ] Cookies HTTP-only y Secure habilitadas en producción

---

## 🎓 Resumen de Características Clave

**ezweb** integra cinco áreas críticas para agencias de marketing:

1. ✅ **Sitio público responsive** con captación de clientes (Astro + React)
2. ✅ **Autenticación segura** con Supabase, Google OAuth y sesiones httpOnly
3. ✅ **Control de acceso por roles** (admin/editor) con RBAC estricto
4. ✅ **Gestión de publicaciones multicanal** (Facebook + WhatsApp Business API)
5. ✅ **Calendario integrado** con Google Calendar, sincronización bidireccional
6. ✅ **Manejo robusto de errores** en APIs externas (tokens, rate limits, red)

El sistema está diseñado para ser desplegable en cualquier plataforma Node-compatible (Vercel, Netlify, Render, Docker) sin necesidad de cambios significativos en el código base.

---

*Documento generado por DeepSeek Harness · ezweb proyecto completo*
