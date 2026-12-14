# language: es
Característica: RF-051 — Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-SEG-51 (Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-051
    Dado un usuario con rol autorizado y precondiciones válidas para RF-051
    Cuando ejecuta CU-SEG-51 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-051
    Dado un usuario fuera de ámbito o con datos inválidos para RF-051
    Cuando intenta ejecutar CU-SEG-51 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
