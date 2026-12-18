'use client';
import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { ALLERGENS } from '@/lib/allergens';
import { LABELS, formatPrice, formatSheetDate } from '@/lib/i18n';
import { COURSES, dishName, type Brand, type Dish, type Lang, type Menu } from '@/lib/types';

interface Props {
  menu: Menu;
  dishes: Map<string, Dish>;
  showAllergens?: boolean;
  brand?: Brand;
}

/**
 * Hoja A4 (794×1123 px a 96 dpi) con el diseño del documento original:
 * logo, título y fecha en caligrafía, secciones subrayadas, teléfono y precio.
 * Con varios idiomas, el primero es el principal y el resto va debajo en pequeño.
 * La escala del contenido se ajusta sola para que quepa siempre en una página.
 */
const TalamancaSheet = forwardRef<HTMLDivElement, Props>(function TalamancaSheet({ menu, dishes, showAllergens = true, brand }, ref) {
  const langs: Lang[] = menu.languages.length ? menu.languages : ['es'];
  const [main, ...others] = langs;
  const L = LABELS[main];

  const contentRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);

  const usedAllergens = new Set<number>();
  for (const it of menu.items) dishes.get(it.dish_id)?.allergens.forEach((a) => usedAllergens.add(a));

  const fitKey = JSON.stringify([menu, langs, showAllergens, dishes.size]);
  useLayoutEffect(() => {
    // Reajuste: empezamos en 1 y reducimos hasta que el contenido quepa.
    setK(1);
  }, [fitKey]);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    if (el.scrollHeight > el.clientHeight + 1 && k > 0.5) setK((v) => Math.round((v - 0.04) * 100) / 100);
  }, [k, fitKey]);

  const px = (n: number) => `${Math.round(n * k * 10) / 10}px`;

  return (
    <div ref={ref} className="sheet">
      <div className="sheet-frame">
        <div ref={contentRef} className="sheet-content">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {brand?.logo || !brand ? (
            <img src={brand?.logo || '/logo.jpg'} alt={brand?.name ?? 'El Hostal Talamanca'} className="sheet-logo" style={{ width: px(brand?.logo?.startsWith('/logos/') ? 470 : 540), marginTop: brand?.logo?.startsWith('/logos/') ? px(18) : undefined }} />
          ) : (
            <div className="cal sheet-brand" style={{ fontSize: px(64) }}>{brand.name}</div>
          )}

          <div className="cal" style={{ fontSize: px(38), marginTop: px(34) }}>{L.title}</div>
          {others.length > 0 && (
            <div className="cal sub" style={{ fontSize: px(19) }}>{others.map((l) => LABELS[l].title).join(' · ')}</div>
          )}
          <div className="cal" style={{ fontSize: px(30), marginTop: px(10) }}>{formatSheetDate(menu.date, main)}</div>

          {COURSES.map((c) => {
            const items = menu.items.filter((i) => i.course === c);
            if (!items.length) return null;
            return (
              <section key={c} style={{ marginTop: px(26) }}>
                <div className="cal underline" style={{ fontSize: px(30) }}>{LABELS[main].courses[c]}</div>
                {others.length > 0 && (
                  <div className="cal sub" style={{ fontSize: px(15), marginTop: px(8) }}>{others.map((l) => LABELS[l].courses[c]).join(' · ')}</div>
                )}
                <div style={{ marginTop: px(12) }}>
                  {items.map((it, idx) => {
                    const d = dishes.get(it.dish_id);
                    if (!d) return null;
                    const trans = others.map((l) => dishName(d, l)).filter(Boolean) as string[];
                    return (
                      <div key={it.dish_id + idx} style={{ marginBottom: px(others.length ? 8 : 4) }}>
                        <div className="cal dish" style={{ fontSize: px(24), lineHeight: 1.45 }}>
                          {dishName(d, main) ?? d.name_es}
                          {showAllergens && d.allergens.length > 0 && (
                            <sup className="alg" style={{ fontSize: px(11) }}>{[...d.allergens].sort((a, b) => a - b).join(' ')}</sup>
                          )}
                        </div>
                        {trans.length > 0 && (
                          <div className="cal sub" style={{ fontSize: px(15), lineHeight: 1.3 }}>{trans.join(' · ')}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <div className="sheet-footer" style={{ paddingTop: px(30) }}>
            <div className="cal bold" style={{ fontSize: px(23) }}>
              {L.phone}
              {others.length > 0 && <span className="sub-inline"> / {others.map((l) => LABELS[l].phone).join(' / ')}</span>}
              &nbsp;&nbsp; {menu.phone}
            </div>
            <div className="cal bold" style={{ fontSize: px(23), marginTop: px(12) }}>
              {L.price}&nbsp; {formatPrice(menu.price, main)}. {L.vat}
              {others.length > 0 && <span className="sub-inline"> · {others.map((l) => LABELS[l].vat).join(' · ')}</span>}
            </div>
            {menu.notes && (
              <div className="cal" style={{ fontSize: px(17), marginTop: px(10) }}>{menu.notes}</div>
            )}
          </div>

          {showAllergens && usedAllergens.size > 0 && (
            <div className="sheet-legend" style={{ fontSize: px(11.5), marginTop: px(24) }}>
              <b>{langs.map((l) => LABELS[l].allergens).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}:</b>{' '}
              {ALLERGENS.filter((a) => usedAllergens.has(a.id))
                .map((a) => `${a.id} ${langs.map((l) => a.names[l]).filter((v, i, arr) => arr.indexOf(v) === i).join('/')}`)
                .join(' · ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});


const BRASA_TXT: Record<string, { coffee: string; vat: string; drinks: string }> = {
  es: { coffee: 'Postre o café', vat: '(IVA incluido)', drinks: 'Bebida aparte' },
  ca: { coffee: 'Postres o cafè', vat: '(IVA inclòs)', drinks: 'Beguda a part' },
  en: { coffee: 'Dessert or coffee', vat: '(VAT included)', drinks: 'Drinks not included' },
  de: { coffee: 'Dessert oder Kaffee', vat: '(inkl. MwSt.)', drinks: 'Getränke extra' },
};

/** Separador de La Brasa: línea fina con un punto en cada extremo y un rombo en el centro. */
function BrSep({ w }: { w: string }) {
  return (
    <div className="br-sep" style={{ width: w }} aria-hidden="true">
      <i className="br-dot" /><span className="br-line-l" /><i className="br-diamond" /><span className="br-line-l" /><i className="br-dot" />
    </div>
  );
}

/**
 * Hoja A4 de La Brasa, igual que su menú impreso: papel crema con ramas de hojas en acuarela
 * (esquina superior derecha e inferior izquierda), «Restaurante Jardín» + logo, «MENÚ / DEL DIA»
 * en serif grande, separadores con rombo, platos en mayúsculas y al pie «Postre o café»,
 * precio, «(IVA incluido)» y «Bebida aparte».
 */
const BrasaSheet = forwardRef<HTMLDivElement, Props>(function BrasaSheet({ menu, dishes, showAllergens = true, brand }, ref) {
  const langs: Lang[] = menu.languages.length ? menu.languages : ['es'];
  const [main, ...others] = langs;
  const T = BRASA_TXT[main] ?? BRASA_TXT.es;
  const contentRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const usedAllergens = new Set<number>();
  for (const it of menu.items) dishes.get(it.dish_id)?.allergens.forEach((a) => usedAllergens.add(a));
  const fitKey = JSON.stringify([menu, langs, showAllergens, dishes.size]);
  useLayoutEffect(() => { setK(1); }, [fitKey]);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (el && el.scrollHeight > el.clientHeight + 1 && k > 0.5) setK((v) => Math.round((v - 0.04) * 100) / 100);
  }, [k, fitKey]);
  const px = (n: number) => `${Math.round(n * k * 10) / 10}px`;

  const group = (c: 'primero' | 'segundo' | 'postre', gap: number) => {
    const items = menu.items.filter((i) => i.course === c).sort((a, b) => a.position - b.position);
    return (
      <div className="br-group" style={{ gap: px(gap) }}>
        {items.map((it, idx) => {
          const d = dishes.get(it.dish_id);
          if (!d) return null;
          const trans = others.map((l) => dishName(d, l)).filter(Boolean) as string[];
          return (
            <div key={it.dish_id + idx}>
              <div className="br-dish" style={{ fontSize: px(28) }}>
                {dishName(d, main) ?? d.name_es}
                {showAllergens && d.allergens.length > 0 && (
                  <sup className="alg" style={{ fontSize: px(10) }}>{[...d.allergens].sort((a, b) => a - b).join(' ')}</sup>
                )}
              </div>
              {trans.length > 0 && <div className="br-sub" style={{ fontSize: px(14), marginTop: px(1) }}>{trans.join(' · ')}</div>}
            </div>
          );
        })}
      </div>
    );
  };
  const postres = menu.items.filter((i) => i.course === 'postre');
  const nSeg = menu.items.filter((i) => i.course === 'segundo').length;
  const price = menu.price.toFixed(2).replace('.', ',');

  return (
    <div ref={ref} className="sheet brasa">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="br-bg" src="/logos/la-brasa-fondo.jpg" alt="" />
      <div ref={contentRef} className="br-content">
        <div className="br-kicker" style={{ fontSize: px(9) }}>Restaurante Jardín</div>
        {brand?.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logo} alt={brand.name} style={{ width: px(122), marginTop: px(1) }} />
        ) : (
          <div className="br-title" style={{ fontSize: px(30) }}>{brand?.name ?? 'La Brasa'}</div>
        )}
        <div className="br-menu" style={{ fontSize: px(74), marginTop: px(14) }}>MENÚ</div>
        <div className="br-deldia" style={{ fontSize: px(25), marginTop: px(8) }}>DEL DIA</div>

        <div style={{ height: px(26) }} />
        <BrSep w={px(340)} />
        <div style={{ height: px(34) }} />
        {group('primero', 10)}
        <div style={{ height: px(42) }} />
        <BrSep w={px(340)} />
        <div style={{ height: px(36) }} />
        {group('segundo', nSeg <= 2 ? 34 : 10)}
        <div style={{ height: px(30) }} />
        <BrSep w={px(340)} />
        <div style={{ height: px(40) }} />

        {postres.length > 0 && <>{group('postre', 10)}<div style={{ height: px(12) }} /></>}
        <div className="br-line" style={{ fontSize: px(25) }}>
          {postres.length > 0 ? T.coffee.replace(/^\S+\s/, '') : T.coffee}
          {others.length > 0 && <div className="br-sub" style={{ fontSize: px(13) }}>{others.map((l) => (BRASA_TXT[l] ?? BRASA_TXT.es).coffee).join(' · ')}</div>}
        </div>
        <div className="br-line" style={{ fontSize: px(25), marginTop: px(8) }}>{price}</div>
        <div className="br-line" style={{ fontSize: px(22), marginTop: px(6) }}>{langs.map((l) => (BRASA_TXT[l] ?? BRASA_TXT.es).vat).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}</div>
        <div className="br-line" style={{ fontSize: px(16), marginTop: px(10) }}>{langs.map((l) => (BRASA_TXT[l] ?? BRASA_TXT.es).drinks).join(' / ')}</div>
        {menu.notes && <div className="br-line" style={{ fontSize: px(16), marginTop: px(18), textTransform: 'none' }}>{menu.notes}</div>}
        {showAllergens && usedAllergens.size > 0 && (
          <div className="sheet-legend br-legend" style={{ fontSize: px(10), marginTop: px(26) }}>
            <b>{langs.map((l) => LABELS[l].allergens).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}:</b>{' '}
            {ALLERGENS.filter((a) => usedAllergens.has(a.id))
              .map((a) => `${a.id} ${langs.map((l) => a.names[l]).filter((v, i, arr) => arr.indexOf(v) === i).join('/')}`)
              .join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
});

const GUINEU_TXT: Record<string, { courses: Record<'primero' | 'segundo' | 'postre', string>; choose: string; included: string; perPerson: string }> = {
  ca: { courses: { primero: 'Primer plat', segundo: 'Segon plat', postre: 'Postres' }, choose: 'a escollir', included: "Copa de vi L'Oratge i aigua inclòs", perPerson: 'per persona' },
  es: { courses: { primero: 'Primer plato', segundo: 'Segundo plato', postre: 'Postres' }, choose: 'a elegir', included: "Copa de vino L'Oratge y agua incluido", perPerson: 'por persona' },
  en: { courses: { primero: 'Starter', segundo: 'Main course', postre: 'Dessert' }, choose: 'to choose', included: "Glass of L'Oratge wine and water included", perPerson: 'per person' },
  de: { courses: { primero: 'Vorspeise', segundo: 'Hauptgang', postre: 'Dessert' }, choose: 'zur Wahl', included: "Glas L'Oratge-Wein und Wasser inklusive", perPerson: 'pro Person' },
};
function longDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const loc = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB', de: 'de-DE' }[lang as string] ?? 'es-ES';
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: 'UTC' }).format(date);
  const month = new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' }).format(date);
  const W = wd.charAt(0).toUpperCase() + wd.slice(1);
  if (lang === 'ca') return `${W} ${d} ${/^[aeiou]/i.test(month) ? "d'" : 'de '}${month} del ${y}`;
  if (lang === 'es') return `${W} ${d} de ${month} del ${y}`;
  if (lang === 'de') return `${W}, ${d}. ${month} ${y}`;
  return `${W} ${d} ${month} ${y}`;
}

/**
 * Hoja A4 de La Guineu, como su menú impreso: logo, fecha en catalán y castellano,
 * títulos en negrita subrayados, platos con viñeta «catalán / castellano»
 * y al pie la copa de vino y el agua incluidos con el precio por persona.
 */
const GuineuSheet = forwardRef<HTMLDivElement, Props>(function GuineuSheet({ menu, dishes, showAllergens = true, brand }, ref) {
  const langs: Lang[] = menu.languages.length ? menu.languages : ['ca', 'es'];
  const T = (l: Lang) => GUINEU_TXT[l] ?? GUINEU_TXT.es;
  const main = langs[0];
  const contentRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const usedAllergens = new Set<number>();
  for (const it of menu.items) dishes.get(it.dish_id)?.allergens.forEach((a) => usedAllergens.add(a));
  const fitKey = JSON.stringify([menu, langs, showAllergens, dishes.size]);
  useLayoutEffect(() => { setK(1); }, [fitKey]);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (el && el.scrollHeight > el.clientHeight + 1 && k > 0.5) setK((v) => Math.round((v - 0.04) * 100) / 100);
  }, [k, fitKey]);
  const px = (n: number) => `${Math.round(n * k * 10) / 10}px`;
  const price = formatPrice(menu.price, main).replace(/\s/g, '');

  return (
    <div ref={ref} className="sheet guineu">
      <div ref={contentRef} className="gu-content">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {brand?.logo ? <img src={brand.logo} alt={brand.name} style={{ width: px(380) }} /> : <div className="gu-title" style={{ fontSize: px(48) }}>{brand?.name ?? 'La Guineu'}</div>}
        <div className="gu-date" style={{ fontSize: px(17), marginTop: px(30) }}>{langs.map((l) => longDate(menu.date, l)).join('/ ')}</div>

        {COURSES.map((c) => {
          const items = menu.items.filter((i) => i.course === c).sort((a, b) => a.position - b.position);
          if (!items.length) return null;
          return (
            <section key={c} style={{ marginTop: px(c === 'primero' ? 22 : 54) }}>
              <div className="gu-head" style={{ fontSize: px(20) }}>
                <span className="gu-u">{T(main).courses[c]}</span>
                {c === 'segundo' && items.length > 1 && <span className="gu-u gu-choose" style={{ fontSize: px(16) }}> ({T(main).choose})</span>}
              </div>
              <div style={{ marginTop: px(c === 'postre' ? 12 : 30) }}>
                {items.map((it, idx) => {
                  const d = dishes.get(it.dish_id);
                  if (!d) return null;
                  const names = langs.map((l) => dishName(d, l) ?? d.name_es).filter((v, i, a) => a.indexOf(v) === i);
                  return (
                    <div key={it.dish_id + idx} className={'gu-dish' + (c === 'postre' ? ' plain' : '')} style={{ fontSize: px(18.5), marginBottom: px(c === 'postre' ? 2 : 6) }}>
                      {names.join(' / ')}
                      {showAllergens && d.allergens.length > 0 && <sup className="alg" style={{ fontSize: px(10) }}>{[...d.allergens].sort((a, b) => a - b).join(' ')}</sup>}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div className="gu-foot" style={{ fontSize: px(18), marginTop: px(70) }}>
          {langs.map((l) => T(l).included).join(' / ')}. {price} {T(main).perPerson}.
        </div>
        {menu.notes && <div className="gu-foot" style={{ fontSize: px(16), marginTop: px(14) }}>{menu.notes}</div>}
        {showAllergens && usedAllergens.size > 0 && (
          <div className="sheet-legend" style={{ fontSize: px(10.5), marginTop: px(30) }}>
            <b>{langs.map((l) => LABELS[l].allergens).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}:</b>{' '}
            {ALLERGENS.filter((a) => usedAllergens.has(a.id))
              .map((a) => `${a.id} ${langs.map((l) => a.names[l]).filter((v, i, arr) => arr.indexOf(v) === i).join('/')}`)
              .join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
});

const MenuSheet = forwardRef<HTMLDivElement, Props>(function MenuSheet(props, ref) {
  const t = props.brand?.template;
  if (t === 'brasa') return <BrasaSheet ref={ref} {...props} />;
  if (t === 'guineu') return <GuineuSheet ref={ref} {...props} />;
  return <TalamancaSheet ref={ref} {...props} />;
});

export default MenuSheet;
