import AuthForm from '@/components/AuthForm';

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <AuthForm mode="reset" token={(await searchParams).token ?? ''} />; }
