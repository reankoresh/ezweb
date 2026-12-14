import type { APIRoute } from 'astro';
import { getSupabase } from '../../lib/api/helpers';

/**
 * Callback OAuth de Supabase. Google redirige aquí con un `code` que se
 * intercambia por una sesión; las cookies httpOnly se guardan vía setAll.
 */
export const GET: APIRoute = async (context) => {
  const code = context.url.searchParams.get('code');
  const next = context.url.searchParams.get('next') ?? '/dashboard';

  if (code) {
    const supabase = getSupabase(context);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return context.redirect(
        `/login?error=${encodeURIComponent('No se pudo completar el inicio de sesión. Inténtalo de nuevo.')}`,
      );
    }
  }

  return context.redirect(next);
};
