// Imagen de marca del negocio: color principal, fondos a juego, favicon y nombre en la pestaña.
// Se aplica con la configuración que llega de la API y se guarda para el siguiente arranque (sin parpadeo).
export interface Branding {
  business_name?: string | null;
  primary_color?: string | null;
  favicon_url?: string | null;
}

const CACHE_KEY = 'brand_cache';
const STYLE_ID = 'brand-style';
const HEX = /^#[0-9a-fA-F]{6}$/;

type Rgb = [number, number, number];
type Hsl = [number, number, number]; // h 0-360, s y l 0-1

function hexToRgb(hex: string): Rgb {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

function rgbToHsl([r, g, b]: Rgb): Hsl {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb([h, s, l]: Hsl): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as Rgb;
}

const toHex = (rgb: Rgb) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
const hsl = (h: number, s: number, l: number) => toHex(hslToRgb([h, s, l]));
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// Blanco o negro según cuál contraste mejor con el color de fondo
const contrastFor = ([r, g, b]: Rgb) => ((0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.75 ? '#000000' : '#ffffff');

/** Variables del color principal para un modo (claro u oscuro). */
function primaryVars(color: string, dark: boolean): string {
  let rgb = hexToRgb(color);
  let [h, s, l] = rgbToHsl(rgb);
  // En oscuro, un color muy oscuro se perdería sobre el fondo: se aclara
  if (dark && l < 0.4) {
    l = 0.55;
    rgb = hslToRgb([h, s, l]);
  }
  const base = toHex(rgb);
  const shade = dark ? hsl(h, s, clamp(l + 0.1, 0, 0.9)) : hsl(h, s, clamp(l - 0.07, 0, 1));
  const tint = dark ? hsl(h, s, clamp(l - 0.07, 0, 1)) : hsl(h, s, clamp(l + 0.06, 0, 0.95));
  const contrast = contrastFor(rgb);
  return `--ion-color-primary:${base};--ion-color-primary-rgb:${rgb.join(',')};` +
    `--ion-color-primary-contrast:${contrast};--ion-color-primary-contrast-rgb:${contrast === '#000000' ? '0,0,0' : '255,255,255'};` +
    `--ion-color-primary-shade:${shade};--ion-color-primary-tint:${tint};--app-on-primary:${contrast};`;
}

/** Fondos, tarjetas, campos y textos con el tono del color principal (poco saturados para no cansar). */
function surfaceVars(color: string, dark: boolean): string {
  const [h, sat] = rgbToHsl(hexToRgb(color));
  // Colores casi grises (negro, gris, blanco) dan fondos neutros
  const s = sat < 0.08 ? 0.03 : clamp(sat * 0.8, 0.15, 0.35);
  const rgbOf = (hex: string) => hexToRgb(hex).join(',');

  if (dark) {
    const bg = hsl(h, s * 0.45, 0.06), surface = hsl(h, s * 0.4, 0.105), field = hsl(h, s * 0.4, 0.17);
    return `--app-bg:${bg};--app-surface:${surface};--app-field:${field};--app-hero:${hsl(h, s * 0.45, 0.13)};` +
      `--app-text:${hsl(h, s * 0.5, 0.93)};--app-muted:${hsl(h, s * 0.25, 0.66)};` +
      `--ion-background-color:${bg};--ion-background-color-rgb:${rgbOf(bg)};` +
      `--ion-item-background:${surface};--ion-card-background:${surface};--ion-toolbar-background:${bg};--ion-tab-bar-background:${surface};` +
      `--ion-color-light:${field};--ion-color-light-rgb:${rgbOf(field)};--ion-text-color:${hsl(h, s * 0.5, 0.93)};`;
  }
  return `--app-bg:${hsl(h, s, 0.95)};--app-surface:#ffffff;--app-field:${hsl(h, s, 0.96)};--app-hero:${hsl(h, s, 0.91)};` +
    `--app-text:${hsl(h, s * 0.6, 0.15)};--app-muted:${hsl(h, s * 0.2, 0.43)};` +
    `--app-shadow:0 4px 16px ${hsl(h, s, 0.3)}14;`;
}

function setLink(rel: string, href: string): void {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.removeAttribute('type');
  link.href = href;
}

export function applyBranding(brand: Branding | null, save = true): void {
  if (!brand || typeof document === 'undefined') return;

  const color = brand.primary_color && HEX.test(brand.primary_color) ? brand.primary_color : null;
  let style = document.getElementById(STYLE_ID);
  if (color) {
    // Una hoja propia, para poder dar valores distintos al modo claro y al oscuro.
    // Los selectores repetidos le dan más peso que los de global.scss, sea cual sea el orden de carga.
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent =
      `:root:root{${primaryVars(color, false)}${surfaceVars(color, false)}}` +
      `html.ion-palette-dark.ion-palette-dark.ion-palette-dark.ion-palette-dark{${primaryVars(color, true)}${surfaceVars(color, true)}}`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  } else {
    // Sin color propio: se vuelve al de la hoja de estilos
    style?.remove();
  }

  if (brand.favicon_url) {
    setLink('icon', brand.favicon_url);
    setLink('apple-touch-icon', brand.favicon_url);
  }
  if (brand.business_name) document.title = brand.business_name;

  if (save) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        business_name: brand.business_name ?? null,
        primary_color: color,
        favicon_url: brand.favicon_url ?? null,
      }));
    } catch { /* sin almacenamiento: no pasa nada */ }
  }
}

export function applyCachedBranding(): void {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) applyBranding(JSON.parse(raw), false);
  } catch { /* caché dañada: se ignora */ }
}
