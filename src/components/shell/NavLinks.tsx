'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import { CalendarDays, Compass, House, Route, Sun, Trophy, User, UserPlus } from 'lucide-react';
import { SPRING } from '@/components/motion/MotionProvider';
import { Swash } from '@/components/brand/Art';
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

/**
 * The masthead: the logo, the menu in condensed poster capitals with a painted swash under the
 * page you are on, and a slot on the right for the account. The menu shows from laptop width;
 * phones use the bottom bar.
 */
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
                    className={`hand relative block px-3 py-2 text-[1.08rem] uppercase tracking-[0.05em] transition-colors duration-300 ${active ? 'text-ink' : 'text-ink-2 hover:text-pink-deep'}`}
                  >
                    {active ? (
                      <m.span layoutId="nav-swash" transition={SPRING.layout} className="absolute inset-x-1.5 bottom-0.5 h-2.5" aria-hidden="true">
                        <Swash className="h-full w-full" />
                      </m.span>
                    ) : null}
                    <span className="relative">{label}</span>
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
                className="hand group relative flex flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap text-[0.72rem] uppercase tracking-[0.03em] min-[380px]:text-[0.78rem]"
              >
                <span className="relative grid h-8 w-12 place-items-center">
                  {active ? (
                    <m.span layoutId="bottom-pill" transition={SPRING.layout} className="absolute inset-0 rounded-[10px] bg-lemon" aria-hidden="true" />
                  ) : null}
                  <m.span className="relative" animate={active ? { y: [0, -3, 0] } : { y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                    <Icon size={20} strokeWidth={active ? 2.1 : 1.8} className={`transition-colors duration-300 ${active ? 'text-ink' : 'text-cream'}`} aria-hidden="true" />
                  </m.span>
                </span>
                <span className={`transition-colors duration-300 ${active ? 'text-lemon' : 'text-cream'}`}>{item.short ?? label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
