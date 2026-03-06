import type { Complex, Viewport, GridConfig, Probe, GridCoordType, GridStyleType } from '../types'
import { generateGrid, generatePolarGrid } from '../math/grid'
import { createCoordinateSystem } from './coordinateSystem'
import { verticalColor, horizontalColor } from './colors'
import { drawInputProbes, drawTransformedProbes } from './drawProbes'

const LINE_WIDTH = 1.5
const AXIS_COLOR = 'rgba(255, 255, 255, 0.25)'
const AXIS_WIDTH = 1
const MAX_SCREEN_DIST = 2000
const UNIFORM_COLOR = 'rgba(180, 180, 200, 0.45)'
const UNIFORM_DASH = [6, 4]

// Local second-difference discontinuity detection: at each step, compare the
// change in the step vector (screen-space "acceleration") against the smaller
// of the two neighboring steps. A sudden spike in acceleration relative to the
// local step size signals a branch cut or other discontinuity.
const DISCONTINUITY_FACTOR = 10
const MIN_BREAK_DIST = 4

interface BaseDrawOptions {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  viewport: Viewport
  gridConfig: GridConfig
  gridCoord?: GridCoordType
  gridStyle?: GridStyleType
  probes?: Probe[]
  focusedProbeId?: string | null
  animatingProbeIds?: ReadonlySet<string>
}

interface TransformedDrawOptions extends BaseDrawOptions {
  transformFn: (z: Complex) => Complex
}

const EMPTY_SET: ReadonlySet<string> = new Set()

export function drawInputGrid(opts: BaseDrawOptions): void {
  const {
    ctx,
    width,
    height,
    viewport,
    gridConfig,
    gridCoord = 'cartesian',
    gridStyle = 'gradient',
    probes,
    focusedProbeId,
    animatingProbeIds,
  } = opts

  ctx.clearRect(0, 0, width, height)

  const coordSys = createCoordinateSystem(viewport, width, height)
  const grid =
    gridCoord === 'polar'
      ? generatePolarGrid(viewport, gridConfig)
      : generateGrid(viewport, gridConfig)

  drawAxes(ctx, coordSys.toScreen([0, 0]), width, height)

  for (const line of grid) {
    const isFirst = line.direction === 'vertical'
    const color =
      gridStyle === 'uniform'
        ? UNIFORM_COLOR
        : isFirst
          ? verticalColor(line.t)
          : horizontalColor(line.t)
    const dash = gridStyle === 'uniform' && !isFirst ? UNIFORM_DASH : []
    drawPolyline(ctx, line.points, coordSys.toScreen, color, LINE_WIDTH, dash)
  }

  if (probes && probes.length > 0) {
    drawInputProbes(ctx, coordSys, probes, focusedProbeId ?? null, animatingProbeIds ?? EMPTY_SET)
  }
}

export function drawTransformedGrid(opts: TransformedDrawOptions): void {
  const {
    ctx,
    width,
    height,
    viewport,
    gridConfig,
    transformFn,
    gridCoord = 'cartesian',
    gridStyle = 'gradient',
    probes,
    focusedProbeId,
    animatingProbeIds,
  } = opts

  ctx.clearRect(0, 0, width, height)

  const coordSys = createCoordinateSystem(viewport, width, height)
  const grid =
    gridCoord === 'polar'
      ? generatePolarGrid(viewport, gridConfig)
      : generateGrid(viewport, gridConfig)

  drawAxes(ctx, coordSys.toScreen([0, 0]), width, height)

  for (const line of grid) {
    const transformedPoints = line.points.map(transformFn)
    const isFirst = line.direction === 'vertical'
    const color =
      gridStyle === 'uniform'
        ? UNIFORM_COLOR
        : isFirst
          ? verticalColor(line.t)
          : horizontalColor(line.t)
    const dash = gridStyle === 'uniform' && !isFirst ? UNIFORM_DASH : []
    drawTransformedPolyline(ctx, transformedPoints, coordSys.toScreen, color, LINE_WIDTH, dash)
  }

  if (probes && probes.length > 0) {
    drawTransformedProbes(
      ctx,
      coordSys,
      probes,
      focusedProbeId ?? null,
      animatingProbeIds ?? EMPTY_SET,
      transformFn,
    )
  }
}

function drawAxes(
  ctx: CanvasRenderingContext2D,
  origin: [number, number],
  width: number,
  height: number,
): void {
  ctx.strokeStyle = AXIS_COLOR
  ctx.lineWidth = AXIS_WIDTH

  ctx.beginPath()
  ctx.moveTo(0, origin[1])
  ctx.lineTo(width, origin[1])
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(origin[0], 0)
  ctx.lineTo(origin[0], height)
  ctx.stroke()
}

// ---------------------------------------------------------------------------
// Untransformed polyline drawing — uses fixed MAX_SCREEN_DIST (no branch cuts
// in the input domain, so a generous threshold is fine).
// ---------------------------------------------------------------------------

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  points: Complex[],
  toScreen: (z: Complex) => [number, number],
  color: string,
  lineWidth: number,
  dash: number[] = [],
): void {
  if (points.length < 2) return

  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.setLineDash(dash)

  let prev = toScreen(points[0])
  let penDown = isFinitePoint(prev)

  if (penDown) {
    ctx.beginPath()
    ctx.moveTo(prev[0], prev[1])
  }

  for (let i = 1; i < points.length; i++) {
    const cur = toScreen(points[i])
    const finite = isFinitePoint(cur)

    if (!finite) {
      if (penDown) ctx.stroke()
      penDown = false
      prev = cur
      continue
    }

    const dx = cur[0] - prev[0]
    const dy = cur[1] - prev[1]
    if (Math.sqrt(dx * dx + dy * dy) > MAX_SCREEN_DIST) {
      if (penDown) ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cur[0], cur[1])
      penDown = true
    } else if (!penDown) {
      ctx.beginPath()
      ctx.moveTo(cur[0], cur[1])
      penDown = true
    } else {
      ctx.lineTo(cur[0], cur[1])
    }

    prev = cur
  }

  if (penDown) ctx.stroke()
  ctx.setLineDash([])
}

// ---------------------------------------------------------------------------
// Transformed polyline drawing — uses local second-difference discontinuity
// detection to handle branch cuts, singularities, etc. regardless of the
// function or input geometry.
//
// Single-pass approach: for each consecutive pair of screen-space steps
// (dz1, dz2), compute |dz2 - dz1| (the "acceleration"). If it exceeds
// DISCONTINUITY_FACTOR * min(|dz1|, |dz2|) + MIN_BREAK_DIST, the curve
// has a discontinuity and the stroke is broken.
//
// Why this works:
//   - Smooth high-stretch regions (e.g. e^z): steps grow gradually, so the
//     second difference is small relative to the step sizes.
//   - Branch cuts: one step jumps wildly while its neighbor is normal,
//     producing a huge second difference relative to the smaller step.
//   - Near poles: steps grow but in a consistent direction, so the second
//     difference stays proportional and below the threshold.
// ---------------------------------------------------------------------------

export function drawTransformedPolyline(
  ctx: CanvasRenderingContext2D,
  points: Complex[],
  toScreen: (z: Complex) => [number, number],
  color: string,
  lineWidth: number,
  dash: number[] = [],
): void {
  if (points.length < 2) return

  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.setLineDash(dash)

  let prev = toScreen(points[0])
  let penDown = isFinitePoint(prev)

  // Previous step vector for second-difference check
  let prevDx = 0
  let prevDy = 0
  let hasPrevStep = false

  if (penDown) {
    ctx.beginPath()
    ctx.moveTo(prev[0], prev[1])
  }

  for (let i = 1; i < points.length; i++) {
    const cur = toScreen(points[i])
    const finite = isFinitePoint(cur)

    if (!finite) {
      if (penDown) ctx.stroke()
      penDown = false
      hasPrevStep = false
      prev = cur
      continue
    }

    const dx = cur[0] - prev[0]
    const dy = cur[1] - prev[1]
    const dist = Math.sqrt(dx * dx + dy * dy)

    // Hard ceiling for extreme cases (e.g. near poles mapping to infinity)
    if (dist > MAX_SCREEN_DIST) {
      if (penDown) ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cur[0], cur[1])
      penDown = true
      hasPrevStep = false
      prev = cur
      continue
    }

    // Local second-difference check: compare current step to previous step
    if (hasPrevStep) {
      const ddx = dx - prevDx
      const ddy = dy - prevDy
      const secondDiff = Math.sqrt(ddx * ddx + ddy * ddy)
      const prevDist = Math.sqrt(prevDx * prevDx + prevDy * prevDy)
      const minStep = Math.min(prevDist, dist)

      if (secondDiff > DISCONTINUITY_FACTOR * minStep + MIN_BREAK_DIST) {
        if (penDown) ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(cur[0], cur[1])
        penDown = true
        hasPrevStep = false
        prev = cur
        continue
      }
    }

    if (!penDown) {
      ctx.beginPath()
      ctx.moveTo(cur[0], cur[1])
      penDown = true
    } else {
      ctx.lineTo(cur[0], cur[1])
    }

    prevDx = dx
    prevDy = dy
    hasPrevStep = true
    prev = cur
  }

  if (penDown) ctx.stroke()
  ctx.setLineDash([])
}

function isFinitePoint(p: [number, number]): boolean {
  return Number.isFinite(p[0]) && Number.isFinite(p[1])
}
