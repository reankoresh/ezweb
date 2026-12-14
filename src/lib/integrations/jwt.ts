import { createSign } from 'node:crypto';

export interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
  token_uri?: string;
  project_id?: string;
}

/**
 * Genera un JWT firmado (RS256) para el flujo "JWT bearer" de OAuth 2.0 de una
 * Service Account de Google. Se usa para intercambiarlo por un access token.
 */
export function createServiceAccountJwt(
  credentials: ServiceAccountCredentials,
  scope: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: credentials.client_email,
    scope,
    aud: credentials.token_uri ?? 'https://oauth2.googleapis.com/token',
    iat: nowSeconds,
    exp: nowSeconds + 3600,
  };

  const encode = (obj: unknown): string =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');

  const unsigned = `${encode(header)}.${encode(claims)}`;

  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const signature = signer.sign(credentials.private_key, 'base64url');

  return `${unsigned}.${signature}`;
}
