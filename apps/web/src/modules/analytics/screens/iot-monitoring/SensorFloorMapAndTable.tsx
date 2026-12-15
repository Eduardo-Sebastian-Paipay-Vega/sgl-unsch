'use client';

import React, { useState } from 'react';
import { Card } from 'primereact/card';
import { SelectButton } from 'primereact/selectbutton';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Map as MapIcon, Table2, CheckCircle2, AlertTriangle, AlertOctagon, Radio } from 'lucide-react';
import type {
  EnvironmentalSensorNodeDTO,
  ThresholdStatus
} from '@/modules/analytics/adapters/iot-map.adapter';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface SensorFloorMapAndTableProps {
  sensores: EnvironmentalSensorNodeDTO[];
  nombreLab: string;
}

type SensorViewMode = 'MAP' | 'TABLE';

const VIEW_OPTIONS: { label: string; value: SensorViewMode; icon: React.ReactNode }[] = [
  { label: 'Plano 2D', value: 'MAP', icon: <MapIcon className="w-4 h-4 mr-1.5" aria-hidden="true" /> },
  { label: 'Tabla Accesible', value: 'TABLE', icon: <Table2 className="w-4 h-4 mr-1.5" aria-hidden="true" /> }
];

const STATUS_STYLE: Record<
  ThresholdStatus,
  { fill: string; label: string; severity: 'success' | 'warning' | 'danger'; icon: React.ReactNode }
> = {
  NORMAL: {
    fill: 'var(--utilities-success)',
    label: 'Normal',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  PREVENTIVO: {
    fill: 'var(--utilities-warning)',
    label: 'Preventivo',
    severity: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  CRITICO: {
    fill: 'var(--utilities-error)',
    label: 'Crítico',
    severity: 'danger',
    icon: <AlertOctagon className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  }
};

/** Respaldo: un estado de sensor desconocido se pinta como normal con su código, sin romper el mapa. */
function sensorStyle(estado: ThresholdStatus) {
  return STATUS_STYLE[estado] ?? { ...STATUS_STYLE.NORMAL, label: fallbackLabel(estado) };
}

function formatHeartbeat(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function SensorFloorMapAndTable({ sensores, nombreLab }: SensorFloorMapAndTableProps) {
  const [viewMode, setViewMode] = useState<SensorViewMode>('MAP');
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(null);

  const selectedSensor = sensores.find((s) => s.id === selectedSensorId) ?? null;

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Radio className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
            <span>Ubicación de Sensores IoT en Sala</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Distribución espacial de nodos de telemetría y umbrales configurados en {nombreLab}.
          </p>
        </div>

        <SelectButton
          value={viewMode}
          options={VIEW_OPTIONS}
          optionLabel="label"
          optionValue="value"
          onChange={(e) => {
            if (e.value) setViewMode(e.value as SensorViewMode);
          }}
          itemTemplate={(opt: (typeof VIEW_OPTIONS)[number]) => (
            <span className="inline-flex items-center min-h-[28px] px-1 text-xs font-medium">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          )}
          aria-label="Cambiar entre Plano 2D y Tabla Accesible de sensores"
          className="min-h-[44px]"
        />
      </div>

      {viewMode === 'MAP' ? (
        <div className="space-y-3">
          <div className="w-full overflow-x-auto rounded-xl border border-border bg-accent-ivory p-2">
            <svg
              viewBox="0 0 920 440"
              className="w-full min-w-[460px] h-auto select-none"
              style={{ transform: 'translate3d(0, 0, 0)', willChange: 'transform' }}
              role="region"
              aria-label={`Plano 2D de sensores IoT de ${nombreLab}`}
            >
              <defs>
                <pattern id="iot-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="var(--secondary-colors-gray-200)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>

              <rect
                x="12"
                y="12"
                width="896"
                height="416"
                rx="12"
                fill="var(--card)"
                stroke="var(--secondary-colors-gray-300)"
                strokeWidth="2"
              />
              <rect x="20" y="20" width="880" height="400" rx="8" fill="url(#iot-grid)" />

              {/* Zonas técnicas referenciales */}
              <rect
                x="70"
                y="70"
                width="240"
                height="140"
                rx="8"
                fill="var(--secondary-colors-gray-100)"
                stroke="var(--secondary-colors-gray-300)"
                strokeDasharray="4 4"
              />
              <text x="190" y="92" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--secondary-colors-gray-600)">
                Zona Racks / Equipos
              </text>

              <rect
                x="340"
                y="90"
                width="240"
                height="280"
                rx="8"
                fill="var(--secondary-colors-gray-100)"
                stroke="var(--secondary-colors-gray-300)"
                strokeDasharray="4 4"
              />
              <text x="460" y="112" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--secondary-colors-gray-600)">
                Pasillo Central / Ambiente
              </text>

              <rect
                x="620"
                y="70"
                width="230"
                height="140"
                rx="8"
                fill="var(--secondary-colors-gray-100)"
                stroke="var(--secondary-colors-gray-300)"
                strokeDasharray="4 4"
              />
              <text x="735" y="92" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--secondary-colors-gray-600)">
                Tablero Eléctrico / UPS
              </text>

              {sensores.map((sen) => {
                const st = sensorStyle(sen.estado);
                const isSelected = selectedSensorId === sen.id;
                return (
                  <g
                    key={sen.id}
                    transform={`translate(${sen.x}, ${sen.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Sensor ${sen.codigoSensor} (${sen.zona}): ${sen.valor} ${sen.unidad}, estado ${st.label}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSensorId(sen.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSensorId(sen.id);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <circle r="28" fill="transparent" />
                    <circle
                      r={isSelected ? 26 : 22}
                      fill="var(--card)"
                      stroke={st.fill}
                      strokeWidth={isSelected ? 3.5 : 2.5}
                    />
                    <circle r="7" cx="0" cy="-8" fill={st.fill} />
                    <text
                      x="0"
                      y="10"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--secondary-colors-gray-900)"
                      className="tabular-nums"
                    >
                      {sen.valor} {sen.unidad}
                    </text>
                    <text
                      x="0"
                      y="36"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--secondary-colors-gray-700)"
                      className="tabular-nums"
                    >
                      {sen.codigoSensor}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selectedSensor && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 rounded-lg border border-border bg-accent-ivory/70 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="font-bold text-foreground tabular-nums">
                  {selectedSensor.codigoSensor} · {selectedSensor.zona}
                </div>
                <div className="text-muted-foreground tabular-nums">
                  Lectura actual: <strong className="text-foreground">{selectedSensor.valor} {selectedSensor.unidad}</strong> · Umbral crítico: {selectedSensor.umbralCritico} {selectedSensor.unidad}
                </div>
              </div>
              <Tag
                severity={sensorStyle(selectedSensor.estado).severity}
                value={
                  <span className="inline-flex items-center text-xs font-semibold">
                    {sensorStyle(selectedSensor.estado).icon}
                    <span>{sensorStyle(selectedSensor.estado).label}</span>
                  </span>
                }
              />
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <DataTable
            value={sensores}
            dataKey="id"
            size="small"
            stripedRows
            emptyMessage="No hay sensores registrados en esta sala."
            aria-label="Tabla accesible de sensores ambientales IoT"
          >
            <Column
              field="codigoSensor"
              header="Sensor"
              sortable
              body={(row: EnvironmentalSensorNodeDTO) => (
                <span className="font-bold text-foreground tabular-nums">{row.codigoSensor}</span>
              )}
            />
            <Column field="zona" header="Zona Física" />
            <Column field="variable" header="Variable" />
            <Column
              header="Lectura Actual"
              body={(row: EnvironmentalSensorNodeDTO) => (
                <span className="font-bold tabular-nums text-foreground">
                  {row.valor} {row.unidad}
                </span>
              )}
            />
            <Column
              header="Umbral Crítico"
              body={(row: EnvironmentalSensorNodeDTO) => (
                <span className="tabular-nums text-muted-foreground">
                  &gt; {row.umbralCritico} {row.unidad}
                </span>
              )}
            />
            <Column
              header="Coordenadas (X, Y)"
              body={(row: EnvironmentalSensorNodeDTO) => (
                <span className="tabular-nums text-xs text-muted-foreground">
                  ({row.x}, {row.y})
                </span>
              )}
            />
            <Column
              field="estado"
              header="Estado"
              body={(row: EnvironmentalSensorNodeDTO) => {
                const st = sensorStyle(row.estado);
                return (
                  <Tag
                    severity={st.severity}
                    value={
                      <span className="inline-flex items-center text-xs font-semibold">
                        {st.icon}
                        <span>{st.label}</span>
                      </span>
                    }
                  />
                );
              }}
            />
            <Column
              header="Último Latido"
              body={(row: EnvironmentalSensorNodeDTO) => (
                <span className="tabular-nums text-xs text-muted-foreground">
                  {formatHeartbeat(row.ultimoLatido)}
                </span>
              )}
            />
          </DataTable>
        </div>
      )}
    </Card>
  );
}
