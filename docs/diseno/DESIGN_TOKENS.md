# Datos de diseño — sgl-unsch

Fuente única de verdad generada desde `docs\diseno\design-tokens.json`. Fecha: 2026-11-30. Esquemas: light.

## 1. Identidad de marca (sistema interno)
| Rol | Hex | HSL (shadcn/ui) |
| :--- | :---: | :---: |
| Primario | `#4F000B` | `352 100% 15%` |
| Primario oscuro | `#3A0008` | `352 100% 11%` |
| Acento | `#AF8846` | `38 43% 48%` |
| Superficie | `#FFFFFF` | `0 0% 100%` |
| Texto base | `#202020` | `0 0% 13%` |

## 2. Estados y utilidades
| Estado | Hex |
| :--- | :---: |
| Éxito | `#389F5A` |
| Error | `#D04343` |
| Advertencia | `#E5B229` |
| Información | `#3A567B` |

## 3. Portal público / Landing (scope aislado)
- **Selector aislado:** `.landing-page`
- **Primario landing:** `#5E0000` · **Acento landing:** `#A3201F`
- **Rutas públicas:** `/`
- **Fuentes reales detectadas (Nivel A):** `Inter`, `Geist Mono`

## 4. Tipografía, geometría y accesibilidad
- **Sans:** `Inter, system-ui, sans-serif`
- **Heading:** `Outfit, Inter, system-ui, sans-serif`
- **Radio base:** `0.75rem` · **Sidebar:** `260px` / `68px`
- **Foco global:** `3px solid #8F1025` (offset `3px`)
