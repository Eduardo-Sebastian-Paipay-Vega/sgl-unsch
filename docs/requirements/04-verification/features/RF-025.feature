# language: es
Característica: RF-025 — Ejecución y Registro de Mantenimiento Correctivo
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-MAN-25 (Ejecución y Registro de Mantenimiento Correctivo)
  Para cumplir con OBJ-02 (ESC-004)

  Escenario: Flujo principal exitoso de RF-025
    Dado un usuario con rol autorizado y precondiciones válidas para RF-025
    Cuando ejecuta CU-MAN-25 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-025
    Dado un usuario fuera de ámbito o con datos inválidos para RF-025
    Cuando intenta ejecutar CU-MAN-25 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
