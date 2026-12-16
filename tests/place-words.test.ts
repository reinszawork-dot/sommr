import { describe, expect, it } from 'vitest';
import { kindsForWords } from '@/lib/place-words';

describe('kindsForWords', () => {
  it('reads kinds of place, singular or plural, any case', () => {
    expect(kindsForWords('Bar')).toEqual(['bars']);
    expect(kindsForWords('trails')).toEqual(['hiking', 'outdoors']);
    expect(kindsForWords('restaurants ')).toEqual(['restaurants']);
    expect(kindsForWords('beaches')).toEqual(['beaches']);
  });
  it('leaves names alone', () => {
    expect(kindsForWords('Bootlegger')).toBeNull();
    expect(kindsForWords('Barrydale')).toBeNull();
  });
});
