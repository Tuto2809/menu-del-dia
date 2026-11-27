import { db, jsonError } from '@/lib/supabase';
import { forbidden, restaurantOf, roleOf } from '@/lib/session';

export async function PUT(req: Request) {
  if (roleOf(req) !== 'admin') return forbidden();
  const { pin } = await req.json().catch(() => ({ pin: '' }));
  if (!/^\d{4,8}$/.test(String(pin))) return jsonError('El PIN debe tener entre 4 y 8 cifras', 400);
  const { error } = await db().rpc('set_maitre_pin_for', { r: restaurantOf(req), p: String(pin) });
  if (error) return jsonError(error);
  return Response.json({ ok: true });
}
