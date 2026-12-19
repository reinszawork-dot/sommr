import { Sun, Waves, Trophy, Camera, Compass, MapPin, Star, ListChecks, Sparkles, Flame } from 'lucide-react';
import type { AchievementDef } from '@/lib/achievements';
import { formatDateWithYear } from '@/lib/time';

const icons = { sun: Sun, waves: Waves, trophy: Trophy, camera: Camera, compass: Compass,
  map: MapPin, star: Star, list: ListChecks, sparkles: Sparkles, flame: Flame };

export function Badge({ a, earnedAt, progress, index = 0 }: { a: AchievementDef; earnedAt?: Date; progress: number; index?: number }) {
  const Icon = icons[a.icon];
  const earned = !!earnedAt;
  const pct = Math.min(1, progress / a.target);
  return (
    <li data-reveal="" style={{ ['--i' as string]: index % 4 }}>
      <div className={`group card flex h-full flex-col items-center p-5 text-center ${earned ? 'card-hover' : 'border-transparent bg-transparent shadow-none'}`}>
      <div className="achievement" data-earned={earned}><Icon size={30} strokeWidth={1.8} aria-hidden="true" /></div>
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
