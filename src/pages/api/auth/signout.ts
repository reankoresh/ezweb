import type { APIRoute } from 'astro';
import { getSupabase } from '../../../lib/api/helpers';

export const POST: APIRoute = async (context) => {
  const supabase = getSupabase(context);
  await supabase.auth.signOut();
  return context.redirect('/');
};
