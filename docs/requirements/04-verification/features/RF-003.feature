# language: es
Característica: RF-003 — Gestión de Facultades Universitarias
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-ORG-03 (Gestión de Facultades Universitarias)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-003
    Dado un usuario con rol autorizado y precondiciones válidas para RF-003
    Cuando ejecuta CU-ORG-03 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-003
    Dado un usuario fuera de ámbito o con datos inválidos para RF-003
    Cuando intenta ejecutar CU-ORG-03 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
