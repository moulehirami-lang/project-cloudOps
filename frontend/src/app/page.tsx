import { redirect } from 'next/navigation';

// Le middleware redirige déjà selon l'état de connexion ; repli au cas où
export default function Home() {
  redirect('/dashboard');
}
