# language: es
Característica: RF-087 — Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU
  Como actor autorizado [STK-02, STK-08]
  Quiero ejecutar CU-ANA-87 (Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU)
  Para cumplir con OBJ-04 (ESC-006)

  Escenario: Flujo principal exitoso de RF-087
    Dado un usuario con rol autorizado y precondiciones válidas para RF-087
    Cuando ejecuta CU-ANA-87 en el módulo M4
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-087
    Dado un usuario fuera de ámbito o con datos inválidos para RF-087
    Cuando intenta ejecutar CU-ANA-87 en el módulo M4
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
