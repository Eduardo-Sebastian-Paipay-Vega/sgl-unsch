import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/modules/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        unsch: {
          green: {
            DEFAULT: '#00482B', // Verde Botella Institucional UNSCH
            dark: '#00331E',
            light: '#0A5C39',
            surface: '#EBF5F0'
          },
          blue: {
            DEFAULT: '#002855', // Azul Institucional UNSCH
            dark: '#001A3A',
            light: '#0A3B75',
            surface: '#EBF1F8'
          },
          gold: {
            DEFAULT: '#D4AF37', // Dorado / Oro Académico
            dark: '#AA8C2C',
            light: '#F3E5AB'
          },
          status: {
            operational: '#2E7D32', // Verde esmeralda CNEB/Técnico
            warning: '#ED6C02',     // Ámbar preventivo
            danger: '#D32F2F',      // Rojo crítico
            neutral: '#757575'      // Gris desconocido
          }
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
};

export default config;
