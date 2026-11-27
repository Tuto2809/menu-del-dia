'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRestaurant } from '@/lib/restaurant';
import { LANG_NAMES } from '@/lib/i18n';
import { LANGS, type Lang, type Settings } from '@/lib/types';

export default function AjustesPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState('');
  const [rest] = useRestaurant();

  async function savePin() {
    try { await api.setMaitrePin(rest!, pin); setPin(''); setMsg('PIN del maître cambiado'); }
    catch (e) { setMsg('Error: ' + (e as Error).message); }
    setTimeout(() => setMsg(''), 3000);
  }

  useEffect(() => { if (rest) { setS(null); api.settings(rest).then(setS).catch((e) => setMsg(e.message)); } }, [rest]);

  if (!s) return <div className="page"><div className="loading">{msg || 'Cargando…'}</div></div>;

  const toggle = (l: Lang) => {
    const has = s.languages.includes(l);
    if (has && s.languages.length === 1) return;
    setS({ ...s, languages: has ? s.languages.filter((x) => x !== l) : LANGS.filter((x) => x === l || s.languages.includes(x)) });
  };

  async function save() {
    setBusy(true);
    try { await api.saveSettings(rest!, s!); setMsg('Ajustes guardados'); }
    catch (e) { setMsg('Error: ' + (e as Error).message); }
    finally { setBusy(false); setTimeout(() => setMsg(''), 2500); }
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <div className="page narrow">
      <div className="page-head"><h1>Ajustes · {s.restaurant_name}</h1></div>
      <div className="card">
        <div className="muted small" style={{ marginBottom: 10 }}>Valores por defecto para los menús nuevos (cada menú se puede cambiar).</div>
        <label className="field"><span>Nombre del restaurante</span>
          <input value={s.restaurant_name} onChange={(e) => setS({ ...s, restaurant_name: e.target.value })} /></label>
        <div className="grid2">
          <label className="field"><span>Teléfono de reservas</span>
            <input value={s.phone} inputMode="tel" onChange={(e) => setS({ ...s, phone: e.target.value })} /></label>
          <label className="field"><span>Precio por defecto (€)</span>
            <input type="number" step="0.10" inputMode="decimal" value={s.default_price} onChange={(e) => setS({ ...s, default_price: Number(e.target.value) })} /></label>
        </div>
        <div className="field"><span>Idiomas por defecto del documento</span>
          <div className="chips">
            {LANGS.map((l) => (
              <button key={l} className={'chip' + (s.languages.includes(l) ? ' on' : '')} onClick={() => toggle(l)}>{LANG_NAMES[l]}</button>
            ))}
          </div>
        </div>
        <label className="field"><span>Avisar si un plato se repite en menos de… (días)</span>
          <input type="number" min={1} max={60} value={s.repeat_days} onChange={(e) => setS({ ...s, repeat_days: Number(e.target.value) })} /></label>
        <div className="grid2">
          <label className="field"><span>Correo de la oficina (recibe el PDF)</span>
            <input type="email" value={s.email_office ?? ''} placeholder="oficina@…" onChange={(e) => setS({ ...s, email_office: e.target.value })} /></label>
          <label className="field"><span>Correo para Instagram (recibe la imagen)</span>
            <input type="email" value={s.email_instagram ?? ''} placeholder="redes@…" onChange={(e) => setS({ ...s, email_instagram: e.target.value })} /></label>
        </div>
        <label className="field"><span>WhatsApp de las oficinas (botón WhatsApp, texto del menú)</span>
          <input value={s.offices_whatsapp ?? ''} inputMode="tel" placeholder="Ej.: 600 123 456"
            onChange={(e) => setS({ ...s, offices_whatsapp: e.target.value })} /></label>
        <div className="row end">
          {msg && <span className="muted small">{msg}</span>}
          <button className="btn primary" onClick={save} disabled={busy}>Guardar</button>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Acceso del maître · {s.restaurant_name}</div>
        <div className="muted small" style={{ marginBottom: 10 }}>
          Con su PIN, el maître entra directamente en una pantalla sencilla para montar el menú (3 + 3 + 3) y enviarlo por WhatsApp.
          No ve estadísticas, ajustes ni puede borrar o editar platos.
        </div>
        <div className="row">
          <input style={{ maxWidth: 160 }} inputMode="numeric" placeholder="Nuevo PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
          <button className="btn" onClick={savePin} disabled={pin.length < 4}>Cambiar PIN del maître</button>
          <a className="btn ghost" href={`/maitre?r=${rest}`}>Ver su pantalla ›</a>
        </div>
      </div>
      <div className="row end"><button className="btn ghost small" onClick={logout}>Cerrar sesión</button></div>
    </div>
  );
}
