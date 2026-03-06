import type { Complex } from "../types";

export function add(a: Complex, b: Complex): Complex {
  return [a[0] + b[0], a[1] + b[1]];
}

export function sub(a: Complex, b: Complex): Complex {
  return [a[0] - b[0], a[1] - b[1]];
}

export function mul(a: Complex, b: Complex): Complex {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

export function div(a: Complex, b: Complex): Complex {
  const denom = b[0] * b[0] + b[1] * b[1];
  if (denom === 0) return [Infinity, Infinity];
  return [(a[0] * b[0] + a[1] * b[1]) / denom, (a[1] * b[0] - a[0] * b[1]) / denom];
}

export function exp(z: Complex): Complex {
  const er = Math.exp(z[0]);
  return [er * Math.cos(z[1]), er * Math.sin(z[1])];
}

export function sin(z: Complex): Complex {
  // sin(a+bi) = sin(a)cosh(b) + i cos(a)sinh(b)
  return [Math.sin(z[0]) * Math.cosh(z[1]), Math.cos(z[0]) * Math.sinh(z[1])];
}

export function cos(z: Complex): Complex {
  // cos(a+bi) = cos(a)cosh(b) - i sin(a)sinh(b)
  return [Math.cos(z[0]) * Math.cosh(z[1]), -Math.sin(z[0]) * Math.sinh(z[1])];
}

export function abs(z: Complex): number {
  return Math.hypot(z[0], z[1]);
}

/** z^a for real exponent a, using polar form: z^a = r^a · e^(i·a·θ) */
export function pow(z: Complex, a: number): Complex {
  const r = Math.hypot(z[0], z[1]);
  if (r === 0) return [0, 0];
  const theta = Math.atan2(z[1], z[0]);
  const ra = Math.pow(r, a);
  return [ra * Math.cos(a * theta), ra * Math.sin(a * theta)];
}
