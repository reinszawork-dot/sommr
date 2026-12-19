import { DeskTitle } from '@/components/admin/DeskTitle';
import type { Metadata } from 'next';
import { ChallengeForm } from '@/components/admin/ChallengeForm';
import { getCategories } from '@/server/services/categories';

export const metadata: Metadata = { title: 'Add challenge' };

export default async function NewChallengePage() {
  const cats = (await getCategories('place')).filter((c) => c.osm_filters.length);
  return (
    <div data-desk="challenges-new" className="mx-auto max-w-3xl">
      <DeskTitle section="New activity" photo="camping" back="challenges">Add a challenge</DeskTitle>
      <div className="card p-6 sm:p-8">
        <ChallengeForm
          placeCategories={cats.map((c) => ({ slug: c.slug, label: c.label }))}
          initial={{ slug: '', kind: 'daily', title: '', description: '', tip: '', interests: [], cost: 'free', points: '10', place_category: '', coastal_only: false, months: [], active: true, featured: false }}
        />
      </div>
    </div>
  );
}
