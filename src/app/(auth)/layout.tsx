import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { Photo } from '@/components/ui/Photo';
import { SummerArt } from '@/components/ui/SummerArt';
import { WordReveal } from '@/components/motion/WordReveal';
import { getCurrentUser } from '@/server/auth';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect(user.onboarded ? '/' : '/onboarding');
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <div className="sunset absolute inset-0">
          <Photo name="camps-bay" priority sizes="50vw" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#5c0b43]/80 via-[#8c1459]/15 to-transparent" />
        <span className="absolute right-10 top-10 grid h-24 w-24 rotate-12 place-items-center rounded-full bg-sun text-black ring-4 ring-white">
          <SummerArt name="sun" size={54} stroke={1.5} />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="sticker bg-lemon text-black">Camps Bay, Cape Town</p>
          <p className="display mt-3 max-w-md text-5xl">
            <WordReveal delay={500}>
              Long days, warm nights and a summer worth remembering.
            </WordReveal>
          </p>
        </div>
      </div>
      <main className="flex flex-col px-5 pb-10 pt-6 sm:px-10">
        <Link href="/" className="w-fit" aria-label="Somer home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10 page-enter">{children}</div>
      </main>
    </div>
  );
}
