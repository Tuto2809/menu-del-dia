/** Sesiones por rol. Funciona en Edge (middleware) y en Node (rutas /api). */
export type Role = 'admin' | 'maitre';
export interface Session { role: Role; restaurant: string | null }
export const SESSION_COOKIE = 'mdd_session';
export const DEFAULT_RESTAURANT = 'talamanca';

async function sha256hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const secret = () => process.env.APP_SESSION_SECRET ?? '';

/** Token de cookie: admin = secreto; maître = «restaurante.firma». */
export async function tokenFor(role: Role, restaurant?: string | null): Promise<string> {
  if (role === 'admin') return secret();
  const r = restaurant || DEFAULT_RESTAURANT;
  return `${r}.${await sha256hex(secret() + '|maitre|' + r)}`;
}

export async function sessionFromToken(token: string | undefined): Promise<Session | null> {
  if (!token || !secret()) return null;
  if (token === secret()) return { role: 'admin', restaurant: null };
  // Formato antiguo (solo Talamanca)
  if (token === (await sha256hex(secret() + '|maitre'))) return { role: 'maitre', restaurant: DEFAULT_RESTAURANT };
  const dot = token.indexOf('.');
  if (dot > 0) {
    const r = token.slice(0, dot);
    if (/^[a-z0-9-]+$/.test(r) && token === (await tokenFor('maitre', r))) return { role: 'maitre', restaurant: r };
  }
  return null;
}

/** Rol de la petición (lo añade el middleware en cabeceras). */
export function roleOf(req: Request): Role | null {
  const r = req.headers.get('x-role');
  return r === 'admin' || r === 'maitre' ? r : null;
}

/** Restaurante de la petición: el del maître (forzado) o el pedido por el administrador. */
export function restaurantOf(req: Request, requested?: string | null): string {
  if (roleOf(req) === 'maitre') return req.headers.get('x-restaurant') || DEFAULT_RESTAURANT;
  const q = requested ?? new URL(req.url).searchParams.get('r');
  return q && /^[a-z0-9-]+$/.test(q) ? q : DEFAULT_RESTAURANT;
}

export const forbidden = () => Response.json({ error: 'Solo el administrador puede hacer esto' }, { status: 403 });
