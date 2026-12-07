/**
 * Etiquetas, severidades e iconos de los 3 ejes de estado del activo
 * (docs/requirements/modelos-estado.md §1). Cada eje se presenta con icono + texto:
 * el estado nunca depende solo del color (WCAG 1.4.1).
 */
import type {
  CondicionTecnica,
  Disponibilidad,
  EjeEstado,
  SituacionPatrimonial
} from '../adapters/assets.types';

export type TagSeverity = 'success' | 'info' | 'warning' | 'danger' | 'secondary' | 'contrast';

export interface EstadoVisual {
  label: string;
  severity: TagSeverity;
  icon: string;
}

export const EJE_LABEL: Record<EjeEstado, string> = {
  condicion_tecnica: 'Condición técnica',
  disponibilidad: 'Disponibilidad',
  situacion_patrimonial: 'Situación patrimonial'
};

export const CONDICION_VISUAL: Record<CondicionTecnica, EstadoVisual> = {
  OPERATIVO: { label: 'Operativo', severity: 'success', icon: 'check-circle' },
  EN_FALLA: { label: 'En falla', severity: 'danger', icon: 'exclamation-triangle' },
  EN_MANTENIMIENTO: { label: 'En mantenimiento', severity: 'warning', icon: 'wrench' }
};

export const DISPONIBILIDAD_VISUAL: Record<Disponibilidad, EstadoVisual> = {
  DISPONIBLE: { label: 'Disponible', severity: 'info', icon: 'circle' },
  PRESTADO: { label: 'Prestado', severity: 'secondary', icon: 'arrow-right-arrow-left' },
  EN_TRASLADO: { label: 'En traslado', severity: 'warning', icon: 'truck' }
};

export const SITUACION_VISUAL: Record<SituacionPatrimonial, EstadoVisual> = {
  ACTIVO: { label: 'Activo', severity: 'success', icon: 'verified' },
  BAJA_EN_TRAMITE: { label: 'Baja en trámite', severity: 'warning', icon: 'hourglass' },
  DE_BAJA: { label: 'De baja', severity: 'contrast', icon: 'ban' }
};

export function visualDe(eje: EjeEstado, valor: string): EstadoVisual {
  const map: Record<string, EstadoVisual> =
    eje === 'condicion_tecnica'
      ? CONDICION_VISUAL
      : eje === 'disponibilidad'
        ? DISPONIBILIDAD_VISUAL
        : SITUACION_VISUAL;
  return map[valor] ?? { label: valor, severity: 'secondary', icon: 'question-circle' };
}

export const CONDICION_OPCIONES = (Object.keys(CONDICION_VISUAL) as CondicionTecnica[]).map((v) => ({
  label: CONDICION_VISUAL[v].label,
  value: v
}));
export const DISPONIBILIDAD_OPCIONES = (Object.keys(DISPONIBILIDAD_VISUAL) as Disponibilidad[]).map((v) => ({
  label: DISPONIBILIDAD_VISUAL[v].label,
  value: v
}));
export const SITUACION_OPCIONES = (Object.keys(SITUACION_VISUAL) as SituacionPatrimonial[]).map((v) => ({
  label: SITUACION_VISUAL[v].label,
  value: v
}));

/**
 * Transiciones manuales permitidas desde la ficha (RF-014). Las que dependen de otro
 * flujo (préstamo RF-048, traslado RF-042, baja RF-043, incidencia RF-018) no se
 * ofrecen aquí: se gestionan en su propia pantalla.
 */
export const TRANSICIONES_MANUALES: Record<EjeEstado, Record<string, string[]>> = {
  condicion_tecnica: {
    OPERATIVO: ['EN_MANTENIMIENTO'],
    EN_MANTENIMIENTO: ['OPERATIVO'],
    EN_FALLA: ['OPERATIVO']
  },
  disponibilidad: {},
  situacion_patrimonial: {}
};

export const ROLES_EDICION = ['ADMIN', 'RESPONSABLE_LAB'] as const;

export function puedeEditar(rol: string | undefined): boolean {
  return !!rol && (ROLES_EDICION as readonly string[]).includes(rol);
}
