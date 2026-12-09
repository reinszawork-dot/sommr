import type { PhotoKey } from './photos';

/**
 * Moods: ready-made ideas for a summer day. Each one bundles kinds of places for the
 * map and a plan template. Templates only hold times and kinds of stop; when someone
 * uses one, the stops are filled with real places near them (never invented ones).
 */
export interface MoodStop {
  /** 'HH:MM', or 'sundowner' for 45 minutes before that day's sunset. */
  time: string;
  /** A place category slug. */
  kind: string;
  title: string;
}

export interface Mood {
  slug: string;
  label: string;
  icon: string;
  color: string;
  blurb: string;
  photo: PhotoKey;
  /** Place categories this mood shows on the map, most relevant first. */
  categories: string[];
  plan: { title: string; summary: string; stops: MoodStop[] };
}

export const MOODS: Mood[] = [
  {
    slug: 'sundowners',
    label: 'Sundowners with friends',
    icon: 'sunset',
    color: '#ff5c8a',
    blurb: 'West-facing spots, something cold and good company while the sky does its thing.',
    photo: 'camps-bay',
    categories: ['scenic', 'bars', 'beaches', 'wine'],
    plan: {
      title: 'Beach, braai, beer, sunset',
      summary: 'Coffee in the morning, a braai at lunch, a cold one in the afternoon and a view for the sunset.',
      stops: [
        { time: '08:30', kind: 'coffee', title: 'Coffee & a walk' },
        { time: '12:30', kind: 'braai', title: 'Braai with the crew' },
        { time: '16:00', kind: 'bars', title: 'A cold one' },
        { time: 'sundowner', kind: 'scenic', title: 'Sundowners with friends' },
      ],
    },
  },
  {
    slug: 'braai-day',
    label: 'Braai day',
    icon: 'flame',
    color: '#ff7a1a',
    blurb: 'Fire, friends and somewhere green to let the afternoon run late.',
    photo: 'braai',
    categories: ['braai', 'outdoors', 'markets'],
    plan: {
      title: 'Market, braai, lazy afternoon',
      summary: 'Browse a market, light the fire at lunch, walk it off and catch the sunset.',
      stops: [
        { time: '09:30', kind: 'markets', title: 'Browse the market' },
        { time: '12:00', kind: 'braai', title: 'Light the fire' },
        { time: '15:30', kind: 'outdoors', title: 'Walk it off' },
        { time: 'sundowner', kind: 'scenic', title: 'Watch the sun go down' },
      ],
    },
  },
  {
    slug: 'beach-day',
    label: 'Lazy beach day',
    icon: 'waves',
    color: '#2f7de1',
    blurb: 'Toes in the sand, a swim, a long lunch and nowhere to be.',
    photo: 'muizenberg-huts',
    categories: ['beaches', 'swimming', 'coffee', 'restaurants'],
    plan: {
      title: 'Sand, swim, lunch, beers',
      summary: 'Coffee to go, a morning on the beach, lunch with sandy feet and beers in the shade.',
      stops: [
        { time: '08:00', kind: 'coffee', title: 'Coffee to go' },
        { time: '09:00', kind: 'beaches', title: 'Beach & a swim' },
        { time: '13:00', kind: 'restaurants', title: 'Lunch with sandy feet' },
        { time: '16:30', kind: 'bars', title: 'Beers in the shade' },
      ],
    },
  },
  {
    slug: 'coffee-markets',
    label: 'Coffee & markets',
    icon: 'coffee',
    color: '#ffd23f',
    blurb: 'A slow morning: good coffee, a market wander and a long lunch.',
    photo: 'market',
    categories: ['coffee', 'markets', 'restaurants'],
    plan: {
      title: 'Coffee, market, long lunch',
      summary: 'Start with a flat white, wander a market and stay for a long lunch.',
      stops: [
        { time: '08:30', kind: 'coffee', title: 'Coffee first' },
        { time: '10:00', kind: 'markets', title: 'Market wander' },
        { time: '12:30', kind: 'restaurants', title: 'Long lunch' },
      ],
    },
  },
  {
    slug: 'kids-day',
    label: 'Kids day out',
    icon: 'gamepad-2',
    color: '#00b8d9',
    blurb: 'Animals, a splash and something fun: a day that tires them out.',
    photo: 'park-friends',
    categories: ['fun', 'animals', 'swimming', 'outdoors'],
    plan: {
      title: 'Animals, lunch, play, park',
      summary: 'See the animals, grab lunch, play somewhere fun and end in the park.',
      stops: [
        { time: '09:30', kind: 'animals', title: 'See the animals' },
        { time: '12:30', kind: 'restaurants', title: 'Lunch' },
        { time: '14:00', kind: 'fun', title: 'Play time' },
        { time: '16:00', kind: 'outdoors', title: 'Ice cream in the park' },
      ],
    },
  },
  {
    slug: 'night-out',
    label: 'Night out',
    icon: 'disc-3',
    color: '#7c5cff',
    blurb: 'Dinner, drinks and somewhere to dance or catch a show.',
    photo: 'party-lights',
    categories: ['restaurants', 'bars', 'entertainment'],
    plan: {
      title: 'Dinner, drinks, dancing',
      summary: 'Dinner with the crew, drinks after and a show or a dance floor to finish.',
      stops: [
        { time: '18:30', kind: 'restaurants', title: 'Dinner' },
        { time: '20:30', kind: 'bars', title: 'Drinks' },
        { time: '22:00', kind: 'entertainment', title: 'Dance or a show' },
      ],
    },
  },
];

export function getMood(slug: string | null | undefined): Mood | undefined {
  return MOODS.find((m) => m.slug === slug);
}
