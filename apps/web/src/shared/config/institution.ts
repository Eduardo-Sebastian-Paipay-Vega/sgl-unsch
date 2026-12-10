import { type InstitutionBrandingConfig } from '@sgl-unsch/contracts';

/**
 * Configuración de Identidad Institucional por Defecto (UNSCH - Ayacucho)
 * 
 * Este objeto actúa como la fuente de verdad predeterminada inicial del sistema.
 * Puede ser sobrescrito en tiempo de compilación o ejecución mediante variables
 * de entorno (NEXT_PUBLIC_*) o mediante la API en despliegues multi-universidad.
 */
export const DEFAULT_INSTITUTION_CONFIG: InstitutionBrandingConfig = {
  code: 'UNSCH',
  name: 'Universidad Nacional de San Cristóbal de Huamanga',
  acronym: 'UNSCH',
  systemName: 'SGL — Sistema de Gestión de Laboratorios',
  slogan: 'Tradición y excelencia académica en formación e investigación',
  cityCountry: 'Ayacucho, Perú',
  logoUrl: '/emblema-unsch.webp',
  faviconUrl: '/emblema-unsch.webp',
  contactEmail: 'soporte.laboratorios@unsch.edu.pe',
  footerText: 'Universidad Nacional de San Cristóbal de Huamanga · Oficina de TI y Comunicaciones (OTIC)',
  // Identidad visual canónica: docs/design/IDENTIDAD_VISUAL.md
  colors: {
    primary: '#4F000B',       // Borgoña institucional
    primaryDark: '#3A0008',   // Borgoña oscuro
    primaryLight: '#8F1025',  // Borgoña claro (foco, selección)
    secondary: '#3A0008',     // Títulos de intranet
    secondaryDark: '#290006', // Borgoña profundo (final de degradados)
    secondaryLight: '#7A1E30',// Granate del portal público
    accent: '#AF8846',        // Dorado institucional
    statusOperational: '#389F5A',
    statusWarning: '#E5B229',
    statusDanger: '#D04343',
    statusNeutral: '#707070'
  }
};

/**
 * Obtiene la configuración de marca activa combinando los valores por defecto
 * con posibles sobrescrituras de variables de entorno públicas.
 */
export function getInstitutionConfig(): InstitutionBrandingConfig {
  return {
    code: process.env.NEXT_PUBLIC_INSTITUTION_CODE || DEFAULT_INSTITUTION_CONFIG.code,
    name: process.env.NEXT_PUBLIC_INSTITUTION_NAME || DEFAULT_INSTITUTION_CONFIG.name,
    acronym: process.env.NEXT_PUBLIC_INSTITUTION_ACRONYM || DEFAULT_INSTITUTION_CONFIG.acronym,
    systemName: process.env.NEXT_PUBLIC_SYSTEM_NAME || DEFAULT_INSTITUTION_CONFIG.systemName,
    slogan: process.env.NEXT_PUBLIC_INSTITUTION_SLOGAN || DEFAULT_INSTITUTION_CONFIG.slogan,
    cityCountry: process.env.NEXT_PUBLIC_INSTITUTION_CITY || DEFAULT_INSTITUTION_CONFIG.cityCountry,
    logoUrl: process.env.NEXT_PUBLIC_LOGO_URL || DEFAULT_INSTITUTION_CONFIG.logoUrl,
    faviconUrl: process.env.NEXT_PUBLIC_FAVICON_URL || DEFAULT_INSTITUTION_CONFIG.faviconUrl,
    contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || DEFAULT_INSTITUTION_CONFIG.contactEmail,
    footerText: process.env.NEXT_PUBLIC_FOOTER_TEXT || DEFAULT_INSTITUTION_CONFIG.footerText,
    colors: {
      primary: process.env.NEXT_PUBLIC_COLOR_PRIMARY || DEFAULT_INSTITUTION_CONFIG.colors.primary,
      primaryDark: process.env.NEXT_PUBLIC_COLOR_PRIMARY_DARK || DEFAULT_INSTITUTION_CONFIG.colors.primaryDark,
      primaryLight: process.env.NEXT_PUBLIC_COLOR_PRIMARY_LIGHT || DEFAULT_INSTITUTION_CONFIG.colors.primaryLight,
      secondary: process.env.NEXT_PUBLIC_COLOR_SECONDARY || DEFAULT_INSTITUTION_CONFIG.colors.secondary,
      secondaryDark: process.env.NEXT_PUBLIC_COLOR_SECONDARY_DARK || DEFAULT_INSTITUTION_CONFIG.colors.secondaryDark,
      secondaryLight: process.env.NEXT_PUBLIC_COLOR_SECONDARY_LIGHT || DEFAULT_INSTITUTION_CONFIG.colors.secondaryLight,
      accent: process.env.NEXT_PUBLIC_COLOR_ACCENT || DEFAULT_INSTITUTION_CONFIG.colors.accent,
      statusOperational: process.env.NEXT_PUBLIC_COLOR_STATUS_OP || DEFAULT_INSTITUTION_CONFIG.colors.statusOperational,
      statusWarning: process.env.NEXT_PUBLIC_COLOR_STATUS_WARN || DEFAULT_INSTITUTION_CONFIG.colors.statusWarning,
      statusDanger: process.env.NEXT_PUBLIC_COLOR_STATUS_DANGER || DEFAULT_INSTITUTION_CONFIG.colors.statusDanger,
      statusNeutral: process.env.NEXT_PUBLIC_COLOR_STATUS_NEUTRAL || DEFAULT_INSTITUTION_CONFIG.colors.statusNeutral
    }
  };
}
