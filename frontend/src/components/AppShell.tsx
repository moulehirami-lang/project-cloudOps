'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  AppWindow,
  Bell,
  ChevronDown,
  ChevronRight,
  Cloud,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  SlidersHorizontal,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { label } from '@/lib/labels';
import { useFetch } from '@/lib/useFetch';
import type { Paginated, Role } from '@/lib/types';
import { Spinner } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles?: Role[];
}

// Navigation regroupée par domaine fonctionnel
const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Vue d'ensemble",
    items: [{ href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard }],
  },
  {
    title: 'Infrastructure',
    items: [
      { href: '/projects', label: 'Projets', icon: FolderKanban },
      { href: '/environments', label: 'Environnements', icon: Layers },
      { href: '/servers', label: 'Serveurs', icon: Server },
      { href: '/applications', label: 'Applications', icon: AppWindow },
    ],
  },
  {
    title: 'Supervision',
    items: [
      { href: '/monitoring', label: 'Monitoring', icon: Activity },
      { href: '/alerts', label: 'Alertes', icon: Bell },
      { href: '/thresholds', label: "Seuils d'alerte", icon: SlidersHorizontal },
    ],
  },
  {
    title: 'Organisation',
    items: [
      { href: '/teams', label: 'Équipes', icon: Users },
      { href: '/users', label: 'Utilisateurs', icon: UserCog, roles: ['ADMIN'] },
    ],
  },
];

const initials = (first?: string, last?: string, email?: string) =>
  ((first?.[0] ?? '') + (last?.[0] ?? '')).toUpperCase() || (email?.[0] ?? '?').toUpperCase();

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Nombre d'alertes ouvertes, affiché dans la navigation et la barre supérieure (actualisé 30 s)
  const openAlerts = useFetch<Paginated<unknown>>(user ? '/alerts?status=OPEN&limit=1' : null, 30_000);
  const alertCount = openAlerts.data?.meta.total ?? 0;

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const sections = SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.roles || (user && i.roles.includes(user.role))),
  })).filter((s) => s.items.length);
  const current = SECTIONS.flatMap((s) => s.items.map((i) => ({ ...i, section: s.title }))).find(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
  );
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() || user.email : '';

  const sidebar = (
    <div className="flex h-full flex-col bg-nav text-slate-300">
      {/* Marque */}
      <Link href="/dashboard" className="flex h-16 shrink-0 items-center gap-2.5 border-b border-nav-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 shadow-lg shadow-brand-900/40">
          <Cloud className="h-[18px] w-[18px] text-white" strokeWidth={2.25} />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">CloudOps</p>
          <p className="text-[11px] text-slate-500">Manager</p>
        </div>
      </Link>

      {/* Sections */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {sections.map((s) => (
          <div key={s.title}>
            <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">{s.title}</p>
            <ul className="space-y-0.5">
              {s.items.map(({ href, label: text, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition ${
                        active ? 'bg-nav-active text-white' : 'text-slate-400 hover:bg-nav-hover hover:text-slate-100'
                      }`}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-brand-400" />}
                      <Icon className={`h-4 w-4 ${active ? 'text-brand-300' : 'text-slate-500 group-hover:text-slate-300'}`} />
                      <span className="flex-1">{text}</span>
                      {href === '/alerts' && alertCount > 0 && (
                        <span className="rounded-full bg-red-500/15 px-1.5 py-px text-[11px] font-semibold tabular-nums text-red-300 ring-1 ring-inset ring-red-500/30">
                          {alertCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pied : version */}
      <div className="border-t border-nav-border px-5 py-4 text-[11px] text-slate-500">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          Collecte des métriques active
        </div>
        <p className="mt-1">v1.0 · API NestJS</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Barre latérale (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {/* Tiroir (mobile) */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => setDrawer(false)} />
          <aside className="relative h-full w-72 shadow-pop">
            {sidebar}
            <button
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-nav-hover hover:text-white"
              onClick={() => setDrawer(false)}
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Barre supérieure */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button className="btn-icon -ml-1 lg:hidden" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </button>

          {/* Fil d'Ariane */}
          <nav className="flex min-w-0 items-center gap-1.5 text-sm" aria-label="Fil d'Ariane">
            <span className="hidden text-slate-500 sm:inline">{current?.section ?? 'CloudOps'}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 sm:inline" />
            <span className="truncate font-medium text-slate-900">{current?.label ?? ''}</span>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {/* Alertes ouvertes */}
            <Link
              href="/alerts"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              title={`${alertCount} alerte(s) ouverte(s)`}
              aria-label={`${alertCount} alerte(s) ouverte(s)`}
            >
              <Bell className="h-[18px] w-[18px]" />
              {alertCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
            </Link>

            <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

            {/* Menu utilisateur */}
            {user && (
              <div className="relative" ref={menuRef}>
                <button
                  className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-100"
                  onClick={() => setMenu(!menu)}
                  aria-expanded={menu}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-semibold text-white">
                    {initials(user.firstName, user.lastName, user.email)}
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-[13px] font-medium text-slate-900">{fullName}</span>
                    <span className="block text-[11px] text-slate-500">{label(user.role)}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
                </button>

                {menu && (
                  <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl bg-white shadow-pop ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-medium text-slate-900">{fullName}</p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <p className="mt-2 inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Rôle : {label(user.role)}
                      </p>
                    </div>
                    <button
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
                      onClick={logout}
                    >
                      <LogOut className="h-4 w-4 text-slate-400" /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{loading ? <Spinner /> : children}</main>
      </div>
    </div>
  );
}
