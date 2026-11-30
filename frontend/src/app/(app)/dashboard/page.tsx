'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppWindow, Bell, FolderKanban, Gauge, RefreshCw, Server as ServerIcon, ShieldAlert } from 'lucide-react';
import { ChartCard, PERIODS, StatusBars, toChart, UsageChart } from '@/components/charts';
import { Badge, Empty, ErrorBox, PageHeader, Spinner, StatCard } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { useFetch } from '@/lib/useFetch';
import type { DashboardSummary, Paginated, Period, Project, Server, UsagePoint } from '@/lib/types';

const REFRESH_MS = 30_000;

function Dashboard() {
  const { user } = useAuth();
  const params = useSearchParams();

  // Filtres transmis au module Dashboard du backend
  const [projectId, setProjectId] = useState('');
  const [provider, setProvider] = useState('');
  const [period, setPeriod] = useState<Period>('24h');
  const q = new URLSearchParams({ period });
  if (projectId) q.set('projectId', projectId);
  if (provider) q.set('provider', provider);

  // Agrégations calculées côté serveur (compteurs, répartitions, moyennes), actualisées toutes les 30 s
  const summary = useFetch<DashboardSummary>(`/dashboard/summary?${q}`, REFRESH_MS);
  const usage = useFetch<{ points: UsagePoint[] }>(`/dashboard/usage?${q}`, REFRESH_MS);
  // Listes pour alimenter les filtres
  const projects = useFetch<Paginated<Project>>('/projects?limit=100');
  const servers = useFetch<Paginated<Server>>('/servers?limit=100');
  const providers = [...new Set((servers.data?.data ?? []).map((s) => s.provider))].sort();

  const s = summary.data;
  const c = s?.counters;
  const error = summary.error || usage.error;
  const online = c?.servers.byStatus.ONLINE ?? 0;

  return (
    <div>
      <PageHeader
        title={`Bonjour${user?.firstName ? `, ${user.firstName}` : ''}`}
        subtitle="Vue d'ensemble de l'infrastructure (actualisée toutes les 30 s)."
        actions={
          <button className="btn-secondary" onClick={() => [summary, usage].forEach((r) => r.reload())}>
            <RefreshCw className="h-4 w-4" /> Actualiser
          </button>
        }
      />

      {params.get('forbidden') && (
        <div className="mb-4">
          <ErrorBox message="Accès refusé : cette page est réservée aux administrateurs." />
        </div>
      )}

      {/* Filtres */}
      <div className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap">
        <select className="input sm:w-56" value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="Projet">
          <option value="">Tous les projets</option>
          {(projects.data?.data ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select className="input sm:w-48" value={provider} onChange={(e) => setProvider(e.target.value)} aria-label="Fournisseur">
          <option value="">Tous les fournisseurs</option>
          {providers.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select className="input sm:w-44" value={period} onChange={(e) => setPeriod(e.target.value as Period)} aria-label="Période">
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBox message={error} onRetry={() => [summary, usage].forEach((r) => r.reload())} />
        </div>
      )}

      {!s || !c ? (
        summary.loading ? <Spinner /> : null
      ) : (
        <>
          {/* Compteurs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Projets" value={c.projects.total} icon={<FolderKanban className="h-5 w-5" />} hint={`${c.projects.active} actif(s) · ${c.environments} environnement(s)`} />
            <StatCard label="Serveurs en ligne" value={`${online} / ${c.servers.total}`} tone={online < c.servers.total ? 'amber' : 'green'} icon={<ServerIcon className="h-5 w-5" />} hint={`${c.servers.byStatus.MAINTENANCE} en maintenance`} />
            <StatCard label="Applications actives" value={`${c.applications.byStatus.RUNNING} / ${c.applications.total}`} tone={c.applications.byStatus.FAILED ? 'red' : 'indigo'} icon={<AppWindow className="h-5 w-5" />} hint={`${c.applications.byStatus.FAILED} en échec`} />
            <StatCard label="Disponibilité" value={s.monitoring.availability != null ? `${s.monitoring.availability} %` : '—'} tone={s.monitoring.availability != null && s.monitoring.availability < 99 ? 'amber' : 'green'} icon={<Gauge className="h-5 w-5" />} hint={`${s.monitoring.samples} mesure(s) sur la période`} />
            <StatCard label="Alertes non résolues" value={c.alerts.unresolved} tone={c.alerts.critical ? 'red' : c.alerts.unresolved ? 'amber' : 'green'} icon={<Bell className="h-5 w-5" />} hint={`${c.alerts.critical} critique(s) · ${c.alerts.inPeriod} sur la période`} />
          </div>

          {/* Graphiques */}
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <ChartCard
                title="Utilisation moyenne CPU / RAM"
                subtitle={s.monitoring.avgCpu != null ? `Moyenne sur la période : CPU ${s.monitoring.avgCpu} % · RAM ${s.monitoring.avgRam} %` : undefined}
              >
                {usage.data?.points.length ? <UsageChart data={toChart(usage.data.points)} /> : <Empty text="Aucune mesure sur cette période" />}
              </ChartCard>
            </div>
            <ChartCard title="Serveurs par statut">
              {c.servers.total ? <StatusBars counts={c.servers.byStatus} /> : <Empty text="Aucun serveur" />}
            </ChartCard>
            <ChartCard title="Alertes non résolues par gravité">
              {c.alerts.unresolved ? (
                <StatusBars counts={{ CRITICAL: c.alerts.unresolvedBySeverity.CRITICAL, WARNING: c.alerts.unresolvedBySeverity.WARNING, INFO: c.alerts.unresolvedBySeverity.INFO }} />
              ) : (
                <Empty text="Aucune alerte en cours" />
              )}
            </ChartCard>
            <ChartCard title="Applications par statut">
              {c.applications.total ? <StatusBars counts={c.applications.byStatus} /> : <Empty text="Aucune application" />}
            </ChartCard>

            {/* Serveurs les plus chargés */}
            <ChartCard title="Serveurs les plus chargés" subtitle="CPU moyen sur la période">
              {s.topServersByCpu.length === 0 ? (
                <Empty text="Aucune mesure" />
              ) : (
                <ul className="space-y-3">
                  {s.topServersByCpu.map((t) => (
                    <li key={t.serverId}>
                      <div className="mb-1 flex justify-between text-sm">
                        <Link href={`/monitoring?server=${t.serverId}`} className="font-medium hover:underline">{t.serverName}</Link>
                        <span className="tabular-nums text-slate-600">{t.avgCpu} %</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full" style={{ width: `${Math.min(100, t.avgCpu)}%`, background: '#2a78d6' }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>

            {/* Derniers incidents */}
            <div className="xl:col-span-3">
              <ChartCard
                title="Derniers incidents"
                actions={<Link href="/alerts" className="text-sm font-medium text-brand-600 hover:underline">Tout voir</Link>}
              >
                {s.recentAlerts.length === 0 ? (
                  <Empty text="Aucun incident" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {s.recentAlerts.map((a) => (
                      <li key={a.id} className="flex items-start gap-3 py-2.5">
                        <ShieldAlert className={`mt-0.5 h-4 w-4 shrink-0 ${a.severity === 'CRITICAL' ? 'text-red-600' : a.severity === 'WARNING' ? 'text-amber-600' : 'text-blue-600'}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{a.message}</p>
                          <p className="text-xs text-slate-500">{a.server?.name} · {formatDate(a.createdAt)}</p>
                        </div>
                        <Badge value={a.severity} />
                        <Badge value={a.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </ChartCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Dashboard />
    </Suspense>
  );
}
