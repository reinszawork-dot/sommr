import { Photo } from '@/components/ui/Photo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { ConfessForm } from '@/components/confess/ConfessForm';

export const metadata: Metadata = {
  title: 'Somer Confessions',
  description: 'What did you get up to this summer? Confess it anonymously. The best ones get posted on @mysomer.',
};

const RULES = [
  'No names, nicknames or @tags. Not yours, not anyone’s.',
  'Nothing illegal, explicit or hateful.',
  'Keep it funny, wholesome or chaotic. Not cruel.',
  'We read every one first. Not everything gets posted.',
];

export default function ConfessPage() {
  return (
    <main className="edition confess mx-auto max-w-2xl px-5 pb-16 pt-6 sm:px-8">
      <Link href="/" className="inline-block" aria-label="Somer home">
        <Logo />
      </Link>
      <div className="mt-10 flex flex-wrap gap-2">
        <span className="sticker bg-pink-deep text-cream">#SomerConfessions</span>
        <span className="sticker bg-lemon text-ink" style={{ rotate: '3deg' }}>100% anonymous</span>
      </div>
      <h1 className="display mt-4 text-5xl sm:text-6xl">Confess your summer</h1>
      <div className="panorama relative overflow-hidden"><Photo name="beach-sunset" alt="" sizes="(min-width: 800px) 720px, 94vw" priority /></div>
      <p className="mt-4 text-lg text-ink-2">
        The braai that got out of hand. The holiday crush. The thing your mom still doesn’t know. Tell us. No sign-in, no name. The best ones
        get posted on Instagram at <a href="https://www.instagram.com/mysomer" className="link" target="_blank" rel="noreferrer">@mysomer</a>.
      </p>
      <section aria-labelledby="rules" className="mt-8 rounded-3xl bg-sea-soft p-5">
        <h2 id="rules" className="font-semibold">Ground rules</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
          {RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>
      <div className="mt-8">
        <ConfessForm />
      </div>
      <p className="mt-6 text-xs text-ink-3">
        We don’t store your name, email or IP address with your confession. See our <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </main>
  );
}
