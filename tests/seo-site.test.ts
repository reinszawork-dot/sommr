import { describe, expect, it } from 'vitest';
import { placeJsonLd, siteJsonLd } from '@/server/seo';

describe('siteJsonLd', () => {
  const graph = (siteJsonLd() as { '@graph': [{ publisher: { '@id': string } }, { '@id': string; logo: string }] })['@graph'];
  it('names the site Somer', () => expect(graph[0]).toMatchObject({ '@type': 'WebSite', name: 'Somer' }));
  it('points the site at its organisation', () => expect(graph[0].publisher['@id']).toBe(graph[1]['@id']));
  it('uses absolute URLs', () => expect(graph[1].logo).toMatch(/^https?:\/\/.+\/apple-icon\.png$/));
});

describe('placeJsonLd', () => {
  const place = {
    id: 'b64b685f-1d68-49b0-b223-82365fc4cb25',
    name: 'Stanley Island',
    description: 'Private island on the Keurbooms River.',
    address: null,
    suburb: null,
    city: 'Plettenberg Bay',
    lat: -34.03,
    lng: 23.37,
    website: null,
    phone: null,
    image_url: null,
  };
  const ld = placeJsonLd(place) as Record<string, unknown>;
  it('describes a place', () => expect(ld).toMatchObject({ '@type': 'Place', name: 'Stanley Island', address: { addressLocality: 'Plettenberg Bay', addressCountry: 'ZA' } }));
  it('links to the place page', () => expect(ld.url).toMatch(/\/places\/b64b685f/));
  it('leaves out what we do not know', () => {
    expect(ld.telephone).toBeUndefined();
    expect(ld.sameAs).toBeUndefined();
    expect(ld.image).toBeUndefined();
  });
});
