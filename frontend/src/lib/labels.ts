// Libellés français et couleurs des énumérations

export const LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  DEVOPS: 'DevOps',
  VIEWER: 'Viewer',
  ACTIVE: 'Actif',
  ON_HOLD: 'En pause',
  ARCHIVED: 'Archivé',
  DEVELOPMENT: 'Développement',
  STAGING: 'Pré-production',
  PRODUCTION: 'Production',
  ONLINE: 'En ligne',
  OFFLINE: 'Hors ligne',
  MAINTENANCE: 'Maintenance',
  RUNNING: 'En cours',
  STOPPED: 'Arrêtée',
  DEPLOYING: 'Déploiement',
  FAILED: 'En échec',
  INFO: 'Info',
  WARNING: 'Avertissement',
  CRITICAL: 'Critique',
  OPEN: 'Ouverte',
  ACKNOWLEDGED: 'Prise en charge',
  RESOLVED: 'Résolue',
  CPU: 'CPU',
  RAM: 'RAM',
  GT: 'Supérieur à (>)',
  LT: 'Inférieur à (<)',
};

type Tone = 'green' | 'red' | 'amber' | 'blue' | 'gray' | 'violet';

export const TONES: Record<string, Tone> = {
  ADMIN: 'violet',
  DEVOPS: 'blue',
  VIEWER: 'gray',
  ACTIVE: 'green',
  ON_HOLD: 'amber',
  ARCHIVED: 'gray',
  DEVELOPMENT: 'blue',
  STAGING: 'amber',
  PRODUCTION: 'violet',
  ONLINE: 'green',
  OFFLINE: 'red',
  MAINTENANCE: 'amber',
  RUNNING: 'green',
  STOPPED: 'gray',
  DEPLOYING: 'blue',
  FAILED: 'red',
  INFO: 'blue',
  WARNING: 'amber',
  CRITICAL: 'red',
  OPEN: 'red',
  ACKNOWLEDGED: 'amber',
  RESOLVED: 'green',
};

export const label = (v: string | null | undefined) => (v ? (LABELS[v] ?? v) : '—');

export const options = (values: string[]) => values.map((v) => ({ value: v, label: label(v) }));

export const formatDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
    : '—';

/** Couleurs des graphiques (même teinte que les badges) */
export const CHART_COLORS: Record<Tone, string> = {
  green: '#16a34a',
  red: '#dc2626',
  amber: '#d97706',
  blue: '#2563eb',
  gray: '#6b7280',
  violet: '#7c3aed',
};

export const toneColor = (v: string) => CHART_COLORS[TONES[v] ?? 'gray'];
