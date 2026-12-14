import { describe, expect, it } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { resolveAccess } from '../src/lib/supabase/access';
import { canAccess, isAdmin, ROLES, EDITOR_AND_ABOVE, ADMIN_ONLY } from '../src/lib/supabase/auth';

const user = { id: 'user-1' } as unknown as User;

describe('resolveAccess — control de acceso por rol', () => {
  it('permite a un editor acceder a publicaciones', () => {
    const decision = resolveAccess('/dashboard/publicaciones', { user, role: 'editor' });
    expect(decision.allowed).toBe(true);
  });

  it('permite a un editor acceder al calendario', () => {
    expect(resolveAccess('/dashboard/calendario', { user, role: 'editor' }).allowed).toBe(true);
  });

  it('bloquea a un editor en la gestión de usuarios y redirige al dashboard', () => {
    const decision = resolveAccess('/dashboard/usuarios', { user, role: 'editor' });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.reason).toBe('forbidden');
      expect(decision.redirectTo).toBe('/dashboard');
    }
  });

  it('permite a un admin gestionar usuarios', () => {
    expect(resolveAccess('/dashboard/usuarios', { user, role: 'admin' }).allowed).toBe(true);
  });

  it('trata un rol nulo como no autorizado en rutas de admin', () => {
    const decision = resolveAccess('/dashboard/usuarios', { user, role: null });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) expect(decision.reason).toBe('forbidden');
  });
});

describe('canAccess / isAdmin', () => {
  it('canAccess valida el rol contra la lista permitida', () => {
    expect(canAccess('editor', EDITOR_AND_ABOVE)).toBe(true);
    expect(canAccess('admin', EDITOR_AND_ABOVE)).toBe(true);
    expect(canAccess('editor', ADMIN_ONLY)).toBe(false);
    expect(canAccess('admin', ADMIN_ONLY)).toBe(true);
    expect(canAccess(null, EDITOR_AND_ABOVE)).toBe(false);
  });

  it('isAdmin solo es true para admin', () => {
    expect(isAdmin('admin')).toBe(true);
    expect(isAdmin('editor')).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });

  it('los roles soportados son exactamente admin y editor', () => {
    expect([...ROLES]).toEqual(['admin', 'editor']);
  });
});
