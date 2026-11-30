import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-semibold text-brand-600">404</p>
      <p className="text-slate-600">Cette page n&apos;existe pas.</p>
      <Link href="/dashboard" className="btn-primary">Retour au tableau de bord</Link>
    </div>
  );
}
