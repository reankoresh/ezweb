import { createServerClient, parseCookieHeader, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';

export type SetAllCookies = (
  cookies: { name: string; value: string; options: CookieOptions }[],
) => void;

/**
 * Crea un cliente de Supabase ligado a la request actual (SSR).
 *
 * `setAllCookies` debe persistir las cookies (httpOnly) que emite el cliente
 * al refrescar la sesión. En Astro se implementa con `context.cookies.set(...)`
 * tanto en middleware como en páginas y endpoints.
 */
export function createServerSupabase(
  request: Request,
  setAllCookies: SetAllCookies,
): SupabaseClient {
  if (!config.supabase.url || !config.supabase.anonKey) {
    throw new Error(
      'Supabase no está configurado. Define SUPABASE_URL y SUPABASE_ANON_KEY en las variables de entorno.',
    );
  }

  return createServerClient(config.supabase.url, config.supabase.anonKey, {
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('Cookie') ?? ''),
      setAll: setAllCookies,
    },
  });
}

/**
 * Helper para construir `setAllCookies` a partir de un objeto compatible con
 * `AstroCookies`. Aísla la dependencia de tipos de Astro fuera de `server.ts`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function astroCookieSetter(
  cookies: { set: (name: string, value: string, options?: any) => void },
): SetAllCookies {
  return (list) => {
    for (const { name, value, options } of list) {
      cookies.set(name, value, options);
    }
  };
}
