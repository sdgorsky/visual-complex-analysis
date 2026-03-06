import type { Complex, Viewport } from "../types";

/**
 * Maps between complex-plane coordinates and screen (canvas pixel) coordinates.
 * Created fresh each draw to avoid stale state on resize/pan.
 */
export interface CoordinateSystem {
  toScreen: (z: Complex) => [number, number];
  toComplex: (sx: number, sy: number) => Complex;
  viewport: Viewport;
  width: number;
  height: number;
}

export function createCoordinateSystem(
  viewport: Viewport,
  width: number,
  height: number
): CoordinateSystem {
  const { reMin, reMax, imMin, imMax } = viewport;
  const reRange = reMax - reMin;
  const imRange = imMax - imMin;

  return {
    viewport,
    width,
    height,

    toScreen(z: Complex): [number, number] {
      const sx = ((z[0] - reMin) / reRange) * width;
      // Flip y: positive Im goes up, but canvas y goes down
      const sy = ((imMax - z[1]) / imRange) * height;
      return [sx, sy];
    },

    toComplex(sx: number, sy: number): Complex {
      const re = reMin + (sx / width) * reRange;
      const im = imMax - (sy / height) * imRange;
      return [re, im];
    },
  };
}
