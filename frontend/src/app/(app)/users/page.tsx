'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Empty, ErrorBox, PageHeader, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, label } from '@/lib/labels';
import { useFetch } from '@/lib/useFetch';
import type { Role, User } from '@/lib/types';

const ROLES: Role[] = ['ADMIN', 'DEVOPS', 'VIEWER'];

// Page réservée aux administrateurs (protégée par le middleware et par @Roles(ADMIN) côté API)
export default function UsersPage() {
  const { user: me } = useAuth();
  const { data, error, loading, reload, setData } = useFetch<User[]>('/users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [savingId, setSavingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const rows = useMemo(() => {
    const term = search.toLowerCase();
    return (data ?? [])
      .filter((u) => !roleFilter || u.role === roleFilter)
      .filter((u) => !term || `${u.email} ${u.firstName} ${u.lastName}`.toLowerCase().includes(term))
      .sort((a, b) => a.id - b.id);
  }, [data, search, roleFilter]);

  const changeRole = async (u: User, role: Role) => {
    setSavingId(u.id);
    setActionError(null);
    try {
      const updated = await api<User>(`/users/${u.id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      setData((data ?? []).map((x) => (x.id === u.id ? updated : x)));
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <PageHeader title="Utilisateurs" subtitle="Gestion des comptes et des rôles (réservé aux administrateurs)." />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          ['ADMIN', 'Gestion complète, suppression et attribution des rôles'],
          ['DEVOPS', 'Création et modification des ressources'],
          ['VIEWER', 'Consultation uniquement'],
        ].map(([r, d]) => (
          <div key={r} className="card p-4">
            <Badge value={r} />
            <p className="mt-2 text-sm text-slate-600">{d}</p>
            <p className="mt-1 text-xs text-slate-400">{(data ?? []).filter((u) => u.role === r).length} utilisateur(s)</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-2.5 border-b border-slate-100 px-4 py-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Rechercher par nom ou email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input sm:w-48" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Rôle">
            <option value="">Rôle : tous</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{label(r)}</option>
            ))}
          </select>
        </div>

        {actionError && <div className="p-4 pb-0"><ErrorBox message={actionError} /></div>}

        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><ErrorBox message={error} onRetry={() => reload()} /></div>
        ) : rows.length === 0 ? (
          <Empty text="Aucun utilisateur trouvé" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className="th">Utilisateur</th>
                  <th className="th">Statut</th>
                  <th className="th">Inscrit le</th>
                  <th className="th">Rôle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td className="td">
                      <p className="font-medium">{`${u.firstName} ${u.lastName}`.trim() || '—'}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="td">
                      <span className={u.isActive ? 'text-green-700' : 'text-slate-400'}>{u.isActive ? 'Actif' : 'Désactivé'}</span>
                    </td>
                    <td className="td whitespace-nowrap text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="td">
                      <select
                        className="input w-40 py-1.5"
                        value={u.role}
                        disabled={savingId === u.id || u.id === me?.id}
                        title={u.id === me?.id ? 'Vous ne pouvez pas modifier votre propre rôle' : undefined}
                        onChange={(e) => changeRole(u, e.target.value as Role)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{label(r)}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
