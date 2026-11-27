'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import DishDetail from '@/components/DishDetail';
import SortTable from '@/components/SortTable';
import { dishColumns, dishSearch, type DishStat } from '@/components/dishColumns';
import { COURSE_LABEL } from '@/components/DishForm';
import { api } from '@/lib/api';
import { useRestaurant } from '@/lib/restaurant';
import { addDays, agoLabel, daysBetween, shortDate, todayISO } from '@/lib/dates';
import { formatPrice } from '@/lib/i18n';
import { COURSES, type Course, type Dish, type Menu } from '@/lib/types';

const PERIODS = [
  { days: 30, label: '30 días' },
  { days: 90, label: '3 meses' },
  { days: 365, label: '1 año' },
  { days: 0, label: 'Todo' },
];
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const WEEKDAYS_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];

type Panel =
  | { kind: 'menus' }
  | { kind: 'distinct' }
  | { kind: 'gaps' }
  | { kind: 'repeats' }
  | { kind: 'weekday'; wd: number }
  | null;

export default function EstadisticasPage() {
  const [menus, setMenus] = useState<Menu[] | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [period, setPeriod] = useState(90);
  const [forgetDays, setForgetDays] = useState(30);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<Dish | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [err, setErr] = useState('');

  const [rest] = useRestaurant();
  const [scope, setScope] = useState<'one' | 'all'>('one');
  const [restName, setRestName] = useState('');
  useEffect(() => {
    if (!rest) return;
    setMenus(null);
    Promise.all([api.menus(scope === 'all' ? 'all' : rest), api.dishes(), api.restaurants()])
      .then(([m, d, rs]) => { setMenus(m); setDishes(d); setRestName(rs.find((x) => x.id === rest)?.name ?? ''); })
      .catch((e) => setErr(e.message));
  }, [rest, scope]);

  const today = todayISO();
  const dishMap = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);

  const s = useMemo(() => {
    if (!menus) return null;
    const from = period ? addDays(today, -period) : '0000-00-00';
    const ms = menus.filter((m) => m.date >= from && m.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1));

    // Fechas en las que ha salido cada plato (en el periodo, más reciente primero)
    const dates = new Map<string, string[]>();
    for (const m of ms) for (const i of m.items) dates.set(i.dish_id, [...(dates.get(i.dish_id) ?? []), m.date]);

    const ranking = [...dates.entries()]
      .map(([id, ds]) => ({ dish: dishMap.get(id)!, n: ds.length, dates: ds }))
      .filter((r) => r.dish)
      .sort((a, b) => b.n - a.n || (a.dates[0] < b.dates[0] ? 1 : -1));

    const top = Object.fromEntries(COURSES.map((c) => [c, ranking.filter((r) => r.dish.course === c)])) as Record<Course, typeof ranking>;

    // Última vez (todo el histórico)
    const lastUse = new Map<string, string>();
    for (const m of menus) if (m.date <= today) for (const i of m.items) if ((lastUse.get(i.dish_id) ?? '') < m.date) lastUse.set(i.dish_id, m.date);
    const forgotten = dishes
      .filter((d) => d.active)
      .map((d) => ({ d, last: lastUse.get(d.id) ?? null }))
      .filter(({ last }) => last && daysBetween(last, today) >= forgetDays)
      .sort((a, b) => ((a.last ?? '') < (b.last ?? '') ? -1 : 1));
    const allCount = new Map<string, number>();
    for (const m of menus) for (const i of m.items) allCount.set(i.dish_id, (allCount.get(i.dish_id) ?? 0) + 1);
    const neverUsed = dishes.filter((d) => d.active && !lastUse.has(d.id)).length;

    // Repeticiones: cada vez que un plato vuelve a salir
    const asc = [...ms].reverse();
    const seen = new Map<string, string>();
    const repeats: { dish: Dish; date: string; prev: string; gap: number }[] = [];
    let totalItems = 0;
    for (const m of asc) for (const i of m.items) {
      totalItems++;
      const prev = seen.get(i.dish_id);
      const dish = dishMap.get(i.dish_id);
      if (prev && dish) repeats.push({ dish, date: m.date, prev, gap: daysBetween(prev, m.date) });
      seen.set(i.dish_id, m.date);
    }
    repeats.sort((a, b) => (a.date < b.date ? 1 : -1));
    const close = repeats.filter((r) => r.gap <= 7);
    const avgGap = repeats.length ? Math.round(repeats.reduce((a, r) => a + r.gap, 0) / repeats.length) : null;

    const byWeekday: Menu[][] = Array.from({ length: 7 }, () => []);
    for (const m of ms) byWeekday[(new Date(m.date + 'T12:00:00Z').getUTCDay() + 6) % 7].push(m);

    const prices: { date: string; price: number }[] = [];
    for (const m of asc) if (!prices.length || prices[prices.length - 1].price !== m.price) prices.push({ date: m.date, price: m.price });

    return {
      ms, ranking, top, forgotten, neverUsed, allCount, repeats, close, avgGap, byWeekday, prices,
      repeatPct: totalItems ? Math.round((close.length / totalItems) * 100) : 0,
    };
  }, [menus, dishes, dishMap, period, forgetDays, today]);

  if (err) return <div className="page"><div className="error">{err}</div></div>;
  if (!s) return <div className="page"><div className="loading">Cargando…</div></div>;

  const maxWd = Math.max(1, ...s.byWeekday.map((l) => l.length));
  const menuHref = (d: string) => (d === today ? '/' : `/menu/${d}`);
  const openDish = (d: Dish) => { setPanel(null); setDetail(d); };

  return (
    <div className="page">
      <div className="page-head"><h1>Estadísticas</h1></div>
      <div className="chips">
        <button className={'chip' + (scope === 'one' ? ' on' : '')} onClick={() => setScope('one')}>{restName || 'Este restaurante'}</button>
        <button className={'chip' + (scope === 'all' ? ' on' : '')} onClick={() => setScope('all')}>Todos los restaurantes</button>
      </div>
      <div className="chips">
        {PERIODS.map((p) => (
          <button key={p.days} className={'chip' + (period === p.days ? ' on' : '')} onClick={() => setPeriod(p.days)}>{p.label}</button>
        ))}
      </div>

      <div className="kpis">
        <button className="kpi clickable" onClick={() => setPanel({ kind: 'menus' })}>
          <div className="kpi-n">{s.ms.length}</div><div className="kpi-l">menús creados</div><span className="kpi-more">Ver ›</span>
        </button>
        <button className="kpi clickable" onClick={() => setPanel({ kind: 'distinct' })}>
          <div className="kpi-n">{s.ranking.length}</div><div className="kpi-l">platos distintos ofrecidos</div><span className="kpi-more">Ver ›</span>
        </button>
        <button className="kpi clickable" onClick={() => setPanel({ kind: 'gaps' })}>
          <div className="kpi-n">{s.avgGap ?? '–'}</div><div className="kpi-l">días de media entre repeticiones</div><span className="kpi-more">Ver ›</span>
        </button>
        <button className="kpi clickable" onClick={() => setPanel({ kind: 'repeats' })}>
          <div className="kpi-n">{s.repeatPct}%</div><div className="kpi-l">platos que se repiten en ≤ 7 días</div><span className="kpi-more">Ver ›</span>
        </button>
      </div>

      <div className="stats-grid">
        {COURSES.map((c) => {
          const all = s.top[c];
          const rows = expanded[c] ? all : all.slice(0, 8);
          const max = Math.max(1, ...all.map((r) => r.n));
          return (
            <div key={c} className="card">
              <div className="card-title">Más ofrecidos · {COURSE_LABEL[c]} <span className="muted small">{all.length} platos</span></div>
              {rows.map(({ dish, n, dates }) => (
                <button key={dish.id} className="bar-row clickable" onClick={() => openDish(dish)}>
                  <div className="bar-label">{dish.name_es}</div>
                  <div className="bar"><div className="bar-fill" style={{ width: `${(n / max) * 100}%` }} /></div>
                  <div className="bar-n">{n}</div>
                  <Tip dates={dates} />
                </button>
              ))}
              {!all.length && <div className="muted small">Sin datos en este periodo.</div>}
              {all.length > 8 && (
                <button className="link small" onClick={() => setExpanded((e) => ({ ...e, [c]: !e[c] }))}>
                  {expanded[c] ? 'Ver menos' : `Ver los ${all.length}`}
                </button>
              )}
            </div>
          );
        })}

        <div className="card">
          <div className="card-title">
            Hace tiempo que no salen
            <select value={forgetDays} onChange={(e) => setForgetDays(Number(e.target.value))} className="inline-select">
              <option value={14}>+14 días</option>
              <option value={30}>+30 días</option>
              <option value={60}>+60 días</option>
              <option value={120}>+120 días</option>
            </select>
          </div>
          <div className="muted small" style={{ marginBottom: 8 }}>Ideas para recuperar. Toca un plato para ver cuándo salió.</div>
          <SortTable<DishStat>
            rows={s.forgotten.map(({ d, last }) => ({ dish: d, count: s.allCount.get(d.id) ?? 0, last }))}
            columns={dishColumns(today)}
            rowKey={(r) => r.dish.id}
            searchText={dishSearch}
            searchPlaceholder="Buscar plato…"
            initialSort={{ key: 'last', dir: 'asc' }}
            onRowClick={(r) => openDish(r.dish)}
            empty={`Ninguno: todos han salido hace menos de ${forgetDays} días.`}
            maxHeight="340px"
          />
          {s.neverUsed > 0 && <Link href="/platos" className="link small">{s.neverUsed} platos de la biblioteca no han salido nunca →</Link>}
        </div>

        <div className="card">
          <div className="card-title">Menús por día de la semana</div>
          <div className="wd-chart">
            {s.byWeekday.map((list, i) => (
              <button key={i} className="wd-col clickable" onClick={() => setPanel({ kind: 'weekday', wd: i })} disabled={!list.length}>
                <div className="wd-bar" style={{ height: `${(list.length / maxWd) * 100}%` }} />
                <div className="wd-n">{list.length}</div>
                <div className="wd-l">{WEEKDAYS[i]}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Evolución del precio</div>
          {s.prices.map((p) => (
            <div key={p.date} className="mini-row"><span>desde {p.date.split('-').reverse().join('/')}</span><b>{formatPrice(p.price)}</b></div>
          ))}
          {!s.prices.length && <div className="muted small">Sin datos.</div>}
        </div>
      </div>

      {/* Paneles de detalle de las cajas */}
      {panel && (
        <div className="modal-bg" onClick={() => setPanel(null)}>
          <div className="modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>
                {panel.kind === 'menus' && `${s.ms.length} menús creados`}
                {panel.kind === 'distinct' && `${s.ranking.length} platos distintos`}
                {panel.kind === 'gaps' && 'Platos que vuelven a salir'}
                {panel.kind === 'repeats' && 'Repetidos en 7 días o menos'}
                {panel.kind === 'weekday' && `Menús de los ${WEEKDAYS_LONG[panel.wd]}`}
              </h2>
              <button className="icon-btn" onClick={() => setPanel(null)} aria-label="Cerrar">✕</button>
            </div>
            <div className="panel-list">
              {(panel.kind === 'menus' || panel.kind === 'weekday') &&
                (panel.kind === 'menus' ? s.ms : s.byWeekday[panel.wd]).map((m) => (
                  <Link key={m.date} href={menuHref(m.date)} className="dd-row">
                    <span className="dd-date">{shortDate(m.date)}</span>
                    <span className="dd-with muted small">{m.items.map((i) => dishMap.get(i.dish_id)?.name_es).filter(Boolean).join(' · ')}</span>
                    <span className="dd-go">›</span>
                  </Link>
                ))}

              {panel.kind === 'distinct' && (
                <SortTable<DishStat>
                  rows={s.ranking.map((r) => ({ dish: r.dish, count: r.n, last: r.dates[0] ?? null }))}
                  columns={dishColumns(today)}
                  rowKey={(r) => r.dish.id}
                  searchText={dishSearch}
                  searchPlaceholder="Buscar plato…"
                  initialSort={{ key: 'count', dir: 'desc' }}
                  onRowClick={(r) => openDish(r.dish)}
                  maxHeight="55vh"
                />
              )}

              {(panel.kind === 'gaps' || panel.kind === 'repeats') && (
                <>
                  <div className="muted small" style={{ marginBottom: 8 }}>
                    {panel.kind === 'gaps'
                      ? `Cada vez que un plato vuelve al menú y cuántos días pasaron desde la vez anterior. Media: ${s.avgGap ?? '–'} días.`
                      : 'Platos que volvieron a salir a la semana o antes.'}
                  </div>
                  <SortTable
                    rows={panel.kind === 'gaps' ? s.repeats : s.close}
                    rowKey={(r) => r.dish.id + r.date}
                    searchText={(r) => r.dish.name_es + ' ' + COURSE_LABEL[r.dish.course]}
                    searchPlaceholder="Buscar plato…"
                    initialSort={{ key: 'date', dir: 'desc' }}
                    onRowClick={(r) => openDish(r.dish)}
                    empty="Ninguno en este periodo."
                    maxHeight="50vh"
                    columns={[
                      { key: 'name', label: 'Plato', sort: (r) => r.dish.name_es, render: (r) => <span className="st-name">{r.dish.name_es}</span> },
                      { key: 'course', label: 'Categoría', sort: (r) => COURSES.indexOf(r.dish.course), render: (r) => <span className="muted">{COURSE_LABEL[r.dish.course]}</span>, hideMobile: true },
                      { key: 'date', label: 'Volvió el', sort: (r) => r.date, render: (r) => shortDate(r.date), firstDir: 'desc' },
                      { key: 'prev', label: 'Anterior', sort: (r) => r.prev, render: (r) => <span className="muted">{shortDate(r.prev)}</span>, firstDir: 'desc', hideMobile: true },
                      { key: 'gap', label: 'Días', sort: (r) => r.gap, align: 'right', render: (r) => <span className={'tag' + (r.gap <= 7 ? ' warn' : '')}>{r.gap}</span> },
                    ]}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {detail && menus && <DishDetail dish={detail} menus={menus} dishes={dishMap} onClose={() => setDetail(null)} />}
    </div>
  );
}

/** Caja flotante al pasar el ratón: días en que ha salido. */
function Tip({ dates }: { dates: string[] }) {
  return (
    <span className="tip" role="tooltip">
      <b>{dates.length === 1 ? 'Salió el' : `Salió ${dates.length} veces`}</b>
      {dates.slice(0, 6).map((d) => <span key={d}>{shortDate(d)}</span>)}
      {dates.length > 6 && <span className="muted">y {dates.length - 6} más…</span>}
      <em>Clic para ver detalle</em>
    </span>
  );
}
