import { redirect } from 'next/navigation';
import Profile from '@/components/Profile';
import { currentUser } from '@/lib/auth';

export default async function ProfilePage() { const u = await currentUser(); if (!u) redirect('/login'); return <Profile user={u} />; }
