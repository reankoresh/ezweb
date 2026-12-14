/**
 * Lectura y validación centralizada de variables de entorno.
 * Ninguna credencial vive en el código fuente: aquí solo se *referencian*
 * los nombres y se exponen valores opcionales de forma tipada.
 */

function read(name: string): string | undefined {
  const value = import.meta.env[name] as string | undefined;
  return value && value.trim() !== '' ? value.trim() : undefined;
}

export const config = {
  supabase: {
    url: read('SUPABASE_URL'),
    anonKey: read('SUPABASE_ANON_KEY'),
    serviceRoleKey: read('SUPABASE_SERVICE_ROLE_KEY'),
  },
  site: {
    url: read('PUBLIC_SITE_URL') ?? 'http://localhost:4321',
    base: read('PUBLIC_SITE_BASE') ?? '/',
  },
  meta: {
    graphVersion: read('META_GRAPH_API_VERSION') ?? 'v26.0',
    accessToken: read('META_ACCESS_TOKEN'),
    pageId: read('META_PAGE_ID'),
  },
  whatsapp: {
    phoneNumberId: read('WHATSAPP_PHONE_NUMBER_ID'),
    accessToken: read('WHATSAPP_ACCESS_TOKEN'),
    apiVersion: read('WHATSAPP_API_VERSION') ?? 'v21.0',
    testRecipient: read('WHATSAPP_TEST_RECIPIENT'),
  },
  googleCalendar: {
    calendarId: read('GOOGLE_CALENDAR_ID') ?? 'primary',
    serviceAccountJson: read('GOOGLE_SERVICE_ACCOUNT_JSON'),
    serviceAccountFile: read('GOOGLE_SERVICE_ACCOUNT_FILE'),
  },
} as const;

export type AppConfig = typeof config;

/** Indica si Supabase está configurado (permite que el build funcione sin `.env`). */
export function isSupabaseConfigured(): boolean {
  return Boolean(config.supabase.url && config.supabase.anonKey);
}
