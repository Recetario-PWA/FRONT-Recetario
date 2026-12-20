// Imagen de marca del negocio: color principal, favicon y nombre en la pestaña.
// Se aplica con la configuración que llega de la API y se guarda para el siguiente arranque (sin parpadeo).
export interface Branding {
  business_name?: string | null;
  primary_color?: string | null;
  favicon_url?: string | null;
}

const CACHE_KEY = 'brand_cache';
const HEX = /^#[0-9a-fA-F]{6}$/;

function mix(rgb: number[], target: number, amount: number): number[] {
  return rgb.map((c) => Math.round(c + (target - c) * amount));
}

const toHex = (rgb: number[]) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');

// Blanco o negro según cuál contraste mejor con el color de fondo
function contrastFor(rgb: number[]): string {
  const [r, g, b] = rgb;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#000000' : '#ffffff';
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
  const style = document.documentElement.style;
  if (color) {
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    style.setProperty('--ion-color-primary', color);
    style.setProperty('--ion-color-primary-rgb', rgb.join(', '));
    style.setProperty('--ion-color-primary-contrast', contrastFor(rgb));
    style.setProperty('--ion-color-primary-contrast-rgb', contrastFor(rgb) === '#000000' ? '0, 0, 0' : '255, 255, 255');
    style.setProperty('--ion-color-primary-shade', toHex(mix(rgb, 0, 0.12)));
    style.setProperty('--ion-color-primary-tint', toHex(mix(rgb, 255, 0.1)));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  } else {
    // Sin color propio: se vuelve al de la hoja de estilos
    ['', '-rgb', '-contrast', '-contrast-rgb', '-shade', '-tint'].forEach((s) => style.removeProperty(`--ion-color-primary${s}`));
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
