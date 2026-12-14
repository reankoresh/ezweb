import { useState, type FormEvent } from 'react';
import type { Channel } from './types';

export interface ComposerData {
  title: string;
  content: string;
  channels: Channel[];
  scheduled_for: string | null;
}

interface PostComposerProps {
  initial?: ComposerData;
  submitting: boolean;
  onSubmit: (data: ComposerData) => void;
  onCancel: () => void;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PostComposer({ initial, submitting, onSubmit, onCancel }: PostComposerProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [channels, setChannels] = useState<Channel[]>(initial?.channels ?? []);
  const [scheduledFor, setScheduledFor] = useState(toLocalInput(initial?.scheduled_for ?? null));
  const [error, setError] = useState('');

  function toggleChannel(channel: Channel) {
    setChannels((prev) =>
      prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel],
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('El título y el contenido son obligatorios.');
      return;
    }
    if (channels.length === 0) {
      setError('Selecciona al menos un canal.');
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      channels,
      scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : null,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="post-title" className="label">Título</label>
        <input
          id="post-title"
          className="input"
          placeholder="Ej. Promoción de lanzamiento"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div>
        <label htmlFor="post-content" className="label">Contenido</label>
        <textarea
          id="post-content"
          rows={4}
          className="input resize-none"
          placeholder="Escribe el mensaje que se publicará…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
        />
      </div>

      <div>
        <span className="label">Canales</span>
        <div className="flex flex-wrap gap-3">
          {(
            [
              ['facebook', 'Facebook'],
              ['whatsapp', 'WhatsApp'],
            ] as [Channel, string][]
          ).map(([value, label]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                channels.includes(value)
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-300 text-slate-600 hover:border-slate-400'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={channels.includes(value)}
                onChange={() => toggleChannel(value)}
              />
              <span
                className={`grid size-4 place-items-center rounded border ${
                  channels.includes(value) ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300 bg-white'
                }`}
              >
                {channels.includes(value) && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              {label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="post-scheduled" className="label">Programar para (opcional)</label>
        <input
          id="post-scheduled"
          type="datetime-local"
          className="input"
          value={scheduledFor}
          onChange={(e) => setScheduledFor(e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancelar</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear publicación'}
        </button>
      </div>
    </form>
  );
}
