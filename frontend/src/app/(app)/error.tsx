'use client';

import { ErrorBox } from '@/components/ui';

// Erreur inattendue dans une page de l'application
export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorBox message={error.message || 'Une erreur inattendue est survenue.'} onRetry={reset} />;
}
