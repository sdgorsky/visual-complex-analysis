/** A complex number as [re, im] — avoids object allocation in hot paths. */
export type Complex = [number, number];

/** Describes a slider parameter for a parameterized function family. */
export interface ParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  default: number;
  step: number;
}

/** A named complex function with its display label and implementation. */
export interface ComplexFunctionDef {
  id: string;
  label: string;
  /** LaTeX source for the expression (rendered by KaTeX). */
  latex: string;
  fn: (z: Complex) => Complex;
  /** Slider parameters this function exposes (omit for static functions). */
  params?: ParamDef[];
  /** Builds the transform from current parameter values. */
  createFn?: (params: Record<string, number>) => (z: Complex) => Complex;
  /** Builds a dynamic display label from current parameter values. */
  createLabel?: (params: Record<string, number>) => string;
}

/** Visible rectangle in the complex plane. */
export interface Viewport {
  reMin: number;
  reMax: number;
  imMin: number;
  imMax: number;
}

/** Controls the density of the grid lines. */
export interface GridConfig {
  linesPerAxis: number; // number of lines in each direction (vertical + horizontal)
  samplesPerLine: number; // points sampled along each line
}

/** A line probe: passes through a center point at a given angle. */
export interface LineProbe {
  type: "line";
  id: string;
  center: Complex;
  angle: number; // radians
  color: string;
}

/** A circle probe: centered at a point with a given radius. */
export interface CircleProbe {
  type: "circle";
  id: string;
  center: Complex;
  radius: number;
  color: string;
}

export type Probe = LineProbe | CircleProbe;

export type GridCoordType = "cartesian" | "polar";
export type GridStyleType = "gradient" | "uniform";
