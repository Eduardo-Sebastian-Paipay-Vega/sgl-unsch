# language: es
Característica: RF-021 — Generación de Código Único de Ticket de Incidencia
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-INC-21 (Generación de Código Único de Ticket de Incidencia)
  Para cumplir con OBJ-02 (ESC-004)

  Escenario: Flujo principal exitoso de RF-021
    Dado un usuario con rol autorizado y precondiciones válidas para RF-021
    Cuando ejecuta CU-INC-21 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-021
    Dado un usuario fuera de ámbito o con datos inválidos para RF-021
    Cuando intenta ejecutar CU-INC-21 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
