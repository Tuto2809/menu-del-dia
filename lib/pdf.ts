'use client';

/** Convierte el nodo A4 (.sheet) en PDF. Devuelve un Blob. */
export async function sheetToPdf(node: HTMLElement): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  await document.fonts?.ready;
  const canvas = await html2canvas(node, { scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false });
  const img = canvas.toDataURL('image/jpeg', 0.92);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pdf.addImage(img, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  return pdf.output('blob');
}

export function pdfFileName(date: string) {
  return `Menu-del-dia-${date}.pdf`;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Compartir: en móvil abre el menú nativo (WhatsApp, etc.) con el PDF adjunto.
 * En escritorio descarga el PDF y abre WhatsApp Web con el texto.
 */
export async function sharePdf(blob: Blob, name: string, text: string): Promise<'shared' | 'fallback' | 'cancelled'> {
  const file = new File([blob], name, { type: 'application/pdf' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: name, text });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, name);
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  return 'fallback';
}

/** Convierte la historia (1080×1920) en PNG. */
export async function storyToPng(node: HTMLElement): Promise<Blob> {
  const { default: html2canvas } = await import('html2canvas-pro');
  await document.fonts?.ready;
  // dejar que el ajuste automático de tamaño termine
  await new Promise((r) => setTimeout(r, 400));
  const canvas = await html2canvas(node, { scale: 1, width: 1080, height: 1920, backgroundColor: null, useCORS: true, logging: false });
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo generar la imagen'))), 'image/png'));
}

/** Compartir imagen: en el móvil abre el menú nativo (Instagram, WhatsApp…); si no, la descarga. */
export async function shareImage(blob: Blob, name: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, name);
  return 'downloaded';
}

const blobToBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** PDF ligero (para correo) en base64. */
export async function sheetToPdfBase64(node: HTMLElement): Promise<string> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  await document.fonts?.ready;
  const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  return blobToBase64(pdf.output('blob'));
}

/** Historia de Instagram como JPEG en base64 (para correo). */
export async function storyToJpegBase64(node: HTMLElement): Promise<string> {
  const { default: html2canvas } = await import('html2canvas-pro');
  await document.fonts?.ready;
  await new Promise((r) => setTimeout(r, 400));
  const canvas = await html2canvas(node, { scale: 1, width: 1080, height: 1920, useCORS: true, logging: false });
  return canvas.toDataURL('image/jpeg', 0.9);
}
