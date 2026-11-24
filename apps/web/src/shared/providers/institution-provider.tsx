'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { type InstitutionBrandingConfig } from '@sgl-unsch/contracts';
import { DEFAULT_INSTITUTION_CONFIG, getInstitutionConfig } from '../config/institution';

interface InstitutionContextValue {
  config: InstitutionBrandingConfig;
  updateConfig: (partial: Partial<InstitutionBrandingConfig>) => void;
}

const InstitutionContext = createContext<InstitutionContextValue>({
  config: DEFAULT_INSTITUTION_CONFIG,
  updateConfig: () => {}
});

export function InstitutionProvider({
  children,
  initialConfig
}: {
  children: React.ReactNode;
  initialConfig?: InstitutionBrandingConfig;
}) {
  const [config, setConfig] = useState<InstitutionBrandingConfig>(
    initialConfig || getInstitutionConfig()
  );

  const updateConfig = (partial: Partial<InstitutionBrandingConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...partial,
      colors: {
        ...prev.colors,
        ...(partial.colors || {})
      }
    }));
  };

  // Inyección de variables CSS dinámicas al elemento raíz del DOM
  useEffect(() => {
    const root = document.documentElement;
    const colors = config.colors;

    root.style.setProperty('--brand-primary', colors.primary);
    root.style.setProperty('--brand-primary-dark', colors.primaryDark);
    root.style.setProperty('--brand-primary-light', colors.primaryLight);

    root.style.setProperty('--brand-secondary', colors.secondary);
    root.style.setProperty('--brand-secondary-dark', colors.secondaryDark);
    root.style.setProperty('--brand-secondary-light', colors.secondaryLight);

    root.style.setProperty('--brand-accent', colors.accent);

    root.style.setProperty('--brand-status-operational', colors.statusOperational);
    root.style.setProperty('--brand-status-warning', colors.statusWarning);
    root.style.setProperty('--brand-status-danger', colors.statusDanger);
    root.style.setProperty('--brand-status-neutral', colors.statusNeutral);
  }, [config.colors]);

  const value = useMemo(() => ({ config, updateConfig }), [config]);

  return (
    <InstitutionContext.Provider value={value}>
      {children}
    </InstitutionContext.Provider>
  );
}

export function useInstitution(): InstitutionContextValue {
  const context = useContext(InstitutionContext);
  if (!context) {
    throw new Error('useInstitution debe ser utilizado dentro de un InstitutionProvider');
  }
  return context;
}
