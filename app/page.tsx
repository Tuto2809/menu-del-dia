'use client';
import { Suspense, useEffect, useState } from 'react';
import MenuEditor from '@/components/MenuEditor';
import { todayISO } from '@/lib/dates';

export default function Home() {
  const [date, setDate] = useState<string | null>(null);
  useEffect(() => setDate(todayISO()), []);
  if (!date) return null;
  return <Suspense><MenuEditor date={date} /></Suspense>;
}
