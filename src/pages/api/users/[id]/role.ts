import type { APIRoute } from 'astro';
import { guardRole, json, jsonError } from '../../../../lib/api/helpers';
import { ADMIN_ONLY, ROLES, type Role } from '../../../../lib/supabase/auth';
import { getServiceClient } from '../../../../lib/supabase/admin';

export const PATCH: APIRoute = async (context) => {
  const denied = guardRole(context, ADMIN_ONLY);
  if (denied) return denied;

  const id = context.params.id!;
  const currentUserId = context.locals.user!.id;

  let body: { role?: unknown };
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  if (!ROLES.includes(body.role as Role)) {
    return jsonError('Rol no válido. Usa "admin" o "editor".', 400);
  }
  const role = body.role as Role;

  // Evitar que un administrador se quite a sí mismo el rol y bloquee el acceso.
  if (id === currentUserId && role !== 'admin') {
    return jsonError('No puedes cambiar tu propio rol de administrador.', 403);
  }

  try {
    const service = getServiceClient();
    const { error } = await service
      .from('profiles')
      .upsert({ id, role }, { onConflict: 'id' });

    if (error) throw error;

    return json({ ok: true, role });
  } catch {
    return jsonError('No se pudo actualizar el rol. Inténtalo de nuevo.', 500);
  }
};
