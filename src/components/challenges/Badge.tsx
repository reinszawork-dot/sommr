import Image from 'next/image';
import type { AchievementDef } from '@/lib/achievements';
import { formatDateWithYear } from '@/lib/time';

/* Painted badge art (public/art/painted/badge-N.webp): 1 sun, 2 wave, 3 palm, 4 camera, 5 compass, 6 shooting star, 7 shell, 8 braai flame. */
const ART_BY_ICON: Record<AchievementDef['icon'], number> = { sun: 1, waves: 2, trophy: 3, camera: 4, compass: 5, map: 5, star: 6, list: 6, sparkles: 6, flame: 8 };
const ART_BY_SLUG: Record<string, number> = { 'streak-7': 3, 'memory-1': 7, 'bucket-done-5': 3 };
const artFor = (a: AchievementDef) => ART_BY_SLUG[a.slug] ?? ART_BY_ICON[a.icon];

export function Badge({ a, earnedAt, progress, index = 0 }: { a: AchievementDef; earnedAt?: Date; progress: number; index?: number }) {
  const earned = !!earnedAt;
  const pct = Math.min(1, progress / a.target);
  return (
    <li data-reveal="" style={{ ['--i' as string]: index % 4 }}>
      <div className={`group card flex h-full flex-col items-center p-5 text-center ${earned ? 'card-hover' : 'border-transparent bg-transparent shadow-none'}`}>
      {/* Unearned badges print faded, like a stamp not yet inked. */}
      <Image
        src={`/art/painted/badge-${artFor(a)}.webp`}
        alt=""
        width={96}
        height={96}
        loading="lazy"
        className={`h-24 w-24 [clip-path:circle(49%)] transition-[rotate,scale,filter] duration-500 ease-[var(--ease-spring)] ${earned ? 'group-hover:-rotate-6 group-hover:scale-105' : 'opacity-70 mix-blend-multiply saturate-[0.3]'}`}
      />
      <p className="hand mt-3 text-[1.1rem] uppercase tracking-[0.06em]">{a.title}</p>
      <p className="mt-1 text-xs leading-snug text-ink-3">{a.description}</p>
      {earned ? (
        <p className="mt-3 text-xs font-medium text-leaf">Earned {formatDateWithYear(earnedAt)}</p>
      ) : (
        <div className="mt-3 w-full">
          <div className="h-1 overflow-hidden rounded-full bg-sand-2" role="progressbar" aria-valuemin={0} aria-valuemax={a.target} aria-valuenow={Math.min(progress, a.target)} aria-label={`${a.title} progress`}>
            <div className="h-full rounded-full bg-sun" style={{ width: `${pct * 100}%` }} />
          </div>
          <p className="mt-1.5 text-[0.7rem] text-ink-3">
            {Math.min(progress, a.target)} / {a.target}
          </p>
        </div>
      )}
      </div>
    </li>
  );
}
