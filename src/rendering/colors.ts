/**
 * Returns an HSL color string.
 * @param hue       0–360
 * @param sat       0–100
 * @param lightness 0–100
 * @param alpha     0–1
 */
export function hsl(hue: number, sat: number, lightness: number, alpha = 1): string {
  if (alpha < 1) {
    return `hsla(${hue}, ${sat}%, ${lightness}%, ${alpha})`;
  }
  return `hsl(${hue}, ${sat}%, ${lightness}%)`;
}

/**
 * Color for a vertical grid line at normalized position t (0..1).
 * Maps red (0) → yellow (60).
 */
export function verticalColor(t: number, alpha = 1): string {
  const hue = t * 60; // 0 = red, 60 = yellow
  return hsl(hue, 85, 55, alpha);
}

/**
 * Color for a horizontal grid line at normalized position t (0..1).
 * Maps blue (210) → cyan (180).
 */
export function horizontalColor(t: number, alpha = 1): string {
  const hue = 210 - t * 30; // 210 = blue, 180 = cyan
  return hsl(hue, 85, 55, alpha);
}
