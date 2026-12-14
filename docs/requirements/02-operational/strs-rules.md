---
id: STRS-RULES-001
project: SGL-UNSCH
increment: INC-01
---

# StRS — Necesidades de Interesados y Criterios por Perfil

- **`STRS-01` (`STK-01` -> `OBJ-01`):** Administrar el catálogo cerrado de 6 roles y la estructura orgánica (facultades, escuelas, laboratorios y custodios) con aislamiento por ámbito. **`MoE`:** `100%` de operaciones con verificación de ámbito en `<= 1 s`.
- **`STRS-02` (`STK-03`, `STK-07` -> `OBJ-01`):** Registrar activos unitarios o por carga masiva con código patrimonial estable, QR público y tres ejes de estado. **`MoE`:** `>= 95%` de lotes cargados sin intervención de soporte en `<= 3 min`.
- **`STRS-03` (`STK-05`, `STK-06` -> `OBJ-02`):** Reportar incidencias técnicas desde sesión autenticada o mediante escaneo público de QR con código de seguimiento único. **`MoE`:** `>= 95%` de reportes emitidos en `<= 2 min`.
- **`STRS-04` (`STK-04` -> `OBJ-02`, `OBJ-03`):** Ejecutar triaje automático, diagnóstico preliminar, mantenimiento correctivo y calendario preventivo con alertas oportunas. **`MoE`:** Reducción de `40%` en tiempo medio de resolución (`<= 24 h`).
- **`STRS-05` (`STK-03`, `STK-04` -> `OBJ-03`):** Controlar kardex de consumibles, consultar hojas de seguridad MSDS/EPP e inspeccionar dispositivos de emergencia SST. **`MoE`:** `>= 95%` de inspecciones y despachos registrados en fecha.
- **`STRS-06` (`STK-02`, `STK-08` -> `OBJ-04`):** Consultar tablero operativo por laboratorio, mapa 2D, historial técnico y generar dossier de evidencias ICACIT/SUNEDU. **`MoE`:** Compilación completa del dossier en `<= 2 h`.
- **`STRS-07` (`STK-09` -> `OBJ-01`, `OBJ-04`):** Preservar pistas de auditoría inmutables en operaciones críticas y restringir campos sensibles en consultas públicas QR. **`MoE`:** `0` exposiciones de datos sensibles y `100%` de mutaciones auditadas.
- **`STRS-08` (`STK-05`, `STK-06` -> `OBJ-03`):** Gestionar asignación de puestos, asistencia en práctica y despacho de insumos vinculados a guías de laboratorio. **`MoE`:** `>= 95%` de sesiones registradas sin demoras al inicio de práctica.
