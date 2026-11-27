import { db, jsonError } from '@/lib/supabase';
import { shapeMenu } from '@/lib/shape';
import { forbidden, restaurantOf, roleOf } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const { data, error } = await db()
    .from('menus')
    .select('id,restaurant_id,date,price,phone,notes,languages,sent_at,menu_items(dish_id,course,position)')
    .eq('date', date)
    .eq('restaurant_id', restaurantOf(req))
    .maybeSingle();
  if (error) return jsonError(error);
  return Response.json(data ? shapeMenu(data as never) : null);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ date: string }> }) {
  if (roleOf(_req) !== 'admin') return forbidden();
  const { date } = await params;
  const { error } = await db().from('menus').delete().eq('date', date).eq('restaurant_id', restaurantOf(_req));
  if (error) return jsonError(error);
  return Response.json({ ok: true });
}
