// ─── Colour system ──────────────────────────────────────────────────────────
// Neutrals (paper, ink, surfaces) are shared by every accent. The accent is the
// brand colour: night navy with terracotta/peach text is Albor's identity and the
// default (same values as DAILY_PALETTE). Navy and Ochre
// are optional accents a user can pick later (theme picker) — the brand itself
// (store assets, share cards, notifications) always keeps the default.
//
// Every accent defines the same four roles per mode so any accent works in
// every component:
//   primary          – filled surfaces (buttons, selected pill, active states)
//   onPrimary        – text/icons on `primary` (contrast-checked, ≥ 4.5:1)
//   primaryText      – accent-coloured text/icons on the page background
//                      (≥ 4.5:1 on background; differs from primary when the
//                      fill is too light to be read as text, e.g. Ochre)
//   primaryContainer – soft tinted surface; `primaryText` must read on it
// Gold is no longer a brand colour: it is the `reward` role (streaks, badges,
// goal completed) so those moments stand out.

const NEUTRALS = {
  light: {
    readerAccent: '#C8733A',
    readerAccentText: '#9A5220',
    readerBorder: '#F0D9C8',
    background: '#F7F3EC',               // paper
    backgroundDark: '#EDE7DD',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerHigh: '#E4DDD2',
    cardBackground: '#FFFDF9',
    text: '#24211E',                     // warm ink (14.5:1 on paper)
    textSecondary: '#6B625A',            // warm grey (5.4:1 on paper)
    mutedText: '#8C837A',
    danger: '#B3261E',
    success: '#3A5F3C',
    border: '#E6DED3',
    divider: '#E6DED3',
    quoteHighlight: '#FFD166',
    reward: '#C89B3C',
    rewardText: '#8A6418',
    dawn: '#E9A94B',                     // sunrise gold: hero light, primary CTA on hero
    dawnText: '#8A5A0E',                 // dawn as text on paper (5.3:1)
    heroSurface: '#172B44',              // navy hero card
    heroBorder: '#172B44',
    onHero: '#F5F1E8',                   // primary text on the hero surface
    onHeroSoft: 'rgba(245,241,232,0.78)', // secondary text on the hero surface
    onDawn: '#2A1E08',                   // text on a dawn-filled button
    overlaySoft: 'rgba(0,0,0,0.03)',
    overlayDark: 'rgba(0,0,0,0.24)',
    modalOverlay: 'rgba(18,17,15,0.26)',
    modalSurface: '#FFFDF9',
    tabBarBackground: '#FBF8F2',
    tabBarBorder: 'rgba(0,0,0,0.06)',
    tabInactive: '#6B625A',
  },
  dark: {
    readerAccent: '#D18B66',
    readerAccentText: '#F0B58B',
    readerBorder: '#503C30',
    background: '#141413',
    backgroundDark: '#1C1B1A',
    surfaceContainerLowest: '#1C1B1A',
    surfaceContainerHigh: '#2A2927',
    cardBackground: '#201F1D',
    elevatedSurface: '#2A2927',
    text: '#F2EEE8',
    textSecondary: '#A8A29A',            // 6.5:1 on card
    mutedText: '#7E7870',
    danger: '#F06A4A',
    success: '#6FBF73',
    border: '#2F2E2B',
    divider: '#3A3936',
    quoteHighlight: '#FFD166',
    reward: '#E5C27A',
    rewardText: '#E5C27A',
    dawn: '#F0C170',
    dawnText: '#F0C170',
    heroSurface: '#1E3046',
    heroBorder: '#39495A',
    onHero: '#F5F1E8',
    onHeroSoft: 'rgba(245,241,232,0.78)',
    onDawn: '#2A1E08',
    overlaySoft: 'rgba(0,0,0,0.06)',
    overlayDark: 'rgba(0,0,0,0.4)',
    modalOverlay: 'rgba(0,0,0,0.4)',
    modalSurface: '#1C1B1A',
    tabBarBackground: 'rgba(20,20,19,0.94)',
    tabBarBorder: 'rgba(255,255,255,0.06)',
    tabInactive: '#9C968E',
  },
};

export const ACCENTS = {
  albor: {
    id: 'albor',
    light: {
      primary: '#172B44',                // same navy as DAILY_PALETTE
      onPrimary: '#FFF9EF',
      primaryText: '#A4431E',
      primaryContainer: '#F3E3D3',
      ctaGradientStart: '#172B44',          // flat CTA: no gradient
      ctaGradientEnd: '#172B44',
    },
    dark: {
      primary: '#FFC085',
      onPrimary: '#152233',
      primaryText: '#FFBE82',
      primaryContainer: '#2B3A4E',
      ctaGradientStart: '#FFC085',          // flat CTA: no gradient
      ctaGradientEnd: '#FFC085',
    },
  },
  navy: {
    id: 'navy',
    light: {
      primary: '#1F3A5C',
      onPrimary: '#FFFFFF',
      primaryText: '#1F3A5C',
      primaryContainer: '#E3E9F1',
      ctaGradientStart: '#1F3A5C',          // flat CTA: no gradient
      ctaGradientEnd: '#1F3A5C',
    },
    dark: {
      primary: '#8FB0D9',
      onPrimary: '#1A1A1A',
      primaryText: '#8FB0D9',
      primaryContainer: '#1E2A3A',
      ctaGradientStart: '#8FB0D9',          // flat CTA: no gradient
      ctaGradientEnd: '#8FB0D9',
    },
  },
  ochre: {
    id: 'ochre',
    light: {
      primary: '#D4952A',                // light fill → dark label (6.5:1)
      onPrimary: '#221C14',
      primaryText: '#8A5A0E',            // text variant (5.3:1 on paper)
      primaryContainer: '#F6E7C8',
      ctaGradientStart: '#D4952A',          // flat CTA: no gradient
      ctaGradientEnd: '#D4952A',
    },
    dark: {
      primary: '#E0A53C',
      onPrimary: '#1A1A1A',
      primaryText: '#E0A53C',
      primaryContainer: '#35291A',
      ctaGradientStart: '#E0A53C',          // flat CTA: no gradient
      ctaGradientEnd: '#E0A53C',
    },
  },
};

export const DEFAULT_ACCENT = 'albor';

export const buildPalette = (mode = 'light', accentId = DEFAULT_ACCENT) => {
  const m = mode === 'dark' ? 'dark' : 'light';
  const accent = (ACCENTS[accentId] || ACCENTS[DEFAULT_ACCENT])[m];
  return {
    ...NEUTRALS[m],
    ...accent,
    // Legacy aliases kept so existing screens keep working.
    activeNav: accent.primaryText,
  };
};

// Default (brand) palettes. Prefer useTheme().colors in components — it follows
// the user's chosen accent.
export const colors = {
  light: buildPalette('light', DEFAULT_ACCENT),
  dark: buildPalette('dark', DEFAULT_ACCENT),
};

// Home ("Keşfet"), Profile and tab bar palette, from the Rev 2.4 home design spec. Kept
// apart from the app palette so the other screens keep their current colours.
export const HOME_PALETTE = {
  light: {
    background: '#F6F1E7',
    card: '#FFFFFF',
    surfaceSoft: '#FBF8F2',              // Profile: Premium card, selectors, sheets
    border: '#E6DFD0',
    hairline: '#E5DEC9',                 // Profile rows and the tab bar's top line
    danger: '#B84A27',                   // reset / delete links, 4.6:1 on background
    brand: '#172B44',                    // selected chip, icons, rank numbers
    onBrand: '#FFFFFF',
    amber: '#E87A24',                    // progress, main button, Premium banner
    onAmber: '#FFFFFF',                  // 2.9:1, set by the design: keep it bold
    amberText: '#A8500C',                // small amber labels, 5.5:1 on card
    amberTrack: '#EADFCB',
    text: '#182335',
    textSecondary: '#5B6078',
    heroSurface: '#172B44',              // next-step card
    heroBorder: '#172B44',
    heroAccent: '#F0C170',
    onHero: '#FFFFFF',
    onHeroSoft: 'rgba(255,255,255,0.82)',
  },
  dark: {
    background: '#141413',
    card: '#201F1D',
    surfaceSoft: '#201F1D',
    border: '#34322E',
    hairline: '#34322E',
    danger: '#F06A4A',
    brand: '#FFC085',
    onBrand: '#152233',
    amber: '#E87A24',
    onAmber: '#FFFFFF',
    amberText: '#F0A264',
    amberTrack: '#34322E',
    text: '#F2EEE8',
    textSecondary: '#A8A29A',
    heroSurface: '#1E3046',
    heroBorder: '#39495A',
    heroAccent: '#F0C170',
    onHero: '#F5F1E8',
    onHeroSoft: 'rgba(245,241,232,0.8)',
  },
};

// "Story of the day" home (Albor design kit, tokens.json). Kept apart from
// HOME_PALETTE so the new home cannot restyle the other tabs.
export const DAILY_PALETTE = {
  light: {
    page: '#FFF9EF',
    surface: '#F3EBDD',
    title: '#182335',
    body: '#413F3C',
    muted: '#625F5C',
    accent: '#A4431E',
    divider: '#DDD4C7',
    primary: '#172B44',
    onPrimary: '#FFF9EF',
  },
  dark: {
    page: '#101E30',
    surface: '#1E3046',
    title: '#FFF5E6',
    body: '#D6DCE4',
    muted: '#AFBED0',
    accent: '#FFBE82',
    divider: '#39495A',
    primary: '#FFC085',
    onPrimary: '#152233',
  },
};

// Veil behind sheets and dialogs, and the corner radius of bottom sheets.
export const SCRIM = 'rgba(3, 13, 32, 0.67)';
export const SHEET_RADIUS = 26;

// The app palette with its page, surface, text and accent roles taken from
// DAILY_PALETTE, for screens written against useTheme().colors.
export const withDailyPalette = (base, isDark) => {
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  return {
    ...base,
    background: c.page,
    backgroundDark: c.surface,
    cardBackground: c.surface,
    surfaceContainerHigh: c.surface,
    primaryContainer: c.surface,
    text: c.title,
    textSecondary: c.muted,
    border: c.divider,
    primary: c.primary,
    onPrimary: c.onPrimary,
    primaryText: c.accent,
  };
};

// [fontFamily, size, lineHeight] per text role, from tokens.json.
export const DAILY_TYPE = {
  hero: ['Lora_700Bold', 33.5, 37],
  section: ['Lora_700Bold', 23, 29],
  storyRow: ['Lora_700Bold', 16, 21],
  quote: ['Lora_400Regular_Italic', 17, 23],
  body: ['Inter_400Regular', 15, 21],
  meta: ['Inter_400Regular', 13, 18],
  eyebrow: ['Inter_700Bold', 11, 15],
  button: ['Inter_700Bold', 16, 22],
};

// Picks the most readable text colour (#1A1A1A vs #FFFFFF) for a given filled
// background using WCAG relative luminance. Used wherever a pill/badge/button is
// filled with a variable accent colour (e.g. per-category gold/blue/green), so
// the label always meets contrast instead of being hardcoded to white.
export const readableTextOn = (background) => {
  if (!background || typeof background !== 'string' || background[0] !== '#') {
    return '#FFFFFF';
  }
  let hex = background.slice(1);
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  if (hex.length !== 6) return '#FFFFFF';

  const channel = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = channel(parseInt(hex.slice(0, 2), 16));
  const g = channel(parseInt(hex.slice(2, 4), 16));
  const b = channel(parseInt(hex.slice(4, 6), 16));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  // Luminance of the two candidate text colours (#1A1A1A ≈ 0.0103, #FFFFFF = 1).
  const contrastDark = (L + 0.05) / (0.0103 + 0.05);
  const contrastWhite = (1 + 0.05) / (L + 0.05);
  return contrastDark >= contrastWhite ? '#1A1A1A' : '#FFFFFF';
};

// Returns a darker shade of a hex colour by the given fraction (0-1).
// Used to nudge a too-light filled background a shade richer so that
// readableTextOn() reliably resolves to white instead of landing on the
// black/white tie-break line — keeps text colour contrast-driven rather
// than hardcoded.
export const darkenHex = (hex, amount = 0.35) => {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return hex;

  const factor = 1 - amount;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
  const r = parseInt(h.slice(0, 2), 16) * factor;
  const g = parseInt(h.slice(2, 4), 16) * factor;
  const b = parseInt(h.slice(4, 6), 16) * factor;
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

export const typography = {
  fonts: {
    heading: 'PlayfairDisplay',
    headingItalic: 'PlayfairDisplay-Italic',
    body: 'Inter',
  },
  sizes: {
    badge: 10,
    ui: 13,
    meta: 15,
    body: 17,
    categoryPill: 18,
    button: 18,
    quote: 18,
    headingSmall: 22,
    headingLarge: 26,
    screenTitle: 28,
    heroTitle: 34,
  },
  // Scale for new and redesigned screens (see TASARIM_YAPILACAKLAR.md, G3).
  scale: { caption: 12, label: 14, body: 16, title: 20, display: 26 },
  spacing: {
    screenTitleLineHeight: 34,
    bodyLineHeight: 28,
    quoteLineHeight: 30,
    badgeLetterSpacing: 0.5,
    bodyLetterSpacing: 0.2,
  }
};

export const layout = {
  radius: {
    button: 14,
    card: 22,
    featuredCard: 24,
    categoryPill: 25,
    thumb: 8,
    full: 999,
  },
  heights: {
    buttonPrimary: 52,
    buttonSecondary: 44,
    categoryPill: 50,
    bottomNav: 92,
    featuredCard: 390,
  },
  padding: {
    horizontal: 20,
    vertical: 16,
    cardGap: 16,
    screenTop: 12,
  },
  borderWidth: 0.5,
  featuredCardWidth: 0.46,
};

export default {
  typography,
  layout,
};
