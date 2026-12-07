'use client';

import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/shared/providers/theme-provider';

export interface ThemeToggleProps {
  variant?: 'icon' | 'segmented' | 'pill';
  tone?: 'default' | 'on-brand';
  className?: string;
}

const SEGMENT_OPTIONS: {
  value: ThemePreference;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Oscuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor }
];

export function ThemeToggle({
  variant = 'icon',
  tone = 'default',
  className = ''
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme, mounted } = useTheme();

  if (variant === 'segmented') {
    if (!mounted) {
      return (
        <div
          aria-hidden="true"
          className={`h-8 w-full rounded-lg border border-border bg-muted/60 ${className}`.trim()}
        />
      );
    }

    return (
      <div
        role="radiogroup"
        aria-label="Seleccionar tema de interfaz"
        className={`grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/60 p-1 ${className}`.trim()}
      >
        {SEGMENT_OPTIONS.map(({ value, label, Icon }) => {
          const isSelected = theme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setTheme(value)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                isSelected
                  ? 'bg-card text-foreground shadow-xs border border-border/80'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'pill') {
    const isDark = mounted && resolvedTheme === 'dark';
    const nextLabel = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

    const toneClasses =
      tone === 'on-brand'
        ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
        : 'border-border bg-card text-foreground hover:bg-accent';

    return (
      <button
        type="button"
        onClick={toggleTheme}
        disabled={!mounted}
        aria-label={mounted ? nextLabel : 'Cambiar tema'}
        title={mounted ? nextLabel : 'Cambiar tema'}
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition-colors ${toneClasses} ${className}`.trim()}
      >
        {!mounted ? (
          <span className="w-4 h-4 rounded-full bg-current/20" aria-hidden="true" />
        ) : isDark ? (
          <>
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Claro</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Oscuro</span>
          </>
        )}
      </button>
    );
  }

  const isDark = mounted && resolvedTheme === 'dark';
  const ariaLabel = mounted
    ? isDark
      ? 'Cambiar a modo claro'
      : 'Cambiar a modo oscuro'
    : 'Alternar tema claro/oscuro';

  const iconToneClasses =
    tone === 'on-brand'
      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
      : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={!mounted}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${iconToneClasses} ${className}`.trim()}
    >
      {!mounted ? (
        <span className="w-4 h-4 rounded-full bg-current/20" aria-hidden="true" />
      ) : isDark ? (
        <Sun className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
}
