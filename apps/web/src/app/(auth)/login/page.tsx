import Link from 'next/link';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-slate-100">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-lg border border-slate-200">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-[#00482B]">Iniciar Sesión</h1>
          <p className="text-xs text-slate-500 mt-1">
            Portal Institucional de Laboratorios — UNSCH
          </p>
        </div>

        <form className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Correo Institucional
            </label>
            <input
              type="email"
              placeholder="usuario@unsch.edu.pe"
              disabled
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Contraseña
            </label>
            <input
              type="password"
              placeholder="••••••••"
              disabled
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
            <strong>Esqueleto de Autenticación (RF-001):</strong> El formulario se encuentra preparado estructuralmente. La lógica interactiva de autenticación se conectará con el backend NestJS en la fase de implementación funcional.
          </div>

          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#00482B] opacity-60 cursor-not-allowed rounded-lg"
          >
            Ingresar al Sistema
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-medium text-[#002855] hover:underline">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
