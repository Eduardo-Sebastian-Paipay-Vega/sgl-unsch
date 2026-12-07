'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { InputNumber } from 'primereact/inputnumber';
import { ZoomIn, ZoomOut, RotateCcw, Move, CheckCircle2, XCircle, Wrench, Ban } from 'lucide-react';
import type {
  LabWorkstationNodeDTO,
  WorkstationVisualState
} from '@/modules/analytics/adapters/iot-map.adapter';

export interface Interactive2DCanvasProps {
  width: number;
  height: number;
  puestos: LabWorkstationNodeDTO[];
  editMode: boolean;
  selectedId: string | null;
  onSelectWorkstation: (node: LabWorkstationNodeDTO, anchorEl: HTMLElement | null) => void;
  onUpdateCoordinates: (id: string, x: number, y: number) => void;
  onValidationErrorChange?: (hasErrors: boolean) => void;
  nodeButtonRefs?: React.MutableRefObject<Record<string, SVGGElement | null>>;
}

const STATE_TOKEN: Record<
  WorkstationVisualState,
  { fill: string; stroke: string; label: string; badgeText: string }
> = {
  OPERATIVO: {
    fill: 'var(--utilities-success)',
    stroke: 'var(--utilities-success)',
    label: 'Operativo',
    badgeText: 'OK'
  },
  EN_FALLA: {
    fill: 'var(--utilities-error)',
    stroke: 'var(--utilities-error)',
    label: 'En Falla',
    badgeText: '!'
  },
  EN_MANTENIMIENTO: {
    fill: 'var(--utilities-warning)',
    stroke: 'var(--utilities-warning)',
    label: 'En Mantenimiento',
    badgeText: 'M'
  },
  INHABILITADO: {
    fill: 'var(--secondary-colors-gray-500)',
    stroke: 'var(--secondary-colors-gray-600)',
    label: 'Inhabilitado',
    badgeText: '—'
  }
};

function renderStateMiniIcon(state: WorkstationVisualState) {
  switch (state) {
    case 'OPERATIVO':
      return <CheckCircle2 className="w-3.5 h-3.5 text-utility-success shrink-0" aria-hidden="true" />;
    case 'EN_FALLA':
      return <XCircle className="w-3.5 h-3.5 text-utility-error shrink-0" aria-hidden="true" />;
    case 'EN_MANTENIMIENTO':
      return <Wrench className="w-3.5 h-3.5 text-utility-warning shrink-0" aria-hidden="true" />;
    case 'INHABILITADO':
      return <Ban className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />;
  }
}

export function Interactive2DCanvas({
  width,
  height,
  puestos,
  editMode,
  selectedId,
  onSelectWorkstation,
  onUpdateCoordinates,
  onValidationErrorChange,
  nodeButtonRefs
}: Interactive2DCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const dragNodeRef = useRef<{ id: string; startClientX: number; startClientY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  // Coordinate input state for selected node in editMode
  const selectedNode = puestos.find((p) => p.id === selectedId) ?? null;
  const [coordXInput, setCoordXInput] = useState<number | null>(selectedNode?.coordenadaX2d ?? null);
  const [coordYInput, setCoordYInput] = useState<number | null>(selectedNode?.coordenadaY2d ?? null);
  const [coordErrors, setCoordErrors] = useState<{ x?: string; y?: string }>({});

  useEffect(() => {
    if (selectedNode) {
      setCoordXInput(selectedNode.coordenadaX2d);
      setCoordYInput(selectedNode.coordenadaY2d);
      setCoordErrors({});
      onValidationErrorChange?.(false);
    } else {
      setCoordXInput(null);
      setCoordYInput(null);
      setCoordErrors({});
      onValidationErrorChange?.(false);
    }
  }, [selectedNode, onValidationErrorChange]);

  const minX = 20;
  const maxX = width - 20;
  const minY = 20;
  const maxY = height - 20;

  const validateCoords = useCallback(
    (xVal: number | null, yVal: number | null) => {
      const nextErr: { x?: string; y?: string } = {};
      if (xVal === null || Number.isNaN(xVal) || xVal < minX || xVal > maxX) {
        nextErr.x = `X debe estar entre ${minX} y ${maxX}.`;
      }
      if (yVal === null || Number.isNaN(yVal) || yVal < minY || yVal > maxY) {
        nextErr.y = `Y debe estar entre ${minY} y ${maxY}.`;
      }
      setCoordErrors(nextErr);
      const hasErr = Boolean(nextErr.x || nextErr.y);
      onValidationErrorChange?.(hasErr);
      return !hasErr;
    },
    [minX, maxX, minY, maxY, onValidationErrorChange]
  );

  const commitNumericCoords = (xVal: number | null, yVal: number | null) => {
    if (!selectedNode) return;
    if (validateCoords(xVal, yVal) && xVal !== null && yVal !== null) {
      onUpdateCoordinates(selectedNode.id, Math.round(xVal), Math.round(yVal));
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom((z) => Math.min(2.4, Math.max(0.5, Number((z + delta).toFixed(2)))));
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ws-node="true"]')) return;
    setIsPanning(true);
    panStartRef.current = { clientX: e.clientX, clientY: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragNodeRef.current && editMode) {
      const rect = viewportRef.current?.getBoundingClientRect();
      const scaleFactorX = rect ? width / (rect.width * zoom) : 1 / zoom;
      const scaleFactorY = rect ? height / (rect.height * zoom) : 1 / zoom;
      const dx = (e.clientX - dragNodeRef.current.startClientX) * scaleFactorX;
      const dy = (e.clientY - dragNodeRef.current.startClientY) * scaleFactorY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragNodeRef.current.moved = true;
      }
      const nextX = Math.min(maxX, Math.max(minX, Math.round(dragNodeRef.current.origX + dx)));
      const nextY = Math.min(maxY, Math.max(minY, Math.round(dragNodeRef.current.origY + dy)));
      onUpdateCoordinates(dragNodeRef.current.id, nextX, nextY);
      return;
    }
    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.clientX;
      const dy = e.clientY - panStartRef.current.clientY;
      setPan({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
    }
  };

  const handleViewportPointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
    dragNodeRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = { dist: Math.hypot(dx, dy), startZoom: zoom };
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        handleResetView();
      }
      lastTapRef.current = now;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const nextDist = Math.hypot(dx, dy);
      const ratio = nextDist / Math.max(1, pinchRef.current.dist);
      setZoom(Math.min(2.4, Math.max(0.5, Number((pinchRef.current.startZoom * ratio).toFixed(2)))));
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  const handleNodeKeyDown = (e: React.KeyboardEvent<SVGGElement>, node: LabWorkstationNodeDTO) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectWorkstation(node, e.currentTarget as unknown as HTMLElement);
      return;
    }
    if (!editMode) return;
    const step = e.shiftKey ? 20 : 5;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onUpdateCoordinates(node.id, Math.min(maxX, node.coordenadaX2d + step), node.coordenadaY2d);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onUpdateCoordinates(node.id, Math.max(minX, node.coordenadaX2d - step), node.coordenadaY2d);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onUpdateCoordinates(node.id, node.coordenadaX2d, Math.min(maxY, node.coordenadaY2d + step));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onUpdateCoordinates(node.id, node.coordenadaX2d, Math.max(minY, node.coordenadaY2d - step));
    }
  };

  return (
    <Card className="border border-border shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Move className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
          <span>
            {editMode
              ? 'Arrastra los puestos o usa flechas del teclado para reubicar. Clic para editar coordenadas.'
              : 'Arrastra el plano para desplazarte o selecciona un puesto para inspeccionar su activo.'}
          </span>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span className="text-xs font-semibold text-foreground tabular-nums px-2">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            outlined
            size="small"
            icon={<ZoomOut className="w-4 h-4" aria-hidden="true" />}
            onClick={handleZoomOut}
            aria-label="Alejar mapa"
            className="min-h-[44px] min-w-[44px]"
          />
          <Button
            type="button"
            outlined
            size="small"
            icon={<ZoomIn className="w-4 h-4" aria-hidden="true" />}
            onClick={handleZoomIn}
            aria-label="Acercar mapa"
            className="min-h-[44px] min-w-[44px]"
          />
          <Button
            type="button"
            outlined
            size="small"
            icon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
            onClick={handleResetView}
            aria-label="Restablecer vista"
            className="min-h-[44px] min-w-[44px]"
          />
        </div>
      </div>

      {/* Lienzo 2D 60fps */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerLeave={handleViewportPointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative w-full min-h-[420px] md:min-h-[480px] lg:min-h-[560px] rounded-xl border border-border bg-accent-ivory overflow-hidden touch-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            willChange: 'transform'
          }}
          className="w-full h-full flex items-center justify-center transition-transform duration-75 ease-out"
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-h-[560px] select-none"
            role="region"
            aria-label={`Plano 2D interactivo con ${puestos.length} puestos de trabajo`}
          >
            <defs>
              <pattern id="lab-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="var(--secondary-colors-gray-200)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Fondo y perímetro de sala */}
            <rect
              x="8"
              y="8"
              width={width - 16}
              height={height - 16}
              rx="14"
              fill="var(--card)"
              stroke="var(--secondary-colors-gray-300)"
              strokeWidth="2"
            />
            <rect
              x="16"
              y="16"
              width={width - 32}
              height={height - 32}
              rx="10"
              fill="url(#lab-grid-pattern)"
            />

            {/* Zona de pizarra / docente */}
            <rect
              x={width / 2 - 140}
              y="22"
              width="280"
              height="22"
              rx="6"
              fill="var(--brand-primary)"
              opacity="0.14"
              stroke="var(--brand-primary)"
              strokeWidth="1.5"
            />
            <text
              x={width / 2}
              y="37"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="var(--brand-primary)"
            >
              ESTACIÓN DOCENTE / PIZARRA
            </text>

            {/* Puestos de trabajo */}
            {puestos.map((node) => {
              const token = STATE_TOKEN[node.estadoVisual];
              const isSelected = selectedId === node.id;
              const ariaText = `Puesto ${node.codigoPuesto}: ${token.label}${
                node.activo ? `, activo ${node.activo.codigoInstitucional}` : ', sin activo asignado'
              }`;

              return (
                <g
                  key={node.id}
                  ref={(el) => {
                    if (nodeButtonRefs) nodeButtonRefs.current[node.id] = el;
                  }}
                  data-ws-node="true"
                  transform={`translate(${node.coordenadaX2d}, ${node.coordenadaY2d})`}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaText}
                  aria-pressed={isSelected}
                  onKeyDown={(e) => handleNodeKeyDown(e, node)}
                  onPointerDown={(e) => {
                    if (!editMode) return;
                    e.stopPropagation();
                    dragNodeRef.current = {
                      id: node.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: node.coordenadaX2d,
                      origY: node.coordenadaY2d,
                      moved: false
                    };
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (dragNodeRef.current?.moved) return;
                    onSelectWorkstation(node, e.currentTarget as unknown as HTMLElement);
                  }}
                  className={`${editMode ? 'cursor-move' : 'cursor-pointer'} outline-none focus-visible:opacity-100`}
                >
                  {/* Hit area táctil >= 44x44 */}
                  <rect x="-32" y="-26" width="64" height="52" rx="10" fill="transparent" />

                  {isSelected && (
                    <rect
                      x="-33"
                      y="-27"
                      width="66"
                      height="54"
                      rx="11"
                      fill="none"
                      stroke="var(--brand-primary)"
                      strokeWidth="3"
                    />
                  )}

                  <rect
                    x="-28"
                    y="-22"
                    width="56"
                    height="44"
                    rx="8"
                    fill="var(--card)"
                    stroke={token.stroke}
                    strokeWidth={isSelected ? 2.5 : 2}
                  />

                  {/* Barra superior de estado */}
                  <rect
                    x="-28"
                    y="-22"
                    width="56"
                    height="10"
                    rx="4"
                    fill={token.fill}
                    opacity="0.9"
                  />

                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--secondary-colors-gray-900)"
                    className="tabular-nums"
                  >
                    {node.codigoPuesto}
                  </text>

                  <text
                    x="0"
                    y="16"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="600"
                    fill="var(--secondary-colors-gray-600)"
                    className="tabular-nums"
                  >
                    {token.badgeText} · ({node.coordenadaX2d},{node.coordenadaY2d})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Editor numérico de coordenadas en modo edición */}
      {editMode && selectedNode && (
        <div className="mt-4 p-4 rounded-xl border border-border bg-accent-ivory/60 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {renderStateMiniIcon(selectedNode.estadoVisual)}
              <span className="text-sm font-bold text-foreground">
                Editando puesto <span className="tabular-nums">{selectedNode.codigoPuesto}</span>
              </span>
              <span
                className="ws-label-tooltip text-xs text-muted-foreground truncate max-w-[240px]"
                data-pr-tooltip={selectedNode.etiqueta}
              >
                {selectedNode.etiqueta}
              </span>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              Límites válidos: X [{minX}–{maxX}], Y [{minY}–{maxY}]
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="coord-x-input" className="block text-xs font-semibold text-foreground mb-1">
                Coordenada X (2D)
              </label>
              <InputNumber
                inputId="coord-x-input"
                value={coordXInput}
                onValueChange={(e) => {
                  const v = e.value ?? null;
                  setCoordXInput(v);
                  if (coordErrors.x) {
                    validateCoords(v, coordYInput);
                  }
                }}
                onBlur={() => commitNumericCoords(coordXInput, coordYInput)}
                useGrouping={false}
                className="w-full"
                inputClassName="w-full min-h-[44px] tabular-nums"
                invalid={Boolean(coordErrors.x)}
                aria-invalid={Boolean(coordErrors.x)}
                aria-describedby={coordErrors.x ? 'coord-x-error' : undefined}
              />
              {coordErrors.x && (
                <p id="coord-x-error" role="alert" className="text-xs text-utility-error mt-1 font-medium">
                  {coordErrors.x}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="coord-y-input" className="block text-xs font-semibold text-foreground mb-1">
                Coordenada Y (2D)
              </label>
              <InputNumber
                inputId="coord-y-input"
                value={coordYInput}
                onValueChange={(e) => {
                  const v = e.value ?? null;
                  setCoordYInput(v);
                  if (coordErrors.y) {
                    validateCoords(coordXInput, v);
                  }
                }}
                onBlur={() => commitNumericCoords(coordXInput, coordYInput)}
                useGrouping={false}
                className="w-full"
                inputClassName="w-full min-h-[44px] tabular-nums"
                invalid={Boolean(coordErrors.y)}
                aria-invalid={Boolean(coordErrors.y)}
                aria-describedby={coordErrors.y ? 'coord-y-error' : undefined}
              />
              {coordErrors.y && (
                <p id="coord-y-error" role="alert" className="text-xs text-utility-error mt-1 font-medium">
                  {coordErrors.y}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
