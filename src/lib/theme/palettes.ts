export type PaletteColors = {
  primary: string;
  secondary: string;
  foreground: string;
  muted: string;
  surface: string;
  background: string;
};

export type ThemePalette = {
  id: string;
  name: string;
  colors: PaletteColors;
};

export const DEFAULT_PALETTE_ID = 'tomorrow-night-burns';

/**
 * The default palette mirrors the original Tomorrow Night Burns tokens in
 * style.css. Other palettes are applied as overrides at runtime.
 */
export const THEME_PALETTES: ThemePalette[] = [
  {
    id: DEFAULT_PALETTE_ID,
    name: 'Tomorrow Night Burns',
    colors: {
      primary: '#fc595f',
      secondary: '#832e31',
      foreground: '#f5f5f5',
      muted: '#a1b0b8',
      surface: '#252525',
      background: '#151515',
    },
  },
  {
    id: 'crimson-eclipse',
    name: 'Crimson Eclipse',
    colors: {
      primary: '#E05272',
      secondary: '#852A44',
      foreground: '#F5F0F6',
      muted: '#B9A7B2',
      surface: '#271D23',
      background: '#130F13',
    },
  },
  {
    id: 'obsidian-ember',
    name: 'Obsidian Ember',
    colors: {
      primary: '#C34A50',
      secondary: '#7F272E',
      foreground: '#F1F1EF',
      muted: '#9B989E',
      surface: '#232325',
      background: '#111112',
    },
  },
  {
    id: 'blood-moon',
    name: 'Blood Moon',
    colors: {
      primary: '#D64B4E',
      secondary: '#75272B',
      foreground: '#F6EAE9',
      muted: '#B8A6A3',
      surface: '#29201F',
      background: '#120F10',
    },
  },
  {
    id: 'ashen-rose',
    name: 'Ashen Rose',
    colors: {
      primary: '#D77D83',
      secondary: '#8D404A',
      foreground: '#F6EDEC',
      muted: '#B6A7A3',
      surface: '#2C2223',
      background: '#191617',
    },
  },
  {
    id: 'iron-orchid',
    name: 'Iron Orchid',
    colors: {
      primary: '#A88ABF',
      secondary: '#645077',
      foreground: '#F3EFF5',
      muted: '#A8A9B4',
      surface: '#26252C',
      background: '#141416',
    },
  },
  {
    id: 'velvet-dusk',
    name: 'Velvet Dusk',
    colors: {
      primary: '#B77BAA',
      secondary: '#71466E',
      foreground: '#F1EEF4',
      muted: '#B2A6B7',
      surface: '#2A232E',
      background: '#17141A',
    },
  },
  {
    id: 'solar-ash',
    name: 'Solar Ash',
    colors: {
      primary: '#D6AE57',
      secondary: '#8A6937',
      foreground: '#F5EFE6',
      muted: '#B7B1A1',
      surface: '#292824',
      background: '#171512',
    },
  },
  {
    id: 'midnight-copper',
    name: 'Midnight Copper',
    colors: {
      primary: '#D18B60',
      secondary: '#87543E',
      foreground: '#F4EAE2',
      muted: '#B9AAA1',
      surface: '#2B261E',
      background: '#171412',
    },
  },
  {
    id: 'carbon-bloom',
    name: 'Carbon Bloom',
    colors: {
      primary: '#8EBA9E',
      secondary: '#466B5A',
      foreground: '#EFF4F0',
      muted: '#A7B3AD',
      surface: '#232A28',
      background: '#131616',
    },
  },
  {
    id: 'frozen-ember',
    name: 'Frozen Ember',
    colors: {
      primary: '#89B7B8',
      secondary: '#5D7679',
      foreground: '#F0F6F9',
      muted: '#A3B7B7',
      surface: '#1F2D2D',
      background: '#121719',
    },
  },
  {
    id: 'dark-amethyst',
    name: 'Dark Amethyst',
    colors: {
      primary: '#AA83D0',
      secondary: '#6D4D91',
      foreground: '#F5ECF8',
      muted: '#B3A8C7',
      surface: '#282131',
      background: '#15121B',
    },
  },
  {
    id: 'neon-cinder',
    name: 'Neon Cinder',
    colors: {
      primary: '#B69BC7',
      secondary: '#6A536D',
      foreground: '#F0F4F9',
      muted: '#A9B1BA',
      surface: '#22262B',
      background: '#121416',
    },
  },
  {
    id: 'monochrome-static',
    name: 'Monochrome Static',
    colors: {
      primary: '#C6C6C6',
      secondary: '#666666',
      foreground: '#F5F5F5',
      muted: '#A7A6A7',
      surface: '#242424',
      background: '#111111',
    },
  },
  {
    id: 'sable-horizon',
    name: 'Sable Horizon',
    colors: {
      primary: '#B59A78',
      secondary: '#76604A',
      foreground: '#F5EFEA',
      muted: '#B5ADA7',
      surface: '#292929',
      background: '#171717',
    },
  },
  {
    id: 'deep-garnet',
    name: 'Deep Garnet',
    colors: {
      primary: '#CA5579',
      secondary: '#772B4E',
      foreground: '#F5EBF1',
      muted: '#B8A4AF',
      surface: '#291A21',
      background: '#160E13',
    },
  },
];

const PALETTE_BY_ID = new Map(THEME_PALETTES.map((palette) => [palette.id, palette]));

export function getThemePalette(id: string | null | undefined): ThemePalette {
  return (id ? PALETTE_BY_ID.get(id) : undefined) ?? PALETTE_BY_ID.get(DEFAULT_PALETTE_ID)!;
}

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const value = hex.trim().replace(/^#/, '');
  const full = value.length === 3
    ? value.split('').map((part) => part + part).join('')
    : value;
  if (!/^[0-9a-f]{6}$/i.test(full)) return [0, 0, 0];
  const number = Number.parseInt(full, 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function channel(value: number): string {
  return Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0');
}

function rgbToHex([r, g, b]: Rgb): string {
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

/** Blend `from` to `to`; weight 0 keeps `from`, weight 1 returns `to`. */
export function mixColor(from: string, to: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  const t = Math.min(1, Math.max(0, weight));
  return rgbToHex([
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t,
  ]);
}

export function withAlpha(color: string, alpha: number): string {
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * CSS custom properties that restyle the whole interface for a palette.
 * The default palette intentionally returns no overrides: its values already
 * live in style.css, so the original design stays byte-for-byte identical.
 */
export function paletteCssVariables(palette: ThemePalette): Record<string, string> {
  if (palette.id === DEFAULT_PALETTE_ID) return {};

  const { primary, secondary, foreground, muted, surface, background } = palette.colors;
  const accentStrong = mixColor(primary, foreground, 0.18);
  const accentActive = mixColor(secondary, background, 0.12);
  const success = mixColor(secondary, primary, 0.25);
  const warning = mixColor(primary, foreground, 0.08);
  const info = mixColor(muted, primary, 0.2);
  const brightBlack = mixColor(muted, background, 0.45);
  const cool = mixColor(muted, primary, 0.25);

  const glassTintSoft = withAlpha(mixColor(surface, background, 0.25), 0.42);
  const glassTint = withAlpha(surface, 0.56);
  const glassTintStrong = withAlpha(mixColor(surface, foreground, 0.04), 0.76);
  const glassTintDeep = withAlpha(background, 0.66);
  const glassEdge = withAlpha(foreground, 0.16);
  const glassEdgeSoft = withAlpha(foreground, 0.08);
  const glassEdgeDark = withAlpha(background, 0.55);
  const glassSheen = withAlpha(foreground, 0.22);

  const accentGlow = [
    `inset 0 1px 0 ${withAlpha(foreground, 0.42)}`,
    `inset 0 -8px 18px -10px ${withAlpha(secondary, 0.6)}`,
    '0 2px 6px rgba(0, 0, 0, 0.3)',
    `0 14px 34px -14px ${withAlpha(primary, 0.6)}`,
  ].join(', ');

  const focusRing = [
    `0 0 0 1px ${withAlpha(primary, 0.7)}`,
    `0 0 0 4px ${withAlpha(primary, 0.2)}`,
    `0 0 30px -8px ${withAlpha(primary, 0.45)}`,
  ].join(', ');

  return {
    '--tnb-background': background,
    '--tnb-surface': surface,
    '--tnb-foreground': muted,
    '--tnb-white': foreground,
    '--tnb-selection': muted,
    '--tnb-cursor': accentStrong,
    '--tnb-red': secondary,
    '--tnb-green': success,
    '--tnb-yellow': warning,
    '--tnb-blue': primary,
    '--tnb-purple': mixColor(primary, foreground, 0.35),
    '--tnb-cyan': info,
    '--tnb-bright-black': brightBlack,

    '--atmo-warm': withAlpha(primary, 0.16),
    '--atmo-ember': withAlpha(secondary, 0.22),
    '--atmo-cool': withAlpha(cool, 0.14),
    '--atmo-shade': withAlpha(background, 0.46),

    '--glass-tint-soft': glassTintSoft,
    '--glass-tint': glassTint,
    '--glass-tint-strong': glassTintStrong,
    '--glass-tint-deep': glassTintDeep,
    '--glass-edge': glassEdge,
    '--glass-edge-soft': glassEdgeSoft,
    '--glass-edge-dark': glassEdgeDark,
    '--glass-sheen': glassSheen,

    '--accent-glow': accentGlow,
    '--focus-ring': focusRing,

    '--bg': background,
    '--surface': glassTint,
    '--surface-strong': glassTintStrong,
    '--surface-2': glassTintSoft,
    '--surface-3': withAlpha(mixColor(background, surface, 0.18), 0.26),
    '--hover': withAlpha(foreground, 0.08),
    '--fg': foreground,
    '--muted': muted,
    '--line': withAlpha(foreground, 0.1),
    '--line-strong': withAlpha(foreground, 0.2),
    '--glass-border': glassEdge,
    '--accent': primary,
    '--accent-strong': accentStrong,
    '--accent-active': accentActive,
    '--accent-fg': background,
    '--accent-soft': withAlpha(primary, 0.14),
    '--danger': primary,
    '--success': success,
    '--warning': warning,
    '--info': info,
    '--selection': muted,
    '--crosshair-color': primary,
    '--crosshair-halo': withAlpha(background, 0.9),

    '--ui-panel-bg': withAlpha(mixColor(surface, background, 0.25), 0.62),
    '--ui-panel-border': withAlpha(foreground, 0.14),
    '--ui-panel-shadow': '0 18px 44px -28px rgba(0, 0, 0, 0.78)',
    '--ui-card-bg': withAlpha(foreground, 0.05),
    '--ui-card-border': withAlpha(foreground, 0.09),
    '--ui-card-hover': withAlpha(foreground, 0.08),
    '--ui-well-bg': withAlpha(background, 0.16),
    '--ui-well-border': withAlpha(foreground, 0.09),
    '--ui-accent': `linear-gradient(160deg, ${mixColor(primary, foreground, 0.08)}, ${mixColor(secondary, background, 0.08)})`,
  };
}
