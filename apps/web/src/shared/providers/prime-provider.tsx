'use client';

import React from 'react';
import { PrimeReactProvider } from 'primereact/api';

export function PrimeProvider({ children }: { children: React.ReactNode }) {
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
