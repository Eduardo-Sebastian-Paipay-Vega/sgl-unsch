# Evaluación Integral, Consistencia y Detalle de Requisitos Funcionales (RF-001 al RF-089)
### Sistema de Gestión de Activos TI de los Laboratorios de la UNSCH (IS-488)

> **Documento Normativo y Biblia Operativa de Requisitos**  
> **Fuente Oficial Única:** [`docs/fase de rfh/SUPPORT.md`](./SUPPORT.md)  
> **Contrato de Auditoría y Control de Cambios:** [`docs/fase de rfh/REPORTE_AUDITORIA_CONSISTENCIA_RF.md`](./REPORTE_AUDITORIA_CONSISTENCIA_RF.md)  
> **Propuesta de Evolución Inteligente y Diferenciación Estratégica:** [`docs/fase de rfh/PROPUESTA_EVOLUCION_SISTEMA_INTELIGENTE.md`](./PROPUESTA_EVOLUCION_SISTEMA_INTELIGENTE.md)  
> **Especificación Técnica de 10 Capacidades Estratégicas (SGL-ESP-CAP-2026-001):** [`docs/fase de rfh/ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md`](./ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md)  
> **Versión:** 2.3 (Línea Base Canónica Consolidada al 100%: 89 Requisitos Funcionales — Gestión Integral de Laboratorios, Bioseguridad SST, Investigación, Acreditación ICACIT/SUNEDU y Smart Lab IoT)  
> **Modelo Arquitectónico:** Monolito Modular desacoplado con proyección a microservicios si la carga lo justifica (Next.js 15, NestJS, PostgreSQL 16, Redis 7 y RabbitMQ opcional).


---

## 1. Resumen Ejecutivo y Resultados de la Auditoría

Se realizó una evaluación técnica y auditoría exhaustiva sobre los requisitos del sistema, analizando los **40 Requisitos Originales (`RF-001` al `RF-040`)**, las **8 Ampliaciones Operativas (`RF-041` al `RF-048`)**, los **5 Requisitos de Consistencia y Operación In Situ (`RF-049` al `RF-053`)**, los **8 Requisitos de Gestión Académica, Telemetría, Mapas 2D e Instrumental Multidisciplinario (`RF-054` al `RF-061`)**, las **16 Funcionalidades Estratégicas de Disponibilidad y Cumplimiento (`RF-062` al `RF-077`)** y los **12 Requisitos de Operación Universitaria Avanzada (`RF-078` al `RF-089`: Consumibles, Bioseguridad SST, Open Lab Estudiantil, Investigación y Acreditación ICACIT/SUNEDU)**.

### Desglose Verificado de Prioridades
* **RF Originales (001 al 040):** 40 requisitos (desglosados rigurosamente en **30 P0 — Imprescindible**, **8 P1 — Muy Deseable** y **2 P2 — Extensión**). Se rectifica el error documental previo que indicaba "25 P0".
* **Extensiones Operativas Justificadas (041 al 048):** 8 requisitos (RF-041 Carga Masiva Atómica, RF-042 Traslados, RF-043 Bajas, RF-044 Notificaciones, RF-045 Conformidad de Servicio, RF-046 Normalización, RF-047 QR Público Seguro, RF-048 Préstamos).
* **Requisitos de Consistencia y Conciliación (049 al 053):** 5 requisitos (RF-049 Conteo Físico y Conciliación P1, RF-050 Ejecución y Validación Preventiva P0, RF-051 Ciclo de Vida de Usuarios P0, RF-052 Auditoría de Consistencia Solo Lectura P1, RF-053 Estaciones de Trabajo P2 Condicional).
* **Requisitos Académicos, Telemetría e Instrumental Multidisciplinario (054 al 061):** 8 requisitos (RF-054 Matrícula en Puestos P0, RF-055 Asistencia y Bitácora P0, RF-056 Telemetría Automática P0, RF-057 Componentes y Periféricos P1, RF-058 Visualizador 2D Layout en Vivo P0, RF-059 Asistente QR con Fotos P0, RF-060 Tipificación Multidisciplinaria P0, RF-061 Calibración Metrológica P1).
* **Requisitos Estratégicos de Disponibilidad, Inteligencia Operativa y Cumplimiento (062 al 077):** 16 requisitos (RF-062 Reservas P1, RF-063 Lab Readiness P1, RF-064 Pasaporte Digital 360° P1, RF-065 Offline-First IndexedDB P1, RF-066 Garantías y Contratos P1, RF-067 Licencias y Compatibilidad P1, RF-068 Repuestos y Kardex P1, RF-069 Reconciliación MEF Directiva 0006-2021 P0, RF-070 TCO y Renovación P1, RF-071 Matriz de Riesgo Académico P1, RF-072 Detección Explicable de Anomalías P2, RF-073 Base de Conocimientos P1, RF-074 Grafo Topológico P2, RF-075 Metrología ISO 17025 P1, RF-076 Planificación de Alternativas P2, RF-077 Interoperabilidad API mTLS P1).
* **Requisitos Especializados de Laboratorio Universitario (078 al 089):** 12 requisitos (RF-078 Kardex Consumibles e Insumos P0, RF-079 Despacho Insumos por Guía P0, RF-080 Hojas MSDS y EPP por Ley 29783 P0, RF-081 Trazabilidad RESPEL y RAEE P1, RF-082 Inspección Emergencias SST P0, RF-083 Turnos Open Lab Estudiante P1, RF-084 Préstamo Kits con Checklist y Firma P0, RF-085 Bitácora Corridas Alta Gama P1, RF-086 Custodia de Muestras P1, RF-087 Dossier Acreditación ICACIT/SUNEDU P0, RF-088 Encuesta Satisfacción Post-Práctica P1, RF-089 Monitoreo Ambiental Smart Lab IoT P1).
* **Total de Requisitos Funcionales Consolidados:** **89 Requerimientos Canónicos Validados (RF-001 al RF-089)** con 0 errores de linter.


### Correcciones Obligatorias del Contrato (CR-01 a CR-07) Aplicadas
1. **CR-01 (Estados Desacoplados):** Separación estricta entre `condicion_tecnica` (OPERATIVO, EN_FALLA, EN_MANTENIMIENTO), `disponibilidad` (DISPONIBLE, RESERVADO, PRESTADO, EN_TRASLADO) y `situacion_patrimonial` (ACTIVO, BAJA_EN_TRAMITE, DE_BAJA).
2. **CR-02 (Máquina Única de Incidencias e Invariante de Fallo):** Flujo `REGISTRADA -> ASIGNADA -> EN_DIAGNOSTICO -> EN_ATENCION -> RESUELTA -> CERRADA`. Un mantenimiento correctivo `FALLIDO` prohíbe pasar el ticket a resuelto o el activo a operativo.
3. **CR-03 (Traslados y Bajas en Dos/Tres Fases):** Código patrimonial estable; los traslados no mutan custodia hasta aceptación formal; bajas requieren dictamen técnico previo.
4. **CR-04 (Carga Masiva Idempotente):** Endpoint de prevalidación sin mutación + confirmación atómica todo-o-nada.
5. **CR-05 (Seguridad en Ficha QR):** DTO público estrictamente mínimo (sin IPs, series sensibles ni bitácoras privadas).
6. **CR-06 (Auditoría Confiable e Idempotencia):** Eventos vinculados a transacciones confirmadas (cero logs de éxito ante rollbacks).
7. **CR-07 (Contrato Único de Reportes):** Parámetro unificado `formato`, límites de frescura de caché explícitos y comprobación de permisos por ámbito.

---

## 2. Fichas de Evaluación Detallada: RF-001 al RF-040

---

### Módulo 1: Identidad, Seguridad y Estructura Organizacional

#### `RF-001` — Autenticación Centralizada
* **Código:** `RF-001`
* **Nombre:** Inicio y Cierre de Sesión Seguro
* **Proceso:** Autenticación y Control de Sesión
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá autenticar a los usuarios mediante credenciales institucionales (correo y contraseña con hash `Argon2id`/`bcrypt` o token federado), emitiendo tokens JWT de expiración corta firmados con clave asimétrica o secreta segura, almacenados exclusivamente en cookies con directivas `HttpOnly`, `Secure` y `SameSite=Lax/Strict`. El cierre de sesión deberá invalidar la cookie y registrar la revocación en caché distribuida (Redis).
* **Actores:** Administrador General, Responsable de Facultad/Escuela, Responsable de Laboratorio, Técnico de Soporte.
* **Entradas:** `POST /api/v1/auth/login` con payload `{ correo: string, password: string }`.
* **Salidas:** HTTP 200 con cookie de sesión segura, perfil básico `{ id, nombre, correo, roles, ambitos }` o HTTP 401 si las credenciales son inválidas.
* **Reglas de Negocio y Validaciones:**
  * `RN-001.1`: Bloqueo temporal de cuenta tras 5 intentos fallidos consecutivos (protección anti-fuerza bruta vía Redis).
  * `RN-001.2`: Prohibido almacenar tokens o contraseñas en `localStorage` o `sessionStorage`.
* **Evaluación Crítica:** Esencial y bien delimitado. Requiere garantizar que el refresh token (si se implementa) tenga rotación automática.

---

#### `RF-002` — Gestión y Control de Roles (RBAC / ABAC)
* **Código:** `RF-002`
* **Nombre:** Gestión de Roles y Ámbitos de Autorización
* **Proceso:** Control de Acceso Basado en Roles y Ámbito
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá verificar los permisos y el alcance geográfico/organizacional del usuario en cada petición al backend. No bastará con ocultar botones en la interfaz de Next.js; cada endpoint validará el rol (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) y el ámbito asignado (`facultad_id`, `escuela_id`, `laboratorio_id`).
* **Actores:** Todos los roles del sistema.
* **Entradas:** Cabecera de autorización / Cookie con token JWT decodificado en middleware/guards de NestJS.
* **Salidas:** Autorización de acceso o HTTP 403 Forbidden cuando el recurso no pertenece a la jurisdicción del usuario.
* **Reglas de Negocio y Validaciones:**
  * `RN-002.1`: Un responsable del Laboratorio LA18 no puede registrar incidencias ni modificar activos del Laboratorio LA30.
  * `RN-002.2`: El Administrador General posee alcance global sobre toda la universidad.
* **Evaluación Crítica:** Robusto. Se debe cuidar que las consultas a PostgreSQL siempre inyecten el filtro de ámbito (`laboratorio_id IN (...)`).

---

#### `RF-003` — Gestión de Facultades
* **Código:** `RF-003`
* **Nombre:** Registro y Mantenimiento de Facultades
* **Proceso:** Jerarquía Organizacional — Nivel 1
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El administrador del sistema deberá registrar, listar, editar y deshabilitar lógicamente las facultades que componen la UNSCH, definiendo código oficial, nombre institucional y estado activo/inactivo.
* **Actores:** Administrador General.
* **Entradas:** `POST /api/v1/facultades` con payload `{ codigo: string, nombre: string }`.
* **Salidas:** HTTP 201 Created con objeto `{ id: UUID, codigo, nombre, activo: true }`.
* **Reglas de Negocio y Validaciones:**
  * `RN-003.1`: El `codigo` institucional de la facultad debe ser único en toda la universidad.
  * `RN-003.2`: Eliminación lógica (`activo = false`); no se permite borrar físicamente si tiene escuelas asociadas.
* **Evaluación Crítica:** Suficiente para el modelo jerárquico.

---

#### `RF-004` — Gestión de Escuelas Profesionales
* **Código:** `RF-004`
* **Nombre:** Registro de Escuelas Profesionales por Facultad
* **Proceso:** Jerarquía Organizacional — Nivel 2
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar las escuelas profesionales asociadas de forma unívoca a una facultad existente, especificando código de escuela, nombre oficial y estado.
* **Actores:** Administrador General.
* **Entradas:** `POST /api/v1/escuelas` con `{ facultadId: UUID, codigo: string, nombre: string }`.
* **Salidas:** HTTP 201 Created con la escuela vinculada a la facultad.
* **Reglas de Negocio y Validaciones:**
  * `RN-004.1`: Clave foránea obligatoria hacia `facultades`. La facultad debe existir y estar activa.
  * `RN-004.2`: Unicidad del código de escuela profesional.
* **Evaluación Crítica:** Completo y trazable.

---

#### `RF-005` — Gestión de Laboratorios
* **Código:** `RF-005`
* **Nombre:** Registro y Ubicación de Laboratorios
* **Proceso:** Jerarquía Organizacional — Nivel 3
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar los laboratorios adscritos a cada escuela profesional, consignando código institucional (ej. `LA18`, `LA19`, `LA30`), nombre descriptivo, pabellón/piso, capacidad física y estado.
* **Actores:** Administrador General, Coordinador de Escuela.
* **Entradas:** `POST /api/v1/laboratorios` con `{ escuelaId: UUID, codigo: string, nombre: string, ubicacion: string }`.
* **Salidas:** HTTP 201 Created con entidad laboratorio creada.
* **Reglas de Negocio y Validaciones:**
  * `RN-005.1`: Código de laboratorio único a nivel de universidad.
  * `RN-005.2`: Debe almacenar referencia geográfica/física mínima (pabellón, piso, número de aula o bloque).
* **Evaluación Crítica:** Excelente. Es el nodo angular sobre el que se anclan los activos y los responsables.

---

#### `RF-006` — Asignación de Responsables de Laboratorio
* **Código:** `RF-006`
* **Nombre:** Asignación y Revocación de Custodios de Laboratorio
* **Proceso:** Asignación de Roles y Ámbitos de Custodia
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir asignar uno o más usuarios docentes o administrativos como responsables o custodios formales de un laboratorio específico, delimitando su periodo de vigencia.
* **Actores:** Administrador General.
* **Entradas:** `POST /api/v1/laboratorios/{id}/responsables` con `{ usuarioId: UUID, cargo: string, fechaInicio: ISO8601 }`.
* **Salidas:** HTTP 200 OK con confirmación de vinculación y emisión de rol `RESPONSABLE_LAB` para dicho ámbito.
* **Reglas de Negocio y Validaciones:**
  * `RN-006.1`: Un laboratorio puede tener un responsable titular y co-responsables de turno.
  * `RN-006.2`: La revocación de responsabilidad desactiva automáticamente los privilegios de mutación sobre los activos de dicho laboratorio.
* **Evaluación Crítica:** Muy importante para delimitar la responsabilidad legal y patrimonial.

---

### Módulo 2: Gestión de Inventario, Activos TI y Códigos QR

#### `RF-007` — Registro de Activos TI
* **Código:** `RF-007`
* **Nombre:** Alta y Catalogación de Activo Tecnológico
* **Proceso:** Inventario y Catalogación de Activos
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar los activos tecnológicos presentes en cada laboratorio, vinculándolos al laboratorio donde operan físicamente e inicializando su estado operativo.
* **Actores:** Administrador General, Responsable de Laboratorio.
* **Entradas:** `POST /api/v1/activos` con payload completo (código institucional, serie, categoría, marca, modelo, especificaciones, ubicación interna, laboratorioId).
* **Salidas:** HTTP 201 Created con el activo creado y su identificador UUID.
* **Reglas de Negocio y Validaciones:**
  * `RN-007.1`: No se puede registrar un activo en un laboratorio inactivo.
  * `RN-007.2`: El registro inicial de un activo genera automáticamente su primer registro en `historial_activos`.
* **Evaluación Crítica:** Cobertura adecuada.

---

#### `RF-008` — Identificación Única de Activos
* **Código:** `RF-008`
* **Nombre:** Asignación de Identificador Técnico Único (UUID)
* **Proceso:** Identidad y Persistencia Técnica
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** Cada activo registrado deberá contar internamente con un identificador global único universal (UUID v4 o v7) generado por el sistema, inmutable e independiente del código patrimonial.
* **Actores:** Sistema (Automático).
* **Entradas:** Generación interna en la creación del registro.
* **Salidas:** Campo `id: UUID` persistido en la tabla `activos`.
* **Reglas de Negocio y Validaciones:**
  * `RN-008.1`: Inmutabilidad absoluta: el UUID no puede modificarse bajo ninguna circunstancia.
* **Evaluación Crítica:** Cumple con las mejores prácticas de desacoplamiento de claves primarias frente a códigos de negocio.

---

#### `RF-009` — Generación de Código Institucional y Estabilidad Patrimonial
* **Código:** `RF-009`
* **Nombre:** Formateo y Generación de Código Institucional Legible Estable
* **Proceso:** Codificación Patrimonial e Institucional
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá generar y validar un código alfanumérico institucional legible para personas que identifique al activo de forma unívoca y permanente (ej. `UNSCH-PAT-2026-0042` o etiqueta de inventario oficial). Si se emplea una nomenclatura contextual que incluya el laboratorio (ej. `UNSCH-SIS-LA18-PC01`), dicha denominación se tratará como alias de ubicación para evitar que un traslado físico posterior rompa los códigos QR impresos ni fracture la trazabilidad histórica.
* **Actores:** Sistema / Responsable con permiso patrimonial.
* **Entradas:** Generación automática basada en secuencia patrimonial o captura validada de código de placa metálica existente.
* **Salidas:** Código institucional estable en mayúsculas sin caracteres especiales inválidos.
* **Reglas de Negocio y Validaciones:**
  * `RN-009.1`: El código institucional es inmutable tras su alta oficial y estrictamente único en toda la universidad.
  * `RN-009.2`: Un traslado de laboratorio nunca altera el código institucional ni el UUID del activo (Corrección CR-03 / Hallazgo C-04).
* **Evaluación Crítica:** Vital para concordar con las placas de inventario físico y evitar reimpresión forzada de etiquetas ante movimientos entre salas.

---

#### `RF-010` — Generación de Código QR para Ficha Digital
* **Código:** `RF-010`
* **Nombre:** Emisión y Renderizado de Código QR Seguro
* **Proceso:** Movilidad e Identificación Rápida
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá generar dinámicamente una imagen en formato vectorial (SVG) o matricial (PNG) que contenga un código QR. Al ser escaneado con cualquier dispositivo móvil o lector óptico, debe dirigir a la URL de la ficha digital del activo. Si el escaneo se realiza sin credenciales, redirige a la vista pública reducida (RF-047); si se realiza con sesión iniciada, presenta la ficha técnica administrativa completa (RF-015).
* **Actores:** Responsable de Laboratorio, Técnico, Comunidad Universitaria.
* **Entradas:** `GET /api/v1/activos/{id}/qr`.
* **Salidas:** Imagen del código QR y payload con URL de destino y token público opaco.
* **Reglas de Negocio y Validaciones:**
  * `RN-010.1`: **Seguridad estricta:** El código QR **nunca** debe contener credenciales, tokens de acceso ni datos sensibles. Debe contener únicamente una URL con identificador opaco o token público de consulta (Corrección CR-05).
* **Evaluación Crítica:** Requisito insignia del proyecto. Requiere que la URL de destino soporte tanto navegación autenticada como consulta pública controlada.

---

#### `RF-011` — Clasificación por Categorías de Activo
* **Código:** `RF-011`
* **Nombre:** Categorización Taxonómica de Equipamiento TI
* **Proceso:** Clasificación y Estructuración
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá clasificar los activos dentro de categorías estandarizadas: Computadoras de Escritorio, Laptops, Servidores, Monitores, Proyectores Multimedia, Switches, Routers, Access Points, Impresoras/Escáneres, Sistemas UPS/Estabilizadores, Dispositivos IoT/Controladores y Periféricos.
* **Actores:** Responsable de Laboratorio, Administrador.
* **Entradas:** Campo `categoria: Enum` o relación hacia tabla de categorías.
* **Salidas:** Activo clasificado en una categoría válida.
* **Reglas de Negocio y Validaciones:**
  * `RN-011.1`: La lista de categorías base debe mantenerse en catálogo cacheado en Redis.
* **Evaluación Crítica:** Bien definido. Permite filtros homogéneos en reportes.

---

#### `RF-012` — Registro de Características Técnicas y Hardware
* **Código:** `RF-012`
* **Nombre:** Especificaciones Técnicas Detalladas y Serie
* **Proceso:** Ficha Técnica del Activo
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir registrar y actualizar marca, modelo comercial, número de serie del fabricante, observaciones de compra y especificaciones técnicas estructuradas en formato JSONB (procesador, memoria RAM, almacenamiento, tarjeta de red, sistema operativo base).
* **Actores:** Responsable de Laboratorio, Técnico.
* **Entradas:** Campos `marca`, `modelo`, `serie`, `especificaciones: JSONB`, `observaciones`.
* **Salidas:** Ficha técnica completa del equipo.
* **Reglas de Negocio y Validaciones:**
  * `RN-012.1`: Si la categoría requiere número de serie (ej. PC, Laptop, Switch), este debe ser único entre activos de la misma marca/modelo.
* **Evaluación Crítica:** El uso de JSONB para especificaciones permite flexibilidad ante diferentes tipos de activos (una PC tiene RAM y CPU; un Switch tiene cantidad de puertos y ancho de banda).

---

#### `RF-013` — Gestión de Ubicación Física
* **Código:** `RF-013`
* **Nombre:** Posicionamiento Físico y Topológico en el Laboratorio
* **Proceso:** Localización Espacial
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar la ubicación jerárquica (Facultad → Escuela → Laboratorio) y la ubicación interna precisa dentro del laboratorio (ej. "Mesa 3, Posición 12", "Rack de Comunicaciones - Slot 4U").
* **Actores:** Responsable de Laboratorio.
* **Entradas:** `laboratorioId: UUID`, `posicionFisica: string`.
* **Salidas:** Trazabilidad de localización del equipo.
* **Reglas de Negocio y Validaciones:**
  * `RN-013.1`: Todo activo debe pertenecer obligatoriamente a un laboratorio físico registrado.
* **Evaluación Crítica:** Imprescindible para que el técnico de soporte localice de inmediato el equipo ante una falla.

---

#### `RF-014` — Gestión de Estados Desacoplados del Activo
* **Código:** `RF-014`
* **Nombre:** Control de Condición Técnica, Disponibilidad y Situación Patrimonial
* **Proceso:** Ciclo de Vida y Gobernanza del Activo
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá gestionar y transicionar el estado del activo de forma desacoplada en tres ejes independientes (Corrección CR-01):
  1. **Condición Técnica:** `OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO`.
  2. **Disponibilidad Operativa:** `DISPONIBLE`, `RESERVADO`, `PRESTADO`, `EN_TRASLADO`.
  3. **Situación Patrimonial:** `ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA`.
* **Actores:** Sistema (automático ante incidencias), Técnico de soporte, Responsable de Lab, Unidad de Patrimonio.
* **Entradas:** `PATCH /api/v1/activos/{id}/estado` con `{ condicionTecnica?, disponibilidad?, situacionPatrimonial?, motivo, version }`.
* **Salidas:** HTTP 200 OK con estados actualizados y registro en tabla append-only `historial_activos`.
* **Reglas de Negocio y Validaciones:**
  * `RN-014.1`: Un activo con `disponibilidad = PRESTADO` mantiene su condición técnica `OPERATIVO` sin alteración (préstamo no es falla técnica).
  * `RN-014.2`: Un activo con `situacion_patrimonial = DE_BAJA` queda inhabilitado de forma definitiva para nuevos préstamos, traslados o apertura de incidencias.
  * `RN-014.3`: Una incidencia `RESUELTA` no puede marcar la condición técnica como `OPERATIVO` si existen otras incidencias abiertas de severidad crítica/alta sobre el mismo equipo (Corrección CR-01 y CR-02).
* **Evaluación Crítica:** Núcleo de consistencia del sistema que elimina los estados contradictorios entre fallas, custodias y patrimonio. (Ficha canónica v2.0 disponible en `docs/fase de rfh/fichas_rf/RF-014.md`).

---

#### `RF-015` — Consulta de Ficha Digital del Activo
* **Código:** `RF-015`
* **Nombre:** Consulta Detallada de Ficha Técnica y Estado
* **Proceso:** Visualización y Auditoría de Activos
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** Los usuarios autorizados deberán poder consultar la ficha integral de un activo, incluyendo sus datos patrimoniales, especificaciones técnicas, laboratorio actual, responsable asignado, estado operativo y acceso directo a su historial.
* **Actores:** Administrador, Responsable de Laboratorio, Técnico, Usuario de consulta.
* **Entradas:** `GET /api/v1/activos/{id}` o escaneo del código QR.
* **Salidas:** Objeto JSON con toda la ficha técnica, componentes y resumen de incidencias.
* **Reglas de Negocio y Validaciones:**
  * `RN-015.1`: Control de ámbito: solo usuarios con permiso en la escuela/laboratorio pueden ver observaciones privadas o notas internas de compra.
* **Evaluación Crítica:** Es la vista principal que se abre en Next.js tras leer el QR o buscar el equipo.

---

#### `RF-016` — Búsqueda Multicriterio de Activos
* **Código:** `RF-016`
* **Nombre:** Motor de Búsqueda Rápida de Inventario
* **Proceso:** Búsqueda y Navegación
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir la búsqueda instantánea de activos por coincidencia parcial o exacta sobre: código institucional, número de serie, marca, modelo o nombre del laboratorio.
* **Actores:** Todos los usuarios autenticados según su rol.
* **Entradas:** `GET /api/v1/activos?q={termino}&page=1&limit=20`.
* **Salidas:** Lista paginada de activos coincidentes con metadata de paginación (`total`, `page`, `totalPages`).
* **Reglas de Negocio y Validaciones:**
  * `RN-016.1`: Búsqueda optimizada en PostgreSQL mediante índices `B-Tree` en código/serie y operadores `ILIKE` o `Trigram (pg_trgm)`.
* **Evaluación Crítica:** Muy alta usabilidad para encontrar rápidamente una PC entre cientos de registros.

---

#### `RF-017` — Filtrado Avanzado y Segmentado
* **Código:** `RF-017`
* **Nombre:** Filtros Estructurados por Jerarquía y Categoría
* **Proceso:** Segmentación de Inventario
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir filtrar activos combinando simultáneamente: facultad, escuela profesional, laboratorio, categoría de equipo, estado operativo y rango de fechas de adquisición/registro.
* **Actores:** Administrador, Responsables, Auditores.
* **Entradas:** Parámetros de consulta en URL: `facultadId`, `escuelaId`, `laboratorioId`, `categoria`, `estado`.
* **Salidas:** Resultados filtrados en tiempo de respuesta inferior a 500 ms con paginación.
* **Reglas de Negocio y Validaciones:**
  * `RN-017.1`: Los filtros en cascada deben autocompletar dependencias (al elegir una Facultad, el selector de Escuela sólo muestra sus escuelas).
* **Evaluación Crítica:** Esencial para las vistas de auditoría y reportes por laboratorio.

---

### Módulo 3: Gestión de Incidencias, Mantenimientos y Evidencias

#### `RF-018` — Registro de Incidencias Técnicas
* **Código:** `RF-018`
* **Nombre:** Reporte y Apertura de Incidencia sobre Activo
* **Proceso:** Gestión de Fallas y Mesa de Soporte
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir a los responsables de laboratorio o usuarios autorizados registrar una falla asociada a un activo TI específico, describiendo el problema, síntomas observados, nivel de urgencia e impacto.
* **Actores:** Responsable de Laboratorio, Docente/Usuario asignado, Administrador.
* **Entradas:** `POST /api/v1/incidencias` con `{ activoId: UUID, tipo: string, descripcion: string, impacto: Enum, urgencia: Enum }`.
* **Salidas:** HTTP 201 Created con entidad incidencia en estado inicial `REGISTRADA` y código correlativo único.
* **Reglas de Negocio y Validaciones:**
  * `RN-018.1`: No se puede registrar una nueva incidencia si el activo ya tiene una incidencia abierta en estado `EN_ATENCION` con la misma causa (evitar duplicados).
  * `RN-018.2`: Emisión de evento asíncrono a RabbitMQ `incidencia.creada.v1`.
* **Evaluación Crítica:** Es el punto de partida del flujo de soporte técnico.

---

#### `RF-019` — Clasificación por Tipo de Falla
* **Código:** `RF-019`
* **Nombre:** Categorización Técnica de la Incidencia
* **Proceso:** Diagnóstico y Clasificación
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá clasificar las incidencias según su naturaleza: Falla de Hardware (disco, fuente, placa, RAM), Software (SO, drivers, programas corrompidos), Conectividad/Red (cableado, IP, switch), Alimentación Eléctrica/UPS, Periféricos (teclado, mouse, monitor) u Otras.
* **Actores:** Usuario que reporta, Técnico evaluador.
* **Entradas:** Campo `tipo: Enum` validado contra catálogo.
* **Salidas:** Incidencia clasificada.
* **Reglas de Negocio y Validaciones:**
  * `RN-019.1`: El catálogo de fallas debe permitir enriquecimiento para incorporar fallas de dispositivos IoT si se integran.
* **Evaluación Crítica:** Permite generar métricas de confiabilidad por laboratorio (saber si las fallas en LA18 son más de red o de software).

---

#### `RF-020` — Carga y Adjuntos de Evidencias Digitales
* **Código:** `RF-020`
* **Nombre:** Subida Segura de Evidencias Fotográficas o Documentales
* **Proceso:** Respaldo Digital de Fallas y Reparaciones
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** El sistema deberá permitir adjuntar fotografías (JPEG, PNG, WebP) o documentos PDF a una incidencia o acta de mantenimiento, almacenando los archivos en storage privado (S3 o Supabase Storage) y generando URLs firmadas temporales para su visualización.
* **Actores:** Responsable de Laboratorio, Técnico de Soporte.
* **Entradas:** `POST /api/v1/evidencias` (Multipart form-data con archivo binario y metadata: `ownerType: 'INCIDENCIA'|'MANTENIMIENTO'`, `ownerId: UUID`).
* **Salidas:** HTTP 201 con registro de evidencia creada y URL segura con expiración.
* **Reglas de Negocio y Validaciones:**
  * `RN-020.1`: **Prohibido guardar binarios en PostgreSQL.** La base de datos almacena únicamente metadatos (`storage_key`, `mime_type`, `tamaño_bytes`).
  * `RN-020.2`: Validación estricta de tipo MIME y tamaño máximo por archivo (máximo 10 MB por foto, 15 MB por PDF).
* **Evaluación Crítica:** Clave para la transparencia de qué pieza se dañó y cómo quedó reparada.

---

#### `RF-021` — Código Correlativo de Incidencia
* **Código:** `RF-021`
* **Nombre:** Generación de Código Único de Ticket de Incidencia
* **Proceso:** Numeración y Seguimiento
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** Cada incidencia registrada deberá tener un código correlativo legible y único con formato institucional (ej. `INC-2026-000142`), generado de forma atómica para evitar colisiones ante peticiones simultáneas.
* **Actores:** Sistema (Automático).
* **Entradas:** Disparador en creación de incidencia.
* **Salidas:** Código alfanumérico persistido en campo `codigo`.
* **Reglas de Negocio y Validaciones:**
  * `RN-021.1`: Uso de secuencias en PostgreSQL (`CREATE SEQUENCE`) para garantizar correlatividad atómica sin bloqueos en tabla.
* **Evaluación Crítica:** Facilita el seguimiento verbal y en reportes de soporte técnico.

---

#### `RF-022` — Cálculo Automático de Prioridad Operativa
* **Código:** `RF-022`
* **Nombre:** Determinación de Matriz de Prioridad (Impacto vs Urgencia)
* **Proceso:** Triaje y Priorización de Soporte
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá calcular automáticamente la prioridad de la incidencia (`CRITICA`, `ALTA`, `MEDIA`, `BAJA`) cruzando el nivel de impacto (si afecta a un equipo individual, al servidor central del lab o al switch principal) y la urgencia (si hay sesión de clase en curso).
* **Actores:** Sistema (Algoritmo de triaje).
* **Entradas:** Matriz de `impacto` (`ALTO`, `MEDIO`, `BAJO`) x `urgencia` (`ALTA`, `MEDIA`, `BAJA`).
* **Salidas:** Campo `prioridad` calculado en la entidad incidencia.
* **Reglas de Negocio y Validaciones:**
  * `RN-022.1`: Si el activo es de categoría `SERVIDOR`, `SWITCH` o `ROUTER`, la prioridad mínima calculada es `ALTA`.
* **Evaluación Crítica:** Evita que fallas críticas queden rezagadas en la cola de atención de los técnicos.

---

#### `RF-023` — Asignación de Técnico de Soporte
* **Código:** `RF-023`
* **Nombre:** Asignación de Incidencia a Personal Técnico
* **Proceso:** Derivación y Gestión de Cuadrilla Técnica
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El administrador o responsable de laboratorio deberá poder asignar una incidencia abierta a un técnico de soporte habilitado, cambiando el estado de la incidencia a `ASIGNADA` y notificando al técnico.
* **Actores:** Administrador, Responsable de Laboratorio.
* **Entradas:** `PATCH /api/v1/incidencias/{id}/asignacion` con `{ tecnicoId: UUID }`.
* **Salidas:** HTTP 200 OK con incidencia asignada y emisión de evento RabbitMQ `incidencia.asignada.v1`.
* **Reglas de Negocio y Validaciones:**
  * `RN-023.1`: El técnico debe poseer rol `TECNICO` activo en el sistema.
  * `RN-023.2`: Se registra en auditoría el usuario que asignó y la fecha de derivación.
* **Evaluación Crítica:** Permite medir tiempos de respuesta (SLA de asignación).

---

#### `RF-024` — Registro de Diagnóstico Técnico
* **Código:** `RF-024`
* **Nombre:** Diagnóstico Técnico Preliminar y Estimación
* **Proceso:** Evaluación Técnica en Campo
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El técnico asignado deberá registrar formalmente en el sistema el diagnóstico técnico tras inspeccionar el equipo en sala, describiendo la causa raíz de la falla, si requiere repuestos y las acciones a ejecutar. La operación transiciona el ticket formalmente a `EN_DIAGNOSTICO` y, tras la aprobación técnica del plan de acción, transiciona a `EN_ATENCION` (Corrección CR-02 / Hallazgo C-01).
* **Actores:** Técnico de Soporte Asignado, Administrador.
* **Entradas:** `PATCH /api/v1/incidencias/{id}/diagnostico` con `{ diagnostico: string, requiereRepuesto: boolean, tiempoEstimadoHoras: number }`.
* **Salidas:** Diagnóstico persistido y cambio de estado a `EN_DIAGNOSTICO` / `EN_ATENCION`.
* **Reglas de Negocio y Validaciones:**
  * `RN-024.1`: Solo el técnico asignado a la incidencia (o el administrador) tiene permiso para asentar el diagnóstico.
  * `RN-024.2`: El diagnóstico debe registrarse antes de permitir el ingreso de órdenes de mantenimiento correctivo.
* **Evaluación Crítica:** Garantiza que no se cierren fallas sin dejar constancia técnica documentada del problema.

---

#### `RF-025` — Registro de Mantenimiento Correctivo con Invariante de Resultado
* **Código:** `RF-025`
* **Nombre:** Ejecución y Evaluación de Mantenimiento Correctivo
* **Proceso:** Reparación y Restablecimiento del Servicio
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar las labores realizadas para corregir una falla (cambio de pasta térmica, reemplazo de disco, reinstalación de software, ponchado de cable de red), asociándolas a la incidencia que las motivó y evaluando el resultado de la intervención (Corrección CR-02 / Hallazgo C-02):
  * Si `resultado = 'EXITOSO'`: la incidencia pasa a `RESUELTA` (sujeta a conformidad RF-045) y, siempre que no existan otras incidencias críticas abiertas, el activo pasa a condición técnica `OPERATIVO`.
  * Si `resultado = 'FALLIDO'`: el sistema mantiene la incidencia en `EN_ATENCION` y el activo conserva su condición `EN_FALLA` o `EN_MANTENIMIENTO`. Queda **estrictamente prohibido** marcar el activo como operativo o resolver la incidencia tras un mantenimiento fallido.
* **Actores:** Técnico de Soporte Asignado.
* **Entradas:** `POST /api/v1/mantenimientos` con `{ incidenciaId: UUID, activoId: UUID, tipo: 'CORRECTIVO', actividadesRealizadas: string, resultado: 'EXITOSO'|'FALLIDO', observaciones?: string }`.
* **Salidas:** HTTP 201 Created con informe de mantenimiento creado y estados actualizados de acuerdo con el resultado real.
* **Reglas de Negocio y Validaciones:**
  * `RN-025.1`: Transacción atómica en PostgreSQL: se registra el informe de mantenimiento y se actualiza el estado de la incidencia de forma coordinada.
  * `RN-025.2`: Invariante de seguridad: `resultado = 'FALLIDO'` nunca transiciona la incidencia a `RESUELTA` ni el activo a `OPERATIVO`.
* **Evaluación Crítica:** Corrige el defecto bloqueante C-02 detectado en la auditoría. (Ficha canónica v2.0 disponible en `docs/fase de rfh/fichas_rf/RF-025.md`).

---

#### `RF-026` — Programación de Mantenimiento Preventivo
* **Código:** `RF-026`
* **Nombre:** Planificación y Calendario de Mantenimientos Preventivos
* **Proceso:** Mantenimiento Preventivo Planificado
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá permitir programar mantenimientos preventivos para un activo individual o para todo un laboratorio completo (ej. "Limpieza física general y actualización de antivirus en LA18"), fijando fecha programada, periodicidad y tareas a realizar.
* **Actores:** Administrador, Responsable de Laboratorio.
* **Entradas:** `POST /api/v1/mantenimientos/programacion` con `{ laboratorioId: UUID, activoIds?: UUID[], fechaProgramada: ISO8601, periodicidadDias: number, detalleTareas: string }`.
* **Salidas:** Calendario de tareas preventivas registradas.
* **Reglas de Negocio y Validaciones:**
  * `RN-026.1`: Las fechas programadas deben ser posteriores a la fecha actual.
* **Evaluación Crítica:** Pasa del soporte reactivo a la gestión planificada en los laboratorios universitarios. Se complementa operativamente con `RF-050` (Ejecución y Validación Preventiva).

---

#### `RF-027` — Cálculo Automático de Próximo Mantenimiento
* **Código:** `RF-027`
* **Nombre:** Algoritmo de Cálculo de Periodicidad de Mantenimiento
* **Proceso:** Automatización del Calendario de Mantenimiento
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** Tras la ejecución satisfactoria de un mantenimiento preventivo (RF-050), el sistema deberá calcular y persistir automáticamente la fecha del próximo mantenimiento sumando la periodicidad configurada (ej. cada 90 o 180 días según la categoría del equipo).
* **Actores:** Sistema (Automático).
* **Entradas:** Fecha de finalización del mantenimiento + `periodicidadDias` del activo/categoría.
* **Salidas:** Campo `proxima_fecha` actualizado en la tabla `activos`.
* **Reglas de Negocio y Validaciones:**
  * `RN-027.1`: Si un equipo presenta fallas recurrentes, la periodicidad sugerida puede acortarse automáticamente.
  * `RN-027.2`: Un mantenimiento preventivo con resultado FALLIDO no extiende la próxima fecha de mantenimiento (Corrección RF-050).
* **Evaluación Crítica:** Automatiza el seguimiento sin depender de la memoria de los encargados.

---

#### `RF-028` — Alertas de Mantenimientos Próximos y Vencidos
* **Código:** `RF-028`
* **Nombre:** Generador de Alertas de Mantenimiento Preventivo
* **Proceso:** Monitoreo y Notificaciones Preventivas
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** El sistema deberá ejecutar una tarea programada diaria (cron job o worker) que identifique activos cuyo próximo mantenimiento esté próximo a vencer (dentro de 7 días) o que se encuentre vencido, generando alertas en el dashboard y emitiendo el evento `mantenimiento.proximo.v1`.
* **Actores:** Sistema / Worker de RabbitMQ.
* **Entradas:** Consulta diaria sobre `activos.proxima_fecha <= NOW() + INTERVAL '7 days'`.
* **Salidas:** Notificaciones visuales en el dashboard y cola de avisos.
* **Reglas de Negocio y Validaciones:**
  * `RN-028.1`: Idempotencia en la generación de alertas: no generar alertas duplicadas para el mismo activo en el mismo día.
* **Evaluación Crítica:** Esencial para no dejar vencer los periodos de garantía o mantenimiento de las computadoras.

---

#### `RF-029` — Registro y Consumo de Repuestos
* **Código:** `RF-029`
* **Nombre:** Control de Repuestos y Componentes Utilizados
* **Proceso:** Control de Piezas y Materiales
* **Prioridad:** `P2 — Extensión`
* **Descripción:** El técnico de soporte deberá poder registrar los repuestos, insumos o piezas sustituidas durante la atención (ej. "Módulo RAM DDR4 8GB", "Cable UTP Cat6 3m", "Fuente de Poder 500W"), indicando cantidad y número de parte si aplica.
* **Actores:** Técnico de Soporte.
* **Entradas:** Array de `{ item: string, cantidad: number, numeroParte?: string }` dentro del formulario de mantenimiento.
* **Salidas:** Detalle de piezas consumidas en la orden de mantenimiento.
* **Reglas de Negocio y Validaciones:**
  * `RN-029.1`: Registro informativo para control de costos de laboratorio; no requiere un ERP de almacén completo en esta fase.
* **Evaluación Crítica:** Muy útil para saber qué laboratorios consumen más repuestos y justificar presupuestos anuales.

---

#### `RF-030` — Motor Canónico de Transición de Estados de Incidencia
* **Código:** `RF-030`
* **Nombre:** Máquina de Estados Finita Unificada de Incidencias
* **Proceso:** Gobernanza y Control del Flujo de Atención
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema validará de forma estricta el ciclo de vida de cada incidencia contra la máquina de estados canónica única (Corrección CR-02):
  `REGISTRADA` → `ASIGNADA` → `EN_DIAGNOSTICO` → `EN_ATENCION` → `RESUELTA` → `CERRADA`.
  * Estados de excepción: `CANCELADA` (desde estados previos con justificación obligatoria) y reapertura de `RESUELTA` a `EN_ATENCION` ante observación justificada del responsable (RF-045).
* **Actores:** Sistema, Responsable de Lab, Técnico Asignado.
* **Entradas:** `PATCH /api/v1/incidencias/{id}/estado` con `{ nuevoEstado: Enum, motivo?: string, version: number }`.
* **Salidas:** HTTP 200 OK si la transición es legal; HTTP 422 Unprocessable Entity si es inválida; HTTP 409 Conflict si la versión no coincide.
* **Reglas de Negocio y Validaciones:**
  * `RN-030.1`: Queda prohibido el salto directo de `REGISTRADA` a `CERRADA` o `RESUELTA` sin diagnóstico ni atención técnica previa.
  * `RN-030.2`: Para pasar a `RESUELTA` es obligatorio contar con al menos un informe de mantenimiento con resultado `EXITOSO`.
  * `RN-030.3`: Toda cancelación requiere motivo obligatorio documentado.
  * `RN-030.4`: Cada transición genera una entrada inmutable en la tabla de auditoría con actor, fecha, versión y estado previo.
* **Evaluación Crítica:** Garantía de disciplina operativa: centraliza la lógica en una única función de dominio para evitar discrepancias entre controladores. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-030.md`).

---

#### `RF-031` — Historial Clínico Auditable del Activo
* **Código:** `RF-031`
* **Nombre:** Récord Histórico Cronológico del Activo TI
* **Proceso:** Trazabilidad Integral del Activo
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá consolidar y presentar la línea de tiempo completa del activo desde su alta: todas las incidencias sufridas, mantenimientos ejecutados, cambios de responsable, traslados de laboratorio y cambios de estado operativo, garantizando que el historial sea inmutable (append-only).
* **Actores:** Responsable de Laboratorio, Técnico, Auditor, Administrador.
* **Entradas:** `GET /api/v1/activos/{id}/historial`.
* **Salidas:** Cronología ordenada descendentemente con fecha, tipo de evento, responsable y detalle.
* **Reglas de Negocio y Validaciones:**
  * `RN-031.1`: Los registros históricos nunca se eliminan ni modifican, incluso si se cierra o cancela una incidencia.
* **Evaluación Crítica:** Elemento indispensable para sustentar auditorías patrimoniales de SUNEDU o la OTI.

---

#### `RF-032` — Detección Automática de Fallas Recurrentes
* **Código:** `RF-032`
* **Nombre:** Analizador de Frecuencia y Equipos Problemáticos
* **Proceso:** Analítica de Confiabilidad de Equipos
* **Prioridad:** `P2 — Extensión`
* **Descripción:** El sistema deberá analizar las incidencias acumuladas e identificar aquellos activos que presenten 3 o más fallas dentro de un periodo configurable (ej. últimos 60 días), marcándolos visualmente en el inventario como "Equipo con Falla Recurrente" para sugerir baja o mantenimiento integral.
* **Actores:** Sistema (Algoritmo de agregación), Responsable de Laboratorio.
* **Entradas:** Consulta analítica agrupada por `activo_id` en ventana de tiempo.
* **Salidas:** Indicador de recurrencia en la ficha del activo y reporte de equipos críticos.
* **Reglas de Negocio y Validaciones:**
  * `RN-032.1`: Permite al decano o director de escuela justificar el reemplazo patrimonial de computadoras obsoletas.
* **Evaluación Crítica:** Aporta un valor diferencial enorme para la toma de decisiones presupuestales.

---

### Módulo 4: Analítica, Métricas, Reportes y Rendimiento

#### `RF-033` — Dashboard Ejecutivo y Operativo
* **Código:** `RF-033`
* **Nombre:** Panel de Control de Indicadores en Tiempo Real
* **Proceso:** Inteligencia de Negocio y Métricas
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá presentar un panel visual con tarjetas de resumen, gráficos de barras y distribución con los siguientes indicadores clave:
  1. Total de activos registrados vs activos operativos vs en falla.
  2. Incidencias abiertas por estado y por prioridad.
  3. Mantenimientos preventivos del mes (cumplidos vs pendientes vs vencidos).
  4. Distribución de activos e incidencias por Facultad, Escuela y Laboratorio.
* **Actores:** Administrador General, Responsables de Facultad, Responsables de Lab.
* **Entradas:** `GET /api/v1/dashboard/resumen?laboratorioId=...`.
* **Salidas:** Payload JSON agregado con totales y series para gráficos en Next.js.
* **Reglas de Negocio y Validaciones:**
  * `RN-033.1`: Filtrado automático según el ámbito del usuario autenticado (un responsable de lab solo ve las estadísticas de su laboratorio).
  * `RN-033.2`: Respuestas cacheadas en Redis con TTL de 60 segundos o invalidación por eventos.
* **Evaluación Crítica:** Es la pantalla de inicio principal tras el login; debe cargar en menos de 1 segundo.

---

#### `RF-034` — Generación de Reportes Estructurados
* **Código:** `RF-034`
* **Nombre:** Generador de Reportes de Inventario e Incidencias
* **Proceso:** Reportabilidad Oficial
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** El sistema deberá generar reportes detallados y consolidados de: Inventario general de activos por laboratorio, Historial de incidencias por periodo, y Cumplimiento de mantenimientos preventivos.
* **Actores:** Responsable de Laboratorio, Autoridad de Escuela/Facultad, Auditor.
* **Entradas:** `GET /api/v1/reportes/{tipo}?filtros...`.
* **Salidas:** Vista tabular con totales, filtros aplicados y fecha de emisión.
* **Reglas de Negocio y Validaciones:**
  * `RN-034.1`: Los reportes deben incluir membrete institucional de la UNSCH y firma digital/responsable de emisión.
* **Evaluación Crítica:** Cumplimiento directo de los requerimientos de acreditación y supervisión.

---

#### `RF-035` — Exportación de Datos en Formato CSV y Excel
* **Código:** `RF-035`
* **Nombre:** Exportación Tabular a Formatos Estándar (CSV / XLSX)
* **Proceso:** Interoperabilidad y Extracción de Datos
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** Los usuarios autorizados deberán poder descargar cualquier reporte o listado de inventario en archivos formato CSV (UTF-8 con delimitador punto y coma) o Microsoft Excel (.xlsx), manteniendo encabezados claros y tipos de datos numéricos/fechas respetados.
* **Actores:** Usuarios autorizados según ámbito.
* **Entradas:** Petición con cabecera `Accept: text/csv` o query param `?format=xlsx`.
* **Salidas:** Archivo binario para descarga directa con cabecera `Content-Disposition: attachment; filename=...`.
* **Reglas de Negocio y Validaciones:**
  * `RN-035.1`: Si la exportación supera los 1,000 registros, el trabajo se delega como tarea en segundo plano a RabbitMQ para no bloquear el hilo de la API.
* **Evaluación Crítica:** Esencial para cruzar datos con el sistema general de patrimonio de la universidad.

---

#### `RF-036` — Actualización del Dashboard en Tiempo Real
* **Código:** `RF-036`
* **Nombre:** Notificaciones y Actualizaciones Reactivas en Vivo
* **Proceso:** Conectividad Bidireccional en Tiempo Real
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** Las variaciones críticas en el estado del laboratorio (ej. registro de una nueva incidencia crítica, resolución de una falla o alerta de mantenimiento vencido) deberán reflejarse en el dashboard del navegador sin necesidad de que el usuario presione F5 o recargue manualmente la página.
* **Actores:** Navegador de usuarios con sesión activa.
* **Entradas:** Suscripción a canal WebSockets / SSE / Supabase Realtime autenticado.
* **Salidas:** Mensaje JSON de evento que dispara la revalidación reactiva del estado en Next.js.
* **Reglas de Negocio y Validaciones:**
  * `RN-036.1`: **Seguridad en tiempo real:** Los canales deben estar segregados por `laboratorio_id`. Ningún cliente puede escuchar canales ajenos a su ámbito.
* **Evaluación Crítica:** Proporciona una experiencia de usuario de primer nivel y moderna.

---

### Módulo 5: Seguridad Técnica, Robustez, Integridad y Observabilidad

#### `RF-037` — Pistas de Auditoría Inmutables
* **Código:** `RF-037`
* **Nombre:** Registro de Auditoría de Operaciones Críticas
* **Proceso:** Cumplimiento, Trazabilidad y Seguridad
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** El sistema deberá registrar de forma transparente y obligatoria toda operación de creación, actualización o eliminación lógica sobre activos, incidencias, mantenimientos y asignaciones de responsables, almacenando: identificador del usuario, dirección IP, acción, entidad afectada, ID del recurso, fecha UTC y detalle resumido de campos modificados (diff antes/después).
* **Actores:** Sistema (Middleware/Interceptors automáticos).
* **Entradas:** Intercepción de toda petición mutativa (POST, PUT, PATCH, DELETE).
* **Salidas:** Registro persistido en la tabla `auditoria`.
* **Reglas de Negocio y Validaciones:**
  * `RN-037.1`: **Inmutabilidad absoluta:** La tabla de auditoría es estrictamente `append-only`; no existen endpoints ni permisos de edición o borrado en la API para esta tabla.
  * `RN-037.2`: Prohibido almacenar contraseñas, tokens JWT o datos confidenciales en los campos de auditoría.
* **Evaluación Crítica:** Protección legal y técnica fundamental frente a manipulaciones indebidas.

---

#### `RF-038` — Garantía de Idempotencia en Operaciones Sensibles
* **Código:** `RF-038`
* **Nombre:** Mecanismo de Idempotencia Anti-Duplicados
* **Proceso:** Robustez y Tolerancia a Fallos de Red
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** El sistema deberá aceptar una cabecera opcional `Idempotency-Key: <UUID>` en solicitudes de creación de activos, incidencias y registros de mantenimiento. Si la red falla y el cliente reintenta la misma petición con la misma clave, el servidor no creará un registro duplicado, sino que responderá con el resultado original almacenado.
* **Actores:** Clientes de API, Navegador Next.js.
* **Entradas:** Cabecera HTTP `Idempotency-Key` en peticiones POST.
* **Salidas:** Respuesta cacheada original si la clave ya fue procesada, o procesamiento normal si es nueva.
* **Reglas de Negocio y Validaciones:**
  * `RN-038.1`: La clave de idempotencia y su respuesta se conservan en Redis por una ventana de tiempo de 24 horas.
* **Evaluación Crítica:** Resuelve el clásico problema de "darle doble clic al botón guardar" o desconexiones momentáneas en laboratorios universitarios.

---

#### `RF-039` — Control de Concurrencia Optimista
* **Código:** `RF-039`
* **Nombre:** Detección de Modificaciones Concurrentes Incompatibles
* **Proceso:** Consistencia de Datos
* **Prioridad:** `P1 — Muy Deseable`
* **Descripción:** Las tablas mutables principales (`activos`, `incidencias`) deberán incorporar una columna entera `version`. Al actualizar un registro, la sentencia SQL verificará `WHERE id = :id AND version = :versionEnviada`. Si otro usuario modificó el registro milisegundos antes, el sistema abortará la operación y retornará HTTP 409 Conflict.
* **Actores:** Sistema / Base de Datos PostgreSQL.
* **Entradas:** Campo `version` en el payload de actualización o cabecera `If-Match`.
* **Salidas:** HTTP 200 OK con `version = version + 1`, o HTTP 409 Conflict con mensaje explicativo.
* **Reglas de Negocio y Validaciones:**
  * `RN-039.1`: Ante un HTTP 409, el frontend de Next.js advertirá al usuario que los datos cambiaron y recargará la versión más reciente para evitar sobreescrituras ciegas.
* **Evaluación Crítica:** Esencial cuando dos técnicos o un responsable y un técnico intentan actualizar la misma máquina al mismo tiempo.

---

#### `RF-040` — Sondas de Salud de los Servicios (Health Checks)
* **Código:** `RF-040`
* **Nombre:** Endpoints de Diagnóstico Liveness y Readiness
* **Proceso:** Operación, Monitoreo y Orquestación K8s
* **Prioridad:** `P0 — Imprescindible`
* **Descripción:** Cada uno de los microservicios desplegables deberá exponer endpoints estandarizados de verificación de estado:
  * `GET /health/live`: Comprueba que el proceso de Node.js/NestJS esté en ejecución y respondiendo.
  * `GET /health/ready`: Comprueba que las dependencias críticas (conexión a PostgreSQL, Redis y RabbitMQ) estén operativas antes de recibir tráfico.
* **Actores:** Balanceadores de carga, Kubernetes (kubelet), Prometheus, Administrador de infraestructura.
* **Entradas:** Petición HTTP GET sin autenticación obligatoria (restringida a red interna o sondeador).
* **Salidas:** HTTP 200 `{ status: "ok", details: { db: "up", redis: "up", rabbitmq: "up" } }` o HTTP 503 Service Unavailable si alguna dependencia falló.
* **Reglas de Negocio y Validaciones:**
  * `RN-040.1`: Las sondas deben responder en menos de 200 ms y con consumo mínimo de recursos.
* **Evaluación Crítica:** Requisito indispensable para despliegues en Docker Compose y clústeres Kubernetes (k3d).

---

## 3. Identificación de Brechas y Extensiones Funcionales Recomendadas (RF-041 al RF-048)

Tras contrastar los 40 RFs originales con los requerimientos operativos reales de los **Laboratorios de Ingeniería de Sistemas (LA18, LA19, LA20, LA30, LA54 con más de 75 computadoras)**, se han detectado **8 brechas funcionales indispensables**. 

Se propone su formalización como **`RF-041` al `RF-048`**:

```mermaid
flowchart TD
  subgraph Originales["40 RFs del Documento Base (SUPPORT.md)"]
    direction TB
    RF_Base["RF-001 al RF-040<br/>(Identidad, CRUD Activos, QR básico, Incidencias, Mant. Preventivo/Correctivo, Métricas, K8s)"]
  end

  subgraph Extensiones["8 Extensiones Funcionales Propuestas para Operatividad Total"]
    direction TB
    RF_041["RF-041: Carga Masiva (CSV/Excel)"]
    RF_042["RF-042: Traslado entre Labs con Acta Digital"]
    RF_043["RF-043: Baja Patrimonial y Desincorporación"]
    RF_044["RF-044: Notificaciones Automáticas por Email/Push"]
    RF_045["RF-045: Conformidad y Cierre por el Responsable"]
    RF_046["RF-046: Catálogo Normalizado de Marcas/Modelos"]
    RF_047["RF-047: Ficha Pública Segura vía QR (Escaneo Móvil)"]
    RF_048["RF-048: Control de Préstamos Temporales de Equipos"]
  end

  Originales -.->|Resuelven brechas operativas| Extensiones
```

---

### `RF-041` — Carga Masiva de Activos por Lote con Prevalidación (CSV / Excel)
* **Código:** `RF-041`
* **Nombre:** Importación Masiva Idempotente con Prevalidación y Transacción Atómica
* **Proceso:** Migración y Carga de Inventario
* **Prioridad:** `P0 (Operativa)`
* **Justificación de la Brecha:** El `RF-007` solo contempla el registro individual. Cargar manualmente los 75 equipos de los laboratorios de Sistemas tomaría días.
* **Descripción Detallada:** El sistema deberá permitir al Administrador o Responsable subir una plantilla en Excel (.xlsx) o CSV con múltiples activos. Incorporará un flujo en dos pasos (Corrección CR-04):
  1. `POST /api/v1/activos/importar/prevalidar`: analiza el archivo en memoria sin persistir, reportando filas válidas, filas con error sintáctico, duplicados internos y colisiones con la base de datos.
  2. `POST /api/v1/activos/importar/confirmar`: aplica la persistencia bajo política estrictamente **atómica todo-o-nada** mediante hash del lote, garantizando idempotencia ante reintentos.
* **Entradas:** `POST /api/v1/activos/importar/prevalidar` (multipart) y `POST /api/v1/activos/importar/confirmar` con `{ loteHash: string }`.
* **Salidas:** Resumen de importación `{ totalLeidos: number, validos: number, errores: Array<{ fila: number, error: string }> }`.

---

### `RF-042` — Traslado de Activos entre Laboratorios con Transferencia de Custodia
* **Código:** `RF-042`
* **Nombre:** Reubicación Física y Transferencia de Custodia en Dos Fases
* **Proceso:** Gestión de Movimientos Patrimoniales
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** El `RF-013` fija la ubicación física, pero los equipos se mueven entre salas. Se requiere constancia de quién autorizó y quién recibió el equipo.
* **Descripción Detallada:** El sistema gestionará el traslado mediante un flujo en dos fases (Corrección CR-03): `SOLICITADO` → `PENDIENTE_ACEPTACION` → `ACEPTADO/APLICADO` (o `RECHAZADO/CANCELADO`). La custodia y ubicación solo se mutan una única vez cuando el responsable de destino confirma la recepción. Se prohíbe el traslado de activos con situación `DE_BAJA` o activos en `PRESTADO`.
* **Entradas:** `POST /api/v1/activos/traslado/solicitar` con `{ activoIds: UUID[], laboratorioDestinoId: UUID, motivo: string }` y `PATCH /api/v1/activos/traslado/{id}/aceptar`.
* **Salidas:** Acta de traslado registrada y notificación al nuevo custodio.

---

### `RF-043` — Proceso de Baja Patrimonial en Tres Etapas
* **Código:** `RF-043`
* **Nombre:** Gestión de Baja Definitiva de Activo TI
* **Proceso:** Fin del Ciclo de Vida del Activo
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** El `RF-014` menciona el estado `DE_BAJA`, pero un técnico no puede dar baja legal a un bien del Estado sin resolución formal.
* **Descripción Detallada:** El sistema modelará la desincorporación en tres etapas (Corrección CR-03):
  1. `SOLICITUD`: formulada por el responsable de laboratorio.
  2. `REVISION_TECNICA`: dictamen técnico fundado que acredita incosteabilidad o daño irreparable.
  3. `BAJA_AUTORIZADA`: registro del número de resolución rectoral/decanato y pase definitivo a `situacion_patrimonial = DE_BAJA`, bloqueando nuevas operaciones sin borrar el historial.
* **Entradas:** `POST /api/v1/activos/{id}/baja/solicitar`, `POST /api/v1/activos/{id}/baja/autorizar` con `{ resolucionNumero: string, documentoSustentoUrl: string }`.
* **Salidas:** Activo en estado permanente `DE_BAJA` con candado de solo lectura.

---

### `RF-044` — Notificaciones Multicanal de Eventos de Soporte
* **Código:** `RF-044`
* **Nombre:** Despacho de Avisos por Correo Electrónico y Notificaciones Internas
* **Proceso:** Comunicación y Notificaciones
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Si el técnico o docente no están en la aplicación, no reciben aviso de asignaciones o alertas de vencimiento.
* **Descripción Detallada:** El sistema despachará notificaciones automáticas ante: (a) asignación de ticket, (b) cierre de mantenimiento, (c) proximidad de preventivo a 7 días (RF-028) y recordatorio a 3 días. La mensajería operará de forma desacoplada para evitar que la caída de un servidor SMTP aborte transacciones de negocio.
* **Entradas:** Eventos de dominio internos (`incidencia.asignada`, `incidencia.resuelta`, `mantenimiento.proximo`).
* **Salidas:** Registro de notificación interna y envío SMTP institucional cuando esté configurado.

---

### `RF-045` — Conformidad y Validación de Cierre por el Responsable
* **Código:** `RF-045`
* **Nombre:** Recepción Conforme y Visto Bueno del Servicio
* **Proceso:** Control de Calidad del Mantenimiento
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** En `RF-025`, el técnico repara el equipo y la incidencia se marca resuelta. Se requiere verificar que la computadora efectivamente funcione en sala.
* **Descripción Detallada:** Cuando un técnico reporta una incidencia como `RESUELTA`, el sistema habilita al responsable de laboratorio para probar el equipo. El responsable podrá emitir `CONFORME` (transicionando la incidencia a `CERRADA`) o `RECHAZAR CON OBSERVACIONES` (retornando la incidencia a `EN_ATENCION` con registro en auditoría).
* **Entradas:** `PATCH /api/v1/incidencias/{id}/conformidad` con `{ aprobado: boolean, calificacionEstrellas?: number, comentarios: string }`.
* **Salidas:** Incidencia cerrada formalmente o reabierta a atención técnica.

---

### `RF-046` — Estandarización de Catálogos Maestros (Marcas, Modelos y Componentes)
* **Código:** `RF-046`
* **Nombre:** Normalización de Nombres de Hardware y Marcas
* **Proceso:** Gobierno y Calidad de Datos
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** La captura en texto libre fragmenta marcas ("HP", "Hewlett-Packard", "hp"), corrompiendo métricas agrupadas.
* **Descripción Detallada:** El sistema dispondrá de catálogos controlados para marcas, modelos, procesadores y almacenamiento con autocompletado y aliases, evitando registros duplicados y facilitando la agrupación analítica.
* **Entradas:** `GET /api/v1/catalogos/marcas?categoria=COMPUTADORA`.
* **Salidas:** Lista normalizada de marcas y modelos validados.

---

### `RF-047` — Ficha Pública Segura vía QR (Escaneo desde Smartphone)
* **Código:** `RF-047`
* **Nombre:** Vista Pública Controlada con DTO Mínimo y Botón de Reporte
* **Proceso:** Acceso Ciudadano y Móvil sin Exposición de Datos
* **Prioridad:** `P0 (Demo / Operativa)`
* **Justificación de la Brecha:** Si un estudiante o docente escanea el QR sin sesión, la aplicación no debe fallar ni exigir login inmediato para reportar un desperfecto.
* **Descripción Detallada:** Al escanear el QR físico sin sesión, el sistema entrega un DTO público restringido que enseña exclusivamente: identificador visible, categoría, laboratorio público y condición operativa resumida (Corrección CR-05). Se prohíbe exponer direcciones IP, números de serie sensibles o bitácoras internas. Incluye botón para reportar fallas con protección anti-abuso.
* **Entradas:** `GET /api/v1/public/activos/qr/{tokenPublico}`.
* **Salidas:** Interfaz web ligera en Next.js (360px) con DTO público protegido.

---

### `RF-048` — Préstamo Temporal y Asignación de Equipos de Laboratorio
* **Código:** `RF-048`
* **Nombre:** Control de Préstamos para Clases, Tesis e Investigación
* **Proceso:** Control de Salidas Temporales de Equipamiento
* **Prioridad:** `P2 — Extensión`
* **Justificación de la Brecha:** Proyectores, laptops y kits IoT se prestan temporalmente a docentes para clases y sustentaciones.
* **Descripción Detallada:** El sistema registrará el préstamo temporal actualizando el eje `disponibilidad = PRESTADO` del activo, consignando receptor institucional, fecha de salida, fecha compromiso de devolución y estado de recepción física. Al devolver el bien, la disponibilidad retorna a `DISPONIBLE`.
* **Entradas:** `POST /api/v1/prestamos` con `{ activoId: UUID, solicitanteCodigo: string, fechaCompromiso: ISO8601 }` y `PATCH /api/v1/prestamos/{id}/devolucion`.
* **Salidas:** Registro de préstamo activo y alerta ante vencimiento de plazo.

---

### Requerimientos Funcionales Nuevos de Consistencia y Operación In Situ (RF-049 al RF-053)

---

### `RF-049` — Conteo Físico y Conciliación de Inventario por Laboratorio
* **Código:** `RF-049`
* **Nombre:** Jornadas de Verificación Física y Conciliación de Inventario
* **Proceso:** Auditoría In Situ y Conciliación Patrimonial
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** El sistema registra altas y bajas, pero faltaba una funcionalidad para auditar si los equipos siguen físicamente en cada laboratorio.
* **Descripción Detallada:** El sistema permite abrir jornadas de conteo físico por laboratorio, escanear equipos mediante QR o teclado, marcándolos como `VERIFICADO`, `NO_LOCALIZADO` o `DATOS_DIVERGENTES`, generando un acta de conciliación inmutable sin modificar de forma destructiva la ficha maestra. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-049.md`).
* **Entradas:** `POST /api/v1/inventario/jornadas`, `POST /api/v1/inventario/jornadas/{id}/escanear`.
* **Salidas:** Acta de conciliación de inventario con lista de presentes, faltantes y discrepancias.

---

### `RF-050` — Ejecución y Validación de Mantenimiento Preventivo
* **Código:** `RF-050`
* **Nombre:** Registro Formal de Ejecución y Cumplimiento Preventivo
* **Proceso:** Cierre y Validación de Tareas Preventivas
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** `RF-026` agenda, `RF-027` calcula y `RF-028` alerta, pero faltaba la ficha formal que registre la ejecución real del técnico en campo.
* **Descripción Detallada:** Permite al técnico reportar el cumplimiento del checklist de tareas preventivas, registrando fecha real, actividades y resultado (`EXITOSO` o `FALLIDO`). Si es exitoso, actualiza el calendario; si es fallido, no posterga la fecha ni falsifica el cumplimiento. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-050.md`).
* **Entradas:** `POST /api/v1/mantenimientos/preventivos/ejecutar`.
* **Salidas:** Orden preventiva cerrada y próxima fecha calculada.

---

### `RF-051` — Alta, Activación, Suspensión y Recuperación de Acceso de Usuarios
* **Código:** `RF-051`
* **Nombre:** Ciclo de Vida de Cuentas, Roles y Ámbitos de Usuario
* **Proceso:** Administración de Accesos y Seguridad
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** `RF-001/002` validan sesiones y roles, pero faltaba la gestión del ciclo de vida de usuarios, suspensión inmediata y revocación de ámbitos.
* **Descripción Detallada:** Permite al Administrador General crear cuentas institucionales verificadas, asignar roles y ámbitos territoriales, y suspender accesos invalidando de inmediato las sesiones activas en Redis. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-051.md`).
* **Entradas:** `POST /api/v1/usuarios`, `PATCH /api/v1/usuarios/{id}/estado`.
* **Salidas:** Cuenta administrada y revocación de tokens en caché.

---

### `RF-052` — Auditoría de Consistencia Operacional en Solo Lectura (AC-01 al AC-14)
* **Código:** `RF-052`
* **Nombre:** Controles Automatizados de Integridad y Consistencia
* **Proceso:** Diagnóstico de Calidad de Datos
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Prevenir y detectar inconsistencias de inventario, tickets huérfanos o desfases entre dashboard y base de datos antes de auditorías oficiales.
* **Descripción Detallada:** Motor de diagnóstico que evalúa 14 reglas automatizadas (AC-01 a AC-14) en modo estrictamente de solo lectura, reportando IDs afectados y acciones de remediación recomendadas sin alterar registros. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-052.md`).
* **Entradas:** `GET /api/v1/auditoria/consistencia`, `POST /api/v1/auditoria/consistencia/ejecutar`.
* **Salidas:** Reporte diagnóstico con clasificación de severidades (Bloqueante, Alta, Media, Baja).

---

### `RF-053` — Agrupación Lógica de Activos por Estación de Trabajo (CONDICIONAL)
* **Código:** `RF-053`
* **Nombre:** Vinculación de Componentes por Estación de Cómputo
* **Proceso:** Mapeo de Puestos de Laboratorio
* **Prioridad:** `P2 — Extensión (Condicional a Patrimonio)`
* **Justificación de la Brecha:** En laboratorios de Sistemas los técnicos atienden estaciones completas (CPU, monitor, estabilizador), aunque cada bien posea código patrimonial propio.
* **Descripción Detallada:** Permite agrupar lógicamente activos bajo un identificador `estacion_id` manteniendo la identidad y número de serie independiente de cada equipo, facilitando el reemplazo de piezas sin destruir la historia del puesto. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-053.md`).
* **Entradas:** `POST /api/v1/laboratorios/{id}/estaciones`, `PATCH /api/v1/estaciones/{id}/componentes`.
* **Salidas:** Estación configurada y trazabilidad de componentes vinculados.

---

### Requerimientos de Gestión Académica, Telemetría, Mapas 2D e Instrumental Multidisciplinario (RF-054 al RF-061)

---

### `RF-054` — Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio
* **Código:** `RF-054`
* **Nombre:** Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio
* **Proceso:** Matrícula de Laboratorio y Asignación de Puestos
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Asegurar la custodia compartida y saber qué estudiante opera cada equipo en cada franja horaria del semestre.
* **Descripción Detallada:** Permite al Docente o Jefe de Práctica matricular a los estudiantes en un grupo de práctica asociando a cada uno una estación de cómputo o puesto de laboratorio (fijo o rotativo) para el semestre académico. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-054.md`).
* **Entradas:** `POST /api/v1/academico/grupos/{id}/matriculas` con `{ estudiante_codigo, estudiante_nombres, estacion_id, modalidad_puesto }`.
* **Salidas:** HTTP 201 Created con lista de estudiantes matriculados y puestos asignados.

---

### `RF-055` — Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios
* **Código:** `RF-055`
* **Nombre:** Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios
* **Proceso:** Asistencia y Trazabilidad Operativa de Sesiones
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Constancia formal del uso de las máquinas durante las clases prácticas para deslindar responsabilidades ante averías.
* **Descripción Detallada:** Registro de apertura y cierre de sesiones de práctica por el docente, pase de asistencia por estación o carné QR, y asentamiento de la bitácora inmutable de uso en el historial de cada equipo del laboratorio. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-055.md`).
* **Entradas:** `POST /api/v1/academico/sesiones/abrir`, `POST /api/v1/academico/sesiones/cerrar`.
* **Salidas:** Sesión de práctica auditada y bitácora de uso incorporada a la historia del equipo.

---

### `RF-056` — Ingesta Automática de Información Técnica y Telemetría por Computadora
* **Código:** `RF-056`
* **Nombre:** Ingesta Automática de Información Técnica y Telemetría por Computadora
* **Proceso:** Telemetría e Inventario Automatizado de Hardware
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Elimina la digitación manual y detecta sustracción o reemplazo de memoria RAM, procesadores o discos.
* **Descripción Detallada:** Agente o script cliente ligero (Windows/Linux) que recopila automáticamente hardware y software (CPU, RAM, discos, GPU, red, SO y serie de placa madre) y lo remite cifrado al backend, sincronizando la ficha técnica del activo y emitiendo alertas ante discrepancias de componentes. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-056.md`).
* **Entradas:** `POST /api/v1/telemetria/ingesta` con token de máquina y payload de especificaciones.
* **Salidas:** Ficha técnica actualizada y alerta ante retiro o reducción de piezas.

---

### `RF-057` — Gestión Granular de Componentes Internos y Periféricos por Computadora
* **Código:** `RF-057`
* **Nombre:** Gestión Granular de Componentes Internos y Periféricos por Computadora
* **Proceso:** Desglose y Control de Partes de Cómputo
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Permite auditar memorias, discos, fuentes, monitores y teclados por separado sin desarmar el registro patrimonial principal.
* **Descripción Detallada:** Módulo de desglose de partes internas y periféricos vinculados a cada estación de trabajo, controlando números de serie individuales, estados operativos y reemplazos técnicos. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-057.md`).
* **Entradas:** `POST /api/v1/activos/{id}/componentes`, `PATCH /api/v1/activos/{id}/componentes/{comp_id}`.
* **Salidas:** Árbol de componentes actualizado en la ficha del equipo.

---

### `RF-058` — Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios
* **Código:** `RF-058`
* **Nombre:** Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios
* **Proceso:** Layout 2D en Vivo y Mapa de Calor Operativo
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Facilita al docente y técnico ubicar físicamente qué puesto de qué fila tiene problemas de forma visual e inmediata.
* **Descripción Detallada:** Renderizado interactivo en cuadrícula 2D (grid layout) de las mesas, puestos y racks del laboratorio, reflejando en tiempo real con colores el estado operativo (verde: operativo, rojo: en falla, amarillo: preventivo, azul: en sesión académica activa). (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-058.md`).
* **Entradas:** `GET /api/v1/laboratorios/{id}/layout`, `PUT /api/v1/laboratorios/{id}/layout`.
* **Salidas:** Plano interactivo interactuable con selección directa de puestos.

---

### `RF-059` — Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico
* **Código:** `RF-059`
* **Nombre:** Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico
* **Proceso:** Reporte Móvil Asistido de Incidencias
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Evita reportes ambiguos guiando al estudiante a seleccionar síntomas concretos y adjuntar fotografía comprimida de la falla.
* **Descripción Detallada:** Flujo web móvil paso a paso activado tras escanear el QR del equipo, con árbol clasificado de síntomas (pantalla, encendido, red, periférico, software), captura de observaciones y carga de evidencia fotográfica comprimida en el cliente. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-059.md`).
* **Entradas:** `POST /api/v1/public/incidencias/reporte-guiado`.
* **Salidas:** Ticket de incidencia creado en estado REGISTRADA con evidencia multimedia.

---

### `RF-060` — Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios
* **Código:** `RF-060`
* **Nombre:** Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios
* **Proceso:** Parametrización Multidisciplinaria de Laboratorios
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Expande el sistema para soportar laboratorios de química, biología, civil, minas, enfermería, agronomía e investigación.
* **Descripción Detallada:** Configuración de tipologías de sala y esquemas JSONB dinámicos para catalogar instrumentos especializados (microscopios, espectrofotómetros, autoclaves, balanzas analíticas, teodolitos) con atributos técnicos personalizados y validación estricta. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-060.md`).
* **Entradas:** `POST /api/v1/configuracion/tipos-laboratorio`.
* **Salidas:** Catálogo dinámico de activos multidisciplinarios.

---

### `RF-061` — Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados
* **Código:** `RF-061`
* **Nombre:** Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados
* **Proceso:** Metrología, Calibración Oficial y Acreditación
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Cumplir con las exigencias metrológicas de SUNEDU y la norma ISO/IEC 17025 en laboratorios experimentales.
* **Descripción Detallada:** Registro de certificados de calibración metrológica oficial, entidades certificadoras, rangos de incertidumbre, fechas de caducidad y alertas automáticas de instrumentos con calibración vencida. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-061.md`).
* **Entradas:** `POST /api/v1/instrumentos/{id}/calibraciones`.
* **Salidas:** Certificado asentado, estado metrológico vigente y alertas de caducidad.

---

### `RF-062` — Calendario y Reservas de Laboratorios, Equipos e Instrumentos
* **Código:** `RF-062`
* **Nombre:** Calendario y Reservas de Laboratorios, Equipos e Instrumentos
* **Proceso:** Programación y Reserva de Ambientes e Instrumental
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Evita el cruce de horarios entre clases prácticas y proyectos de investigación en el uso de ambientes e instrumental.
* **Descripción Detallada:** Interfaz de calendario para reservar laboratorios completos, computadoras de alto rendimiento o instrumentos, validando disponibilidad y bloqueando solapamientos. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-062.md`).
* **Entradas:** `POST /api/v1/academico/reservas`.
* **Salidas:** Reserva confirmada y bloqueo visual del intervalo en el calendario institucional.

---

### `RF-063` — Verificación de Disponibilidad Previa a Prácticas Académicas
* **Código:** `RF-063`
* **Nombre:** Verificación de Disponibilidad Previa a Prácticas Académicas (Lab Readiness)
* **Proceso:** Auditoría Automatizada Previa de Preparación Didáctica
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Garantiza que las clases prácticas inicien sin interrupciones por máquinas inoperativas o falta de software especializado.
* **Descripción Detallada:** Auditoría automática dos horas antes de cada sesión que verifica operatividad de hardware y software en puestos asignados, calculando el ratio de preparación. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-063.md`).
* **Entradas:** `POST /api/v1/academico/sesiones/{id}/auditar-preparacion`.
* **Salidas:** Dictamen de preparación, porcentaje de cobertura y alerta temprana de déficit al docente.

---

### `RF-064` — Pasaporte Digital Integral de Activos con Historial Multidimensional
* **Código:** `RF-064`
* **Nombre:** Pasaporte Digital Integral de Activos con Historial Multidimensional
* **Proceso:** Vista 360° Integral de Activos
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Centraliza la información patrimonial, técnica, financiera y académica en una consulta accesible por QR.
* **Descripción Detallada:** Expediente unificado accesible mediante código QR con especificaciones, componentes, software, historial de órdenes de mantenimiento, calibraciones metrológicas y alertas de inconsistencias de estado. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-064.md`).
* **Entradas:** `GET /api/v1/activos/{id}/pasaporte-digital`.
* **Salidas:** Radiografía digital 360° del activo y detección de incoherencias operativas.

---

### `RF-065` — Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas
* **Código:** `RF-065`
* **Nombre:** Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas
* **Proceso:** Operación Desconectada y Sincronización en Lote
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Asegura continuidad de escaneo físico en sótanos y depósitos sin señal inalámbrica.
* **Descripción Detallada:** Aplicación PWA móvil que almacena capturas físicas en IndexedDB local y concilia los lotes atómicamente con el servidor central al recuperar conectividad. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-065.md`).
* **Entradas:** `POST /api/v1/inventario/sincronizar-lote-offline`.
* **Salidas:** Lote sincronizado, balance de verificación y resolución de marcas temporales.

---

### `RF-066` — Gestión de Garantías, Proveedores y Contratos de Mantenimiento
* **Código:** `RF-066`
* **Nombre:** Gestión de Garantías, Proveedores y Contratos de Mantenimiento
* **Proceso:** Control de Pólizas, Contratos y Enlace a Proveedores
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Evita gastos institucionales en reparaciones amparadas por garantías de fábrica o contratos vigentes.
* **Descripción Detallada:** Asociación de pólizas de garantía, fechas de cobertura y datos de contacto de proveedores a cada activo, con alertas de expiración y canalización de tickets al servicio oficial. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-066.md`).
* **Entradas:** `POST /api/v1/activos/{id}/garantias`.
* **Salidas:** Cobertura de garantía registrada y alertas preventivas programadas.

---

### `RF-067` — Gestión de Licencias de Software y Matriz de Compatibilidad
* **Código:** `RF-067`
* **Nombre:** Gestión de Licencias de Software y Matriz de Compatibilidad
* **Proceso:** Inventario de Software, Asientos y Cobertura Académica
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Impide infracciones de propiedad intelectual y garantiza programas requeridos para las asignaturas.
* **Descripción Detallada:** Control de inventario de licencias (comerciales, académicas, libres), limitación de asientos contratados por máquina y matriz de compatibilidad por curso. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-067.md`).
* **Entradas:** `POST /api/v1/software/licencias/{id}/asignar`.
* **Salidas:** Asignación de software registrada y balance de asientos libres actualizado.

---

### `RF-068` — Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles
* **Código:** `RF-068`
* **Nombre:** Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles
* **Proceso:** Control de Almacén, Kardex Inmutable y Stock de Seguridad
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Impide paralización de reparaciones por desabastecimiento y erradica pérdidas de insumos.
* **Descripción Detallada:** Kardex inmutable de ingresos y salidas de partes de recambio e insumos, reserva de piezas para órdenes de mantenimiento y alertas por stock mínimo de seguridad. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-068.md`).
* **Entradas:** `POST /api/v1/mantenimiento/repuestos/despacho`.
* **Salidas:** Movimiento de kardex asentado y balance de existencias actualizado.

---

### `RF-069` — Reconciliación Patrimonial Institucional bajo Directiva MEF
* **Código:** `RF-069`
* **Nombre:** Reconciliación Patrimonial Institucional bajo Directiva MEF
* **Proceso:** Fiscalización Patrimonial Oficial bajo Directiva 0006-2021-EF/54.01
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Cumplimiento legal ante la Superintendencia Nacional de Bienes Estatales (SBN) y el MEF en auditorías públicas.
* **Descripción Detallada:** Cruce masivo automatizado entre inventario físico de laboratorios y padrón contable oficial, discriminando conciliados, faltantes y sobrantes en formatos normalizados del MEF. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-069.md`).
* **Entradas:** `POST /api/v1/patrimonio/conciliacion-mef`.
* **Salidas:** Acta oficial de conciliación patrimonial anual con validez para órganos de control.

---

### `RF-070` — Análisis de Costo Total de Propiedad y Planificación de Bajas
* **Código:** `RF-070`
* **Nombre:** Análisis de Costo Total de Propiedad (TCO) y Planificación de Bajas
* **Proceso:** Análisis Económico del Ciclo de Vida y Reposición de Activos
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Sustenta con datos financieros objetivos la renovación de equipos obsoletos o antieconómicos.
* **Descripción Detallada:** Cálculo cuantitativo de TCO (adquisición, depreciación contable, repuestos consumidos y mano de obra técnica), recomendando formalmente la baja cuando el costo de mantenimiento supere el valor residual. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-070.md`).
* **Entradas:** `GET /api/v1/analitica/tco/{id}`.
* **Salidas:** Reporte analítico de TCO y dictamen técnico de recomendación de reposición.

---

### `RF-071` — Matriz de Gestión de Riesgos e Impacto Académico de Fallas
* **Código:** `RF-071`
* **Nombre:** Matriz de Gestión de Riesgos e Impacto Académico de Fallas
* **Proceso:** Evaluación de Riesgo Operativo y Priorización Didáctica
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Asegura que los técnicos atiendan prioritariamente las fallas que amenacen clases masivas o semanas de exámenes.
* **Descripción Detallada:** Reordenamiento dinámico de la cola de soporte ponderando cantidad de estudiantes afectados, cercanía de evaluaciones calificadas y escasez de puestos sustitutos. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-071.md`).
* **Entradas:** `POST /api/v1/analitica/riesgos/evaluar-impacto`.
* **Salidas:** Cola técnica priorizada por riesgo académico y semáforo operativo de laboratorios.

---

### `RF-072` — Detección Explicable de Anomalías Técnicas en Telemetría
* **Código:** `RF-072`
* **Nombre:** Detección Explicable de Anomalías Técnicas en Telemetría
* **Proceso:** Monitoreo Predictivo Basado en Reglas y Telemetría
* **Prioridad:** `P2 — Extensión`
* **Justificación de la Brecha:** Anticipa fallas catastróficas de hardware antes de que interrumpan las sesiones prácticas de los estudiantes.
* **Descripción Detallada:** Reglas explicables sobre telemetría continua para detectar sobrecalentamiento sostenido, degradación de sectores de disco SMART y desvíos de memoria con sugerencias técnicas. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-072.md`).
* **Entradas:** `POST /api/v1/telemetria/analizar-anomalias`.
* **Salidas:** Diagnóstico cuantitativo de anomalía y recomendación técnica preventiva.

---

### `RF-073` — Base de Conocimientos Técnicos y Autoservicio de Diagnóstico
* **Código:** `RF-073`
* **Nombre:** Base de Conocimientos Técnicos y Autoservicio de Diagnóstico
* **Proceso:** Gestión del Conocimiento Técnico y Soporte Guiado
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Estandariza procedimientos y reduce tiempos de atención permitiendo autoservicio en fallas menores.
* **Descripción Detallada:** Repositorio indexado de guías de resolución técnica, procedimientos de configuración y calibración paso a paso, clasificados por efectividad comprobada. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-073.md`).
* **Entradas:** `POST /api/v1/conocimiento/articulos`.
* **Salidas:** Artículos técnicos indexados y buscador clasificado por tasa de éxito.

---

### `RF-074` — Gestión de Configuraciones y Dependencias Topológicas entre Activos
* **Código:** `RF-074`
* **Nombre:** Gestión de Configuraciones y Dependencias Topológicas entre Activos
* **Proceso:** Modelado de Grafo de Infraestructura y Análisis de Impacto
* **Prioridad:** `P2 — Extensión`
* **Justificación de la Brecha:** Permite identificar la causa raíz de fallas masivas asociadas a nodos centrales (UPS, switches, compresores).
* **Descripción Detallada:** Modelado de dependencias como grafo acíclico dirigido (DAG) y cálculo de propagación de indisponibilidad en cascada en el mapa del laboratorio. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-074.md`).
* **Entradas:** `POST /api/v1/topologia/dependencias`.
* **Salidas:** Grafo topológico guardado y cálculo de impacto ante fallas de nodos de infraestructura.

---

### `RF-075` — Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025
* **Código:** `RF-075`
* **Nombre:** Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025
* **Proceso:** Trazabilidad Metrológica Avanzada y Cadena de Custodia
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Respalda la acreditación de laboratorios experimentales ante INACAL e instancias de certificación internacional.
* **Descripción Detallada:** Registro de certificados digitales, patrones de referencia trazables, cálculo de incertidumbre expandida y bloqueo preventivo de instrumental con calibración caducada. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-075.md`).
* **Entradas:** `POST /api/v1/metrologia/certificados`.
* **Salidas:** Expediente metrológico inmutable con hash SHA-256 y etiqueta QR de vigencia.

---

### `RF-076` — Motor de Planificación de Alternativas ante Indisponibilidad Crítica
* **Código:** `RF-076`
* **Nombre:** Motor de Planificación de Alternativas ante Indisponibilidad Crítica
* **Proceso:** Gestión Asistida de Contingencias y Reubicación Académica
* **Prioridad:** `P2 — Extensión`
* **Justificación de la Brecha:** Evita la pérdida de clases prácticas ante contingencias imprevistas de infraestructura o salas inhabilitadas.
* **Descripción Detallada:** Asistente que identifica laboratorios o puestos alternativos compatibles con el software e instrumental requeridos, proponiendo reasignaciones sin conflictos de horario. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-076.md`).
* **Entradas:** `POST /api/v1/academico/contingencias/buscar-alternativas`.
* **Salidas:** Propuesta jerarquizada de laboratorios alternos y reasignación asistida en layout 2D.

---

### `RF-077` — Interoperabilidad e Ingesta con Sistemas Institucionales
* **Código:** `RF-077`
* **Nombre:** Interoperabilidad e Ingesta con Sistemas Institucionales
* **Proceso:** Interoperabilidad Segura y Sincronización de Datos Académicos
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Elimina la doble digitación manual de estudiantes y garantiza cumplimiento del Reglamento de la Ley 29733.
* **Descripción Detallada:** API REST protegida mediante mTLS o JWT institucional para ingesta validada e idempotente de matrículas, docentes y cursos desde los sistemas centrales de la UNSCH. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-077.md`).
* **Entradas:** `POST /api/v1/integracion/academica/sincronizar`.
* **Salidas:** Nóminas de laboratorios sincronizadas y bitácora inmutable de interoperabilidad.

---

### `RF-078` — Kardex, Lotes y Stock Mínimo de Consumibles e Insumos
* **Código:** `RF-078`
* **Nombre:** Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio
* **Proceso:** Control de Inventario de Materiales Fungibles y Reactivos
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Asegura que las prácticas cuenten con insumos físicos y reactivos sin pérdidas por vencimiento o desabastecimiento.
* **Descripción Detallada:** Control de inventario con metodología PEPS/FIFO, trazabilidad de lotes, fecha de caducidad y alertas de punto de reorden. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-078.md`).
* **Entradas:** `POST /api/v1/materiales/kardex/movimiento`.
* **Salidas:** Kardex actualizado, balance de saldos y alertas de stock de seguridad.

---

### `RF-079` — Solicitud, Despacho y Devolución de Insumos por Guía de Práctica
* **Código:** `RF-079`
* **Nombre:** Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica
* **Proceso:** Articulación Académico-Logística de Prácticas de Laboratorio
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Vincula el consumo real de materiales con las guías de práctica de los docentes, controlando mermas y sobrantes.
* **Descripción Detallada:** Cálculo de insumos por aforo, reserva anticipada, despacho por mesa o puesto y conciliación al término de la clase. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-079.md`).
* **Entradas:** `POST /api/v1/academico/sesiones/{id}/despacho-insumos`.
* **Salidas:** Acta digital de entrega de materiales y balance de consumo neto.

---

### `RF-080` — Hojas de Seguridad MSDS y Verificación de EPP por Práctica
* **Código:** `RF-080`
* **Nombre:** Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica
* **Proceso:** Seguridad y Salud en el Trabajo (SST) y Bioseguridad en Laboratorios
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Cumplimiento imperativo de la Ley N.º 29783 y estándares de licenciamiento SUNEDU para protección de vidas.
* **Descripción Detallada:** Visualización de fichas técnicas de seguridad con pictogramas SGA/GHS y checklist obligatorio de porte de EPP antes de iniciar la práctica. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-080.md`).
* **Entradas:** `GET /api/v1/sst/sustancias/{id}/msds`, `POST /api/v1/sst/verificaciones-epp`.
* **Salidas:** Ficha MSDS interactiva y constancia digital de bioseguridad.

---

### `RF-081` — Trazabilidad y Disposición de Residuos Peligrosos (RESPEL y RAEE)
* **Código:** `RF-081`
* **Nombre:** Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE
* **Proceso:** Gestión Ambiental Institucional y Manejo de Desechos Especiales
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Previene contaminación ambiental y sanciones de OEFA/MINAM por disposición inadecuada de químicos y chatarra electrónica.
* **Descripción Detallada:** Libro digital de acopio con pesaje por contenedor rotulado, matriz de incompatibilidad química y emisión de manifiestos oficiales de evacuación. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-081.md`).
* **Entradas:** `POST /api/v1/gestion-ambiental/residuos/registro`.
* **Salidas:** Código de trazabilidad ambiental y manifiesto consolidado de entrega a EO-RS.

---

### `RF-082` — Inspección Periódica de Dispositivos de Emergencia en Laboratorios
* **Código:** `RF-082`
* **Nombre:** Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios
* **Proceso:** Mantenimiento Preventivo y Auditoría de Seguridad Física SST
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Garantiza que extintores, lavaojos, duchas y campanas extractoras operen efectivamente en caso de siniestro.
* **Descripción Detallada:** Rutinas mensuales guiadas para verificación de presión de extintores, caudal de duchas y filtros de campanas con foto de evidencia in situ. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-082.md`).
* **Entradas:** `POST /api/v1/sst/inspecciones-dispositivos`.
* **Salidas:** Acta de inspección de seguridad y órdenes automáticas de recarga o reparación urgente.

---

### `RF-083` — Portal de Autoservicio y Turnos Libres para Estudiantes (Open Lab)
* **Código:** `RF-083`
* **Nombre:** Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab
* **Proceso:** Autoservicio Estudiantil y Optimización de Aforo Libre
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Permite a los alumnos aprovechar máquinas desocupadas para estudio e investigación fuera del horario lectivo.
* **Descripción Detallada:** Mapa interactivo de puestos desocupados en tiempo real, reserva de turnos individuales de hasta dos horas y pase digital con QR. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-083.md`).
* **Entradas:** `POST /api/v1/estudiantes/open-lab/reservar`.
* **Salidas:** Ticket de acceso temporal y actualización de aforo de sala en vivo.

---

### `RF-084` — Préstamo de Kits de Instrumental Menor con Checklist y Firma Táctil
* **Código:** `RF-084`
* **Nombre:** Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital
* **Proceso:** Control de Inventario Menor y Deslinde de Responsabilidad
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Evita la pérdida recurrente de sondas, cables, sensores y accesorios de instrumental electrónico y científico.
* **Descripción Detallada:** Comprobación pormenorizada ítem por ítem en tableta y captura de firma táctil digital de conformidad en entrega y devolución. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-084.md`).
* **Entradas:** `POST /api/v1/prestamos/kits/despacho-checklist`.
* **Salidas:** Acta digital de préstamo con vector de firma y constancia de devolución limpia u observada.

---

### `RF-085` — Bitácora de Uso y Corridas Experimentales en Equipamiento de Alta Gama
* **Código:** `RF-085`
* **Nombre:** Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama
* **Proceso:** Gestión de Investigación Científica y Control de Vida Útil de Emisores
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Controla el desgaste de filamentos, lámparas y columnas en microscopios y cromatógrafos, asociando costos a proyectos FIDE/VRIP.
* **Descripción Detallada:** Registro de horas netas de haz/corrida, parámetros experimentales y proyecto de tesis vinculado, bloqueando el equipo ante vencimiento de ciclo técnico. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-085.md`).
* **Entradas:** `POST /api/v1/investigacion/corridas-experimentales`.
* **Salidas:** Asiento de corrida en bitácora inmutable y contador acumulado de horas de componente crítico.

---

### `RF-086` — Cadena de Custodia y Trazabilidad de Muestras de Ensayo
* **Código:** `RF-086`
* **Nombre:** Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios
* **Proceso:** Trazabilidad de Ensayos según Estándar ISO/IEC 17025
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Asegura la validez pericial y científica de análisis de agua, suelos, minerales y muestras biológicas en la universidad.
* **Descripción Detallada:** Registro de temperatura de ingreso, código de barras resistente a químicos, anaquel o nevera asignada e historial inalterable de transferencias entre analistas. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-086.md`).
* **Entradas:** `POST /api/v1/laboratorios/muestras/custodia`.
* **Salidas:** Registro de custodia con etiqueta de código de barras e historial append-only de traspasos.

---

### `RF-087` — Dossier de Evidencias para Acreditación Universitaria ICACIT y SUNEDU
* **Código:** `RF-087`
* **Nombre:** Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU
* **Proceso:** Analítica de Calidad, Cumplimiento Normativo y Acreditación de Programas
* **Prioridad:** `P0 — Imprescindible`
* **Justificación de la Brecha:** Elimina meses de compilación manual de carpetas para comités evaluadores de ICACIT, ABET y SUNEDU.
* **Descripción Detallada:** Compilación automatizada de ratios alumno/máquina, horas efectivas de laboratorio ejecutadas, actas de mantenimiento y calibraciones con firma digital. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-087.md`).
* **Entradas:** `POST /api/v1/calidad/acreditacion/dossier`.
* **Salidas:** Expediente digital foliado en PDF/Excel con hash criptográfico SHA-256 de todas las actas respaldatorias.

---

### `RF-088` — Encuesta de Calidad y Satisfacción de Infraestructura Post-Práctica
* **Código:** `RF-088`
* **Nombre:** Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica
* **Proceso:** Medición de Percepción de Calidad y Mejora Continua
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Permite detectar tempranamente deficiencias de limpieza, software o fallas intermitentes reportadas por docentes y delegados.
* **Descripción Detallada:** Encuesta breve de tres a cinco preguntas en escala Likert al finalizar la práctica, generando alertas inmediatas si la calificación desciende de tres estrellas. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-088.md`).
* **Entradas:** `POST /api/v1/calidad/encuestas-post-practica`.
* **Salidas:** Índice de satisfacción mensual actualizado y alertas automáticas a jefes de laboratorio.

---

### `RF-089` — Monitoreo de Condiciones Ambientales y Sensores IoT (Smart Lab)
* **Código:** `RF-089`
* **Nombre:** Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios
* **Proceso:** Concentrador Telemétrico Ambiental y Protección Preventiva de Infraestructura
* **Prioridad:** `P1 — Muy Deseable`
* **Justificación de la Brecha:** Protege servidores y equipos analíticos delicados ante fallas de aire acondicionado o picos de temperatura y humedad.
* **Descripción Detallada:** Ingesta telemétrica en tiempo real desde sensores IoT de temperatura, humedad, tensión eléctrica y CO2, visualización en plano 2D y alertas inmediatas ante anomalías. (Ficha canónica v2.0 en `docs/fase de rfh/fichas_rf/RF-089.md`).
* **Entradas:** `POST /api/v1/iot/telemetria-ambiental/ingesta`.
* **Salidas:** Curva térmica y ambiental en tiempo real y despacho de alertas críticas a personal técnico.

---

## 4. Matriz Consolidada de Cobertura y Trazabilidad (RF-001 al RF-089)

| Código | Requerimiento Funcional | Módulo | Prioridad | Endpoints OpenAPI Asociados | Dependencias / Eventos |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **RF-001** | Autenticación Segura | Identidad | P0 | `POST /api/v1/auth/login`, `POST /api/v1/auth/logout` | Redis (revocación) |
| **RF-002** | Control de Roles y Ámbitos | Identidad | P0 | Middleware / Guards NestJS en todos los endpoints | JWT, PostgreSQL |
| **RF-003** | Gestión de Facultades | Jerarquía | P0 | `GET/POST/PATCH /api/v1/facultades` | Tabla `facultades` |
| **RF-004** | Gestión de Escuelas | Jerarquía | P0 | `GET/POST/PATCH /api/v1/escuelas` | `RF-003` |
| **RF-005** | Gestión de Laboratorios | Jerarquía | P0 | `GET/POST/PATCH /api/v1/laboratorios` | `RF-004` |
| **RF-006** | Asignación de Responsables | Jerarquía | P0 | `POST/DELETE /api/v1/laboratorios/{id}/responsables` | `RF-002`, `RF-005` |
| **RF-007** | Registro de Activos TI | Activos | P0 | `POST /api/v1/activos` | `RF-005`, `RF-008` |
| **RF-008** | Identificador UUID Único | Activos | P0 | Clave primaria interna en tabla `activos` | Generador UUID v4/v7 |
| **RF-009** | Código Institucional Estable | Activos | P0 | Campo `codigo` en tabla `activos` | Inmutable / Alias ubicación |
| **RF-010** | Generación de Código QR | Activos | P0 | `GET /api/v1/activos/{id}/qr` | Librería `qrcode` / Token público |
| **RF-011** | Clasificación por Categorías | Activos | P0 | `GET /api/v1/catalogos/categorias` | Redis caché |
| **RF-012** | Especificaciones Técnicas JSONB | Activos | P0 | Campos `marca`, `modelo`, `serie`, `especificaciones` | PostgreSQL JSONB |
| **RF-013** | Ubicación Física Detallada | Activos | P0 | Campo `posicion_fisica` en tabla `activos` | `RF-005` |
| **RF-014** | Estados Desacoplados de Activo | Activos | P0 | `PATCH /api/v1/activos/{id}/estado` | 3 ejes: técnico, disp., patrim. |
| **RF-015** | Consulta de Ficha Digital | Activos | P0 | `GET /api/v1/activos/{id}` | `RF-007`, `RF-012` |
| **RF-016** | Búsqueda Multicriterio | Activos | P0 | `GET /api/v1/activos?q=...` | Índices B-Tree / GIN |
| **RF-017** | Filtrado Avanzado | Activos | P0 | `GET /api/v1/activos?facultadId=&estado=...` | Índices compuestos |
| **RF-018** | Registro de Incidencias | Incidencias | P0 | `POST /api/v1/incidencias` | `incidencia.creada.v1` |
| **RF-019** | Tipo de Falla | Incidencias | P0 | Campo `tipo` en tabla `incidencias` | Catálogo de fallas |
| **RF-020** | Adjuntos de Evidencias | Evidencias | P1 | `POST /api/v1/evidencias` | Storage S3 / Supabase |
| **RF-021** | Código Correlativo Incidencia | Incidencias | P0 | Campo `codigo` (`INC-2026-XXXXX`) | Secuencia PostgreSQL |
| **RF-022** | Prioridad Automática (Triaje) | Incidencias | P0 | Algoritmo impacto x urgencia en backend | Matriz contextual |
| **RF-023** | Asignación de Técnico | Incidencias | P0 | `PATCH /api/v1/incidencias/{id}/asignacion` | `incidencia.asignada.v1` |
| **RF-024** | Registro de Diagnóstico | Soporte | P0 | `PATCH /api/v1/incidencias/{id}/diagnostico` | `EN_DIAGNOSTICO` → `EN_ATENCION` |
| **RF-025** | Mantenimiento Correctivo | Mantenimiento | P0 | `POST /api/v1/mantenimientos` | Invariante resultado exitoso/fallido |
| **RF-026** | Mantenimiento Preventivo | Mantenimiento | P0 | `POST /api/v1/mantenimientos/programacion` | Calendario preventivo |
| **RF-027** | Cálculo Próximo Mantenimiento | Mantenimiento | P1 | Algoritmo tras ejecución satisfactoria | Campo `proxima_fecha` |
| **RF-028** | Alertas de Mant. Vencido | Alertas | P1 | Cron job diario / `mantenimiento.proximo.v1` | Ventana 7 días |
| **RF-029** | Registro de Repuestos | Mantenimiento | P2 | Detalle de piezas en mantenimiento | Tabla `repuestos_utilizados` |
| **RF-030** | Máquina Canónica de Incidencias | Incidencias | P0 | `PATCH /api/v1/incidencias/{id}/estado` | Grafo único y auditado |
| **RF-031** | Historial Auditable de Activo | Auditoría | P0 | `GET /api/v1/activos/{id}/historial` | Tabla append-only |
| **RF-032** | Detección Fallas Recurrentes | Analítica | P2 | Query agrupada por ventana de tiempo | Reporte de confiabilidad |
| **RF-033** | Dashboard en Tiempo Real | Analítica | P0 | `GET /api/v1/dashboard/resumen` | Redis caché (60s) + SSE/WS |
| **RF-034** | Reportes Estructurados | Reportes | P1 | `GET /api/v1/reportes/{tipo}` | Vistas agregadas con ámbito |
| **RF-035** | Exportación CSV y Excel | Reportes | P1 | `GET /api/v1/reportes/exportar?formato=...` | Stream / Proceso asíncrono |
| **RF-036** | Realtime en Frontend | UI / Realtime | P1 | WebSocket / Channels autorizados | Push de eventos de soporte |
| **RF-037** | Pistas de Auditoría | Seguridad | P0 | Interceptor NestJS → Tabla `auditoria` | Vinculado a transacciones |
| **RF-038** | Idempotencia en Peticiones | Resiliencia | P1 | Cabecera HTTP `Idempotency-Key` | Redis durable + huella payload |
| **RF-039** | Concurrencia Optimista | Consistencia | P1 | Columna `version` + HTTP 409 Conflict | Bloqueo optimista |
| **RF-040** | Sondas de Salud (Health Checks) | Infraestructura | P0 | `GET /health/live`, `GET /health/ready` | Dependencias críticas/degradables |
| **RF-041** | Carga Masiva Atómica | Inventario | P0 (Op) | `POST /api/v1/activos/importar/prevalidar` | Prevalidación + Todo-o-nada |
| **RF-042** | Traslado en Dos Fases | Inventario | P1 | `POST /api/v1/activos/traslado/solicitar` | Solicitud y aceptación |
| **RF-043** | Baja Patrimonial en 3 Etapas | Patrimonio | P1 | `POST /api/v1/activos/{id}/baja/autorizar` | Solicitud, dictamen, resolución |
| **RF-044** | Notificaciones Asíncronas | Mensajería | P1 | Consumidor interno / RabbitMQ | Avisos SMTP y en app |
| **RF-045** | Conformidad y Validación | Calidad | P1 | `PATCH /api/v1/incidencias/{id}/conformidad` | Conforme / Observado |
| **RF-046** | Catálogos Normalizados | Gobierno Datos | P1 | `GET /api/v1/catalogos/marcas` | Normalización y aliases |
| **RF-047** | Ficha Pública Móvil Segura | Portal Móvil | P0 (Demo) | `GET /api/v1/public/activos/qr/{token}` | DTO mínimo sin datos internos |
| **RF-048** | Control de Préstamos | Operación | P2 | `POST/GET /api/v1/prestamos` | Ciclo salida / devolución |
| **RF-049** | Conteo Físico y Conciliación | Inventario | P1 | `POST /api/v1/inventario/jornadas` | Escaneo in situ y actas |
| **RF-050** | Ejecución de Mant. Preventivo | Mantenimiento | P0 | `POST /api/v1/mantenimientos/preventivos/ejecutar` | Cierre real de tareas |
| **RF-051** | Gestión de Usuarios y Ámbitos | Seguridad | P0 | `POST /api/v1/usuarios`, `PATCH .../estado` | Revocación inmediata en Redis |
| **RF-052** | Auditoría de Consistencia (AC-01..14) | Calidad | P1 | `POST /api/v1/auditoria/consistencia/ejecutar` | Diagnóstico de solo lectura |
| **RF-053** | Estación de Trabajo (Condicional) | Inventario | P2 (Cond) | `POST /api/v1/laboratorios/{id}/estaciones` | Agrupación sin perder UUID |
| **RF-054** | Matrícula en Puestos de Lab | Académico | P0 | `POST /api/v1/academico/grupos/{id}/matriculas` | Estaciones, grupos de práctica |
| **RF-055** | Asistencia y Bitácora de Sesión | Académico | P0 | `POST /api/v1/academico/sesiones/abrir` | Apertura, cierre y bitácora |
| **RF-056** | Telemetría Automática de Hardware | Telemetría | P0 | `POST /api/v1/telemetria/ingesta` | Agente cliente WMI/sysfs |
| **RF-057** | Componentes Internos y Periféricos | Inventario | P1 | `POST /api/v1/activos/{id}/componentes` | Desglose individual de piezas |
| **RF-058** | Visualizador 2D Layout en Vivo | Visualización | P0 | `GET/PUT /api/v1/laboratorios/{id}/layout` | Mapa de cuadrícula 60 FPS |
| **RF-059** | Asistente QR con Fotos de Avería | Soporte | P0 | `POST /api/v1/public/incidencias/reporte-guiado` | Árbol de síntomas y foto WebP |
| **RF-060** | Tipificación Multidisciplinaria | Configuración | P0 | `POST /api/v1/configuracion/tipos-laboratorio` | Esquemas dinámicos JSONB |
| **RF-061** | Calibración y Metrología Oficial | Metrología | P1 | `POST /api/v1/instrumentos/{id}/calibraciones` | ISO/IEC 17025, INACAL, vigencias |
| **RF-062** | Calendario y Reservas | Académico | P1 | `POST /api/v1/academico/reservas` | `RF-003`, `RF-006`, `RF-054` |
| **RF-063** | Lab Readiness (Disponibilidad Previa) | Académico | P1 | `POST /api/v1/academico/sesiones/{id}/auditar-preparacion` | `RF-054`, `RF-056`, `RF-058` |
| **RF-064** | Pasaporte Digital 360° de Activos | Activos | P1 | `GET /api/v1/activos/{id}/pasaporte-digital` | `RF-010`, `RF-012`, `RF-031` |
| **RF-065** | Modo Móvil Offline-First (IndexedDB) | Inventario | P1 | `POST /api/v1/inventario/sincronizar-lote-offline` | `RF-010`, `RF-049`, `RF-050` |
| **RF-066** | Garantías, Proveedores y Contratos | Patrimonio | P1 | `POST /api/v1/activos/{id}/garantias` | `RF-012`, `RF-018`, `RF-023` |
| **RF-067** | Licencias y Compatibilidad Software | Software | P1 | `POST /api/v1/software/licencias/{id}/asignar` | `RF-012`, `RF-056`, `RF-063` |
| **RF-068** | Repuestos, Kardex y Stock Mínimo | Soporte | P1 | `POST /api/v1/mantenimiento/repuestos/despacho` | `RF-025`, `RF-029`, `RF-057` |
| **RF-069** | Reconciliación MEF Directiva 0006-2021 | Patrimonio | P0 | `POST /api/v1/patrimonio/conciliacion-mef` | `RF-007`, `RF-012`, `RF-049` |
| **RF-070** | TCO y Planificación de Bajas | Analítica | P1 | `GET /api/v1/analitica/tco/{id}` | `RF-025`, `RF-029`, `RF-043` |
| **RF-071** | Matriz de Riesgo e Impacto Académico | Analítica | P1 | `POST /api/v1/analitica/riesgos/evaluar-impacto` | `RF-018`, `RF-022`, `RF-054` |
| **RF-072** | Detección Explicable de Anomalías | Analítica | P2 | `POST /api/v1/telemetria/analizar-anomalias` | `RF-056`, `RF-057`, `RF-071` |
| **RF-073** | Base de Conocimientos y Autoservicio | Soporte | P1 | `POST /api/v1/conocimiento/articulos` | `RF-018`, `RF-024`, `RF-059` |
| **RF-074** | Topología y Dependencias (Grafo DAG) | Infraestructura | P2 | `POST /api/v1/topologia/dependencias` | `RF-013`, `RF-053`, `RF-058` |
| **RF-075** | Metrología Avanzada ISO/IEC 17025 | Metrología | P1 | `POST /api/v1/metrologia/certificados` | `RF-012`, `RF-060`, `RF-061` |
| **RF-076** | Planificación de Alternativas/Contingencia | Académico | P2 | `POST /api/v1/academico/contingencias/buscar-alternativas` | `RF-054`, `RF-058`, `RF-062` |
| **RF-077** | Interoperabilidad Institucional (mTLS) | Integración | P1 | `POST /api/v1/integracion/academica/sincronizar` | `RF-001`, `RF-003`, `RF-051` |
| **RF-078** | Kardex y Stock Mínimo de Consumibles | Materiales | P0 | `POST /api/v1/materiales/kardex/movimiento` | `RF-005`, `RF-051`, `RF-068` |
| **RF-079** | Despacho Insumos por Guía de Práctica | Académico | P0 | `POST /api/v1/academico/sesiones/{id}/despacho-insumos` | `RF-054`, `RF-055`, `RF-078` |
| **RF-080** | Hojas MSDS y Verificación de EPP | Seguridad SST | P0 | `GET /api/v1/sst/sustancias/{id}/msds`, `POST .../epp` | `RF-055`, `RF-060`, Ley 29783 |
| **RF-081** | Trazabilidad Residuos RESPEL y RAEE | Ambiental | P1 | `POST /api/v1/gestion-ambiental/residuos/registro` | `RF-043`, `RF-060`, MINAM |
| **RF-082** | Inspección Dispositivos Emergencia | Soporte SST | P0 | `POST /api/v1/sst/inspecciones-dispositivos` | `RF-018`, `RF-026`, `RF-058` |
| **RF-083** | Turnos Libres Estudiante (Open Lab) | Académico | P1 | `POST /api/v1/estudiantes/open-lab/reservar` | `RF-054`, `RF-062` |
| **RF-084** | Préstamo Kits Checklist y Firma Táctil | Soporte | P0 | `POST /api/v1/prestamos/kits/despacho-checklist` | `RF-048`, `RF-064` |
| **RF-085** | Bitácora Corridas Equipos Alta Gama | Investigación | P1 | `POST /api/v1/investigacion/corridas-experimentales` | `RF-026`, `RF-061`, `RF-064` |
| **RF-086** | Cadena de Custodia Muestras de Ensayo | Instrumental | P1 | `POST /api/v1/laboratorios/muestras/custodia` | `RF-007`, `RF-061`, ISO 17025 |
| **RF-087** | Dossier Acreditación ICACIT y SUNEDU | Calidad | P0 | `POST /api/v1/calidad/acreditacion/dossier` | `RF-034`, `RF-054`, `RF-055` |
| **RF-088** | Encuestas Satisfacción Post-Práctica | Calidad | P1 | `POST /api/v1/calidad/encuestas-post-practica` | `RF-055`, `RF-071` |
| **RF-089** | Monitoreo Ambiental Smart Lab IoT | Telemetría | P1 | `POST /api/v1/iot/telemetria-ambiental/ingesta` | `RF-056`, `RF-058`, `RF-077` |


---

## 5. Dictamen Técnico y Plan de Ejecución por Fases (Fases 0 a 5)

### Corrección del Alcance y Criterio de No Sobreingeniería
El dictamen original planteaba desarrollar "25 requerimientos P0 en una semana" bajo una arquitectura de microservicios distribuidos. La auditoría de consistencia demostró que:
1. El número real de requerimientos P0 originales asciende a **30 P0**, a los cuales se suman **RF-041**, **RF-047**, **RF-050** y **RF-051** (totalizando **34 requerimientos esenciales P0**).
2. Forzar tres microservicios físicos y colas RabbitMQ en etapas iniciales introduce riesgo innecesario de consistencia distribuida. Se recomienda iniciar bajo un **Monolito Modular** en NestJS, separando estrictamente los dominios en módulos desacoplados y migrando a servicios independientes solo ante cuellos de botella comprobados.

### Plan de Fases y Compuertas de Control (Gates)
* **Fase 0 — Auditoría de Realidad (Gate G0):** Contrastar código existente, dependencias y tablas frente a `SUPPORT.md`. Cero cambios de esquema sin inventario previo verificado.
* **Fase 1 — Estabilización del Contrato y Reglas de Negocio (Gate G1):** Formalización de máquinas de estado, DTOs mínimos y resolución de los 28 hallazgos C-01 a C-28.
* **Fase 2 — Integridad del Núcleo Transaccional (Gate G2):** Constraints SQL, control de concurrencia optimista (RF-039), pistas de auditoría append-only (RF-037) y pruebas de regresión negativas.
* **Fase 3 — Operación del Inventario y Soporte Técnico (Gate G3):** Carga masiva atómica (RF-041), ficha pública segura (RF-047), ejecución preventiva verificada (RF-050) y mesa de ayuda con estados unificados (RF-030).
* **Fase 4 — Auditoría Operacional y Experiencia (Gate G4):** Despliegue del motor de diagnóstico AC-01 a AC-14 (RF-052) en solo lectura, conciliación física (RF-049) y reportes consolidados (RF-034/035).
* **Fase 5 — Preproducción, Seguridad y Puesta en Marcha (Gate G5):** Pruebas de restauración de respaldos (RNF-07), auditoría de privacidad y validación UAT en un laboratorio real de la UNSCH antes del pase a producción.

