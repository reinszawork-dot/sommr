'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { SPRING } from '@/components/motion/MotionProvider';

/**
 * For visitors without an account. Member-only buttons (save, "I've been",
 * bucket list) call `const askToJoin = useSignUpPrompt(); if (askToJoin?.('…')) return;`
 * — it opens a friendly sign-up sheet and returns true. For members it is null.
 */
type Ask = (title?: string) => true;
const PromptCtx = createContext<Ask | null>(null);

export function useSignUpPrompt() {
  return useContext(PromptCtx);
}

/** `/register?next=<this page>` so new members land back where they were. */
export function useReturnPath() {
  const pathname = usePathname();
  const search = useSearchParams();
  const qs = search?.toString();
  return pathname + (qs ? `?${qs}` : '');
}

export function SignUpPromptProvider({ children }: { children: React.ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  const ask = useCallback<Ask>((t) => {
    setTitle(t ?? 'Make this summer yours');
    return true;
  }, []);
  return (
    <PromptCtx.Provider value={ask}>
      {children}
      <AnimatePresence>{title ? <Sheet key="join" title={title} onClose={() => setTitle(null)} /> : null}</AnimatePresence>
    </PromptCtx.Provider>
  );
}

function Sheet({ title, onClose }: { title: string; onClose: () => void }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const joinRef = useRef<HTMLAnchorElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const next = encodeURIComponent(useReturnPath());

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    joinRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>('a, button')];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <m.div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }}>
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />
      <m.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-b`}
        className="relative w-full max-w-[420px] rounded-[26px] border border-line bg-paper p-6 shadow-[var(--shadow-float)]"
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: SPRING.snappy }}
        exit={{ opacity: 0, y: 14, scale: 0.98, transition: { duration: 0.16 } }}
      >
        <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-sun-soft text-sun-deep">
          <Heart size={20} aria-hidden="true" />
        </span>
        <h2 id={`${id}-t`} className="display text-[1.75rem] leading-tight">
          {title}
        </h2>
        <p id={`${id}-b`} className="mt-2 text-sm leading-relaxed text-ink-3">
          Create a free Somer account to save events and places, tick off where you’ve been and keep a summer bucket list. It takes a minute.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link ref={joinRef} href={`/register?next=${next}`} className="btn btn-primary">
            Join free
          </Link>
          <Link href={`/login?next=${next}`} className="btn btn-ghost">
            I have an account
          </Link>
          <button type="button" className="btn btn-sm text-ink-3 hover:bg-sand" onClick={onClose}>
            Not now
          </button>
        </div>
      </m.div>
    </m.div>
  );
}
