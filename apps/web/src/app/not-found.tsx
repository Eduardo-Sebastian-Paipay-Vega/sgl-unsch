import dynamic from 'next/dynamic';
import React from 'react';

/* Carga diferida: ver RootStateView (evita PrimeReact en la primera carga del landing). */
const RootStateView = dynamic(() => import('@/shared/system-states/RootStateView'));

export default function NotFoundPage() {
  return <RootStateView code={404} />;
}
