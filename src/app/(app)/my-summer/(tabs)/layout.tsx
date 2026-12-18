import { Badge } from '@/components/challenges/Badge';
import { ACHIEVEMENTS } from '@/lib/achievements';
import { achievementStats, userAchievements } from '@/server/services/achievements';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { SummerTabs } from '@/components/summer/SummerTabs';
import { KeyedTransition } from '@/components/motion/KeyedTransition';
import { Counter } from '@/components/ui/Counter';
import { getCurrentUser } from '@/server/auth';
import { summerStats } from '@/server/services/memories';

export default async function MySummerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>; // pages redirect to sign in
  const [stats, earned, progress] = await Promise.all([summerStats(user.id),userAchievements(user.id),achievementStats(user.id)]);
  const highlights = [...ACHIEVEMENTS].sort((a,b)=>Number(earned.has(b.slug))-Number(earned.has(a.slug))).slice(0,3);
  return (
    <Page>
      <div className="day-intro">
        <h1>My scrapbook</h1>
        <Link href="/my-summer/new" className="btn btn-primary"><Plus size={18}/> Add a memory</Link>
      </div>
      <div className="film-roll" aria-hidden="true">{[1,2,3].map(i=><span key={i} style={{backgroundImage:'url(/summer-deck/5-'+i+'.webp)'}}/>)}</div>
      <h2 className="mb-3 text-xl font-bold"><Link href="/challenges#badges-heading">My badges ↗</Link></h2>
      <ul className="scrap-badges mb-6 grid grid-cols-3 gap-1">{highlights.map((a,i)=><Badge key={a.slug} a={a} earnedAt={earned.get(a.slug)} progress={progress[a.stat]} index={i}/>)}</ul>
      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Memories', value: stats.memories },
          { label: 'Photos', value: stats.photos },
          { label: 'Places visited', value: stats.places },
          { label: 'Challenges', value: stats.challenges },
        ].map((s, i) => (
          <div key={s.label} className={`rounded-[18px] px-4 py-3 sm:px-5 sm:py-4 ${['bg-sea-soft', 'bg-sun-soft', 'bg-coral-soft', 'bg-leaf-soft'][i]}`}>
            <dt className="eyebrow">{s.label}</dt>
            <dd className="display mt-1 text-[1.9rem] leading-none sm:text-[2.4rem]">
              <Counter value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="mb-8">
        <SummerTabs />
      </div>
      <KeyedTransition kind="tab">{children}</KeyedTransition>
    </Page>
  );
}
