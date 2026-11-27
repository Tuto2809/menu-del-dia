'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function Login() {
  const next = useSearchParams().get('next') || '/';
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
    if (r.ok) {
      const { role } = await r.json();
      window.location.href = role === 'maitre' ? '/maitre' : next;
    }
    else { setErr((await r.json().catch(() => ({}))).error || 'Error'); setBusy(false); setPin(''); }
  }

  return (
    <div className="login">
      <form onSubmit={submit} className="card login-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="tb-logo login-logo">M</div>
        <h1>Menú del día</h1>
        <p className="muted small" style={{ margin: 0 }}>Introduce tu PIN para entrar</p>
        <input type="password" inputMode="numeric" autoFocus placeholder="PIN" value={pin} onChange={(e) => setPin(e.target.value)} />
        {err && <div className="error">{err}</div>}
        <button className="btn primary" disabled={busy || !pin}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}
