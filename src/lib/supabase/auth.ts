import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Modelo de roles del equipo interno.
 * - `admin`:  gestiona usuarios/roles + acceso completo a publicaciones y calendario.
 * - `editor`: crea, edita y programa publicaciones; sin gestión de usuarios.
 */
export type Role = 'admin' | 'editor';

export const ROLES: readonly Role[] = ['admin', 'editor'] as const;

export const EDITOR_AND_ABOVE: readonly Role[] = ['editor', 'admin'] as const;
export const ADMIN_ONLY: readonly Role[] = ['admin'] as const;

/** Obtiene el rol del usuario desde la tabla `profiles`. Devuelve `null` si no existe o falla. */
export async function getRoleForUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<Role | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return data.role === 'admin' || data.role === 'editor' ? (data.role as Role) : null;
  } catch {
    return null;
  }
}

/** Comprueba si un rol tiene acceso según la lista de roles permitidos. */
export function canAccess(role: Role | null, allowed: readonly Role[]): boolean {
  return role !== null && (allowed as readonly string[]).includes(role);
}

export function isAdmin(role: Role | null): boolean {
  return role === 'admin';
}

/** Extrae el email de un usuario de Supabase (con fallback). */
export function userEmail(user: User | null | undefined): string {
  return user?.email ?? user?.user_metadata?.email ?? '';
}

/** Extrae el nombre visible de un usuario de Supabase. */
export function userName(user: User | null | undefined): string {
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const name = meta?.full_name ?? meta?.name;
  if (typeof name === 'string' && name) return name;
  const emailPrefix = userEmail(user).split('@')[0];
  return emailPrefix || 'Usuario';
}

export type { User };
