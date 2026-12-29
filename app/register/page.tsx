import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import { currentUser } from '@/lib/auth';

export default async function Register() { if (await currentUser()) redirect('/play'); return <AuthForm mode="register" />; }
