/**
 * MEMA — Vodacom Premium Red Token System
 * Single source of truth for color, typography, spacing, elevation & motion.
 *
 * Consumed by:
 * - T2 (app/globals.css) via `themeCssVariables` / `tailwindThemeTokens`
 * - Tailwind v4 `@theme` (CSS-first config, no tailwind.config.js)
 * - shadcn/new-york components via CSS vars (cssVariables: true)
 *
 * meng-to applied:
 * - landing-page: premium section rhythm + hero scale
 * - beautiful-shadows: layered neutral elevation + red glow variants
 * - glass-dark-ui: adapted to red (glassRed instead of dark frost)
 *
 * @see app/globals.css (DO NOT edit here — T2 owns that file)
 */

export type HexColor = `#${string}`

export interface VodacomColors {
  primary: HexColor
  primaryDark: HexColor
  primaryDarker: HexColor
  accent: HexColor
  dark: HexColor
  light: HexColor
  agri: HexColor
}

export interface FontTokens {
  display: string
  body: string
  mono: string
  displayWeight: number
  googleFontsUrl: string
}

export interface RadiusTokens {
  sm: string
  md: string
  lg: string
  xl: string
  full: string
  /** shadcn --radius base value */
  base: string
}

export interface ShadowTokens {
  soft: string
  card: string
  cardHover: string
  popover: string
  redGlow: string
  redGlowStrong: string
  hero: string
}

export interface MotionTokens {
  ease: [number, number, number, number]
  easeCss: string
  stagger: number
  durationFast: number
  durationBase: number
  durationSlow: number
  heroEntrance: string
  cardEntrance: string
}

export interface BreakpointTokens {
  sm: string
  md: string
  lg: string
  xl: string
  '2xl': string
}

/* ------------------------------------------------------------------ */
/* 1. Colors — Vodacom red primary, agri green accent-only             */
/* ------------------------------------------------------------------ */

/**
 * Core brand palette.
 * primary #E60000 is the dominant surface; agri #A2C523 reserved
 * for M-Kulima / agriculture badges only — never as primary CTA.
 */
export const colors = {
  primary: '#E60000',
  primaryDark: '#B91C1C',
  primaryDarker: '#7A0000',
  accent: '#EC4040',
  dark: '#111111',
  light: '#FFFFFF',
  agri: '#A2C523',
} as const satisfies VodacomColors

/** Extended red ramp for gradients, hovers, mesh blobs */
export const redScale = {
  50: '#FEF2F2',
  100: '#FEE2E2',
  200: '#FECACA',
  300: '#FCA5A5',
  400: '#EC4040',
  500: '#E60000',
  600: '#C8102E',
  700: '#B91C1C',
  800: '#7A0000',
  900: '#4A0000',
} as const

/** Neutral ink scale built around ink #111111 (TokenAlign) */
export const inkScale = {
  50: '#F7F8F8',
  100: '#EDEFF1',
  200: '#DDE1E5',
  300: '#C3CAD1',
  400: '#9AA3AD',
  500: '#6B7480',
  600: '#4B545F',
  700: '#111111',
  800: '#23282D',
  900: '#16191D',
} as const

/* ------------------------------------------------------------------ */
/* 2. Fonts — Syne 800 display + Manrope body                          */
/* ------------------------------------------------------------------ */

export const fonts: FontTokens = {
  display: "'Syne', 'Space Grotesk', sans-serif",
  body: "'Manrope', 'Geist', sans-serif",
  mono: "'Geist Mono', ui-monospace, monospace",
  displayWeight: 800,
  googleFontsUrl:
    'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Syne:wght@700;800&display=swap',
}

/* ------------------------------------------------------------------ */
/* 3. Radius — premium 1rem → 1.5rem                                   */
/* ------------------------------------------------------------------ */

export const radius: RadiusTokens = {
  sm: '0.75rem',
  md: '1rem',
  lg: '1.25rem',
  xl: '1.5rem',
  full: '9999px',
  base: '1rem',
}

/* ------------------------------------------------------------------ */
/* 4. Shadows — beautiful-shadows (layered neutral) + red glow         */
/* ------------------------------------------------------------------ */

export const shadows: ShadowTokens = {
  soft: '0 1px 2px rgb(17 17 17 / 0.05)',
  card: '0 1px 3px rgb(17 17 17 / 0.06), 0 8px 24px -8px rgb(17 17 17 / 0.12)',
  cardHover:
    '0 2px 6px rgb(17 17 17 / 0.08), 0 20px 44px -12px rgb(17 17 17 / 0.18)',
  popover:
    '0 4px 12px rgb(17 17 17 / 0.08), 0 24px 64px -16px rgb(17 17 17 / 0.22)',
  redGlow: '0 8px 32px -8px rgb(230 0 0 / 0.35)',
  redGlowStrong: '0 12px 48px -8px rgb(230 0 0 / 0.5)',
  hero: '0 32px 80px -24px rgb(230 0 0 / 0.35), 0 8px 24px -8px rgb(17 17 17 / 0.15)',
}

/* ------------------------------------------------------------------ */
/* 5. Motion — cinematic ease + stagger                                */
/* ------------------------------------------------------------------ */

export const motion: MotionTokens = {
  ease: [0.22, 1, 0.36, 1],
  easeCss: 'cubic-bezier(0.22, 1, 0.36, 1)',
  stagger: 0.08,
  durationFast: 0.25,
  durationBase: 0.6,
  durationSlow: 0.9,
  heroEntrance: 'fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both',
  cardEntrance: 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
}

/* ------------------------------------------------------------------ */
/* 6. Breakpoints                                                      */
/* ------------------------------------------------------------------ */

export const breakpoints: BreakpointTokens = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
}

/* ------------------------------------------------------------------ */
/* 7. Red mesh atmosphere — #E60000 @ 0.15 blobs                       */
/* ------------------------------------------------------------------ */

export const mesh = {
  /** Mesh blob stops used by hero / section backgrounds */
  blobPrimary: 'rgb(230 0 0 / 0.15)',
  blobAccent: 'rgb(236 64 64 / 0.12)',
  blobAgri: 'rgb(162 197 35 / 0.08)',
  heroGradient:
    'radial-gradient(60% 50% at 15% 10%, rgb(230 0 0 / 0.15), transparent 70%), radial-gradient(50% 45% at 85% 15%, rgb(236 64 64 / 0.12), transparent 70%), radial-gradient(70% 60% at 50% 100%, rgb(122 0 0 / 0.18), transparent 70%)',
  cardGradient: 'linear-gradient(135deg, #E60000 0%, #B91C1C 55%, #7A0000 100%)',
  textGradient: 'linear-gradient(135deg, #E60000, #EC4040)',
} as const

/* ------------------------------------------------------------------ */
/* 8. Glass — glass-dark-ui adapted to red                             */
/* ------------------------------------------------------------------ */

export const glass = {
  red: 'rgb(230 0 0 / 0.06)',
  redBorder: 'rgb(230 0 0 / 0.15)',
  redBlur: 'blur(20px)',
  light: 'rgb(255 255 255 / 0.8)',
  lightBorder: 'rgb(17 17 17 / 0.08)',
} as const

/* ------------------------------------------------------------------ */
/* 9. Landing-page premium rhythm (meng-to landing-page)               */
/* ------------------------------------------------------------------ */

export const layout = {
  container: '1280px',
  sectionGap: 'clamp(4rem, 8vw, 7.5rem)',
  heroTitle: 'clamp(2.75rem, 6vw, 5rem)',
  sectionTitle: 'clamp(2rem, 4vw, 3.25rem)',
} as const

/** Vertical → product → social-proof → pricing → FAQ → finale */
export const landingSections = [
  'hero',
  'trust-bar',
  'products',
  'showcase',
  'pricing',
  'testimonials',
  'faq',
  'cta',
] as const

export type LandingSection = (typeof landingSections)[number]

/* ------------------------------------------------------------------ */
/* 10. Product verticals (M2M / SME / FWA / VodaFibre / Lipa / M-Kulima)*/
/* ------------------------------------------------------------------ */

export interface ProductVertical {
  slug: string
  name: string
  tagline: string
  /** Use agri badge only when true (M-Kulima) */
  agriAccent?: boolean
}

export const productVerticals: ProductVertical[] = [
  { slug: 'm2m', name: 'M2M Connect', tagline: 'IoT SIMs & fleet telemetry at scale' },
  { slug: 'sme', name: 'SME Business', tagline: 'Bundles, cloud & devices for growing teams' },
  { slug: 'fwa', name: 'FWA 5G', tagline: 'Plug-and-play 5G home & office internet' },
  { slug: 'vodafibre', name: 'VodaFibre', tagline: 'Fibre to the home & business' },
  { slug: 'lipa', name: 'Lipa', tagline: 'Pay easily with M-PESA powered checkout' },
  { slug: 'm-kulima', name: 'M-Kulima', tagline: 'Smart farming insights & market access', agriAccent: true },
]

/* ------------------------------------------------------------------ */
/* 10b. Badges + hover — TokenAlign                                  */
/* promotion: white/ink (was pink #FFD9D9 family); red badges kept   */
/* hover: unified brand-dark #B91C1C                                */
/* ------------------------------------------------------------------ */

export const badges = {
  /** Promotion — neutral white/ink so it never clashes with red bands */
  promotion: { bg: '#FFFFFF', fg: '#111111', border: '#E5E5E5' },
  /** Red badges preserved */
  popular: { bg: '#E60000', fg: '#FFFFFF' },
  featuredRed: { bg: '#E60000', fg: '#FFFFFF' },
  featured: { bg: '#FFF1D6', fg: '#7A4A00', border: '#F0D9A8' },
  business: { bg: '#1C1C1C', fg: '#FFFFFF', border: '#333333' },
  new: { bg: '#111111', fg: '#FFFFFF' },
} as const

/** Unified hover primitive — always brand-dark #B91C1C */
export const hover = {
  primary: '#B91C1C',
} as const

/* ------------------------------------------------------------------ */
/* 11. Tailwind v4 @theme bridge + shadcn CSS vars (consumed by T2)    */
/* ------------------------------------------------------------------ */

/**
 * Tailwind v4 CSS-first theme mapping.
 * T2 injects these into `@theme inline` in app/globals.css.
 * Keys mirror `--color-*` / `--font-*` / `--shadow-*` tokens.
 */
export const tailwindThemeTokens = {
  '--color-brand': colors.primary,
  '--color-brand-dark': colors.primaryDark,
  '--color-brand-darker': colors.primaryDarker,
  '--color-brand-accent': colors.accent,
  '--color-ink': colors.dark,
  '--color-agri': colors.agri,
  '--font-display': fonts.display,
  '--font-sans': fonts.body,
  '--shadow-card': shadows.card,
  '--shadow-card-hover': shadows.cardHover,
  '--shadow-red-glow': shadows.redGlow,
} as const

/**
 * shadcn CSS variable overrides for T2.
 * Preserves existing var names; only swaps values to Vodacom red.
 * Agri green never becomes --primary — accent-only rule enforced.
 */
export const shadcnCssVariables = {
  '--primary': colors.primary,
  '--primary-foreground': colors.light,
  '--accent': colors.primary,
  '--accent-foreground': colors.light,
  '--destructive': colors.primary,
  '--destructive-foreground': colors.light,
  '--ring': colors.primary,
  '--chart-1': colors.primary,
  '--chart-2': colors.accent,
  '--sidebar-primary': colors.primary,
  '--sidebar-primary-foreground': colors.light,
  '--sidebar-ring': colors.primary,
  '--radius': radius.base,
} as const

/* ------------------------------------------------------------------ */
/* 12. Helpers with validation + error handling                        */
/* ------------------------------------------------------------------ */

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

function assertHex(value: string, label: string): asserts value is HexColor {
  if (!HEX_PATTERN.test(value)) {
    throw new Error(`[tokens] Invalid hex color for ${label}: "${value}"`)
  }
}

/** Validate every exported hex at import time — fail fast on typos */
function validatePalette(): void {
  const entries: Array<[string, string]> = [
    ...Object.entries(colors),
    ...Object.entries(redScale),
    ...Object.entries(inkScale),
  ]
  for (const [label, value] of entries) {
    assertHex(value, label)
  }
}

validatePalette()

/**
 * Convert hex to rgba() string.
 * @throws Error when hex is malformed or alpha is out of range
 */
export function hexToRgba(hex: string, alpha: number): string {
  assertHex(hex, 'hexToRgba()')
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
    throw new Error(`[tokens] hexToRgba() alpha must be 0-1, received: ${alpha}`)
  }
  const normalized = hex.length === 4
    ? hex.slice(1).split('').map((c) => c + c).join('')
    : hex.slice(1)
  const num = parseInt(normalized, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * Build a red mesh background style for hero / section shells.
 * Falls back to flat primary when inputs are invalid.
 */
export function redMeshBackground(opacity = 0.15): string {
  const safe = Number.isFinite(opacity) && opacity >= 0 && opacity <= 1 ? opacity : 0.15
  try {
    return [
      `radial-gradient(60% 50% at 15% 10%, ${hexToRgba(colors.primary, safe)}, transparent 70%)`,
      `radial-gradient(50% 45% at 85% 15%, ${hexToRgba(colors.accent, safe * 0.8)}, transparent 70%)`,
      `radial-gradient(70% 60% at 50% 100%, ${hexToRgba(colors.primaryDarker, safe + 0.03)}, transparent 70%)`,
    ].join(', ')
  } catch {
    return colors.primary
  }
}

/**
 * Stagger delay for card grids (meng-to cinematic cadence).
 * Negative / non-integer indexes return 0 instead of throwing,
 * so entrance animations never break a product grid.
 */
export function staggerDelay(index: number): number {
  if (!Number.isFinite(index) || index < 0) return 0
  return Math.round(Math.floor(index) * motion.stagger * 1000) / 1000
}

/**
 * Serialize shadcn overrides to a CSS block for T2 to inject.
 * Never throws — returns empty string when tokens are unavailable.
 */
export function buildShadcnCssBlock(): string {
  try {
    const lines = Object.entries(shadcnCssVariables).map(([k, v]) => `  ${k}: ${v};`)
    return `:root {\n${lines.join('\n')}\n}`
  } catch {
    return ''
  }
}

/* ------------------------------------------------------------------ */
/* 13. Default aggregated export                                       */
/* ------------------------------------------------------------------ */

const tokens = {
  colors,
  redScale,
  inkScale,
  fonts,
  radius,
  shadows,
  motion,
  breakpoints,
  mesh,
  glass,
  layout,
  landingSections,
  productVerticals,
  badges,
  hover,
  tailwindThemeTokens,
  shadcnCssVariables,
} as const

export default tokens
