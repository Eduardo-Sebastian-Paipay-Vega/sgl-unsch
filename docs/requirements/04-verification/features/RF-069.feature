# language: es
Característica: RF-069 — Reconciliación Patrimonial Institucional bajo Directiva MEF
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-INV-69 (Reconciliación Patrimonial Institucional bajo Directiva MEF)
  Para cumplir con OBJ-01 (ESC-003)

  Escenario: Flujo principal exitoso de RF-069
    Dado un usuario con rol autorizado y precondiciones válidas para RF-069
    Cuando ejecuta CU-INV-69 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-069
    Dado un usuario fuera de ámbito o con datos inválidos para RF-069
    Cuando intenta ejecutar CU-INV-69 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
