import type { APIRoute } from 'astro';
import { getSupabase, guardRole, json, jsonError } from '../../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../../lib/supabase/auth';
import { getPost, updatePost } from '../../../../lib/db/posts';
import { publishToChannels } from '../../../../lib/services/publish';

/**
 * Publica una publicación en los canales configurados (Facebook/WhatsApp) y
 * actualiza el estado y los ids devueltos por las plataformas.
 */
export const POST: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const id = context.params.id!;
  const supabase = getSupabase(context);

  let whatsappRecipient: string | undefined;
  try {
    const body = await context.request.json();
    if (typeof body.whatsapp_recipient === 'string') {
      whatsappRecipient = body.whatsapp_recipient;
    }
  } catch {
    // El cuerpo es opcional; seguimos sin destinatario explícito.
  }

  let post;
  try {
    post = await getPost(supabase, id);
  } catch {
    return jsonError('No se pudo cargar la publicación. Inténtalo de nuevo.', 500);
  }
  if (!post) return jsonError('Publicación no encontrada.', 404);

  const result = await publishToChannels(
    { channels: post.channels, content: post.content },
    { whatsappRecipient },
  );

  const hasSuccess = Boolean(result.facebookId || result.whatsappId);

  let updated = post;
  try {
    updated = await updatePost(supabase, id, {
      status: hasSuccess ? 'published' : 'failed',
      meta_post_id: result.facebookId ?? post.meta_post_id,
      whatsapp_message_id: result.whatsappId ?? post.whatsapp_message_id,
    });
  } catch {
    // La publicación se ejecutó; falló solo el guardado de estado. Lo reflejamos sin romper.
  }

  return json({ result, post: updated });
};
