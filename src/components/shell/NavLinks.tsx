'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import { CalendarDays, Compass, House, Route, Sun, Trophy, User, UserPlus } from 'lucide-react';
import { SPRING } from '@/components/motion/MotionProvider';
import { Logo } from '@/components/ui/Logo';

export const NAV = [
  { href: '/', label: 'Home', icon: House },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/plans', label: 'Day plans', short: 'Plans', icon: Route },
  { href: '/whats-on', label: 'What’s On?', short: 'What’s On', icon: CalendarDays },
  { href: '/challenges', label: 'Challenges', short: 'Challenge', icon: Trophy },
  { href: '/my-summer', label: 'My Summer', short: 'Summer', icon: Sun },
  { href: '/profile', label: 'Profile', icon: User },
] as const;

type NavItem = { href: string; label: string; short?: string; icon: typeof House };

/** Visitors without an account see the public pages, and a way to join. */
const GUEST_NAV: NavItem[] = NAV.filter((n) => ['/', '/explore', '/whats-on'].includes(n.href));
const GUEST_JOIN: NavItem = { href: '/register', label: 'Join free', short: 'Join', icon: UserPlus };

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return (
    pathname === href ||
    pathname.startsWith(href + '/') ||
    (href === '/explore' && (pathname.startsWith('/places') || pathname.startsWith('/moods'))) ||
    (href === '/whats-on' && pathname.startsWith('/events'))
  );
}

/** The highlight moves the moment you tap, not when the next page arrives. */
function useOptimisticPath() {
  const pathname = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [pathname]);
  return [pending ?? pathname, setPending] as const;
}


export function SiteHeader({ guest = false, children }: { guest?: boolean; children?: React.ReactNode }) {
  const [path, setPending] = useOptimisticPath();
  const items: readonly NavItem[] = guest ? GUEST_NAV : NAV.filter((n) => n.href !== '/profile');
  return (
    <header className="masthead sticky top-0 z-40">
      <div className="mx-auto flex h-[var(--top-h)] max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label="Somer home" className="shrink-0" onClick={() => setPending('/')}>
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-1 xl:gap-2">
            {items.map(({ href, label }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setPending(href)}
                    aria-current={active ? 'page' : undefined}
                    className="edition-link">
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">{children}</div>
      </div>
    </header>
  );
}

export function BottomNav({ guest = false }: { guest?: boolean }) {
  const [path, setPending] = useOptimisticPath();
  const items: NavItem[] = guest ? [...GUEST_NAV, GUEST_JOIN] : NAV.filter((n) => n.href !== '/profile');
  return (
    <nav aria-label="Main" className="bottom-bar pb-safe fixed inset-x-0 bottom-0 z-50 lg:hidden">
      <ul className="mx-auto flex h-[var(--bottom-nav-h)] max-w-lg items-stretch justify-around px-1">
        {items.map((item) => {
          const { href, label, icon: Icon } = item;
          const active = isActive(path, href);
          return (
            <li key={href} className="flex flex-1">
              <Link
                href={href}
                onClick={() => setPending(href)}
                aria-current={active ? 'page' : undefined}
                className="edition-tab"
              >
                {active && <m.span layoutId="current-section" transition={SPRING.layout} className="section-marker" aria-hidden="true" />}
                <Icon size={18} strokeWidth={active ? 2.4 : 1.7} aria-hidden="true" />
                <span>{item.short ?? label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
