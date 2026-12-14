import type { APIRoute } from 'astro';
import { getSupabase, json, jsonError } from '../../../lib/api/helpers';

export const POST: APIRoute = async (context) => {
  const supabase = getSupabase(context);

  let body: { email?: string; password?: string };
  try {
    body = await context.request.json();
  } catch {
    return jsonError('El cuerpo de la solicitud no es JSON válido.', 400);
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return jsonError('El email y la contraseña son obligatorios.', 400);
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // No revelamos si el email existe; mensaje genérico y claro.
    return jsonError('Credenciales incorrectas. Revisa tu email y contraseña.', 401);
  }

  return json({ ok: true, redirectTo: '/dashboard' });
};
