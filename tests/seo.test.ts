import { describe, expect, it } from 'vitest';
import { toSaIso } from '@/lib/time';
import type { EventRow } from '@/server/events/service';
import { eventDescription, eventJsonLd, eventListJsonLd, jsonLdHtml, weekendDescription, weekendLabel, xmlEscape } from '@/server/seo';

// 20 Dec 2026 16:30 UTC = 18:30 in South Africa.
const base: EventRow = {
  id: '4fe6cd46-5990-411d-a87c-9c62dfa1ab9e',
  source: 'admin',
  source_url: null,
  title: 'Sunset Jazz',
  description: null,
  category_slug: 'music',
  starts_at: new Date('2026-12-20T16:30:00Z'),
  ends_at: new Date('2026-12-20T20:00:00Z'),
  all_day: false,
  venue_name: 'Kirstenbosch',
  address: 'Rhodes Dr, Newlands',
  city_slug: 'cape-town',
  lat: -33.988,
  lng: 18.432,
  price_min: 250,
  price_max: 450,
  currency: 'ZAR',
  is_free: false,
  ticket_url: 'https://www.quicket.co.za/events/1',
  image_url: '/photos/concert.jpg',
  gallery: [],
  time_tbc: false,
  sold_out: false,
  organiser: null,
  status: 'published',
  featured: false,
  featured_note: null,
  last_seen_at: null,
  updated_at: new Date(),
  created_at: new Date(),
  saved: false,
  source_name: null,
  distance_km: null,
};

describe('toSaIso', () => {
  it('writes South African time with its offset', () => expect(toSaIso(new Date('2026-12-20T16:30:00Z'))).toBe('2026-12-20T18:30:00+02:00'));
  it('crosses midnight in SA time', () => expect(toSaIso(new Date('2026-12-20T23:15:00Z'))).toBe('2026-12-21T01:15:00+02:00'));
});

describe('eventJsonLd', () => {
  const ld = eventJsonLd(base);
  it('is a schema.org Event in SA time', () => {
    expect(ld['@type']).toBe('Event');
    expect(ld.startDate).toBe('2026-12-20T18:30:00+02:00');
    expect(ld.endDate).toBe('2026-12-20T22:00:00+02:00');
  });
  it('has a South African address and absolute image URLs', () => {
    expect(ld.location).toMatchObject({ address: { addressLocality: 'Cape Town', addressRegion: 'Western Cape', addressCountry: 'ZA' } });
    expect(ld.image).toHaveProperty('0', expect.stringMatching(/^https?:\/\/.+\/photos\/concert\.jpg$/));
  });
  it('prices in rand', () => expect(ld.offers).toMatchObject({ price: 250, priceCurrency: 'ZAR', availability: 'https://schema.org/InStock' }));
  it('uses plain dates for all-day events', () => expect(eventJsonLd({ ...base, all_day: true }).startDate).toBe('2026-12-20'));
  it('leaves offers out when the price is unknown', () => expect(eventJsonLd({ ...base, price_min: null, price_max: null, is_free: null }).offers).toBeUndefined());
  it('marks cancelled and sold-out events', () => {
    expect(eventJsonLd({ ...base, status: 'cancelled' }).eventStatus).toBe('https://schema.org/EventCancelled');
    expect(eventJsonLd({ ...base, sold_out: true })).toHaveProperty('offers.availability', 'https://schema.org/SoldOut');
  });
  it('cannot close its script tag', () => expect(jsonLdHtml({ name: '</script><script>alert(1)</script>' })).not.toContain('<'));
});

describe('eventDescription', () => {
  it('leads with when, where and price', () => expect(eventDescription(base)).toMatch(/December · 18:30 · Kirstenbosch, Cape Town · R250–R450$/));
  it('stays short', () => expect(eventDescription({ ...base, description: 'word '.repeat(200) }).length).toBeLessThanOrEqual(200));
});

describe('weekend pages', () => {
  // Wednesday 10 Dec 2026, 10:00 in South Africa.
  const wed = new Date('2026-12-10T08:00:00Z');
  it('labels Friday to Sunday', () => expect(weekendLabel(wed)).toBe('11–13 Dec'));
  it('keeps the weekend on Sunday', () => expect(weekendLabel(new Date('2026-12-13T08:00:00Z'))).toBe('11–13 Dec'));
  it('spans months', () => expect(weekendLabel(new Date('2027-01-28T08:00:00Z'))).toBe('29–31 Jan'));
  it('spans months across a boundary', () => expect(weekendLabel(new Date('2027-07-29T08:00:00Z'))).toBe('30 Jul – 1 Aug'));
  it('names real events only', () => {
    expect(weekendDescription('Cape Town', [base, { title: 'Night Market', starts_at: new Date('2026-12-12T16:00:00Z') }], wed)).toMatch(/^2 things to do in Cape Town this weekend \(11–13 Dec\), including Sunset Jazz, Night Market\./);
    expect(weekendDescription('Durban', [], wed)).not.toMatch(/including/);
  });
  it('leads with events that start this weekend, not long runs that opened earlier', () => {
    const season = { title: 'Christmas Show Season', starts_at: new Date('2026-12-03T17:00:00Z') };
    const gig = { title: 'Saturday Gig', starts_at: new Date('2026-12-12T18:00:00Z') };
    expect(weekendDescription('Cape Town', [season, gig], wed)).toMatch(/including Saturday Gig, Christmas Show Season\./);
  });
  it('lists event page URLs', () => expect(eventListJsonLd('x', [base])).toHaveProperty('itemListElement.0.url', expect.stringMatching(/\/events\/4fe6cd46/)));
});

describe('xmlEscape', () => {
  it('escapes ampersands in photo links so the sitemap stays valid XML', () => {
    expect(xmlEscape('https://cdn.example.com/a.jpg?width=1200&format=jpeg')).toBe('https://cdn.example.com/a.jpg?width=1200&amp;format=jpeg');
  });
  it('leaves plain URLs alone', () => {
    expect(xmlEscape('https://mysomer.co.za/events/abc')).toBe('https://mysomer.co.za/events/abc');
  });
});
