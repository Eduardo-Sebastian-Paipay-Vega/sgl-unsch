import type { Config } from 'tailwindcss';

/**
 * Tokens de diseño — fuente de verdad: docs/design/IDENTIDAD_VISUAL.md
 * Los valores viven como variables CSS en src/app/globals.css; aquí solo se exponen como clases.
 */
const hsl = (token: string) => `hsl(var(--${token}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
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
        // §2.1 Marca (white-label: InstitutionProvider sobrescribe --brand-*)
        brand: {
          DEFAULT: 'var(--brand-primary)',
          dark: 'var(--brand-primary-dark)',
          light: 'var(--brand-primary-light)',
          deep: 'var(--brand-secondary-dark)',
          tint: 'var(--brand-tint)',
          'tint-border': 'var(--brand-tint-border)',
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
        tan: 'var(--secondary-colors-tan)',

        // §16 Superficie pública (tokens del landing UNSCH Labs)
        public: {
          paper: 'var(--public-paper)',
          ink: 'var(--public-ink)',
          muted: 'var(--public-muted)',
          wine: 'var(--public-wine)',
          'wine-deep': 'var(--public-wine-deep)',
          granate: 'var(--public-granate)',
          cta: 'var(--public-cta)',
          gold: 'var(--public-gold)',
          'gold-soft': 'var(--public-gold-soft)',
          night: 'var(--public-night)',
          'night-muted': 'var(--public-night-muted)',
          panel: 'var(--public-panel)',
          hairline: 'var(--public-hairline)'
        },

        // §2.2 Grises institucionales
        gray: {
          100: 'var(--secondary-colors-gray-100)',
          200: 'var(--secondary-colors-gray-200)',
          300: 'var(--secondary-colors-gray-300)',
          400: 'var(--secondary-colors-gray-400)',
          500: 'var(--secondary-colors-gray-500)',
          600: 'var(--secondary-colors-gray-600)',
          700: 'var(--secondary-colors-gray-700)',
          800: 'var(--secondary-colors-gray-800)',
          900: 'var(--secondary-colors-gray-900)',
          black: 'var(--secondary-colors-black)'
        },

        // §2.3 Acentos
        'accent-ivory': 'var(--accent-colors-ivory)',
        'accent-cream': 'var(--accent-colors-cream)',
        'accent-rouge': 'var(--accent-colors-rouge)',
        'accent-gold': 'var(--accent-colors-gold)',
        'accent-olive': 'var(--accent-colors-olive)',
        'accent-green': 'var(--accent-colors-green)',
        'accent-teal': 'var(--accent-colors-teal)',
        'accent-cobalt': 'var(--accent-colors-cobalt)',
        'accent-purple': 'var(--accent-colors-purple)',
        soft: 'var(--accent-colors-ivory)',

        // §2.4 Enlaces
        link: {
          DEFAULT: 'var(--links-link)',
          hover: 'var(--links-link-hover)',
          'on-dark': 'var(--links-link-on-dark)',
          'on-dark-hover': 'var(--links-link-on-dark-hover)'
        },

        // §2.5 Utilidades (estados)
        utility: {
          success: 'var(--utilities-success)',
          error: 'var(--utilities-error)',
          warning: 'var(--utilities-warning)',
          info: 'var(--utilities-info)'
        },

        // §3 Tokens semánticos (HSL, admiten opacidad: bg-primary/10)
        canvas: 'var(--surface-canvas)',
        surface: 'var(--surface-card)',
        control: { DEFAULT: 'var(--surface-control)', hover: 'var(--surface-control-hover)' },
        hairline: 'var(--surface-hairline)',
        background: hsl('background'),
        foreground: hsl('foreground'),
        card: { DEFAULT: hsl('card'), foreground: hsl('card-foreground') },
        popover: { DEFAULT: hsl('popover'), foreground: hsl('popover-foreground') },
        primary: { DEFAULT: hsl('primary'), foreground: hsl('primary-foreground') },
        secondary: { DEFAULT: hsl('secondary'), foreground: hsl('secondary-foreground') },
        muted: { DEFAULT: hsl('muted'), foreground: hsl('muted-foreground') },
        accent: { DEFAULT: hsl('accent'), foreground: hsl('accent-foreground') },
        destructive: { DEFAULT: hsl('destructive'), foreground: hsl('destructive-foreground') },
        gold: { DEFAULT: hsl('gold'), foreground: hsl('gold-foreground') },
        border: hsl('border'),
        input: hsl('input'),
        ring: hsl('ring')
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        heading: ['var(--font-heading)'],
        display: ['var(--font-heading)']
      },
      borderRadius: {
        brand: 'var(--radius)',
        pill: 'var(--public-radius-pill)',
        'public-card': 'var(--public-radius-card)',
        'public-button': 'var(--public-radius-button)',
        'public-control': 'var(--public-radius-control)'
      },
      boxShadow: {
        public: 'var(--public-shadow)',
        xs: '0 1px 2px 0 rgb(15 23 42 / 0.05)',
        card: '0 10px 35px rgba(60, 0, 0, 0.08)',
        elevated: '0 20px 40px rgba(80, 0, 0, 0.12)'
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        enter: 'cubic-bezier(0, 0, 0.2, 1)',
        exit: 'cubic-bezier(0.4, 0, 1, 1)',
        emphasized: 'cubic-bezier(0.3, 0, 0, 1.3)'
      },
      transitionDuration: {
        instant: '100ms',
        fast: '200ms',
        base: '320ms',
        slow: '560ms'
      }
    },
  },
  plugins: [],
};

export default config;
