'use client';

import { ResourcePage } from '@/components/ResourcePage';
import { Badge } from '@/components/ui';
import { formatDate, options } from '@/lib/labels';
import type { Project } from '@/lib/types';

const STATUSES = options(['ACTIVE', 'ON_HOLD', 'ARCHIVED']);

export default function ProjectsPage() {
  return (
    <ResourcePage<Project>
      title="Projets"
      subtitle="Projets de l'entreprise et leur statut."
      endpoint="/projects"
      entity="projet"
      serverPaginated
      filters={[{ key: 'status', label: 'Statut', options: STATUSES }]}
      columns={[
        { header: 'Nom', render: (p) => <span className="font-medium">{p.name}</span> },
        { header: 'Description', render: (p) => <span className="line-clamp-2 text-slate-600">{p.description || '—'}</span>, className: 'min-w-60' },
        { header: 'Statut', render: (p) => <Badge value={p.status} /> },
        { header: 'Créé le', render: (p) => formatDate(p.createdAt), className: 'whitespace-nowrap text-slate-500' },
      ]}
      fields={[
        { name: 'name', label: 'Nom', type: 'text', required: true, minLength: 2 },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'status', label: 'Statut', type: 'select', required: true, options: STATUSES },
      ]}
    />
  );
}
