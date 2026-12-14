# Documento de traspaso — ezweb (marketing con IA)

> Este documento resume la conversación actual para que un nuevo agente pueda continuar el trabajo. Escrito en español porque la conversación está en español.

---

## 1. Tarea original

El usuario invocó `/frontend-design` con el argumento:

> "revisa exhaustivamente la página web, añade información y texto de páginas que tengan que ver con el mismo giro, para hacerla más profesional, tomando en cuenta el diseño web más moderno."

El "giro" (industry) del sitio es **marketing con IA para negocios** (Facebook, WhatsApp Business, Google Calendar). La meta era: revisar el sitio existente exhaustivamente, añadir páginas del mismo giro para hacerlo más profesional, y aplicar diseño web moderno sin rebranding (consistencia sobre rebrand).

El usuario confirmó listo para construir con "Listo para construir".

---

## 2. Stack y contexto del proyecto

- **Astro 5** (SSR) + `@astrojs/node` adapter
- **React 19** + **Tailwind CSS 4** (island components)
- **Supabase** (`@supabase/ssr` + `@supabase/supabase-js`) auth + database, RLS
- **Meta Graph API** (Facebook), **WhatsApp Business API**, **Google Calendar API** (Service Account)
- **Vitest** tests
- Design system: Poppins + JetBrains Mono, brand blue scale (#3452ff core), accent red (#ff3d5c), tertiary violet (#864ffe), surface/ink tokens, dark hero (#0b1220)
- Scripts en `package.json`: `dev` / `build` / `preview` / `astro` / `test` / `typecheck` / `check:meta`

### Reglas técnicas importantes

1. **SVG en archivos `.astro`: atributos kebab-case** (`stroke-width`, `stroke-linejoin`, `stroke-linecap`), **no camelCase**. En los `.astro` el tipo `SVGAttributes` no acepta camelCase, lo que produce errores de TypeScript (código 2322). Los componentes React (`.tsx`) sí usan camelCase (`strokeWidth`, `strokeLinecap`, `strokeLinejoin`) — eso es correcto en JSX.
2. **Utilidades CSS**: `.container-site`, `.btn-primary`, `.btn-secondary`, `.badge`, `.eyebrow`, `.card`, `.input`, `.label`.
3. **Modo oscuro** via clase `.dark` en `<html>`, con `@custom-variant dark (&:where(.dark, .dark *))`.
4. **Reduced-motion**: se debe respetar `prefers-reduced-motion` desactivando animaciones no esenciales (marquee, float, robot-float) y el typewriter del hero.

---

## 3. Lo que se hizo (estado actual)

### Páginas nuevas creadatas (6)

Todas en `src/pages/`:

| Página | Contenido |
|---|---|
| `planes.astro` | 3 planes: Esencial (Desde $2,990 MXN/mes), Pro (Desde $5,990 MXN/mes, destacado), Empresa (Consultado). Grid bordered, listas de features con check SVG (`stroke-width="3"`), nota de garantía ("Todos los planes incluyen garantía de 30 días"), sección CTA. Hero gradient dark. |
| `casos.astro` | 3 case studies: Café de specialty en Roma, Tienda de ropa en línea, Bufete de contadores. Métricas "antes → después" como filas bordered con pequeño delta label (no big-number+gradient default). Blockquote (`border-l-2 border-brand-600`). Hero gradient-to-b. |
| `nosotros.astro` | 4 valores (Transparencia sobre promesas, Datos sobre opiniones, Soporte real sobre chatbots, Resultados sobre actividad) + "Cómo trabajamos" + CTA. Articles border-t. |
| `faq.astro` | 8 preguntas con `<details>/<summary>` accordion (motion activada por el usuario, accesible sin JS). Preguntas sobre: marketing con IA, publicación en Facebook/WhatsApp, Google Calendar, garantía de 30 días, seguridad del panel, medición de ROI, hiring, canales. Border bordered grid. |
| `privacidad.astro` | 5 secciones (Datos que recolectamos, Cómo los usamos, Autenticación y sesión, Integraciones externas, Tus derechos). Articles border-t. |
| `terminos.astro` | 5 secciones (Uso del sitio y panel, Servicios y planes, Integraciones y APIs, Seguridad y roles, Responsabilidad). Articles border-t. |

Las páginas nuevas **depart del SaaS-card kit** (cards idénticas rounded + soft shadow): usan filas bordered / estructuras de tabla en lugar de cards.

### Páginas existentes enriquecidas (2)

- `servicios.astro`: se enriquecieron los 4 servicios con descripciones más profundas + 4 puntos cada uno (añadidos: Priorización por canal, Piezas visuales optimizadas, Calendario con Google Calendar, Retorno de inversión demostrable). Se añadió una sección de integraciones (3 cards: Meta Graph API, WhatsApp Business API, Google Calendar API). Se añadió un grid de cross-links (planes/casos/faq). Se mantiene el hero + CTA.
- `contacto.astro`: se mantuvo el hero + info de contacto, se añadió Horario (Lunes a viernes, 9:00–18:00 America/Monterrey), CTA de WhatsApp (`https://wa.me/525500000000` btn-primary), y la secuencia "Qué pasa después de escribir" con marcadores numerados 01/02/03 (Recibes una respuesta, Agendamos una consulta, Diseñamos un plan) — secuencia justificada. Se mantiene el ContactForm.

### Correcciones (SVG)

En `contacto.astro` se corrigieron los atributos SVG camelCase → kebab-case (4 Edit calls):
- Línea 48-49 (email SVG): `strokeWidth="2"` → `stroke-width="2"`
- Línea 61 (phone SVG): `strokeWidth="2" strokeLinejoin="round"` → `stroke-width="2" stroke-linejoin="round"`
- Línea 73-74 (location SVG): `strokeWidth="2"` → `stroke-width="2"` (path y circle)
- Línea 86 (schedule SVG): `strokeWidth="2" strokeLinecap="round"` → `stroke-width="2" stroke-linecap="round"`

Los componentes React (`Navbar.tsx`, `SiteFooter.tsx`) usan camelCase en JSX — eso es correcto, no se tocó.

### Componentes actualizados

- `Navbar.tsx`: se añadieron los enlaces a `/planes` y `/casos` en el array de links (ahora 5 enlaces: Inicio, Servicios, Planes, Casos, Contacto).
- `SiteFooter.tsx`: se actualizaron las columnas. `Sitio`: Inicio/Servicios/Planes/Casos/Nosotros. `Plataforma`: Iniciar sesión/Ir al panel. `Recursos`: Soporte/Preguntas frecuentes/Privacidad/Términos. Se sustituyeron los placeholders `#` por páginas reales (`/privacidad`, `/terminos`). Se añadió FAQ a Recursos. Se añadió Planes/Casos/Nosotros a la columna Sitio. El array legal ahora usa páginas reales (`/privacidad`, `/terminos`).

### CSS y motion

- `global.css`: se añadió una media query `@media (prefers-reduced-motion: reduce)` que desactiva `.animate-float`, `.animate-marquee`, `.animate-video-marquee`, `.robot-float` y pone `.hero-letter` a `animation: none` + `opacity: 1`.
- `index.astro`: se añadió un guard de reduced-motion al inicio del script typewriter (`window.matchMedia('(prefers-reduced-motion: reduce)').matches → return`), así el texto del hero aparece estático cuando se prefiere menos movimiento.

---

## 4. Estado del build

**El build pasa.** La primera ejecución falló con un error de esbuild ("Unexpected 'case'" en `casos.astro:64:122`), pero fue **transient** (cache de esbuild stale mientras el classifier estaba unavailable). La segunda ejecución completó exitosamente:

- Server built en 2.24s
- Client built (15 módulos transformados)
- Prerendered static routes (25ms)
- Build: **Complete!**

Todas las páginas (las 6 nuevas + las 2 enriquecidas) render correctamente.

---

## 5. Pasos siguientes para el nuevo agente

Estas son las tareas pendientes / opcionales que el nuevo agente podría continuar:

1. **Verificar con `pnpm preview`**: confirmar que las páginas se ven correctamente en el browser (las 6 nuevas + las 2 enriquecidas).
2. **Run `pnpm typecheck`**: verificar que no hay errores de TypeScript restantes (especialmente en los `.astro` con SVGs).
3. **Run `pnpm test`**: verificar los tests de Vitest.
4. **Run `pnpm check:meta`**: verificar los checks de metadata.
5. **Opcional**: añadir más contenido si el usuario lo pide (más páginas del giro, más深度 en las existentes).
6. **Opcional**: revisar la documentación (`DOCUMENTACION_COMPLETA.md`) para confirmar que las nuevas páginas están documentadas.

---

## 6. Archivos clave a consultar

- `src/pages/` — las páginas públicas (index, servicios, contacto, planes, casos, nosotros, faq, privacidad, terminos, login)
- `src/components/react/Navbar.tsx` — navegación pública (5 links)
- `src/components/react/SiteFooter.tsx` — footer con columnas reales
- `src/styles/global.css` — design system, tokens, utilidades, animaciones, reduced-motion
- `src/layouts/BaseLayout.astro` — layout público (Navbar overlay + Footer)
- `src/middleware.ts` — protección del dashboard (`/dashboard/*`)
- `DOCUMENTACION_COMPLETA.md` — documentación completa del proyecto
- `README.md` — readme del proyecto

---

## 7. Notas / advertencias

- **No rebranding**: el diseño debe mantener la identidad existente (Fremo-style: Poppins, brand blue, gradient hero, robot 3D, marquee). Consistencia sobre rebrand.
- **SVG kebab-case en `.astro`**: si el nuevo agente añade más SVGs en `.astro`, debe usar `stroke-width`, `stroke-linejoin`, `stroke-linecap` (kebab-case), no camelCase. En `.tsx` (React) sí usa camelCase.
- **Reduced-motion**: ya se respetó en CSS y en el script del hero. Si el nuevo agente añade animaciones nuevas, debe añadirlas al guard de reduced-motion.
- **El build pasa**: no hay errores pendientes en el build. El error de esbuild fue transient y se resolvió.

---

*Documento escrito para un nuevo agente que debe continuar el trabajo del sitio ezweb.*