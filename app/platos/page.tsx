'use client';
import { useEffect, useMemo, useState } from 'react';
import DishForm, { COURSE_LABEL } from '@/components/DishForm';
import DishDetail from '@/components/DishDetail';
import SortTable from '@/components/SortTable';
import { dishColumns, dishSearch, type DishStat } from '@/components/dishColumns';
import { allergenById } from '@/lib/allergens';
import { api, usageMap } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { COURSES, type Course, type Dish, type Menu } from '@/lib/types';
import { useRestaurant } from '@/lib/restaurant';

const SHORT: Record<string, string> = { talamanca: 'Talamanca', 'la-brasa': 'La Brasa', 'la-guineu': 'La Guineu' };


export default function PlatosPage() {
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [course, setCourse] = useState<Course | 'all'>('all');
  const [filter, setFilter] = useState<'active' | 'unreviewed' | 'untranslated' | 'archived'>('active');
  const [edit, setEdit] = useState<Partial<Dish> | null>(null);
  const [detail, setDetail] = useState<Dish | null>(null);
  const [err, setErr] = useState('');
  const [rests, setRests] = useState<{ id: string; name: string }[]>([]);
  const [rf, setRf] = useState<string>('all');
  const [current] = useRestaurant();
  useEffect(() => { api.restaurants().then(setRests).catch(() => {}); }, []);

  useEffect(() => {
    Promise.all([api.dishes(), api.menus('all')]).then(([d, m]) => {
      setDishes(d); setMenus(m);
      // /platos?edit=<id> abre directamente la ficha del plato
      const id = new URLSearchParams(window.location.search).get('edit');
      const found = id && d.find((x) => x.id === id);
      if (found) setEdit(found);
    }).catch((e) => setErr(e.message));
  }, []);

  const usage = useMemo(() => usageMap(menus), [menus]);
  const today = todayISO();

  const list = useMemo(() => {
    if (!dishes) return [];
    return dishes
      .filter((d) => (filter === 'archived' ? !d.active : d.active))
      .filter((d) => filter !== 'unreviewed' || !d.allergens_reviewed)
      .filter((d) => filter !== 'untranslated' || !d.name_ca || !d.name_en || !d.name_de)
      .filter((d) => course === 'all' || d.course === course)
      .filter((d) => rf === 'all' || (rf === 'none' ? !(d.restaurants ?? []).length : (d.restaurants ?? []).includes(rf)))
      .sort((a, b) => a.name_es.localeCompare(b.name_es, 'es'));
  }, [dishes, course, filter, rf]);

  async function archive(d: Dish) {
    if (!confirm(`¿Quitar «${d.name_es}» de la biblioteca?`)) return;
    const r = await api.deleteDish(d.id);
    setDishes((ds) => (r.deleted ? ds!.filter((x) => x.id !== d.id) : ds!.map((x) => (x.id === d.id ? { ...x, active: false } : x))));
  }
  async function restore(d: Dish) {
    const u = await api.updateDish(d.id, { active: true });
    setDishes((ds) => ds!.map((x) => (x.id === d.id ? u : x)));
  }

  if (err) return <div className="page"><div className="error">{err}</div></div>;
  if (!dishes) return <div className="page"><div className="loading">Cargando…</div></div>;

  const counts = {
    unreviewed: dishes.filter((d) => d.active && !d.allergens_reviewed).length,
    untranslated: dishes.filter((d) => d.active && (!d.name_ca || !d.name_en || !d.name_de)).length,
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Platos <span className="muted">({dishes.filter((d) => d.active).length})</span></h1>
        <button className="btn primary" onClick={() => setEdit({ course: course === 'all' ? 'primero' : course, restaurants: rf !== 'all' && rf !== 'none' ? [rf] : current ? [current] : [] })}>＋ Nuevo plato</button>
      </div>

      <div className="chips">
        <button className={'chip' + (course === 'all' ? ' on' : '')} onClick={() => setCourse('all')}>Todos</button>
        {COURSES.map((c) => (
          <button key={c} className={'chip' + (course === c ? ' on' : '')} onClick={() => setCourse(c)}>{COURSE_LABEL[c]}</button>
        ))}
      </div>
      {rests.length > 1 && (
        <div className="chips">
          <button className={'chip' + (rf === 'all' ? ' on' : '')} onClick={() => setRf('all')}>Todos los restaurantes</button>
          {rests.map((r) => (
            <button key={r.id} className={'chip' + (rf === r.id ? ' on' : '')} onClick={() => setRf(r.id)}>
              {r.name} ({dishes.filter((d) => d.active && (d.restaurants ?? []).includes(r.id)).length})
            </button>
          ))}
        </div>
      )}
      <div className="chips">
        <button className={'chip' + (filter === 'active' ? ' on' : '')} onClick={() => setFilter('active')}>Activos</button>
        <button className={'chip' + (filter === 'unreviewed' ? ' on' : '')} onClick={() => setFilter('unreviewed')}>Alérgenos sin revisar ({counts.unreviewed})</button>
        <button className={'chip' + (filter === 'untranslated' ? ' on' : '')} onClick={() => setFilter('untranslated')}>Sin traducir ({counts.untranslated})</button>
        <button className={'chip' + (filter === 'archived' ? ' on' : '')} onClick={() => setFilter('archived')}>Archivados</button>
      </div>

      <div className="card table-card">
        <SortTable<DishStat>
          rows={list.map((d) => {
            const uses = (usage.get(d.id) ?? []).filter((x) => x <= today);
            return { dish: d, count: uses.length, last: uses[0] ?? null };
          })}
          columns={[
            ...dishColumns(today, {
              meta: (d) => {
                const missing = (['ca', 'en', 'de'] as const).filter((l) => !d[`name_${l}`]);
                return (
                  <>
                    {d.allergens.map((a) => <span key={a} className="alg-chip" title={allergenById(a)?.names.es}>{allergenById(a)?.icon}</span>)}
                    {!d.allergens_reviewed && <span className="tag warn">alérgenos sin revisar</span>}
                    {missing.length > 0 && <span className="tag">falta {missing.join('/').toUpperCase()}</span>}
                    <span className="only-mobile rest-chips">{(d.restaurants ?? []).map((x) => <span key={x} className={'rest-chip r-' + x}>{SHORT[x] ?? x}</span>)}</span>
                  </>
                );
              },
            }),
            {
              key: 'rest', label: 'Restaurantes', hideMobile: true,
              sort: (r) => (r.dish.restaurants ?? []).length * 10 + ((r.dish.restaurants ?? []).includes('talamanca') ? 1 : 0),
              render: (r) => (
                <span className="rest-chips">
                  {(r.dish.restaurants ?? []).map((x) => <span key={x} className={'rest-chip r-' + x}>{SHORT[x] ?? x}</span>)}
                </span>
              ),
            },
            {
              key: 'act', label: '', align: 'right', width: '90px',
              render: (r) => r.dish.active ? (
                <button className="link danger small" onClick={(e) => { e.stopPropagation(); archive(r.dish); }}>quitar</button>
              ) : (
                <button className="link small" onClick={(e) => { e.stopPropagation(); restore(r.dish); }}>recuperar</button>
              ),
            },
          ]}
          rowKey={(r) => r.dish.id}
          searchText={dishSearch}
          searchPlaceholder="Buscar plato (en cualquier idioma)…"
          initialSort={{ key: 'name', dir: 'asc' }}
          onRowClick={(r) => setDetail(r.dish)}
          empty="No hay platos con estos filtros."
        />
      </div>

      {detail && (
        <DishDetail
          dish={detail}
          menus={menus}
          dishes={new Map(dishes.map((d) => [d.id, d]))}
          onClose={() => setDetail(null)}
          onEdit={() => { setEdit(detail); setDetail(null); }}
        />
      )}

      {edit && (
        <DishForm
          initial={edit}
          onClose={() => setEdit(null)}
          onSaved={(d) => { setDishes((ds) => [...ds!.filter((x) => x.id !== d.id), d]); setEdit(null); }}
        />
      )}
    </div>
  );
}
