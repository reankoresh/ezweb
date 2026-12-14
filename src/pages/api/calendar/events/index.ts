import type { APIRoute } from 'astro';
import { getSupabase, guardRole, json, jsonError } from '../../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../../lib/supabase/auth';
import { createGoogleCalendarClient } from '../../../../lib/integrations/google-calendar';
import { toUserMessage } from '../../../../lib/api/errors';
import { getPost, updatePost } from '../../../../lib/db/posts';

export const GET: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const timeMin = context.url.searchParams.get('timeMin');
  const timeMax = context.url.searchParams.get('timeMax');

  if (!timeMin || !timeMax) {
    return jsonError('Los parámetros timeMin y timeMax son obligatorios.', 400);
  }

  try {
    const client = createGoogleCalendarClient();
    const events = await client.listEvents(timeMin, timeMax);
    return json({ events });
  } catch (error) {
    return jsonError(toUserMessage(error), 502);
  }
};

export const POST: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const supabase = getSupabase(context);

  let body: Record<string, unknown>;
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
  const start = typeof body.start === 'string' ? body.start : '';
  const end = typeof body.end === 'string' ? body.end : '';
  const postId = typeof body.postId === 'string' ? body.postId : undefined;

  if (!summary || !start || !end) {
    return jsonError('summary, start y end son obligatorios.', 400);
  }

  try {
    const client = createGoogleCalendarClient();
    const { id: eventId } = await client.createEvent({
      summary,
      description: typeof body.description === 'string' ? body.description : undefined,
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      timeZone: typeof body.timeZone === 'string' ? body.timeZone : 'UTC',
    });

    // Si el evento está vinculado a una publicación, guardamos el id.
    if (postId) {
      await updatePost(supabase, postId, { calendar_event_id: eventId }).catch(() => undefined);
    }

    return json({ eventId }, 201);
  } catch (error) {
    return jsonError(toUserMessage(error), 502);
  }
};
