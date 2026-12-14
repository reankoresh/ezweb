import type { APIRoute } from 'astro';
import { guardRole, json } from '../../../../lib/api/helpers';
import { EDITOR_AND_ABOVE } from '../../../../lib/supabase/auth';
import { config } from '../../../../lib/config';

/**
 * Comprueba la conexión real con la Meta Graph API:
 * lee la página configurada y devuelve su nombre/ID/seguidores.
 * Solo lectura: no publica nada.
 */
export const GET: APIRoute = async (context) => {
  const denied = guardRole(context, EDITOR_AND_ABOVE);
  if (denied) return denied;

  if (!config.meta.accessToken || !config.meta.pageId) {
    return json({
      configured: false,
      ok: false,
      error:
        'Faltan META_ACCESS_TOKEN y/o META_PAGE_ID en .env. Añádelos y reinicia el servidor.',
    });
  }

  const version = config.meta.graphVersion ?? 'v26.0';
  const token = config.meta.accessToken;
  const pageId = config.meta.pageId;

  try {
    const url =
      `https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}` +
      `?fields=id,name,fan_count,link&access_token=${encodeURIComponent(token)}`;
    const response = await fetch(url);
    const body = (await response.json().catch(() => ({}))) as {
      id?: string;
      name?: string;
      fan_count?: number;
      link?: string;
      error?: { message?: string; code?: number; type?: string };
    };

    if (!response.ok || body.error) {
      return json({
        configured: true,
        ok: false,
        version,
        error: body.error?.message ?? `La API respondió con HTTP ${response.status}.`,
        code: body.error?.code ?? null,
      });
    }

    return json({
      configured: true,
      ok: true,
      version,
      page: {
        id: body.id ?? pageId,
        name: body.name ?? 'Página sin nombre',
        fanCount: body.fan_count ?? null,
        link: body.link ?? null,
      },
    });
  } catch {
    return json({
      configured: true,
      ok: false,
      version,
      error: 'No se pudo conectar con la API de Meta (error de red).',
    });
  }
};
