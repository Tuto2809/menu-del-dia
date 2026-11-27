'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Muestra una hoja de tamaño fijo (A4 794×1123 por defecto) escalada al ancho disponible. */
export default function SheetPreview({ children, width = 794, height = 1123 }: { children: ReactNode; width?: number; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="preview-box" style={{ height: height * scale }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width }}>{children}</div>
    </div>
  );
}
