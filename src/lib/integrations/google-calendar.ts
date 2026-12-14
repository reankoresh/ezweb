import { readFileSync } from 'node:fs';
import { ExternalApiError } from '../api/errors';
import { requestJson, type FetchLike } from './http';
import { createServiceAccountJwt, type ServiceAccountCredentials } from './jwt';
import { config } from '../config';

const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_BASE = 'https://www.googleapis.com/calendar/v3';

export interface GoogleCalendarConfig {
  calendarId?: string;
  credentials?: ServiceAccountCredentials;
}

export interface CalendarEventInput {
  summary: string;
  description?: string;
  start: string; // RFC3339 / ISO 8601
  end: string;
  timeZone?: string;
}

export interface CalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  htmlLink?: string;
}

interface TokenCache {
  token: string;
  expiresAt: number;
}

/**
 * Cliente de Google Calendar usando una Service Account (OAuth 2.0 JWT bearer).
 * Firma un JWT, obtiene un access token y crea/lee/edita/elimina eventos.
 */
export class GoogleCalendarClient {
  private tokenCache: TokenCache | null = null;

  constructor(
    private readonly cfg: GoogleCalendarConfig,
    private readonly fetchFn: FetchLike = fetch,
  ) {}

  private assertConfigured(): void {
    if (!this.cfg.credentials?.client_email || !this.cfg.credentials?.private_key) {
      throw new ExternalApiError(
        'google-calendar',
        'not_configured',
        'La integración con Google Calendar no está configurada. Define GOOGLE_SERVICE_ACCOUNT_JSON (o GOOGLE_SERVICE_ACCOUNT_FILE) con las credenciales de la Service Account.',
      );
    }
  }

  private get calendarId(): string {
    return this.cfg.calendarId ?? 'primary';
  }

  /** Obtiene (y cachea) un access token de Google OAuth. */
  async getAccessToken(): Promise<string> {
    this.assertConfigured();

    if (this.tokenCache && this.tokenCache.expiresAt > Date.now() + 60_000) {
      return this.tokenCache.token;
    }

    const assertion = createServiceAccountJwt(
      this.cfg.credentials!,
      CALENDAR_SCOPE,
    );

    const body = (await requestJson(
      TOKEN_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion,
        }).toString(),
      },
      'google-calendar',
      this.fetchFn,
    )) as { access_token?: string; expires_in?: number };

    if (!body?.access_token) {
      throw new ExternalApiError(
        'google-calendar',
        'bad_response',
        'Google no devolvió un token de acceso válido.',
      );
    }

    this.tokenCache = {
      token: body.access_token,
      expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000,
    };

    return this.tokenCache.token;
  }

  private async authHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken();
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  }

  /** Crea un evento en el calendario. Devuelve su id. */
  async createEvent(input: CalendarEventInput): Promise<{ id: string }> {
    const headers = await this.authHeaders();
    const url = `${API_BASE}/calendars/${encodeURIComponent(this.calendarId)}/events`;
    const event = this.toEventResource(input);
    const body = (await requestJson(
      url,
      { method: 'POST', headers, body: JSON.stringify(event) },
      'google-calendar',
      this.fetchFn,
    )) as { id?: string };

    if (!body?.id) {
      throw new ExternalApiError(
        'google-calendar',
        'bad_response',
        'Google Calendar no devolvió un identificador de evento válido.',
      );
    }
    return { id: body.id };
  }

  /** Lista eventos en un rango de tiempo. */
  async listEvents(timeMin: string, timeMax: string, limit = 100): Promise<CalendarEvent[]> {
    const headers = await this.authHeaders();
    const params = new URLSearchParams({ timeMin, timeMax, maxResults: String(limit), singleEvents: 'true', orderBy: 'startTime' });
    const url = `${API_BASE}/calendars/${encodeURIComponent(this.calendarId)}/events?${params.toString()}`;
    const body = (await requestJson(url, { headers }, 'google-calendar', this.fetchFn)) as {
      items?: CalendarEvent[];
    };
    return Array.isArray(body?.items) ? body.items : [];
  }

  /** Actualiza un evento existente. */
  async updateEvent(eventId: string, input: CalendarEventInput): Promise<{ id: string }> {
    const headers = await this.authHeaders();
    const url = `${API_BASE}/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`;
    const body = (await requestJson(
      url,
      { method: 'PATCH', headers, body: JSON.stringify(this.toEventResource(input)) },
      'google-calendar',
      this.fetchFn,
    )) as { id?: string };

    if (!body?.id) {
      throw new ExternalApiError(
        'google-calendar',
        'bad_response',
        'Google Calendar no devolvió un identificador de evento válido.',
      );
    }
    return { id: body.id };
  }

  /** Elimina un evento. */
  async deleteEvent(eventId: string): Promise<void> {
    const headers = await this.authHeaders();
    const url = `${API_BASE}/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`;
    await requestJson(url, { method: 'DELETE', headers }, 'google-calendar', this.fetchFn);
  }

  private toEventResource(input: CalendarEventInput): Record<string, unknown> {
    const timeZone = input.timeZone ?? 'UTC';
    return {
      summary: input.summary,
      description: input.description ?? '',
      start: { dateTime: input.start, timeZone },
      end: { dateTime: input.end, timeZone },
    };
  }
}

function parseCredentials(raw: unknown): ServiceAccountCredentials {
  if (typeof raw !== 'object' || raw === null) {
    throw new ExternalApiError(
      'google-calendar',
      'not_configured',
      'Las credenciales de Google Calendar no son válidas.',
    );
  }
  const c = raw as Record<string, unknown>;
  if (typeof c.client_email !== 'string' || typeof c.private_key !== 'string') {
    throw new ExternalApiError(
      'google-calendar',
      'not_configured',
      'Las credenciales de Google Calendar no incluyen client_email o private_key.',
    );
  }
  return {
    client_email: c.client_email,
    private_key: c.private_key,
    token_uri: typeof c.token_uri === 'string' ? c.token_uri : undefined,
    project_id: typeof c.project_id === 'string' ? c.project_id : undefined,
  };
}

/** Carga las credenciales de la Service Account desde las variables de entorno. */
export function loadGoogleCredentials(): ServiceAccountCredentials | undefined {
  const json = config.googleCalendar.serviceAccountJson;
  if (json) {
    try {
      return parseCredentials(JSON.parse(json));
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        'google-calendar',
        'not_configured',
        'GOOGLE_SERVICE_ACCOUNT_JSON no es un JSON válido.',
      );
    }
  }

  const file = config.googleCalendar.serviceAccountFile;
  if (file) {
    try {
      const content = readFileSync(file, 'utf8');
      return parseCredentials(JSON.parse(content));
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        'google-calendar',
        'not_configured',
        `No se pudo leer el archivo de credenciales de Google Calendar (${file}).`,
      );
    }
  }

  return undefined;
}

/** Crea un cliente de Google Calendar a partir de la configuración de entorno. */
export function createGoogleCalendarClient(fetchFn: FetchLike = fetch): GoogleCalendarClient {
  return new GoogleCalendarClient(
    {
      calendarId: config.googleCalendar.calendarId,
      credentials: loadGoogleCredentials(),
    },
    fetchFn,
  );
}
