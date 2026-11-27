'use client';
import type { Dish, Menu, Settings } from './types';

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }, cache: 'no-store' });
  if (r.status === 401) {
    window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname);
    throw new Error('No autorizado');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
  return data as T;
}

export const api = {
  settings: (r?: string | null) => req<Settings>('/api/settings' + (r ? `?r=${r}` : '')),
  saveSettings: (r: string, s: Settings) => req<Settings>(`/api/settings?r=${r}`, { method: 'PUT', body: JSON.stringify(s) }),
  restaurants: () => req<{ id: string; name: string; template: string; logo: string | null }[]>('/api/restaurants'),
  dishes: () => req<Dish[]>('/api/dishes'),
  createDish: (d: Partial<Dish>) => req<Dish>('/api/dishes', { method: 'POST', body: JSON.stringify(d) }),
  updateDish: (id: string, d: Partial<Dish>) => req<Dish>(`/api/dishes/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
  deleteDish: (id: string) => req<{ archived?: boolean; deleted?: boolean }>(`/api/dishes/${id}`, { method: 'DELETE' }),
  /** r = restaurante; 'all' = todos (solo administrador) */
  menus: (r?: string | null, from?: string) =>
    req<Menu[]>('/api/menus?' + new URLSearchParams({ ...(r ? { r } : {}), ...(from ? { from } : {}) }).toString()),
  menu: (r: string | null, date: string) => req<Menu | null>(`/api/menus/${date}` + (r ? `?r=${r}` : '')),
  saveMenu: (m: Menu) => req<{ ok: true }>('/api/menus', { method: 'POST', body: JSON.stringify(m) }),
  setMaitrePin: (r: string, pin: string) => req<{ ok: true }>(`/api/maitre-pin?r=${r}`, { method: 'PUT', body: JSON.stringify({ pin }) }),
  send: (r: string | null, kind: 'office' | 'instagram', date: string, file: string) =>
    req<{ ok: true; to: string; sent_at: string }>('/api/send', { method: 'POST', body: JSON.stringify({ kind, date, file, restaurant: r }) }),
  deleteMenu: (r: string | null, date: string) => req<{ ok: true }>(`/api/menus/${date}` + (r ? `?r=${r}` : ''), { method: 'DELETE' }),
};

/** Fechas de uso de cada plato (orden descendente) a partir de la lista de menús. */
export function usageMap(menus: Menu[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const menu of menus) for (const it of menu.items) {
    const arr = m.get(it.dish_id) ?? [];
    arr.push(menu.date);
    m.set(it.dish_id, arr);
  }
  for (const arr of m.values()) arr.sort((a, b) => (a < b ? 1 : -1));
  return m;
}
