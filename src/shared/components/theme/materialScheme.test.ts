import { afterEach, describe, expect, it } from 'vitest'
import { argbFromHex, argbToHex, Hct, TonalPalette } from './hct'
import {
  FALLBACK_SEED,
  generateMaterialScheme,
  readSystemAccentSeed,
  resolveSeedColor,
} from './materialScheme'

describe('HCT / tonal palette', () => {
  it('parses and formats hex colors', () => {
    expect(argbFromHex('#39c5bb')).not.toBeNull()
    expect(argbToHex(argbFromHex('#39c5bb')!)).toBe('#39c5bb')
    expect(argbToHex(argbFromHex('#39C5BB')!)).toBe('#39c5bb')
    expect(argbFromHex('not-a-color')).toBeNull()
  })

  it('produces the documented M3 primary color for the fallback seed', () => {
    // #39C5BB is the fallback teal seed. Its tonal-palette tone 40 is #006a66
    // in the reference material-color-utilities implementation. Our local
    // implementation agrees within a 2-unit per-channel tolerance (floating
    // point rounding through CAM16 / the HCT solver).
    const hct = Hct.fromInt(argbFromHex(FALLBACK_SEED)!)
    const palette = TonalPalette.fromHueAndChroma(hct.hue, hct.chroma)
    const actual = argbFromHex(argbToHex(palette.tone(40)))!
    const expected = argbFromHex('#006a66')!
    expect(Math.abs((actual >> 16) - (expected >> 16))).toBeLessThanOrEqual(2)
    expect(Math.abs(((actual >> 8) & 255) - ((expected >> 8) & 255))).toBeLessThanOrEqual(2)
    expect(Math.abs((actual & 255) - (expected & 255))).toBeLessThanOrEqual(2)
  })

  it('HCT holds valid hue/chroma/tone coordinates', () => {
    const hct = Hct.fromInt(argbFromHex('#39c5bb')!)
    expect(hct.hue).toBeGreaterThanOrEqual(0)
    expect(hct.hue).toBeLessThan(360)
    expect(hct.chroma).toBeGreaterThan(0)
    expect(hct.tone).toBeGreaterThan(0)
    expect(hct.tone).toBeLessThanOrEqual(100)
  })
})

describe('generateMaterialScheme', () => {
  const seed = argbFromHex(FALLBACK_SEED)!
  const scheme = generateMaterialScheme(seed)

  it('covers every token required by the @theme inline mapping', () => {
    const required = [
      '--background',
      '--foreground',
      '--card',
      '--card-foreground',
      '--popover',
      '--popover-foreground',
      '--primary',
      '--primary-foreground',
      '--secondary',
      '--secondary-foreground',
      '--muted',
      '--muted-foreground',
      '--accent',
      '--accent-foreground',
      '--destructive',
      '--destructive-foreground',
      '--border',
      '--input',
      '--ring',
      '--chart-1',
      '--chart-2',
      '--chart-3',
      '--chart-4',
      '--chart-5',
      '--sidebar',
      '--sidebar-foreground',
      '--sidebar-primary',
      '--sidebar-primary-foreground',
      '--sidebar-accent',
      '--sidebar-accent-foreground',
      '--sidebar-border',
      '--sidebar-ring',
      '--surface-container-lowest',
      '--surface-container-low',
      '--surface-container',
      '--surface-container-high',
      '--surface-container-highest',
      '--mod-source',
      '--mod-playback',
      '--mod-system',
      '--mod-profile',
      '--mod-about',
    ]
    for (const token of required) {
      expect(scheme.light[token], `light ${token}`).toMatch(/^#[0-9a-f]{6}$/)
      expect(scheme.dark[token], `dark ${token}`).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('reports the resolved seed', () => {
    expect(scheme.seedHex.toLowerCase()).toBe('#39c5bb')
  })

  it('light and dark schemes are both generated and differ', () => {
    expect(scheme.light['--background']).not.toBe(scheme.dark['--background'])
    expect(scheme.light['--surface-container']).not.toBe(scheme.dark['--surface-container'])
  })

  it('dark background is not pure black', () => {
    expect(scheme.dark['--background'].toLowerCase()).not.toBe('#000000')
  })

  it('different seeds produce different schemes', () => {
    const other = generateMaterialScheme(argbFromHex('#f06292')!)
    expect(other.light['--primary']).not.toBe(scheme.light['--primary'])
    expect(other.seedHex.toLowerCase()).toBe('#f06292')
  })
})

describe('seed resolution', () => {
  const setDynamicSeed = (value: string | undefined) => {
    const win = globalThis as { window?: { __OKI_DYNAMIC_SEED__?: string } }
    if (value === undefined) {
      if (win.window) delete win.window.__OKI_DYNAMIC_SEED__
    } else {
      if (!win.window) win.window = {} as { __OKI_DYNAMIC_SEED__?: string }
      win.window.__OKI_DYNAMIC_SEED__ = value
    }
  }

  afterEach(() => {
    // Clear any dynamic-seed property left on the jsdom window.
    setDynamicSeed(undefined)
  })

  it('readSystemAccentSeed returns a usable ARGB when the keyword resolves', () => {
    // jsdom's getComputedStyle resolves the AccentColor system keyword to a
    // concrete sRGB color (a blue default), so the probe returns a usable
    // ARGB value rather than null.
    const result = readSystemAccentSeed()
    expect(result).not.toBeNull()
    expect(Number.isInteger(result)).toBe(true)
  })

  it('resolveSeedColor always returns a valid ARGB color', () => {
    // Even when jsdom exposes no usable accent, the fallback seed must apply.
    const seed = resolveSeedColor()
    expect(Number.isInteger(seed)).toBe(true)
    expect(seed >>> 0).toBe(seed)
  })

  it('reads a dynamically exposed seed first', () => {
    setDynamicSeed('#f06292')
    const seed = resolveSeedColor()
    expect(argbToHex(seed)).toBe('#f06292')
  })

  it('exposes the module-level fallback constant', () => {
    expect(FALLBACK_SEED).toBe('#39C5BB')
  })
})
