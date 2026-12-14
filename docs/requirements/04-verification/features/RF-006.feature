# language: es
Característica: RF-006 — Asignación y Desvinculación de Responsables de Laboratorio
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-ORG-06 (Asignación y Desvinculación de Responsables de Laboratorio)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-006
    Dado un usuario con rol autorizado y precondiciones válidas para RF-006
    Cuando ejecuta CU-ORG-06 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-006
    Dado un usuario fuera de ámbito o con datos inválidos para RF-006
    Cuando intenta ejecutar CU-ORG-06 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
