// Client HTTP : ajoute le JWT et normalise les erreurs renvoyées par NestJS

export const TOKEN_COOKIE = 'cloudops_token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function getToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setToken(token: string) {
  // Cookie lisible par le middleware Next.js pour protéger les routes (durée : 1 jour)
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=86400; samesite=lax`;
}

export function clearToken() {
  document.cookie = `${TOKEN_COOKIE}=; path=/; max-age=0`;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'Impossible de joindre le serveur. Vérifiez que le backend est démarré.');
  }

  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    // Token expiré ou invalide : retour à la connexion
    clearToken();
    if (typeof window !== 'undefined') window.location.href = '/login?expired=1';
  }

  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const body = await res.json();
      if (Array.isArray(body.message)) message = body.message.join(' • ');
      else if (body.message) message = body.message;
    } catch {
      /* corps non JSON */
    }
    if (res.status === 403) message = "Accès refusé : votre rôle ne permet pas cette action.";
    if (res.status >= 500 && message.startsWith('Erreur')) message = 'Erreur interne du serveur.';
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Décode le payload d'un JWT (sans vérifier la signature, qui reste vérifiée par le backend). */
export function decodeJwt(token: string): { sub: number; email: string; role: string; exp?: number } | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = typeof atob === 'function' ? atob(part) : Buffer.from(part, 'base64').toString();
    return JSON.parse(json);
  } catch {
    return null;
  }
}
