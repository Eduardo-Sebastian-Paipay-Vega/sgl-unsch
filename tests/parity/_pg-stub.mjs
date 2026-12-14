// Sustituto de `pg` para empaquetar los Workers en pruebas sin red: los tests inyectan `POOL`.
export class Pool {
  constructor() {
    throw new Error('pg.Pool no debe instanciarse en pruebas: inyecte POOL');
  }
}
