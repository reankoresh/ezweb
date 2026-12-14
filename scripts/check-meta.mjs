import fs from 'node:fs';
import path from 'node:path';

/**
 * Verifica la conexión con la Meta Graph API desde la terminal.
 * Uso: node scripts/check-meta.mjs
 */

function loadEnv(file) {
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

const env = { ...loadEnv(path.resolve('.env')), ...process.env };
const token = env.META_ACCESS_TOKEN;
const pageId = env.META_PAGE_ID;
const version = env.META_GRAPH_API_VERSION || 'v26.0';

if (!token || !pageId) {
  console.error('❌ Faltan META_ACCESS_TOKEN y/o META_PAGE_ID en .env');
  process.exit(1);
}

const url =
  `https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}` +
  `?fields=id,name,fan_count,link&access_token=${encodeURIComponent(token)}`;

try {
  const response = await fetch(url);
  const body = await response.json().catch(() => ({}));

  if (!response.ok || body.error) {
    console.error('❌ Error de Meta:', body.error?.message ?? `HTTP ${response.status}`);
    if (body.error?.code) console.error('   Código:', body.error.code, body.error.type ?? '');
    process.exit(1);
  }

  console.log('✅ Conectado a la página de Facebook:');
  console.log('   Nombre:    ', body.name);
  console.log('   ID:        ', body.id);
  console.log('   Seguidores:', body.fan_count ?? 'n/d');
  console.log('   Link:      ', body.link ?? 'n/d');
  console.log('   API:       ', version);
} catch (error) {
  console.error('❌ No se pudo conectar:', error instanceof Error ? error.message : error);
  process.exit(1);
}
