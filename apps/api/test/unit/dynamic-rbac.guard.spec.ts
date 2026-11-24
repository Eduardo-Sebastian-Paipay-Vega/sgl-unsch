import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@sgl-unsch/contracts';
import { DynamicRbacGuard } from '../../src/common/guards/dynamic-rbac.guard';

function contextFor(request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request })
  } as unknown as ExecutionContext;
}

function guardRequiring(roles: UserRole[] | undefined): DynamicRbacGuard {
  const reflector = { getAllAndOverride: () => roles } as unknown as Reflector;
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
  it('permite una ruta sin @Roles (hasta que llegue la autenticación de F4)', () => {
    expect(guardRequiring(undefined).canActivate(contextFor({}))).toBe(true);
    expect(guardRequiring([]).canActivate(contextFor({}))).toBe(true);
  });

  it('deniega sin sesión o sin rol', () => {
    const guard = guardRequiring([UserRole.TECNICO]);
    expect(codeOf(() => guard.canActivate(contextFor({})))).toBe('ROLE_REQUIRED');
    expect(codeOf(() => guard.canActivate(contextFor({ user: { roles: [] } })))).toBe('ROLE_REQUIRED');
  });

  it('no da atajo a ADMIN: la matriz decide también para él (RN-ACT-64)', () => {
    const guard = guardRequiring([UserRole.TECNICO]);
    expect(codeOf(() => guard.canActivate(contextFor({ user: { roles: [UserRole.ADMIN] } })))).toBe(
      'OPERATION_NOT_ALLOWED_FOR_ROLE'
    );
  });

  it('da ámbito global a ADMIN cuando su rol está habilitado', () => {
    const guard = guardRequiring([UserRole.ADMIN, UserRole.RESPONSABLE_LAB]);
    const request = { user: { roles: [UserRole.ADMIN] }, params: { laboratorioId: 'lab-9' } };
    expect(guard.canActivate(contextFor(request))).toBe(true);
  });

  it('restringe al responsable a sus laboratorios (RN-SEG-07)', () => {
    const guard = guardRequiring([UserRole.RESPONSABLE_LAB]);
    const user = { roles: [UserRole.RESPONSABLE_LAB], scope: { laboratorioIds: ['lab-1'] } };
    expect(guard.canActivate(contextFor({ user, params: { laboratorioId: 'lab-1' } }))).toBe(true);
    expect(guard.canActivate(contextFor({ user, body: {} }))).toBe(true);
    expect(codeOf(() => guard.canActivate(contextFor({ user, body: { laboratorioId: 'lab-2' } })))).toBe('OUT_OF_SCOPE');
  });
});
