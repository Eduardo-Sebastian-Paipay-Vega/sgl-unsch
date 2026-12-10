import { UnprocessableEntityException } from '@nestjs/common';
import { EnvironmentType, UserRole } from '@sgl-unsch/contracts';

export function normalizeCodeUpper(code: string): string {
  return code.trim().toUpperCase();
}

export function normalizeEmailLower(email: string): string {
  return email.trim().toLowerCase();
}

export function resolveEffectiveLabCapacity(tipoAmbiente: EnvironmentType, capacidadPuestos: number): number {
  // RN-ORG-09: los depósitos tienen capacidad 0 de puestos de trabajo.
  return tipoAmbiente === EnvironmentType.DEPOSITO ? 0 : capacidadPuestos;
}

export function assertValidRolesAndScopes(
  roles: UserRole[],
  ambitos: { facultadId?: string; escuelaId?: string; laboratorioId?: string }[]
): void {
  if (roles.length === 0) {
    throw new UnprocessableEntityException({
      code: 'ROLE_REQUIRED',
      message: 'Debe asignar al menos un rol canónico (RN-SEG-24)'
    });
  }
  const hasFacultadRole = roles.includes(UserRole.RESPONSABLE_FACULTAD);
  const hasLabRole = roles.includes(UserRole.RESPONSABLE_LAB) || roles.includes(UserRole.TECNICO);
  const onlyAdmin = roles.length === 1 && roles[0] === UserRole.ADMIN;

  if (!onlyAdmin) {
    if (hasFacultadRole && !ambitos.some((a) => Boolean(a.facultadId))) {
      throw new UnprocessableEntityException({
        code: 'SCOPE_FACULTY_REQUIRED',
        message: 'RESPONSABLE_FACULTAD requiere al menos una facultad en su ámbito'
      });
    }
    if (hasLabRole && !ambitos.some((a) => Boolean(a.laboratorioId))) {
      throw new UnprocessableEntityException({
        code: 'SCOPE_LAB_REQUIRED',
        message: 'RESPONSABLE_LAB y TECNICO requieren al menos un laboratorio en su ámbito'
      });
    }
  }

  for (const a of ambitos) {
    const setCount = [a.facultadId, a.escuelaId, a.laboratorioId].filter(Boolean).length;
    if (setCount !== 1) {
      throw new UnprocessableEntityException({
        code: 'INVALID_SCOPE_ENTRY',
        message: 'Cada entrada de ámbito debe especificar exactamente uno de facultadId, escuelaId o laboratorioId'
      });
    }
  }
}
