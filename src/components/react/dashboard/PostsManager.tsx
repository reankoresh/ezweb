import { useCallback, useEffect, useState } from 'react';
import PostComposer, { type ComposerData } from './PostComposer';
import type { Channel, Post, PostStatus } from './types';

interface PostsManagerProps {
  initialPosts: Post[];
  initialError?: string | null;
}

type Modal =
  | { mode: 'create' }
  | { mode: 'edit'; post: Post }
  | null;

const STATUS_STYLE: Record<PostStatus, string> = {
  draft: 'bg-slate-100 text-slate-600',
  scheduled: 'bg-brand-100 text-brand-700',
  published: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

const STATUS_LABEL: Record<PostStatus, string> = {
  draft: 'Borrador',
  scheduled: 'Programada',
  published: 'Publicada',
  failed: 'Fallida',
};

const CHANNEL_LABEL: Record<Channel, string> = {
  facebook: 'Facebook',
  whatsapp: 'WhatsApp',
};

function formatDate(iso: string | null): string {
  if (!iso) return 'Sin fecha';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PostsManager({ initialPosts, initialError }: PostsManagerProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [modal, setModal] = useState<Modal>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (initialError) setNotice({ type: 'error', text: initialError });
  }, [initialError]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/posts');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Error al cargar publicaciones.');
      setPosts(body.posts ?? []);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Error al cargar.' });
    }
  }, []);

  async function handleCreate(data: ComposerData) {
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo crear la publicación.');
      setPosts((prev) => [body.post, ...prev]);
      setNotice({ type: 'success', text: 'Publicación creada.' });
      setModal(null);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Error al crear.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEdit(data: ComposerData) {
    if (modal?.mode !== 'edit') return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/posts/${modal.post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo actualizar la publicación.');
      setPosts((prev) => prev.map((p) => (p.id === body.post.id ? body.post : p)));
      setNotice({ type: 'success', text: 'Publicación actualizada.' });
      setModal(null);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Error al actualizar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(post: Post) {
    if (!window.confirm(`¿Eliminar la publicación «${post.title}»?`)) return;
    setNotice(null);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo eliminar la publicación.');
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setNotice({ type: 'success', text: 'Publicación eliminada.' });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Error al eliminar.' });
    }
  }

  async function handlePublish(post: Post) {
    setNotice(null);
    try {
      const res = await fetch(`/api/posts/${post.id}/publish`, { method: 'POST' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo publicar.');

      const result = body.result as { errors?: { channel: Channel; message: string }[] };
      if (result?.errors?.length) {
        const detail = result.errors.map((e) => `${CHANNEL_LABEL[e.channel]}: ${e.message}`).join(' · ');
        setNotice({ type: 'error', text: `Publicación con incidencias: ${detail}` });
      } else {
        setNotice({ type: 'success', text: 'Publicación enviada correctamente.' });
      }
      if (body.post) {
        setPosts((prev) => prev.map((p) => (p.id === body.post.id ? body.post : p)));
      }
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Error al publicar.' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {posts.length} {posts.length === 1 ? 'publicación' : 'publicaciones'}
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={refresh} className="btn-secondary">Recargar</button>
          <button type="button" onClick={() => setModal({ mode: 'create' })} className="btn-primary">
            + Nueva publicación
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${
            notice.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-slate-500">Aún no hay publicaciones. Crea la primera para empezar.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <article key={post.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{post.title}</h3>
                    <span className={`badge ${STATUS_STYLE[post.status]}`}>{STATUS_LABEL[post.status]}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {post.channels.map((c) => (
                      <span key={c} className="badge bg-slate-50 text-slate-600 ring-1 ring-slate-200">
                        {CHANNEL_LABEL[c]}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-xs text-slate-500">{formatDate(post.scheduled_for)}</span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{post.content}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                {post.status !== 'published' && (
                  <button type="button" onClick={() => handlePublish(post)} className="btn-primary py-2 text-xs">
                    Publicar ahora
                  </button>
                )}
                <button type="button" onClick={() => setModal({ mode: 'edit', post })} className="btn-secondary py-2 text-xs">
                  Editar
                </button>
                <button type="button" onClick={() => handleDelete(post)} className="btn-secondary py-2 text-xs text-red-600 hover:bg-red-50">
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setModal(null)} aria-hidden="true" />
          <div className="card relative z-10 w-full max-w-lg p-6 sm:p-8">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              {modal.mode === 'edit' ? 'Editar publicación' : 'Nueva publicación'}
            </h2>
            <div className="mt-5">
              <PostComposer
                initial={modal.mode === 'edit' ? {
                  title: modal.post.title,
                  content: modal.post.content,
                  channels: modal.post.channels,
                  scheduled_for: modal.post.scheduled_for,
                } : undefined}
                submitting={submitting}
                onSubmit={modal.mode === 'edit' ? handleEdit : handleCreate}
                onCancel={() => setModal(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
