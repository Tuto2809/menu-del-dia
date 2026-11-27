'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useRestaurant } from '@/lib/restaurant';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const Icon = {
  hoy: (s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>,
  platos: (s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><circle cx="12" cy="13" r="7" /><circle cx="12" cy="13" r="3.5" /><path d="M3 4v5M5 4v5M4 9v11M20 4c-1.5 1-2 3-2 5h2v11" /></svg>,
  historico: (s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  stats: (s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>,
  ajustes: (s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>,
  menu: (s = 20) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  chevron: (s = 14) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><path d="M6 9l6 6 6-6" /></svg>,
  phone: (s = 18) => <svg width={s} height={s} viewBox="0 0 24 24" {...P}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>,
  close: (s = 18) => <svg width={s} height={s} viewBox="0 0 24 24" {...P} strokeWidth={2.2}><path d="M6 6l12 12M18 6L6 18" /></svg>,
};

const ITEMS = [
  { href: '/', label: 'Menú de hoy', short: 'Hoy', icon: Icon.hoy },
  { href: '/platos', label: 'Platos', short: 'Platos', icon: Icon.platos },
  { href: '/historico', label: 'Histórico', short: 'Histórico', icon: Icon.historico },
  { href: '/estadisticas', label: 'Estadísticas', short: 'Stats', icon: Icon.stats },
  { href: '/ajustes', label: 'Ajustes', short: 'Ajustes', icon: Icon.ajustes },
];

type Tema = 'claro' | 'oscuro' | 'sistema';
export function applyTheme(t: Tema) {
  const dark = t === 'oscuro' || (t === 'sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) document.documentElement.setAttribute('data-theme', 'oscuro');
  else document.documentElement.removeAttribute('data-theme');
}
function readTheme(): Tema {
  try { return (localStorage.getItem('mdd_theme') as Tema) || 'claro'; } catch { return 'claro'; }
}

export function ThemeSeg({ onPick }: { onPick?: () => void }) {
  const [t, setT] = useState<Tema>('claro');
  useEffect(() => setT(readTheme()), []);
  const pick = (v: Tema) => {
    setT(v); applyTheme(v);
    try { localStorage.setItem('mdd_theme', v); } catch {}
    onPick?.();
  };
  return (
    <div className="seg-row" role="group" aria-label="Tema">
      {([['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Sistema']] as const).map(([k, l]) => (
        <button key={k} aria-pressed={t === k} onClick={() => pick(k)}>{l}</button>
      ))}
    </div>
  );
}

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [rest, setRest] = useRestaurant();
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [restMenu, setRestMenu] = useState(false);
  const [acct, setAcct] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hidden = path.startsWith('/login') || path.startsWith('/maitre');

  useEffect(() => { if (!hidden) api.restaurants().then(setList).catch(() => {}); }, [hidden]);

  // El menú lateral se cierra solo tras 8 s sin actividad
  const arm = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setDrawer(false), 8000); };
  useEffect(() => { if (drawer) arm(); else clearTimeout(timer.current); return () => clearTimeout(timer.current); }, [drawer]);
  useEffect(() => { setDrawer(false); setRestMenu(false); setAcct(false); }, [path]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setRestMenu(false); setAcct(false); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  if (hidden) return null;
  const isOn = (href: string) => (href === '/' ? path === '/' || path.startsWith('/menu') : path.startsWith(href));
  const current = list.find((r) => r.id === rest);

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    location.href = '/login';
  }

  return (
    <>
      <header className="topbar no-print">
        <button className="btn icon-sq tb-burger" aria-label="Abrir menú" aria-expanded={drawer} onClick={() => setDrawer(true)}>{Icon.menu()}</button>
        <Link href="/" className="tb-home" aria-label="Ir al menú de hoy">
          <span className="tb-logo" aria-hidden="true">M</span>
          <span className="tb-title">Menú del día</span>
        </Link>
        <div className="tb-right">
          {list.length > 1 && (
            <div style={{ position: 'relative' }}>
              <button className="pill-btn" aria-haspopup="menu" aria-expanded={restMenu} onClick={() => { setRestMenu(!restMenu); setAcct(false); }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{current?.name ?? 'Restaurante'}</span> {Icon.chevron()}
              </button>
              {restMenu && (
                <>
                  <div className="dropdown-scrim" onClick={() => setRestMenu(false)} />
                  <div className="dropdown" role="menu">
                    <span className="section-label">Trabajar con</span>
                    {list.map((r) => (
                      <button key={r.id} role="menuitem" className={'navitem' + (r.id === rest ? ' on' : '')} onClick={() => { setRest(r.id); setRestMenu(false); }}>
                        <span className="tb-avatar">{r.name.replace(/^(El |La |Hostal )+/i, '')[0]}</span>{r.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <button className="avatar-btn" aria-label="Cuenta y tema" aria-haspopup="menu" aria-expanded={acct} onClick={() => { setAcct(!acct); setRestMenu(false); }}>A</button>
            {acct && (
              <>
                <div className="dropdown-scrim" onClick={() => setAcct(false)} />
                <div className="dropdown" role="menu">
                  <div className="acct-head">
                    <span className="avatar-btn" style={{ cursor: 'default' }}>A</span>
                    <span><strong>Administración</strong><br /><span className="muted small">{current?.name ?? ''}</span></span>
                  </div>
                  <button role="menuitem" className="navitem" onClick={() => { setAcct(false); router.push('/ajustes'); }}>{Icon.ajustes(18)} Ajustes</button>
                  <a role="menuitem" className="navitem" href={`/maitre${rest ? `?r=${rest}` : ''}`}>{Icon.phone()} Abrir pantalla del maître</a>
                  <div style={{ padding: '6px 4px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="section-label" style={{ padding: 0 }}>Tema</span>
                    <ThemeSeg onPick={() => setAcct(false)} />
                  </div>
                  <button role="menuitem" className="navitem danger" style={{ borderTop: '1px solid var(--line)', borderRadius: 0 }} onClick={logout}>{Icon.close()} Cerrar sesión</button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {drawer && (
        <div className="drawer-wrap no-print" onMouseMove={arm} onKeyDown={arm}>
          <aside className="drawer" aria-label="Menú">
            <Link href="/" className="tb-home" onClick={() => setDrawer(false)}>
              <span className="tb-logo">M</span><span className="tb-title">Menú del día</span>
            </Link>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }} aria-label="Secciones">
              {ITEMS.map((i) => (
                <Link key={i.href} href={i.href} className="navitem" aria-current={isOn(i.href) ? 'page' : undefined} onClick={() => setDrawer(false)}>
                  {i.icon(20)}{i.label}
                </Link>
              ))}
            </nav>
            {current && <div className="muted small" style={{ marginTop: 'auto', padding: '0 8px' }}>Restaurante: <strong style={{ color: 'var(--ink)' }}>{current.name}</strong></div>}
          </aside>
          <button className="drawer-scrim" aria-label="Cerrar menú" onClick={() => setDrawer(false)} />
        </div>
      )}

      <nav className="bottomnav no-print" aria-label="Secciones">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} aria-current={isOn(i.href) ? 'page' : undefined}>{i.icon()}{i.short}</Link>
        ))}
      </nav>
    </>
  );
}
