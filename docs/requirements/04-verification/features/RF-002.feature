# language: es
Característica: RF-002 — Gestión y Control de Roles y Ámbitos de Autorización
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-AUT-02 (Gestión y Control de Roles y Ámbitos de Autorización)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-002
    Dado un usuario con rol autorizado y precondiciones válidas para RF-002
    Cuando ejecuta CU-AUT-02 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-002
    Dado un usuario fuera de ámbito o con datos inválidos para RF-002
    Cuando intenta ejecutar CU-AUT-02 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
