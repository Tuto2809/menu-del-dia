import nodemailer from 'nodemailer';
import { db, jsonError } from '@/lib/supabase';
import { shapeMenu, type MenuRow } from '@/lib/shape';
import { menuText } from '@/lib/whatsapp';
import type { Dish } from '@/lib/types';
import { restaurantOf } from '@/lib/session';
import { settingsFor } from '@/lib/restaurantServer';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Envía el menú por correo con Gmail (GMAIL_USER + GMAIL_APP_PASSWORD).
 *  kind = 'office'    → PDF a la dirección de la oficina
 *  kind = 'instagram' → imagen de la historia a la dirección de Instagram
 */
export async function POST(req: Request) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!user || !pass) return jsonError('Falta configurar el correo (GMAIL_USER y GMAIL_APP_PASSWORD)', 500);

  const { kind, date, file, restaurant } = (await req.json().catch(() => ({}))) as { kind?: string; date?: string; file?: string; restaurant?: string };
  const r = restaurantOf(req, restaurant ?? null);
  if ((kind !== 'office' && kind !== 'instagram') || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || !file) {
    return jsonError('Petición no válida', 400);
  }

  let settings: Awaited<ReturnType<typeof settingsFor>>;
  try { settings = await settingsFor(r); } catch (e) { return jsonError(e); }
  const [{ data: row, error: e2 }, { data: dishes, error: e3 }] = await Promise.all([
    db().from('menus').select('id,date,price,phone,notes,languages,menu_items(dish_id,course,position)').eq('date', date).eq('restaurant_id', r).maybeSingle(),
    db().from('dishes').select('*'),
  ]);
  if (e2 || e3) return jsonError(e2 || e3);
  if (!row) return jsonError('El menú de ese día no está guardado', 404);

  const to = kind === 'office' ? settings.email_office : settings.email_instagram;
  if (!to) return jsonError(kind === 'office' ? 'Falta el correo de la oficina en Ajustes' : 'Falta el correo para Instagram en Ajustes', 400);

  const menu = shapeMenu(row as MenuRow) as Parameters<typeof menuText>[0];
  const text = menuText(menu, new Map((dishes as Dish[]).map((d) => [d.id, d])), settings.restaurant_name).replace(/[*_]/g, '');
  const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(date + 'T12:00:00Z'));
  const nice = day.charAt(0).toUpperCase() + day.slice(1);

  const isPdf = kind === 'office';
  const content = Buffer.from(file.replace(/^data:[^,]+,/, ''), 'base64');
  const html = `<div style="font-family:Georgia,serif;font-size:15px;line-height:1.5;color:#222">${text
    .split('\n')
    .map((l) => (l.trim() ? l.replace(/&/g, '&amp;').replace(/</g, '&lt;') : '&nbsp;'))
    .join('<br>')}</div>`;

  try {
    const transport = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    await transport.sendMail({
      from: `"${settings.restaurant_name} · Menú del día" <${user}>`,
      to: String(to).split(/[,;\s]+/).filter(Boolean),
      subject: isPdf ? `Menú del día · ${nice}` : `Historia de Instagram · Menú del ${nice}`,
      text: isPdf ? text : `Imagen para la historia de Instagram del menú del ${nice}.\n\n${text}`,
      html: isPdf ? html : `<p style="font-family:sans-serif">Imagen para la historia de Instagram del menú del ${nice}.</p>${html}`,
      attachments: [
        isPdf
          ? { filename: `Menu-del-dia-${date}.pdf`, content, contentType: 'application/pdf' }
          : { filename: `Menu-del-dia-${date}-instagram.jpg`, content, contentType: 'image/jpeg' },
      ],
    });
  } catch (e) {
    return jsonError('No se pudo enviar el correo: ' + (e as Error).message, 502);
  }

  const sentAt = new Date().toISOString();
  if (isPdf) await db().from('menus').update({ sent_at: sentAt }).eq('date', date).eq('restaurant_id', r);
  return Response.json({ ok: true, to, sent_at: sentAt });
}
