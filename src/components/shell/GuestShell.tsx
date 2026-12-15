'use client';

import Link from 'next/link';
import { BottomNav, SiteHeader } from './NavLinks';
import { SignUpPromptProvider, useReturnPath } from './SignUpPrompt';

/**
 * The frame for visitors without an account on the public pages (home, What's On, events,
 * Explore, places): the same masthead and bottom bar as members get, with sign-in links.
 */
export function GuestShell({ children }: { children: React.ReactNode }) {
  return (
    <SignUpPromptProvider>
      <div className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Skip to content
        </a>
        <SiteHeader guest>
          <AccountLinks />
        </SiteHeader>
        <div>{children}</div>
        <BottomNav guest />
      </div>
    </SignUpPromptProvider>
  );
}

function AccountLinks() {
  const next = encodeURIComponent(useReturnPath());
  return (
    <nav className="flex items-center gap-1.5" aria-label="Account">
      <Link href={`/login?next=${next}`} className="btn btn-sm text-ink-2 hover:bg-sea-soft">
        Sign in
      </Link>
      <Link href={`/register?next=${next}`} className="btn btn-primary btn-sm" data-magnetic="0.2">
        Join free
      </Link>
    </nav>
  );
}
