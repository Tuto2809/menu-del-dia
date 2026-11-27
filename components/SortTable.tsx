'use client';
import { useMemo, useState, type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  label: string;
  /** Valor para ordenar (texto, número o fecha ISO). null/undefined va siempre al final. */
  sort?: (row: T) => string | number | null | undefined;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  /** Ocultar en móvil */
  hideMobile?: boolean;
  /** Dirección inicial al pulsar la cabecera */
  firstDir?: 'asc' | 'desc';
  width?: string;
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  /** Controles extra junto al buscador (filtros) */
  toolbar?: ReactNode;
  maxHeight?: string;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** Tabla con buscador y ordenación por cualquier columna (clic en la cabecera). */
export default function SortTable<T>({
  rows, columns, rowKey, searchText, searchPlaceholder = 'Buscar…', initialSort, onRowClick, empty, toolbar, maxHeight,
}: Props<T>) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(initialSort ?? null);

  const view = useMemo(() => {
    const nq = norm(q.trim());
    let out = nq && searchText ? rows.filter((r) => norm(searchText(r)).includes(nq)) : rows;
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sort) {
      const dir = sort!.dir === 'asc' ? 1 : -1;
      out = [...out].sort((a, b) => {
        const va = col.sort!(a), vb = col.sort!(b);
        const na = va === null || va === undefined || va === '', nb = vb === null || vb === undefined || vb === '';
        if (na || nb) return na === nb ? 0 : na ? 1 : -1;
        const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb));
        return c * dir;
      });
    }
    return out;
  }, [rows, q, sort, columns, searchText]);

  const clickHeader = (c: Column<T>) => {
    if (!c.sort) return;
    setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: c.firstDir ?? 'asc' }));
  };

  return (
    <div className="st">
      {(searchText || toolbar) && (
        <div className="st-tools">
          {searchText && (
            <div className="st-search">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} />
              {q && <button className="st-clear" onClick={() => setQ('')} aria-label="Borrar búsqueda">✕</button>}
            </div>
          )}
          {toolbar}
          <span className="st-count muted small">{view.length === rows.length ? `${rows.length}` : `${view.length} de ${rows.length}`}</span>
        </div>
      )}
      <div className="st-scroll" style={maxHeight ? { maxHeight } : undefined}>
        <table className="st-table">
          <thead>
            <tr>
              {columns.map((c) => {
                const on = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    className={(c.sort ? 'sortable' : '') + (on ? ' on' : '') + (c.hideMobile ? ' hm' : '')}
                    style={{ textAlign: c.align ?? 'left', width: c.width }}
                    onClick={() => clickHeader(c)}
                    aria-sort={on ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {c.label}
                    {c.sort && <span className="st-arrow">{on ? (sort!.dir === 'asc' ? '▲' : '▼') : '↕'}</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={rowKey(r)} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                {columns.map((c) => (
                  <td key={c.key} className={c.hideMobile ? 'hm' : ''} style={{ textAlign: c.align ?? 'left' }}>{c.render(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!view.length && <div className="muted center small">{q ? 'Ningún resultado para esa búsqueda.' : empty ?? 'Sin datos.'}</div>}
      </div>
    </div>
  );
}
