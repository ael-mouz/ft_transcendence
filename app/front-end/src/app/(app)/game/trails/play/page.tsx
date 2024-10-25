'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Play from '@/components/Trails/Play';

function PlayFromAddress() {
  const query = useSearchParams().toString();
  return <Play key={query} query={query} />;
}

export default function PlayPage() {
  return (
    <Suspense>
      <PlayFromAddress />
    </Suspense>
  );
}
