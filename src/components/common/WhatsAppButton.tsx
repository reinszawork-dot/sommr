'use client';

import { MessageCircle } from 'lucide-react';
import { track } from '@/components/analytics/track';
import { whatsappUrl } from '@/lib/plans';

/** WhatsApp green with the sticker border, as on day plans. */
export const WHATSAPP_CLASS = 'btn border-[1.5px] border-ink bg-[#25d366] font-bold text-ink hover:bg-[#1fc15c]';

/**
 * Opens WhatsApp with the text and link ready to send. `url` may be a path
 * (client components don't know the site origin); it becomes absolute on click.
 */
export function WhatsAppButton({
  text,
  url,
  eventId,
  label = 'Send on WhatsApp',
  className = WHATSAPP_CLASS,
}: {
  text: string;
  url: string;
  eventId?: string;
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={whatsappUrl(`${text}\n${url}`)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={(ev) => {
        if (url.startsWith('/')) ev.currentTarget.href = whatsappUrl(`${text}\n${window.location.origin}${url}`);
        track('share', { eventId });
      }}
    >
      <MessageCircle size={17} aria-hidden="true" /> {label}
    </a>
  );
}
