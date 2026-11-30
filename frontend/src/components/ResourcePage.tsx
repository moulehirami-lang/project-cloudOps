'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { can, useAuth } from '@/lib/auth';
import { useFetch } from '@/lib/useFetch';
import type { Paginated } from '@/lib/types';
import { ConfirmModal, Empty, ErrorBox, Modal, PageHeader, Spinner } from './ui';

export interface Option {
  value: string | number;
  label: string;
}

export interface Field {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea';
  required?: boolean;
  options?: Option[];
  /** Pour les selects pointant vers un ID : convertit la valeur en nombre */
  numeric?: boolean;
  /** Select Oui / Non : convertit la valeur en booléen */
  boolean?: boolean;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  minLength?: number;
}

export interface Column<T> {
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export interface Filter {
  key: string;
  label: string;
  options: Option[];
}

interface Props<T extends { id: number }> {
  title: string;
  subtitle?: string;
  endpoint: string;
  entity: string; // ex. « serveur », pour les libellés
  columns: Column<T>[];
  fields: Field[];
  filters?: Filter[];
  /** Champs utilisés par la recherche texte (mode client) */
  searchKeys?: (keyof T)[];
  /** Pagination, recherche et filtres délégués au backend (?page&limit&search&...) */
  serverPaginated?: boolean;
  rowActions?: (row: T, reload: () => void) => React.ReactNode;
  /** Rafraîchissement automatique en ms */
  refreshMs?: number;
}

const PAGE_SIZE = 10;

export function ResourcePage<T extends { id: number }>(props: Props<T>) {
  const { title, subtitle, endpoint, entity, columns, fields, filters = [], searchKeys = [], serverPaginated, rowActions, refreshMs } = props;
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => setPage(1), [debounced, filterValues]);

  // URL de chargement : en mode serveur, la pagination et les filtres sont passés en query string
  const url = useMemo(() => {
    if (!serverPaginated) return endpoint;
    const q = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (debounced) q.set('search', debounced);
    Object.entries(filterValues).forEach(([k, v]) => v && q.set(k, v));
    return `${endpoint}?${q}`;
  }, [endpoint, serverPaginated, page, debounced, filterValues]);

  const { data, error, loading, reload } = useFetch<T[] | Paginated<T>>(url, refreshMs);

  // Mode client : recherche, filtres et pagination en local
  const { rows, total, totalPages } = useMemo(() => {
    if (!data) return { rows: [] as T[], total: 0, totalPages: 1 };
    if (!Array.isArray(data)) {
      return { rows: data.data, total: data.meta.total, totalPages: Math.max(1, data.meta.totalPages) };
    }
    const term = debounced.toLowerCase();
    const filtered = data
      .filter((row) =>
        Object.entries(filterValues).every(([k, v]) => !v || String((row as Record<string, unknown>)[k]) === v),
      )
      .filter((row) => !term || searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(term)))
      .sort((a, b) => a.id - b.id);
    return {
      rows: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
    };
  }, [data, debounced, filterValues, page, searchKeys]);

  const canWrite = can.write(user?.role) && fields.length > 0;
  const canDelete = can.delete(user?.role);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api(`${endpoint}/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      setActionError(null);
      reload(true);
    } catch (e) {
      setDeleting(null);
      setActionError((e as Error).message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const showActions = canWrite || canDelete || !!rowActions;

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <button className="btn-secondary" onClick={() => reload()} title="Actualiser">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Actualiser</span>
            </button>
            {canWrite && (
              <button className="btn-primary" onClick={() => setEditing('new')}>
                <Plus className="h-4 w-4" /> Ajouter
              </button>
            )}
          </>
        }
      />

      <div className="card overflow-hidden">
        {/* Barre d'outils : recherche et filtres */}
        <div className="flex flex-col gap-2.5 border-b border-slate-100 bg-white px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder={`Rechercher un ${entity}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {filters.map((f) => (
            <select
              key={f.key}
              className={`input sm:w-auto sm:min-w-40 ${filterValues[f.key] ? 'border-brand-300 bg-brand-50/50 text-brand-800' : ''}`}
              value={filterValues[f.key] ?? ''}
              onChange={(e) => setFilterValues({ ...filterValues, [f.key]: e.target.value })}
              aria-label={f.label}
            >
              <option value="">{f.label} : tous</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ))}
          {(search || Object.values(filterValues).some(Boolean)) && (
            <button
              className="text-sm font-medium text-slate-500 hover:text-slate-900"
              onClick={() => {
                setSearch('');
                setFilterValues({});
              }}
            >
              Réinitialiser
            </button>
          )}
        </div>

        {actionError && (
          <div className="px-4 pt-4">
            <ErrorBox message={actionError} />
          </div>
        )}

        {loading && !data ? (
          <Spinner />
        ) : error && !data ? (
          <div className="p-4">
            <ErrorBox message={error} onRetry={() => reload()} />
          </div>
        ) : rows.length === 0 ? (
          <Empty
            text={`Aucun ${entity} trouvé`}
            hint={search || Object.values(filterValues).some(Boolean) ? 'Modifiez la recherche ou les filtres.' : canWrite ? 'Cliquez sur « Ajouter » pour en créer un.' : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  {columns.map((c) => (
                    <th key={c.header} className={`th ${c.className ?? ''}`}>
                      {c.header}
                    </th>
                  ))}
                  {showActions && <th className="th w-px text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="group transition-colors hover:bg-slate-50/70">
                    {columns.map((c) => (
                      <td key={c.header} className={`td ${c.className ?? ''}`}>
                        {c.render(row)}
                      </td>
                    ))}
                    {showActions && (
                      <td className="td py-2 text-right">
                        <div className="flex items-center justify-end gap-0.5 opacity-80 transition group-hover:opacity-100">
                          {rowActions?.(row, () => reload(true))}
                          {canWrite && (
                            <button className="btn-icon" onClick={() => setEditing(row)} title="Modifier" aria-label="Modifier">
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="btn-icon hover:bg-red-50 hover:text-red-600"
                              onClick={() => setDeleting(row)}
                              title="Supprimer"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[13px] text-slate-500">
          <span className="tabular-nums">
            {total === 0 ? (
              `0 ${entity}`
            ) : (
              <>
                <span className="font-medium text-slate-700">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)}
                </span>{' '}
                sur <span className="font-medium text-slate-700">{total}</span> {entity}
                {total > 1 ? 's' : ''}
              </>
            )}
          </span>
          <div className="flex items-center gap-1">
            <button className="btn-secondary h-8 w-8 px-0" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Page précédente">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 tabular-nums">
              Page {page} / {totalPages}
            </span>
            <button className="btn-secondary h-8 w-8 px-0" disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Page suivante">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {editing && (
        <ResourceForm
          title={editing === 'new' ? `Nouveau ${entity}` : `Modifier le ${entity}`}
          fields={fields}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSubmit={async (payload) => {
            if (editing === 'new') await api(endpoint, { method: 'POST', body: JSON.stringify(payload) });
            else await api(`${endpoint}/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
            setEditing(null);
            reload(true);
          }}
        />
      )}

      {deleting && (
        <ConfirmModal
          message={`Supprimer définitivement ce ${entity} (#${deleting.id}) ? Cette action est irréversible.`}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function ResourceForm({
  title,
  fields,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  fields: Field[];
  initial: object | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((f) => {
        const v = initial ? (initial as Record<string, unknown>)[f.name] : undefined;
        if (v !== null && v !== undefined) return [f.name, String(v)];
        // Valeur par défaut : premier choix pour un select d'énumération obligatoire
        const first = f.type === 'select' && f.required && !f.numeric ? f.options?.[0]?.value : undefined;
        return [f.name, first !== undefined ? String(first) : ''];
      }),
    ),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    // Conversion vers les types attendus par les DTO du backend
    const payload: Record<string, unknown> = {};
    for (const f of fields) {
      const raw = values[f.name].trim();
      if (raw === '') {
        if (initial && !f.required) payload[f.name] = null; // vider un champ optionnel en édition
        continue;
      }
      payload[f.name] = f.boolean ? raw === 'true' : f.type === 'number' || f.numeric ? Number(raw) : raw;
    }
    try {
      await onSubmit(payload);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.name} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
            <label className="label" htmlFor={f.name}>
              {f.label}
              {f.required && <span className="text-red-500"> *</span>}
            </label>
            {f.type === 'select' ? (
              <select
                id={f.name}
                className="input"
                required={f.required}
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              >
                {(!f.required || f.numeric) && <option value="">{f.required ? 'Sélectionner…' : '— Aucun —'}</option>}
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea
                id={f.name}
                className="input min-h-24"
                required={f.required}
                placeholder={f.placeholder}
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              />
            ) : (
              <input
                id={f.name}
                className="input"
                type={f.type}
                required={f.required}
                min={f.min}
                max={f.max}
                step={f.step}
                minLength={f.minLength}
                placeholder={f.placeholder}
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              />
            )}
          </div>
        ))}
        {error && (
          <div className="sm:col-span-2">
            <ErrorBox message={error} />
          </div>
        )}
        <div className="sm:col-span-2 -mx-6 -mb-5 mt-2 flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Enregistrer
          </button>
        </div>
      </form>
    </Modal>
  );
}
