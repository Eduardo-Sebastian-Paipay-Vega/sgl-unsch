# language: es
Característica: RF-078 — Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-78 (Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio)
  Para cumplir con OBJ-03 (ESC-005)

  Escenario: Flujo principal exitoso de RF-078
    Dado un usuario con rol autorizado y precondiciones válidas para RF-078
    Cuando ejecuta CU-ACT-78 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-078
    Dado un usuario fuera de ámbito o con datos inválidos para RF-078
    Cuando intenta ejecutar CU-ACT-78 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
