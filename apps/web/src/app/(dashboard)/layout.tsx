'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useInstitution } from '@/shared/providers/institution-provider';
import { LayoutDashboard, Server, AlertCircle, BarChart3, Home } from 'lucide-react';

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const { config } = useInstitution();
  const pathname = usePathname();

  const navLinks = [
    { href: '/laboratorios', label: 'Laboratorios', icon: Server },
    { href: '/activos', label: 'Activos', icon: LayoutDashboard },
    { href: '/incidencias', label: 'Incidencias', icon: AlertCircle },
    { href: '/analitica', label: 'Analítica', icon: BarChart3 }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Barra de Navegación Institucional Parametrizada */}
      <header className="bg-brand-header text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-full bg-brand-accent flex items-center justify-center text-brand-secondary font-black text-xs shadow-sm hover:opacity-90 transition"
              title={config.name}
            >
              {config.acronym}
            </Link>
            <div>
              <Link href="/" className="font-bold text-lg tracking-tight hover:text-white/90">
                {config.code}
              </Link>
              <span className="hidden sm:inline-block ml-2 text-xs text-white/80">
                | {config.systemName}
              </span>
            </div>
          </div>

          <nav className="flex space-x-1 sm:space-x-2 text-xs font-medium">
            <Link
              href="/"
              className={`flex items-center px-2.5 py-1.5 rounded-lg transition ${
                pathname === '/'
                  ? 'bg-white/20 text-white font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Home className="w-3.5 h-3.5 mr-1.5" />
              <span className="hidden md:inline">Inicio</span>
            </Link>

            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center px-2.5 py-1.5 rounded-lg transition ${
                    isActive
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>

      {/* Pie de Página Institucional Configurable */}
      <footer className="bg-slate-900 text-slate-400 py-4 text-center text-xs">
        <p>{config.footerText}</p>
        <p className="mt-1 text-[11px] text-slate-500">
          {config.name} · {config.cityCountry}
        </p>
      </footer>
    </div>
  );
}
