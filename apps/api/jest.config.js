/** Pruebas de la API (F2-04): unitarias en test/unit y e2e HTTP en test/e2e. */
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  testRegex: '.*\\.(spec|e2e-spec)\\.ts$',
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  moduleFileExtensions: ['ts', 'js', 'json'],
  // Los contratos se prueban desde el código fuente, sin exigir compilarlos antes.
  moduleNameMapper: {
    '^@sgl-unsch/contracts$': '<rootDir>/../../packages/contracts/src',
    // Los contratos importan con extensión .js (NodeNext); ts-jest resuelve el .ts.
    '^(\\.{1,2}/.*)\\.js$': '$1'
  },
  // Cobertura sobre la fundación técnica; los módulos de dominio entran al implementarse (F4).
  collectCoverageFrom: [
    'src/common/**/*.ts',
    'src/config/**/*.ts',
    'src/infrastructure/**/*.ts',
    'src/modules/health/**/*.ts',
    '!src/config/load-env-file.ts'
  ],
  coverageDirectory: 'coverage',
  coverageThreshold: { global: { statements: 70, branches: 70, functions: 70, lines: 70 } }
};
