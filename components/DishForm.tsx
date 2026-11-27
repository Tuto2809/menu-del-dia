'use client';
import { useEffect, useState } from 'react';
import { ALLERGENS } from '@/lib/allergens';
import { api } from '@/lib/api';
import { LANG_NAMES } from '@/lib/i18n';
import type { Course, Dish } from '@/lib/types';

const COURSE_LABEL: Record<Course, string> = { primero: 'Primer plato', segundo: 'Segundo plato', postre: 'Postre' };

interface Props {
  initial?: Partial<Dish>;
  onSaved: (d: Dish) => void;
  onClose: () => void;
}

export default function DishForm({ initial, onSaved, onClose }: Props) {
  const [d, setD] = useState<Partial<Dish>>({
    course: 'primero',
    name_es: '',
    name_ca: '',
    name_en: '',
    name_de: '',
    allergens: [],
    allergens_reviewed: false,
    active: true,
    ...initial,
  });
  const [rests, setRests] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => { api.restaurants().then(setRests).catch(() => {}); }, []);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = <K extends keyof Dish>(k: K, v: Dish[K]) => setD((p) => ({ ...p, [k]: v }));
  const toggleAlg = (id: number) =>
    set('allergens', (d.allergens ?? []).includes(id) ? (d.allergens ?? []).filter((a) => a !== id) : [...(d.allergens ?? []), id].sort((a, b) => a - b));

  async function save() {
    if (!d.name_es?.trim()) return setErr('Escribe el nombre en castellano');
    setSaving(true);
    setErr('');
    try {
      const saved = d.id ? await api.updateDish(d.id, d) : await api.createDish(d);
      onSaved(saved);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{d.id ? 'Editar plato' : 'Nuevo plato'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>

        <label className="field">
          <span>Categoría</span>
          <div className="seg">
            {(Object.keys(COURSE_LABEL) as Course[]).map((c) => (
              <button key={c} type="button" className={d.course === c ? 'on' : ''} onClick={() => set('course', c)}>
                {COURSE_LABEL[c]}
              </button>
            ))}
          </div>
        </label>

        <label className="field">
          <span>Nombre (castellano) *</span>
          <input autoFocus value={d.name_es ?? ''} onChange={(e) => set('name_es', e.target.value)} placeholder="Ej.: Dorada al horno" />
        </label>

        <details className="field" open={!!(d.name_ca || d.name_en || d.name_de)}>
          <summary>Traducciones</summary>
          {(['ca', 'en', 'de'] as const).map((l) => (
            <label key={l} className="field compact">
              <span>{LANG_NAMES[l]}</span>
              <input value={(d[`name_${l}`] as string) ?? ''} onChange={(e) => set(`name_${l}`, e.target.value)} />
            </label>
          ))}
        </details>

        {rests.length > 1 && (
          <div className="field">
            <span>Restaurantes donde se sirve</span>
            <div className="chips" style={{ marginBottom: 0 }}>
              {rests.map((r) => {
                const on = (d.restaurants ?? []).includes(r.id);
                return (
                  <button key={r.id} type="button" className={'chip' + (on ? ' on' : '')}
                    onClick={() => set('restaurants', on ? (d.restaurants ?? []).filter((x) => x !== r.id) : [...(d.restaurants ?? []), r.id])}>
                    {on ? '✓ ' : ''}{r.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="field">
          <span>Alérgenos</span>
          <div className="alg-grid">
            {ALLERGENS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={'alg-btn' + ((d.allergens ?? []).includes(a.id) ? ' on' : '')}
                onClick={() => toggleAlg(a.id)}
              >
                <span className="alg-ico">{a.icon}</span>
                <span>{a.id}. {a.names.es}</span>
              </button>
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={!!d.allergens_reviewed} onChange={(e) => set('allergens_reviewed', e.target.checked)} />
            Alérgenos revisados con cocina
          </label>
        </div>

        {err && <div className="error">{err}</div>}
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" onClick={save} disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </div>
    </div>
  );
}

export { COURSE_LABEL };
