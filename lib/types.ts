export type Course = 'primero' | 'segundo' | 'postre';
export const COURSES: Course[] = ['primero', 'segundo', 'postre'];

export type Lang = 'es' | 'ca' | 'en' | 'de';
export const LANGS: Lang[] = ['es', 'ca', 'en', 'de'];

export interface Dish {
  id: string;
  course: Course;
  name_es: string;
  name_ca: string | null;
  name_en: string | null;
  name_de: string | null;
  allergens: number[];
  allergens_reviewed: boolean;
  tags: string[];
  active: boolean;
  /** Restaurantes donde se sirve (talamanca, la-brasa, la-guineu…) */
  restaurants?: string[];
}

export interface MenuItem {
  dish_id: string;
  course: Course;
  position: number;
}

export interface Menu {
  id?: string;
  restaurant_id?: string;
  date: string; // YYYY-MM-DD
  price: number;
  phone: string;
  notes: string | null;
  languages: Lang[];
  items: MenuItem[];
  sent_at?: string | null;
}

export interface Settings {
  restaurant_name: string;
  phone: string;
  default_price: number;
  languages: Lang[];
  repeat_days: number;
  offices_whatsapp?: string | null;
  email_office?: string | null;
  email_instagram?: string | null;
  role?: 'admin' | 'maitre' | null;
  restaurant_id?: string;
  template?: string;
  logo?: string | null;
  restaurants?: { id: string; name: string }[];
}

/** Datos de marca para la hoja y la historia. */
export interface Brand { name: string; logo?: string | null; template?: string }
export const brandOf = (s?: Partial<Settings> | null): Brand => ({ name: s?.restaurant_name ?? 'El Hostal Talamanca', logo: s?.logo, template: s?.template });

export function dishName(d: Pick<Dish, 'name_es' | 'name_ca' | 'name_en' | 'name_de'>, lang: Lang): string | null {
  const v = d[`name_${lang}` as const];
  return v && v.trim() ? v.trim() : null;
}
