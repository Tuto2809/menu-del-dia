'use client';
import type { ReactNode } from 'react';
import type { Column } from '@/components/SortTable';
import { COURSE_LABEL } from '@/components/DishForm';
import { agoLabel, daysBetween, shortDate } from '@/lib/dates';
import { COURSES, type Dish } from '@/lib/types';

export interface DishStat {
  dish: Dish;
  count: number;
  last: string | null;
}

/** Columnas estándar de los listados de platos: Plato · Categoría · Veces · Última vez. */
export function dishColumns(today: string, opts: { meta?: (d: Dish) => ReactNode } = {}): Column<DishStat>[] {
  return [
    {
      key: 'name',
      label: 'Plato',
      sort: (r) => r.dish.name_es,
      render: (r) => (
        <div>
          <div className="st-name">{r.dish.name_es}</div>
          {opts.meta && <div className="st-meta">{opts.meta(r.dish)}</div>}
          <div className="st-sub only-mobile muted small">
            {COURSE_LABEL[r.dish.course]}
          </div>
        </div>
      ),
    },
    {
      key: 'course',
      label: 'Categoría',
      sort: (r) => COURSES.indexOf(r.dish.course),
      render: (r) => <span className="muted">{COURSE_LABEL[r.dish.course]}</span>,
      hideMobile: true,
    },
    {
      key: 'count',
      label: 'Veces',
      sort: (r) => r.count,
      render: (r) => <b>{r.count}</b>,
      align: 'right',
      firstDir: 'desc',
      width: '80px',
    },
    {
      key: 'last',
      label: 'Última vez',
      sort: (r) => r.last,
      render: (r) =>
        r.last ? (
          <span title={shortDate(r.last)}>
            {agoLabel(daysBetween(r.last, today))}
            <span className="muted small hm"> · {shortDate(r.last)}</span>
          </span>
        ) : (
          <span className="muted">nunca</span>
        ),
      align: 'right',
      firstDir: 'desc',
      width: '220px',
    },
  ];
}

export const dishSearch = (r: DishStat) =>
  [r.dish.name_es, r.dish.name_ca, r.dish.name_en, r.dish.name_de, COURSE_LABEL[r.dish.course], ...(r.dish.restaurants ?? []).map((x) => x.replace('-', ' '))].filter(Boolean).join(' ');
