# Especificación de Pantallas — Módulo: M1 identity

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **4**.

---

## SCR-003 — Inicio de Sesión Institucional (Autenticación y RBAC) (`/login`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/login` · **Grupo:** `auth` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-001
- **Casos de Uso (CU):** CU-AUT-01
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Autenticar a los usuarios del sistema (ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO) emitiendo cookies HttpOnly seguras con tokens JWT y derivando al dashboard correspondiente según el rol.
1. Usuario accede a /login o es redirigido desde una ruta protegida con ?returnUrl=...
2. Ingresa su correo institucional (@unsch.edu.pe) y contraseña.
3. El cliente valida el formato con Zod antes del envío.
4. Al enviar, el backend autentica, fija cookie HttpOnly segura y devuelve datos de sesión y permisos.
5. El frontend redirige al usuario al dashboard operativo (/inicio) o a la ruta solicitada en returnUrl.

### 3. Propuesta de Layout y Componentes
- **Layout:** AuthCardLayout (Tarjeta centrada con fondo borgoña institucional y escudo UNSCH)
- Card de autenticación con sombra suave y borde dorado (PrimeReact Card)
- Campo correo electrónico con ícono pi-envelope (PrimeReact InputText)
- Campo contraseña con visor de caracteres y toggle (PrimeReact Password)
- Botón de inicio de sesión con spinner de carga (PrimeReact Button)
- Mensaje de error inline ante credenciales inválidas (PrimeReact Message)
- Toast global para errores de red o bloqueo de cuenta (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `email` | string | Sí | Email institucional válido terminado en @unsch.edu.pe | formulario |
| `password` | string | Sí | Mínimo 8 caracteres, al menos 1 mayúscula y 1 número | formulario |
| `remember_me` | boolean | No | Booleano opcional | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Botón con estado loading activo y campos deshabilitados durante autenticación
- **Empty:** Campos listos para inserción de credenciales con foco inicial en email
- **Error:** Mensaje de error contextual si hay credenciales inválidas (401) o cuenta inactiva (403)
- **Móvil (<768px):** En móvil la tarjeta ocupa el 92% del ancho de pantalla con padding optimizado para teclado virtual

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** POST /api/v1/identity/auth/login, GET /api/v1/identity/auth/me
- [ ] Almacena tokens de sesión únicamente en cookies HttpOnly SameSite=Strict (cero almacenamiento de JWT en localStorage/sessionStorage).
- [ ] Aplica bloqueo de cuenta o retardo tras 5 intentos fallidos consecutivos (RN-SEG-03).
- [ ] Redirige limpiamente a la ruta indicada en el query param returnUrl tras el login exitoso.
- [ ] Cumple accesibilidad con navegación completa por teclado (Tab, Enter) y etiquetas ARIA.

---

## SCR-004 — Estructura Organizacional (Facultades, Escuelas, Salas y Custodios) (`/organizacion`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/organizacion` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-003, RF-004, RF-005, RF-006
- **Casos de Uso (CU):** CU-ORG-03, CU-ORG-04, CU-ORG-05, CU-ORG-06
- **Roles RBAC:** ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Gestionar la jerarquía física y académica de la UNSCH: registrar facultades, escuelas profesionales, salas de laboratorios/depósitos y asignar formalmente custodios y responsables.
1. Administrador accede a /organizacion y navega entre las pestañas Facultades, Escuelas, Laboratorios y Custodios.
2. Filtra las salas por facultad o escuela profesional adscrita.
3. Hace clic en "+ Nuevo Laboratorio" para abrir el modal de registro de ambientes.
4. Selecciona el tipo de ambiente (LABORATORIO o DEPOSITO); si es depósito, los puestos se bloquean en 0.
5. Guarda el registro y visualiza la tabla actualizada con notificación Toast.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Tabs superiores y tabla con scroll)
- Pestañas de navegación por nivel jerárquico (PrimeReact TabView, TabPanel)
- Toolbar de acciones con botones de creación y búsqueda (PrimeReact Toolbar, Button, InputText)
- Tabla de ambientes con ordenamiento y paginador (PrimeReact DataTable, Column)
- Modal de creación/edición de ambiente o custodio (PrimeReact Dialog, Dropdown, InputNumber, RadioButton)
- Diálogo de confirmación para bajas o reasignaciones (PrimeReact ConfirmDialog)
- Notificaciones toast flotantes (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_sala` | string | Sí | Alfanumérico mayúsculas ^[A-Z0-9-]{3,10}$ | formulario |
| `nombre` | string | Sí | Texto 3-100 caracteres | formulario |
| `escuela_id` | uuid | Sí | UUID válido de escuela existente | formulario |
| `pabellon` | string | Sí | Texto máx 50 caracteres | formulario |
| `tipo_ambiente` | enum | Sí | LABORATORIO | DEPOSITO | formulario |
| `capacidad_puestos` | number | Sí | Entero >= 0 (0 obligatorio si es DEPOSITO) | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 5 filas y 6 columnas simuladas
- **Empty:** Empty State contextual con botón para registrar la primera entidad de la pestaña activa
- **Error:** Mensaje de error con opción de recargar datos si falla el endpoint
- **Móvil (<768px):** En móvil apila los controles del toolbar y permite scroll horizontal en la tabla sin truncar datos

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/identity/organization/faculties, GET /api/v1/identity/organization/schools, GET /api/v1/identity/organization/laboratories, POST /api/v1/identity/organization/laboratories, PATCH /api/v1/identity/organization/laboratories/:id
- [ ] Restringido estrictamente al rol ADMIN; otros roles reciben 403 sin cierre de sesión.
- [ ] Valida que si tipo_ambiente es DEPOSITO, la capacidad de puestos sea estrictamente 0 (RN-ORG-09).
- [ ] Las mutaciones envían cabecera If-Match con la versión de entidad para evitar sobreescritura concurrente.
- [ ] Tabla mantiene vista fija con scroll vertical únicamente en el cuerpo de datos.

---

## SCR-005 — Gestión de Usuarios, Roles y Ámbitos Territoriales (`/usuarios`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/usuarios` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-051, RF-002
- **Casos de Uso (CU):** CU-SEG-51, CU-AUT-02
- **Roles RBAC:** ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Administrar el ciclo de vida de los operadores del sistema: alta de usuarios, asignación de los 4 roles del catálogo cerrado (ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO) y delimitación de su ámbito territorial (facultad o salas asignadas).
1. Administrador accede a /usuarios para visualizar el personal técnico y responsable habilitado.
2. Filtra por rol o estado de cuenta (ACTIVO / INACTIVO).
3. Presiona "+ Nuevo Usuario" para desplegar el modal de creación.
4. Ingresa DNI, nombres, apellidos, correo institucional y selecciona el rol.
5. Si el rol es RESPONSABLE_FACULTAD o RESPONSABLE_LAB, se activa el selector multiselect para vincular las salas correspondientes.
6. Guarda y el sistema envía correo con enlace seguro de activación de cuenta.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Filtros superiores y DataTable central)
- Barra de herramientas con filtros de rol, búsqueda por DNI/nombre y botón nuevo (PrimeReact Toolbar, Dropdown, InputText, Button)
- Tabla de usuarios con estado en badge y chips de salas asignadas (PrimeReact DataTable, Column, Tag, Chip)
- Diálogo de alta/edición de usuario (PrimeReact Dialog, MultiSelect, Dropdown, InputText)
- Diálogo de reseteo de credenciales y revocación de acceso (PrimeReact ConfirmDialog)
- Toast de confirmación (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `dni` | string | Sí | 8 dígitos numéricos exactos | formulario |
| `nombres` | string | Sí | Texto 2-60 caracteres | formulario |
| `apellidos` | string | Sí | Texto 2-60 caracteres | formulario |
| `email` | string | Sí | Email institucional @unsch.edu.pe | formulario |
| `rol` | enum | Sí | ADMIN | RESPONSABLE_FACULTAD | RESPONSABLE_LAB | TECNICO | formulario |
| `laboratorios_asignados` | array | No | Array de UUIDs de laboratorios | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 6 filas
- **Empty:** Empty State: "No se encontraron usuarios registrados con los filtros aplicados"
- **Error:** ErrorState con traceId si no se puede conectar con el servicio de identidad
- **Móvil (<768px):** En móvil colapsa las columnas secundarias y permite ver el detalle de asignaciones en un Drawer lateral

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/identity/users, POST /api/v1/identity/users, PATCH /api/v1/identity/users/:id, POST /api/v1/identity/users/:id/reset-password
- [ ] Permite únicamente seleccionar uno de los 4 roles del catálogo cerrado oficial (RN-SEG-24).
- [ ] Impide la auto-eliminación o desactivación de la cuenta propia del ADMIN en sesión.
- [ ] Genera registro de auditoría inmutable en M5 con cada cambio de rol o estado de cuenta.
- [ ] Valida que el DNI no esté duplicado en el sistema.

---

## SCR-006 — Directorio y Catálogo de Laboratorios y Salas Especializadas (`/laboratorios`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/laboratorios` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-005
- **Casos de Uso (CU):** CU-ORG-05
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Visualizar el directorio operativo de salas de cómputo y laboratorios especializados, consultar aforos, responsables de custodia actuales, ubicación física y acceder directamente a su inventario o mapa.
1. Usuario accede a /laboratorios observando las salas según su ámbito territorial asignado.
2. Aplica filtros por facultad, tipo de ambiente o estado operativo.
3. Selecciona una sala para ver la tarjeta detallada con aforo, equipamiento y responsable.
4. Accede a accesos directos: "Ver Activos", "Ver Mapa 2D" o "Ver Estaciones de Trabajo".

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Grilla de tarjetas o tabla conmutables)
- Selector de vista Grilla / Tabla (PrimeReact SelectButton)
- Filtros por Facultad y Escuela Profesional (PrimeReact Dropdown, InputText)
- Tarjetas de laboratorio con indicadores de puestos y activos (PrimeReact Card, ProgressBar, Tag)
- Tabla alternativa para auditoría rápida (PrimeReact DataTable, Column)
- Botones de acción rápida hacia mapa y puestos (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `facultad_id` | uuid | No | UUID opcional de facultad | filtro |
| `tipo_ambiente` | enum | No | TODOS | LABORATORIO | DEPOSITO | filtro |
| `busqueda` | string | No | Texto libre | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Cards con 6 tarjetas placeholder
- **Empty:** Empty State: "No tienes laboratorios asignados bajo tu ámbito"
- **Error:** ErrorScreen con opción de reintento si falla la carga del catálogo
- **Móvil (<768px):** Grilla se adapta a 1 columna en móvil, 2 en tablet y 3-4 en pantallas grandes

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/identity/organization/laboratories, GET /api/v1/identity/organization/laboratories/:id/summary
- [ ] Filtra los datos según el ámbito del rol: RESPONSABLE_FACULTAD ve solo su facultad; RESPONSABLE_LAB solo sus salas.
- [ ] Muestra claramente la distinción entre depósitos (0 puestos) y laboratorios académicos.
- [ ] Navegación directa a /laboratorios/[id]/mapa y /laboratorios/[id]/estaciones.

---
