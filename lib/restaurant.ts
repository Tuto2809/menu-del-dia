'use client';
import { useEffect, useState } from 'react';

const KEY = 'mdd_r';
const EVT = 'mdd-restaurant';

export function currentRestaurant(): string {
  if (typeof window === 'undefined') return 'talamanca';
  try { return new URLSearchParams(window.location.search).get('r') || localStorage.getItem(KEY) || 'talamanca'; } catch { return 'talamanca'; }
}

export function setCurrentRestaurant(r: string) {
  try { localStorage.setItem(KEY, r); } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new CustomEvent(EVT, { detail: r }));
}

/** Restaurante elegido por el administrador (se recuerda en este navegador). */
export function useRestaurant(): [string | null, (r: string) => void] {
  const [r, setR] = useState<string | null>(null);
  useEffect(() => {
    setR(currentRestaurant());
    const h = (e: Event) => setR((e as CustomEvent).detail);
    window.addEventListener(EVT, h);
    return () => window.removeEventListener(EVT, h);
  }, []);
  return [r, setCurrentRestaurant];
}
