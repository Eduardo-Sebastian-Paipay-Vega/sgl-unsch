# Carga inicial de la prueba piloto (P6 · D-01 y D-02)

Procedimiento para dejar la base con estructura organizacional, activos y usuarios piloto. Cubre
`produccion-errores-y-mejoras.md` §4 (D-01, D-02) y el bloque P6 de `PENDIENTES_PLANES_DE_IMPLEMENTACION.md`.

> **Regla:** ensayar siempre primero en local o staging. Nada de esto se ejecuta contra la base de
> producción sin que el líder lo autorice. Nunca copiar contraseñas ni `DATABASE_URL` a chats, commits o documentos.

## 0. Qué hay y dónde

| Pieza | Archivo |
|---|---|
| Plantillas CSV (con filas de **ejemplo ficticias**) | [`plantillas-piloto/`](plantillas-piloto/) |
| Cargador de estructura, usuarios y artículos (ensayo por defecto) | `scripts/cargar-piloto.mjs` |
| Verificador previo del CSV de activos | `scripts/validar-activos-csv.mjs` |
| CSV de ejemplo válidos y defectuosos para probar Importar Lote | [`ejemplos-importar-lote/`](ejemplos-importar-lote/) |
| Semilla revisable de artículos y su cargador | `database/seeds/conocimiento/articulos_piloto.json`, `scripts/cargar-articulos-conocimiento.mjs` |
| Pruebas automáticas de los cargadores (sin base real) | `pnpm test:piloto` (`scripts/test-piloto.mjs`) |
| Artículos de conocimiento a cargar primero y su plantilla | [`base-conocimientos-piloto.md`](base-conocimientos-piloto.md) |
| Datos de ejemplo para local/pruebas (ya existían) | `database/seeds/02_datos_demo.sql` vía `pnpm db:seed` |

Orden de carga: **facultades → escuelas → laboratorios → usuarios → activos → artículos**. El orden importa
porque cada paso referencia al anterior (RF-003, RF-004, RF-005, RF-006, RF-041, RF-073).

## 1. Facultades, escuelas y laboratorios (RF-003/004/005)

Las 9 facultades oficiales ya las crea `database/seeds/01_catalogo_institucional.sql`; normalmente solo faltan
escuelas y laboratorios.

**Camino A — pantalla (recomendado para pocos registros):** como `ADMIN`, menú **Organización**
(`/organizacion`, API `POST /facultades`, `/escuelas`, `/laboratorios`).

**Camino B — plantillas + cargador (muchos registros o repetible):**

1. Copie `docs/deployment/plantillas-piloto/` a una carpeta de trabajo **fuera del repositorio** y edite
   `escuelas.csv` y `laboratorios.csv` (borre las filas de ejemplo; las líneas que empiezan con `#` se ignoran).
   - `laboratorios.csv`: `tipo_ambiente` = `LABORATORIO` | `DEPOSITO`; `tipo_laboratorio` = `COMPUTO` | `BIOMEDICO` | `QUIMICA` | `FISICA` | `CIVIL`;
     `codigo_sala` único (ej. `LAB-IS-01`); `capacidad_puestos` entero ≥ 0 (0 para depósitos).
2. **Ensayo** (valida contra la base y revierte todo):
   ```powershell
   node --env-file=.env scripts/cargar-piloto.mjs --dir C:\ruta\trabajo-piloto
   ```
3. Si el resumen es el esperado, aplique: añada `--apply`. Para una base remota (staging/producción) exige además
   `--permitir-remoto` y autorización expresa.

El cargador es idempotente (no duplica ni pisa registros existentes) y se niega a ejecutar contra un
`DATABASE_URL` no local sin `--permitir-remoto`.

## 2. Usuarios piloto (D-02)

Roles permitidos para el piloto, del **catálogo cerrado** (`AGENTS.md`, RN-SEG-24): `RESPONSABLE_FACULTAD`,
`RESPONSABLE_LAB`, `TECNICO` (más `ADMIN`, que ya existe). `DOCENTE` y `ESTUDIANTE` se crean solos por
auto-registro `@unsch.edu.pe`. No se crean roles nuevos.

Reglas de ámbito que exige la API (`identity.policies.ts`): `RESPONSABLE_FACULTAD` necesita ≥ 1 facultad;
`RESPONSABLE_LAB` y `TECNICO` necesitan ≥ 1 laboratorio. Cada entrada de ámbito apunta a una sola unidad.

**Camino A — pantalla:** `ADMIN` → **Usuarios y Roles** (`POST /usuarios`: correo, contraseña ≥ 8, nombre,
rol, ámbitos). Luego, para cada `RESPONSABLE_LAB`, designe custodio en el laboratorio
(`POST /laboratorios/:id/responsables`, exige documento de designación, RF-006).

**Camino B — `usuarios_piloto.csv` + cargador** (mismo comando de la sección 1):

| Columna | Notas |
|---|---|
| `email` | `@unsch.edu.pe`, único |
| `nombre_completo`, `dni`, `codigo_universitario` | `dni` opcional; no usar datos reales en pruebas |
| `rol` | uno de los tres roles piloto |
| `facultad_codigos` | solo `RESPONSABLE_FACULTAD`; varios con `\|` |
| `laboratorio_codigos` | `RESPONSABLE_LAB` / `TECNICO`; varios con `\|` |
| `documento_designacion` | solo `RESPONSABLE_LAB`; crea la designación de custodio (el primero queda como principal) |

Con `--apply` genera una **contraseña temporal aleatoria** por usuario nuevo y la escribe en
`credenciales-piloto-AAAA-MM-DD.csv` (ignorado por Git; use `--salida` para otra ruta). Entréguela por un canal
seguro, bórrela después y pida cambiar la contraseña en el primer ingreso. El script nunca la imprime.

Verificación: iniciar sesión con cada usuario y comprobar que el menú coincide con
[`matriz-rol-operacion.md`](../requirements/matriz-rol-operacion.md) y que solo ve sus laboratorios.

## 3. Activos con «Importar Lote» (RF-041)

Quién: `ADMIN` o `RESPONSABLE_LAB` (dentro de su ámbito). Pantalla: **Activos TI → Importar Lote** (`/activos/importar`).

**Formato real** (lo que parsea el asistente web, `assets.adapter.ts`): archivo **`.csv` UTF-8** (el `.xlsx` está
diferido y se rechaza), ≤ 15 MB, separador `,` o `;`, cabecera obligatoria. Mayúsculas/minúsculas y `_` de las
cabeceras se ignoran. El laboratorio destino se elige en el paso 1 (un archivo = un laboratorio).

| Columna | Obligatoria | Regla |
|---|---|---|
| `codigoInstitucional` | sí | `^[A-Z0-9][A-Z0-9-]{2,49}$`, único; se pasa a mayúsculas |
| `categoria` | sí | catálogo `categorias_activo`: `COMPUTADORA, LAPTOP, SERVIDOR, MONITOR, PROYECTOR, SWITCH, ROUTER, ACCESS_POINT, IMPRESORA, UPS, IOT, PERIFERICO` |
| `marca`, `modelo` | sí | texto |
| `numeroSerie` | no | único; `S/N`, `N/A`, `SN`, `NA`, `-` se toman como vacío |
| `codigoPatrimonialSbn` | no | exactamente 12 dígitos, único (RF-069) |
| `posicionFisica` | no | texto (ej. «Mesa 1») |
| `fechaAdquisicion` | no | `AAAA-MM-DD` |

El estado inicial de cada activo es el por defecto (`OPERATIVO`, `DISPONIBLE`, `ACTIVO`; `modelos-estado.md`).
**No** incluya comentarios `#` en este CSV (el asistente web no los ignora; sí lo hace el cargador de las otras plantillas).

**Procedimiento:**

1. Parta de `plantillas-piloto/activos_importar_lote.csv` (o del botón *Descargar plantilla*, que hoy trae solo 6
   columnas: sin SBN ni fecha, pero el asistente acepta las 8).
2. **Verifique antes de subir** (mismos códigos de error que el servidor):
   ```powershell
   node scripts/validar-activos-csv.mjs C:\ruta\activos-lab-is-01.csv
   ```
   Para ensayar la pantalla sin datos reales use [`ejemplos-importar-lote/`](ejemplos-importar-lote/):
   `activos_validos.csv` y `activos_validos_punto_y_coma.csv` deben prevalidar sin errores;
   `activos_defectuosos.csv` debe responder 422 con los 10 errores listados en `activos_defectuosos.esperado.json`
   (fila, columna y código). Los ejemplos válidos usan códigos `PRUEBA-*`: **no los confirme en producción**.
3. En la pantalla: elegir laboratorio → subir CSV → **Prevalidar** → **Confirmar** dentro de los **15 min** del hash
   (si vence, volver a prevalidar; confirmar dos veces el mismo hash no duplica, RN-ACT-61).
4. Confirmar en *Activos TI* que el conteo coincide y que cada activo tiene su QR.

> ✅ **Corregido (RF-041, 11-dic-2026):** `prevalidateImport` valida ahora cada fila en el servidor (categoría activa,
> formato de código y SBN, fecha, obligatorios, duplicados dentro del archivo y contra los activos ya registrados) y
> responde **422 `IMPORT_ROW_ERRORS`** con fila, columna y mensaje; no guarda el lote ni entrega hash. Al confirmar se
> repite la verificación de duplicados dentro de la transacción (RN-ACT-62). El verificador del paso 2 sigue siendo útil
> para corregir el archivo antes de subirlo, pero ya no es la única defensa.

Para activos sueltos use **Activos TI → Nuevo Activo** (`POST /activos`).

## 4. Base de Conocimientos

Ver [`base-conocimientos-piloto.md`](base-conocimientos-piloto.md). Dos caminos: la semilla revisable
`database/seeds/conocimiento/articulos_piloto.json` con `scripts/cargar-articulos-conocimiento.mjs` (solo inserta artículos
`APROBADO`; autor = primer `ADMIN`), o publicarlos uno a uno en **Base Conocimientos** (`/base-conocimientos`, `ADMIN`/`TECNICO`).
`articulos_conocimiento.csv` sigue en las plantillas y `cargar-piloto.mjs` lo carga tal cual (sin flujo de revisión); evite usar ambos.

## 5. Datos de ejemplo para local y pruebas (opcional)

No hace falta crear otra semilla: `database/seeds/02_datos_demo.sql` + `scripts/seed-dev-demo.mjs` ya cargan datos
ficticios de M1–M6 (laboratorios `LAB-IS-01…`, activos, incidencias, SST, etc.).

```powershell
pnpm db:seed            # base + datos de ejemplo
pnpm db:seed -- --base  # solo catálogo, laboratorios base y usuarios canónicos
```

- **Solo local/UAT. Nunca en producción** (usa contraseñas fijas conocidas).
- Las plantillas de `plantillas-piloto/` usan códigos `EJEMPLO-*` / `*-PILOTO-*` y correos `ejemplo.*@unsch.edu.pe`
  para que sea evidente que no son reales.
- Los nombres y DNI de la semilla son ficticios, pero un DNI de 8 dígitos puede coincidir por azar con uno real:
  no los use en material público.

## 6. Verificación y reversa

- Antes de tocar una base: `pnpm test:piloto` (22 pruebas con un `pg` simulado: ensayo revierte, `--apply` confirma, idempotencia,
  rechazo de destino remoto y de CSV inválidos). Nunca se ha ejecutado `--apply` contra Neon desde estas pruebas.
- Ensayo del cargador: imprime el resumen de lo que insertaría y revierte; sin `--apply` la base no cambia.
- Tras aplicar: contar `laboratorios`, `activos`, `usuarios` y `articulos_conocimiento`, y entrar con cada rol.
- Reversa: `usuarios`/`activos` tienen auditoría WORM y FK `RESTRICT`; no se borra, se **desactiva**
  (`PATCH /usuarios/:id/estado`, laboratorios/escuelas `estaActiva = false`). Para un error de carga masiva de
  activos, dé de baja los afectados con **Movimientos y Bajas**. Para una reversa total en una base de pruebas, restaure
  la rama/punto en el tiempo de Neon (no documentado en `cloudflare-staging.md`; coordinar con el líder).
