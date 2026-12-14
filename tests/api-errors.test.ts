import { describe, expect, it } from 'vitest';
import {
  classifyHttpError,
  classifyNetworkError,
  ExternalApiError,
  isExternalApiError,
  toUserMessage,
} from '../src/lib/api/errors';

describe('classifyHttpError — mapeo de estados HTTP a errores tipados', () => {
  it('401 → auth_expired (token caducado o sin permisos)', () => {
    const err = classifyHttpError('meta', 401);
    expect(err).toBeInstanceOf(ExternalApiError);
    expect(err.code).toBe('auth_expired');
    expect(err.retryable).toBe(false);
  });

  it('403 → auth_expired', () => {
    expect(classifyHttpError('whatsapp', 403).code).toBe('auth_expired');
  });

  it('404 → not_found', () => {
    expect(classifyHttpError('google-calendar', 404).code).toBe('not_found');
  });

  it('429 → rate_limited y es reintentable', () => {
    const err = classifyHttpError('meta', 429);
    expect(err.code).toBe('rate_limited');
    expect(err.retryable).toBe(true);
  });

  it('500+ → upstream_error', () => {
    expect(classifyHttpError('whatsapp', 503).code).toBe('upstream_error');
  });

  it('4xx no reconocido → bad_response', () => {
    expect(classifyHttpError('meta', 422).code).toBe('bad_response');
  });
});

describe('classifyNetworkError', () => {
  it('convierte un error de red en ExternalApiError con código network_error', () => {
    const err = classifyNetworkError('google-calendar', new TypeError('fetch failed'));
    expect(err.code).toBe('network_error');
    expect(err.retryable).toBe(true);
    expect(err.provider).toBe('google-calendar');
  });
});

describe('toUserMessage', () => {
  it('devuelve el mensaje de negocio de un ExternalApiError', () => {
    const err = new ExternalApiError('meta', 'rate_limited', 'Límite alcanzado', 429, true);
    expect(toUserMessage(err)).toBe('Límite alcanzado');
  });

  it('nunca filtra el mensaje interno de un error desconocido', () => {
    const result = toUserMessage(new Error('secret internals: token=abc123'));
    expect(result).not.toContain('secret internals');
    expect(result).toContain('inesperado');
  });

  it('maneja valores no-Error', () => {
    expect(toUserMessage('boom')).toContain('inesperado');
    expect(toUserMessage(undefined)).toContain('inesperado');
  });
});

describe('isExternalApiError', () => {
  it('detecta instancias de ExternalApiError', () => {
    expect(isExternalApiError(new ExternalApiError('meta', 'auth_expired', 'x'))).toBe(true);
    expect(isExternalApiError(new Error('x'))).toBe(false);
  });
});
