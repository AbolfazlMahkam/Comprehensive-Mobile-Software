import {
  DEFAULT_PALETTE_ID,
  THEME_PALETTES,
  getThemePalette,
  paletteCssVariables,
} from "./palettes";
import type { ThemePalette } from "./palettes";

export type ThemeMode = "auto" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const THEME_KEY = "mah.theme.v1";
const PALETTE_KEY = "mah.palette.v1";
const media =
  typeof window !== "undefined"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
const paletteVariables = new Set(
  THEME_PALETTES.flatMap((palette) => Object.keys(paletteCssVariables(palette))),
);

let mode: ThemeMode = readStoredMode();
let paletteId: string = readStoredPalette();
const listeners = new Set<() => void>();

function readStoredMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "auto" || saved === "light" || saved === "dark") return saved;
  } catch {}
  return "auto";
}

function readStoredPalette(): string {
  try {
    const saved = localStorage.getItem(PALETTE_KEY);
    if (saved && THEME_PALETTES.some((palette) => palette.id === saved)) {
      return saved;
    }
  } catch {}
  return DEFAULT_PALETTE_ID;
}

function resolved(value: ThemeMode): ResolvedTheme {
  if (value === "auto") return media?.matches ? "dark" : "light";
  return value;
}

function clearPaletteVariables(): void {
  const style = document.documentElement.style;
  for (const name of paletteVariables) style.removeProperty(name);
}

function applyPaletteVariables(palette: ThemePalette): void {
  clearPaletteVariables();
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(paletteCssVariables(palette))) {
    style.setProperty(name, value);
  }
}

function updateMetaThemeColor(background: string): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = background;
}

function paint(): void {
  const theme = resolved(mode);
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-palette", paletteId);

  const palette = getThemePalette(paletteId);
  // Palettes are all dark designs. In light mode the daylight theme stays in
  // charge, so remove any inline palette overrides.
  if (theme === "dark") applyPaletteVariables(palette);
  else clearPaletteVariables();

  updateMetaThemeColor(theme === "light" ? "#eef1f5" : palette.colors.background);
  for (const listener of listeners) listener();
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getThemeMode(): ThemeMode {
  return mode;
}

export function getResolvedTheme(): ResolvedTheme {
  return resolved(mode);
}

export function getThemePaletteId(): string {
  return paletteId;
}

export function getActivePalette(): ThemePalette {
  return getThemePalette(paletteId);
}

export function setThemeMode(value: ThemeMode): void {
  mode = value;
  paint();
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {}
}

export function setThemePalette(id: string): void {
  paletteId = getThemePalette(id).id;
  // Picking a palette is an explicit request to use it, so leave light mode.
  mode = "dark";
  paint();
  try {
    localStorage.setItem(PALETTE_KEY, paletteId);
    localStorage.setItem(THEME_KEY, mode);
  } catch {}
}

export function initTheme(): void {
  paint();
  const onChange = () => {
    if (mode === "auto") paint();
  };
  if (media) {
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", onChange);
    } else {
      media.addListener(onChange);
    }
  }
}
