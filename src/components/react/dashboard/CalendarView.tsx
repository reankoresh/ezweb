import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';

interface CalendarViewProps {
  googleConfigured: boolean;
}

interface CalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  htmlLink?: string;
}

interface EventForm {
  summary: string;
  start: string;
  end: string;
  description: string;
}

type Modal =
  | { mode: 'create'; initial: EventForm }
  | { mode: 'edit'; event: CalendarEvent }
  | null;

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function eventDay(event: CalendarEvent): number {
  const raw = event.start?.dateTime ?? event.start?.date ?? '';
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? -1 : d.getDate();
}

export default function CalendarView({ googleConfigured }: CalendarViewProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!googleConfigured) return;
    setLoading(true);
    setError(null);
    try {
      const timeMin = new Date(year, month, 1).toISOString();
      const timeMax = new Date(year, month + 1, 1).toISOString();
      const res = await fetch(
        `/api/calendar/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`,
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudieron cargar los eventos.');
      setEvents(body.events ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los eventos.');
    } finally {
      setLoading(false);
    }
  }, [googleConfigured, year, month]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay(); // 0 = domingo
    const offset = (firstDay + 6) % 7; // lunes = 0
    const days = new Date(year, month + 1, 0).getDate();
    const list: (number | null)[] = [];
    for (let i = 0; i < offset; i++) list.push(null);
    for (let d = 1; d <= days; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [year, month]);

  function changeMonth(delta: number) {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  }

  function openCreate(day?: number) {
    const baseDay = day ?? 1;
    const base = new Date(year, month, baseDay, 9, 0, 0);
    const end = new Date(year, month, baseDay, 10, 0, 0);
    setModal({
      mode: 'create',
      initial: {
        summary: '',
        description: '',
        start: toLocalInput(base.toISOString()),
        end: toLocalInput(end.toISOString()),
      },
    });
  }

  async function submitEvent(e: FormEvent<HTMLFormElement>, mode: 'create' | 'edit') {
    e.preventDefault();
    if (!modal) return;
    const form = e.currentTarget;
    const data = new FormData(form);

    const payload = {
      summary: String(data.get('summary') ?? ''),
      start: String(data.get('start') ?? ''),
      end: String(data.get('end') ?? ''),
      description: String(data.get('description') ?? ''),
    };

    const url =
      mode === 'create'
        ? '/api/calendar/events'
        : `/api/calendar/events/${(modal as { event: CalendarEvent }).event.id}`;

    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(url, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo guardar el evento.');
      setModal(null);
      setNotice(mode === 'create' ? 'Evento creado en Google Calendar.' : 'Evento actualizado.');
      await fetchEvents();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Error al guardar el evento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!modal || modal.mode !== 'edit') return;
    if (!window.confirm('¿Eliminar este evento del calendario?')) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/calendar/events/${modal.event.id}`, { method: 'DELETE' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo eliminar el evento.');
      setModal(null);
      setNotice('Evento eliminado.');
      await fetchEvents();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setSaving(false);
    }
  }

  const defaultForm: EventForm = useMemo(() => {
    if (modal?.mode === 'create') return modal.initial;
    if (modal?.mode === 'edit') {
      const ev = modal.event;
      return {
        summary: ev.summary ?? '',
        description: ev.description ?? '',
        start: ev.start?.dateTime ? toLocalInput(ev.start.dateTime) : '',
        end: ev.end?.dateTime ? toLocalInput(ev.end.dateTime) : '',
      };
    }
    return { summary: '', description: '', start: '', end: '' };
  }, [modal]);

  if (!googleConfigured) {
    return (
      <div className="card p-12 text-center">
        <p className="font-medium text-slate-700">Google Calendar no está configurado.</p>
        <p className="mt-2 text-sm text-slate-500">
          Define <code>GOOGLE_SERVICE_ACCOUNT_JSON</code> y <code>GOOGLE_CALENDAR_ID</code> en
          las variables de entorno para habilitar la integración.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => changeMonth(-1)} className="btn-secondary px-3">‹</button>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">{MONTHS[month]} {year}</h2>
          <button type="button" onClick={() => changeMonth(1)} className="btn-secondary px-3">›</button>
        </div>
        <button type="button" onClick={() => openCreate()} className="btn-primary">+ Nuevo evento</button>
      </div>

      {notice && <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Cargando eventos…</p>}

      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            const dayEvents = day ? events.filter((ev) => eventDay(ev) === day) : [];
            return (
              <button
                key={i}
                type="button"
                disabled={!day}
                onClick={() => day && openCreate(day)}
                className="min-h-24 border-b border-r border-slate-100 p-1.5 text-left align-top transition hover:bg-brand-50 disabled:cursor-default"
              >
                {day && (
                  <>
                    <span className="text-xs font-medium text-slate-500">{day}</span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          onClick={(e) => { e.stopPropagation(); setModal({ mode: 'edit', event: ev }); }}
                          className="cursor-pointer truncate rounded bg-brand-100 px-1.5 py-0.5 text-[11px] text-brand-800"
                        >
                          {ev.summary ?? 'Evento'}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="text-[11px] text-slate-400">+{dayEvents.length - 3} más</span>
                      )}
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setModal(null)} aria-hidden="true" />
          <div className="card relative z-10 w-full max-w-lg p-6 sm:p-8">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              {modal.mode === 'edit' ? 'Editar evento' : 'Nuevo evento'}
            </h2>
            <form
              onSubmit={(e) => submitEvent(e, modal.mode === 'edit' ? 'edit' : 'create')}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label htmlFor="ev-summary" className="label">Título</label>
                <input id="ev-summary" name="summary" className="input" defaultValue={defaultForm.summary} required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-start" className="label">Inicio</label>
                  <input id="ev-start" name="start" type="datetime-local" className="input" defaultValue={defaultForm.start} required />
                </div>
                <div>
                  <label htmlFor="ev-end" className="label">Fin</label>
                  <input id="ev-end" name="end" type="datetime-local" className="input" defaultValue={defaultForm.end} required />
                </div>
              </div>
              <div>
                <label htmlFor="ev-desc" className="label">Descripción</label>
                <textarea id="ev-desc" name="description" rows={3} className="input resize-none" defaultValue={defaultForm.description} />
              </div>
              <div className="flex justify-end gap-3">
                {modal.mode === 'edit' && (
                  <button type="button" onClick={handleDelete} className="btn-danger">Eliminar</button>
                )}
                <button type="button" onClick={() => setModal(null)} className="btn-secondary">Cancelar</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
