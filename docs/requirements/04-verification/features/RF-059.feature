# language: es
Característica: RF-059 — Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-MNT-59 (Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico)
  Para cumplir con OBJ-02 (ESC-004)

  Escenario: Flujo principal exitoso de RF-059
    Dado un usuario con rol autorizado y precondiciones válidas para RF-059
    Cuando ejecuta CU-MNT-59 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-059
    Dado un usuario fuera de ámbito o con datos inválidos para RF-059
    Cuando intenta ejecutar CU-MNT-59 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
