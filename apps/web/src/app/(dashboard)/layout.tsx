import Link from 'next/link';

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Barra de Navegación Institucional UNSCH */}
      <header className="bg-[#00482B] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-[#D4AF37] flex items-center justify-center text-[#002855] font-black text-xs">
              UNSCH
            </div>
            <div>
              <Link href="/" className="font-bold text-lg tracking-tight hover:text-emerald-200">
                SGL-UNSCH
              </Link>
              <span className="hidden sm:inline-block ml-2 text-xs text-emerald-200">
                | Gestión de Laboratorios
              </span>
            </div>
          </div>

          <nav className="flex space-x-2 sm:space-x-4 text-xs font-medium">
            <Link
              href="/laboratorios"
              className="px-3 py-1.5 rounded-md hover:bg-emerald-900 transition"
            >
              Laboratorios
            </Link>
            <Link
              href="/activos"
              className="px-3 py-1.5 rounded-md hover:bg-emerald-900 transition"
            >
              Activos
            </Link>
            <Link
              href="/incidencias"
              className="px-3 py-1.5 rounded-md hover:bg-emerald-900 transition"
            >
              Incidencias
            </Link>
            <Link
              href="/analitica"
              className="px-3 py-1.5 rounded-md hover:bg-emerald-900 transition"
            >
              Analítica
            </Link>
          </nav>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>

      {/* Pie de Página Institucional */}
      <footer className="bg-slate-900 text-slate-400 py-4 text-center text-xs">
        Universidad Nacional de San Cristóbal de Huamanga · Oficina de TI y Comunicaciones (OTIC)
      </footer>
    </div>
  );
}
