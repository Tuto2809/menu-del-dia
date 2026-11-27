'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MenuSheet from '@/components/MenuSheet';
import SheetPreview from '@/components/SheetPreview';
import StorySheet from '@/components/StorySheet';
import { api, usageMap } from '@/lib/api';
import { addDays, agoLabel, daysBetween, todayISO } from '@/lib/dates';
import { pdfFileName, sharePdf, sheetToPdf, downloadBlob, sheetToPdfBase64, storyToJpegBase64 } from '@/lib/pdf';
import { COURSES, brandOf, type Course, type Dish, type Menu, type Settings } from '@/lib/types';
import { currentRestaurant } from '@/lib/restaurant';
import { menuText, whatsappLink } from '@/lib/whatsapp';

const SLOTS = 3;
// Huecos por plato según el formato del restaurante (La Brasa: 3 primeros, 2 segundos y «café o postre»)
const slotCount = (template?: string): Record<Course, number> =>
  template === 'brasa' ? { primero: 3, segundo: 2, postre: 0 } : { primero: SLOTS, segundo: SLOTS, postre: SLOTS };
const TITLE: Record<Course, string> = { primero: 'Primer plato', segundo: 'Segundo plato', postre: 'Postre' };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function dayLabel(iso: string, today: string) {
  const diff = daysBetween(today, iso);
  const s = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(iso + 'T12:00:00Z'));
  const nice = s.charAt(0).toUpperCase() + s.slice(1);
  if (diff === 0) return { top: 'Hoy', main: nice };
  if (diff === 1) return { top: 'Mañana', main: nice };
  if (diff === -1) return { top: 'Ayer', main: nice };
  return { top: '', main: nice };
}

function sentLabel(iso: string, today: string) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d);
  const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(d);
  return day === today ? `hoy a las ${time}` : `el ${day.split('-').reverse().slice(0, 2).join('/')} a las ${time}`;
}

type Slots = Record<Course, (string | null)[]>;
const emptySlots = (template?: string): Slots => {
  const n = slotCount(template);
  return { primero: Array(n.primero).fill(null), segundo: Array(n.segundo).fill(null), postre: Array(n.postre).fill(null) };
};

export default function MaitrePage() {
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [slots, setSlots] = useState<Slots>(emptySlots());
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [picker, setPicker] = useState<{ course: Course; index: number } | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const [sendState, setSendState] = useState<{ step: string; error?: string } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2800); };

  // ---------- Carga ----------
  useEffect(() => {
    (async () => {
      // El maître siempre recibe su restaurante; el administrador, el elegido (?r=…)
      const s = await api.settings(currentRestaurant());
      const [d, m] = await Promise.all([api.dishes(), api.menus(s.restaurant_id)]);
      setSettings(s); setDishes(d); setMenus(m);
    })().catch((e) => setErr(e.message));
  }, []);

  const toSlots = (m: Menu | undefined): Slots => {
    const s = emptySlots(settings?.template);
    if (!m) return s;
    const n = slotCount(settings?.template);
    for (const c of COURSES) {
      const ids = m.items.filter((i) => i.course === c).sort((a, b) => a.position - b.position).map((i) => i.dish_id);
      s[c] = [...ids, ...Array(Math.max(0, n[c] - ids.length)).fill(null)];
    }
    return s;
  };

  useEffect(() => {
    if (!settings) return;
    setSlots(toSlots(menus.find((m) => m.date === date)));
    setLoaded(true);
    setSaveState('idle');
    dirty.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, settings]);

  const dishMap = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);
  const usage = useMemo(() => usageMap(menus.filter((m) => m.date !== date)), [menus, date]);
  const exists = menus.some((m) => m.date === date);
  const previous = useMemo(() => menus.filter((m) => m.date < date).sort((a, b) => (a.date < b.date ? 1 : -1))[0], [menus, date]);

  const currentMenu = useCallback((s: Slots): Menu => ({
    restaurant_id: settings?.restaurant_id,
    date,
    price: settings?.default_price ?? 18.9,
    phone: settings?.phone ?? '',
    notes: menus.find((m) => m.date === date)?.notes ?? null,
    languages: menus.find((m) => m.date === date)?.languages ?? settings?.languages ?? ['es'],
    items: COURSES.flatMap((c) => s[c].filter(Boolean).map((id, position) => ({ dish_id: id!, course: c, position }))),
  }), [date, settings, menus]);

  const menu = currentMenu(slots);
  const filled = menu.items.length;

  // ---------- Guardado automático ----------
  const persist = useCallback(async (s: Slots) => {
    const m = currentMenu(s);
    if (!m.items.length) return;
    setSaveState('saving');
    try {
      await api.saveMenu(m);
      setMenus((ms) => [m, ...ms.filter((x) => x.date !== m.date)]);
      setSaveState('saved');
      dirty.current = false;
    } catch (e) {
      setSaveState('error');
      flash('No se ha podido guardar: ' + (e as Error).message);
    }
  }, [currentMenu]);

  const update = (s: Slots) => {
    setSlots(s);
    dirty.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(s), 700);
  };

  const flush = async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (dirty.current) await persist(slots);
  };

  const setSlot = (c: Course, i: number, id: string | null) => {
    const next = { ...slots, [c]: slots[c].map((v, j) => (j === i ? id : v)) };
    update(next);
  };

  const copyPrevious = () => {
    if (!previous) return;
    update(toSlots(previous));
    flash('Copiado. Cambia los platos que quieras.');
  };

  const changeDay = async (d: string) => {
    await flush();
    setDate(d);
  };

  // ---------- Acciones ----------
  async function sendEmail() {
    if (!filled) return flash('Elige al menos un plato');
    if (!settings?.email_office && !settings?.email_instagram) return flash('Faltan los correos de destino en Ajustes');
    setBusy('send');
    try {
      await flush();
      setSendState({ step: 'Preparando el PDF…' });
      const pdf = await sheetToPdfBase64(exportRef.current!);
      setSendState({ step: 'Preparando la imagen de Instagram…' });
      const img = await storyToJpegBase64(storyRef.current!);
      setSendState({ step: 'Enviando a la oficina…' });
      const r1 = settings?.email_office ? await api.send(settings?.restaurant_id ?? null, 'office', date, pdf) : null;
      setSendState({ step: 'Enviando la imagen de Instagram…' });
      if (settings?.email_instagram) await api.send(settings?.restaurant_id ?? null, 'instagram', date, img);
      const at = r1?.sent_at ?? new Date().toISOString();
      setMenus((ms) => ms.map((m) => (m.date === date ? { ...m, sent_at: at } : m)));
      setSendState(null);
      flash('✓ Menú enviado por correo');
    } catch (e) {
      setSendState({ step: '', error: (e as Error).message });
    } finally { setBusy(''); }
  }

  async function sendWhatsapp() {
    if (!filled) return flash('Elige al menos un plato');
    await flush();
    const text = menuText(menu, dishMap, settings?.restaurant_name ?? '');
    window.location.href = whatsappLink(text, settings?.offices_whatsapp);
  }

  async function sharePdfFile() {
    if (!filled) return flash('Elige al menos un plato');
    setBusy('pdf');
    try {
      await flush();
      if (!exportRef.current) return;
      const blob = await sheetToPdf(exportRef.current);
      const r = await sharePdf(blob, pdfFileName(date), `${settings?.restaurant_name ?? ''} · Menú del día · ${dayLabel(date, today).main}`);
      if (r === 'fallback') flash('PDF descargado');
    } catch (e) {
      flash('Error al generar el PDF: ' + (e as Error).message);
    } finally { setBusy(''); }
  }

  async function downloadPdf() {
    setBusy('pdf');
    try {
      await flush();
      if (exportRef.current) downloadBlob(await sheetToPdf(exportRef.current), pdfFileName(date));
    } finally { setBusy(''); }
  }

  async function logout() {
    await flush();
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  if (err) return <div className="maitre"><div className="error">{err}</div></div>;
  if (!settings || !loaded) return <div className="maitre"><div className="loading">Cargando…</div></div>;

  const dl = dayLabel(date, today);
  const sentAt = menus.find((m) => m.date === date)?.sent_at ?? null;
  const chosen = new Set(Object.values(slots).flat().filter(Boolean) as string[]);

  return (
    <div className="maitre">
      <header className="m-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {settings.logo ? <img src={settings.logo} alt={settings.restaurant_name} className="m-logo" /> : <div className="m-brand cal">{settings.restaurant_name}</div>}
        <div className="m-date">
          <button className="m-arrow" onClick={() => changeDay(addDays(date, -1))} aria-label="Día anterior">‹</button>
          <div className="m-date-text">
            <div className="m-date-top">{dl.top || 'Menú del'}</div>
            <div className="m-date-main">{dl.main}</div>
          </div>
          <button className="m-arrow" onClick={() => changeDay(addDays(date, 1))} aria-label="Día siguiente">›</button>
        </div>
        <div className="m-status">
          {saveState === 'saving' && <span className="status warn">Guardando…</span>}
          {saveState === 'saved' && <span className="status ok">✓ Guardado</span>}
          {saveState === 'error' && <span className="status warn">Sin guardar</span>}
          {saveState === 'idle' && (exists ? <span className="status ok">✓ Guardado</span> : <span className="status new">Sin menú todavía</span>)}
          {date !== today && <button className="link small" onClick={() => changeDay(today)}>Ir a hoy</button>}
        </div>
      </header>

      {!filled && previous && (
        <button className="m-copy" onClick={copyPrevious}>
          <b>Copiar el menú anterior</b>
          <span>{dayLabel(previous.date, today).main} · luego cambias lo que quieras</span>
        </button>
      )}

      {COURSES.filter((c) => slots[c].length > 0).map((c) => (
        <section key={c} className="m-course">
          <h2>{TITLE[c]}</h2>
          {slots[c].map((id, i) => {
            const d = id ? dishMap.get(id) : null;
            const last = id ? usage.get(id)?.find((x) => x < date) : undefined;
            const n = last ? daysBetween(last, date) : null;
            return d ? (
              <div key={i} className="m-slot filled">
                <button className="m-slot-main" onClick={() => setPicker({ course: c, index: i })}>
                  <span className="m-slot-name">{d.name_es}</span>
                  {n !== null && n <= (settings.repeat_days ?? 7) && <span className="tag warn">salió {agoLabel(n)}</span>}
                </button>
                <button className="m-slot-x" onClick={() => setSlot(c, i, null)} aria-label="Quitar">✕</button>
              </div>
            ) : (
              <button key={i} className="m-slot empty" onClick={() => setPicker({ course: c, index: i })}>
                ＋ Elegir {TITLE[c].toLowerCase()}
              </button>
            );
          })}
        </section>
      ))}

      {settings.template === 'brasa' && <div className="m-course m-fixed"><h2>Postre</h2><p>Café o postre (fijo)</p></div>}

      <div className="m-info">
        {settings.default_price.toFixed(2).replace('.', ',')} €{settings.template === 'brasa' ? ' · IVA incluido · Bebidas aparte' : settings.template === 'guineu' ? ' · Copa de vino y agua incluidos' : ` · Reservas ${settings.phone}`}
      </div>

      <div className="m-actions">
        <button className="m-btn send" onClick={sendEmail} disabled={!filled || !!busy}>
          <span className="m-btn-ico">✉️</span>
          <span>{busy === 'send' ? 'Enviando…' : sentAt ? 'Volver a enviar' : 'Enviar menú'}
            <small>{busy === 'send' ? sendState?.step : 'PDF a la oficina · imagen para Instagram'}</small>
          </span>
        </button>
        {sentAt && !busy && <div className="m-sent">✓ Enviado {sentLabel(sentAt, today)}</div>}
        {sendState?.error && <div className="error">No se pudo enviar: {sendState.error}</div>}
        <div className="m-actions-row three">
          <button className="m-btn sec" onClick={() => setPreview(true)} disabled={!filled}>👁️ Hoja</button>
          <button className="m-btn sec" onClick={sharePdfFile} disabled={!filled || !!busy}>{busy === 'pdf' ? '…' : '📄 PDF'}</button>
          <button className="m-btn sec" onClick={sendWhatsapp} disabled={!filled}>💬 WhatsApp</button>
        </div>
        <button className="link small m-logout" onClick={logout}>Cerrar sesión</button>
      </div>

      {picker && (
        <Picker
          course={picker.course}
          dishes={dishes}
          exclude={chosen}
          usage={usage}
          date={date}
          onClose={() => setPicker(null)}
          onPick={(id) => { setSlot(picker.course, picker.index, id); setPicker(null); }}
          onCreate={async (name) => {
            try {
              const d = await api.createDish({ course: picker.course, name_es: name });
              setDishes((ds) => [...ds, d]);
              setSlot(picker.course, picker.index, d.id);
              setPicker(null);
              flash(`«${d.name_es}» añadido a la lista de platos`);
            } catch (e) {
              flash((e as Error).message);
            }
          }}
        />
      )}

      {preview && (
        <div className="modal-bg" onClick={() => setPreview(false)}>
          <div className="modal m-preview" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h2>Hoja del menú</h2><button className="icon-btn" onClick={() => setPreview(false)}>✕</button></div>
            <SheetPreview><MenuSheet menu={menu} dishes={dishMap} brand={brandOf(settings)} /></SheetPreview>
            <div className="modal-actions">
              <button className="btn ghost" onClick={downloadPdf}>Descargar PDF</button>
              <button className="btn primary" onClick={() => { setPreview(false); window.print(); }}>Imprimir</button>
            </div>
          </div>
        </div>
      )}

      <div className="export-holder print-only" aria-hidden>
        <MenuSheet ref={exportRef} menu={menu} dishes={dishMap} brand={brandOf(settings)} />
      </div>
      <div className="export-holder no-print" aria-hidden>
        <StorySheet ref={storyRef} menu={menu} dishes={dishMap} brand={brandOf(settings)} />
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/** Hoja inferior para elegir un plato: buscador, sugerencias y crear nuevo. */
function Picker({ course, dishes, exclude, usage, date, onPick, onCreate, onClose }: {
  course: Course; dishes: Dish[]; exclude: Set<string>; usage: Map<string, string[]>; date: string;
  onPick: (id: string) => void; onCreate: (name: string) => void; onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const nq = norm(q.trim());

  const list = useMemo(() => {
    return dishes
      .filter((d) => d.course === course && d.active && !exclude.has(d.id))
      .filter((d) => !nq || norm(d.name_es).includes(nq))
      .map((d) => {
        const uses = (usage.get(d.id) ?? []).filter((x) => x < date);
        return { d, count: uses.length, last: uses[0] };
      })
      // Más habituales primero; a igualdad, los que hace más que no salen
      .sort((a, b) => b.count - a.count || (a.last ?? '').localeCompare(b.last ?? '') || a.d.name_es.localeCompare(b.d.name_es, 'es'));
  }, [dishes, course, exclude, nq, usage, date]);

  const exact = dishes.some((d) => d.course === course && norm(d.name_es) === nq);

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{TITLE[course]}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>
        <input
          autoFocus
          className="sheet-search"
          placeholder="Buscar o escribir un plato nuevo…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (list[0]) onPick(list[0].d.id);
              else if (q.trim() && !exact) { setCreating(true); onCreate(q.trim()); }
            }
          }}
        />
        <div className="sheet-list">
          {list.map(({ d, count, last }) => {
            const n = last ? daysBetween(last, date) : null;
            return (
              <button key={d.id} className="sheet-item" onClick={() => onPick(d.id)}>
                <span className="sheet-name">{d.name_es}</span>
                <span className={'sheet-meta' + (n !== null && n <= 7 ? ' warn' : '')}>
                  {n === null ? 'nuevo en el menú' : `${agoLabel(n)} · ${count} ${count === 1 ? 'vez' : 'veces'}`}
                </span>
              </button>
            );
          })}
          {q.trim() && !exact && (
            <button className="sheet-item create" disabled={creating} onClick={() => { setCreating(true); onCreate(q.trim()); }}>
              ＋ Añadir «{q.trim()}» como plato nuevo
            </button>
          )}
          {!list.length && !q.trim() && <div className="muted center small">Escribe el nombre del plato.</div>}
        </div>
      </div>
    </div>
  );
}
