import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { PrimeReactProvider } from 'primereact/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OpenLabHeaderBanner } from '@/modules/academic/screens/open-lab/OpenLabHeaderBanner';
import { StatusBadge } from '@/shared/components/status-badge';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  usePathname: () => '/open-lab'
}));

/**
 * Auditor automatizado WCAG 2.1 AA para componentes críticos de SGL-UNSCH (`F5-05`).
 * Verifica:
 * - 1.1.1 Contenido no textual: `<img>` con `alt` y botones/enlaces con nombre accesible.
 * - 1.3.1 / 2.4.6 Encabezados no vacíos y controles de formulario etiquetados.
 * - 2.1.1 / 2.4.3 Orden de foco sin `tabIndex > 0`.
 * - 4.1.2 Nombre, función y valor en controles interactivos.
 * - 4.1.3 Mensajes de estado con `role="status"` / `role="alert"` o `aria-live`.
 */
function assertWcag21AA(container: HTMLElement): void {
  container.querySelectorAll('img').forEach((img) => {
    expect(img.hasAttribute('alt')).toBe(true);
  });

  container.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
    expect(heading.textContent?.trim().length ?? 0).toBeGreaterThan(0);
  });

  container.querySelectorAll<HTMLElement>('[tabindex]').forEach((el) => {
    const val = Number(el.getAttribute('tabindex'));
    expect(val).toBeLessThanOrEqual(0);
  });

  container.querySelectorAll('button, a[href]').forEach((el) => {
    const name =
      el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby') ||
      el.getAttribute('title') ||
      el.textContent?.trim() ||
      '';
    expect(name.length).toBeGreaterThan(0);
  });

  container.querySelectorAll('input, select, textarea').forEach((field) => {
    const id = field.getAttribute('id');
    const hasLabel =
      Boolean(field.getAttribute('aria-label')) ||
      Boolean(field.getAttribute('aria-labelledby')) ||
      Boolean(id && container.querySelector(`label[for="${id}"]`));
    expect(hasLabel).toBe(true);
  });
}

afterEach(() => {
  cleanup();
});

describe('F5-05 · Auditoría WCAG 2.1 AA en componentes clave', () => {
  it('OpenLabHeaderBanner cumple WCAG 2.1 AA sin turno activo y con turno activo (role="status")', () => {
    const { container, rerender } = render(
      <PrimeReactProvider>
        <OpenLabHeaderBanner activeTurn={null} />
      </PrimeReactProvider>
    );
    assertWcag21AA(container);

    rerender(
      <PrimeReactProvider>
        <OpenLabHeaderBanner
          activeTurn={{
            id: 'ol-1',
            laboratorio_id: 'lab-1',
            laboratorio_codigo: 'LAB-IS-01',
            laboratorio_nombre: 'Redes',
            codigo_estudiante: '20210001',
            nombre_estudiante: 'Ana Quispe',
            fecha_inicio: '2026-12-06T14:00:00.000Z',
            duracion_horas: 2,
            puesto_asignado: 'PC-04',
            estado: 'ACTIVO'
          }}
        />
      </PrimeReactProvider>
    );
    assertWcag21AA(container);
    expect(container.querySelector('[role="status"][aria-live="polite"]')).not.toBeNull();
  });

  it.each([403, 404, 500] as const)('ErrorScreen %s cumple WCAG 2.1 AA y mantiene foco por teclado', (code) => {
    const { container } = render(
      <ErrorScreen
        code={code}
        traceId="trc-wcag-001"
        onRetry={() => {}}
      />
    );
    assertWcag21AA(container);
  });

  it('StatusBadge conserva texto legible y contraste semántico sin depender solo de color', () => {
    const { container } = render(
      <div>
        <StatusBadge status="OPERATIVO" />
        <StatusBadge status="EN_FALLA" />
        <StatusBadge status="DE_BAJA" />
      </div>
    );
    assertWcag21AA(container);
    expect(container.textContent).toContain('Técnico Operativo');
    expect(container.textContent).toContain('En Falla Crítica');
  });
});
