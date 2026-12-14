import { useState, type FormEvent } from 'react';

interface LoginFormProps {
  redirect?: string;
  initialError?: string;
  isSupabaseConfigured?: boolean;
}

export default function LoginForm({
  redirect = '/dashboard',
  initialError = '',
  isSupabaseConfigured = true,
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>(
    initialError ? 'error' : 'idle',
  );
  const [error, setError] = useState(initialError);

  async function handleEmailSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    setError('');

    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? 'No se pudo iniciar sesión.');
        setStatus('error');
        return;
      }
      window.location.href = body.redirectTo ?? redirect;
    } catch {
      setError('Error de red. Inténtalo de nuevo.');
      setStatus('error');
    }
  }

  function handleGoogle() {
    window.location.href = `/api/auth/google?redirect=${encodeURIComponent(redirect)}`;
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={handleGoogle} className="btn-secondary w-full">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.5 6.1 29.5 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.7l6.2 5.2C36.9 40.4 44 35 44 24c0-1.3-.1-2.6-.4-3.9z" />
        </svg>
        Continuar con Google
      </button>

      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        o con tu email
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="label">Email</label>
          <input
            id="login-email"
            type="email"
            className="input"
            placeholder="tu@empresa.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="login-password" className="label">Contraseña</label>
          <input
            id="login-password"
            type="password"
            className="input"
            placeholder="••••••••"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {status === 'error' && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={status === 'submitting'} className="btn-primary w-full">
          {status === 'submitting' ? 'Iniciando sesión…' : 'Iniciar sesión'}
        </button>
      </form>

      {!isSupabaseConfigured && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Supabase no está configurado. Añade las variables <code>SUPABASE_URL</code> y{' '}
          <code>SUPABASE_ANON_KEY</code> para habilitar el inicio de sesión.
        </p>
      )}
    </div>
  );
}
