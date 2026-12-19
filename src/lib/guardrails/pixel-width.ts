// Approximate character widths in Arial at 20px (Google Desktop Title) and 14px (Meta Description)
const CHAR_WIDTH_FACTORS: Record<string, number> = {
  i: 0.25, l: 0.25, I: 0.28, j: 0.25, t: 0.32, f: 0.32, r: 0.38,
  ' ': 0.28, '.': 0.28, ',': 0.28, ':': 0.28, ';': 0.28, '!': 0.30, '|': 0.28, '-': 0.35,
  m: 0.85, w: 0.78, M: 0.90, W: 0.95, O: 0.78, Q: 0.78, G: 0.78, D: 0.74, H: 0.74,
  A: 0.70, B: 0.68, C: 0.72, E: 0.66, F: 0.62, K: 0.68, L: 0.56, N: 0.72, P: 0.66,
  R: 0.72, S: 0.66, T: 0.62, U: 0.72, V: 0.66, X: 0.66, Y: 0.66, Z: 0.62,
};

export function estimatePixelWidth(text: string, fontSizePx: 20 | 14): number {
  if (!text) return 0;
  let total = 0;
  for (const ch of text) {
    const factor = CHAR_WIDTH_FACTORS[ch] ?? (ch >= 'A' && ch <= 'Z' ? 0.68 : 0.54);
    total += factor * fontSizePx;
  }
  return Math.round(total);
}

export function estimateTitlePixels(title: string): number {
  return estimatePixelWidth(title, 20);
}

export function estimateMetaPixels(meta: string): number {
  return estimatePixelWidth(meta, 14);
}
