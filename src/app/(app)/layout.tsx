import { AppShell } from '@/components/shell/AppShell';
import { GuestShell } from '@/components/shell/GuestShell';
import { getCurrentUser } from '@/server/auth';
import { SummerDeck } from '@/components/shell/SummerDeck';

/**
 * Members get the app shell. Visitors get a lighter guest frame: What's On,
 * events, Explore and places are public; every other page in this group
 * redirects them to sign in. Signed-in users who haven't finished onboarding
 * see the page bare (it redirects them to onboarding).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <SummerDeck><GuestShell>{children}</GuestShell></SummerDeck>;
  if (!user.onboarded) return <>{children}</>;
  return <SummerDeck member admin={user.role==='admin'}><AppShell user={user}>{children}</AppShell></SummerDeck>;
}
