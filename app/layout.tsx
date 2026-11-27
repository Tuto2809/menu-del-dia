import type { Metadata, Viewport } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/courgette/400.css';
import '@fontsource/carlito/400.css';
import '@fontsource/libre-baskerville/400.css';
import '@fontsource/libre-baskerville/700.css';
import '@fontsource/eb-garamond/500-italic.css';
import '@fontsource/anton/400.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import './globals.css';
import Nav from '@/components/Nav';

export const metadata: Metadata = {
  title: 'Menú del día · El Hostal Talamanca',
  description: 'Creación del menú del día, histórico y estadísticas',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F5F6F8' }, { media: '(prefers-color-scheme: dark)', color: '#0D0F13' }] };

const THEME_JS = `try{var t=localStorage.getItem('mdd_theme')||'claro';if(t==='oscuro'||(t==='sistema'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.setAttribute('data-theme','oscuro')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_JS }} />
      </head>
      <body>
        <Nav />
        <main>{children}</main>
      </body>
    </html>
  );
}
