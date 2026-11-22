'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useInstitution } from '@/shared/providers/institution-provider';
import { ArrowLeft, Lock, Mail } from 'lucide-react';

function ReturnUrlBanner() {
  const searchParams = useSearchParams();
  const raw = searchParams.get('returnUrl');
  const safeReturnUrl =
    raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : null;

  if (!safeReturnUrl) return null;

  return (
    <div
      role="status"
      className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700"
    >
      Al iniciar sesión volverás automáticamente a:{' '}
      <code className="font-mono font-semibold text-brand-secondary">
        {safeReturnUrl}
      </code>
    </div>
  );
}

export default function LoginPage() {
  const { config } = useInstitution();

  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-slate-100">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-slate-200">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-sm shadow-sm">
            {config.acronym}
          </div>
          <h1 className="text-2xl font-bold text-brand-primary">Iniciar Sesión</h1>
          <p className="text-xs text-slate-500 mt-1">
            {config.systemName} · {config.name}
          </p>
        </div>

        <Suspense fallback={null}>
          <ReturnUrlBanner />
        </Suspense>

        <form className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Correo Institucional
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                placeholder={`usuario@${config.code.toLowerCase()}.edu.pe`}
                disabled
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Contraseña
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                placeholder="••••••••"
                disabled
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
              />
            </div>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
            <strong>Esqueleto de Autenticación (RF-001):</strong> El formulario se encuentra preparado estructuralmente. La lógica interactiva de autenticación se conectará con el endpoint <code>/api/v1/auth/login</code> en la fase de implementación funcional.
          </div>

          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-brand-primary opacity-60 cursor-not-allowed rounded-lg shadow-sm"
          >
            Ingresar al Sistema
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-medium text-brand-secondary hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
