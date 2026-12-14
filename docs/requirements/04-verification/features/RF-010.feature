# language: es
Característica: RF-010 — Generación y Renderizado de Código QR para Ficha Digital
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-10 (Generación y Renderizado de Código QR para Ficha Digital)
  Para cumplir con OBJ-01 (ESC-002)

  Escenario: Flujo principal exitoso de RF-010
    Dado un usuario con rol autorizado y precondiciones válidas para RF-010
    Cuando ejecuta CU-ACT-10 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-010
    Dado un usuario fuera de ámbito o con datos inválidos para RF-010
    Cuando intenta ejecutar CU-ACT-10 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
