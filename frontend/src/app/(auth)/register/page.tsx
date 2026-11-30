'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { ErrorBox } from '@/components/ui';

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { confirm: _confirm, ...data } = form;
      await register(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Créer un compte</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Les nouveaux comptes ont le rôle <strong>Viewer</strong> (lecture seule). Un administrateur peut ensuite modifier votre rôle.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="firstName">Prénom</label>
            <input id="firstName" className="input" value={form.firstName} onChange={set('firstName')} autoComplete="given-name" />
          </div>
          <div>
            <label className="label" htmlFor="lastName">Nom</label>
            <input id="lastName" className="input" value={form.lastName} onChange={set('lastName')} autoComplete="family-name" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={set('email')} autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe (6 caractères min.)</label>
          <input id="password" type="password" required minLength={6} className="input" value={form.password} onChange={set('password')} autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirmer le mot de passe</label>
          <input id="confirm" type="password" required minLength={6} className="input" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </div>
        {error && <ErrorBox message={error} />}
        <button type="submit" className="btn-primary h-10 w-full" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Créer mon compte
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Déjà inscrit ?{' '}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">Se connecter</Link>
      </p>
    </>
  );
}
