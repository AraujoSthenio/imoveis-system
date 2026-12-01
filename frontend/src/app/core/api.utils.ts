import { environment } from '../../environments/environment';
import { PropertyType, ThemeConfig, ThemeFont, ThemeRadius, TransactionType } from './models';

const apiOrigin = environment.apiUrl.replace(/\/api\/?$/, '');

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) {
    return null;
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${apiOrigin}${path.startsWith('/') ? path : '/' + path}`;
}

export function extractErrorMessage(err: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (typeof err === 'object' && err !== null && 'error' in err) {
    const inner = (err as { error?: unknown }).error;
    if (typeof inner === 'object' && inner !== null && 'message' in inner) {
      const msg = (inner as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg;
      }
    }
  }
  return fallback;
}

const FONT_MAP: Record<ThemeFont, string> = {
  SANS: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  SERIF: "Georgia, 'Times New Roman', serif",
  ROUNDED: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif"
};

const RADIUS_MAP: Record<ThemeRadius, string> = {
  SHARP: '4px',
  SOFT: '12px',
  PILL: '20px'
};

export function applyTheme(theme?: ThemeConfig | null): void {
  const root = document.documentElement;
  if (!theme) {
    resetTheme();
    return;
  }
  root.style.setProperty('--brand-primary', theme.primary || '#0f766e');
  root.style.setProperty('--brand-accent', theme.accent || '#c2410c');
  root.style.setProperty('--brand-surface', theme.surface || '#f6f3ee');
  root.style.setProperty('--brand-ink', theme.ink || '#1c1917');
  root.style.setProperty('--brand-font', FONT_MAP[theme.font] ?? FONT_MAP.SANS);
  root.style.setProperty('--brand-radius', RADIUS_MAP[theme.radius] ?? RADIUS_MAP.SOFT);
}

export function resetTheme(): void {
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', '#0f766e');
  root.style.setProperty('--brand-accent', '#c2410c');
  root.style.setProperty('--brand-surface', '#f8fafc');
  root.style.setProperty('--brand-ink', '#0f172a');
  root.style.setProperty('--brand-font', FONT_MAP.SANS);
  root.style.setProperty('--brand-radius', RADIUS_MAP.SOFT);
}

export function transactionLabel(type: TransactionType): string {
  return type === 'SALE' ? 'Venda' : 'Aluguel';
}

export function propertyTypeLabel(type: PropertyType): string {
  switch (type) {
    case 'APARTMENT':
      return 'Apartamento';
    case 'HOUSE':
      return 'Casa';
    case 'COMMERCIAL':
      return 'Comercial';
    case 'LAND':
      return 'Terreno';
    case 'OTHER':
      return 'Outro';
  }
}

export function whatsappLink(phoneOrWhatsapp?: string | null, text?: string): string | null {
  if (!phoneOrWhatsapp) {
    return null;
  }
  const digits = phoneOrWhatsapp.replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  const full = digits.length <= 11 ? `55${digits}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${full}${query}`;
}
