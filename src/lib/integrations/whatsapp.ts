import { ExternalApiError } from '../api/errors';
import { requestJson, type FetchLike } from './http';
import { config } from '../config';

export interface WhatsAppConfig {
  phoneNumberId?: string;
  accessToken?: string;
  apiVersion?: string;
}

export interface WhatsAppSendResult {
  id: string;
  contact?: unknown;
}

/**
 * Cliente de la WhatsApp Business API (Meta Cloud API).
 * Envía mensajes de texto desde el número de negocio verificado.
 */
export class WhatsAppClient {
  constructor(
    private readonly cfg: WhatsAppConfig,
    private readonly fetchFn: FetchLike = fetch,
  ) {}

  private assertConfigured(): void {
    if (!this.cfg.accessToken || !this.cfg.phoneNumberId) {
      throw new ExternalApiError(
        'whatsapp',
        'not_configured',
        'La integración con WhatsApp Business no está configurada. Define WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_ACCESS_TOKEN en las variables de entorno.',
      );
    }
  }

  private baseUrl(): string {
    const version = this.cfg.apiVersion ?? 'v21.0';
    return `https://graph.facebook.com/${version}/${this.cfg.phoneNumberId}/messages`;
  }

  /** Envía un mensaje de texto a un número de teléfono. */
  async sendTextMessage(to: string, body: string): Promise<WhatsAppSendResult> {
    this.assertConfigured();

    const url = this.baseUrl();
    const response = (await requestJson(
      url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.cfg.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'text',
          text: { body },
        }),
      },
      'whatsapp',
      this.fetchFn,
    )) as { messages?: { id?: string }[]; contacts?: unknown };

    const id = response?.messages?.[0]?.id;
    if (!id) {
      throw new ExternalApiError(
        'whatsapp',
        'bad_response',
        'WhatsApp no devolvió un identificador de mensaje válido.',
      );
    }

    return { id, contact: response.contacts };
  }
}

/** Crea un cliente de WhatsApp a partir de la configuración de entorno. */
export function createWhatsAppClient(fetchFn: FetchLike = fetch): WhatsAppClient {
  return new WhatsAppClient(
    {
      phoneNumberId: config.whatsapp.phoneNumberId,
      accessToken: config.whatsapp.accessToken,
      apiVersion: config.whatsapp.apiVersion,
    },
    fetchFn,
  );
}
