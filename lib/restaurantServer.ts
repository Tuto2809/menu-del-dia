import 'server-only';
import { db } from '@/lib/supabase';

export interface RestaurantRow {
  id: string; name: string; phone: string; price: number | string;
  email_office: string | null; email_instagram: string | null; offices_whatsapp: string | null;
  template: string; logo: string | null; sort: number; active: boolean;
}

/** Ajustes globales + los del restaurante, con la forma que usa la app (Settings). */
export async function settingsFor(restaurant: string) {
  const [{ data: g, error: e1 }, { data: r, error: e2 }, { data: all, error: e3 }] = await Promise.all([
    db().from('settings').select('languages,repeat_days').eq('id', 1).single(),
    db().from('restaurants').select('*').eq('id', restaurant).maybeSingle(),
    db().from('restaurants').select('id,name,sort').eq('active', true).order('sort'),
  ]);
  if (e1 || e2 || e3) throw e1 || e2 || e3;
  if (!r) throw new Error('Restaurante no encontrado');
  const row = r as RestaurantRow;
  return {
    restaurant_id: row.id,
    restaurant_name: row.name,
    phone: row.phone,
    default_price: Number(row.price),
    email_office: row.email_office,
    email_instagram: row.email_instagram,
    offices_whatsapp: row.offices_whatsapp,
    template: row.template,
    logo: row.logo,
    languages: g.languages,
    repeat_days: g.repeat_days,
    restaurants: (all ?? []).map((x) => ({ id: x.id as string, name: x.name as string })),
  };
}
