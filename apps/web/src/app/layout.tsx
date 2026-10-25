import type { Metadata } from 'next';
import './globals.css';
import { PrimeProvider } from '@/shared/providers/prime-provider';
import { InstitutionProvider } from '@/shared/providers/institution-provider';
import { getInstitutionConfig } from '@/shared/config/institution';

const institution = getInstitutionConfig();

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
    <html lang="es">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900">
        <PrimeProvider>
          <InstitutionProvider initialConfig={institution}>
            {children}
          </InstitutionProvider>
        </PrimeProvider>
      </body>
    </html>
  );
}
