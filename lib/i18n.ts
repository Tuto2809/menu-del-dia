import type { Course, Lang } from './types';

export const LANG_NAMES: Record<Lang, string> = {
  es: 'Castellano',
  ca: 'Català',
  en: 'English',
  de: 'Deutsch',
};

export const LANG_LOCALE: Record<Lang, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  en: 'en-GB',
  de: 'de-DE',
};

interface SheetLabels {
  title: string;
  courses: Record<Course, string>;
  phone: string;
  price: string;
  vat: string;
  allergens: string;
}

export const LABELS: Record<Lang, SheetLabels> = {
  es: {
    title: 'Menú del día',
    courses: { primero: 'Primer Plato', segundo: 'Segundo Plato', postre: 'Postre' },
    phone: 'Teléfono de Reservas',
    price: 'Precio',
    vat: 'IVA incluido',
    allergens: 'Alérgenos',
  },
  ca: {
    title: 'Menú del dia',
    courses: { primero: 'Primer Plat', segundo: 'Segon Plat', postre: 'Postres' },
    phone: 'Telèfon de Reserves',
    price: 'Preu',
    vat: 'IVA inclòs',
    allergens: 'Al·lèrgens',
  },
  en: {
    title: 'Menu of the day',
    courses: { primero: 'Starter', segundo: 'Main Course', postre: 'Dessert' },
    phone: 'Reservations',
    price: 'Price',
    vat: 'VAT included',
    allergens: 'Allergens',
  },
  de: {
    title: 'Tagesmenü',
    courses: { primero: 'Vorspeise', segundo: 'Hauptgericht', postre: 'Dessert' },
    phone: 'Reservierungen',
    price: 'Preis',
    vat: 'inkl. MwSt.',
    allergens: 'Allergene',
  },
};

/** "5 de Noviembre del 2026" (mismo estilo que el documento original) */
export function formatSheetDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const month = new Intl.DateTimeFormat(LANG_LOCALE[lang], { month: 'long', timeZone: 'UTC' }).format(date);
  const cap = month.charAt(0).toUpperCase() + month.slice(1);
  switch (lang) {
    case 'es':
      return `${d} de ${cap} del ${y}`;
    case 'ca': {
      const de = /^[aeiouàèéíòóú]/i.test(month) ? "d'" : 'de ';
      return `${d} ${de}${cap} del ${y}`;
    }
    case 'en':
      return `${d} ${cap} ${y}`;
    case 'de':
      return `${d}. ${cap} ${y}`;
  }
}

export function formatPrice(n: number, lang: Lang = 'es'): string {
  return new Intl.NumberFormat(LANG_LOCALE[lang], { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' €';
}
