import type { APIRoute } from 'astro';
import { getSupabase, guardRole, json, jsonError } from '../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../lib/supabase/auth';
import {
  createPost,
  listPosts,
  normalizeChannels,
} from '../../../lib/db/posts';

export const GET: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const supabase = getSupabase(context);
  try {
    const posts = await listPosts(supabase);
    return json({ posts });
  } catch {
    return jsonError('No se pudieron cargar las publicaciones. Inténtalo de nuevo.', 500);
  }
};

export const POST: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const supabase = getSupabase(context);
  const userId = context.locals.user!.id;

  let body: Record<string, unknown>;
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const channels = normalizeChannels(body.channels);

  if (!title || !content) {
    return jsonError('El título y el contenido son obligatorios.', 400);
  }
  if (channels.length === 0) {
    return jsonError('Selecciona al menos un canal (Facebook o WhatsApp).', 400);
  }

  const scheduledFor =
    typeof body.scheduled_for === 'string' && body.scheduled_for
      ? new Date(body.scheduled_for).toISOString()
      : null;

  try {
    const post = await createPost(
      supabase,
      { title, content, channels, scheduled_for: scheduledFor },
      userId,
    );
    return json({ post }, 201);
  } catch {
    return jsonError('No se pudo crear la publicación. Inténtalo de nuevo.', 500);
  }
};
