'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DishForm, { COURSE_LABEL } from '@/components/DishForm';
import DishPicker from '@/components/DishPicker';
import MenuSheet from '@/components/MenuSheet';
import SheetPreview from '@/components/SheetPreview';
import StorySheet from '@/components/StorySheet';
import MonthPicker from '@/components/MonthPicker';
import { allergenById } from '@/lib/allergens';
import { api, usageMap } from '@/lib/api';
import { addDays, agoLabel, daysBetween, shortDate, todayISO } from '@/lib/dates';
import { LANG_NAMES, formatSheetDate } from '@/lib/i18n';
import { pdfFileName, sharePdf, sheetToPdf, downloadBlob, storyToPng, shareImage } from '@/lib/pdf';
import { COURSES, LANGS, brandOf, dishName, type Course, type Dish, type Lang, type Menu, type Settings } from '@/lib/types';
import { useRestaurant } from '@/lib/restaurant';

const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
function weekDays(iso: string): string[] {
  const wd = (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const monday = addDays(iso, -wd);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
function longDate(iso: string): string {
  const s = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(iso + 'T12:00:00Z'));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function MenuEditor({ date }: { date: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const fromParam = search.get('from');
  const [rest] = useRestaurant();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [exists, setExists] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string>('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [calOpen, setCalOpen] = useState(false);
  const [previewKind, setPreviewKind] = useState<'a4' | 'story'>('a4');
  const storyRef = useRef<HTMLDivElement>(null);
  const [newDish, setNewDish] = useState<Partial<Dish> | null>(null);
  const [dupOpen, setDupOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };

  // ---------- Carga ----------
  const load = useCallback(async () => {
    if (!rest) return;
    setError('');
    setMenu(null);
    try {
      const [s, ds, ms] = await Promise.all([api.settings(rest), api.dishes(), api.menus(rest)]);
      setSettings(s);
      setDishes(ds);
      setMenus(ms);
      const current = ms.find((m) => m.date === date) ?? null;
      setExists(!!current);
      const src = fromParam ? ms.find((m) => m.date === fromParam) : null;
      if (src) {
        // Duplicado desde el histórico: se copia y queda pendiente de guardar
        setMenu({ ...src, id: current?.id, date, restaurant_id: s.restaurant_id, sent_at: null });
        setDirty(true);
      } else if (current) {
        setMenu(current);
      } else {
        setMenu({ restaurant_id: s.restaurant_id, date, price: s.default_price, phone: s.phone, notes: null, languages: s.languages, items: [] });
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [date, fromParam, rest]);

  useEffect(() => { load(); }, [load]);

  // Aviso al salir con cambios sin guardar
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const dishMap = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);
  const usage = useMemo(() => usageMap(menus.filter((m) => m.date !== date)), [menus, date]);
  const menuDates = useMemo(() => new Set(menus.map((m) => m.date)), [menus]);
  const previous = useMemo(() => menus.filter((m) => m.date < date).slice(0, 30), [menus, date]);

  if (error) return <div className="page"><div className="error">{error}</div><button className="btn" onClick={load}>Reintentar</button></div>;
  if (!menu || !settings) return <div className="page"><div className="loading">Cargando…</div></div>;

  // ---------- Edición ----------
  const update = (patch: Partial<Menu>) => { setMenu({ ...menu, ...patch }); setDirty(true); };
  const itemsOf = (c: Course) => menu.items.filter((i) => i.course === c);
  const renumber = (items: Menu['items']) =>
    COURSES.flatMap((c) => items.filter((i) => i.course === c).map((i, idx) => ({ ...i, position: idx })));

  const addItem = (c: Course, d: Dish) => update({ items: renumber([...menu.items, { dish_id: d.id, course: c, position: 999 }]) });
  const removeItem = (c: Course, id: string) => update({ items: renumber(menu.items.filter((i) => !(i.course === c && i.dish_id === id))) });
  const moveItem = (c: Course, idx: number, dir: -1 | 1) => {
    const list = itemsOf(c);
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    [list[idx], list[j]] = [list[j], list[idx]];
    update({ items: renumber([...menu.items.filter((i) => i.course !== c), ...list.map((i, p) => ({ ...i, position: p }))]) });
  };
  const toggleLang = (l: Lang) => {
    const has = menu.languages.includes(l);
    if (has && menu.languages.length === 1) return;
    const next = has ? menu.languages.filter((x) => x !== l) : LANGS.filter((x) => x === l || menu.languages.includes(x));
    update({ languages: next });
  };

  const duplicateFrom = (src: Menu) => {
    update({ items: src.items.map((i) => ({ ...i })), price: src.price, phone: src.phone, notes: src.notes, languages: src.languages });
    setDupOpen(false);
    flash(`Copiado el menú del ${shortDate(src.date)}`);
  };

  // ---------- Avisos ----------
  const warnings: string[] = [];
  for (const it of menu.items) {
    const d = dishMap.get(it.dish_id);
    if (!d) continue;
    const last = usage.get(d.id)?.find((x) => x < date);
    if (last) {
      const n = daysBetween(last, date);
      if (n <= settings.repeat_days) warnings.push(`«${d.name_es}» ya salió ${agoLabel(n)} (${shortDate(last)}).`);
    }
  }
  for (const l of menu.languages.filter((l) => l !== 'es')) {
    const missing = menu.items.map((i) => dishMap.get(i.dish_id)).filter((d) => d && !dishName(d, l)) as Dish[];
    if (missing.length) warnings.push(`Sin traducción al ${LANG_NAMES[l]}: ${missing.map((d) => d.name_es).join(', ')}.`);
  }
  const unreviewed = menu.items.map((i) => dishMap.get(i.dish_id)).filter((d) => d && !d.allergens_reviewed) as Dish[];
  if (unreviewed.length) warnings.push(`Alérgenos sin revisar: ${unreviewed.map((d) => d.name_es).join(', ')}.`);

  // ---------- Acciones ----------
  async function save(silent = false) {
    if (!menu) return false;
    if (!menu.items.length) { flash('Añade al menos un plato'); return false; }
    setBusy('save');
    try {
      await api.saveMenu({ ...menu, restaurant_id: settings?.restaurant_id ?? rest ?? undefined });
      setDirty(false);
      setExists(true);
      setMenus((ms) => [menu, ...ms.filter((m) => m.date !== menu.date)].sort((a, b) => (a.date < b.date ? 1 : -1)));
      if (!silent) flash('Menú guardado');
      return true;
    } catch (e) {
      flash('Error: ' + (e as Error).message);
      return false;
    } finally {
      setBusy('');
    }
  }

  async function makePdf(): Promise<Blob | null> {
    if (dirty && !(await save(true))) return null;
    if (!exportRef.current) return null;
    return sheetToPdf(exportRef.current);
  }

  async function onShare() {
    setBusy('share');
    try {
      const blob = await makePdf();
      if (!blob) return;
      const text = `${settings!.restaurant_name} · Menú del día ${formatSheetDate(date, 'es')}`;
      const r = await sharePdf(blob, pdfFileName(date), text);
      if (r === 'fallback') flash('PDF descargado. Adjúntalo en WhatsApp Web.');
    } catch (e) {
      flash('Error al generar el PDF: ' + (e as Error).message);
    } finally { setBusy(''); }
  }

  async function onDownload() {
    setBusy('pdf');
    try {
      const blob = await makePdf();
      if (blob) downloadBlob(blob, pdfFileName(date));
    } finally { setBusy(''); }
  }

  async function onStory() {
    setBusy('story');
    try {
      if (dirty && !(await save(true))) return;
      if (!storyRef.current) return;
      const blob = await storyToPng(storyRef.current);
      const r = await shareImage(blob, `Menu-del-dia-${date}-instagram.png`);
      if (r === 'downloaded') flash('Imagen descargada. Súbela como historia en Instagram.');
    } catch (e) {
      flash('Error al generar la imagen: ' + (e as Error).message);
    } finally { setBusy(''); }
  }

  async function onPrint() {
    if (dirty && !(await save(true))) return;
    window.print();
  }

  async function onDelete() {
    if (!confirm(`¿Borrar el menú del ${shortDate(date)}?`)) return;
    await api.deleteMenu(rest, date);
    setDirty(false);
    flash('Menú borrado');
    router.push('/historico');
  }

  const go = (d: string) => {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Salir igualmente?')) return;
    setDirty(false);
    router.push(d === todayISO() ? '/' : `/menu/${d}`);
  };

  const isToday = date === todayISO();

  return (
    <div className="page editor">
      {/* Cabecera con fecha */}
      <div className="datebox no-print">
        <div className="datebox-top">
          <button className="icon-btn" onClick={() => go(addDays(date, -1))} aria-label="Día anterior">‹</button>
          <div className="datebox-title">
            <div className="datebox-rest">{settings.restaurant_name}</div>
            <div className="datebox-day"><span className="long">{longDate(date)}</span><span className="short">{shortDate(date)}</span></div>
            <div className="datebox-sub">
              {isToday && <span className="status today">Hoy</span>}
              <span className={'status ' + (exists ? (dirty ? 'warn' : 'ok') : 'new')}>
                {exists ? (dirty ? 'Cambios sin guardar' : 'Guardado') : 'Sin menú'}
              </span>
            </div>
          </div>
          {!isToday && <button className="btn ghost small" onClick={() => go(todayISO())}>Hoy</button>}
          <div className="cal-wrap">
            <button className={'icon-btn' + (calOpen ? ' on' : '')} title="Calendario" onClick={() => setCalOpen((v) => !v)}>📅</button>
            {calOpen && (
              <MonthPicker
                value={date}
                today={todayISO()}
                marked={menuDates}
                onClose={() => setCalOpen(false)}
                onPick={(d) => { setCalOpen(false); if (d !== date) go(d); }}
              />
            )}
          </div>
          <button className="icon-btn" onClick={() => go(addDays(date, 1))} aria-label="Día siguiente">›</button>
        </div>
        <div className="week">
          <button className="week-nav" onClick={() => go(addDays(date, -7))} aria-label="Semana anterior">«</button>
          {weekDays(date).map((d) => {
            const has = menuDates.has(d);
            const cls = 'week-day' + (d === date ? ' sel' : '') + (d === todayISO() ? ' today' : '') + (has ? ' has' : '');
            return (
              <button key={d} className={cls} onClick={() => d !== date && go(d)} title={has ? 'Con menú' : 'Sin menú'}>
                <span className="wd">{WD[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7]}</span>
                <span className="dn">{+d.slice(8)}</span>
                <span className="dot" />
              </button>
            );
          })}
          <button className="week-nav" onClick={() => go(addDays(date, 7))} aria-label="Semana siguiente">»</button>
        </div>
      </div>

      <div className="tabs no-print">
        <button className={tab === 'edit' ? 'on' : ''} onClick={() => setTab('edit')}>Editar</button>
        <button className={tab === 'preview' ? 'on' : ''} onClick={() => setTab('preview')}>Vista previa</button>
      </div>

      <div className="editor-grid no-print">
        <div className={'editor-form' + (tab === 'edit' ? '' : ' hide-mobile')}>
          {!exists && menu.items.length === 0 && previous.length > 0 && (
            <div className="card highlight">
              <div><b>¿Partimos de un menú anterior?</b></div>
              <div className="row">
                <button className="btn primary" onClick={() => duplicateFrom(previous[0])}>Duplicar el del {shortDate(previous[0].date)}</button>
                <button className="btn ghost" onClick={() => setDupOpen(true)}>Elegir otro…</button>
              </div>
            </div>
          )}

          {COURSES.map((c) => (
            <div key={c} className="card">
              <div className="card-title">{COURSE_LABEL[c]}</div>
              {itemsOf(c).map((it, idx, arr) => {
                const d = dishMap.get(it.dish_id);
                if (!d) return null;
                const last = usage.get(d.id)?.find((x) => x < date);
                const n = last ? daysBetween(last, date) : null;
                return (
                  <div key={it.dish_id} className="item-row">
                    <div className="item-main">
                      <div className="item-name">{d.name_es}</div>
                      <div className="item-meta">
                        {d.allergens.map((a) => <span key={a} title={allergenById(a)?.names.es} className="alg-chip">{allergenById(a)?.icon}</span>)}
                        {!d.allergens_reviewed && <span className="tag warn">alérgenos sin revisar</span>}
                        {n !== null && <span className={'tag' + (n <= settings.repeat_days ? ' warn' : '')}>{agoLabel(n)}</span>}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button className="icon-btn sm" disabled={idx === 0} onClick={() => moveItem(c, idx, -1)}>↑</button>
                      <button className="icon-btn sm" disabled={idx === arr.length - 1} onClick={() => moveItem(c, idx, 1)}>↓</button>
                      <button className="icon-btn sm" onClick={() => setNewDish(d)} title="Editar plato">✎</button>
                      <button className="icon-btn sm danger" onClick={() => removeItem(c, d.id)}>✕</button>
                    </div>
                  </div>
                );
              })}
              <DishPicker
                course={c}
                dishes={dishes}
                exclude={itemsOf(c).map((i) => i.dish_id)}
                usage={usage}
                date={date}
                onPick={(d) => addItem(c, d)}
                onCreate={(name) => setNewDish({ course: c, name_es: name })}
              />
            </div>
          ))}

          <div className="card">
            <div className="card-title">Datos del menú</div>
            <div className="grid2">
              <label className="field compact">
                <span>Precio (€)</span>
                <input type="number" step="0.10" min="0" inputMode="decimal" value={menu.price}
                  onChange={(e) => update({ price: Number(e.target.value) })} />
              </label>
              <label className="field compact">
                <span>Teléfono de reservas</span>
                <input value={menu.phone} inputMode="tel" onChange={(e) => update({ phone: e.target.value })} />
              </label>
            </div>
            <label className="field compact">
              <span>Nota al pie (opcional)</span>
              <input value={menu.notes ?? ''} placeholder="Ej.: Pan y bebida incluidos" onChange={(e) => update({ notes: e.target.value || null })} />
            </label>
            <div className="field compact">
              <span>Idiomas del documento</span>
              <div className="chips">
                {LANGS.map((l) => (
                  <button key={l} className={'chip' + (menu.languages.includes(l) ? ' on' : '')} onClick={() => toggleLang(l)}>
                    {LANG_NAMES[l]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="card warnbox">
              {warnings.map((w, i) => <div key={i}>⚠️ {w}</div>)}
            </div>
          )}

          {exists && (
            <div className="row end">
              <button className="btn ghost small" onClick={() => setDupOpen(true)}>Copiar de otro día</button>
              <button className="btn ghost small danger" onClick={onDelete}>Borrar menú</button>
            </div>
          )}
        </div>

        <div className={'editor-preview' + (tab === 'preview' ? '' : ' hide-mobile')}>
          <div className="seg preview-switch">
            <button className={previewKind === 'a4' ? 'on' : ''} onClick={() => setPreviewKind('a4')}>Hoja A4</button>
            <button className={previewKind === 'story' ? 'on' : ''} onClick={() => setPreviewKind('story')}>Instagram</button>
          </div>
          {previewKind === 'a4' ? (
            <SheetPreview>
              <MenuSheet menu={menu} dishes={dishMap} brand={brandOf(settings)} />
            </SheetPreview>
          ) : (
            <SheetPreview width={1080} height={1920}>
              <StorySheet menu={menu} dishes={dishMap} brand={brandOf(settings)} />
            </SheetPreview>
          )}
        </div>
      </div>

      {/* Barra de acciones fija */}
      <div className="action-bar no-print">
        <button className="btn" onClick={() => save()} disabled={!!busy || !dirty}>{busy === 'save' ? 'Guardando…' : '💾 Guardar'}</button>
        <button className="btn" onClick={onPrint} disabled={!!busy}>🖨️ Imprimir</button>
        <button className="btn" onClick={onDownload} disabled={!!busy}>{busy === 'pdf' ? '…' : '📄 PDF'}</button>
        <button className="btn whatsapp" onClick={onShare} disabled={!!busy}>{busy === 'share' ? 'Generando…' : '📤 Compartir'}</button>
        <button className="btn instagram" onClick={onStory} disabled={!!busy}>{busy === 'story' ? 'Generando…' : '📸 Instagram'}</button>
      </div>

      {/* Hoja a tamaño real: fuente para el PDF y para imprimir */}
      <div className="export-holder print-only" aria-hidden>
        <MenuSheet ref={exportRef} menu={menu} dishes={dishMap} brand={brandOf(settings)} />
      </div>
      <div className="export-holder no-print" aria-hidden>
        <StorySheet ref={storyRef} menu={menu} dishes={dishMap} brand={brandOf(settings)} />
      </div>

      {newDish && (
        <DishForm
          initial={newDish}
          onClose={() => setNewDish(null)}
          onSaved={(d) => {
            setDishes((ds) => [...ds.filter((x) => x.id !== d.id), d]);
            if (!newDish.id) addItem(d.course, d);
            setNewDish(null);
            flash(newDish.id ? 'Plato actualizado' : 'Plato creado y añadido');
          }}
        />
      )}

      {dupOpen && (
        <div className="modal-bg" onClick={() => setDupOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h2>Copiar de un menú anterior</h2><button className="icon-btn" onClick={() => setDupOpen(false)}>✕</button></div>
            <div className="dup-list">
              {previous.map((m) => (
                <button key={m.date} className="dup-item" onClick={() => duplicateFrom(m)}>
                  <b>{shortDate(m.date)}</b>
                  <span className="muted small">{m.items.map((i) => dishMap.get(i.dish_id)?.name_es).filter(Boolean).join(' · ')}</span>
                </button>
              ))}
              {!previous.length && <div className="muted">No hay menús anteriores.</div>}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
