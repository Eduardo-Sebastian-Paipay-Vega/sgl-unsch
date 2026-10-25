# SGL-UNSCH — Matriz de Trazabilidad Requisitos Funcionales → Arquitectura

**Identificador:** SGL-UNSCH-TRZ-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Total Requisitos Formalizados:** 89 RFs canónicos (`RF-001` al `RF-089`)  
**Convenciones de Estado Arquitectónico:**
* `ESTRUCTURA_DEFINIDA`: Ubicación de módulo, ruta frontend, controlador backend, tabla BD y contrato tipado establecidos en el esqueleto.
* `PENDIENTE_IMPLEMENTACION`: Capas arquitectónicas asignadas y listas para recibir lógica en fases de desarrollo posteriores.

---

## 1. Matriz Integral de los 89 Requisitos Funcionales

| RF | Nombre Canónico | Módulo | Ruta Frontend | Endpoint / Controlador Backend | Tabla PostgreSQL | Contrato Tipado | Estado |
|---|---|---|---|---|---|---|---|
| **RF-001** | Autenticación de Usuarios Institucionales | `M1: identity` | `/(auth)/login` | `POST /api/v1/auth/login` | `usuarios`, `sesiones` | `LoginRequestDto`, `AuthTokenResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-002** | Recuperación de Contraseña Institucional | `M1: identity` | `/(auth)/recuperar` | `POST /api/v1/auth/forgot-password` | `usuarios`, `tokens_recuperacion` | `PasswordRecoveryDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-003** | Gestión de Usuarios y Cuentas | `M1: identity` | `/(dashboard)/usuarios` | `/api/v1/users` (`UserController`) | `usuarios`, `usuario_roles` | `CreateUserDto`, `UserResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-004** | Control de Acceso Basado en Roles (RBAC) | `M1: identity` | `/(dashboard)/roles` | `/api/v1/roles` (`RolesController`) | `roles`, `permisos` | `RoleDefinitionDto`, `RbacPolicyDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-005** | Registro de Auditoría de Accesos Ley 29733 | `M1: identity` | `/(dashboard)/auditoria/accesos` | `/api/v1/audit/access-logs` | `auditoria_accesos` | `AccessLogEntryDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-006** | Gestión de Sesiones Activas | `M1: identity` | `/(dashboard)/perfil/sesiones` | `/api/v1/auth/sessions` | `sesiones_activas` | `SessionInfoResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-007** | Registro de Activos de Hardware | `M2: assets` | `/(dashboard)/activos/nuevo` | `POST /api/v1/assets` | `activos`, `activos_hardware` | `CreateAssetHardwareDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-008** | Catálogo de Software y Licencias | `M2: assets` | `/(dashboard)/activos/software` | `/api/v1/assets/software` | `licencias_software` | `SoftwareLicenseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-009** | Ficha Técnica Detallada de Activo | `M2: assets` | `/(dashboard)/activos/[id]` | `GET /api/v1/assets/:id` | `activos`, `activos_specs` | `AssetDetailResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-010** | Generación de Códigos QR Institucionales | `M2: assets` | `/(dashboard)/activos/qr` | `GET /api/v1/assets/:id/qr` | `activos` | `QrGenerationResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-011** | Escaneo Móvil de Código QR Patrimonial | `M2: assets` | `/(public)/scan` | `GET /api/v1/public/asset/:qrCode` | `activos` (vista pública) | `PublicAssetSummaryDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-012** | Asignación de Activo a Puesto de Lab | `M2: assets` | `/(dashboard)/activos/asignar` | `PATCH /api/v1/assets/:id/workstation` | `activos`, `puestos_trabajo` | `AssignWorkstationDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-013** | Reubicación y Traslado de Activos | `M2: assets` | `/(dashboard)/activos/traslado` | `POST /api/v1/assets/transfers` | `traslados_activos` | `AssetTransferRequestDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-014** | Baja Patrimonial según Directiva MEF | `M2: assets` | `/(dashboard)/activos/bajas` | `POST /api/v1/assets/decommissions` | `actas_baja_patrimonial` | `AssetDecommissionDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-015** | Búsqueda y Filtrado Avanzado de Bienes | `M2: assets` | `/(dashboard)/activos` | `GET /api/v1/assets` | `activos` (índices GIN) | `AssetFilterQueryDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-016** | Exportación de Inventario a Excel/PDF | `M2: assets` | `/(dashboard)/activos/exportar` | `POST /api/v1/assets/export` | `activos` | `ExportOptionsDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-017** | Historial de Vida y Cambios de Activo | `M2: assets` | `/(dashboard)/activos/[id]/historial`| `GET /api/v1/assets/:id/timeline` | `activos_historial` | `AssetTimelineEventDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-018** | Registro de Incidencia de Laboratorio | `M3: support` | `/(dashboard)/incidencias/nueva` | `POST /api/v1/incidents` | `tickets_incidencia` | `CreateIncidentDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-019** | Asignación de Ticket a Técnico OTIC | `M3: support` | `/(dashboard)/incidencias/[id]/asignar`| `PATCH /api/v1/incidents/:id/assign` | `tickets_incidencia` | `AssignTechnicianDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-020** | Diagnóstico Técnico de Avería | `M3: support` | `/(dashboard)/incidencias/[id]/diagnostico`| `POST /api/v1/incidents/:id/diagnostics`| `diagnosticos_tecnicos` | `RecordDiagnosticDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-021** | Registro de Mantenimiento Correctivo | `M3: support` | `/(dashboard)/mantenimiento/correctivo`| `POST /api/v1/maintenance/corrective` | `ordenes_mantenimiento` | `CorrectiveActionDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-022** | Programación de Mantenimiento Prev. | `M3: support` | `/(dashboard)/mantenimiento/planes` | `POST /api/v1/maintenance/schedules` | `planes_mantenimiento` | `ScheduleMaintenanceDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-023** | Notificación de Estados de Ticket | `M3: support` | `/(dashboard)/notificaciones` | `WebSocket /ws/notifications` | `notificaciones` | `NotificationMessageDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-024** | Cierre y Conformidad de Incidencia | `M3: support` | `/(dashboard)/incidencias/[id]/cierre` | `PATCH /api/v1/incidents/:id/close` | `tickets_incidencia` | `CloseIncidentDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-025** | Priorización Automática de Averías | `M3: support` | `/(dashboard)/incidencias` | `GET /api/v1/incidents/priority-queue` | `tickets_incidencia` | `IncidentQueueDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-026** | Solicitud de Repuestos a Abastecimiento | `M3: support` | `/(dashboard)/repuestos/solicitudes` | `POST /api/v1/maintenance/spare-parts` | `solicitudes_repuestos` | `SparePartRequestDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-027** | Reporte Guiado Móvil de Estudiante | `M3: support` | `/(public)/reportar-falla` | `POST /api/v1/public/incidents` | `tickets_incidencia` | `PublicStudentReportDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-028** | Calibración de Instrumental Científico | `M3: support` | `/(dashboard)/calibraciones` | `POST /api/v1/maintenance/calibrations`| `registros_calibracion` | `CalibrationLogDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-029** | Préstamo de Kits con Firma Táctil | `M3: support` | `/(dashboard)/prestamos/nuevo` | `POST /api/v1/loans/kits` | `prestamos_kits` | `LoanCreationDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-030** | Devolución e Inspección de Préstamos | `M3: support` | `/(dashboard)/prestamos/[id]/retorno` | `PATCH /api/v1/loans/kits/:id/return` | `prestamos_kits` | `LoanReturnDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-031** | Registro de Protocolos EPP y Bioseguridad | `M3: support` | `/(dashboard)/sst/protocolos` | `POST /api/v1/sst/protocols` | `protocolos_sst` | `SstProtocolDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-032** | Consulta de Hojas de Seguridad MSDS | `M3: support` | `/(dashboard)/sst/msds` | `GET /api/v1/sst/msds` | `hojas_msds` | `MsdsSheetDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-033** | Dashboard Ejecutivo para Decanos y OTIC | `M4: analytics` | `/(dashboard)/analitica` | `GET /api/v1/analytics/dashboard` | `kpi_snapshots` | `ExecutiveDashboardDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-034** | Indicador de Tasa de Fallas (MTBF/MTTR) | `M4: analytics` | `/(dashboard)/analitica/metricas-falla`| `GET /api/v1/analytics/reliability` | `kpi_snapshots` | `ReliabilityMetricsDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-035** | Cálculo del Costo Total de Propiedad TCO | `M4: analytics` | `/(dashboard)/analitica/tco` | `GET /api/v1/analytics/tco` | `costos_activos` | `TcoReportDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-036** | Dossier de Acreditación ICACIT/SUNEDU | `M4: analytics` | `/(dashboard)/calidad/dossier` | `POST /api/v1/analytics/accreditation-dossier`| `reportes_calidad` | `AccreditationDossierDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-037** | Registro Inmutable de Auditoría Transacc. | `M5: integrity` | `/(dashboard)/auditoria/eventos` | `/api/v1/integrity/audit-logs` | `auditoria_eventos` | `AuditLogRecordDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-038** | Control de Concurrencia Optimista | `M5: integrity` | Transversal | Headers `If-Match` / `ETag` | Todas las tablas mutables | `ConcurrencyHeaderDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-039** | Idempotencia Transaccional de Mutaciones | `M5: integrity` | Transversal | Header `Idempotency-Key` | `registros_idempotencia` | `IdempotencyEnvelopeDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-040** | Verificación de Salud del Sistema (Health)| `M5: integrity` | Transversal | `GET /api/v1/health` (`HealthController`)| `system_health` | `HealthCheckResponseDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-041** | Importación Masiva de Activos (CSV/Excel)| `M2: assets` | `/(dashboard)/activos/importar` | `POST /api/v1/assets/batch-import` | `activos`, `carga_masiva_log` | `BatchImportDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-042** | Auditoría y Conciliación Física en Sala | `M2: assets` | `/(dashboard)/activos/conciliacion` | `POST /api/v1/assets/reconciliation` | `sesiones_conciliacion` | `PhysicalAuditSessionDto`| `ESTRUCTURA_DEFINIDA` |
| **RF-043** | Alertas de Vencimiento de Garantías | `M2: assets` | `/(dashboard)/activos/garantias` | `GET /api/v1/assets/warranties-due` | `activos` | `WarrantyAlertDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-044** | SLA de Atención a Incidencias Críticas | `M3: support` | `/(dashboard)/incidencias/sla` | `GET /api/v1/incidents/sla-status` | `tickets_incidencia` | `SlaComplianceDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-045** | Evaluación de Satisfacción Docente | `M3: support` | `/(dashboard)/soporte/encuestas` | `POST /api/v1/incidents/:id/survey` | `encuestas_soporte` | `SatisfactionSurveyDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-046** | Clasificación Arancelaria y Patrimonial | `M2: assets` | `/(dashboard)/activos/catalogo-mef` | `GET /api/v1/assets/catalog-mef` | `catalogo_mef_bienes` | `CatalogMefItemDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-047** | Control de Periféricos Asociados | `M2: assets` | `/(dashboard)/activos/[id]/perifericos`| `POST /api/v1/assets/:id/peripherals` | `activos_perifericos` | `AttachPeripheralDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-048** | Base de Conocimiento de Averías Comunes | `M3: support` | `/(dashboard)/soporte/soluciones` | `GET /api/v1/support/knowledge-base` | `kb_articulos_soporte` | `KbArticleDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-049** | Trazabilidad de Bajas de Reactivos | `M2: assets` | `/(dashboard)/quimica/reactivos/bajas`| `POST /api/v1/reagents/disposals` | `kardex_reactivos` | `ReagentDisposalDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-050** | Gestión de Proveedores de Mantenimiento | `M3: support` | `/(dashboard)/soporte/proveedores` | `/api/v1/support/vendors` | `proveedores_mantenimiento`| `VendorContractDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-051** | Delegación Temporal de Responsable Lab | `M1: identity` | `/(dashboard)/laboratorios/delegar` | `POST /api/v1/labs/:id/delegate` | `delegaciones_responsable`| `DelegateLabRoleDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-052** | Motor de Validación de Reglas AC-01..14 | `M5: integrity` | Transversal | Validadores de Invariantes | Reglas en dominio | `ValidationResultDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-053** | Kardex de Reactivos Químicos y Salidas | `M2: assets` | `/(dashboard)/quimica/reactivos` | `/api/v1/reagents/kardex` | `kardex_reactivos` | `ReagentTransactionDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-054** | Asignación de Puestos a Estudiantes | `M6: academic` | `/(dashboard)/practicas/asignar-puestos`| `POST /api/v1/academic/seats/assign` | `matricula_puestos` | `AssignSeatDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-055** | Bitácora y Control de Asistencia en Lab | `M6: academic` | `/(dashboard)/practicas/asistencia` | `POST /api/v1/academic/attendance` | `asistencias_laboratorio` | `AttendanceRecordDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-056** | Telemetría Ambiental IoT en Servidores | `M4: analytics` | `/(dashboard)/iot/monitoreo-salas` | `POST /api/v1/iot/telemetry` | `telemetria_iot_sala` | `RoomTelemetryDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-057** | Conciliación Oficial Directiva MEF 0006 | `M2: assets` | `/(dashboard)/patrimonio/conciliacion`| `POST /api/v1/patrimony/reconcile` | `actas_conciliacion_mef` | `MefReconciliationDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-058** | Visor 2D Interactivo de Layout de Sala | `M6: academic` | `/(dashboard)/laboratorios/[id]/layout`| `GET /api/v1/academic/labs/:id/layout`| `layout_2d_config` | `LabLayout2dDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-059** | Inspección Periódica de Extintores/Duchas| `M3: support` | `/(dashboard)/sst/inspecciones` | `POST /api/v1/sst/inspections` | `inspecciones_seguridad` | `SstInspectionDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-060** | Gestión de Residuos RESPEL y RAEE UNSCH | `M2: assets` | `/(dashboard)/residuos` | `POST /api/v1/assets/waste-log` | `residuos_laboratorio` | `HazardousWasteLogDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-061** | Notificaciones Push de Emergencia SST | `M3: support` | `/(dashboard)/sst/emergencias` | `POST /api/v1/sst/emergency-broadcast`| `alertas_emergencia` | `EmergencyBroadcastDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-062** | Verificación de Disponibilidad Previa (Lab Readiness) | `M6: academic` | `/(dashboard)/practicas/disponibilidad`| `GET /api/v1/academic/readiness/:sessionId`| `sesiones_laboratorio` | `LabReadinessDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-063** | Gestión de Turnos de Open Lab para Alumnos| `M6: academic` | `/(dashboard)/open-lab` | `/api/v1/academic/open-lab` | `turnos_open_lab` | `OpenLabShiftDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-064** | Control de Accesorios Menores de Lab | `M2: assets` | `/(dashboard)/activos/menores` | `/api/v1/assets/minor-items` | `instrumental_menor` | `MinorItemDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-065** | Etiquetado RFID / Código de Barras Alternativo| `M2: assets`| `/(dashboard)/activos/etiquetas` | `POST /api/v1/assets/tags/print` | `activos` | `TagPrintJobDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-066** | Transferencias Temporales Inter-Facultad| `M2: assets` | `/(dashboard)/activos/prestamos-inter` | `POST /api/v1/assets/inter-faculty-loan`| `prestamos_interfacultad`| `InterFacultyLoanDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-067** | Depreciación Financiera de Bienes Activos| `M2: assets` | `/(dashboard)/patrimonio/depreciacion` | `GET /api/v1/patrimony/depreciation` | `depreciacion_activos` | `DepreciationReportDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-068** | Seguimiento de Garantías y Contratos | `M3: support` | `/(dashboard)/soporte/garantias` | `/api/v1/support/contracts` | `contratos_soporte` | `SupportContractDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-069** | Mapeo de Red LAN y Direccionamiento IP | `M2: assets` | `/(dashboard)/activos/red` | `/api/v1/assets/network-map` | `activos_red` | `NetworkAddressDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-070** | Monitoreo de Uso Horario de Laboratorios | `M4: analytics` | `/(dashboard)/analitica/ocupacion` | `GET /api/v1/analytics/lab-utilization` | `kpi_snapshots` | `LabUtilizationDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-071** | Registro de Mantenimientos por Terceros | `M3: support` | `/(dashboard)/mantenimiento/externo` | `POST /api/v1/maintenance/external` | `ordenes_externas` | `ExternalServiceOrderDto`| `ESTRUCTURA_DEFINIDA` |
| **RF-072** | Matriz de Riesgo y Vulnerabilidad de Sala| `M4: analytics` | `/(dashboard)/analitica/riesgos` | `GET /api/v1/analytics/risk-matrix` | `matrices_riesgo_lab` | `LabRiskMatrixDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-073** | Control de Sustancias Fiscalizadas (SUNAT)| `M3: support` | `/(dashboard)/quimica/fiscalizadas` | `/api/v1/sst/controlled-substances` | `sustancias_controladas` | `ControlledSubstanceDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-074** | Métricas de Consumo Eléctrico Estimado | `M4: analytics` | `/(dashboard)/analitica/energia` | `GET /api/v1/analytics/energy-estimate`| `kpi_snapshots` | `EnergyMetricsDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-075** | Alertas de Caducidad de Insumos Químicos | `M3: support` | `/(dashboard)/quimica/caducidades` | `GET /api/v1/reagents/expirations` | `kardex_reactivos` | `ExpirationAlertDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-076** | Reubicación Dinámica de Alumnos en Falla | `M6: academic` | `/(dashboard)/practicas/reubicar-puesto`| `POST /api/v1/academic/seats/reallocate`| `matricula_puestos` | `ReallocateSeatDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-077** | Registro de Huella Digital para Acceso Lab | `M1: identity` | `/(dashboard)/usuarios/biometria` | `POST /api/v1/users/biometrics` | `credenciales_biometricas`| `BiometricEnrollDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-078** | Generación de Acta de Entrega y Recepción | `M2: assets` | `/(dashboard)/activos/actas-entrega` | `POST /api/v1/assets/handover-act` | `actas_entrega_recepcion`| `HandoverActDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-079** | Registro de Guías de Práctica Académica | `M6: academic` | `/(dashboard)/practicas/guias` | `/api/v1/academic/lab-guides` | `guias_practica_lab` | `LabGuideDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-080** | Plan de Contingencia ante Corte Eléctrico | `M3: support` | `/(dashboard)/sst/contingencias` | `GET /api/v1/sst/contingency-plan` | `planes_contingencia` | `ContingencyPlanDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-081** | Control de Pólizas de Seguro de Equipos | `M2: assets` | `/(dashboard)/patrimonio/seguros` | `/api/v1/patrimony/insurance` | `polizas_seguro_activos` | `InsurancePolicyDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-082** | Evaluación de Desempeño de Técnicos OTIC | `M3: support` | `/(dashboard)/soporte/evaluacion-tecnicos`| `GET /api/v1/support/technicians-kpi`| `metricas_soporte` | `TechnicianKpiDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-083** | Reservas de Laboratorio para Investigación| `M6: academic` | `/(dashboard)/investigacion/reservas` | `POST /api/v1/academic/research-bookings`| `reservas_investigacion`| `ResearchBookingDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-084** | Simulacros y Evacuación de Laboratorios | `M3: support` | `/(dashboard)/sst/simulacros` | `POST /api/v1/sst/drills` | `simulacros_sst` | `SafetyDrillDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-085** | Modo Examen sin Conexión a Internet | `M6: academic` | `/(dashboard)/practicas/modo-examen` | `POST /api/v1/academic/exam-mode` | `configuracion_modo_examen`| `ExamModeConfigDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-086** | Catálogo de Donaciones y Proyectos FIDE | `M2: assets` | `/(dashboard)/patrimonio/donaciones` | `/api/v1/assets/donations` | `donaciones_proyectos` | `DonationProjectDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-087** | Resumen Semestral de Operatividad OTIC | `M4: analytics` | `/(dashboard)/analitica/reporte-semestral`| `GET /api/v1/analytics/semester-report`| `kpi_snapshots` | `SemesterReportDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-088** | Análisis Predictivo de Reemplazo Hardware| `M4: analytics` | `/(dashboard)/analitica/reposicion` | `GET /api/v1/analytics/hardware-lifecycle`| `kpi_snapshots` | `LifecycleForecastDto` | `ESTRUCTURA_DEFINIDA` |
| **RF-089** | Certificación Digital de Horas de Lab | `M4: analytics` | `/(dashboard)/calidad/certificados-horas`| `POST /api/v1/analytics/hours-cert` | `certificados_horas_lab` | `LabHoursCertificateDto`| `ESTRUCTURA_DEFINIDA` |
