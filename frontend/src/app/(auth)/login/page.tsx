'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { ErrorBox } from '@/components/ui';

const DEMO_ACCOUNTS = [
  { email: 'admin@cloudops.local', role: 'Admin', desc: 'Accès complet' },
  { email: 'devops@cloudops.local', role: 'DevOps', desc: 'Lecture / écriture' },
  { email: 'viewer@cloudops.local', role: 'Viewer', desc: 'Lecture seule' },
];

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      const next = params.get('next');
      if (next?.startsWith('/')) router.replace(next);
    } catch (err) {
      setError((err as Error).message === 'Invalid credentials' ? 'Email ou mot de passe incorrect.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
      <p className="mt-1.5 text-sm text-slate-500">Connectez-vous pour accéder à votre console de supervision.</p>

      {params.get('expired') && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Votre session a expiré, reconnectez-vous.</p>
      )}

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input h-10" placeholder="nom@entreprise.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input id="password" type="password" required minLength={6} className="input h-10" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        {error && <ErrorBox message={error} />}
        <button type="submit" className="btn-primary h-10 w-full" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Se connecter
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{' '}
        <Link href="/register" className="font-medium text-brand-600 hover:underline">Créer un compte</Link>
      </p>

      <div className="mt-8">
        <div className="relative mb-4 text-center">
          <span className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
          <span className="relative bg-white px-3 text-xs font-medium text-slate-400">Comptes de démonstration</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              className={`rounded-lg border px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/50 ${
                email === a.email ? 'border-brand-400 bg-brand-50 ring-2 ring-brand-500/15' : 'border-slate-200'
              }`}
              onClick={() => {
                setEmail(a.email);
                setPassword('Password123!');
              }}
            >
              <span className="block text-[13px] font-semibold text-slate-900">{a.role}</span>
              <span className="block text-[11px] text-slate-500">{a.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
