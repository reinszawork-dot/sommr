import { Page } from '@/components/shell/AppShell';
import { BrandLoader } from '@/components/ui/BrandLoader';

/** Shown the instant a tab is tapped, while the server builds the page. */
export default function Loading() {
  return (
    <Page>
      <BrandLoader />
      <div aria-busy="true">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton mt-3 h-10 w-64 max-w-full" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i}>
              <div className="skeleton aspect-[16/10] !rounded-[18px]" />
              <div className="skeleton mt-3 h-4 w-24" />
              <div className="skeleton mt-2 h-5 w-52 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}
