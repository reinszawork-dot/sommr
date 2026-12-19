import { Page } from '@/components/shell/AppShell';
import { SummerTabs } from '@/components/summer/SummerTabs';
import { KeyedTransition } from '@/components/motion/KeyedTransition';

export default function MySummerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Page>
      <SummerTabs />
      <KeyedTransition kind="tab">{children}</KeyedTransition>
    </Page>
  );
}
