import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Spinner } from '@/shared/components/ui/spinner'

// Backend-free style-contract checks for the player overlay token port and the
// compliant shape-morphing loading indicator. These verify the styling contract
// without needing a configured playback backend.

const readSrc = (relativeUrl: string) =>
  readFileSync(fileURLToPath(new URL(relativeUrl, import.meta.url)), 'utf8')

const css = readSrc('../../../app/styles/main.css')
const playerSource = readSrc('./UnifiedPlayer.tsx')
const playerHeroSource = readSrc('./PlayerHeroSection.tsx')
const playerInfoSource = readSrc('./PlayerInfoAndRecommendations.tsx')
const playerSkeletonSource = readSrc('./PlayerLoadingSkeleton.tsx')

describe('morph-loading shape-morphing indicator', () => {
  it('defines spring-driven shape-morphing keyframes and removes the linear progress bar', () => {
    expect(css).toContain('@keyframes morph-loading')
    // Shape-morphing: border-radius changes across keyframes (not a pure spinner).
    expect(css).toMatch(/@keyframes morph-loading[\s\S]*border-radius/)
    // Rotation is retained while the single shape morphs.
    expect(css).toMatch(/@keyframes morph-loading[\s\S]*rotate\(/)
    // The shape morphs through a sequence of stops, not a fixed circle.
    const morphBlock = css.match(/@keyframes morph-loading[\s\S]*?\n}/)?.[0] ?? ''
    const morphStops = morphBlock.match(/border-radius/g) ?? []
    expect(morphStops.length).toBeGreaterThan(3)
    expect(css).not.toContain('@keyframes progress-indeterminate')
  })
})

describe('Spinner indicator', () => {
  it('renders the shape-morphing indicator, not a circular spinner', () => {
    const html = renderToStaticMarkup(createElement(Spinner, { size: 'md' }))

    expect(html).toContain('morph-loading')
    expect(html).not.toContain('animate-spin')
    expect(html).not.toContain('border-t-transparent')
    // The morph is driven by a spring-derived curve, not a linear ease-in-out.
    expect(html).toContain('cubic-bezier')
    expect(html).not.toContain('ease-in-out')
  })
})

describe('player overlay token contract', () => {
  it('matching-notice loader uses shape-morphing, not a circular spinner', () => {
    // The matching-notice activity indicator must use the morph-loading approach.
    expect(playerSource).toMatch(
      /matchingNoticeText[\s\S]*animate-\[morph-loading_/,
    )
    // The morph rides on a spring-derived curve, not a linear ease-in-out.
    expect(playerSource).toMatch(/animate-\[morph-loading_[\s\S]*cubic-bezier/)
    expect(playerSource).not.toContain('ease-in-out')
    // No circular animate-spin loader remains in the overlay notices.
    expect(playerSource).not.toMatch(/animate-spin/)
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
