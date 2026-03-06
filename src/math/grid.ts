import type { Complex, Viewport, GridConfig } from "../types";

export interface Polyline {
  points: Complex[];
  /** "vertical" = constant-Re lines or radial rays; "horizontal" = constant-Im lines or concentric circles. */
  direction: "vertical" | "horizontal";
  /** Normalized index 0..1 within its direction group, used for coloring. */
  t: number;
}

/**
 * Generates a set of polylines forming a cartesian grid over the given viewport.
 * Vertical lines have constant Re, horizontal lines have constant Im.
 */
export function generateGrid(viewport: Viewport, config: GridConfig): Polyline[] {
  const { reMin, reMax, imMin, imMax } = viewport;
  const { linesPerAxis, samplesPerLine } = config;
  const lines: Polyline[] = [];

  // Vertical lines (constant Re, varying Im)
  for (let i = 0; i < linesPerAxis; i++) {
    const t = i / (linesPerAxis - 1);
    const re = reMin + t * (reMax - reMin);
    const points: Complex[] = [];
    for (let j = 0; j < samplesPerLine; j++) {
      const s = j / (samplesPerLine - 1);
      const im = imMin + s * (imMax - imMin);
      points.push([re, im]);
    }
    lines.push({ points, direction: "vertical", t });
  }

  // Horizontal lines (constant Im, varying Re)
  for (let i = 0; i < linesPerAxis; i++) {
    const t = i / (linesPerAxis - 1);
    const im = imMin + t * (imMax - imMin);
    const points: Complex[] = [];
    for (let j = 0; j < samplesPerLine; j++) {
      const s = j / (samplesPerLine - 1);
      const re = reMin + s * (reMax - reMin);
      points.push([re, im]);
    }
    lines.push({ points, direction: "horizontal", t });
  }

  return lines;
}

/**
 * Generates a polar grid: radial rays (direction="vertical") and
 * concentric circles (direction="horizontal").
 */
export function generatePolarGrid(viewport: Viewport, config: GridConfig): Polyline[] {
  const { linesPerAxis, samplesPerLine } = config;
  const lines: Polyline[] = [];

  // Max radius covers viewport corners
  const corners = [
    Math.hypot(viewport.reMin, viewport.imMin),
    Math.hypot(viewport.reMin, viewport.imMax),
    Math.hypot(viewport.reMax, viewport.imMin),
    Math.hypot(viewport.reMax, viewport.imMax),
  ];
  const maxR = Math.max(...corners);

  // Radial rays (constant angle, varying radius) — direction="vertical"
  const numRays = linesPerAxis;
  for (let i = 0; i < numRays; i++) {
    const t = i / numRays;
    const theta = t * Math.PI;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const points: Complex[] = [];
    for (let j = 0; j <= samplesPerLine; j++) {
      const r = -maxR + 2 * maxR * j / samplesPerLine;
      points.push([r * cos, r * sin]);
    }
    lines.push({ points, direction: "vertical", t });
  }

  // Concentric circles (constant radius, varying angle) — direction="horizontal"
  const numCircles = linesPerAxis;
  const rStep = maxR / numCircles;
  for (let i = 1; i <= numCircles; i++) {
    const t = i / numCircles;
    const r = i * rStep;
    const points: Complex[] = [];
    for (let j = 0; j <= samplesPerLine; j++) {
      const theta = 2 * Math.PI * j / samplesPerLine;
      points.push([r * Math.cos(theta), r * Math.sin(theta)]);
    }
    lines.push({ points, direction: "horizontal", t });
  }

  return lines;
}
