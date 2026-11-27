'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { agoLabel, daysBetween } from '@/lib/dates';
import type { Course, Dish } from '@/lib/types';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

interface Props {
  course: Course;
  dishes: Dish[];
  exclude: string[];
  usage: Map<string, string[]>;
  date: string;
  onPick: (d: Dish) => void;
  onCreate: (name: string) => void;
}

/** Buscador de platos de una categoría, con "último uso" para evitar repeticiones. */
export default function DishPicker({ course, dishes, exclude, usage, date, onPick, onCreate }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const lastUse = (id: string) => usage.get(id)?.find((d) => d < date);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return dishes
      .filter((d) => d.course === course && d.active && !exclude.includes(d.id))
      .filter((d) => !nq || norm([d.name_es, d.name_ca, d.name_en, d.name_de].filter(Boolean).join(' ')).includes(nq))
      .map((d) => ({ d, last: lastUse(d.id) }))
      // Sin búsqueda: primero los que hace más que no salen (rotación)
      .sort((a, b) => {
        if (nq) return a.d.name_es.localeCompare(b.d.name_es, 'es');
        if (!a.last && !b.last) return a.d.name_es.localeCompare(b.d.name_es, 'es');
        if (!a.last) return 1;
        if (!b.last) return -1;
        return a.last < b.last ? -1 : 1;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, dishes, course, exclude, usage, date]);

  const exact = list.some(({ d }) => norm(d.name_es) === norm(q.trim()));

  // Opciones navegables: platos encontrados y, al final, «Crear …»
  type Opt = { kind: 'dish'; d: Dish; last?: string } | { kind: 'create'; name: string };
  const options: Opt[] = [
    ...list.slice(0, 40).map(({ d, last }) => ({ kind: 'dish' as const, d, last })),
    ...(q.trim() && !exact ? [{ kind: 'create' as const, name: q.trim() }] : []),
  ];
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setActive(0); }, [q]);
  // Desplaza SOLO la lista (no la página) para que el plato marcado quede a la vista
  useEffect(() => {
    const box = listRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!box || !el) return;
    const hint = box.querySelector<HTMLElement>('.picker-hint');
    const visibleBottom = box.scrollTop + box.clientHeight - (hint?.offsetHeight ?? 0);
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > visibleBottom) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + (hint?.offsetHeight ?? 0);
  }, [active, open]);

  const choose = (o: Opt | undefined, keepFocus: boolean) => {
    if (!o) return;
    if (o.kind === 'dish') onPick(o.d);
    else onCreate(o.name);
    setQ('');
    setActive(0);
    if (o.kind === 'create' || !keepFocus) { setOpen(false); inputRef.current?.blur(); }
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && options.length) { e.preventDefault(); choose(options[active], true); }
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="picker">
      <input
        ref={inputRef}
        value={q}
        placeholder="＋ Añadir plato…"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onKeyDown={onKey}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />
      {open && (
        <div className="picker-list" ref={listRef} role="listbox">
          {options.map((o, i) => {
            if (o.kind === 'create') {
              return (
                <button
                  key="__create"
                  data-i={i}
                  className={'picker-item create' + (i === active ? ' active' : '')}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => active !== i && setActive(i)}
                  onClick={() => choose(o, false)}
                >
                  ＋ Crear «{o.name}» como plato nuevo
                </button>
              );
            }
            const days = o.last ? daysBetween(o.last, date) : null;
            return (
              <button
                key={o.d.id}
                data-i={i}
                role="option"
                aria-selected={i === active}
                className={'picker-item' + (i === active ? ' active' : '')}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => active !== i && setActive(i)}
                onClick={() => choose(o, false)}
              >
                <span>{o.d.name_es}</span>
                <span className="muted small">{days === null ? 'nunca' : agoLabel(days)}</span>
              </button>
            );
          })}
          {!options.length && <div className="picker-empty">No hay más platos en esta categoría</div>}
          {options.length > 0 && <div className="picker-hint">↑ ↓ para moverte · Intro para añadir · Esc para cerrar</div>}
        </div>
      )}
    </div>
  );
}
