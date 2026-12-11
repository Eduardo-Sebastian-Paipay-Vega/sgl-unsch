# Base de Conocimientos para el piloto y el futuro asistente de IA

Artículos que conviene cargar **primero** (RF-073, tabla `articulos_conocimiento`) y su plantilla. Sirven al técnico
durante el piloto y, después, como corpus recuperable del asistente (P1): cuanto más estructurados y verificados,
mejores respuestas y menos riesgo de que el asistente invente pasos.

## Plantilla de artículo

La API (`POST /conocimiento/articulos`, rol `ADMIN` o `TECNICO`) exige exactamente estos cuatro campos, todos obligatorios:

| Campo | Regla | Cómo escribirlo |
|---|---|---|
| `titulo` | > 10 caracteres (RF-073 VAL-01), único por tenant en el cargador | Describa el **síntoma o la tarea**, no la marca: «Proyector no muestra imagen» |
| `categoriaFalla` | `HARDWARE`, `SOFTWARE`, `RED`, `ELECTRICA`, `INSTRUMENTAL`, `OTRA` (mismas categorías que las incidencias, para poder cruzarlas) | Una sola |
| `sintomas` | texto | Lo que **ve el usuario**, en una o dos frases, con el mensaje de error literal si lo hay |
| `solucionPasos` | texto | Pasos numerados, uno por acción, de lo más seguro a lo más invasivo; termine con **cuándo derivar** al técnico |

Reglas editoriales (para que sirvan a la IA):

1. **Sin secretos:** nada de contraseñas, tokens, IP/credenciales reales (RF-073 VAL-02; el cargador lo bloquea).
2. **Un problema por artículo**, pasos verificables y reversibles; indique el riesgo («no abrir la fuente»).
3. Nombre el **modelo/versión** solo cuando el procedimiento dependa de él (RN-MNT-28: actualizar si cambia).
4. **Revisión previa:** RN-MNT-27 exige que un técnico de nivel superior apruebe cada artículo antes de publicarlo.
   El sistema no implementa esa aprobación todavía: hágala fuera del sistema (revisión del CSV) antes de cargar.
5. Español claro, sin jerga innecesaria; lo que el estudiante o docente pueda hacer solo va primero.

## Lista de arranque (13 artículos)

Ya redactados en [`plantillas-piloto/articulos_conocimiento.csv`](plantillas-piloto/articulos_conocimiento.csv) (borrador
genérico: **revíselos y adáptelos** a los equipos reales del piloto antes de publicar).

| # | Categoría | Artículo | Por qué primero |
|---|---|---|---|
| 1 | HARDWARE | Computadora de laboratorio no enciende | Falla más frecuente en laboratorios de cómputo |
| 2 | HARDWARE | Computadora emite pitidos y no muestra imagen | Diagnóstico de RAM/video antes de derivar |
| 3 | RED | Sin acceso a internet en un puesto | Descarta cable/DHCP antes de escalar |
| 4 | RED | Wi-Fi lento o intermitente | Frecuente en clases con muchos dispositivos |
| 5 | HARDWARE | Proyector no muestra imagen | Bloquea la clase |
| 6 | ELECTRICA | Fallo de energía o UPS en alarma | Seguridad y protección de equipos |
| 7 | SOFTWARE | Pantalla azul tras actualizar | Recuperación sin pérdida de datos |
| 8 | SOFTWARE | Licencia vencida o no disponible | Vincula con garantías/licencias (M2) |
| 9 | HARDWARE | Impresora no imprime / atasco | Consultas repetitivas |
| 10 | INSTRUMENTAL | Instrumental con lectura inestable o descalibrado | Vincula con metrología (M3) |
| 11 | INSTRUMENTAL | Microscopio con imagen borrosa o sin iluminación | Laboratorios biomédicos |
| 12 | OTRA | Reportar una falla por código QR | Enseña el flujo del reporte público |
| 13 | OTRA | Estados de una incidencia en el sistema | Responde «¿qué significa mi estado?» (`modelos-estado.md`) |

**Siguientes lotes (redactar con los técnicos del piloto):** procedimientos SST de laboratorio (derrames, EPP,
residuos), instalación/reinstalación estándar de imagen del laboratorio, préstamo y devolución de equipos,
traslado y baja de activos (flujo patrimonial), lectura de la etiqueta QR/SBN, y las preguntas que más se repitan en
las incidencias del piloto (extraídas de `tickets_incidencia`, con autorización).

## Carga

- `articulos_conocimiento.csv` + `scripts/cargar-piloto.mjs` (ver [`carga-inicial-piloto.md`](carga-inicial-piloto.md) §1): columnas
  `titulo,categoria_falla,sintomas,solucion_pasos`. Es idempotente por título.
- O uno a uno en `/base-conocimientos` como `ADMIN`/`TECNICO`.
- La búsqueda actual (`GET /conocimiento/articulos?q=`) filtra solo por título (`ilike`); para el asistente se
  necesitará búsqueda sobre síntomas/pasos (embeddings o texto completo) → alcance de P1, no de esta carga.
