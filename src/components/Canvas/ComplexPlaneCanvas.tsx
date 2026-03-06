import { useCallback, useRef } from 'react'
import type {
  Complex,
  ComplexFunctionDef,
  Viewport,
  GridConfig,
  Probe,
  GridCoordType,
  GridStyleType,
} from '../../types'
import { useCanvasRenderer } from './useCanvasRenderer'
import { drawInputGrid, drawTransformedGrid } from '../../rendering/drawGrid'
import { createCoordinateSystem } from '../../rendering/coordinateSystem'
import { Math as MathDisplay } from '../Math'
import styles from './ComplexPlaneCanvas.module.css'

const DEFAULT_VIEWPORT: Viewport = {
  reMin: -3,
  reMax: 3,
  imMin: -3,
  imMax: 3,
}

const DEFAULT_GRID_CONFIG: GridConfig = {
  linesPerAxis: 21,
  samplesPerLine: 400,
}

const HIT_RADIUS_PX = 10

interface Props {
  activeFn: ComplexFunctionDef
  probes: Probe[]
  focusedProbeId: string | null
  animatingProbeIds: ReadonlySet<string>
  gridCoord: GridCoordType
  gridStyle: GridStyleType
  onProbeFocus: (id: string | null) => void
  onProbeUpdate: (id: string, patch: Partial<Probe>) => void
}

type DragMode =
  | { kind: 'move'; probeId: string; offsetRe: number; offsetIm: number }
  | { kind: 'rotate'; probeId: string }
  | { kind: 'resize'; probeId: string }

export function ComplexPlaneCanvas({
  activeFn,
  probes,
  focusedProbeId,
  animatingProbeIds,
  gridCoord,
  gridStyle,
  onProbeFocus,
  onProbeUpdate,
}: Props) {
  const isAnimating = animatingProbeIds.size > 0
  const dragRef = useRef<DragMode | null>(null)

  const onDrawInput = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      drawInputGrid({
        ctx,
        width,
        height,
        viewport: DEFAULT_VIEWPORT,
        gridConfig: DEFAULT_GRID_CONFIG,
        gridCoord,
        gridStyle,
        probes,
        focusedProbeId,
        animatingProbeIds,
      })
    },
    [probes, focusedProbeId, animatingProbeIds, gridCoord, gridStyle],
  )

  const onDrawTransformed = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      drawTransformedGrid({
        ctx,
        width,
        height,
        viewport: DEFAULT_VIEWPORT,
        gridConfig: DEFAULT_GRID_CONFIG,
        gridCoord,
        gridStyle,
        transformFn: activeFn.fn,
        probes,
        focusedProbeId,
        animatingProbeIds,
      })
    },
    [activeFn.fn, probes, focusedProbeId, animatingProbeIds, gridCoord, gridStyle],
  )

  const { canvasRef: inputCanvasRef } = useCanvasRenderer({
    onDraw: onDrawInput,
    animate: isAnimating,
  })
  const { canvasRef: transformedCanvasRef } = useCanvasRenderer({
    onDraw: onDrawTransformed,
    animate: isAnimating,
  })

  const getComplexPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>): Complex => {
    const canvas = e.currentTarget
    const rect = canvas.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    const coordSys = createCoordinateSystem(DEFAULT_VIEWPORT, rect.width, rect.height)
    return coordSys.toComplex(sx, sy)
  }, [])

  const getScreenPos = useCallback((z: Complex, canvas: HTMLCanvasElement): [number, number] => {
    const rect = canvas.getBoundingClientRect()
    const coordSys = createCoordinateSystem(DEFAULT_VIEWPORT, rect.width, rect.height)
    return coordSys.toScreen(z)
  }, [])

  const distPx = useCallback(
    (z: Complex, canvas: HTMLCanvasElement, sx: number, sy: number): number => {
      const sp = getScreenPos(z, canvas)
      const dx = sp[0] - sx
      const dy = sp[1] - sy
      return Math.sqrt(dx * dx + dy * dy)
    },
    [getScreenPos],
  )

  /** Distance from a screen point to the nearest point on a line probe (in pixels). */
  const distToLinePx = useCallback(
    (
      probe: Probe & { type: 'line' },
      canvas: HTMLCanvasElement,
      sx: number,
      sy: number,
    ): number => {
      const center = getScreenPos(probe.center, canvas)
      const dx = sx - center[0]
      const dy = sy - center[1]
      const cos = Math.cos(probe.angle)
      // canvas y is flipped relative to math y
      const sin = -Math.sin(probe.angle)
      const perp = Math.abs(dx * sin - dy * cos)
      return perp
    },
    [getScreenPos],
  )

  /** Distance from a screen point to the circumference of a circle probe (in pixels). */
  const distToCircleEdgePx = useCallback(
    (
      probe: Probe & { type: 'circle' },
      canvas: HTMLCanvasElement,
      sx: number,
      sy: number,
    ): number => {
      const center = getScreenPos(probe.center, canvas)
      const rect = canvas.getBoundingClientRect()
      const coordSys = createCoordinateSystem(DEFAULT_VIEWPORT, rect.width, rect.height)
      const edgePoint: Complex = [probe.center[0] + probe.radius, probe.center[1]]
      const edgeScreen = coordSys.toScreen(edgePoint)
      const radiusPx = edgeScreen[0] - center[0]
      const dx = sx - center[0]
      const dy = sy - center[1]
      const distFromCenter = Math.sqrt(dx * dx + dy * dy)
      return Math.abs(distFromCenter - radiusPx)
    },
    [getScreenPos],
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = e.currentTarget
      const rect = canvas.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const z = getComplexPos(e)

      // Check probes for hit: first check centers (move), then line body (rotate) or circle edge (resize)
      for (const probe of probes) {
        const centerDist = distPx(probe.center, canvas, sx, sy)
        if (centerDist < HIT_RADIUS_PX) {
          onProbeFocus(probe.id)
          dragRef.current = {
            kind: 'move',
            probeId: probe.id,
            offsetRe: probe.center[0] - z[0],
            offsetIm: probe.center[1] - z[1],
          }
          return
        }
      }

      for (const probe of probes) {
        if (probe.type === 'line') {
          const lineDist = distToLinePx(probe, canvas, sx, sy)
          if (lineDist < HIT_RADIUS_PX) {
            onProbeFocus(probe.id)
            dragRef.current = { kind: 'rotate', probeId: probe.id }
            return
          }
        } else {
          const edgeDist = distToCircleEdgePx(probe, canvas, sx, sy)
          if (edgeDist < HIT_RADIUS_PX) {
            onProbeFocus(probe.id)
            dragRef.current = { kind: 'resize', probeId: probe.id }
            return
          }
        }
      }
    },
    [probes, getComplexPos, distPx, distToLinePx, distToCircleEdgePx, onProbeFocus],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current
      if (!drag) return

      const z = getComplexPos(e)
      const probe = probes.find((p) => p.id === drag.probeId)
      if (!probe) return

      if (drag.kind === 'move') {
        onProbeUpdate(probe.id, {
          center: [z[0] + drag.offsetRe, z[1] + drag.offsetIm],
        } as Partial<Probe>)
      } else if (drag.kind === 'rotate' && probe.type === 'line') {
        const angle = Math.atan2(z[1] - probe.center[1], z[0] - probe.center[0])
        onProbeUpdate(probe.id, { angle } as Partial<Probe>)
      } else if (drag.kind === 'resize' && probe.type === 'circle') {
        const dx = z[0] - probe.center[0]
        const dy = z[1] - probe.center[1]
        const radius = Math.max(0.01, Math.sqrt(dx * dx + dy * dy))
        onProbeUpdate(probe.id, { radius } as Partial<Probe>)
      }
    },
    [probes, getComplexPos, onProbeUpdate],
  )

  const handleMouseUp = useCallback(() => {
    dragRef.current = null
  }, [])

  return (
    <div className={styles.container}>
      <div className={styles.panel}>
        <span className={styles.title}>z</span>
        <canvas
          ref={inputCanvasRef}
          className={styles.canvas}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>
      <div className={styles.panel}>
        <span className={styles.title}>
          f(z) = <MathDisplay latex={activeFn.latex} />
        </span>
        <canvas ref={transformedCanvasRef} className={styles.canvas} />
      </div>
    </div>
  )
}
