import { db, jsonError } from '@/lib/supabase';
import { pickDish } from '@/lib/shape';
import { forbidden, roleOf } from '@/lib/session';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (roleOf(req) !== 'admin') return forbidden();
  const { id } = await params;
  const body = { ...pickDish(await req.json()), updated_at: new Date().toISOString() };
  const { data, error } = await db().from('dishes').update(body).eq('id', id).select().single();
  if (error) {
    if (error.code === '23505') return jsonError('Ya existe un plato con ese nombre en esa categoría', 409);
    return jsonError(error);
  }
  return Response.json(data);
}

/** Borra si nunca se ha usado; si está en el histórico, solo lo archiva. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (roleOf(_req) !== 'admin') return forbidden();
  const { id } = await params;
  const { count } = await db().from('menu_items').select('id', { count: 'exact', head: true }).eq('dish_id', id);
  if (count && count > 0) {
    const { error } = await db().from('dishes').update({ active: false }).eq('id', id);
    if (error) return jsonError(error);
    return Response.json({ archived: true });
  }
  const { error } = await db().from('dishes').delete().eq('id', id);
  if (error) return jsonError(error);
  return Response.json({ deleted: true });
}
