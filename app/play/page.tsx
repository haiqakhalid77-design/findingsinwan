import { redirect } from 'next/navigation';
import PlayGate from '@/components/PlayGate';
import { currentUser } from '@/lib/auth';

export default async function Play() { const u = await currentUser(); if (!u) redirect('/login'); return <PlayGate user={u} />; }
