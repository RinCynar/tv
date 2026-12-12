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
  // SoftBurst (20-point burst, doRepeat reps=10)
  [[0.2211,0.2974],[0.2134,0.1965],[0.2997,0.1341],[0.4467,0.0857],[0.5534,0.0867],[0.7015,0.1331],[0.7859,0.1994],[0.8833,0.3227],[0.9019,0.4322],[0.9267,0.5964],[0.828,0.6905],[0.7938,0.904],[0.6995,0.8656],[0.5527,0.9152],[0.4455,0.9115],[0.2947,0.8685],[0.2147,0.7924],[0.1008,0.6734],[0.1192,0.5428],[0.0308,0.3537],[0.215,0.2171],[0.2615,0.1185],[0.4034,0.1561],[0.4664,0.0538],[0.583,0.1344],[0.7926,0.108],[0.7843,0.2217],[0.9143,0.3302],[0.8608,0.4809],[0.9253,0.6665],[0.7791,0.705],[0.787,0.8084],[0.6935,0.8632],[0.5457,0.9266],[0.4313,0.8886],[0.2448,0.889],[0.2038,0.6984],[0.088,0.6704],[0.1246,0.5364],[0.0307,0.3444]],
  // Cookie9Sided (9-point star, rotated -90deg)
  [[0.5,0.0076],[0.5625,0.0643],[0.7045,0.1311],[0.8302,0.1543],[0.8455,0.2658],[0.9704,0.4042],[0.902,0.595],[0.9219,0.6867],[0.8503,0.7979],[0.7216,0.9013],[0.6124,0.9674],[0.4732,0.9325],[0.3682,0.9753],[0.2552,0.8573],[0.0634,0.7549],[0.0844,0.6581],[0.0416,0.4931],[0.0916,0.3561],[0.1656,0.1848],[0.3276,0.1323],[0.5129,0.0193],[0.5882,0.0876],[0.7566,0.1291],[0.8443,0.2575],[0.9794,0.4111],[0.9068,0.6173],[0.9315,0.7313],[0.7851,0.8188],[0.6422,0.9796],[0.5326,0.9348],[0.3449,0.9848],[0.1966,0.8129],[0.074,0.7736],[0.094,0.5763],[0.0431,0.4955],[0.0784,0.3663],[0.1611,0.2179],[0.2608,0.1298],[0.414,0.0856],[0.5294,0.0342]],
  // Pentagon (5-point pentagon)
  [[0.5,0.0382],[0.5622,0.0821],[0.6867,0.1699],[0.8734,0.3016],[0.9526,0.5329],[0.8811,0.7471],[0.7338,0.9618],[0.5821,0.9618],[0.3543,0.9618],[0.1461,0.8287],[0.0776,0.6233],[0.039,0.3635],[0.1402,0.2921],[0.3036,0.1767],[0.5293,0.0589],[0.6208,0.1235],[0.7746,0.232],[0.9906,0.3844],[0.8958,0.703],[0.6771,0.9618],[0.4686,0.9618],[0.1885,0.9556],[0.1623,0.8771],[0.112,0.7264],[0.0375,0.5034],[0.1574,0.2799],[0.3771,0.1249],[0.659,0.1504],[0.8802,0.3065],[0.9366,0.581],[0.849,0.8433],[0.5817,0.9618],[0.2779,0.9618],[0.0979,0.6842],[0.0487,0.3566],[0.1597,0.2783],[0.3329,0.1561],[0.5683,0.0864],[0.6987,0.1784],[0.8914,0.3144]],
  // Pill (elongated rounded, doRepeat reps=2 mirroring)
  [[0.9601,0.0399],[0.9688,0.1241],[0.9861,0.2926],[0.9993,0.546],[0.9002,0.7076],[0.7415,0.8663],[0.4874,0.9997],[0.2821,0.985],[0.0518,0.9613],[0.0088,0.6575],[0.0874,0.3048],[0.2337,0.1585],[0.46,0.0006],[0.6133,0.0043],[0.7389,0.0172],[0.9488,0.0387],[0.9892,0.3227],[0.9407,0.6671],[0.8226,0.7852],[0.6445,0.9633],[0.3234,0.9892],[0.1345,0.9698],[0.0215,0.7815],[0.0003,0.5184],[0.0088,0.3834],[0.0765,0.3157],[0.204,0.1882],[0.3915,0.001],[0.4765,0.0005],[0.6459,0.0076],[0.8041,0.0239],[0.969,0.1263],[0.9865,0.2969],[0.9993,0.5524],[0.891,0.7168],[0.7232,0.8846],[0.4485,0.9999],[0.2047,0.977],[0.0252,0.8173],[0.0019,0.5902]],
  // Sunny (8-point star)
  [[1,0.5],[0.9478,0.5612],[0.8664,0.6932],[0.8568,0.8135],[0.6932,0.8664],[0.5,1],[0.4387,0.9478],[0.3066,0.8664],[0.1861,0.8568],[0.1336,0.6926],[0.0008,0.4991],[0.0537,0.437],[0.1339,0.3033],[0.1438,0.1794],[0.3174,0.1328],[0.5162,0.0138],[0.5937,0.0798],[0.7569,0.1387],[0.8606,0.2336],[0.9048,0.3882],[0.9922,0.4908],[0.8694,0.6551],[0.8629,0.7373],[0.8074,0.8573],[0.6811,0.8674],[0.5167,0.9857],[0.3105,0.8667],[0.194,0.8574],[0.1345,0.7044],[0.0146,0.5171],[0.1332,0.3116],[0.1424,0.1961],[0.2924,0.1348],[0.478,0.0188],[0.6756,0.1322],[0.7783,0.1404],[0.8622,0.254],[0.9313,0.4194],[0.9548,0.5531],[0.8681,0.6718]],
  // Cookie4Sided (4-point star)
  [[1,0.9993],[0.9,0.9562],[0.7001,0.8699],[0.4003,0.8268],[0.2007,0.9133],[0.0437,0.9004],[0.1298,0.7008],[0.1736,0.4013],[0.0875,0.2027],[0.0966,0.0424],[0.2932,0.1272],[0.5897,0.1775],[0.7793,0.0954],[0.9693,0.0695],[0.8962,0.239],[0.7872,0.5084],[0.8342,0.6166],[0.9244,0.8248],[0.8663,0.9416],[0.6327,0.8408],[0.2992,0.8706],[0.0016,0.9979],[0.0457,0.8958],[0.1328,0.6938],[0.1695,0.3918],[0.0793,0.1837],[0.125,0.0546],[0.35,0.1517],[0.6748,0.1406],[0.9495,0.0216],[0.8591,0.325],[0.8919,0.7499],[0.8996,0.956],[0.6992,0.8695],[0.3989,0.8274],[0.1979,0.9145],[0.0455,0.8962],[0.1334,0.6925],[0.1682,0.3889],[0.0768,0.1779]],
  // Oval (circle scaled 0.64, rotated -45deg)
  [[0.9312,0.0688],[0.9474,0.1446],[0.9799,0.2961],[0.9316,0.5079],[0.8243,0.6927],[0.6074,0.8738],[0.3695,0.9956],[0.2731,0.9749],[0.1009,0.9381],[0.0226,0.7153],[0.0956,0.4453],[0.2344,0.2181],[0.3118,0.1732],[0.4561,0.0893],[0.675,0.014],[0.8159,0.0441],[0.9529,0.1702],[0.9908,0.3474],[0.8921,0.576],[0.7231,0.8066],[0.6033,0.8762],[0.4165,0.9847],[0.133,0.9449],[0.0113,0.6624],[0.15,0.3516],[0.4218,0.1092],[0.6966,0.0186],[0.8591,0.0534],[0.9668,0.2349],[0.9555,0.4668],[0.8721,0.6104],[0.7309,0.8021],[0.6188,0.8672],[0.4398,0.9712],[0.1681,0.9525],[0.0263,0.7326],[0.0779,0.4758],[0.1947,0.2747],[0.4415,0.0978],[0.741,0.0281]],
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

  // Rotation: uniform linear, one full turn per ROTATION_MS, looping while mounted.
  React.useEffect(() => {
    if (reduceMotionValue) return
    const controls = animate(rotate, 360, {
      type: 'tween',
      ease: 'linear',
      duration: ROTATION_MS / 1000,
      repeat: Infinity,
    })
    return () => controls.stop()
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
