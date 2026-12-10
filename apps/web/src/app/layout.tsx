import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './css-layers.css';
import './globals.css';
import { PrimeProvider } from '@/shared/providers/prime-provider';
import { InstitutionProvider } from '@/shared/providers/institution-provider';
import { THEME_INIT_SCRIPT, ThemeProvider } from '@/shared/providers/theme-provider';
import { getInstitutionConfig } from '@/shared/config/institution';
import { SystemStateRuntime } from '@/shared/system-states/SystemStateRuntime';

const institution = getInstitutionConfig();

// Tipografía institucional (docs/design/IDENTIDAD_VISUAL.md §6.1)
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });

export const metadata: Metadata = {
  title: `${institution.systemName} | ${institution.acronym}`,
  description: `Plataforma institucional de gestión de activos TI, instrumental científico y continuidad de laboratorios de la ${institution.name}.`,
  icons:
    institution.faviconUrl === '/emblema-unsch.webp'
      ? {
          icon: [
            { url: '/emblema-unsch.webp', type: 'image/webp' },
            { url: '/emblema-unsch.png', type: 'image/png' }
          ],
          apple: '/emblema-unsch.png'
        }
      : {
          icon: institution.faviconUrl
        }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={`${inter.variable} ${outfit.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased bg-background text-foreground">
        <ThemeProvider defaultTheme="system" disableTransitionOnChange>
          <PrimeProvider>
            <InstitutionProvider initialConfig={institution}>
              {children}
              <SystemStateRuntime />
            </InstitutionProvider>
          </PrimeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
