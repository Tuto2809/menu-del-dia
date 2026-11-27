import { COURSES, type Dish, type Menu } from './types';

const TITLES = { primero: 'Primer plato', segundo: 'Segundo plato', postre: 'Postre' } as const;

function longDay(iso: string) {
  const s = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(iso + 'T12:00:00Z'));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function phoneFmt(p: string) {
  const d = p.replace(/\D/g, '');
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : p;
}

/** Texto del menú con formato de WhatsApp (*negrita*, _cursiva_). */
export function menuText(menu: Menu, dishes: Map<string, Dish>, restaurant: string): string {
  const lines = [`*MENÚ DEL DÍA* · ${longDay(menu.date)}`, `_${restaurant}_`, ''];
  for (const c of COURSES) {
    const items = menu.items.filter((i) => i.course === c).map((i) => dishes.get(i.dish_id)?.name_es).filter(Boolean);
    if (!items.length) continue;
    lines.push(`*${TITLES[c]}*`, ...items.map((n) => `• ${n}`), '');
  }
  lines.push(`*Precio:* ${menu.price.toFixed(2).replace('.', ',')} € (IVA incluido)`);
  lines.push(`*Reservas:* ${phoneFmt(menu.phone)}`);
  return lines.join('\n');
}

/** Enlace de WhatsApp: al número indicado (formato internacional sin +) o, si no hay, para elegir contacto. */
export function whatsappLink(text: string, number?: string | null): string {
  const n = (number ?? '').replace(/\D/g, '');
  return (n ? `https://wa.me/${n}` : 'https://wa.me/') + '?text=' + encodeURIComponent(text);
}
