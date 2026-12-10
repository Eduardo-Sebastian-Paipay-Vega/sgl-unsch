'use client';

import React from 'react';
import { PrimeReactProvider } from 'primereact/api';
import { registerSpanishPrimeLocale } from '@/shared/prime/locale';

registerSpanishPrimeLocale();

export function PrimeProvider({ children }: { children: React.ReactNode }) {
  registerSpanishPrimeLocale();

  return (
    <PrimeReactProvider
      value={{
        ripple: true,
        inputStyle: 'outlined',
        locale: 'es'
      }}
    >
      {children}
    </PrimeReactProvider>
  );
}
