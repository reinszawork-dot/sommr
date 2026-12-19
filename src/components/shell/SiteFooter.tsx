import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink pb-[calc(var(--bottom-nav-h,0px)+1rem)] text-cream lg:pb-0">
      <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
        <p className="hand text-[7rem] uppercase leading-[0.8] text-lime sm:text-[12rem]" aria-hidden="true">
          Somer
        </p>
        <p className="mt-4 text-lg font-medium text-cream">Make this summer count.</p>
        <nav aria-label="Footer" className="hand mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t-2 border-cream/25 pt-6 text-[1.05rem] uppercase tracking-[0.12em]">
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
            Map data © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Selected photography via{' '}
            <a className="underline" href="https://unsplash.com">Unsplash</a>. Some editorial scenes are AI-generated.
          </p>
        </div>
      </div>
    </footer>
  );
}
