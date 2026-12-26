export function features(text) {
  const normalized = text.normalize('NFKC').toLowerCase()
    .replace(/wi[\s-]?fi/g, 'wifi');
  const tokens = new Set();
  for (const chunk of normalized.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []) {
    const chars = Array.from(chunk);
    for (const size of [2, 3, 4]) {
      for (let i = 0; i + size <= chars.length; i++) {
        tokens.add(chars.slice(i, i + size).join(''));
      }
    }
  }
  return tokens;
}
