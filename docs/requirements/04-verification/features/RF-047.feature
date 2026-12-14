# language: es
Característica: RF-047 — Ficha Pública Segura vía QR (Escaneo Móvil)
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-47 (Ficha Pública Segura vía QR (Escaneo Móvil))
  Para cumplir con OBJ-01 (ESC-003)

  Escenario: Flujo principal exitoso de RF-047
    Dado un usuario con rol autorizado y precondiciones válidas para RF-047
    Cuando ejecuta CU-ACT-47 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-047
    Dado un usuario fuera de ámbito o con datos inválidos para RF-047
    Cuando intenta ejecutar CU-ACT-47 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
