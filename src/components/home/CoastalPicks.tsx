import Link from 'next/link';

const ideas = [
  ['Explore', 'Find a spot nearby', '/explore'],
  ['What’s on', 'See the line-up', '/whats-on'],
  ['Day plans', 'Build a day out', '/plans'],
];

export function CoastalPicks() {
  return (
    <section className="coastal" aria-label="South Africa summer guide">
      <h1>South Africa, <br/><em>what’s the plan?</em></h1>
      <p>Find local gigs, markets and places to go. Put a day together and share it with your mates.</p>
      <div>
        {ideas.map(([time, title, href], i) => (
          <Link key={title} href={href} style={{backgroundImage:'url(/summer-deck/0-'+(i+1)+'.webp)'}}>
            <span><small>0{i+1} &nbsp; / &nbsp; {time}</small><strong>{title}</strong></span>
          </Link>
        ))}
      </div>

    </section>
  );
}
