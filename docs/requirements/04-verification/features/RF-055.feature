# language: es
Característica: RF-055 — Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios
  Como actor autorizado [STK-05, STK-06, STK-03]
  Quiero ejecutar CU-ACA-55 (Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios)
  Para cumplir con OBJ-03 (ESC-008)

  Escenario: Flujo principal exitoso de RF-055
    Dado un usuario con rol autorizado y precondiciones válidas para RF-055
    Cuando ejecuta CU-ACA-55 en el módulo M6
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-055
    Dado un usuario fuera de ámbito o con datos inválidos para RF-055
    Cuando intenta ejecutar CU-ACA-55 en el módulo M6
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
