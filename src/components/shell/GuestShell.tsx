'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { BottomNav, SidebarNav } from './NavLinks';
import { SignUpPromptProvider, useReturnPath } from './SignUpPrompt';

/**
 * The frame for visitors without an account on the public pages (What's On,
 * events, Explore, places). It mirrors the member shell's sidebar, top bar and
 * bottom nav so full-screen views like the map fit the same way. The home page
 * has its own welcome header, so it is shown bare.
 */
export function GuestShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/') return <SignUpPromptProvider>{children}</SignUpPromptProvider>;
  return (
    <SignUpPromptProvider>
      <div className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Skip to content
        </a>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-w)] flex-col border-r border-line bg-cream px-5 py-7 lg:flex">
          <Link href="/" aria-label="Somer home" className="px-2">
            <Logo />
          </Link>
          <SidebarNav guest />
          <div className="mt-auto">
            <JoinCard />
          </div>
        </aside>

        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line/70 bg-cream/[0.97] px-4 lg:hidden">
          <Link href="/" aria-label="Somer home">
            <Logo />
          </Link>
          <AccountLinks />
        </header>

        <div className="lg:pl-[var(--sidebar-w)]">{children}</div>
        <BottomNav guest />
      </div>
    </SignUpPromptProvider>
  );
}

function AccountLinks() {
  const next = encodeURIComponent(useReturnPath());
  return (
    <nav className="flex items-center gap-1.5" aria-label="Account">
      <Link href={`/login?next=${next}`} className="btn btn-sm text-ink-2 hover:bg-sand">
        Sign in
      </Link>
      <Link href={`/register?next=${next}`} className="btn btn-primary btn-sm">
        Join free
      </Link>
    </nav>
  );
}

function JoinCard() {
  const next = encodeURIComponent(useReturnPath());
  return (
    <div className="well space-y-3 px-4 py-4">
      <p className="eyebrow">Free account</p>
      <p className="text-sm leading-relaxed text-ink-2">Save events and places, take daily summer challenges and keep your memories.</p>
      <div className="flex flex-col gap-2">
        <Link href={`/register?next=${next}`} className="btn btn-primary btn-sm">
          Join free
        </Link>
        <Link href={`/login?next=${next}`} className="btn btn-sm text-ink-2 hover:bg-sand">
          Sign in
        </Link>
      </div>
    </div>
  );
}
