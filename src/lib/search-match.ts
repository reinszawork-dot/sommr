/** Lower-case words with apostrophes and accents dropped ("Nando's" and "nandos" match). */
export function searchWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** True when a and b differ by at most one letter (added, dropped, changed, or two side by side swapped). */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return swapped || a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/**
 * Does a place name answer what was typed? Every typed word must start a word of the name,
 * or (for words of 4+ letters) be one typo away from one. "Sandtn" finds Sandton; "Mall of Afrika"
 * finds Mall of Africa but not Village Mall.
 */
export function nameMatches(typed: string, name: string): boolean {
  const want = searchWords(typed);
  const have = searchWords(name);
  if (!want.length) return false;
  const joined = have.join('');
  return want.every(
    (w) => have.some((h) => h.startsWith(w) || (w.length >= 4 && (oneEdit(w, h) || oneEdit(w, h.slice(0, w.length))))) || (w.length >= 4 && joined.includes(w)),
  );
}
