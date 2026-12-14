# language: es
Característica: RF-050 — Ejecución y Validación de Mantenimiento Preventivo
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-MAN-50 (Ejecución y Validación de Mantenimiento Preventivo)
  Para cumplir con OBJ-03 (ESC-005)

  Escenario: Flujo principal exitoso de RF-050
    Dado un usuario con rol autorizado y precondiciones válidas para RF-050
    Cuando ejecuta CU-MAN-50 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-050
    Dado un usuario fuera de ámbito o con datos inválidos para RF-050
    Cuando intenta ejecutar CU-MAN-50 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
