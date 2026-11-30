'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Activity } from 'lucide-react';
import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { options } from '@/lib/labels';
import { useLookups } from '@/lib/useLookups';
import type { Server } from '@/lib/types';

const STATUSES = options(['ONLINE', 'OFFLINE', 'MAINTENANCE']);

export default function ServersPage() {
  const lk = useLookups({ environments: true, servers: true });

  // Options de filtre construites à partir des données existantes
  const distinct = (key: 'provider' | 'region') =>
    [...new Set(lk.servers.map((s) => s[key]))].sort().map((v) => ({ value: v, label: v }));
  const providers = useMemo(() => distinct('provider'), [lk.servers]); // eslint-disable-line react-hooks/exhaustive-deps
  const regions = useMemo(() => distinct('region'), [lk.servers]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ResourcePage<Server>
      title="Serveurs"
      subtitle="Machines virtuelles et VPS : fournisseur, région, ressources et statut."
      endpoint="/servers"
      entity="serveur"
      searchKeys={['name', 'ipAddress', 'provider', 'region']}
      filters={[
        { key: 'status', label: 'Statut', options: STATUSES },
        { key: 'provider', label: 'Fournisseur', options: providers },
        { key: 'region', label: 'Région', options: regions },
      ]}
      columns={[
        {
          header: 'Nom',
          render: (s) => (
            <div>
              <p className="font-medium">{s.name}</p>
              <p className="font-mono text-xs text-slate-500">{s.ipAddress}</p>
            </div>
          ),
        },
        { header: 'Fournisseur', render: (s) => `${s.provider} · ${s.region}`, className: 'whitespace-nowrap' },
        {
          header: 'Ressources',
          render: (s) => `${s.cpuCores} vCPU · ${s.ramGb} Go RAM · ${s.storageGb} Go`,
          className: 'whitespace-nowrap text-slate-600',
        },
        { header: 'Environnement', render: (s) => lk.envName(s.environmentId), className: 'whitespace-nowrap' },
        { header: 'Statut', render: (s) => <Badge value={s.status} /> },
      ]}
      rowActions={(s) => (
        <Link href={`/monitoring?server=${s.id}`} className="btn-icon" title="Voir le monitoring" aria-label="Voir le monitoring">
          <Activity className="h-4 w-4" />
        </Link>
      )}
      fields={[
        { name: 'name', label: 'Nom', type: 'text', required: true, minLength: 2, placeholder: 'web-prod-01' },
        { name: 'provider', label: 'Fournisseur', type: 'text', required: true, placeholder: 'AWS, Azure, OVH…' },
        { name: 'region', label: 'Région', type: 'text', required: true, placeholder: 'eu-west-3' },
        { name: 'cpuCores', label: 'CPU (vCPU)', type: 'number', required: true, min: 1 },
        { name: 'ramGb', label: 'RAM (Go)', type: 'number', required: true, min: 1 },
        { name: 'storageGb', label: 'Stockage (Go)', type: 'number', required: true, min: 1 },
        { name: 'ipAddress', label: 'Adresse IP', type: 'text', required: true, placeholder: '10.0.0.10' },
        { name: 'status', label: 'Statut', type: 'select', required: true, options: STATUSES },
        { name: 'environmentId', label: 'Environnement', type: 'select', numeric: true, options: lk.envOptions },
      ]}
    />
  );
}
