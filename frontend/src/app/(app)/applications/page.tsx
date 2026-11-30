'use client';

import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { formatDate, options } from '@/lib/labels';
import { useLookups } from '@/lib/useLookups';
import type { Application } from '@/lib/types';

const STATUSES = options(['RUNNING', 'STOPPED', 'DEPLOYING', 'FAILED']);

export default function ApplicationsPage() {
  const lk = useLookups({ environments: true, servers: true });

  return (
    <ResourcePage<Application>
      title="Applications"
      subtitle="Applications déployées sur les serveurs, par version et environnement."
      endpoint="/applications"
      entity="application"
      searchKeys={['name', 'version']}
      filters={[
        { key: 'status', label: 'Statut', options: STATUSES },
        { key: 'serverId', label: 'Serveur', options: lk.servers.map((s) => ({ value: s.id, label: s.name })) },
        { key: 'environmentId', label: 'Environnement', options: lk.envOptions },
      ]}
      columns={[
        { header: 'Nom', render: (a) => <span className="font-medium">{a.name}</span> },
        { header: 'Version', render: (a) => <span className="font-mono text-xs">v{a.version}</span> },
        { header: 'Serveur', render: (a) => lk.serverName(a.serverId), className: 'whitespace-nowrap' },
        { header: 'Environnement', render: (a) => lk.envName(a.environmentId), className: 'whitespace-nowrap' },
        { header: 'Statut', render: (a) => <Badge value={a.status} /> },
        { header: 'Créée le', render: (a) => formatDate(a.createdAt), className: 'whitespace-nowrap text-slate-500' },
      ]}
      fields={[
        { name: 'name', label: 'Nom', type: 'text', required: true, minLength: 2, placeholder: 'shop-frontend' },
        { name: 'version', label: 'Version', type: 'text', required: true, placeholder: '1.0.0' },
        { name: 'status', label: 'Statut', type: 'select', required: true, options: STATUSES },
        { name: 'serverId', label: 'Serveur', type: 'select', required: true, numeric: true, options: lk.serverOptions },
        { name: 'environmentId', label: 'Environnement', type: 'select', required: true, numeric: true, options: lk.envOptions },
      ]}
    />
  );
}
