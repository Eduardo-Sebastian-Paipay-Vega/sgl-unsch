import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SGL-UNSCH — Sistema de Gestión de Laboratorios',
  description:
    'Plataforma institucional de gestión de activos TI, instrumental científico y continuidad de laboratorios de la Universidad Nacional de San Cristóbal de Huamanga (UNSCH).',
  icons: {
    icon: '/favicon.ico'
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
        {children}
      </body>
    </html>
  );
}
