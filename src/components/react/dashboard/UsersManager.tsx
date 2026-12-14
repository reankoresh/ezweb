import { useCallback, useEffect, useState } from 'react';

interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
  role: 'admin' | 'editor' | null;
  createdAt: string | null;
}

export default function UsersManager() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/users');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudieron cargar los usuarios.');
      setUsers(body.users ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function changeRole(user: AdminUser, role: 'admin' | 'editor') {
    setPendingId(user.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${user.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'No se pudo actualizar el rol.');
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role } : u)));
      setNotice(`Rol de ${user.email} actualizado a ${role}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Error al actualizar el rol.');
    } finally {
      setPendingId(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Cargando usuarios…</p>;
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p role="alert" className="text-red-700">{error}</p>
        <button type="button" onClick={load} className="btn-secondary mt-4">Reintentar</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Usuario</th>
              <th className="px-4 py-3 font-semibold">Rol actual</th>
              <th className="px-4 py-3 font-semibold">Cambiar rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{user.fullName ?? 'Sin nombre'}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={`badge ${user.role === 'admin' ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-600'}`}>
                    {user.role ?? 'Sin rol'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Rol de ${user.email}`}
                      value={user.role ?? 'editor'}
                      onChange={(e) => changeRole(user, e.target.value as 'admin' | 'editor')}
                      disabled={pendingId === user.id}
                      className="input w-auto py-1.5"
                    >
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="p-8 text-center text-slate-500">No hay usuarios registrados.</p>
        )}
      </div>
    </div>
  );
}
