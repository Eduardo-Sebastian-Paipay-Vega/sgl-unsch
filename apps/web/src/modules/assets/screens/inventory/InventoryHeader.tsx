'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-007 · `/activos` · RF-016, RF-017 · CMP-001 PageHeaderAndActions
 * BreadCrumb + título + acciones globales filtradas por rol:
 *  - "Nuevo Activo" (CTA primario) e "Importar": solo ADMIN / RESPONSABLE_LAB.
 *  - "Exportar": todos los roles, `loading` anti double-submit.
 *  - Móvil (<768px): acciones agrupadas en `SplitButton` con hit-area ≥44px.
 */
import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { SplitButton } from 'primereact/splitbutton';
import type { MenuItem } from 'primereact/menuitem';
import { PageHeader } from '@/shared/components/page-header';

export interface InventoryHeaderProps {
  canCreate: boolean;
  isExporting: boolean;
  onExport: () => void;
}

export function InventoryHeader({ canCreate, isExporting, onExport }: InventoryHeaderProps) {
  const router = useRouter();

  const mobileMenu: MenuItem[] = [
    { label: 'Importar', icon: primeIcon('pi pi-upload'), command: () => router.push('/activos/importar') },
    { label: 'Exportar', icon: primeIcon('pi pi-download'), disabled: isExporting, command: onExport }
  ];

  return (
    <PageHeader
      testId="SCR-007"
      title="Inventario General de Activos"
      subtitle="Activos TI e instrumental de laboratorio en tu ámbito."
      actions={
        <>
          {/* Escritorio / tablet */}
          <div className="hidden items-center gap-2 md:flex">
            {canCreate && (
              <Button
                label="Importar"
                icon={primeIcon('pi pi-upload')}
                severity="secondary"
                outlined
                size="small"
                onClick={() => router.push('/activos/importar')}
              />
            )}
            <Button
              label="Exportar"
              icon={primeIcon('pi pi-download')}
              severity="secondary"
              outlined
              size="small"
              loading={isExporting}
              disabled={isExporting}
              onClick={onExport}
            />
            {canCreate && (
              <Button label="Nuevo Activo" icon={primeIcon('pi pi-plus')} size="small" onClick={() => router.push('/activos/nuevo')} />
            )}
          </div>

          {/* Móvil */}
          <div className="flex w-full md:hidden">
            {canCreate ? (
              <SplitButton
                label="Nuevo Activo"
                icon={primeIcon('pi pi-plus')}
                model={mobileMenu}
                loading={isExporting}
                onClick={() => router.push('/activos/nuevo')}
                className="w-full"
                buttonClassName="min-h-11 flex-1 text-base"
                menuButtonProps={{ 'aria-label': 'Más acciones del inventario', className: 'min-h-11 min-w-11' }}
              />
            ) : (
              <Button
                label="Exportar"
                icon={primeIcon('pi pi-download')}
                severity="secondary"
                outlined
                loading={isExporting}
                disabled={isExporting}
                onClick={onExport}
                className="min-h-11 w-full text-base"
              />
            )}
          </div>
        </>
      }
    />
  );
}
