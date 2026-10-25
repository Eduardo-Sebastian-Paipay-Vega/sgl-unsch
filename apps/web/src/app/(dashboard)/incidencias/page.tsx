export default function IncidenciasPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-[#002855]">
          Mesa de Ayuda Técnica y SST UNSCH
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M3: Tickets OTIC, Mantenimiento Preventivo/Correctivo y Bioseguridad (RF-018 a RF-032)
        </p>
      </header>

      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-2">
          Priorización de Averías y Protocolo Invariante CR-02
        </h2>
        <p className="text-xs text-slate-600">
          Toda orden de mantenimiento con resultado fallido bloquea automáticamente la reapertura como operativo y notifica de inmediato a la jefatura de OTIC.
        </p>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm text-center">
        <div className="text-slate-400 text-sm mb-2">
          [Esqueleto Estructural Preparado para Lista de Tickets y Modal de Diagnóstico]
        </div>
        <p className="text-xs text-slate-500">
          La interfaz consumirá el endpoint GET /api/v1/incidents y WebSockets para alertas en tiempo real.
        </p>
      </div>
    </div>
  );
}
