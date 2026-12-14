# language: es
Característica: RF-005 — Gestión de Laboratorios de Cómputo y Especialidad
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-ORG-05 (Gestión de Laboratorios de Cómputo y Especialidad)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-005
    Dado un usuario con rol autorizado y precondiciones válidas para RF-005
    Cuando ejecuta CU-ORG-05 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-005
    Dado un usuario fuera de ámbito o con datos inválidos para RF-005
    Cuando intenta ejecutar CU-ORG-05 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
