'use client';
import { Suspense, use } from 'react';
import MenuEditor from '@/components/MenuEditor';

export default function MenuPage({ params }: { params: Promise<{ fecha: string }> }) {
  const { fecha } = use(params);
  return <Suspense><MenuEditor key={fecha} date={fecha} /></Suspense>;
}
