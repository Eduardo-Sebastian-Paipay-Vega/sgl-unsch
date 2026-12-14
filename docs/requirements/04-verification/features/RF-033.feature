# language: es
Característica: RF-033 — Dashboard Operativo en Tiempo Real por Laboratorio
  Como actor autorizado [STK-02, STK-08]
  Quiero ejecutar CU-ANL-33 (Dashboard Operativo en Tiempo Real por Laboratorio)
  Para cumplir con OBJ-04 (ESC-006)

  Escenario: Flujo principal exitoso de RF-033
    Dado un usuario con rol autorizado y precondiciones válidas para RF-033
    Cuando ejecuta CU-ANL-33 en el módulo M4
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-033
    Dado un usuario fuera de ámbito o con datos inválidos para RF-033
    Cuando intenta ejecutar CU-ANL-33 en el módulo M4
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
