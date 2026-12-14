import { defineMiddleware } from 'astro:middleware';
import { config } from './lib/config';
import { createServerSupabase, astroCookieSetter } from './lib/supabase/server';
import { getRoleForUser, type Role } from './lib/supabase/auth';
import { resolveAccess } from './lib/supabase/access';

/**
 * Middleware global de Astro.
 *
 * 1. Refresca la sesión de Supabase leyendo/escribiendo cookies httpOnly.
 * 2. Expone `locals.user` y `locals.role` a las páginas y endpoints.
 * 3. Protege `/dashboard/*` con validación **en servidor**:
 *    - sin sesión → redirect a /login
 *    - ruta de administración (`/dashboard/usuarios`) sin rol `admin` → redirect a /dashboard
 */
export const onRequest = defineMiddleware(async (context, next) => {
  let user: import('@supabase/supabase-js').User | null = null;
  let role: Role | null = null;

  if (config.supabase.url && config.supabase.anonKey) {
    try {
      const supabase = createServerSupabase(context.request, astroCookieSetter(context.cookies));
      const { data } = await supabase.auth.getUser();
      user = data.user ?? null;

      if (user) {
        role = await getRoleForUser(supabase, user.id);
      }
    } catch {
      // Si el refresh falla (red, credenciales) tratamos la request como anónima.
      user = null;
      role = null;
    }
  }

  context.locals.user = user;
  context.locals.role = role;

  const pathname = context.url.pathname;

  // ---- Protección del dashboard (server-side) ----
  const decision = resolveAccess(pathname, { user, role });
  if (!decision.allowed) {
    return context.redirect(decision.redirectTo);
  }

  return next();
});
