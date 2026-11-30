'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Activity, BellRing, Cpu, Gauge, Loader2, MemoryStick, Zap } from 'lucide-react';
import { ChartCard, PERIODS, toChart, UsageChart } from '@/components/charts';
import { Badge, Empty, ErrorBox, PageHeader, Spinner, StatCard } from '@/components/ui';
import { api } from '@/lib/api';
import { can, useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { useFetch } from '@/lib/useFetch';
import type { Alert, Metric, Paginated, Period, Server, ServerAvailability, UsagePoint } from '@/lib/types';

const REFRESH_MS = 15_000;

function Monitoring() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [period, setPeriod] = useState<Period>('24h');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'alert'; text: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const servers = useFetch<Paginated<Server>>('/servers?limit=100');
  const serverList = servers.data?.data ?? [];
  const selectedId = Number(params.get('server')) || serverList[0]?.id || null;
  const server = serverList.find((s) => s.id === selectedId) ?? null;

  // Données calculées côté backend, actualisées périodiquement
  const q = selectedId ? `serverId=${selectedId}&period=${period}` : null;
  const history = useFetch<{ points: UsagePoint[] }>(q && `/metrics/history?${q}`, REFRESH_MS);
  const availability = useFetch<ServerAvailability[]>(q && `/metrics/availability?${q}`, REFRESH_MS);
  const latest = useFetch<Paginated<Metric>>(q && `/metrics?${q}&limit=10`, REFRESH_MS);
  const latestMetrics = latest.data?.data ?? [];
  const stats = availability.data?.[0];
  const last = latestMetrics[0];

  const reloadAll = () => [history, availability, latest].forEach((r) => r.reload(true));

  // Déclenche immédiatement une collecte simulée (en plus de la tâche planifiée du backend)
  const collectNow = async () => {
    if (!selectedId) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api<{ metrics: Metric[]; alerts: Alert[] }>(`/metrics/simulate?serverId=${selectedId}`, { method: 'POST' });
      const m = res.metrics[0];
      setNotice(
        res.alerts.length
          ? { tone: 'alert', text: `Seuil dépassé : ${res.alerts.map((a) => a.message).join(' • ')}` }
          : { tone: 'ok', text: m ? `Mesure collectée : CPU ${m.cpuUsage} %, RAM ${m.ramUsage} %` : 'Aucune mesure (serveur en maintenance).' },
      );
      reloadAll();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (servers.loading && !servers.data) return <Spinner />;
  if (servers.error) return <ErrorBox message={servers.error} onRetry={() => servers.reload()} />;
  if (!serverList.length) return <Empty text="Aucun serveur à superviser. Ajoutez d'abord un serveur." />;

  const error = history.error || availability.error || latest.error;

  return (
    <div>
      <PageHeader
        title="Monitoring"
        subtitle={`Mesures CPU / RAM collectées automatiquement par le backend (tâche planifiée). Affichage actualisé toutes les ${REFRESH_MS / 1000} s.`}
        actions={
          can.write(user?.role) && (
            <button className="btn-primary" onClick={collectNow} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Collecter maintenant
            </button>
          )
        }
      />

      <div className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <select
          className="input sm:w-72"
          value={selectedId ?? ''}
          onChange={(e) => router.replace(`/monitoring?server=${e.target.value}`)}
          aria-label="Serveur"
        >
          {serverList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.ipAddress})
            </option>
          ))}
        </select>
        <select className="input sm:w-44" value={period} onChange={(e) => setPeriod(e.target.value as Period)} aria-label="Période">
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        {server && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 sm:ml-auto">
            <Badge value={server.status} />
            <span>
              {server.provider} · {server.region} · {server.cpuCores} vCPU · {server.ramGb} Go
            </span>
          </div>
        )}
      </div>

      {server?.status === 'MAINTENANCE' && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Serveur en maintenance : aucune mesure n&apos;est collectée.</p>
      )}
      {notice && (
        <div className={`mb-4 flex items-center gap-2 rounded-lg p-3 text-sm ${notice.tone === 'alert' ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
          {notice.tone === 'alert' ? <BellRing className="h-4 w-4 shrink-0" /> : <Activity className="h-4 w-4 shrink-0" />}
          <span className="flex-1">{notice.text}</span>
          {notice.tone === 'alert' && <Link href="/alerts" className="font-medium underline">Voir les alertes</Link>}
        </div>
      )}
      {actionError && <div className="mb-4"><ErrorBox message={actionError} /></div>}
      {error && <div className="mb-4"><ErrorBox message={error} onRetry={reloadAll} /></div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="CPU actuel"
          value={last?.isUp ? `${last.cpuUsage} %` : '—'}
          icon={<Cpu className="h-5 w-5" />}
          tone={last && last.cpuUsage > 85 ? 'red' : 'indigo'}
          hint={stats?.avgCpu != null ? `Moyenne ${stats.avgCpu} % · pic ${stats.maxCpu} %` : undefined}
        />
        <StatCard
          label="RAM actuelle"
          value={last?.isUp ? `${last.ramUsage} %` : '—'}
          icon={<MemoryStick className="h-5 w-5" />}
          tone={last && last.ramUsage > 90 ? 'red' : 'indigo'}
          hint={stats?.avgRam != null ? `Moyenne ${stats.avgRam} % · pic ${stats.maxRam} %` : undefined}
        />
        <StatCard
          label="Disponibilité"
          value={stats?.availability != null ? `${stats.availability} %` : '—'}
          icon={<Gauge className="h-5 w-5" />}
          tone={stats?.availability != null && stats.availability < 99 ? 'amber' : 'green'}
          hint={stats ? `${stats.upSamples} / ${stats.samples} mesures en ligne` : 'Part des mesures où le serveur répond'}
        />
        <StatCard
          label="Dernière mesure"
          value={<span className="text-base">{stats?.lastRecordedAt ? formatDate(stats.lastRecordedAt) : '—'}</span>}
          icon={<Activity className="h-5 w-5" />}
          hint={last && !last.isUp ? 'Serveur injoignable' : `${stats?.samples ?? 0} mesure(s) sur la période`}
        />
      </div>

      <div className="mt-6">
        <ChartCard title="Historique CPU / RAM" subtitle={`${server?.name ?? ''} · moyennes par tranche de temps`}>
          {history.loading && !history.data ? (
            <Spinner />
          ) : history.data?.points.length ? (
            <UsageChart data={toChart(history.data.points)} height={320} />
          ) : (
            <Empty text="Aucune mesure sur cette période" />
          )}
        </ChartCard>
      </div>

      {/* Tableau des dernières mesures (vue accessible des données) */}
      <div className="card mt-6 overflow-hidden">
        <div className="card-header"><h2 className="text-sm font-semibold text-slate-900">Dernières mesures</h2><span className="text-xs text-slate-500">10 plus récentes</span></div>
        {!latestMetrics.length ? (
          <Empty text="Aucune mesure" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">CPU</th>
                  <th className="th">RAM</th>
                  <th className="th">État</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {latestMetrics.map((m) => (
                  <tr key={m.id}>
                    <td className="td whitespace-nowrap py-2.5 text-slate-600">{formatDate(m.recordedAt)}</td>
                    <td className="td py-2.5">{m.isUp ? `${m.cpuUsage} %` : '—'}</td>
                    <td className="td py-2.5">{m.isUp ? `${m.ramUsage} %` : '—'}</td>
                    <td className="td py-2.5">
                      <span className={m.isUp ? 'text-green-700' : 'font-medium text-red-700'}>{m.isUp ? '● Joignable' : '● Injoignable'}</span>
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

export default function MonitoringPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Monitoring />
    </Suspense>
  );
}
