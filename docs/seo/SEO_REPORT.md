# Auditoría y Estándar SEO Engineering — SGL-UNSCH

Dominio canónico: `https://laboratorios.unsch.edu.pe` · Tipo: `institutional-portal-with-app` · Fecha: **2026-11-30** · Cumplimiento interno: **88/100** *(no predice rankings de Google)*.

## 1. Niveles de Madurez por Capacidad (`L0–L3`)
| Capacidad | Nivel |
| :--- | :---: |
| robots.txt | **L1** |
| sitemap.xml | **L1** |
| Metadata única / canonical | **L2** |
| Structured Data (JSON-LD) | **L2** |
| Seguridad & Indexabilidad | **L2** |
| Accesibilidad base (<html lang>) | **L2** |
| SEO QA & CI/CD (tests/seo/) | **L0** |

## 2. Matriz de Cumplimiento Técnico (100 puntos)
| Pilar | Puntuación | Máximo |
| :--- | :---: | :---: |
| 1. Infraestructura y servidor | **10** | 10 |
| 2. Backend | **12** | 12 |
| 3. Frontend | **15** | 15 |
| 4. SEO técnico | **15** | 15 |
| 5. Rendimiento (CWV) | **8** | 12 |
| 6. Seguridad y privacidad | **8** | 8 |
| 7. Contenido y semántica | **10** | 10 |
| 8. Accesibilidad | **5** | 5 |
| 9. Analítica | **2** | 5 |
| 10. QA y CI/CD | **3** | 8 |
| **TOTAL** | **88** | **100** |

## 3. Inventario de Rutas Indexables y Metadatos
| Ruta | Title | Canonical | Robots |
| :--- | :--- | :--- | :---: |
| `/` | SGL-UNSCH | Sistema de Gestión Integral de Laboratorios UNSCH | `https://laboratorios.unsch.edu.pe/` | `index, follow` |

## 4. Aislamiento de Rutas Privadas (`robots.txt` + `noindex`)
- `Disallow: /acreditacion/`
- `Disallow: /activos/`
- `Disallow: /admin/`
- `Disallow: /almacen-repuestos/`
- `Disallow: /analitica/`
- `Disallow: /api/`
- `Disallow: /api/private/`
- `Disallow: /auditoria/`
- `Disallow: /base-conocimientos/`
- `Disallow: /bitacora-investigacion/`
- `Disallow: /contratos-licencias/`
- `Disallow: /dashboard/`
- `Disallow: /incidencias/`
- `Disallow: /inicio/`
- `Disallow: /insumos/`
- `Disallow: /intranet/`
- `Disallow: /inventario-movil/`
- `Disallow: /laboratorios/`
- `Disallow: /login`
- `Disallow: /login/`
- `Disallow: /mantenimientos/`
- `Disallow: /metrologia/`
- `Disallow: /monitoreo-ambiental/`
- `Disallow: /open-lab/`
- `Disallow: /organizacion/`
- `Disallow: /practicas/`
- `Disallow: /prestamos-instrumental/`
- `Disallow: /qr/`
- `Disallow: /reportes/`
- `Disallow: /reservas/`
- `Disallow: /sst/`
- `Disallow: /usuarios/`
- Política staging: `X-Robots-Tag: noindex, nofollow`

## 5. Matriz de Hallazgos con Evidencia (`SEO-XX-001`)
- **SEO-QA-001** [Media] (SEO QA & CI/CD · `tests/seo/`): No existe suite automatizada tests/seo/ en el proyecto. — *Aceptación:* Agregar pruebas automatizadas en tests/seo/ e integrarlas en CI.
