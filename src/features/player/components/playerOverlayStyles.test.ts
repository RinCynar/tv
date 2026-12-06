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

  it('renders the seven official M3 shapes as closed SVG paths, not border-radius', () => {
    for (const shape of [
      'SoftBurst',
      'Cookie9Sided',
      'Pentagon',
      'Pill',
      'Sunny',
      'Cookie4Sided',
      'Oval',
    ]) {
      expect(indicatorSource).toContain(shape)
    }
    // Seven closed SVG path definitions (the shape polygon entries).
    const pathBlocks = indicatorSource.match(/^\s+\[\[/gm) ?? []
    expect(pathBlocks.length).toBeGreaterThanOrEqual(7)
    // The shape is an SVG path, not a border-radius blob.
    expect(indicatorSource).toContain('<path d={d}')
    expect(indicatorSource).toContain('viewBox="0 0 1 1"')
  })

  it('morphs with a spring and rotates the whole indicator uniformly linearly', () => {
    // Spring-driven path morph (Compose-style spring).
    expect(indicatorSource).toMatch(/type: 'spring'/)
    expect(indicatorSource).toContain('stiffness')
    expect(indicatorSource).toContain('damping')
    // Uniform linear rotation at the official ~4666ms turn.
    expect(indicatorSource).toContain('type: \'tween\'')
    expect(indicatorSource).toContain('ease: \'linear\'')
    expect(indicatorSource).toContain('ROTATION_MS')
    expect(indicatorSource).toContain('4666')
  })

  it('holds the first frame under prefers-reduced-motion and uses the primary token', () => {
    expect(indicatorSource).toContain('useReducedMotion')
    // First frame held: the initial path is the first official shape.
    expect(indicatorSource).toContain('FIRST_PATH')
    expect(indicatorSource).toContain('reduceMotion')
    // Fill color comes from the primary theme token.
    expect(indicatorSource).toContain('text-primary')
    expect(indicatorSource).toContain('currentColor')
  })
})

describe('Spinner indicator', () => {
  it('renders the official M3 shape indicator, not a circular spinner', () => {
    const html = renderToStaticMarkup(createElement(Spinner, { size: 'md' }))

    // The SVG shape indicator with the primary token and a status role.
    expect(html).toContain('<svg')
    expect(html).toContain('viewBox="0 0 1 1"')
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
