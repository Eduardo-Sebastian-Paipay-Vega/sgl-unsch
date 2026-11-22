'use client';

import React, { useEffect } from 'react';

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[GlobalErrorBoundary]', error);
    }
  }, [error]);

  return (
    <html lang="es">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900 flex items-center justify-center p-4">
        <section
          role="alert"
          className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 text-center"
        >
          <p className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 mb-3">
            Error 500 · Error crítico del sistema
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Ocurrió un problema inesperado
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            El aplicativo encontró un fallo inesperado al renderizar la vista.
            Puedes intentar recargar de forma segura.
          </p>

          {error.digest && (
            <p className="mt-4 text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-all">
              Código de referencia: <strong>{error.digest}</strong>
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-950 rounded-lg transition"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition"
            >
              Volver al inicio
            </button>
          </div>
        </section>
      </body>
    </html>
  );
}
