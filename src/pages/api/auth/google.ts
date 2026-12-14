import type { APIRoute } from 'astro';
import { getSupabase } from '../../../lib/api/helpers';
import { config } from '../../../lib/config';

export const GET: APIRoute = async (context) => {
  const supabase = getSupabase(context);

  // El destino final tras el login (por defecto el dashboard).
  const next = context.url.searchParams.get('redirect') ?? '/dashboard';
  const callbackUrl = `${config.site.url}/auth/callback?next=${encodeURIComponent(next)}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: callbackUrl,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error || !data?.url) {
    return context.redirect(
      `/login?error=${encodeURIComponent('No se pudo iniciar sesión con Google. Inténtalo de nuevo.')}`,
    );
  }

  return context.redirect(data.url);
};
