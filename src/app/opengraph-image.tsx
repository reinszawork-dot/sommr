import { OG_SIZE, siteCardImage } from '@/server/og';

export const alt = 'Somer: make this summer count. Events, places and summer challenges across South Africa.';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';

export default async function Image() {
  return siteCardImage();
}
