import type { APIRoute } from 'astro';
import { guardRole, json, jsonError } from '../../../lib/api/helpers';
import { ADMIN_ONLY } from '../../../lib/supabase/auth';
import { getServiceClient } from '../../../lib/supabase/admin';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
  role: 'admin' | 'editor' | null;
  createdAt: string | null;
}

export const GET: APIRoute = async (context) => {
  const denied = guardRole(context, ADMIN_ONLY);
  if (denied) return denied;

  try {
    const service = getServiceClient();
    const { data, error } = await service.auth.admin.listUsers({ page: 1, perPage: 200 });

    if (error) throw error;

    const authUsers = data?.users ?? [];

    // Roles desde `profiles`.
    let roleMap = new Map<string, 'admin' | 'editor'>();
    if (authUsers.length > 0) {
      const { data: profiles, error: profilesError } = await service
        .from('profiles')
        .select('id, role');
      if (!profilesError && profiles) {
        for (const p of profiles as { id: string; role: string }[]) {
          if (p.role === 'admin' || p.role === 'editor') {
            roleMap.set(p.id, p.role);
          }
        }
      }
    }

    const users: AdminUser[] = authUsers.map((u) => ({
      id: u.id,
      email: u.email ?? '',
      fullName:
        (typeof u.user_metadata?.full_name === 'string' && u.user_metadata.full_name) ||
        (typeof u.user_metadata?.name === 'string' && u.user_metadata.name) ||
        null,
      role: roleMap.get(u.id) ?? null,
      createdAt: u.created_at ?? null,
    }));

    return json({ users });
  } catch {
    return jsonError('No se pudieron cargar los usuarios. Inténtalo de nuevo.', 500);
  }
};
