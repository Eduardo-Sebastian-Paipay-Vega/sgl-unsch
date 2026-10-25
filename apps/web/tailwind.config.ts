import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/modules/**/*.{js,ts,jsx,tsx,mdx}',
    './src/shared/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Tokens de marca institucional desacoplados (White-label)
        brand: {
          primary: {
            DEFAULT: 'var(--brand-primary)',
            dark: 'var(--brand-primary-dark)',
            light: 'var(--brand-primary-light)'
          },
          secondary: {
            DEFAULT: 'var(--brand-secondary)',
            dark: 'var(--brand-secondary-dark)',
            light: 'var(--brand-secondary-light)'
          },
          accent: {
            DEFAULT: 'var(--brand-accent)'
          },
          status: {
            operational: 'var(--brand-status-operational)',
            warning: 'var(--brand-status-warning)',
            danger: 'var(--brand-status-danger)',
            neutral: 'var(--brand-status-neutral)'
          }
        },
        // Alias institucional para compatibilidad
        unsch: {
          green: {
            DEFAULT: 'var(--brand-primary)',
            dark: 'var(--brand-primary-dark)',
            light: 'var(--brand-primary-light)'
          },
          blue: {
            DEFAULT: 'var(--brand-secondary)',
            dark: 'var(--brand-secondary-dark)',
            light: 'var(--brand-secondary-light)'
          },
          gold: {
            DEFAULT: 'var(--brand-accent)'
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
