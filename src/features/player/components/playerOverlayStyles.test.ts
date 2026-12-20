import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Spinner } from '@/shared/components/ui/spinner'

// Backend-free style-contract checks for the player overlay token port and the
// official M3 Expressive loading indicator. These verify the styling contract
// without needing a configured playback backend.

const readSrc = (relativeUrl: string) =>
  readFileSync(fileURLToPath(new URL(relativeUrl, import.meta.url)), 'utf8')

const css = readSrc('../../../app/styles/main.css')
const indicatorSource = readSrc('../../../shared/components/ui/m3-loading-indicator.tsx')
const playerSource = readSrc('./UnifiedPlayer.tsx')
const playerHeroSource = readSrc('./PlayerHeroSection.tsx')
const playerInfoSource = readSrc('./PlayerInfoAndRecommendations.tsx')
const playerSkeletonSource = readSrc('./PlayerLoadingSkeleton.tsx')

describe('morph-loading shape-morphing indicator', () => {
  it('removes the border-radius keyframe approximation and the linear progress bar', () => {
    // The old CSS border-radius keyframe approximation is gone.
    expect(css).not.toContain('@keyframes morph-loading')
    expect(css).not.toContain('border-radius')
    expect(css).not.toContain('@keyframes progress-indeterminate')
  })

  it('renders the six polar-sampled reference shapes with 160-point sampling', () => {
    // The reference shape set: circle, 8-lobe, rounded square, 5-lobe,
    // rounded hexagon, 12-lobe, built from the reference polar generators.
    expect(indicatorSource).toContain('samplePolarShape')
    expect(indicatorSource).toContain('SEGMENTS = 160')
    expect(indicatorSource).toContain('lobeFn(8, 0.14)')
    expect(indicatorSource).toContain('roundedPolygonFn(4, 0.36)')
    expect(indicatorSource).toContain('lobeFn(5, 0.22)')
    expect(indicatorSource).toContain('roundedPolygonFn(6, 0.32)')
    expect(indicatorSource).toContain('lobeFn(12, 0.11)')
    // The shape is a morphed SVG path, not a border-radius blob.
    expect(indicatorSource).toMatch(/<path\s+[^>]*d=\{d\}/)
    expect(indicatorSource).toContain('REFERENCE_UNITS = 112')
  })

  it('morphs on the reference spring and adds a 90-degree spring kick per step', () => {
    // Underdamped spring step response (overshoots past the target).
    expect(indicatorSource).toContain('springStep')
    // Reference morph spring: stiffness 220, damping ratio 0.58; step 0.65s.
    expect(indicatorSource).toContain('MORPH_STIFFNESS = 220')
    expect(indicatorSource).toContain('MORPH_DAMPING = 0.58')
    expect(indicatorSource).toContain('STEP_DURATION = 0.65')
    // Continuous base spin 1.25 rad/s plus a PI/2 spring kick per shape
    // change on a 180 / 0.65 rotation spring.
    expect(indicatorSource).toContain('BASE_SPIN_SPEED = 1.25')
    expect(indicatorSource).toContain('ROT_PER_STEP = Math.PI / 2')
    expect(indicatorSource).toContain('ROT_STIFFNESS = 180')
    expect(indicatorSource).toContain('ROT_DAMPING = 0.65')
  })

  it('renders the contained disc behind the shape with token colors only', () => {
    // Contained geometry: a circular container disc behind the morphing shape
    // at the reference fractions (container 0.45, shape 0.26 of min side).
    expect(indicatorSource).toContain('<circle')
    expect(indicatorSource).toContain('fill-surface-container-high')
    expect(indicatorSource).toContain('CONTAINER_RADIUS = 0.45')
    expect(indicatorSource).toContain('SHAPE_RADIUS = 0.26')
    expect(indicatorSource).toContain('fill-surface-container-high')
    // Token colors only (R9.2): shape fills with the primary token via
    // currentColor, container disc with the low-chroma surface-container
    // token. No hardcoded colors.
    expect(indicatorSource).toContain('text-primary')
    expect(indicatorSource).toContain('currentColor')
    expect(indicatorSource).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    expect(indicatorSource).not.toMatch(/\brgba?\(/)
    expect(indicatorSource).not.toMatch(/oklch\(/)
    // No shadow, blur, or backdrop effects (R9.3).
    expect(indicatorSource).not.toContain('shadow')
    expect(indicatorSource).not.toContain('blur')
  })

  it('holds the first frame under prefers-reduced-motion', () => {
    expect(indicatorSource).toContain('useReducedMotion')
    // Static first frame: the initial path and rotation come from the frame
    // at elapsed 0; the rAF loop never starts under reduced motion.
    expect(indicatorSource).toContain('FIRST_FRAME')
    expect(indicatorSource).toContain('reduceMotion')
    expect(indicatorSource).toContain('if (reduceMotionValue)')
  })
})

describe('Spinner indicator', () => {
  it('renders the contained M3 shape indicator, not a circular spinner', () => {
    const html = renderToStaticMarkup(createElement(Spinner, { size: 'md' }))

    // The SVG shape indicator with the primary token and a status role.
    expect(html).toContain('<svg')
    expect(html).toContain('viewBox="0 0 112 112"')
    expect(html).toContain('text-primary')
    expect(html).toContain('role="status"')
    // No circular spinner or border-radius morph remains.
    expect(html).not.toContain('animate-spin')
    expect(html).not.toContain('border-t-transparent')
    expect(html).not.toContain('morph-loading')
  })
})

describe('player overlay token contract', () => {
  it('matching-notice loader uses the official M3 indicator, not a circular spinner', () => {
    // The matching-notice activity indicator uses the official M3 component.
    expect(playerSource).toMatch(
      /matchingNoticeText[\s\S]*M3LoadingIndicator/,
    )
    expect(playerSource).toContain('M3LoadingIndicator')
    // No circular animate-spin loader remains in the overlay notices.
    expect(playerSource).not.toMatch(/animate-spin/)
    // The old border-radius morph keyframe usage is gone.
    expect(playerSource).not.toContain('morph-loading')
  })

  it('overlay notices use shadcn tokens, not hardcoded colors', () => {
    // Token classes applied across the overlay notices.
    expect(playerSource).toContain('bg-popover')
    expect(playerSource).toContain('text-popover-foreground')
    expect(playerSource).toContain('bg-muted')
    expect(playerSource).toContain('bg-primary')
    expect(playerSource).toContain('bg-destructive')
    expect(playerSource).toContain('border-primary/35')

    // No hardcoded overlay colors, shadows, or blur left in the player file.
    for (const forbidden of [
      'amber',
      'emerald',
      'red-400',
      'red-500',
      'bg-black',
      'text-white',
      'bg-white',
      'border-white',
      'shadow-lg',
      'backdrop-blur',
    ]) {
      expect(playerSource).not.toContain(forbidden)
    }
  })

  it('route fallback and video background use tokens, not literals', () => {
    expect(playerSource).toContain("art.video.style.background = 'var(--background)'")
    expect(playerSource).not.toContain("art.video.style.background = '#000'")
  })
})

describe('player tokenized screens token contract', () => {
  const tokenizedScreens: Array<[string, string]> = [
    ['PlayerHeroSection', playerHeroSource],
    ['PlayerInfoAndRecommendations', playerInfoSource],
    ['PlayerLoadingSkeleton', playerSkeletonSource],
  ]

  const forbiddenTokenClasses = [
    'bg-white',
    'text-white',
    'border-white',
    'from-black',
    'via-black',
    'to-black',
    'bg-black',
    'from-zinc',
    'via-zinc',
    'to-zinc',
    'bg-red-600',
    'text-amber-400',
    'shadow-xl',
    'rgba(',
    'blur',
  ]

  for (const [name, source] of tokenizedScreens) {
    it(`${name} uses theme tokens, not hardcoded colors`, () => {
      for (const forbidden of forbiddenTokenClasses) {
        expect(source).not.toContain(forbidden)
      }
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    })
  }
})
