'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useRestaurant } from '@/lib/restaurant';
import { monthLabel, shortDate, todayISO } from '@/lib/dates';
import { formatPrice } from '@/lib/i18n';
import { COURSES, type Dish, type Menu } from '@/lib/types';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function HistoricoPage() {
  const [menus, setMenus] = useState<Menu[] | null>(null);
  const [dishes, setDishes] = useState<Map<string, Dish>>(new Map());
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  const [rest] = useRestaurant();
  useEffect(() => {
    if (!rest) return;
    setMenus(null);
    Promise.all([api.menus(rest), api.dishes()])
      .then(([m, d]) => { setMenus(m); setDishes(new Map(d.map((x) => [x.id, x]))); })
      .catch((e) => setErr(e.message));
  }, [rest]);

  const groups = useMemo(() => {
    if (!menus) return [];
    const nq = norm(q.trim());
    const filtered = menus.filter((m) => !nq || m.items.some((i) => norm(dishes.get(i.dish_id)?.name_es ?? '').includes(nq)));
    const out: { month: string; menus: Menu[] }[] = [];
    for (const m of filtered) {
      const key = m.date.slice(0, 7);
      const g = out.find((x) => x.month === key);
      if (g) g.menus.push(m); else out.push({ month: key, menus: [m] });
    }
    return out;
  }, [menus, dishes, q]);

  if (err) return <div className="page"><div className="error">{err}</div></div>;
  if (!menus) return <div className="page"><div className="loading">Cargando…</div></div>;

  const today = todayISO();

  return (
    <div className="page">
      <div className="page-head"><h1>Histórico <span className="muted">({menus.length} menús)</span></h1></div>
      <input className="search" placeholder="Buscar por plato (p. ej. «dorada»)…" value={q} onChange={(e) => setQ(e.target.value)} />

      {groups.map((g) => (
        <div key={g.month}>
          <h3 className="month">{monthLabel(g.month + '-01')} <span className="muted small">· {g.menus.length}</span></h3>
          {g.menus.map((m) => (
            <div key={m.date} className="card hist">
              <div className="hist-head">
                <Link href={m.date === today ? '/' : `/menu/${m.date}`}><b>{shortDate(m.date)}</b></Link>
                <span className="muted small">{formatPrice(m.price)}{m.languages.length > 1 ? ' · ' + m.languages.join('/').toUpperCase() : ''}</span>
              </div>
              <div className="hist-body">
                {COURSES.map((c) => {
                  const names = m.items.filter((i) => i.course === c).map((i) => dishes.get(i.dish_id)?.name_es).filter(Boolean);
                  return names.length ? <div key={c} className="small">{names.join(' · ')}</div> : null;
                })}
              </div>
              <div className="row end">
                <Link className="btn ghost small" href={m.date === today ? '/' : `/menu/${m.date}`}>Abrir</Link>
                {m.date !== today && (
                  <Link className="btn ghost small" href={`/menu/${today}?from=${m.date}`}>Duplicar para hoy</Link>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
      {!groups.length && <div className="muted center">No hay menús{q ? ' con ese plato' : ''}.</div>}
    </div>
  );
}
