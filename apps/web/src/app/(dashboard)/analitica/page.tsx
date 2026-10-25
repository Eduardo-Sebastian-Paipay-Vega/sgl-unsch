export default function AnaliticaPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-[#002855]">
          Analítica, Confiabilidad y Calidad Institucional
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M4: Dashboards Ejecutivos, MTBF/MTTR, Costo TCO y Dossier ICACIT/SUNEDU (RF-033 a RF-036)
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Disponibilidad Global</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">98.5%</div>
          <div className="text-xs text-slate-400 mt-1">Semestre académico actual</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">MTBF Promedio</div>
          <div className="mt-2 text-2xl font-black text-[#002855]">420 hrs</div>
          <div className="text-xs text-slate-400 mt-1">Tiempo medio entre averías</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">MTTR Promedio</div>
          <div className="mt-2 text-2xl font-black text-amber-600">3.2 hrs</div>
          <div className="text-xs text-slate-400 mt-1">Tiempo medio de reparación</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Dossier ICACIT</div>
          <div className="mt-2 text-2xl font-black text-[#D4AF37]">Listo</div>
          <div className="text-xs text-slate-400 mt-1">Evidencias foliadas disponibles</div>
        </div>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm text-center">
        <div className="text-slate-400 text-sm mb-2">
          [Esqueleto Estructural Preparado para Gráficos Recharts / PrimeReact Charts]
        </div>
        <p className="text-xs text-slate-500">
          Los widgets se enlazarán a los endpoints de agregación analítica de la API.
        </p>
      </div>
    </div>
  );
}
