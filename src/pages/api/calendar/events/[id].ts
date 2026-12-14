import type { APIRoute } from 'astro';
import { guardRole, json, jsonError } from '../../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../../lib/supabase/auth';
import { createGoogleCalendarClient } from '../../../../lib/integrations/google-calendar';
import { toUserMessage } from '../../../../lib/api/errors';

export const PATCH: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const id = context.params.id!;

  let body: Record<string, unknown>;
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
  const start = typeof body.start === 'string' ? body.start : '';
  const end = typeof body.end === 'string' ? body.end : '';

  if (!summary || !start || !end) {
    return jsonError('summary, start y end son obligatorios.', 400);
  }

  try {
    const client = createGoogleCalendarClient();
    const { id: eventId } = await client.updateEvent(id, {
      summary,
      description: typeof body.description === 'string' ? body.description : undefined,
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      timeZone: typeof body.timeZone === 'string' ? body.timeZone : 'UTC',
    });
    return json({ eventId });
  } catch (error) {
    return jsonError(toUserMessage(error), 502);
  }
};

export const DELETE: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  const id = context.params.id!;

  try {
    const client = createGoogleCalendarClient();
    await client.deleteEvent(id);
    return json({ ok: true });
  } catch (error) {
    return jsonError(toUserMessage(error), 502);
  }
};
