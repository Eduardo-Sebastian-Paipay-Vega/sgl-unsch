import { describe, expect, it } from 'vitest';
import { inferRepuestoCategoria } from './support-maintenance.adapter';

describe('inferRepuestoCategoria', () => {
  it('deduce la categoría de los repuestos de la base de demostración', () => {
    expect(inferRepuestoCategoria('RAM-DDR4-8GB', 'Memoria RAM DDR4 8 GB 3200 MHz')).toBe('RAM');
    expect(inferRepuestoCategoria('SSD-480GB', 'Disco SSD SATA 480 GB')).toBe('DISCO');
    expect(inferRepuestoCategoria('FUENTE-260W', 'Fuente de poder Dell 260 W')).toBe('FUENTE');
    expect(inferRepuestoCategoria('CABLE-HDMI-3M', 'Cable HDMI 3 m')).toBe('CABLE');
    expect(inferRepuestoCategoria('PLACA-01', 'Placa madre Dell OptiPlex')).toBe('PLACA');
  });

  it('deja en OTRO lo que no encaja', () => {
    expect(inferRepuestoCategoria('TECLADO-USB', 'Teclado USB en español')).toBe('OTRO');
    expect(inferRepuestoCategoria('MOUSE-USB', 'Mouse óptico USB')).toBe('OTRO');
    expect(inferRepuestoCategoria('', '')).toBe('OTRO');
  });
});
