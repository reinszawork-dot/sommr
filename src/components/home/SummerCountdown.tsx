'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { saParts } from '@/lib/time';

/**
 * The home summer countdown as a painted summer-pass ticket, the time left ticking
 * down to the second while it is on screen (see `.cdt-*` in globals.css).
 */

/** Sun position and light colour for the hour in South Africa. */

/** Painted South African scenes behind the countdown (public/art/painted/countdown). */
const SCENES = ['capetown', 'safari', 'waterfall', 'kzn', 'drakensberg', 'winelands', 'gardenroute', 'baobab'];
function lightFor(hour: number) {
  if (hour >= 5 && hour < 8) return { phase: 'dawn', x: '18%', y: '62%', glow: '255 170 150' };
  if (hour >= 8 && hour < 16) return { phase: 'day', x: '72%', y: '12%', glow: '255 236 170' };
  if (hour >= 16 && hour < 20) return { phase: 'golden', x: '80%', y: '48%', glow: '255 150 60' };
  return { phase: 'night', x: '70%', y: '18%', glow: '150 180 255' };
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

export function SummerCountdown({
  target,
  initialDays,
  label,
  unit,
  progress,
  footer,
  season,
}: {
  /** Epoch ms the countdown runs to (SAST midnight). */
  target: number;
  /** Server-computed days, shown before the browser takes over. */
  initialDays: number;
  label: string;
  unit: string;
  progress?: number;
  footer?: ReactNode;
  /** "1 Dec to 28 Feb" */
  season: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<number | null>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const el = ref.current;
    let timer = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // With motion off, a different painting each visit instead of the fade.
    if (still) setShift(Math.floor(Math.random() * SCENES.length));
    let ticks = 0;
    const tick = () => {
      setNow(Date.now());
      if (!still && ++ticks % 8 === 0) setShift((n) => n + 1);
    };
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

  const holes = 30;
  // Today's painting first (the same on server and phone), then a new one every 8 seconds on screen.
  const scene = (initialDays + shift) % SCENES.length;
  const punched = progress === undefined ? 0 : Math.round(progress * holes);

  return (
    <div
      ref={ref}
      className="cdt"
      data-phase={now === null ? undefined : light.phase}
    >
      {/* The ticket face: the painted beach, the days left and the clock. */}
      <div className="cdt-top">
        {SCENES.map((name, i) => {
          // Only the painting showing and the next one are loaded.
          const load = i === scene || i === (scene + 1) % SCENES.length;
          return <span key={name} className={`cdt-scene ${i === scene ? 'on' : ''}`} style={load ? { backgroundImage: `url(/art/painted/countdown/${name}.webp)` } : undefined} aria-hidden="true" />;
        })}
        <p className="cdt-tag">{label}</p>
        <p className="cdt-n tabular-nums">
          <Digits value={days} pad={1} />
          <span className="sr-only">{days}</span>
        </p>
        <p className="script cdt-u">{unit}</p>
        <p className="cdt-clock tabular-nums" aria-hidden="true">
          {t ? (
            <>
              <span><Digits value={t.h} /><small>h</small></span>
              <span><Digits value={t.m} /><small>m</small></span>
              <span><Digits value={t.s} /><small>s</small></span>
            </>
          ) : (
            <span className="invisible">00h</span>
          )}
        </p>
      </div>
      <div className="cdt-tear" aria-hidden="true" />
      {/* The stub: a summer pass with a hole punched for every part of summer gone. */}
      <div className="cdt-stub">
        <p className="cdt-row">
          <span>Your summer pass</span>
          <span>{season}</span>
        </p>
        {progress !== undefined ? (
          <div className="cdt-holes" role="img" aria-label={`${Math.round(progress * 100)}% of summer gone`}>
            {Array.from({ length: holes }, (_, i) => (
              <i key={i} className={i < punched ? 'on' : ''} />
            ))}
          </div>
        ) : null}
        {footer}
        <div className="cdt-bc">
          <b>Admit one, all summer</b>
          <span className="cdt-bars" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
