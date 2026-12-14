import { describe, expect, it } from 'vitest';
import { ExternalApiError } from '../src/lib/api/errors';
import { MetaClient } from '../src/lib/integrations/meta';
import { WhatsAppClient } from '../src/lib/integrations/whatsapp';
import { publishToChannels } from '../src/lib/services/publish';
import { mockFetch, mockFetchNetworkError } from './helpers';

describe('MetaClient — manejo de errores', () => {
  it('lanza not_configured si faltan credenciales', async () => {
    const client = new MetaClient({});
    await expect(client.publishToFeed('hola')).rejects.toMatchObject({
      name: 'ExternalApiError',
      code: 'not_configured',
    });
  });

  it('convierte un 401 de Meta en auth_expired', async () => {
    const client = new MetaClient(
      { accessToken: 'tok', pageId: 'page', graphVersion: 'v21.0' },
      mockFetch(401, { error: { message: 'expired token' } }),
    );
    await expect(client.publishToFeed('hola')).rejects.toMatchObject({ code: 'auth_expired' });
  });

  it('convierte un 429 en rate_limited', async () => {
    const client = new MetaClient(
      { accessToken: 'tok', pageId: 'page', graphVersion: 'v21.0' },
      mockFetch(429, { error: { message: 'too many requests' } }),
    );
    await expect(client.listPosts()).rejects.toMatchObject({ code: 'rate_limited' });
  });

  it('convierte un fallo de red en network_error', async () => {
    const client = new MetaClient(
      { accessToken: 'tok', pageId: 'page', graphVersion: 'v21.0' },
      mockFetchNetworkError(),
    );
    await expect(client.publishToFeed('hola')).rejects.toMatchObject({ code: 'network_error' });
  });
});

describe('WhatsAppClient — manejo de errores', () => {
  it('lanza not_configured si faltan credenciales', async () => {
    const client = new WhatsAppClient({});
    await expect(client.sendTextMessage('521', 'hola')).rejects.toMatchObject({
      code: 'not_configured',
    });
  });

  it('convierte un 403 en auth_expired', async () => {
    const client = new WhatsAppClient(
      { accessToken: 'tok', phoneNumberId: '123', apiVersion: 'v21.0' },
      mockFetch(403, { error: {} }),
    );
    await expect(client.sendTextMessage('521', 'hola')).rejects.toMatchObject({ code: 'auth_expired' });
  });
});

describe('publishToChannels — fallo parcial entre canales', () => {
  it('publica en Facebook aunque WhatsApp falle, y reporta el error', async () => {
    const metaClient = {
      publishToFeed: async () => ({ id: 'fb_1' }),
    } as unknown as MetaClient;

    const whatsappClient = {
      sendTextMessage: async () => {
        throw new ExternalApiError('whatsapp', 'rate_limited', 'Límite alcanzado', 429, true);
      },
    } as unknown as WhatsAppClient;

    const result = await publishToChannels(
      { channels: ['facebook', 'whatsapp'], content: 'Promo' },
      { whatsappRecipient: '5215512345678', metaClient, whatsappClient },
    );

    expect(result.facebookId).toBe('fb_1');
    expect(result.whatsappId).toBeUndefined();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].channel).toBe('whatsapp');
    expect(result.errors[0].message).toContain('Límite');
  });

  it('sin destinatario de WhatsApp lanza not_configured y se captura como error', async () => {
    const metaClient = { publishToFeed: async () => ({ id: 'fb_1' }) } as unknown as MetaClient;
    const whatsappClient = {
      sendTextMessage: async () => ({ id: 'w_1' }),
    } as unknown as WhatsAppClient;

    const result = await publishToChannels(
      { channels: ['whatsapp'], content: 'Promo' },
      { metaClient, whatsappClient },
    );

    expect(result.whatsappId).toBeUndefined();
    expect(result.errors[0].message).toContain('destinatario');
  });
});
