import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

/** Links to /confess from the home pages. */
export function ConfessBanner({ className = '' }: { className?: string }) {
  return (
    <Link href="/confess" className={`card card-hover group flex flex-wrap items-center gap-4 p-5 ${className}`}>
      <span className="sticker -rotate-2 bg-pink-deep text-cream">#SomerConfessions</span>
      <span className="min-w-[14rem] flex-1">
        <span className="block font-semibold">Confess your summer, anonymously</span>
        <span className="block text-sm text-ink-3">The best ones get posted on @mysomer. No names, no sign-in.</span>
      </span>
      <ArrowUpRight size={18} className="shrink-0 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
