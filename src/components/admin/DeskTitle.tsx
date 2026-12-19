import Link from 'next/link';
import { Photo } from '@/components/ui/Photo';
import type { PhotoKey } from '@/lib/photos';

export function DeskTitle({ section, children, photo, back }: {
  section: string;
  children: string;
  photo: PhotoKey;
  back?: 'places' | 'events' | 'challenges';
}) {
  return (
    <div className="desk-title">
      <div className="desk-print">
        <Photo name={photo} alt="" sizes="(max-width: 580px) 56px, 110px" />
      </div>
      <div>
        {back ? <Link href={'/admin/' + back}>← All {back}</Link> : <span>{section}</span>}
        <h1>{children}</h1>
      </div>
    </div>
  );
}
