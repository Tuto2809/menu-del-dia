'use client';
import { useEffect, useRef, useState } from 'react';

const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

interface Props {
  value: string;
  today: string;
  marked: Set<string>;
  onPick: (d: string) => void;
  onClose: () => void;
}

/** Calendario mensual: marca los días que ya tienen menú guardado. */
export default function MonthPicker({ value, today, marked, onPick, onClose }: Props) {
  const [y, setY] = useState(+value.slice(0, 4));
  const [m, setM] = useState(+value.slice(5, 7) - 1);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    setTimeout(() => document.addEventListener('mousedown', h), 0);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [onClose]);

  const move = (delta: number) => {
    const d = new Date(Date.UTC(y, m + delta, 1));
    setY(d.getUTCFullYear());
    setM(d.getUTCMonth());
  };

  const first = new Date(Date.UTC(y, m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => iso(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);

  const monthLabel = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
  const prefix = `${y}-${pad(m + 1)}`;
  const count = [...marked].filter((d) => d.startsWith(prefix)).length;

  return (
    <div ref={ref} className="mp">
      <div className="mp-head">
        <button className="icon-btn sm" onClick={() => move(-1)} aria-label="Mes anterior">‹</button>
        <div className="mp-title">
          <div>{monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}</div>
          <div className="mp-count">{count} {count === 1 ? 'menú' : 'menús'}</div>
        </div>
        <button className="icon-btn sm" onClick={() => move(1)} aria-label="Mes siguiente">›</button>
      </div>
      <div className="mp-grid">
        {WD.map((w) => <div key={w} className="mp-wd">{w}</div>)}
        {cells.map((d, i) =>
          d ? (
            <button
              key={d}
              className={'mp-day' + (marked.has(d) ? ' has' : '') + (d === today ? ' today' : '') + (d === value ? ' sel' : '')}
              onClick={() => onPick(d)}
              title={marked.has(d) ? 'Con menú' : 'Sin menú'}
            >
              {+d.slice(8)}
            </button>
          ) : (
            <div key={'e' + i} />
          ),
        )}
      </div>
      <div className="mp-foot">
        <span className="mp-legend"><span className="mp-sw has" /> Con menú</span>
        <button className="link" onClick={() => onPick(today)}>Hoy</button>
      </div>
    </div>
  );
}
