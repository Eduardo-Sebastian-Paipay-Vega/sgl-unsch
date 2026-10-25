export default function ActivosPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-[#002855]">
          Inventario y Patrimonio de Laboratorios
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M2: Hardware, Códigos QR, Traslados y Conciliación MEF (RF-007 a RF-017, RF-041 a RF-043)
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Estado Operativo</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">--</div>
          <div className="text-xs text-slate-400 mt-1">Equipos en condición operativa</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">En Mantenimiento</div>
          <div className="mt-2 text-2xl font-black text-amber-600">--</div>
          <div className="text-xs text-slate-400 mt-1">En orden de servicio técnico</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Códigos QR Emitidos</div>
          <div className="mt-2 text-2xl font-black text-[#002855]">--</div>
          <div className="text-xs text-slate-400 mt-1">Etiquetados con código patrimonial</div>
        </div>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm text-center">
        <div className="text-slate-400 text-sm mb-2">
          [Esqueleto Estructural Preparado para Tabla Dinámica PrimeReact]
        </div>
        <p className="text-xs text-slate-500">
          Los filtros por facultad, laboratorio y código patrimonial se conectarán al endpoint GET /api/v1/assets.
        </p>
      </div>
    </div>
  );
}
