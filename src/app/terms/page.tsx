import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

export const metadata: Metadata = {
  title: 'Terms of use',
  description: 'The rules for using Somer.',
};

const CONTACT = 'reinsza.work@gmail.com';
const UPDATED = '7 December 2026';

export default function TermsPage() {
  return (
    <main className="edition terms reading mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <Link href="/" className="inline-block" aria-label="Somer home">
        <Logo />
      </Link>
      <p className="section-label mt-12">Last updated {UPDATED}</p>
      <h1 className="display mt-2 text-5xl">Terms of use</h1>
      <div className="reading-body">
      <nav className="contents" aria-label="On this page">
          <a href="#section-1">Your account</a>
          <a href="#section-2">Events and places</a>
          <a href="#section-3">What you post</a>
          <a href="#section-4">Fair use</a>
          <a href="#section-5">Our responsibility</a>
          <a href="#section-6">Changes and contact</a>
      </nav>
      <div className="legal mt-8 space-y-6 text-ink-2">
        <p>
          Somer is a free app by NextWave Digital, South Africa. By creating an account you agree to these terms and to our{' '}
          <Link href="/privacy">privacy policy</Link>.
        </p>

        <h2 id="section-1">Your account</h2>
        <p>
          Keep your password to yourself; you’re responsible for what happens on your account. You must be 18 or older, or have a parent’s or
          guardian’s permission. You can delete your account at any time in your profile.
        </p>

        <h2 id="section-2">Events and places</h2>
        <p>
          We list events and places from organisers, ticketing sites, public sources and our members, and we check them before they go live. Details
          can still change or be wrong, so confirm the date, time, price and safety with the organiser or venue before you go. Tickets are bought from
          the organiser or ticketing site, not from Somer, and their terms apply.
        </p>

        <h2 id="section-3">What you post</h2>
        <p>
          You keep ownership of the photos, memories and listings you add. You give us permission to store and show them in Somer for as long as they’re
          there. Only post things you have the right to share. Don’t post anything illegal, hateful, misleading or that invades someone’s privacy. We
          may remove content or accounts that break these rules.
        </p>

        <h2 id="section-4">Fair use</h2>
        <p>Don’t try to break, overload or scrape Somer, get into other people’s accounts, or use Somer for spam.</p>

        <h2 id="section-5">Our responsibility</h2>
        <p>
          We work hard to keep Somer accurate and running, but it’s provided as it is. As far as the law allows, NextWave Digital isn’t liable for loss
          caused by events, venues, organisers or information from third parties. Nothing in these terms takes away your rights under the Consumer
          Protection Act.
        </p>

        <h2 id="section-6">Changes and contact</h2>
        <p>
          We may update these terms; the date at the top shows the latest version. These terms are governed by South African law. Questions:{' '}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </div>
      </div>
    </main>
  );
}
