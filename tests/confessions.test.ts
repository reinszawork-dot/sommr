import { describe, expect, it } from 'vitest';
import { cardFontSize, confessionFlags, CONFESSION_MAX } from '@/lib/confessions';

describe('confessionFlags', () => {
  it('passes a normal confession', () => {
    expect(confessionFlags('I told my mom I was at a braai but I was at Clifton till 2am')).toEqual([]);
  });
  it('spots handles, emails, phone numbers and links', () => {
    expect(confessionFlags('ask @jake about it')).toContain('@handle');
    expect(confessionFlags('mail me a@b.co')).toContain('email');
    expect(confessionFlags('call 082 123 4567')).toContain('phone number');
    expect(confessionFlags('see www.x.com')).toContain('link');
  });
});

describe('cardFontSize', () => {
  it('shrinks as text grows', () => {
    expect(cardFontSize(50)).toBeGreaterThan(cardFontSize(CONFESSION_MAX));
  });
});
