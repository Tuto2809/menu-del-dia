import { db, jsonError } from '@/lib/supabase';
import { pickDish } from '@/lib/shape';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, error } = await db().from('dishes').select('*').order('name_es');
  if (error) return jsonError(error);
  return Response.json(data);
}

export async function POST(req: Request) {
  const body = pickDish(await req.json());
  // Un plato nuevo queda asignado al restaurante de quien lo crea (el maître, o el elegido por el administrador)
  if (!Array.isArray(body.restaurants) || !(body.restaurants as string[]).length) {
    const r = req.headers.get('x-restaurant') || new URL(req.url).searchParams.get('r');
    body.restaurants = r ? [r] : [];
  }
  if (!body.name_es) return jsonError('El nombre en castellano es obligatorio', 400);
  const { data, error } = await db().from('dishes').insert(body).select().single();
  if (error) {
    if (error.code === '23505') return jsonError('Ya existe un plato con ese nombre en esa categoría', 409);
    return jsonError(error);
  }
  return Response.json(data);
}
