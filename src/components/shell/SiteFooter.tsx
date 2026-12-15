import Link from 'next/link';
import { Hibiscus, Palm, WaveBand } from '@/components/brand/Art';

/** Deep-teal footer with the big wordmark, used on public pages. Links are real pages only. */
export function SiteFooter() {
  return (
    <footer className="relative mt-16 overflow-hidden bg-sea-deep pb-[calc(var(--bottom-nav-h,0px)+1rem)] text-cream lg:pb-0">
      <WaveBand className="absolute inset-x-0 top-0 h-8 w-full sm:h-10" fill="var(--color-cream)" crest="var(--color-sea)" flip />
      <Palm className="pointer-events-none absolute -right-10 bottom-0 h-[320px] opacity-90" leaf="var(--color-jungle)" leafBack="var(--color-sea)" />
      <Hibiscus className="pointer-events-none absolute -bottom-8 right-40 hidden w-36 md:block" leaves={false} />
      <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-16 sm:px-8">
        <p className="display text-[4.5rem] leading-none text-lemon sm:text-[7rem]" aria-hidden="true">
          Somer
        </p>
        <p className="script mt-1 text-[1.9rem] leading-none text-cream">make this summer count</p>
        <nav aria-label="Footer" className="hand mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[1.05rem] uppercase tracking-[0.12em]">
          <Link href="/whats-on" className="underline-offset-4 hover:underline">What’s On</Link>
          <Link href="/explore" className="underline-offset-4 hover:underline">Explore</Link>
          <Link href="/organisers" className="underline-offset-4 hover:underline">List your event</Link>
          <Link href="/confess" className="underline-offset-4 hover:underline">Somer Confessions</Link>
          <a href="https://www.instagram.com/mysomer" target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">Instagram @mysomer</a>
          <Link href="/privacy" className="underline-offset-4 hover:underline">Privacy</Link>
          <Link href="/terms" className="underline-offset-4 hover:underline">Terms</Link>
        </nav>
        <div className="mt-8 flex flex-col gap-1 text-xs text-cream/85 sm:flex-row sm:gap-4">
          <p>© {new Date().getFullYear()} Somer, a NextWave Digital app</p>
          <p>
            Map data © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Photography via{' '}
            <a className="underline" href="https://unsplash.com">Unsplash</a>.
          </p>
        </div>
      </div>
    </footer>
  );
}
