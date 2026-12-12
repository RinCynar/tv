/**
 * Runtime Material 3 (2021) scheme generation.
 *
 * This module resolves a color seed at runtime and, from that seed, generates
 * the full Material 3 tonal palette for both the light (`:root`) and dark
 * (`.dark`) schemes. The generated hex values are written into the same CSS
 * custom properties that the `@theme inline` block in `src/app/styles/main.css`
 * maps to Tailwind tokens, so every token keeps resolving.
 *
 * Seed resolution priority (all at runtime):
 *   1. Browser dynamic color — a usable accent value if one is exposed.
 *   2. Browser system color — the CSS system-color keyword `AccentColor`.
 *   3. Fallback seed `#39C5BB` when neither yields a usable color.
 */

import { argbFromCssRgb, argbFromHex, argbToHex, hueAndChromaOf, TonalPalette } from './hct'

/** The fallback seed used when no usable dynamic/system color is available. */
export const FALLBACK_SEED = '#39C5BB'

/** Standard M3 error hue/chroma (a fixed red, independent of the seed). */
const ERROR_HUE = 25
const ERROR_CHROMA = 84

/** Neutral palettes keep the seed hue at a very low chroma. */
const NEUTRAL_CHROMA = 4
const NEUTRAL_VARIANT_HUE_OFFSET = 15
const NEUTRAL_VARIANT_CHROMA = 8

/** Secondary/accent use the M3-standard reduced chroma at the seed hue. */
const SECONDARY_CHROMA = 16

/** Key-entry `mod-*` role accent families (fixed hue offsets from seed). */
const MOD_CHROMA = 40
const MOD_TONE_LIGHT = 50
const MOD_TONE_DARK = 80

const MOD_HUE_OFFSETS: Record<ModToken, number> = {
  'mod-source': 28,
  'mod-playback': 75,
  'mod-system': -23,
  'mod-profile': 223,
  'mod-about': 164,
}

export type ModToken =
  | 'mod-source'
  | 'mod-playback'
  | 'mod-system'
  | 'mod-profile'
  | 'mod-about'

export interface MaterialScheme {
  /** The resolved seed in `#rrggbb` form. */
  seedHex: string
  /** Custom property name -> hex color, for the light (`:root`) scope. */
  light: Record<string, string>
  /** Custom property name -> hex color, for the dark (`.dark`) scope. */
  dark: Record<string, string>
}

function sanitizeHue(hue: number): number {
  return ((hue % 360) + 360) % 360
}

/**
 * Read a usable dynamic color from the environment, if one is exposed.
 *
 * There is no universal Web API for the OS accent color, so this checks for
 * an optionally exposed value (for example a host or PWA that provides a
 * dynamic color seed). Returns null when none is available, in which case the
 * caller falls through to the CSS system color keyword.
 */
export function readDynamicColorSeed(): number | null {
  if (typeof window === 'undefined') return null
  const exposed = (window as unknown as { __OKI_DYNAMIC_SEED__?: string }).__OKI_DYNAMIC_SEED__
  if (typeof exposed === 'string' && exposed.trim()) {
    const parsed = argbFromHex(exposed)
    if (parsed !== null) return parsed
  }
  return null
}

/**
 * Read the CSS system-color keyword `AccentColor` as an sRGB color.
 *
 * Returns null when the keyword is not usable (unsupported browser, or the
 * computed value is not a concrete sRGB color).
 */
export function readSystemAccentSeed(): number | null {
  if (typeof document === 'undefined' || !document.body) return null
  const probe = document.createElement('span')
  probe.style.color = 'AccentColor'
  probe.style.display = 'none'
  document.body.appendChild(probe)
  let parsed: number | null = null
  try {
    const computed = window.getComputedStyle(probe).color
    if (/^rgba?\(/.test(computed)) {
      parsed = argbFromCssRgb(computed)
    }
  } catch {
    parsed = null
  } finally {
    probe.remove()
  }
  return parsed
}

/**
 * Resolve the seed color, following the documented priority order:
 * dynamic color -> system accent keyword -> fallback seed.
 */
export function resolveSeedColor(): number {
  const dynamic = readDynamicColorSeed()
  if (dynamic !== null) return dynamic
  const systemAccent = readSystemAccentSeed()
  if (systemAccent !== null) return systemAccent
  return argbFromHex(FALLBACK_SEED) ?? 0xff39c5bb
}

function buildPalettes(seedHue: number, seedChroma: number) {
  const primary = TonalPalette.fromHueAndChroma(seedHue, seedChroma)
  const secondary = TonalPalette.fromHueAndChroma(seedHue, SECONDARY_CHROMA)
  const neutral = TonalPalette.fromHueAndChroma(seedHue, NEUTRAL_CHROMA)
  const neutralVariant = TonalPalette.fromHueAndChroma(
    sanitizeHue(seedHue + NEUTRAL_VARIANT_HUE_OFFSET),
    NEUTRAL_VARIANT_CHROMA,
  )
  const error = TonalPalette.fromHueAndChroma(ERROR_HUE, ERROR_CHROMA)
  const mods = {} as Record<ModToken, TonalPalette>
  ;(Object.keys(MOD_HUE_OFFSETS) as ModToken[]).forEach((key) => {
    mods[key] = TonalPalette.fromHueAndChroma(sanitizeHue(seedHue + MOD_HUE_OFFSETS[key]), MOD_CHROMA)
  })
  return { primary, secondary, neutral, neutralVariant, error, mods }
}

function hex(palette: TonalPalette, tone: number): string {
  return argbToHex(palette.tone(tone))
}

/**
 * Generate the full Material 3 light and dark schemes from a resolved seed.
 */
export function generateMaterialScheme(seed: number): MaterialScheme {
  const { hue, chroma } = hueAndChromaOf(seed)
  const { primary, secondary, neutral, neutralVariant, error, mods } = buildPalettes(hue, chroma)

  const light: Record<string, string> = {}
  const dark: Record<string, string> = {}

  const role = (name: string, palette: TonalPalette, lightTone: number, darkTone: number) => {
    light[name] = hex(palette, lightTone)
    dark[name] = hex(palette, darkTone)
  }

  // Surfaces & foreground
  role('--background', neutral, 99, 6)
  role('--foreground', neutral, 10, 90)
  role('--card', neutral, 98, 8)
  role('--card-foreground', neutral, 10, 90)
  role('--popover', neutralVariant, 90, 30)
  role('--popover-foreground', neutral, 10, 90)
  role('--muted', neutralVariant, 90, 30)
  role('--muted-foreground', neutralVariant, 30, 80)

  // Brand roles
  role('--primary', primary, 40, 80)
  role('--primary-foreground', primary, 100, 20)
  role('--secondary', secondary, 90, 30)
  role('--secondary-foreground', secondary, 10, 90)
  role('--accent', secondary, 90, 30)
  role('--accent-foreground', secondary, 10, 90)

  // Destructive / error
  role('--destructive', error, 40, 80)
  role('--destructive-foreground', error, 100, 20)

  // Outlines
  role('--border', neutralVariant, 80, 30)
  role('--input', neutralVariant, 50, 60)
  role('--ring', primary, 40, 80)

  // Chart palette (distinct role hues for data distinction)
  const chartLightTones = [40, 50, 50, 50, 40]
  const chartDarkTones = [80, 80, 80, 80, 80]
  const chartPalettes = [
    primary,
    mods['mod-source'],
    mods['mod-playback'],
    mods['mod-profile'],
    error,
  ]
  for (let i = 0; i < 5; i++) {
    role(`--chart-${i + 1}`, chartPalettes[i], chartLightTones[i], chartDarkTones[i])
  }

  // Application shell surfaces
  role('--sidebar', neutral, 98, 8)
  role('--sidebar-foreground', neutral, 10, 90)
  role('--sidebar-primary', primary, 40, 80)
  role('--sidebar-primary-foreground', primary, 100, 20)
  role('--sidebar-accent', secondary, 90, 30)
  role('--sidebar-accent-foreground', secondary, 10, 90)
  role('--sidebar-border', neutralVariant, 80, 30)
  role('--sidebar-ring', primary, 40, 80)

  // M3 surface container tonal levels
  role('--surface-container-lowest', neutral, 100, 4)
  role('--surface-container-low', neutral, 98, 8)
  role('--surface-container', neutral, 96, 10)
  role('--surface-container-high', neutral, 94, 12)
  role('--surface-container-highest', neutral, 90, 15)

  // Key-entry accent tokens
  ;(Object.keys(mods) as ModToken[]).forEach((key) => {
    role(`--${key}`, mods[key], MOD_TONE_LIGHT, MOD_TONE_DARK)
  })

  return {
    seedHex: argbToHex(seed),
    light,
    dark,
  }
}

function buildCss(scheme: MaterialScheme): string {
  const toBlock = (entries: Record<string, string>) =>
    Object.entries(entries)
      .map(([key, value]) => `  ${key}: ${value};`)
      .join('\n')

  return `/* Runtime-generated Material 3 palette. Seed: ${scheme.seedHex} */
:root {
${toBlock(scheme.light)}
}

.dark {
${toBlock(scheme.dark)}
}
`
}

/**
 * Apply the generated scheme to the document by injecting a `<style>` element
 * that defines the light (`:root`) and dark (`.dark`) custom property blocks.
 *
 * This is idempotent: calling it more than once replaces the previous block.
 */
export function applyMaterialTheme(seed: number): void {
  const scheme = generateMaterialScheme(seed)
  const css = buildCss(scheme)
  if (typeof document === 'undefined') return

  let style = document.getElementById('oki-material-theme') as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = 'oki-material-theme'
    style.setAttribute('data-oki-material-theme', '')
    document.head.appendChild(style)
  }
  style.textContent = css
}
