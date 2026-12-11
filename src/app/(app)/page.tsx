import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Dashboard } from '@/components/home/Dashboard';
import { Welcome } from '@/components/home/Welcome';
import { getCurrentUser } from '@/server/auth';
import { jsonLdHtml, siteJsonLd } from '@/server/seo';

// The homepage keeps the site-wide title and description; this only names its one address.
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const user = await getCurrentUser();
  if (!user)
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd()) }} />
        <Welcome />
      </>
    );
  if (!user.onboarded) redirect('/onboarding');
  const { welcome } = await searchParams;
  return <Dashboard user={user} welcome={welcome === '1'} />;
}
