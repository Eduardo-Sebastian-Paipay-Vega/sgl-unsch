'use client';

import React from 'react';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Lock, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';

export interface AuditHeaderIntegrityActionProps {
  isVerifying: boolean;
  onVerifyIntegrity: () => void;
}

/**
 * CMP-001 — AuditHeader & IntegrityAction (SCR-031 /auditoria, RF-037).
 * Muestra el estado inmutable WORM (append-only)
 * y la única acción primaria para verificar la cadena criptográfica SHA-256.
 */
export function AuditHeaderIntegrityAction({
  isVerifying,
  onVerifyIntegrity
}: AuditHeaderIntegrityActionProps) {
  return (
    <PageHeader
      testId="SCR-031"
      title="Visor de Pistas de Auditoría Inmutables"
      subtitle="Bóveda criptográfica append-only de eventos críticos · Exclusivo Administrador OTIC."
      badges={
        <Tag
          severity="info"
          value="Solo lectura · WORM"
          icon={<Lock className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
          className="text-xs font-semibold"
        />
      }
      actions={
        <Button
          type="button"
          label={isVerifying ? 'Verificando SHA-256...' : 'Verificar Integridad SHA-256'}
          icon={<ShieldCheck className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          loading={isVerifying}
          disabled={isVerifying}
          aria-busy={isVerifying}
          onClick={onVerifyIntegrity}
          className="w-full md:w-auto min-h-[40px]"
        />
      }
    />
  );
}
