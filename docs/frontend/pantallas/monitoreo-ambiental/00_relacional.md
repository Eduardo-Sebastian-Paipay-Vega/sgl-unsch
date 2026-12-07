# 00. Documentación Relacional — SCR-030: Monitoreo Ambiental IoT (Temperatura, Humedad, Energía)

> Fuente única de trazabilidad de la pantalla `/monitoreo-ambiental` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-030` |
| **Nombre funcional** | Monitoreo Ambiental IoT (Temperatura, Humedad, Energía) |
| **Ruta URL** | `/monitoreo-ambiental` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-089` |
| **Casos de Uso (CU)** | `CU-ANA-89` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (filtrado territorial según `ambitos_usuario`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Tablero de telemetría de sensores IoT instalados en centros de datos, cuartos de servidores y laboratorios especializados: monitoreo de temperatura ambiente (°C), humedad relativa (% RH), presencia de humo y consumo eléctrico, con alertas automáticas ante superación de umbrales críticos (ej. `> 24 °C` en salas de servidores).
1. Usuario accede a `/monitoreo-ambiental` y selecciona un laboratorio equipado con sensores (`laboratorio_id`).
2. Observa las lecturas actuales de temperatura, humedad y energía mediante medidores circulares (`Knob`) con umbrales visuales.
3. Revisa la serie temporal de las últimas 24 horas para identificar picos térmicos o fallas de climatización.
4. Inspecciona la tabla de alertas ambientales registradas y su estado de atención.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`, `003`):**
  - `laboratorios` (`id`, `codigo_sala`, `nombre_lab`, `tipo_laboratorio`, `esta_activo`)
  - `telemetria_lecturas` (`id`, `activo_id`, `laboratorio_id`, `bios_serial`, `hardware_specs`, `red_specs`, `recibido_en` — telemetría base en `003_activos.sql`; tabla dedicada de sensores ambientales IoT pendiente de migración en R2)
  - `eventos_dominio` (`id`, `entidad`, `entidad_id`, `tipo_evento`, `datos`, `ocurrido_en`)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `POST /api/v1/iot/telemetria-ambiental/ingesta` (`RF-089`, `PLANNED`, ingesta de lecturas desde `CL_IOT` con `token-de-maquina`).
  - *(Consultas frontend-first previstas en `m4-analytics.md`: `GET /api/v1/analytics/iot/readings/:labId` y `GET /api/v1/analytics/iot/alerts`, pendientes de registro en `routes-map.json`).*

## 4. Límites Out-of-Scope
- No permitir control remoto de actuadores HVAC o corte eléctrico desde la interfaz web (solo monitoreo y alerta).
- No exponer credenciales ni tokens de ingesta de gateway IoT en el frontend.
