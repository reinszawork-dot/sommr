export const CONFESSION_MAX = 600;

/** Things the ground rules forbid that a regex can spot: @handles, emails, phone numbers, links. */
export function confessionFlags(text: string): string[] {
  const flags: string[] = [];
  if (/(^|\s)@\w/.test(text)) flags.push('@handle');
  if (/\S+@\S+\.\w+/.test(text)) flags.push('email');
  if (/(\+?27|0)[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}/.test(text)) flags.push('phone number');
  if (/https?:\/\/|www\./i.test(text)) flags.push('link');
  return flags;
}

/** Font size on the 1080×1350 card, so short and long confessions both fill it. */
export function cardFontSize(length: number): number {
  if (length <= 90) return 76;
  if (length <= 180) return 62;
  if (length <= 300) return 50;
  if (length <= 450) return 42;
  return 36;
}
