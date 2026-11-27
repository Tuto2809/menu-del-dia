import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Menú del día · Maître',
  manifest: '/manifest-maitre.webmanifest',
  appleWebApp: { capable: true, title: 'Menú del día', statusBarStyle: 'default' },
};

export default function MaitreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
