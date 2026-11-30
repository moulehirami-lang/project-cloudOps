'use client';

import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { formatDate, options } from '@/lib/labels';
import { useLookups } from '@/lib/useLookups';
import type { Environment } from '@/lib/types';

const TYPES = options(['DEVELOPMENT', 'STAGING', 'PRODUCTION']);

export default function EnvironmentsPage() {
  const lk = useLookups({ projects: true });

  return (
    <ResourcePage<Environment>
      title="Environnements"
      subtitle="Environnements de développement, pré-production et production de chaque projet."
      endpoint="/environments"
      entity="environnement"
      searchKeys={['name']}
      filters={[
        { key: 'type', label: 'Type', options: TYPES },
        { key: 'projectId', label: 'Projet', options: lk.projectOptions },
      ]}
      columns={[
        { header: 'Nom', render: (e) => <span className="font-medium">{e.name}</span> },
        { header: 'Type', render: (e) => <Badge value={e.type} /> },
        { header: 'Projet', render: (e) => lk.projectName(e.projectId) },
        { header: 'Créé le', render: (e) => formatDate(e.createdAt), className: 'whitespace-nowrap text-slate-500' },
      ]}
      fields={[
        { name: 'name', label: 'Nom', type: 'text', required: true, minLength: 2 },
        { name: 'type', label: 'Type', type: 'select', required: true, options: TYPES },
        { name: 'projectId', label: 'Projet', type: 'select', required: true, numeric: true, options: lk.projectOptions },
      ]}
    />
  );
}
