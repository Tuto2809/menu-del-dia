'use client';
import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { VineStory } from './Vine';
import { COURSES, type Brand, type Dish, type Menu } from '@/lib/types';

const COURSE_TITLE = { primero: 'PRIMER PLATO', segundo: 'SEGUNDO PLATO', postre: 'POSTRE' } as const;

function weekday(iso: string) {
  const d = new Date(iso + 'T12:00:00Z');
  const s = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function dayMonth(iso: string) {
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d);
}
function formatPhone(p: string) {
  const digits = p.replace(/\D/g, '');
  return digits.length === 9 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : p;
}

/**
 * Historia de Instagram (1080×1920) con el estilo que usa el restaurante:
 * fondo azul, «MENÚ DEL DÍA» en amarillo, día de la semana, platos en blanco, precio y reservas.
 */
const StorySheet = forwardRef<HTMLDivElement, { menu: Menu; dishes: Map<string, Dish>; brand?: Brand }>(function StorySheet({ menu, dishes, brand }, ref) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => {
    // Al cargar las fuentes cambia la altura del texto: volver a ajustar
    document.fonts?.ready.then(() => setFontsTick((t) => t + 1));
  }, []);
  const fitKey = JSON.stringify(menu.items) + menu.price + menu.phone + '|' + fontsTick + '|' + dishes.size;

  useLayoutEffect(() => { setK(1); }, [fitKey]);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (el && el.scrollHeight > el.clientHeight + 1 && k > 0.55) setK((v) => Math.round((v - 0.03) * 100) / 100);
  }, [k, fitKey]);

  const isBrasa = brand?.template === 'brasa';
  const isGuineu = brand?.template === 'guineu';
  const px = (n: number) => `${Math.round(n * k)}px`;

  return (
    <div ref={ref} className={'story' + (isBrasa ? ' brasa' : isGuineu ? ' guineu' : '')}>
      <div className="story-reeds" />
      {isBrasa && <VineStory />}
      <div ref={contentRef} className="story-content">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!brand || brand.template === 'talamanca' ? (
          <img src="/logo-story.png" alt="El Hostal Talamanca" className="story-logo" />
        ) : brand.logo ? (
          <img src={brand.logo.startsWith('/logos/') ? brand.logo.replace(/\.png$/, '-blanco.png') : brand.logo} alt={brand.name} className="story-logo story-logo-wide" />
        ) : (
          <div className="story-brand">{brand.name}</div>
        )}
        <div className="story-title">MENÚ<br />DEL DÍA</div>
        <div className="story-rule" />
        <div className="story-day">{weekday(menu.date)}</div>
        <div className="story-date">{dayMonth(menu.date)}</div>

        {COURSES.map((c) => {
          const items = menu.items.filter((i) => i.course === c);
          if (!items.length) return null;
          return (
            <div key={c} style={{ marginTop: px(30) }}>
              <div className="story-course" style={{ fontSize: px(56) }}>{COURSE_TITLE[c]}</div>
              {items.map((it) => (
                <div key={it.dish_id} className="story-dish" style={{ fontSize: px(54) }}>
                  {dishes.get(it.dish_id)?.name_es}
                </div>
              ))}
            </div>
          );
        })}
        {isBrasa && !menu.items.some((i) => i.course === 'postre') && (
          <div style={{ marginTop: px(30) }}>
            <div className="story-course" style={{ fontSize: px(56) }}>CAFÉ O POSTRE</div>
          </div>
        )}

        <div className="story-brush" style={{ marginTop: px(52) }} />
        <div className="story-price">{menu.price.toFixed(2).replace('.', ',')} €</div>
        {isBrasa ? (
          <div className="story-phone" style={{ fontSize: px(52) }}>IVA incluido · Bebidas aparte</div>
        ) : isGuineu ? (
          <div className="story-phone" style={{ fontSize: px(48) }}>Copa de vino y agua incluidos</div>
        ) : (
          <div className="story-phone">Reservas / {formatPhone(menu.phone)}</div>
        )}
      </div>
    </div>
  );
});

export default StorySheet;
