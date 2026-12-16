import * as React from "react"
import { motion, useMotionValue, useReducedMotion, animate } from 'framer-motion'
import { cn } from '@/shared/lib/index'

/**
 * M3LoadingIndicator — official Material 3 Expressive indeterminate loading
 * indicator.
 *
 * The single shape morphs through the seven official M3 organic shapes
 * (SoftBurst, Cookie9Sided, Pentagon, Pill, Sunny, Cookie4Sided, Oval) from
 * androidx.compose.material3.LoadingIndicatorDefaults.IndeterminateIndicatorPolygons.
 *
 * The seven shapes are rendered as closed SVG paths derived from the androidx
 * MaterialShapes.kt polygon builders (customPolygon / doRepeat / star / circle),
 * normalized to a unit box. They are NOT border-radius blobs and are not
 * invented. For spring-driven morphing each official polygon is resampled to an
 * equal number of evenly spaced perimeter points so the shape interpolates
 * cleanly.
 *
 * Motion follows R9.6 / M3 Expressive:
 *  - the shape morph runs as a continuous uniform linear path-interpolation
 *    loop so the shape keeps morphing smoothly with no settle, pause or reset
 *    at cycle boundaries (a spring always decelerates to rest, which would jerk
 *    at each boundary; the even continuous morph is the M3 indeterminate
 *    character);
 *  - a subtle scale pulse rides on a Compose-style spring (an effects spring
 *    for a property change, per R9.6) giving the indicator its alive feel while
 *    loading;
 *  - the whole indicator rotates uniformly (linear) at one turn per ~4666ms
 *    (the official GlobalRotationDuration per container cycle);
 *  - under prefers-reduced-motion the indicator HOLDS its first frame (static,
 *    no morph, no rotation, no pulse);
 *  - the indicator loops only while it is mounted (loading).
 *
 * Color comes from the primary theme token via currentColor.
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

// One official turn of the whole indicator, in milliseconds
// (androidx GlobalRotationDuration, 4666ms per container cycle).
const ROTATION_MS = 4666

// Spring parameters for the scale pulse. The shape morph runs as a uniform
// continuous linear loop (a spring always decelerates to rest at its target,
// which would jerk at each cycle boundary), so the spring drives the subtle
// M3 Expressive scale pulse instead — an effects spring for a property change
// (R9.6). Tuned for a gentle, readable breathe with light overshoot.
const SPRING_STIFFNESS = 120
const SPRING_DAMPING = 12

// Morph loop duration: one full pass through the seven shapes, in seconds.
// A uniform linear tween gives an even, continuous morph with no per-boundary
// settle or reset (the modulo listener makes the 7→0 wrap seamless).
const MORPH_MS = 2600

// ---------------------------------------------------------------------------
// The seven official M3 shape paths.
//
// Each entry is the official polygon from androidx MaterialShapes.kt, resampled
// to N equally spaced points along its perimeter so consecutive shapes
// interpolate point-by-point during the morph. Points are normalized to a unit
// box (0..1). The resampling only re-parameterizes the official path; it does
// not change the shape.
// ---------------------------------------------------------------------------
const SAMPLE = 40

const SHAPE_POINTS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  // SoftBurst — official androidx customPolygon(
  //   [PointNRound(Offset(0.193,0.277), CornerRounding(0.053)),
  //    PointNRound(Offset(0.176,0.055), CornerRounding(0.053))], reps=10)
  // → 20-vertex rounded polygon, resampled to 40 arc-length-uniform points.
  [[0.1814,0.2686],[0.1871,0.1796],[0.2059,0.0956],[0.2918,0.1038],[0.3782,0.1255],[0.4352,0.0569],[0.4998,0.0000],[0.5644,0.0571],[0.6216,0.1255],[0.7080,0.1034],[0.7937,0.0954],[0.8125,0.1795],[0.8185,0.2685],[0.9014,0.3014],[0.9755,0.3453],[0.9412,0.4244],[0.8938,0.4999],[0.9415,0.5753],[0.9756,0.6543],[0.9013,0.6981],[0.8186,0.7314],[0.8129,0.8204],[0.7940,0.9044],[0.7082,0.8962],[0.6218,0.8745],[0.5648,0.9431],[0.5002,1.0000],[0.4356,0.9429],[0.3784,0.8745],[0.2920,0.8966],[0.2063,0.9046],[0.1875,0.8205],[0.1815,0.7315],[0.0986,0.6986],[0.0245,0.6547],[0.0588,0.5756],[0.1062,0.5001],[0.0585,0.4247],[0.0244,0.3457],[0.0987,0.3019]],
  // Cookie9Sided — official androidx RoundedPolygon.star(9, innerRadius=0.8,
  // rounding=0.5).transformed(rotateNeg90) → 18-vertex rounded star rotated -90°.
  [[0.5000,0.0052],[0.5763,0.0249],[0.6414,0.0704],[0.7185,0.0867],[0.7954,0.1039],[0.8543,0.1562],[0.8808,0.2305],[0.9143,0.3018],[0.9703,0.3581],[0.9989,0.4315],[0.9883,0.5096],[0.9557,0.5819],[0.9569,0.6608],[0.9489,0.7391],[0.9039,0.8038],[0.8337,0.8402],[0.7719,0.8892],[0.7254,0.9534],[0.6559,0.9904],[0.5771,0.9891],[0.5000,0.9714],[0.4229,0.9891],[0.3441,0.9904],[0.2746,0.9534],[0.2281,0.8892],[0.1663,0.8402],[0.0961,0.8038],[0.0511,0.7391],[0.0431,0.6608],[0.0443,0.5819],[0.0117,0.5096],[0.0011,0.4315],[0.0297,0.3581],[0.0857,0.3018],[0.1192,0.2305],[0.1457,0.1562],[0.2046,0.1039],[0.2815,0.0867],[0.3586,0.0704],[0.4237,0.0249]],
  // Pentagon — official androidx customPolygon(
  //   [PointNRound(Offset(0.500,-0.009), r0.172),
  //    PointNRound(Offset(1.030,0.365), r0.164),
  //    PointNRound(Offset(0.828,0.970), r0.169)], reps=1, mirroring=true)
  // → 5-vertex rounded pentagon.
  [[0.5000,0.0296],[0.5741,0.0464],[0.6380,0.0885],[0.7007,0.1327],[0.7633,0.1769],[0.8259,0.2210],[0.8885,0.2652],[0.9499,0.3109],[0.9908,0.3749],[0.9986,0.4504],[0.9772,0.5239],[0.9529,0.5966],[0.9286,0.6693],[0.9044,0.7420],[0.8801,0.8147],[0.8526,0.8860],[0.8008,0.9415],[0.7298,0.9688],[0.6533,0.9704],[0.5766,0.9704],[0.5000,0.9704],[0.4234,0.9704],[0.3467,0.9704],[0.2702,0.9688],[0.1992,0.9415],[0.1474,0.8860],[0.1199,0.8147],[0.0956,0.7420],[0.0714,0.6693],[0.0471,0.5966],[0.0228,0.5239],[0.0014,0.4504],[0.0092,0.3749],[0.0501,0.3109],[0.1115,0.2652],[0.1741,0.2210],[0.2367,0.1769],[0.2993,0.1327],[0.3620,0.0885],[0.4259,0.0464]],
  // Pill — official androidx customPolygon(
  //   [PointNRound(Offset(0.961,0.039), r0.426),
  //    PointNRound(Offset(1.001,0.428)),
  //    PointNRound(Offset(1.000,0.609), r1.0)], reps=2, mirroring=true)
  // → 10-vertex rounded pill.
  [[0.8732,0.1268],[0.9226,0.1861],[0.9605,0.2534],[0.9855,0.3264],[0.9974,0.4026],[0.9967,0.4797],[0.9805,0.5551],[0.9514,0.6266],[0.9102,0.6919],[0.8585,0.7492],[0.8039,0.8039],[0.7492,0.8585],[0.6919,0.9102],[0.6266,0.9514],[0.5551,0.9805],[0.4797,0.9967],[0.4026,0.9974],[0.3264,0.9855],[0.2534,0.9604],[0.1861,0.9226],[0.1268,0.8732],[0.0774,0.8139],[0.0396,0.7466],[0.0145,0.6736],[0.0026,0.5974],[0.0033,0.5203],[0.0195,0.4449],[0.0486,0.3734],[0.0898,0.3081],[0.1415,0.2508],[0.1961,0.1961],[0.2508,0.1415],[0.3081,0.0898],[0.3734,0.0486],[0.4449,0.0195],[0.5203,0.0033],[0.5974,0.0026],[0.6736,0.0145],[0.7466,0.0395],[0.8139,0.0774]],
  // Sunny — official androidx RoundedPolygon.star(8, innerRadius=0.8,
  // rounding=0.15) → 16-vertex rounded star.
  [[1.0000,0.5000],[0.9657,0.5693],[0.9141,0.6298],[0.8846,0.7011],[0.8783,0.7803],[0.8536,0.8536],[0.7803,0.8783],[0.7011,0.8846],[0.6298,0.9141],[0.5693,0.9657],[0.5000,1.0000],[0.4307,0.9657],[0.3702,0.9141],[0.2989,0.8846],[0.2197,0.8783],[0.1464,0.8536],[0.1217,0.7803],[0.1154,0.7011],[0.0859,0.6298],[0.0343,0.5693],[0.0000,0.5000],[0.0343,0.4307],[0.0859,0.3702],[0.1154,0.2989],[0.1217,0.2197],[0.1464,0.1464],[0.2197,0.1217],[0.2989,0.1154],[0.3702,0.0859],[0.4307,0.0343],[0.5000,0.0000],[0.5693,0.0343],[0.6298,0.0859],[0.7011,0.1154],[0.7803,0.1217],[0.8536,0.1464],[0.8783,0.2197],[0.8846,0.2989],[0.9141,0.3702],[0.9657,0.4307]],
  // Cookie4Sided — official androidx customPolygon(
  //   [PointNRound(Offset(1.237,1.236), r0.258),
  //    PointNRound(Offset(0.500,0.918), r0.233)], 4)
  // → 8-vertex rounded "cookie" (4-fold rounded polygon).
  [[0.9238,0.9233],[0.8500,0.9755],[0.7628,0.9990],[0.6730,0.9900],[0.5888,0.9563],[0.5003,0.9388],[0.4118,0.9562],[0.3276,0.9901],[0.2378,0.9992],[0.1505,0.9758],[0.0767,0.9238],[0.0245,0.8500],[0.0010,0.7629],[0.0100,0.6730],[0.0437,0.5888],[0.0612,0.5003],[0.0438,0.4118],[0.0099,0.3276],[0.0008,0.2378],[0.0242,0.1505],[0.0762,0.0767],[0.1500,0.0245],[0.2371,0.0010],[0.3270,0.0100],[0.4112,0.0437],[0.4997,0.0612],[0.5882,0.0438],[0.6724,0.0099],[0.7622,0.0008],[0.8494,0.0242],[0.9233,0.0762],[0.9754,0.1500],[0.9989,0.2372],[0.9900,0.3270],[0.9562,0.4112],[0.9387,0.4997],[0.9562,0.5882],[0.9901,0.6724],[0.9992,0.7622],[0.9758,0.8495]],
  // Oval — official androidx RoundedPolygon.circle()
  // .transformed(scale(1, 0.64)).transformed(rotateNeg45)
  // → 8-vertex circle scaled 0.64 on Y, rotated -45°.
  [[0.9211,0.0789],[0.9666,0.1414],[0.9923,0.2144],[1.0000,0.2915],[0.9931,0.3688],[0.9746,0.4441],[0.9468,0.5166],[0.9114,0.5857],[0.8696,0.6510],[0.8221,0.7124],[0.7695,0.7695],[0.7124,0.8221],[0.6510,0.8696],[0.5857,0.9114],[0.5166,0.9468],[0.4441,0.9746],[0.3688,0.9931],[0.2915,1.0000],[0.2144,0.9923],[0.1414,0.9666],[0.0789,0.9211],[0.0334,0.8586],[0.0077,0.7856],[0.0000,0.7085],[0.0069,0.6312],[0.0254,0.5559],[0.0532,0.4834],[0.0886,0.4143],[0.1304,0.3490],[0.1779,0.2876],[0.2305,0.2305],[0.2876,0.1779],[0.3490,0.1304],[0.4143,0.0886],[0.4834,0.0532],[0.5559,0.0254],[0.6312,0.0069],[0.7085,0.0000],[0.7856,0.0077],[0.8586,0.0334]],
] as const

function pointsToPath(points: ReadonlyArray<[number, number]>): string {
  return points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(4)} ${y.toFixed(4)}`)
    .join(' ') + ' Z'
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function morphPath(from: ReadonlyArray<[number, number]>, to: ReadonlyArray<[number, number]>, t: number): string {
  const pts: [number, number][] = []
  for (let i = 0; i < SAMPLE; i++) {
    pts.push([lerp(from[i][0], to[i][0], t), lerp(from[i][1], to[i][1], t)])
  }
  return pointsToPath(pts)
}

const FIRST_PATH = pointsToPath(SHAPE_POINTS[0])

function M3LoadingIndicator({ size = "md", className, label }: M3LoadingIndicatorProps) {
  const reduceMotion = useReducedMotion()

  const rotate = useMotionValue(0)
  const progress = useMotionValue(0)
  const scale = useMotionValue(1)
  const [d, setD] = React.useState(FIRST_PATH)

  // Hold the first frame under prefers-reduced-motion: no morph, no rotation.
  const reduceMotionValue = reduceMotion ?? false

  // Rotation: uniform linear, one full turn per ROTATION_MS, looping while
  // mounted. The angle is accumulated by chaining linear tweens that keep
  // increasing past 360 (each segment animates to the next multiple of 360 and,
  // on completion, starts the next from the current value) instead of looping a
  // single 0→360 tween with `repeat: Infinity`. A repeated tween RESETS the
  // value back to 0 at each repeat boundary and re-animates 0→360, which spans a
  // backward interpolation from 360→0 — the visible counter-clockwise reverse
  // spin. Chaining never resets, so the rendered angle increases monotonically
  // clockwise at a constant rate with no backward interpolation at the wrap.
  React.useEffect(() => {
    if (reduceMotionValue) return
    let cancelled = false
    let controls: ReturnType<typeof animate> | null = null

    const runSegment = (target: number) => {
      if (cancelled) return
      controls = animate(rotate, target, {
        type: 'tween',
        ease: 'linear',
        duration: ROTATION_MS / 1000,
        onComplete: () => {
          if (cancelled) return
          runSegment(target + 360)
        },
      })
    }

    runSegment(360)

    return () => {
      cancelled = true
      controls?.stop()
    }
  }, [rotate, reduceMotionValue])

  // Scale pulse: a subtle M3 Expressive "alive" breathe on a Compose-style
  // spring (an effects spring for a property change, per R9.6). The keyframes
  // start and end at the same value, so the infinite loop is seamless with no
  // reset jump at the pulse boundary.
  React.useEffect(() => {
    if (reduceMotionValue) return
    const controls = animate(scale, [0.92, 1.0, 0.92], {
      type: 'spring',
      stiffness: SPRING_STIFFNESS,
      damping: SPRING_DAMPING,
      repeat: Infinity,
    })
    return () => controls.stop()
  }, [scale, reduceMotionValue])

  // Morph: a chain of uniform linear tweens drives one `progress` motion value
  // through the shape cycle continuously. A spring always decelerates to rest
  // at its target, which would jerk at each cycle boundary; the uniform linear
  // tween gives an even, continuous morph instead. Segments are chained (not
  // looped with repeat: Infinity) because a repeated tween resets its value to
  // 0 at the boundary, which — even though modulo maps 7 and 0 to the same
  // shape — spans a sample gap between the last pre-reset frame (mid last
  // shape) and the first post-reset frame (mid first shape), producing a
  // visible jump. Chaining starts each segment from the current value with no
  // reset, so the morph flows seamlessly across the boundary.
  React.useEffect(() => {
    if (reduceMotionValue) return
    let cancelled = false

    // A single persistent listener that interpolates the current segment from
    // the continuous progress value. Modulo wraps the loop boundary so the
    // transition from the last shape back to the first is continuous.
    const unsubscribe = progress.on('change', (p: number) => {
      if (cancelled) return
      // Map the continuous progress onto a shape pair. Modulo lets the value
      // wrap at the loop boundary so the last shape flows seamlessly into the
      // first. t is clamped to [0, 1].
      const seg = Math.floor(p) % SHAPE_POINTS.length
      const t = Math.min(Math.max(p - Math.floor(p), 0), 1)
      setD(morphPath(SHAPE_POINTS[seg], SHAPE_POINTS[(seg + 1) % SHAPE_POINTS.length], t))
    })

    let controls: ReturnType<typeof animate> | null = null

    // Chain linear tweens: each segment animates progress to the next multiple
    // of SHAPE_POINTS.length and, on completion, starts the next segment from
    // the current value. No value reset, no boundary jump — the value and the
    // morph stay continuous across the cycle boundary.
    const runSegment = (target: number) => {
      if (cancelled) return
      controls = animate(progress, target, {
        type: 'tween',
        ease: 'linear',
        duration: MORPH_MS / 1000,
        onComplete: () => {
          if (cancelled) return
          runSegment(target + SHAPE_POINTS.length)
        },
      })
    }

    runSegment(SHAPE_POINTS.length)

    return () => {
      cancelled = true
      unsubscribe?.()
      controls?.stop()
    }
  }, [progress, reduceMotionValue])

  // The rotation is applied on an outer <motion.div> wrapper, not on the
  // <motion.svg> itself. framer-motion v12 does not render the `rotate`
  // motion value as a CSS/SVG transform when it is bound through `style`
  // directly on an inline <svg> (the value is dropped and the element keeps
  // `transform: none`). On a regular HTML element the same binding renders a
  // real CSS `transform: rotate(...)`. The wrapper carries the size classes
  // and the rotation; the inner <motion.svg> keeps the scale pulse (which
  // does render on the svg) and the morphing path. The rotation stays a
  // uniform linear tween at one turn per ROTATION_MS.
  return (
    <motion.div
      role="status"
      aria-label={label ?? 'Loading'}
      className={cn(SIZE_CLASSES[size], className)}
      style={{ rotate }}
    >
      <motion.svg
        viewBox="0 0 1 1"
        className="text-primary h-full w-full"
        style={{ scale }}
      >
        <path d={d} fill="currentColor" />
      </motion.svg>
    </motion.div>
  )
}

export { M3LoadingIndicator }
export type { M3LoadingIndicatorProps, Size as M3LoadingIndicatorSize }
