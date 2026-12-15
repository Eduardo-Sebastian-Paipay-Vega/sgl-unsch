import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { IncidentPriority, IncidentStatus } from '../adapters/support-incidents.adapter';
import { IncidentPriorityTag, IncidentStatusTag } from './support-ui';

describe('etiquetas de soporte con valores desconocidos', () => {
  it('no se caen con un estado nuevo y muestran el código', () => {
    render(<IncidentStatusTag status={'EN_ESPERA_PROVEEDOR' as IncidentStatus} />);
    expect(screen.getByText('EN_ESPERA_PROVEEDOR')).toBeTruthy();
  });

  it('no se caen con una prioridad nula', () => {
    render(<IncidentPriorityTag priority={null as unknown as IncidentPriority} />);
    expect(screen.getByText('Sin dato')).toBeTruthy();
  });
});
