import { ExternalApiError } from '../api/errors';
import { requestJson, type FetchLike } from './http';
import { config } from '../config';

export interface MetaConfig {
  accessToken?: string;
  pageId?: string;
  graphVersion?: string;
}

export interface FacebookPost {
  id: string;
  message?: string;
  created_time?: string;
  permalink_url?: string;
}

/**
 * Cliente de la Meta Graph API (Facebook).
 * Publica en el feed de una página y lee las publicaciones existentes.
 */
export class MetaClient {
  constructor(
    private readonly cfg: MetaConfig,
    private readonly fetchFn: FetchLike = fetch,
  ) {}

  private assertConfigured(): void {
    if (!this.cfg.accessToken || !this.cfg.pageId) {
      throw new ExternalApiError(
        'meta',
        'not_configured',
        'La integración con Facebook no está configurada. Define META_ACCESS_TOKEN y META_PAGE_ID en las variables de entorno.',
      );
    }
  }

  private baseUrl(): string {
    const version = this.cfg.graphVersion ?? 'v26.0';
    return `https://graph.facebook.com/${version}`;
  }

  /** Publica un mensaje en el feed de la página. */
  async publishToFeed(message: string): Promise<{ id: string }> {
    this.assertConfigured();
    const url = `${this.baseUrl()}/${this.cfg.pageId}/feed`;
    const body = (await requestJson(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: this.cfg.accessToken }),
      },
      'meta',
      this.fetchFn,
    )) as { id?: string };

    if (!body?.id) {
      throw new ExternalApiError(
        'meta',
        'bad_response',
        'Facebook no devolvió un identificador de publicación válido.',
      );
    }
    return { id: body.id };
  }

  /** Lee las publicaciones del feed de la página. */
  async listPosts(limit = 25): Promise<FacebookPost[]> {
    this.assertConfigured();
    const url =
      `${this.baseUrl()}/${this.cfg.pageId}/feed` +
      `?fields=id,message,created_time,permalink_url&limit=${limit}&access_token=${this.cfg.accessToken}`;
    const body = (await requestJson(url, {}, 'meta', this.fetchFn)) as {
      data?: FacebookPost[];
    };
    return Array.isArray(body?.data) ? body.data : [];
  }

  /** Lee una única publicación por id. */
  async getPost(postId: string): Promise<FacebookPost> {
    this.assertConfigured();
    const url =
      `${this.baseUrl()}/${postId}` +
      `?fields=id,message,created_time,permalink_url&access_token=${this.cfg.accessToken}`;
    return (await requestJson(url, {}, 'meta', this.fetchFn)) as FacebookPost;
  }
}

/** Crea un cliente de Meta a partir de la configuración de entorno. */
export function createMetaClient(fetchFn: FetchLike = fetch): MetaClient {
  return new MetaClient(
    {
      accessToken: config.meta.accessToken,
      pageId: config.meta.pageId,
      graphVersion: config.meta.graphVersion,
    },
    fetchFn,
  );
}
