import Link from 'next/link';
import { ViewTransition } from 'react';
import { Shield } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { WordReveal } from '@/components/motion/WordReveal';
import { SunsetScene, sceneTone, type Scene } from '@/components/ui/SunsetScene';
import { WaveBand } from '@/components/brand/Art';
import { getCity } from '@/lib/cities';
import { seasonState } from '@/lib/season';
import type { SessionUser } from '@/server/auth';
import { BottomNav, SiteHeader } from './NavLinks';

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const season = seasonState();
  const city = getCity(user.citySlug);
  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <SiteHeader>
        <span className="season-tag hand hidden text-[0.95rem] uppercase tracking-[0.05em] xl:inline-flex">
          {season.phase === 'before' ? `${season.daysUntil} days to summer` : `Day ${season.day} of summer`}
        </span>
        {user.role === 'admin' ? (
          <Link href="/admin" className="btn btn-icon btn-sm text-ink-2 hover:bg-sea-soft" aria-label="Admin">
            <Shield size={18} aria-hidden="true" />
          </Link>
        ) : null}
        <Link href="/profile" aria-label={`Your profile (${user.displayName}${city ? `, ${city.name}` : ''})`} className="rounded-full p-0.5 ring-2 ring-transparent transition hover:ring-pink">
          <Avatar name={user.displayName} size={36} />
        </Link>
      </SiteHeader>
      <div>{children}</div>
      <BottomNav />
    </div>
  );
}

/**
 * Page transitions: content fades and rises in as the old page fades up and out.
 * Links into a detail view can pass transitionTypes={['nav-forward']} (and back
 * links ['nav-back']) for a directional slide instead.
 */
export const PAGE_TRANSITION = {
  enter: { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'page' },
  exit: { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'page' },
} as const;

/** Standard page container with generous, responsive spacing. */
export function Page({ children, className = '', wide = false }: { children: React.ReactNode; className?: string; wide?: boolean }) {
  return (
    <ViewTransition enter={PAGE_TRANSITION.enter} exit={PAGE_TRANSITION.exit} default="none">
      <main
        id="main"
        className={`mx-auto w-full ${wide ? 'max-w-[1320px]' : 'max-w-[1160px]'} px-4 pb-[calc(var(--bottom-nav-h)+40px)] pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10 ${className}`}
      >
        {children}
      </main>
    </ViewTransition>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
  scene = 'palms',
  paint,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** The page's poster: each menu page has its own colour and drawing. */
  scene?: Scene;
  /** A painted banner (public/art/painted/banner-<name>.webp) on its sampled colour; replaces the drawn scene. */
  paint?: { name: 'whatson' | 'explore' | 'challenges' | 'mysummer' | 'profile' | 'plans'; color: string; ink?: boolean; centre?: boolean; /** A full painted scene behind centred words, with the menu over it. */ scene?: string };
}) {
  if (paint) {
    return (
      <header className={`pbanner -mt-6 mb-10 lg:-mt-10 lg:mb-12 ${paint.ink ? 'pbanner-ink' : ''} pbanner-${paint.name} ${paint.centre ? 'pbanner-centre' : ''} ${paint.scene ? 'pbanner-scene bleed-top' : ''}`} style={{ ['--pb-c' as string]: paint.color, ['--pb-i' as string]: `url(${paint.scene ?? `/art/painted/banner-${paint.name}.webp`})` }}>
        <span className="pbanner-art" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
          <div className="pbanner-text">
            <h1 className="pbanner-title">
              <WordReveal>{title}</WordReveal>
              {eyebrow ? <span className="script pbanner-script">{eyebrow}</span> : null}
            </h1>
            {children ? (
              <div className="page-enter pbanner-body" style={{ animationDelay: '260ms' }}>
                {children}
              </div>
            ) : null}
            {actions ? (
              <div className="page-enter pbanner-acts" style={{ animationDelay: '340ms' }}>
                {actions}
              </div>
            ) : null}
          </div>
        </div>
      </header>
    );
  }
  // A full-width poster band in the page's colour, its drawing on the right, rolling into the paper below.
  return (
    <header className={`sunset banner ${sceneTone(scene)} -mt-6 mb-10 flex min-h-[440px] items-end pb-16 pt-[13.5rem] sm:min-h-[400px] sm:pb-20 sm:pt-24 lg:-mt-10 lg:mb-12 lg:min-h-[440px]`}>
      <SunsetScene scene={scene} />
      <div className="relative mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-[620px]">
          {eyebrow ? (
            <p className="banner-tag fade-in" style={{ animationDuration: '700ms' }}>
              {eyebrow}
            </p>
          ) : null}
          <h1 className="display display-poster mt-3 text-[2.9rem] leading-[0.95] sm:text-[3.6rem] lg:text-[4.4rem]">
            <WordReveal>{title}</WordReveal>
          </h1>
          {children ? (
            <div className="banner-text page-enter mt-4 max-w-[34rem] text-[1.05rem] leading-relaxed" style={{ animationDelay: '260ms' }}>
              {children}
            </div>
          ) : null}
          {actions ? (
            <div className="page-enter mt-6 flex flex-wrap gap-2.5" style={{ animationDelay: '340ms' }}>
              {actions}
            </div>
          ) : null}
        </div>
      </div>
      <WaveBand className="banner-foot absolute inset-x-0 -bottom-px h-7 w-full sm:h-10" fill="var(--color-cream)" crest="color-mix(in srgb, var(--color-cream) 45%, transparent)" />
    </header>
  );
}

export function SectionHeader({ title, href, linkLabel = 'See all', children }: { title: React.ReactNode; href?: string; linkLabel?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="display text-[1.9rem] leading-none sm:text-[2.1rem]">
          <WordReveal trigger="scroll">{title}</WordReveal>
        </h2>
        {children ? (
          <p data-reveal="fade" className="mt-1.5 text-sm text-ink-3" style={{ ['--i' as string]: 3 }}>
            {children}
          </p>
        ) : null}
      </div>
      {href ? (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-sea-ink">
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-[var(--ease-soft)] group-hover:bg-[length:100%_1px]">
            {linkLabel}
          </span>
          <span className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true">
            →
          </span>
        </Link>
      ) : null}
    </div>
  );
}
