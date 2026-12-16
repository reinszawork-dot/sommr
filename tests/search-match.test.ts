import { describe, expect, it } from 'vitest';
import { nameMatches } from '@/lib/search-match';

describe('nameMatches', () => {
  it('finds chains, typos and half-typed words', () => {
    expect(nameMatches('Spur', 'Tulsa Spur')).toBe(true);
    expect(nameMatches('nandos', "Nando's")).toBe(true);
    expect(nameMatches('Sandtn', 'Sandton')).toBe(true);
    expect(nameMatches('Sandt', 'Sandton')).toBe(true);
    expect(nameMatches('Mall of Afrika', 'Mall of Africa')).toBe(true);
    expect(nameMatches('mcdonalds', "McDonald's")).toBe(true);
    expect(nameMatches('pick n pay', 'Pick n Pay')).toBe(true);
    expect(nameMatches('nandso', "Nando's")).toBe(true);
    expect(nameMatches('woolworhts', 'Woolworths')).toBe(true);
  });
  it('drops places that only share one word', () => {
    expect(nameMatches('Mall of Afrika', 'Village Mall')).toBe(false);
    expect(nameMatches('Mall of Afrika', 'Hasso Plattner d-school Afrika')).toBe(false);
    expect(nameMatches('Spur', 'Pick n Pay')).toBe(false);
  });
});
