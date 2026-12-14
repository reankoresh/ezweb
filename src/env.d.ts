/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly PUBLIC_SITE_URL: string;
  readonly PUBLIC_SITE_BASE: string;
  readonly META_GRAPH_API_VERSION: string;
  readonly META_ACCESS_TOKEN: string;
  readonly META_PAGE_ID: string;
  readonly WHATSAPP_PHONE_NUMBER_ID: string;
  readonly WHATSAPP_ACCESS_TOKEN: string;
  readonly WHATSAPP_API_VERSION: string;
  readonly WHATSAPP_TEST_RECIPIENT: string;
  readonly GOOGLE_CALENDAR_ID: string;
  readonly GOOGLE_SERVICE_ACCOUNT_JSON: string;
  readonly GOOGLE_SERVICE_ACCOUNT_FILE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    user: import('@supabase/supabase-js').User | null;
    role: import('./lib/supabase/auth').Role | null;
  }
}
