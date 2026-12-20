import * as React from "react"
import { useReducedMotion } from 'framer-motion'
import { cn } from '@/shared/lib/index'

/**
 * M3LoadingIndicator — Material 3 loading indicator, CONTAINED style,
 * ported 1:1 from the Commander's reference implementation
 * (".opencode/reference/Material 3e Loading indicator  Sample.html").
 *
 * Shapes: six polar-sampled outlines, 160 points each (samplePolarShape:
 * theta = (i / segments) * TAU, r = fn(theta), point = (cos r, sin r)):
 *   1. circle            r = 1
 *   2. 8-lobe flower     0.92 + 0.14 * cos(8 * theta)
 *   3. rounded square    roundedPolygon(4 sides, roundness 0.36)
 *   4. 5-lobe flower     0.92 + 0.22 * cos(5 * theta)
 *   5. rounded hexagon   roundedPolygon(6 sides, roundness 0.32)
 *   6. 12-lobe flower    0.92 + 0.11 * cos(12 * theta)
 *
 * Motion (reference constants, unchanged):
 *  - Morph between consecutive shapes on an underdamped spring step response
 *    (springStep, stiffness 220, damping ratio 0.58). A zeta < 1 spring
 *    overshoots past the target shape and settles back (R9.6 spring physics).
 *    One step lasts 0.65 s; shape indices cycle with modulo.
 *  - Rotation: a continuous base spin of 1.25 rad/s PLUS a 90-degree (PI/2)
 *    spring kick per shape change, where the kick runs on a second spring
 *    (stiffness 180, damping ratio 0.65).
 *
 * Contained rendering (reference): a circular container disc of radius
 * min(w, h) * 0.45 sits behind the morphing shape of radius min(w, h) * 0.26.
 * The reference's hardcoded indicator/container colors are replaced by theme
 * tokens per R9.2: the shape fills with the primary token (currentColor via
 * text-primary) and the container disc with the low-chroma dark tonal
 * surface-container token. No hardcoded colors and no elevation or filter
 * effects (R9.3).
 *
 * Under prefers-reduced-motion the indicator HOLDS its static first frame:
 * no morph, no rotation, no loop (R9.6). The indicator loops only while it is
 * mounted (loading).
 */

type Size = "sm" | "md" | "lg"

interface M3LoadingIndicatorProps {
  size?: Size
  className?: string
  /** SVG accessibility title (R2: keep copy minimal). */
  label?: string
}

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-4 w-4",
  md: "h-8 w-8",
  lg: "h-12 w-12",
}

const TAU = Math.PI * 2

// --- Reference motion constants (verbatim from the reference file) ---------
// Seconds per morph step.
const STEP_DURATION = 0.65
// Continuous base spin, rad/s.
const BASE_SPIN_SPEED = 1.25
// Rotation kick per shape change: 90 degrees.
const ROT_PER_STEP = Math.PI / 2
// Morph spring: stiffness 220, damping ratio 0.58 (< 1 gives the overshoot).
const MORPH_STIFFNESS = 220
const MORPH_DAMPING = 0.58
// Rotation-kick spring: stiffness 180, damping ratio 0.65.
const ROT_STIFFNESS = 180
const ROT_DAMPING = 0.65
// Polar sampling resolution per shape.
const SEGMENTS = 160
// Contained geometry: container disc radius and shape radius, as fractions of
// min(w, h).
const CONTAINER_RADIUS = 0.45
const SHAPE_RADIUS = 0.26

// --- Reference shape sampling ----------------------------------------------

type Pt = { x: number; y: number }
type ShapeFn = (theta: number) => number

/** Underdamped spring step response: 0 -> 1 with overshoot (reference). */
function springStep(x: number, stiffness: number, dampingRatio: number): number {
  if (x <= 0) return 0
  const w0 = Math.sqrt(stiffness)
  const zeta = dampingRatio
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    const envelope = Math.exp(-zeta * w0 * x)
    return 1 - envelope * (Math.cos(wd * x) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * x))
  }
  const envelope = Math.exp(-w0 * x)
  return 1 - envelope * (1 + w0 * x)
}

/** Samples a polar radius function into N evenly spaced points (reference). */
function samplePolarShape(fn: ShapeFn, segments = SEGMENTS): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * TAU
    const r = fn(theta)
    pts.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r })
  }
  return pts
}

/** Rounded regular polygon radius function (reference). */
function roundedPolygonFn(sides: number, roundness = 0.3): ShapeFn {
  return (theta) => {
    const sector = TAU / sides
    const local = (((theta % sector) + sector) % sector) - sector / 2
    const base = Math.cos(sector / 2) / Math.cos(local)
    return 1 - roundness + Math.min(base, 1.38) * roundness
  }
}

/** Flower-lobe radius function (reference). */
function lobeFn(lobes: number, amp = 0.18): ShapeFn {
  return (theta) => 0.92 + amp * Math.cos(lobes * theta)
}

/** Point-by-point linear interpolation between two same-length outlines. */
function lerpShapes(a: Pt[], b: Pt[], t: number): Pt[] {
  const out: Pt[] = new Array(a.length)
  for (let i = 0; i < a.length; i++) {
    out[i] = {
      x: a[i].x + (b[i].x - a[i].x) * t,
      y: a[i].y + (b[i].y - a[i].y) * t,
    }
  }
  return out
}

/** The six reference shapes, in reference order. */
const SHAPES: Pt[][] = [
  samplePolarShape(() => 1.0),
  samplePolarShape(lobeFn(8, 0.14)),
  samplePolarShape(roundedPolygonFn(4, 0.36)),
  samplePolarShape(lobeFn(5, 0.22)),
  samplePolarShape(roundedPolygonFn(6, 0.32)),
  samplePolarShape(lobeFn(12, 0.11)),
]

const TOTAL_STEPS = SHAPES.length

/** Computes the frame state for a given elapsed time (reference render math). */
function frameAt(elapsedSec: number): { d: string; rotation: number } {
  const stepFloat = elapsedSec / STEP_DURATION
  const stepIndex = Math.floor(stepFloat)
  const stepTime = elapsedSec - stepIndex * STEP_DURATION

  const idxA = stepIndex % TOTAL_STEPS
  const idxB = (stepIndex + 1) % TOTAL_STEPS

  // Spring t can overshoot > 1.0 and settle back.
  const t = springStep(stepTime, MORPH_STIFFNESS, MORPH_DAMPING)
  const morphed = lerpShapes(SHAPES[idxA], SHAPES[idxB], t)

  // Continuous rotation + spring kick on every shape change.
  const rotSpring = springStep(stepTime, ROT_STIFFNESS, ROT_DAMPING)
  const rotation = elapsedSec * BASE_SPIN_SPEED + (stepIndex + rotSpring) * ROT_PER_STEP

  return { d: pointsToPath(morphed), rotation }
}

function pointsToPath(points: Pt[]): string {
  let d = ''
  for (let i = 0; i < points.length; i++) {
    d += `${i === 0 ? 'M' : 'L'}${points[i].x.toFixed(4)} ${points[i].y.toFixed(4)}`
  }
  return `${d} Z`
}

// The static first frame (reference: elapsed 0 -> circle, no rotation).
const FIRST_FRAME = frameAt(0)
// The reference's frame time unit (canvas backing pixels = reference 112px).
const REFERENCE_UNITS = 112

function M3LoadingIndicator({ size = "md", className, label }: M3LoadingIndicatorProps) {
  const reduceMotion = useReducedMotion()
  const [d, setD] = React.useState(FIRST_FRAME.d)
  const [rotation, setRotation] = React.useState(FIRST_FRAME.rotation)

  const reduceMotionValue = reduceMotion ?? false

  // Drive the morph and rotation from a requestAnimationFrame loop reading the
  // reference timeline directly. The loop runs only while mounted (loading)
  // and not under prefers-reduced-motion, where the first frame is held.
  React.useEffect(() => {
    if (reduceMotionValue) {
      setD(FIRST_FRAME.d)
      setRotation(FIRST_FRAME.rotation)
      return
    }
    let raf = 0
    const start = performance.now()
    const loop = (now: number) => {
      const frame = frameAt((now - start) / 1000)
      setD(frame.d)
      setRotation(frame.rotation)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [reduceMotionValue])

  // The rotation is applied on an outer <div> wrapper (CSS transform), never
  // on the <svg> itself. Coordinates map the shape's unit circle into the
  // reference's canvas box (REFERENCE_UNITS = 112): the container disc radius
  // is REFERENCE_UNITS * CONTAINER_RADIUS and the shape scale is
  // REFERENCE_UNITS * SHAPE_RADIUS, exactly the reference fractions. The
  // container disc is a real SVG circle behind the morphing path.
  //
  // Colors are theme tokens only (R9.2): the shape fills with currentColor
  // resolved from the primary token (text-primary on the svg), the container
  // disc with the low-chroma dark tonal surface-container token.
  return (
    <div
      role="status"
      aria-label={label ?? 'Loading'}
      className={cn(SIZE_CLASSES[size], className)}
      style={{ transform: `rotate(${rotation}rad)` }}
    >
      <svg
        viewBox={`0 0 ${REFERENCE_UNITS} ${REFERENCE_UNITS}`}
        className="text-primary h-full w-full"
      >
        <circle
          cx={REFERENCE_UNITS / 2}
          cy={REFERENCE_UNITS / 2}
          r={REFERENCE_UNITS * CONTAINER_RADIUS}
          className="fill-surface-container-high"
        />
        <path
          d={d}
          fill="currentColor"
          transform={`translate(${REFERENCE_UNITS / 2} ${REFERENCE_UNITS / 2}) scale(${REFERENCE_UNITS * SHAPE_RADIUS})`}
        />
      </svg>
    </div>
  )
}

export { M3LoadingIndicator }
export type { M3LoadingIndicatorProps, Size as M3LoadingIndicatorSize }