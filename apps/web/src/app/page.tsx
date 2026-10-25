import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-slate-100">
      <div className="w-full max-w-4xl p-8 bg-white rounded-2xl shadow-xl border border-slate-200">
        <header className="mb-8 text-center">
          <div className="inline-block px-4 py-1.5 mb-3 text-xs font-semibold tracking-wider text-emerald-800 uppercase bg-emerald-100 rounded-full">
            Universidad Nacional de San Cristóbal de Huamanga
          </div>
          <h1 className="text-3xl font-extrabold text-[#002855] sm:text-4xl">
            SGL-UNSCH
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios (IS-488)
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="p-6 rounded-xl border border-slate-200 bg-slate-50">
            <h2 className="text-lg font-bold text-[#00482B]">Acceso Institucional</h2>
            <p className="mt-1 text-sm text-slate-600 mb-4">
              Ingreso seguro con correo universitario @unsch.edu.pe para docentes, técnicos y autoridades.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-[#00482B] hover:bg-[#00331E] rounded-lg transition"
            >
              Iniciar Sesión
            </Link>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-slate-50">
            <h2 className="text-lg font-bold text-[#002855]">Módulos de Laboratorio</h2>
            <p className="mt-1 text-sm text-slate-600 mb-4">
              Explora los 6 módulos troncales (Activos, Soporte, Prácticas, Analítica, Integridad).
            </p>
            <Link
              href="/laboratorios"
              className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-[#002855] hover:bg-[#001A3A] rounded-lg transition"
            >
              Ver Laboratorios
            </Link>
          </div>
        </div>

        <footer className="mt-8 pt-6 border-t border-slate-200 text-center text-xs text-slate-500">
          Servicio Social Universitario IS-480 / IS-488 · Ayacucho, Perú · 2026
        </footer>
      </div>
    </main>
  );
}
