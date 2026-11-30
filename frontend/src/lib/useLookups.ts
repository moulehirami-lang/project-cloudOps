'use client';

import { useMemo } from 'react';
import { useFetch } from './useFetch';
import { label } from './labels';
import type { Environment, Paginated, Project, Server } from './types';

/**
 * Charge les entités référencées par clé étrangère (projets, environnements, serveurs)
 * pour afficher des noms à la place des IDs et alimenter les listes déroulantes.
 */
export function useLookups(which: { projects?: boolean; environments?: boolean; servers?: boolean }) {
  const projects = useFetch<Paginated<Project>>(which.projects || which.environments ? '/projects?limit=100' : null);
  const environments = useFetch<Paginated<Environment>>(which.environments ? '/environments?limit=100' : null);
  const servers = useFetch<Paginated<Server>>(which.servers ? '/servers?limit=100' : null);

  return useMemo(() => {
    const projectList = projects.data?.data ?? [];
    const envList = environments.data?.data ?? [];
    const serverList = servers.data?.data ?? [];
    const projectName = (id: number | null) => projectList.find((p) => p.id === id)?.name ?? (id ? `#${id}` : '—');
    const envName = (id: number | null) => {
      const env = envList.find((e) => e.id === id);
      if (!env) return id ? `#${id}` : '—';
      return `${projectName(env.projectId)} · ${env.name}`;
    };
    const serverName = (id: number | null) => serverList.find((s) => s.id === id)?.name ?? (id ? `#${id}` : '—');

    return {
      projects: projectList,
      environments: envList,
      servers: serverList,
      projectName,
      envName,
      serverName,
      projectOptions: projectList.map((p) => ({ value: p.id, label: p.name })),
      envOptions: envList.map((e) => ({ value: e.id, label: `${envName(e.id)} (${label(e.type)})` })),
      serverOptions: serverList.map((s) => ({ value: s.id, label: `${s.name} (${s.ipAddress})` })),
    };
  }, [projects.data, environments.data, servers.data]);
}
