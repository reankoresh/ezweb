import { useState, type FormEvent } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

export default function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);

    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    if (!name || !email || !message) {
      setError('Completa todos los campos antes de enviar.');
      setStatus('error');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Introduce un correo electrónico válido.');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setError('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error ?? 'No se pudo enviar el mensaje.');
      }
      setStatus('success');
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-green-100 text-green-600">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="mt-4 text-lg font-bold tracking-tight text-slate-900">Mensaje enviado</h3>
        <p className="mt-2 text-sm text-slate-600">
          Gracias por escribirnos. Te responderemos en un plazo de 24 horas hábiles.
        </p>
        <button type="button" onClick={() => setStatus('idle')} className="btn-secondary mt-6">
          Enviar otro mensaje
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 sm:p-8" noValidate>
      <div className="space-y-5">
        <div>
          <label htmlFor="contact-name" className="label">Nombre</label>
          <input id="contact-name" name="name" type="text" className="input" placeholder="Tu nombre" required />
        </div>
        <div>
          <label htmlFor="contact-email" className="label">Correo electrónico</label>
          <input id="contact-email" name="email" type="email" className="input" placeholder="tu@empresa.com" required />
        </div>
        <div>
          <label htmlFor="contact-message" className="label">Mensaje</label>
          <textarea id="contact-message" name="message" rows={5} className="input resize-none" placeholder="Cuéntanos qué necesitas" required />
        </div>

        {status === 'error' && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={status === 'submitting'} className="btn-primary w-full">
          {status === 'submitting' ? 'Enviando…' : 'Enviar mensaje'}
        </button>
      </div>
    </form>
  );
}
