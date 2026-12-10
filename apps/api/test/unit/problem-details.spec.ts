import { BadRequestException, ConflictException, ForbiddenException, NotImplementedException } from '@nestjs/common';
import { toProblemDetails } from '../../src/common/filters/http-exception.filter';

describe('toProblemDetails', () => {
  it('describe un 404 de Nest con los campos RFC 9457 y los de compatibilidad', () => {
    const problem = toProblemDetails(new ForbiddenException(), '/api/v1/activos', 'abc-123');
    expect(problem).toMatchObject({
      type: 'about:blank',
      title: 'Forbidden',
      status: 403,
      instance: '/api/v1/activos',
      statusCode: 403,
      path: '/api/v1/activos',
      correlationId: 'abc-123'
    });
  });

  it('conserva el código de negocio y el mensaje de la ficha', () => {
    const problem = toProblemDetails(
      new ConflictException({ code: 'ASSET_NOT_OPERATIVE', message: 'El activo no está operativo' }),
      '/x'
    );
    expect(problem).toMatchObject({ status: 409, code: 'ASSET_NOT_OPERATIVE', detail: 'El activo no está operativo' });
    expect(problem.correlationId).toBeUndefined();
  });

  it('lista los errores de validación', () => {
    const problem = toProblemDetails(new BadRequestException(['nombre es obligatorio', 'codigo es inválido']), '/x');
    expect(problem.errors).toEqual(['nombre es obligatorio', 'codigo es inválido']);
    expect(problem.message).toEqual(problem.errors);
    expect(problem.detail).toBe('La petición contiene datos inválidos');
  });

  it('acepta un cuerpo de texto', () => {
    expect(toProblemDetails(new ForbiddenException('fuera de ámbito'), '/x').detail).toBe('fuera de ámbito');
  });

  it('no filtra el mensaje de un error inesperado', () => {
    const problem = toProblemDetails(new Error('password=1234 en la cadena de conexión'), '/x');
    expect(problem).toMatchObject({ status: 500, title: 'Internal Server Error', detail: 'Error interno del servidor' });
    expect(JSON.stringify(problem)).not.toContain('1234');
  });

  it('mantiene el mensaje de un 5xx lanzado a propósito', () => {
    expect(toProblemDetails(new NotImplementedException('RF-018 se implementa en F4'), '/x')).toMatchObject({
      status: 501,
      detail: 'RF-018 se implementa en F4'
    });
  });
});
