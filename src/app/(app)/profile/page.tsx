import type { Metadata } from 'next';
import Link from 'next/link';
import { WhatsAppButton } from '@/components/common/WhatsAppButton';
import { absoluteUrl } from '@/server/seo';
import { LogOut, Shield, Trophy } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { PreferencesForm } from '@/components/onboarding/PreferencesForm';
import { ChangePasswordForm, DeleteAccountForm } from '@/components/profile/AccountForms';
import { Avatar } from '@/components/ui/Avatar';
import { ACHIEVEMENTS } from '@/lib/achievements';
import { getCity } from '@/lib/cities';
import { formatDateWithYear } from '@/lib/time';
import { logoutAction } from '@/app/(auth)/actions';
import { updatePreferences } from '@/server/actions/profile';
import { requireUser } from '@/server/auth';
import { userAchievements } from '@/server/services/achievements';
import { totalPoints } from '@/server/services/challenges';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const user = await requireUser({ next: '/profile' });
  const [points, earned] = await Promise.all([totalPoints(user.id), userAchievements(user.id)]);
  const city = getCity(user.citySlug);
  return (
    <Page className="member-profile">
      <header className="identity">
        <Avatar name={user.displayName} size={80} />
        <div>
          <p className="section-label">My summer · Profile</p>
          <h1>{user.displayName}</h1>
          <p>{city?.name ?? 'South Africa'}{user.locationMode === 'device' ? ' · using your location' : ''}</p>
          <p>Member since {formatDateWithYear(user.createdAt)}</p>
        </div>
        <div className="account-actions">
          {user.role === 'admin' && <Link href="/admin" className="btn btn-ghost"><Shield size={17} /> Admin</Link>}
          <form action={logoutAction}>
            <button type="submit" className="btn btn-ghost"><LogOut size={17} /> Sign out</button>
          </form>
        </div>
      </header>

      <Link href="/challenges" className="profile-record flex items-center gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-coral-soft text-pink-deep">
          <Trophy size={22} aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">
            {points.toLocaleString('en-ZA')} points · {earned.size} of {ACHIEVEMENTS.length} badges
          </span>
          <span className="block text-sm text-ink-3">See your badges and challenge history</span>
        </span>
      </Link>

      <section className="member-invite" aria-labelledby="invite">
        <div>
          <h2 id="invite" className="text-2xl font-bold">Summer’s better with your people</h2>
          <p className="mt-1 text-ink-2">Invite friends to Somer and plan days out together.</p>
        </div>
        <WhatsAppButton
          text={`I’m using Somer to find things to do this summer: events, beaches and day plans${city ? ` around ${city.name}` : ''}. Join me 👇`}
          url={absoluteUrl('/')}
          label="Invite friends"
        />
      </section>

      <section className="card mt-8 p-6 sm:p-8" aria-labelledby="prefs">
        <h2 id="prefs" className="mb-5 text-2xl font-bold">
          Preferences
        </h2>
        <PreferencesForm
          action={updatePreferences}
          mode="settings"
          initial={{ city: user.citySlug, interests: user.interests, lat: user.homeLat, lng: user.homeLng, name: user.displayName }}
        />
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6 sm:p-8" aria-labelledby="security">
          <h2 id="security" className="display mb-1 text-3xl">
            Password
          </h2>
          <p className="mb-5 text-sm text-ink-3">Signed in as {user.email}</p>
          <ChangePasswordForm />
        </section>
        <section className="card p-6 sm:p-8" aria-labelledby="danger">
          <h2 id="danger" className="display mb-3 text-3xl">
            Delete account
          </h2>
          <DeleteAccountForm />
        </section>
      </div>

      <p className="mt-8 text-xs leading-relaxed text-ink-3">
        Your memories and photos are private to you. If you share your location, we store it rounded to about 100 m and only use it for nearby suggestions.{' '}
        <Link href="/privacy" className="underline">Privacy policy</Link> · <Link href="/terms" className="underline">Terms</Link>
      </p>
    </Page>
  );
}
