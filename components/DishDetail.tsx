'use client';
import Link from 'next/link';
import { COURSE_LABEL } from '@/components/DishForm';
import { allergenById } from '@/lib/allergens';
import { agoLabel, daysBetween, monthLabel, shortDate, todayISO } from '@/lib/dates';
import type { Dish, Menu } from '@/lib/types';

interface Props {
  dish: Dish;
  menus: Menu[];
  dishes: Map<string, Dish>;
  onClose: () => void;
  /** Si se indica, «Abrir ficha» edita aquí mismo en vez de ir a Platos */
  onEdit?: () => void;
}

/** Ficha emergente de un plato: cuándo ha salido, con qué platos y acceso a su ficha. */
export default function DishDetail({ dish, menus, dishes, onClose, onEdit }: Props) {
  const today = todayISO();
  const appearances = menus
    .filter((m) => m.items.some((i) => i.dish_id === dish.id))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const past = appearances.filter((m) => m.date <= today);
  const last = past[0]?.date;
  const gaps = past.slice(0, -1).map((m, i) => daysBetween(past[i + 1].date, m.date));
  const avgGap = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null;

  // Agrupar por mes
  const byMonth: { month: string; list: Menu[] }[] = [];
  for (const m of appearances) {
    const k = m.date.slice(0, 7);
    const g = byMonth.find((x) => x.month === k);
    if (g) g.list.push(m); else byMonth.push({ month: k, list: [m] });
  }
  const menuHref = (d: string) => (d === today ? '/' : `/menu/${d}`);

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal dd" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="dd-course">{COURSE_LABEL[dish.course]}</div>
            <h2>{dish.name_es}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>

        <div className="dd-kpis">
          <div><b>{appearances.length}</b><span>{appearances.length === 1 ? 'vez ofrecido' : 'veces ofrecido'}</span></div>
          <div><b>{last ? agoLabel(daysBetween(last, today)) : '—'}</b><span>última vez</span></div>
          <div><b>{avgGap !== null ? `${avgGap} d` : '—'}</b><span>cada cuánto sale</span></div>
        </div>

        {(dish.allergens.length > 0 || !dish.allergens_reviewed) && (
          <div className="dd-alg">
            {dish.allergens.map((a) => (
              <span key={a} className="tag">{allergenById(a)?.icon} {allergenById(a)?.names.es}</span>
            ))}
            {!dish.allergens_reviewed && <span className="tag warn">alérgenos sin revisar</span>}
          </div>
        )}

        <div className="dd-list">
          {byMonth.map((g) => (
            <div key={g.month}>
              <div className="dd-month">{monthLabel(g.month + '-01')}</div>
              {g.list.map((m) => {
                const others = m.items
                  .filter((i) => i.course === dish.course && i.dish_id !== dish.id)
                  .map((i) => dishes.get(i.dish_id)?.name_es)
                  .filter(Boolean);
                return (
                  <Link key={m.date} href={menuHref(m.date)} className="dd-row">
                    <span className="dd-date">{shortDate(m.date)}</span>
                    <span className="dd-with muted small">{others.length ? `con ${others.join(' · ')}` : ''}</span>
                    <span className="dd-go">›</span>
                  </Link>
                );
              })}
            </div>
          ))}
          {!appearances.length && <div className="muted">Todavía no ha salido en ningún menú.</div>}
        </div>

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cerrar</button>
          {onEdit ? (
            <button className="btn primary" onClick={onEdit}>Editar plato</button>
          ) : (
            <Link className="btn primary" href={`/platos?edit=${dish.id}`}>Abrir ficha del plato</Link>
          )}
        </div>
      </div>
    </div>
  );
}
