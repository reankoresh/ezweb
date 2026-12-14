import { toUserMessage, ExternalApiError } from '../api/errors';
import type { PostChannel } from '../db/posts';
import { createMetaClient, type MetaClient } from '../integrations/meta';
import {
  createWhatsAppClient,
  type WhatsAppClient,
} from '../integrations/whatsapp';
import { config } from '../config';

export interface PublishTarget {
  channels: PostChannel[];
  content: string;
}

export interface PublishResult {
  facebookId?: string;
  whatsappId?: string;
  errors: { channel: PostChannel; message: string }[];
}

export interface PublishOptions {
  whatsappRecipient?: string;
  metaClient?: MetaClient;
  whatsappClient?: WhatsAppClient;
}

/**
 * Publica el contenido en cada canal indicado (Facebook y/o WhatsApp).
 * Un fallo en un canal no impide publicar en el resto; los errores se
 * devuelven en `errors` con mensajes claros para el usuario.
 */
export async function publishToChannels(
  target: PublishTarget,
  options: PublishOptions = {},
): Promise<PublishResult> {
  const result: PublishResult = { errors: [] };
  const metaClient = options.metaClient ?? createMetaClient();
  const whatsappClient = options.whatsappClient ?? createWhatsAppClient();

  for (const channel of target.channels) {
    try {
      if (channel === 'facebook') {
        const published = await metaClient.publishToFeed(target.content);
        result.facebookId = published.id;
      } else if (channel === 'whatsapp') {
        const recipient = options.whatsappRecipient ?? config.whatsapp.testRecipient;
        if (!recipient) {
          throw new ExternalApiError(
            'whatsapp',
            'not_configured',
            'No se ha definido un destinatario de WhatsApp. Define WHATSAPP_TEST_RECIPIENT o el número de destino.',
          );
        }
        const sent = await whatsappClient.sendTextMessage(recipient, target.content);
        result.whatsappId = sent.id;
      }
    } catch (error) {
      result.errors.push({ channel, message: toUserMessage(error) });
    }
  }

  return result;
}
