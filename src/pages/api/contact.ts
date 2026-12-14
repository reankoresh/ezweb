import type { APIRoute } from 'astro';
import { getSupabase, json, jsonError } from '../../lib/api/helpers';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST: APIRoute = async (context) => {
  let body: Record<string, unknown>;
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || !email || !message) {
    return jsonError('Nombre, email y mensaje son obligatorios.', 400);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonError('Introduce un email válido.', 400);
  }
  if (message.length > 5000) {
    return jsonError('El mensaje es demasiado largo (máximo 5000 caracteres).', 400);
  }

  try {
    const supabase = getSupabase(context);
    const { error } = await supabase.from('contact_messages').insert({ name, email, message });
    if (error) throw error;
    return json({ ok: true }, 201);
  } catch {
    return jsonError('No se pudo enviar el mensaje en este momento. Inténtalo más tarde.', 503);
  }
};
