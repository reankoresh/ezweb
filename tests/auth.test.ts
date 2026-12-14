import { describe, expect, it } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { getRoleForUser, userEmail, userName } from '../src/lib/supabase/auth';
import { resolveAccess } from '../src/lib/supabase/access';
import { mockSupabaseClient } from './helpers';

const mockUser = { id: 'user-1' } as unknown as User;

describe('getRoleForUser — recuperación del rol desde Supabase', () => {
  it('devuelve "admin" cuando el perfil tiene ese rol', async () => {
    const supabase = mockSupabaseClient('admin');
    await expect(getRoleForUser(supabase, 'user-1')).resolves.toBe('admin');
  });

  it('devuelve "editor" cuando el perfil tiene ese rol', async () => {
    const supabase = mockSupabaseClient('editor');
    await expect(getRoleForUser(supabase, 'user-1')).resolves.toBe('editor');
  });

  it('devuelve null cuando no existe perfil', async () => {
    const supabase = mockSupabaseClient(null);
    await expect(getRoleForUser(supabase, 'user-1')).resolves.toBeNull();
  });

  it('devuelve null cuando la consulta falla', async () => {
    const supabase = mockSupabaseClient(null, new Error('connection refused'));
    await expect(getRoleForUser(supabase, 'user-1')).resolves.toBeNull();
  });
});

describe('helpers de sesión', () => {
  it('userEmail extrae el email del usuario', () => {
    const user = { email: 'ana@nexoia.com' } as unknown as User;
    expect(userEmail(user)).toBe('ana@nexoia.com');
  });

  it('userName usa full_name si existe, si no el prefijo del email', () => {
    const named = { email: 'ana@nexoia.com', user_metadata: { full_name: 'Ana Pérez' } } as unknown as User;
    expect(userName(named)).toBe('Ana Pérez');

    const anonymous = { email: 'ana@nexoia.com', user_metadata: {} } as unknown as User;
    expect(userName(anonymous)).toBe('ana');
  });

  it('userEmail y userName toleran usuario null', () => {
    expect(userEmail(null)).toBe('');
    expect(userName(null)).toBe('Usuario');
  });
});

describe('resolveAccess — barrera de autenticación', () => {
  it('redirige a /login cuando no hay sesión en el dashboard', () => {
    const decision = resolveAccess('/dashboard/publicaciones', { user: null, role: null });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.reason).toBe('unauthenticated');
      expect(decision.redirectTo).toContain('/login');
    }
  });

  it('incluye la ruta de destino en la redirección de login', () => {
    const decision = resolveAccess('/dashboard/calendario', { user: null, role: null });
    if (!decision.allowed) {
      expect(decision.redirectTo).toContain(encodeURIComponent('/dashboard/calendario'));
    }
  });

  it('permite el acceso público sin sesión', () => {
    expect(resolveAccess('/contacto', { user: null, role: null }).allowed).toBe(true);
  });
});
