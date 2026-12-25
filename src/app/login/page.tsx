import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export default async function LoginPage(props: { searchParams?: Promise<{ next?: string }> }) {
  const sp = (await props.searchParams) ?? {};
  const nextPath = sp.next && sp.next.startsWith('/') ? sp.next : '/dashboard';
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <h1 className="text-xl font-semibold text-white">Sign in to ShipPulse AI</h1>
        <p className="mt-1 mb-6 text-sm text-[#98a1b0]">
          Use email &amp; password or configure GitHub/Google OAuth in <code className="font-mono text-white">.env.local</code>.
        </p>
        <AuthForm callbackURL={nextPath} />
        <Link href="/" className="mt-6 block text-center text-xs text-[#667085] hover:text-white">
          ← Back home
        </Link>
      </div>
    </main>
  );
}
