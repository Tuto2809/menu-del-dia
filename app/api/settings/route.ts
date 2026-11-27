import { db, jsonError } from '@/lib/supabase';
import { forbidden, restaurantOf, roleOf } from '@/lib/session';
import { settingsFor } from '@/lib/restaurantServer';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const s = await settingsFor(restaurantOf(req));
    return Response.json({ ...s, role: roleOf(req) });
  } catch (e) {
    return jsonError(e);
  }
}

export async function PUT(req: Request) {
  if (roleOf(req) !== 'admin') return forbidden();
  const r = restaurantOf(req);
  const b = await req.json();
  const wa = String(b.offices_whatsapp ?? '').replace(/\D/g, '');
  const { error: e1 } = await db()
    .from('restaurants')
    .update({
      name: String(b.restaurant_name ?? '').trim() || r,
      phone: String(b.phone ?? '').trim(),
      price: Number(b.default_price) || 0,
      offices_whatsapp: wa ? (wa.length === 9 ? '34' + wa : wa) : null,
      email_office: String(b.email_office ?? '').trim() || null,
      email_instagram: String(b.email_instagram ?? '').trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', r);
  if (e1) return jsonError(e1);
  const { error: e2 } = await db()
    .from('settings')
    .update({ languages: b.languages?.length ? b.languages : ['es'], repeat_days: Number(b.repeat_days) || 7, updated_at: new Date().toISOString() })
    .eq('id', 1);
  if (e2) return jsonError(e2);
  return Response.json(await settingsFor(r));
}
