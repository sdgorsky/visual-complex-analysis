import type { Complex, Probe, Viewport } from "../types";
import type { CoordinateSystem } from "./coordinateSystem";
import { drawTransformedPolyline } from "./drawGrid";

const PROBE_WIDTH = 2;
const HANDLE_RADIUS = 5;
const SAMPLES_LINE = 500;
const SAMPLES_CIRCLE = 400;
const MAX_SCREEN_DIST = 2000;
const ANIM_DOT_RADIUS = 6;
const ANIM_PERIOD_MS = 4000;

/** Check if a point is inside the viewport. */
function inViewport(p: Complex, v: Viewport): boolean {
  return p[0] >= v.reMin && p[0] <= v.reMax && p[1] >= v.imMin && p[1] <= v.imMax;
}

/**
 * Compute the parameter range [tMin, tMax] where the line
 * center + t*(cos, sin) intersects the viewport rectangle.
 * Returns null if the line misses the viewport entirely.
 */
function clipLineRange(
  center: Complex, angle: number, viewport: Viewport
): { tMin: number; tMax: number } | null {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let tMin = -1e9;
  let tMax = 1e9;

  if (Math.abs(cos) > 1e-12) {
    const t1 = (viewport.reMin - center[0]) / cos;
    const t2 = (viewport.reMax - center[0]) / cos;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  } else if (center[0] < viewport.reMin || center[0] > viewport.reMax) {
    return null;
  }

  if (Math.abs(sin) > 1e-12) {
    const t1 = (viewport.imMin - center[1]) / sin;
    const t2 = (viewport.imMax - center[1]) / sin;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  } else if (center[1] < viewport.imMin || center[1] > viewport.imMax) {
    return null;
  }

  if (tMin >= tMax) return null;
  return { tMin, tMax };
}

/** Generate sample points for a line probe, clipped to the viewport. */
function sampleLine(probe: { center: Complex; angle: number }, viewport: Viewport): Complex[] {
  const range = clipLineRange(probe.center, probe.angle, viewport);
  if (!range) return [];
  const cos = Math.cos(probe.angle);
  const sin = Math.sin(probe.angle);
  const points: Complex[] = [];
  for (let i = 0; i <= SAMPLES_LINE; i++) {
    const t = range.tMin + (range.tMax - range.tMin) * i / SAMPLES_LINE;
    points.push([probe.center[0] + t * cos, probe.center[1] + t * sin]);
  }
  return points;
}

/** Get the complex position of the animated point on a line at parameter t (0..1). */
function linePointAt(probe: { center: Complex; angle: number }, t: number, viewport: Viewport): Complex {
  const range = clipLineRange(probe.center, probe.angle, viewport);
  if (!range) return [NaN, NaN];
  const s = range.tMin + (range.tMax - range.tMin) * t;
  return [
    probe.center[0] + s * Math.cos(probe.angle),
    probe.center[1] + s * Math.sin(probe.angle),
  ];
}

/** Get the complex position of the animated point on a circle at parameter t (0..1). */
function circlePointAt(probe: { center: Complex; radius: number }, t: number): Complex {
  const theta = 2 * Math.PI * t;
  return [
    probe.center[0] + probe.radius * Math.cos(theta),
    probe.center[1] + probe.radius * Math.sin(theta),
  ];
}

/**
 * Generate sample points around a circle probe.
 * Points outside the viewport are replaced with NaN so the drawing code
 * lifts the pen, and only the visible arcs are rendered / transformed.
 */
function sampleCircle(probe: { center: Complex; radius: number }, viewport: Viewport): Complex[] {
  const points: Complex[] = [];
  for (let i = 0; i <= SAMPLES_CIRCLE; i++) {
    const theta = (2 * Math.PI * i) / SAMPLES_CIRCLE;
    const p: Complex = [
      probe.center[0] + probe.radius * Math.cos(theta),
      probe.center[1] + probe.radius * Math.sin(theta),
    ];
    points.push(inViewport(p, viewport) ? p : [NaN, NaN]);
  }
  return points;
}

/** Draw a polyline from pre-computed screen points (for untransformed rendering). */
function drawPolylineFromScreen(
  ctx: CanvasRenderingContext2D,
  screenPoints: [number, number][],
  color: string,
  lineWidth: number
): void {
  if (screenPoints.length < 2) return;

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  let prev = screenPoints[0];
  let penDown = isFinite(prev[0]) && isFinite(prev[1]);

  if (penDown) {
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
  }

  for (let i = 1; i < screenPoints.length; i++) {
    const cur = screenPoints[i];
    const finite = isFinite(cur[0]) && isFinite(cur[1]);

    if (!finite) {
      if (penDown) ctx.stroke();
      penDown = false;
      prev = cur;
      continue;
    }

    const dx = cur[0] - prev[0];
    const dy = cur[1] - prev[1];
    if (Math.sqrt(dx * dx + dy * dy) > MAX_SCREEN_DIST) {
      if (penDown) ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cur[0], cur[1]);
      penDown = true;
    } else if (!penDown) {
      ctx.beginPath();
      ctx.moveTo(cur[0], cur[1]);
      penDown = true;
    } else {
      ctx.lineTo(cur[0], cur[1]);
    }
    prev = cur;
  }
  if (penDown) ctx.stroke();
}

/** Draw a center handle (small filled circle). */
function drawHandle(
  ctx: CanvasRenderingContext2D,
  screenPos: [number, number],
  color: string,
  focused: boolean
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(screenPos[0], screenPos[1], focused ? HANDLE_RADIUS + 1 : HANDLE_RADIUS, 0, 2 * Math.PI);
  ctx.fill();

  if (focused) {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** Draw an animated dot with a white glow. */
function drawAnimDot(
  ctx: CanvasRenderingContext2D,
  screenPos: [number, number],
  color: string
): void {
  if (!isFinite(screenPos[0]) || !isFinite(screenPos[1])) return;

  // Glow
  ctx.beginPath();
  ctx.arc(screenPos[0], screenPos[1], ANIM_DOT_RADIUS + 3, 0, 2 * Math.PI);
  ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
  ctx.fill();

  // Main dot
  ctx.beginPath();
  ctx.arc(screenPos[0], screenPos[1], ANIM_DOT_RADIUS, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff";
  ctx.fill();

  // Inner color
  ctx.beginPath();
  ctx.arc(screenPos[0], screenPos[1], ANIM_DOT_RADIUS - 2, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Get animation parameter t (0..1) from current time. */
function animT(): number {
  return (performance.now() % ANIM_PERIOD_MS) / ANIM_PERIOD_MS;
}

/** Draw all probes on the input (z) plane. */
export function drawInputProbes(
  ctx: CanvasRenderingContext2D,
  coordSys: CoordinateSystem,
  probes: Probe[],
  focusedId: string | null,
  animatingIds: ReadonlySet<string>
): void {
  const t = animT();

  for (const probe of probes) {
    const points =
      probe.type === "line"
        ? sampleLine(probe, coordSys.viewport)
        : sampleCircle(probe, coordSys.viewport);

    const screenPoints = points.map((p) => coordSys.toScreen(p));
    drawPolylineFromScreen(ctx, screenPoints, probe.color, PROBE_WIDTH);
    drawHandle(ctx, coordSys.toScreen(probe.center), probe.color, probe.id === focusedId);

    if (animatingIds.has(probe.id)) {
      const pos =
        probe.type === "line"
          ? linePointAt(probe, t, coordSys.viewport)
          : circlePointAt(probe, t);
      drawAnimDot(ctx, coordSys.toScreen(pos), probe.color);
    }
  }
}

/** Draw all probes on the transformed f(z) plane. */
export function drawTransformedProbes(
  ctx: CanvasRenderingContext2D,
  coordSys: CoordinateSystem,
  probes: Probe[],
  focusedId: string | null,
  animatingIds: ReadonlySet<string>,
  transformFn: (z: Complex) => Complex
): void {
  const t = animT();

  for (const probe of probes) {
    const points =
      probe.type === "line"
        ? sampleLine(probe, coordSys.viewport)
        : sampleCircle(probe, coordSys.viewport);

    // Use adaptive discontinuity detection for transformed probes
    const transformedPoints = points.map(transformFn);
    drawTransformedPolyline(ctx, transformedPoints, coordSys.toScreen, probe.color, PROBE_WIDTH);

    const transformedCenter = transformFn(probe.center);
    drawHandle(ctx, coordSys.toScreen(transformedCenter), probe.color, probe.id === focusedId);

    if (animatingIds.has(probe.id)) {
      const pos =
        probe.type === "line"
          ? linePointAt(probe, t, coordSys.viewport)
          : circlePointAt(probe, t);
      const transformedPos = transformFn(pos);
      drawAnimDot(ctx, coordSys.toScreen(transformedPos), probe.color);
    }
  }
}
