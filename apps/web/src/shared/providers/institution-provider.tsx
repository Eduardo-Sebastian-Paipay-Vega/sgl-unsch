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

  // Inyección de variables CSS dinámicas solo cuando difieren del default UNSCH,
  // para que :root y html.dark en globals.css gobiernen el modo claro/oscuro.
  useEffect(() => {
    const root = document.documentElement;
    const colors = config.colors;
    const defaults = DEFAULT_INSTITUTION_CONFIG.colors;

    const entries: Array<[string, string, string]> = [
      ['--brand-primary', colors.primary, defaults.primary],
      ['--brand-primary-dark', colors.primaryDark, defaults.primaryDark],
      ['--brand-primary-light', colors.primaryLight, defaults.primaryLight],
      ['--brand-secondary', colors.secondary, defaults.secondary],
      ['--brand-secondary-dark', colors.secondaryDark, defaults.secondaryDark],
      ['--brand-secondary-light', colors.secondaryLight, defaults.secondaryLight],
      ['--brand-accent', colors.accent, defaults.accent],
      ['--brand-status-operational', colors.statusOperational, defaults.statusOperational],
      ['--brand-status-warning', colors.statusWarning, defaults.statusWarning],
      ['--brand-status-danger', colors.statusDanger, defaults.statusDanger],
      ['--brand-status-neutral', colors.statusNeutral, defaults.statusNeutral]
    ];

    for (const [cssVar, value, defValue] of entries) {
      if (value && value !== defValue) {
        root.style.setProperty(cssVar, value);
      } else {
        root.style.removeProperty(cssVar);
      }
    }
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
