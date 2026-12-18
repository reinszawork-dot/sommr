import Link from 'next/link';

const ideas = [
  ['30 minutes', 'Tidal pool dip', '/explore?category=swimming'],
  ['Lunch break', 'Fish & chips', '/explore?category=restaurants'],
  ['All afternoon', 'Beach volleyball', '/moods/beach-day'],
];

export function CoastalPicks() {
  return (
    <section className="coastal">
      <h1>Got a gap?</h1>
      <p>Pick a little escape on the coast.</p>
      <div>
        {ideas.map(([time, title, href], i) => (
          <Link key={title} href={href} style={{backgroundImage:'url(/summer-deck/0-'+(i+1)+'.webp)'}}>
            <span><small>{time}</small><strong>{title} ↗</strong></span>
          </Link>
        ))}
      </div>
      <nav aria-label="More summer ideas">
        <Link href="/explore">Explore nearby ↗</Link>
        <Link href="/plans">Plan my day ↗</Link>
        <Link href="/whats-on">What’s on ↗</Link>
      </nav>
    </section>
  );
}
