import { db, jsonError } from '@/lib/supabase';
import { shapeMenu, type MenuRow } from '@/lib/shape';
import { restaurantOf } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Todos los menús (con sus platos), más recientes primero. ?from=YYYY-MM-DD opcional */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const from = url.searchParams.get('from');
  const all = url.searchParams.get('r') === 'all' && req.headers.get('x-role') === 'admin';
  let q = db().from('menus').select('id,restaurant_id,date,price,phone,notes,languages,sent_at,menu_items(dish_id,course,position)').order('date', { ascending: false });
  if (!all) q = q.eq('restaurant_id', restaurantOf(req));
  if (from) q = q.gte('date', from);
  const { data, error } = await q.limit(5000);
  if (error) return jsonError(error);
  return Response.json((data as MenuRow[]).map(shapeMenu));
}

export async function POST(req: Request) {
  const b = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date ?? '')) return jsonError('Fecha no válida', 400);
  const { error } = await db().rpc('save_menu', { p: { ...b, restaurant_id: restaurantOf(req, b.restaurant_id ?? null) } });
  if (error) return jsonError(error);
  return Response.json({ ok: true });
}
