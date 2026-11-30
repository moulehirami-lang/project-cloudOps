import { Activity, BellRing, Cloud, ShieldCheck } from 'lucide-react';

const FEATURES = [
  { icon: Activity, title: 'Supervision en temps réel', text: 'Mesures CPU / RAM, historique et disponibilité de chaque serveur.' },
  { icon: BellRing, title: 'Alertes automatiques', text: 'Seuils configurables, détection des dépassements et suivi des incidents.' },
  { icon: ShieldCheck, title: 'Accès sécurisé par rôle', text: 'Authentification JWT et permissions Admin, DevOps et Viewer.' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Panneau de marque */}
      <aside className="relative hidden overflow-hidden bg-nav px-12 py-10 text-white lg:flex lg:flex-col">
        {/* Décor : grille et halo */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at 30% 40%, black 30%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 shadow-lg shadow-brand-900/50">
            <Cloud className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <span className="text-[15px] font-semibold">CloudOps Manager</span>
        </div>

        <div className="relative my-auto max-w-md">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">Plateforme cloud ops</p>
          <h2 className="text-[32px] font-semibold leading-tight tracking-tight">
            Pilotez vos projets, serveurs et applications depuis une seule console.
          </h2>
          <ul className="mt-10 space-y-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-inset ring-white/10">
                  <Icon className="h-4 w-4 text-brand-300" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">Projet académique · NestJS · Next.js · PostgreSQL</p>
      </aside>

      {/* Formulaire */}
      <main className="flex items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <Cloud className="h-5 w-5" strokeWidth={2.25} />
            </div>
            <span className="text-[15px] font-semibold">CloudOps Manager</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
