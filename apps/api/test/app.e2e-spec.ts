import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { AppModule } from '../src/app.module';

describe('SGL-UNSCH — Verificación Estructural del Backend', () => {
  it('Debe tener definido y exportable el módulo raíz AppModule', () => {
    assert.ok(AppModule, 'AppModule debe existir y ser una clase instanciable');
  });
});
