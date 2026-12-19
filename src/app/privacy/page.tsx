import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'What personal information Somer keeps, why, and your rights under POPIA.',
};

const CONTACT = 'reinsza.work@gmail.com';
const UPDATED = '9 December 2026';

export default function PrivacyPage() {
  return (
    <main className="edition privacy reading mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <Link href="/" className="inline-block" aria-label="Somer home">
        <Logo />
      </Link>
      <p className="section-label mt-12">Last updated {UPDATED}</p>
      <h1 className="display mt-2 text-5xl">Privacy policy</h1>
      <div className="reading-body">
      <nav className="contents" aria-label="On this page">
          <a href="#section-1">Who is responsible</a>
          <a href="#section-2">What we keep</a>
          <a href="#section-3">Why we keep it</a>
          <a href="#section-4">Who helps us run Somer</a>
          <a href="#section-5">How long we keep it</a>
          <a href="#section-6">Your rights</a>
          <a href="#section-7">Children</a>
          <a href="#section-8">Cookies</a>
          <a href="#section-9">Changes</a>
      </nav>
      <div className="legal mt-8 space-y-6 text-ink-2">
        <p>
          Somer is an app by NextWave Digital, South Africa. This policy explains what personal information we keep about you, why, and what you
          can do about it under the Protection of Personal Information Act (POPIA).
        </p>

        <h2 id="section-1">Who is responsible</h2>
        <p>
          NextWave Digital is the responsible party. Our Information Officer is the owner of NextWave Digital. Contact us at{' '}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a> for anything in this policy.
        </p>

        <h2 id="section-2">What we keep</h2>
        <ul>
          <li><strong>Your account:</strong> first name, email address and your password (stored only as a secure hash, never in plain text).</li>
          <li><strong>Your area:</strong> the city you pick, or, only if you allow it, your device’s location (rounded to about 100 m), so we can show what’s near you.</li>
          <li><strong>What you do in Somer:</strong> saved events and places, bucket-list items, challenge progress and points, badges.</li>
          <li><strong>Memories:</strong> the photos and notes you choose to upload.</li>
          <li><strong>Events and places you submit:</strong> the details you send, so we can check and list them.</li>
          <li><strong>Somer Confessions:</strong> the text you send and, if you pick one, the town. It isn’t linked to your account, name, email or IP address; to stop spam we briefly keep a one-way code of your IP address for an hour. Confessions we approve may be posted on Somer’s Instagram.</li>
          <li><strong>Sign-in records:</strong> your active sessions and the type of device and browser, so you stay signed in and we can stop misuse. We briefly count sign-in attempts to block password guessing.</li>
          <li><strong>Visit statistics:</strong> which pages are opened and which buttons (tickets, save, share, calendar, directions) are used, with the referring website, the type of device and, if you’re signed in, your account. We don’t store your IP address. Visitors who aren’t signed in are counted with a one-way code made from a random key that changes every day, so nobody can be recognised from one day to the next. If your browser sends “Do Not Track” or Global Privacy Control, we don’t count your visits.</li>
        </ul>
        <p>We don’t sell your information, show ads or use tracking for advertising.</p>

        <h2 id="section-3">Why we keep it</h2>
        <p>
          To run your account and show you events, places and challenges near you, to understand in total how Somer is used so we can improve it (POPIA allows this because it’s needed to provide the service you
          signed up for), to keep Somer secure, and to answer you when you contact us. Location from your device is used only with your permission,
          and you can switch back to a city at any time in your profile.
        </p>

        <h2 id="section-4">Who helps us run Somer</h2>
        <p>These service providers process information for us, under their own security and privacy terms:</p>
        <ul>
          <li><strong>Vercel</strong> hosts the app and counts visits anonymously, without cookies (Vercel Web Analytics).</li>
          <li><strong>Neon</strong> stores the database.</li>
          <li><strong>Resend</strong> sends emails such as password resets.</li>
          <li><strong>OpenFreeMap</strong> serves the map tiles your browser loads.</li>
        </ul>
        <p>
          Some of these providers store information outside South Africa, mainly in the United States. We only use providers that protect personal
          information to a standard similar to POPIA.
        </p>

        <h2 id="section-5">How long we keep it</h2>
        <p>
          For as long as you have an account. When you delete your account (Profile → Delete account), your account, saved items, memories and photos
          are deleted straight away, together with the visit statistics linked to your account. Events or places you submitted stay listed, but are no longer linked to you. Anonymous visit statistics are kept for about 13 months.
        </p>

        <h2 id="section-6">Your rights</h2>
        <p>You can ask us to:</p>
        <ul>
          <li>tell you what personal information we hold about you and give you a copy;</li>
          <li>correct or delete it (you can also edit your details or delete your account yourself in your profile);</li>
          <li>stop using it for a particular purpose.</li>
        </ul>
        <p>
          Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and we’ll answer within 30 days. If you’re not happy with our answer, you can complain to the
          Information Regulator of South Africa at <a href="https://inforegulator.org.za" rel="noopener noreferrer">inforegulator.org.za</a>.
        </p>

        <h2 id="section-7">Children</h2>
        <p>Somer is meant for people aged 18 and older. Anyone younger needs a parent’s or guardian’s permission to use it.</p>

        <h2 id="section-8">Cookies</h2>
        <p>We use one essential cookie to keep you signed in. We don’t use advertising or tracking cookies, and our visit statistics work without cookies.</p>

        <h2 id="section-9">Changes</h2>
        <p>If we change this policy, we’ll update the date at the top. For important changes, we’ll tell you in the app.</p>

        <p>
          See also our <Link href="/terms">terms of use</Link>.
        </p>
      </div>
      </div>
    </main>
  );
}
