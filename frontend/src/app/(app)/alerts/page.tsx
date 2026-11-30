'use client';

import { useState } from 'react';
import { CheckCircle2, Hand } from 'lucide-react';
import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { api } from '@/lib/api';
import { can, useAuth } from '@/lib/auth';
import { formatDate, options } from '@/lib/labels';
import { useLookups } from '@/lib/useLookups';
import type { Alert, UserRef } from '@/lib/types';

const SEVERITIES = options(['INFO', 'WARNING', 'CRITICAL']);
const STATUSES = options(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']);

const who = (u?: UserRef | null) => (u ? `${u.firstName} ${u.lastName}`.trim() || u.email : '');

export default function AlertsPage() {
  const { user } = useAuth();
  const lk = useLookups({ servers: true });
  const [busyId, setBusyId] = useState<number | null>(null);

  // Cycle de vie : OPEN → ACKNOWLEDGED → RESOLVED. Le backend enregistre l'utilisateur connecté et la date.
  const transition = async (alert: Alert, action: 'acknowledge' | 'resolve', reload: () => void) => {
    setBusyId(alert.id);
    try {
      await api(`/alerts/${alert.id}/${action}`, { method: 'PATCH' });
      reload();
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ResourcePage<Alert>
      title="Alertes"
      subtitle="Incidents créés automatiquement lors d'un dépassement de seuil (ou manuellement). Actualisé toutes les 15 s."
      endpoint="/alerts"
      entity="alerte"
      serverPaginated
      refreshMs={15_000}
      filters={[
        { key: 'status', label: 'Statut', options: STATUSES },
        { key: 'severity', label: 'Gravité', options: SEVERITIES },
        { key: 'serverId', label: 'Serveur', options: lk.servers.map((s) => ({ value: s.id, label: s.name })) },
      ]}
      columns={[
        { header: 'Gravité', render: (a) => <Badge value={a.severity} /> },
        {
          header: 'Message',
          className: 'min-w-64',
          render: (a) => (
            <div>
              <p className="font-medium">{a.message}</p>
              <p className="text-xs text-slate-500">
                {a.threshold
                  ? `Automatique · seuil ${a.threshold.metricType} ${a.threshold.comparator === 'GT' ? '>' : '<'} ${a.threshold.value} %`
                  : 'Manuelle'}
              </p>
            </div>
          ),
        },
        { header: 'Serveur', render: (a) => a.server?.name ?? lk.serverName(a.serverId), className: 'whitespace-nowrap' },
        { header: 'Valeur', render: (a) => `${a.measuredValue} %`, className: 'tabular-nums whitespace-nowrap' },
        { header: 'Statut', render: (a) => <Badge value={a.status} /> },
        {
          header: 'Suivi',
          className: 'whitespace-nowrap text-xs text-slate-500',
          render: (a) => (
            <div className="space-y-0.5">
              <p>Créée : {formatDate(a.createdAt)}</p>
              {a.acknowledgedAt && <p>Prise en charge : {formatDate(a.acknowledgedAt)} {who(a.acknowledgedBy) && `par ${who(a.acknowledgedBy)}`}</p>}
              {a.resolvedAt && <p>Résolue : {formatDate(a.resolvedAt)} {who(a.resolvedBy) && `par ${who(a.resolvedBy)}`}</p>}
            </div>
          ),
        },
      ]}
      rowActions={(a, reload) =>
        can.write(user?.role) && (
          <>
            {a.status === 'OPEN' && (
              <button
                className="btn-icon hover:bg-amber-50 hover:text-amber-700"
                disabled={busyId === a.id}
                onClick={() => transition(a, 'acknowledge', reload)}
                title="Prendre en charge"
                aria-label="Prendre en charge"
              >
                <Hand className="h-4 w-4" />
              </button>
            )}
            {a.status !== 'RESOLVED' && (
              <button
                className="btn-icon hover:bg-green-50 hover:text-green-700"
                disabled={busyId === a.id}
                onClick={() => transition(a, 'resolve', reload)}
                title="Marquer comme résolue"
                aria-label="Marquer comme résolue"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
            )}
          </>
        )
      }
      fields={[
        { name: 'message', label: 'Message', type: 'textarea', required: true, minLength: 5, placeholder: 'CPU dépasse 90 % depuis 5 minutes' },
        { name: 'severity', label: 'Gravité', type: 'select', required: true, options: SEVERITIES },
        { name: 'measuredValue', label: 'Valeur mesurée (%)', type: 'number', required: true, min: 0, step: 0.1 },
        { name: 'serverId', label: 'Serveur', type: 'select', required: true, numeric: true, options: lk.serverOptions },
      ]}
    />
  );
}
