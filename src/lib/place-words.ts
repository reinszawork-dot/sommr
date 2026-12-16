/**
 * Words people type when they mean a kind of place, not a name ("bar", "trails", "eat"),
 * mapped to place category slugs. Searching one shows every place of that kind nearby.
 */
const WORDS: Record<string, string[]> = {
  bar: ['bars'], pub: ['bars'], beer: ['bars', 'wine'], drink: ['bars'], drinks: ['bars'], cocktail: ['bars'], 'beer garden': ['bars'],
  restaurant: ['restaurants'], food: ['restaurants'], eat: ['restaurants'], eating: ['restaurants'], dinner: ['restaurants'], lunch: ['restaurants'], breakfast: ['coffee', 'restaurants'],
  coffee: ['coffee'], cafe: ['coffee'], 'café': ['coffee'],
  beach: ['beaches'], sea: ['beaches'], surf: ['beaches'],
  swim: ['swimming', 'beaches'], swimming: ['swimming'], pool: ['swimming'],
  braai: ['braai'], picnic: ['braai'],
  trail: ['hiking', 'outdoors'], hike: ['hiking', 'outdoors'], hiking: ['hiking', 'outdoors'], walk: ['outdoors', 'hiking'], mountain: ['hiking'], peak: ['hiking'],
  nature: ['outdoors', 'hiking'], park: ['outdoors'], garden: ['outdoors'], reserve: ['outdoors'],
  view: ['scenic'], viewpoint: ['scenic'], sundowner: ['scenic'], sunset: ['scenic'], waterfall: ['scenic'],
  market: ['markets'], padstal: ['markets'], 'farm shop': ['markets'],
  wine: ['wine'], winery: ['wine'], 'wine farm': ['wine'], brewery: ['wine'], 'craft beer': ['wine'],
  museum: ['museums'], gallery: ['museums'], art: ['museums'],
  zoo: ['animals'], aquarium: ['animals'], animal: ['animals'],
  camp: ['camping'], camping: ['camping'], caravan: ['camping'], glamping: ['camping'],
  cinema: ['entertainment'], movie: ['entertainment'], theatre: ['entertainment'], 'water park': ['entertainment', 'fun'],
  fun: ['fun'], games: ['fun'], 'mini golf': ['fun'], arcade: ['fun'], trampoline: ['fun'],
  sights: ['sights'], 'things to do': ['activities'],
};

/** The place kinds a search means, or null when it reads like a name. */
export function kindsForWords(q: string): string[] | null {
  const w = q.trim().toLowerCase().replace(/\s+/g, ' ');
  return WORDS[w] ?? WORDS[w.replace(/(es|s)$/, '')] ?? WORDS[w.replace(/s$/, '')] ?? null;
}
