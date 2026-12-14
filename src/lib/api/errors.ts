/**
 * Manejo de errores de APIs externas (Meta, WhatsApp, Google Calendar, Supabase).
 *
 * Todas las integraciones lanzan `ExternalApiError` con un `code` estable,
 * un `status` HTTP opcional y una marca `retryable`. La capa de UI usa
 * `toUserMessage()` para mostrar un mensaje claro y accionable al usuario.
 */

export type ProviderName =
  | 'supabase'
  | 'meta'
  | 'whatsapp'
  | 'google-calendar'
  | 'network';

export type ExternalErrorCode =
  | 'not_configured'
  | 'auth_expired'
  | 'rate_limited'
  | 'upstream_error'
  | 'bad_response'
  | 'not_found'
  | 'validation'
  | 'network_error'
  | 'forbidden';

export class ExternalApiError extends Error {
  readonly name = 'ExternalApiError';

  constructor(
    public readonly provider: ProviderName,
    public readonly code: ExternalErrorCode,
    message: string,
    public readonly status?: number,
    public readonly retryable = false,
    public readonly details?: unknown,
  ) {
    super(message);
    // Restaura la cadena de prototipo para instanceof en targets ES2022+.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Indica si un valor desconocido es un error externo de la app. */
export function isExternalApiError(error: unknown): error is ExternalApiError {
  return error instanceof ExternalApiError;
}

/**
 * Convierte un estado HTTP de una API externa en un `ExternalApiError` con un
 * mensaje claro para el usuario final.
 */
export function classifyHttpError(
  provider: ProviderName,
  status: number,
  rawBody?: unknown,
): ExternalApiError {
  switch (status) {
    case 401:
    case 403:
      return new ExternalApiError(
        provider,
        'auth_expired',
        'El token de acceso caducó o no tiene permisos suficientes. Revisa las credenciales en el panel de integraciones.',
        status,
        false,
        rawBody,
      );
    case 404:
      return new ExternalApiError(
        provider,
        'not_found',
        'No se encontró el recurso solicitado en la plataforma.',
        status,
        false,
        rawBody,
      );
    case 429:
      return new ExternalApiError(
        provider,
        'rate_limited',
        'Se alcanzó el límite de uso de la API. Inténtalo de nuevo en unos minutos.',
        status,
        true,
        rawBody,
      );
    default:
      if (status >= 500) {
        return new ExternalApiError(
          provider,
          'upstream_error',
          'El servicio externo no está disponible en este momento. Inténtalo de nuevo más tarde.',
          status,
          true,
          rawBody,
        );
      }
      return new ExternalApiError(
        provider,
        'bad_response',
        `La plataforma respondió de forma inesperada (estado ${status}).`,
        status,
        false,
        rawBody,
      );
  }
}

/** Convierte un error de red (fetch) en un error externo tipado. */
export function classifyNetworkError(provider: ProviderName, error: unknown): ExternalApiError {
  const cause = error instanceof Error ? error : new Error(String(error));
  return new ExternalApiError(
    provider,
    'network_error',
    'No se pudo conectar con el servicio externo. Comprueba tu conexión e inténtalo de nuevo.',
    undefined,
    true,
    { cause: cause.message },
  );
}

const PROVIDER_LABELS: Record<ProviderName, string> = {
  supabase: 'Supabase',
  meta: 'Facebook (Meta)',
  whatsapp: 'WhatsApp Business',
  'google-calendar': 'Google Calendar',
  network: 'Red',
};

/**
 * Mensaje final orientado al usuario. Prioriza el mensaje de negocio del error
 * y ante un error desconocido devuelve un texto genérico (nunca detalles internos).
 */
export function toUserMessage(error: unknown): string {
  if (isExternalApiError(error)) {
    return error.message;
  }

  if (error instanceof Error && error.message) {
    // Evita filtrar mensajes de stack/internos de bibliotecas.
    return `Ocurrió un error inesperado. Por favor, inténtalo de nuevo.`;
  }

  return 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.';
}

/** Etiqueta legible del proveedor (para mensajes de integración en la UI). */
export function providerLabel(provider: ProviderName): string {
  return PROVIDER_LABELS[provider];
}
