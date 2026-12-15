import { describe, expect, it } from 'vitest';
import { fallbackLabel } from './status-fallback';

describe('fallbackLabel', () => {
  it('muestra el código recibido o "Sin dato"', () => {
    expect(fallbackLabel('NUEVO_ESTADO')).toBe('NUEVO_ESTADO');
    expect(fallbackLabel('  ')).toBe('Sin dato');
    expect(fallbackLabel(null)).toBe('Sin dato');
    expect(fallbackLabel(undefined)).toBe('Sin dato');
  });
});
