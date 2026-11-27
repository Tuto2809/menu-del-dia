import { db } from '@/lib/supabase';
import { SESSION_COOKIE, tokenFor, type Role } from '@/lib/session';

/** Comprueba el PIN en la base de datos. 'admin' | 'maitre' (Talamanca) | 'maitre:<restaurante>' */
async function roleForPin(pin: string): Promise<{ role: Role; restaurant: string | null } | null> {
  try {
    const { data, error } = await db().rpc('check_pin_role', { p: pin });
    if (!error) {
      if (data === 'admin') return { role: 'admin', restaurant: null };
      if (data === 'maitre') return { role: 'maitre', restaurant: 'talamanca' };
      if (typeof data === 'string' && data.startsWith('maitre:')) return { role: 'maitre', restaurant: data.slice(7) };
      return null;
    }
  } catch {
    /* sin base de datos */
  }
  return process.env.APP_PIN && pin === process.env.APP_PIN ? { role: 'admin', restaurant: null } : null;
}

export async function POST(req: Request) {
  const { pin } = await req.json().catch(() => ({ pin: '' }));
  if (!process.env.APP_SESSION_SECRET) {
    return Response.json({ error: 'Falta configurar APP_SESSION_SECRET' }, { status: 500 });
  }
  const s = await roleForPin(String(pin ?? '').trim());
  if (!s) {
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: 'PIN incorrecto' }, { status: 401 });
  }
  const res = Response.json({ ok: true, role: s.role, restaurant: s.restaurant });
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${await tokenFor(s.role, s.restaurant)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${60 * 60 * 24 * 180}`,
  );
  return res;
}
