// Périodes d'analyse partagées par le monitoring et le dashboard
export const PERIODS = ['1h', '24h', '7d', '30d'] as const;
export type Period = (typeof PERIODS)[number];

const PERIOD_MS: Record<Period, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

/** Date de début d'une période, relative à maintenant */
export function periodStart(period: Period, now = Date.now()): Date {
  return new Date(now - PERIOD_MS[period]);
}

/**
 * Taille de tranche (ms) pour agréger une période en 60 points maximum :
 * 1h → 1 min, 24h → 30 min, 7d → 3 h, 30d → 12 h
 */
export function bucketSize(period: Period): number {
  const steps = [60_000, 300_000, 900_000, 1_800_000, 3_600_000, 10_800_000, 21_600_000, 43_200_000, 86_400_000];
  return steps.find((s) => PERIOD_MS[period] / s <= 60) ?? 86_400_000;
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Agrège des mesures en moyennes CPU/RAM et disponibilité par tranche de temps */
export function bucketize(
  rows: { cpuUsage: number; ramUsage: number; isUp: boolean; recordedAt: Date }[],
  period: Period,
) {
  const step = bucketSize(period);
  const buckets = new Map<number, { cpu: number; ram: number; up: number; n: number }>();
  for (const m of rows) {
    const t = Math.floor(m.recordedAt.getTime() / step) * step;
    const b = buckets.get(t) ?? { cpu: 0, ram: 0, up: 0, n: 0 };
    b.cpu += m.cpuUsage;
    b.ram += m.ramUsage;
    b.up += m.isUp ? 1 : 0;
    b.n += 1;
    buckets.set(t, b);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([t, b]) => ({
      timestamp: new Date(t).toISOString(),
      cpu: round1(b.cpu / b.n),
      ram: round1(b.ram / b.n),
      availability: round1((b.up / b.n) * 100),
      samples: b.n,
    }));
}
