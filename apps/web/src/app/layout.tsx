import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { PrimeProvider } from '@/shared/providers/prime-provider';
import { InstitutionProvider } from '@/shared/providers/institution-provider';
import { getInstitutionConfig } from '@/shared/config/institution';
import { SystemStateRuntime } from '@/shared/system-states/SystemStateRuntime';

const institution = getInstitutionConfig();

// Tipografía institucional (docs/design/IDENTIDAD_VISUAL.md §6.1)
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });

export const metadata: Metadata = {
  title: `${institution.systemName} | ${institution.acronym}`,
  description: `Plataforma institucional de gestión de activos TI, instrumental científico y continuidad de laboratorios de la ${institution.name}.`,
  icons: {
    icon: institution.faviconUrl
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${outfit.variable}`}>
      <body className="min-h-screen antialiased">
        <PrimeProvider>
          <InstitutionProvider initialConfig={institution}>
            {children}
            <SystemStateRuntime />
          </InstitutionProvider>
        </PrimeProvider>
      </body>
    </html>
  );
}
