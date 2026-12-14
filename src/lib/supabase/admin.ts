import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';

let cached: SupabaseClient | null = null;

/**
 * Cliente con la `service_role` key. **SOLO para uso en servidor** y en
 * operaciones privilegiadas (gestión de usuarios/roles de admin). Nunca se
 * expone al cliente y no persiste sesión.
 */
export function getServiceClient(): SupabaseClient {
  if (!config.supabase.url || !config.supabase.serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY no está configurado. Define la variable de entorno para habilitar la administración de usuarios.',
    );
  }

  if (!cached) {
    cached = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cached;
}

/** Restablece la caché (útil en tests). */
export function resetServiceClient(): void {
  cached = null;
}
