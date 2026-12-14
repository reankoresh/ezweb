import type { APIContext } from 'astro';
import { createServerSupabase, astroCookieSetter } from '../supabase/server';
import { canAccess, type Role } from '../supabase/auth';

/** Crea un cliente Supabase ligado a la request actual (lee/escribe cookies). */
export function getSupabase(context: APIContext) {
  return createServerSupabase(context.request, astroCookieSetter(context.cookies));
}

/** Respuesta JSON con estado. */
export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/** Respuesta JSON de error. */
export function jsonError(message: string, status = 400): Response {
  return json({ error: message }, status);
}

/**
 * Comprueba autenticación y rol para endpoints protegidos.
 * Devuelve una `Response` de error si falla, o `null` si el acceso está permitido.
 */
export function guardRole(
  context: APIContext,
  allowed: readonly Role[],
): Response | null {
  const { user, role } = context.locals;

  if (!user) {
    return jsonError('No autenticado', 401);
  }

  if (!canAccess(role, allowed)) {
    return jsonError('No tienes permisos para realizar esta acción', 403);
  }

  return null;
}
