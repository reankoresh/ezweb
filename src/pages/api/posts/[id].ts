import type { APIRoute } from 'astro';
import { getSupabase, guardRole, json, jsonError } from '../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../lib/supabase/auth';
import {
  deletePost,
  getPost,
  normalizeChannels,
  updatePost,
  type UpdatePostInput,
} from '../../../lib/db/posts';

export const PATCH: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const id = context.params.id!;
  const supabase = getSupabase(context);

  let body: Record<string, unknown>;
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const input: UpdatePostInput = {};
  if (typeof body.title === 'string') input.title = body.title.trim();
  if (typeof body.content === 'string') input.content = body.content.trim();
  if (body.channels !== undefined) input.channels = normalizeChannels(body.channels);
  if (typeof body.status === 'string') input.status = body.status as UpdatePostInput['status'];
  if (body.scheduled_for !== undefined) {
    input.scheduled_for =
      typeof body.scheduled_for === 'string' && body.scheduled_for
        ? new Date(body.scheduled_for).toISOString()
        : null;
  }

  if (Object.keys(input).length === 0) {
    return jsonError('No hay cambios que guardar.', 400);
  }

  try {
    const existing = await getPost(supabase, id);
    if (!existing) return jsonError('Publicación no encontrada.', 404);

    const post = await updatePost(supabase, id, input);
    return json({ post });
  } catch {
    return jsonError('No se pudo actualizar la publicación. Inténtalo de nuevo.', 500);
  }
};

export const DELETE: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const id = context.params.id!;
  const supabase = getSupabase(context);

  try {
    const existing = await getPost(supabase, id);
    if (!existing) return jsonError('Publicación no encontrada.', 404);

    await deletePost(supabase, id);
    return json({ ok: true });
  } catch {
    return jsonError('No se pudo eliminar la publicación. Inténtalo de nuevo.', 500);
  }
};
