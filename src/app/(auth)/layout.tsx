import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { AccessPhoto } from './AccessPhoto';
import { getCurrentUser } from '@/server/auth';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect(user.onboarded ? '/' : '/onboarding');
  return (
    <div className="access grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <AccessPhoto />
      <main className="flex flex-col px-5 pb-10 pt-6 sm:px-10">
        <Link href="/" className="w-fit" aria-label="Somer home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10 page-enter">{children}</div>
      </main>
    </div>
  );
}
