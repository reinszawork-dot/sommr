'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Photo } from '@/components/ui/Photo';
import { saParts } from '@/lib/time';
import { PHOTO_CREDITS, PHOTOS, type PhotoKey } from '@/lib/photos';

/**
 * The home summer countdown: a live Camps Bay scene whose light follows the
 * South African time of day, with the time left ticking down to the second.
 * Everything ambient is CSS (see `.cd-*` in globals.css) and pauses off screen.
 */

/** Sun position and light colour for the hour in South Africa. */
function lightFor(hour: number) {
  if (hour >= 5 && hour < 8) return { phase: 'dawn', x: '18%', y: '62%', glow: '255 170 150' };
  if (hour >= 8 && hour < 16) return { phase: 'day', x: '72%', y: '12%', glow: '255 176 150' };
  if (hour >= 16 && hour < 20) return { phase: 'golden', x: '80%', y: '48%', glow: '255 150 60' };
  return { phase: 'night', x: '70%', y: '18%', glow: '255 120 170' };
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
}

/** Each digit rolls up into place when it changes. */
function Digits({ value, pad = 2 }: { value: number; pad?: number }) {
  return (
    <span className="cd-digits" aria-hidden="true">
      {String(value)
        .padStart(pad, '0')
        .split('')
        .map((c, i, all) => (
          // Keyed by digit value so a change remounts it and plays the roll.
          <span key={`${all.length - i}-${c}`} className="cd-digit">
            {c}
          </span>
        ))}
    </span>
  );
}

/** A filled wave strip twice the card's width, so sliding it by half loops seamlessly. */
function wave(y: number, amp: number, period: number) {
  const half = period / 2;
  return `M0 ${y}q${half / 2} ${-amp} ${half} 0${` t${half} 0`.repeat(1600 / period - 1)}V40H0z`;
}

// Fixed positions so server and browser agree; drift is CSS.
const MOTES = [
  [12, 30, 0], [24, 58, 2.1], [38, 22, 4.4], [52, 44, 1.2], [63, 18, 3.3],
  [74, 52, 5.6], [86, 34, 0.8], [30, 70, 6.2], [58, 66, 2.8], [80, 72, 4.9],
] as const;

export function SummerCountdown({
  target,
  scene,
  initialDays,
  label,
  unit,
  progress,
  footer,
}: {
  /** Epoch ms the countdown runs to (SAST midnight). */
  target: number;
  /** South African photo behind the countdown, picked per visit by the server. */
  scene: PhotoKey;
  /** Server-computed days, shown before the browser takes over. */
  initialDays: number;
  label: string;
  unit: string;
  progress?: number;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    let timer = 0;
    const tick = () => setNow(Date.now());
    const start = () => {
      if (timer) return;
      tick();
      timer = window.setInterval(tick, 1000);
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };
    // Tick (and run the ambient motion) only while the card is on screen.
    const io = new IntersectionObserver(([e]) => {
      el?.toggleAttribute('data-live', e.isIntersecting);
      if (e.isIntersecting && !document.hidden) start();
      else stop();
    });
    if (el) io.observe(el);
    const onVis = () => (document.hidden ? stop() : el?.hasAttribute('data-live') && start());
    document.addEventListener('visibilitychange', onVis);
    tick();
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const t = now === null ? null : split(target - now);
  const light = lightFor(saParts(now === null ? new Date(target) : new Date(now)).hour);
  const days = t?.d ?? initialDays;

  return (
    <div
      ref={ref}
      className="cd relative h-full overflow-hidden rounded-[14px]"
      data-phase={now === null ? undefined : light.phase}
      style={{ ['--sun-x' as string]: light.x, ['--sun-y' as string]: light.y, ['--glow' as string]: light.glow }}
    >
      <div className="cd-scene sunset absolute inset-0">
        <Photo name={scene} priority sizes="(min-width: 1024px) 40vw, 100vw" />
      </div>
      <div className="cd-glow absolute -inset-[10%]" aria-hidden="true" />
      <div className="cd-motes absolute inset-0" aria-hidden="true">
        {MOTES.map(([x, y, d], i) => (
          <span key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${d}s` }} />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#7a0b45]/85 via-[#a80d55]/40 via-55% to-transparent" />
      <svg className="cd-waves absolute inset-x-0 bottom-0 h-16 w-full" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
        <g className="cd-wave cd-wave-back">
          <path d={wave(22, 8, 50)} />
        </g>
        <g className="cd-wave cd-wave-front">
          <path d={wave(28, 6, 40)} />
        </g>
      </svg>

      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        <p className="sticker bg-lemon text-black">{label}</p>
        <p className="mt-2 flex items-baseline gap-3">
          <span className="display text-[4.5rem] leading-none tabular-nums">
            <Digits value={days} pad={1} />
            <span className="sr-only">{days}</span>
          </span>
          <span className="text-lg">{unit}</span>
        </p>
        <p className="mt-1 flex items-baseline gap-1 font-bold tabular-nums text-white/90" aria-hidden="true">
          {t ? (
            <>
              <Digits value={t.h} />
              <span className="text-xs font-semibold text-white/70">h</span>
              <span className="mx-1 text-white/40">·</span>
              <Digits value={t.m} />
              <span className="text-xs font-semibold text-white/70">m</span>
              <span className="mx-1 text-white/40">·</span>
              <Digits value={t.s} />
              <span className="text-xs font-semibold text-white/70">s</span>
            </>
          ) : (
            <span className="invisible">00h</span>
          )}
        </p>
        {progress !== undefined ? (
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-lemon" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : null}
        {footer}
      </div>
      {PHOTOS[scene].place || PHOTO_CREDITS[scene] ? (
        <p className="absolute left-3 top-3 max-w-[70%] truncate text-[0.65rem] text-white/80 [text-shadow:0_1px_2px_rgb(0_0_0/0.5)]">
          {[PHOTOS[scene].place, PHOTO_CREDITS[scene] && `Photo: ${PHOTO_CREDITS[scene]}`].filter(Boolean).join(' · ')}
        </p>
      ) : null}
    </div>
  );
}
