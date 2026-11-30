'use client';

import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { options } from '@/lib/labels';
import { useLookups } from '@/lib/useLookups';
import type { AlertThreshold } from '@/lib/types';

const METRICS = options(['CPU', 'RAM']);
const COMPARATORS = options(['GT', 'LT']);
const SEVERITIES = options(['INFO', 'WARNING', 'CRITICAL']);
const ACTIVE = [
  { value: 'true', label: 'Actif' },
  { value: 'false', label: 'Désactivé' },
];

export default function ThresholdsPage() {
  const lk = useLookups({ servers: true });

  return (
    <ResourcePage<AlertThreshold>
      title="Seuils d'alerte"
      subtitle="Chaque nouvelle mesure est comparée aux seuils actifs : un dépassement crée automatiquement une alerte. Un seuil sans serveur s'applique à tous les serveurs."
      endpoint="/alert-thresholds"
      entity="seuil"
      filters={[
        { key: 'metricType', label: 'Métrique', options: METRICS },
        { key: 'severity', label: 'Gravité', options: SEVERITIES },
        { key: 'isActive', label: 'État', options: ACTIVE },
      ]}
      columns={[
        {
          header: 'Règle',
          render: (t) => (
            <span className="font-medium whitespace-nowrap">
              {t.metricType} {t.comparator === 'GT' ? '>' : '<'} {t.value} %
            </span>
          ),
        },
        { header: 'Gravité', render: (t) => <Badge value={t.severity} /> },
        { header: 'Portée', render: (t) => (t.server ? t.server.name : <span className="text-slate-500">Tous les serveurs</span>) },
        {
          header: 'État',
          render: (t) => <span className={t.isActive ? 'text-green-700' : 'text-slate-400'}>{t.isActive ? '● Actif' : '○ Désactivé'}</span>,
        },
        { header: 'Alertes déclenchées', render: (t) => t._count?.alerts ?? 0, className: 'tabular-nums' },
      ]}
      fields={[
        { name: 'metricType', label: 'Métrique', type: 'select', required: true, options: METRICS },
        { name: 'comparator', label: 'Condition', type: 'select', required: true, options: COMPARATORS },
        { name: 'value', label: 'Valeur (%)', type: 'number', required: true, min: 0, max: 100, step: 0.1 },
        { name: 'severity', label: 'Gravité', type: 'select', required: true, options: SEVERITIES },
        { name: 'serverId', label: 'Serveur (vide = tous)', type: 'select', numeric: true, options: lk.serverOptions },
        { name: 'isActive', label: 'État', type: 'select', required: true, boolean: true, options: ACTIVE },
      ]}
    />
  );
}
