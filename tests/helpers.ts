/**
 * Utilidades compartidas por los tests (mocks de fetch y de Supabase).
 */

/** Devuelve un `fetch` simulado que responde con un estado y un cuerpo JSON. */
export function mockFetch(status: number, body: unknown): typeof fetch {
  return (async () => ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  })) as unknown as typeof fetch;
}

/** Devuelve un `fetch` simulado que lanza un error de red. */
export function mockFetchNetworkError(message = 'network down'): typeof fetch {
  return (async () => {
    throw new TypeError(message);
  }) as unknown as typeof fetch;
}

/** Construye un cliente Supabase simulado que responde con un rol (o error). */
export function mockSupabaseClient(role: string | null, error: unknown = null) {
  const maybeSingle = async () => (error ? { data: null, error } : { data: role ? { role } : null, error: null });
  return {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle }),
      }),
    }),
  } as never;
}
