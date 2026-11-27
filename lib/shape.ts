const DISH_FIELDS = ['course', 'name_es', 'name_ca', 'name_en', 'name_de', 'allergens', 'allergens_reviewed', 'tags', 'active', 'restaurants'] as const;

export function pickDish(b: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of DISH_FIELDS) if (f in b) out[f] = b[f];
  for (const f of ['name_es', 'name_ca', 'name_en', 'name_de']) {
    if (typeof out[f] === 'string') out[f] = (out[f] as string).trim() || null;
  }
  return out;
}

export type MenuRow = {
  id: string; restaurant_id?: string; date: string; price: string | number; phone: string; notes: string | null; languages: string[]; sent_at?: string | null;
  menu_items: { dish_id: string; course: string; position: number }[];
};

export function shapeMenu(r: MenuRow) {
  return {
    id: r.id,
    restaurant_id: r.restaurant_id,
    date: r.date,
    price: Number(r.price),
    phone: r.phone,
    notes: r.notes,
    languages: r.languages,
    sent_at: r.sent_at ?? null,
    items: [...(r.menu_items ?? [])].sort((a, b) => a.position - b.position),
  };
}
