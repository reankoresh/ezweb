import { classifyHttpError, classifyNetworkError, type ProviderName } from '../api/errors';

export type FetchLike = typeof fetch;

/**
 * Envoltorio HTTP compartido por las integraciones. Convierte fallos de red y
 * estados HTTP no-2xx en `ExternalApiError` tipados, y devuelve el JSON parseado.
 */
export async function requestJson(
  url: string,
  init: RequestInit,
  provider: ProviderName,
  fetchFn: FetchLike = fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchFn(url, init);
  } catch (error) {
    throw classifyNetworkError(provider, error);
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    throw classifyHttpError(provider, response.status, body);
  }

  return body;
}
