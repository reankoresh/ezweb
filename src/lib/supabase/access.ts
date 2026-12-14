import type { User } from '@supabase/supabase-js';
import type { Role } from './auth';

/**
 * Lógica de control de acceso (RBAC) pura y testeable. El middleware la usa
 * para decidir si una ruta está permitida; los tests la verifican sin red.
 */

export interface AccessContext {
  user: User | null;
  role: Role | null;
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; redirectTo: string; reason: 'unauthenticated' | 'forbidden' };

const DASHBOARD_PREFIX = '/dashboard';
const ADMIN_PREFIX = '/dashboard/usuarios';

export function resolveAccess(pathname: string, ctx: AccessContext): AccessDecision {
  // Fuera del dashboard no hay restricción de acceso.
  if (!pathname.startsWith(DASHBOARD_PREFIX)) {
    return { allowed: true };
  }

  if (!ctx.user) {
    return {
      allowed: false,
      redirectTo: `/login?redirect=${encodeURIComponent(pathname)}`,
      reason: 'unauthenticated',
    };
  }

  // Rutas de administración: solo `admin`.
  if (pathname.startsWith(ADMIN_PREFIX) && ctx.role !== 'admin') {
    return { allowed: false, redirectTo: '/dashboard', reason: 'forbidden' };
  }

  return { allowed: true };
}
