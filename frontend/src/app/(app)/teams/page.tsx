'use client';

import { ResourcePage } from '@/components/ResourcePage';
import { formatDate } from '@/lib/labels';
import type { Team } from '@/lib/types';

export default function TeamsPage() {
  return (
    <ResourcePage<Team>
      title="Équipes"
      subtitle="Équipes techniques affectées aux projets."
      endpoint="/teams"
      entity="équipe"
      searchKeys={['name', 'description']}
      columns={[
        { header: 'Nom', render: (t) => <span className="font-medium">{t.name}</span> },
        { header: 'Description', render: (t) => <span className="text-slate-600">{t.description || '—'}</span>, className: 'min-w-60' },
        { header: 'Créée le', render: (t) => formatDate(t.createdAt), className: 'whitespace-nowrap text-slate-500' },
      ]}
      fields={[
        { name: 'name', label: 'Nom', type: 'text', required: true, minLength: 2 },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
    />
  );
}
