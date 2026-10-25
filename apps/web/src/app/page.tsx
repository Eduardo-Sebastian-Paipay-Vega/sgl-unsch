'use client';

import React from 'react';
import Link from 'next/link';
import { useInstitution } from '@/shared/providers/institution-provider';
import { LogIn, Layers, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const { config } = useInstitution();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-slate-100">
      <div className="w-full max-w-4xl p-8 bg-white rounded-2xl shadow-xl border border-slate-200">
        <header className="mb-8 text-center">
          <div className="inline-block px-4 py-1.5 mb-3 text-xs font-semibold tracking-wider text-brand-primary uppercase bg-emerald-50 border border-emerald-200 rounded-full">
            {config.name}
          </div>
          <h1 className="text-3xl font-extrabold text-brand-secondary sm:text-4xl tracking-tight">
            {config.systemName}
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl mx-auto">
            Plataforma institucional de gestión de activos TI, instrumental científico y continuidad de laboratorios universitarios.
          </p>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/70 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-brand-primary flex items-center justify-center mb-4">
              <LogIn className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-brand-primary">Acceso Institucional</h2>
            <p className="mt-1 text-sm text-slate-600 mb-6">
              Ingreso seguro con correo universitario institucional para docentes, estudiantes, técnicos y autoridades.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-brand-primary hover:opacity-90 rounded-xl shadow-sm transition"
            >
              Iniciar Sesión
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/70 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-brand-secondary flex items-center justify-center mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-brand-secondary">Módulos de Laboratorio</h2>
            <p className="mt-1 text-sm text-slate-600 mb-6">
              Explora el catálogo de salas, puestos de trabajo, inventario con código QR y analítica de disponibilidad.
            </p>
            <Link
              href="/laboratorios"
              className="inline-flex items-center justify-center w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-brand-secondary hover:opacity-90 rounded-xl shadow-sm transition"
            >
              Ver Laboratorios
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>
        </div>

        <footer className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <span>{config.footerText}</span>
          <span>{config.cityCountry}</span>
        </footer>
      </div>
    </main>
  );
}
