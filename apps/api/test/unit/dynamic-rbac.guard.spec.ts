import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@sgl-unsch/contracts';
import { IS_MACHINE_AUTH_KEY } from '../../src/common/decorators/machine-auth.decorator';
import { IS_PUBLIC_KEY } from '../../src/common/decorators/public.decorator';
import { DynamicRbacGuard, ROLES_KEY } from '../../src/common/guards/dynamic-rbac.guard';

function contextFor(request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request })
  } as unknown as ExecutionContext;
}

function guardWithMetadata(meta: {
  isPublic?: boolean;
  isMachine?: boolean;
  roles?: UserRole[];
}): DynamicRbacGuard {
  const reflector = {
    getAllAndOverride: (key: string) => {
      if (key === IS_PUBLIC_KEY) return meta.isPublic ?? false;
      if (key === IS_MACHINE_AUTH_KEY) return meta.isMachine ?? false;
      if (key === ROLES_KEY) return meta.roles;
      return undefined;
    }
  } as unknown as Reflector;
  return new DynamicRbacGuard(reflector);
}

const codeOf = (fn: () => unknown): string | undefined => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ForbiddenException);
    return ((error as ForbiddenException).getResponse() as { code?: string }).code;
  }
  return undefined;
};

describe('DynamicRbacGuard', () => {
  it('permite rutas marcadas con @Public() o @MachineAuth()', () => {
    expect(guardWithMetadata({ isPublic: true }).canActivate(contextFor({}))).toBe(true);
    expect(guardWithMetadata({ isMachine: true }).canActivate(contextFor({}))).toBe(true);
  });

  it('deniega por defecto una ruta sin @Roles() declarado (fail-closed)', () => {
    expect(codeOf(() => guardWithMetadata({}).canActivate(contextFor({})))).toBe('ROLE_REQUIRED');
    expect(codeOf(() => guardWithMetadata({ roles: [] }).canActivate(contextFor({})))).toBe(
      'ROLE_REQUIRED'
    );
  });

  it('deniega sin sesión o sin rol en la sesión', () => {
    const guard = guardWithMetadata({ roles: [UserRole.TECNICO] });
    expect(codeOf(() => guard.canActivate(contextFor({})))).toBe('ROLE_REQUIRED');
    expect(codeOf(() => guard.canActivate(contextFor({ user: { roles: [] } })))).toBe(
      'ROLE_REQUIRED'
    );
  });

  it('no da atajo a ADMIN: la matriz decide también para él (RN-ACT-64)', () => {
    const guard = guardWithMetadata({ roles: [UserRole.TECNICO] });
    expect(
      codeOf(() => guard.canActivate(contextFor({ user: { roles: [UserRole.ADMIN] } })))
    ).toBe('OPERATION_NOT_ALLOWED_FOR_ROLE');
  });

  it('da ámbito global a ADMIN cuando su rol está habilitado', () => {
    const guard = guardWithMetadata({ roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB] });
    const request = { user: { roles: [UserRole.ADMIN] }, params: { laboratorioId: 'lab-9' } };
    expect(guard.canActivate(contextFor(request))).toBe(true);
  });

  it('restringe al responsable a sus laboratorios y facultades (RN-SEG-06 / RN-SEG-07)', () => {
    const guard = guardWithMetadata({ roles: [UserRole.RESPONSABLE_LAB] });
    const user = {
      roles: [UserRole.RESPONSABLE_LAB],
      scope: { laboratorioIds: ['lab-1'], facultadIds: ['fac-1'] }
    };
    expect(guard.canActivate(contextFor({ user, params: { laboratorioId: 'lab-1' } }))).toBe(true);
    expect(guard.canActivate(contextFor({ user, body: {} }))).toBe(true);
    expect(
      codeOf(() => guard.canActivate(contextFor({ user, body: { laboratorioId: 'lab-2' } })))
    ).toBe('OUT_OF_SCOPE');

    const facGuard = guardWithMetadata({ roles: [UserRole.RESPONSABLE_FACULTAD] });
    const facUser = {
      roles: [UserRole.RESPONSABLE_FACULTAD],
      scope: { facultadIds: ['fac-1'] }
    };
    expect(
      codeOf(() => facGuard.canActivate(contextFor({ user: facUser, query: { facultadId: 'fac-2' } })))
    ).toBe('OUT_OF_SCOPE');
  });
});
