'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { label, toneColor } from '@/lib/labels';
import type { Period, UsagePoint } from '@/lib/types';

// Palette catégorielle (ordre fixe) : CPU = emplacement 1, RAM = emplacement 2
export const SERIES = { cpu: '#2a78d6', ram: '#eb6834' };
const GRID = '#e2e8f0';
const AXIS = { fontSize: 11, fill: '#64748b' };

export const PERIODS: { value: Period; label: string }[] = [
  { value: '1h', label: 'Dernière heure' },
  { value: '24h', label: '24 heures' },
  { value: '7d', label: '7 jours' },
  { value: '30d', label: '30 jours' },
];

/** Convertit les points renvoyés par l'API pour le graphique */
export const toChart = (points: UsagePoint[]) =>
  points.map((p) => ({ t: new Date(p.timestamp).getTime(), cpu: p.cpu, ram: p.ram }));

const formatTick = (t: number, spanMs: number) =>
  new Date(t).toLocaleString('fr-FR', spanMs > 86_400_000 ? { day: '2-digit', month: '2-digit' } : { hour: '2-digit', minute: '2-digit' });

/** Courbes CPU / RAM en % sur un seul axe (0-100) */
export function UsageChart({ data, height = 280 }: { data: { t: number; cpu: number; ram: number }[]; height?: number }) {
  const span = data.length > 1 ? data[data.length - 1].t - data[0].t : 0;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(t) => formatTick(t, span)}
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          minTickGap={40}
        />
        <YAxis domain={[0, 100]} unit="%" tick={AXIS} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          labelFormatter={(t) => new Date(t as number).toLocaleString('fr-FR')}
          formatter={(v: number, name: string) => [`${v} %`, name]}
          contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px -6px rgb(16 24 40 / 0.15)', fontSize: 12.5, padding: '8px 12px' }}
          cursor={{ stroke: '#94a3b8', strokeWidth: 1 }}
        />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12.5, color: '#334155', paddingTop: 8 }} />
        <Line type="monotone" dataKey="cpu" name="CPU" stroke={SERIES.cpu} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
        <Line type="monotone" dataKey="ram" name="RAM" stroke={SERIES.ram} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Répartition par statut : barres libellées sur l'axe (la couleur n'est jamais le seul repère) */
export function StatusBars({ counts, height = 200 }: { counts: Record<string, number>; height?: number }) {
  const data = Object.entries(counts).map(([status, value]) => ({ status, name: label(status), value }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }} barCategoryGap={10}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: '#334155' }} tickLine={false} axisLine={false} width={110} />
        <Tooltip
          cursor={{ fill: '#f1f5f9' }}
          formatter={(v: number) => [v, 'Nombre']}
          contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px -6px rgb(16 24 40 / 0.15)', fontSize: 12.5, padding: '8px 12px' }}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} label={{ position: 'right', fontSize: 12, fill: '#334155' }}>
          {data.map((d) => (
            <Cell key={d.status} fill={toneColor(d.status)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ChartCard({ title, subtitle, children, actions }: { title: string; subtitle?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="card flex h-full flex-col">
      <header className="card-header">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
        {actions}
      </header>
      <div className="flex-1 p-5">{children}</div>
    </section>
  );
}
