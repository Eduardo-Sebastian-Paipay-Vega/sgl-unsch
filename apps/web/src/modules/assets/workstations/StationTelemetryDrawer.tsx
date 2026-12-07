'use client';

/**
 * CMP-004 StationTelemetryDrawer (SCR-016 · RF-056 · CU-ACT-56).
 * Sidebar derecho (760 px desktop, ancho completo en móvil) con Knob readOnly de
 * CPU/RAM/Disco, secciones hardware_specs, red_specs, sistema_operativo,
 * bios_serial y recibido_en.
 *
 * Los comandos remotos a estaciones se retiraron: la operación
 * está prohibida por reglas de negocio. `canCommand` se conserva en la firma por
 * compatibilidad, sin efecto.
 *
 * RN-ACT-40: solo telemetría técnica, nunca datos personales.
 * RN-ACT-38: el token de ingesta nunca se muestra en claro (solo huella del hash).
 */
import React from 'react';
import { Sidebar } from 'primereact/sidebar';
import { Knob } from 'primereact/knob';
import { Divider } from 'primereact/divider';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import type { Toast } from 'primereact/toast';
import { Lock, Settings2, ShieldCheck } from 'lucide-react';
import {
  UMBRAL_DISCO_LIBRE_PCT,
  type TelemetriaEstacionDTO
} from '../adapters/workstations-telemetry.types';
import { ErrorPanel, formatDateTime } from '../ops-shared/components';
import type { AsyncQuery } from '../ops-shared/hooks';
import { EstadoEstacionTag, MOTIVO_LABEL, heartbeatText } from './workstation-visuals';

const CONDICION_TECNICA_LABEL: Record<string, string> = {
  OPERATIVO: 'Operativo',
  EN_FALLA: 'En falla',
  EN_MANTENIMIENTO: 'En mantenimiento'
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-0.5 py-1.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-600">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-gray-900">{children}</dd>
    </div>
  );
}

function Section({ title, code, children }: { title: string; code?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <Divider align="left" className="my-3">
        <span className="flex items-baseline gap-2 bg-card px-1">
          <span className="text-sm font-semibold text-brand-secondary">{title}</span>
          {code ? <code className="text-xs text-gray-500">{code}</code> : null}
        </span>
      </Divider>
      <dl className="flex flex-col">{children}</dl>
    </section>
  );
}

function Gauge({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <Knob
        value={value}
        readOnly
        min={0}
        max={100}
        size={104}
        strokeWidth={10}
        valueTemplate="{value}%"
        valueColor={danger ? 'var(--utilities-error)' : 'var(--brand-primary)'}
        rangeColor="var(--secondary-colors-gray-200)"
        textColor="var(--secondary-colors-gray-900)"
        aria-label={`${label}: ${value} %`}
        className="tabular-nums"
      />
      <span className="text-xs font-semibold text-gray-700">{label}</span>
    </div>
  );
}

function DrawerSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Cargando telemetría" className="flex flex-col gap-4">
      <span className="sr-only">Cargando telemetría…</span>
      <div className="flex justify-around" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} shape="circle" size="6.5rem" />
        ))}
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} height="0.9rem" width={`${60 + ((i * 13) % 35)}%`} aria-hidden="true" />
      ))}
    </div>
  );
}

export function StationTelemetryDrawer({
  visible,
  puestoId,
  codigoSala,
  query,
  isMobile,
  canConfigure,
  onHide,
  onConfigure
}: {
  visible: boolean;
  /** Puesto abierto; evita mostrar la lectura de otro puesto durante la carga. */
  puestoId: string | null;
  codigoSala: string;
  query: AsyncQuery<TelemetriaEstacionDTO>;
  isMobile: boolean;
  /** Sin efecto: los comandos remotos están prohibidos. */
  canCommand?: boolean;
  canConfigure: boolean;
  toast?: React.RefObject<Toast | null>;
  onHide: () => void;
  onConfigure: (t: TelemetriaEstacionDTO) => void;
}) {
  const t = query.data && query.data.puesto_id === puestoId ? query.data : undefined;

  const hw = t?.lectura?.hardware_specs;
  const red = t?.lectura?.red_specs;
  const discoLibre = hw ? 100 - hw.disco_usado_pct : null;

  return (
    <>
      <Sidebar
        visible={visible}
        position="right"
        onHide={onHide}
        blockScroll={false}
        closeOnEscape
        dismissable
        ariaCloseLabel="Cerrar detalle de telemetría"
        style={{ width: isMobile ? '100vw' : 'min(760px, 85vw)' }}
        header={
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold text-brand-secondary">
              {t ? `Puesto ${t.codigo_puesto}` : 'Detalle de estación'} <span className="text-sm font-medium text-gray-600">· {codigoSala}</span>
            </h2>
            <p className="text-xs text-gray-500">RF-056 · CU-ACT-56</p>
          </div>
        }
      >
        <div className="flex flex-col gap-4 pb-4">
          <Message
            severity="info"
            className="w-full justify-start"
            content={
              <p className="flex items-center gap-2 text-sm">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>Telemetría técnica sin datos personales — RN-ACT-40.</span>
              </p>
            }
          />

          {!t && query.status !== 'error' ? (
            <DrawerSkeleton />
          ) : query.status === 'error' && !t ? (
            <ErrorPanel error={query.error} onRetry={query.reload} title="No se pudo cargar la telemetría de la estación" />
          ) : t ? (
            <>
              {query.status === 'error' ? (
                <Message severity="warn" text="No se pudo actualizar; se muestra la última lectura recibida." className="w-full justify-start" />
              ) : null}
              <div className="flex flex-wrap items-center gap-2" aria-live="polite">
                <EstadoEstacionTag estado={t.estado} />
                <span className="text-sm tabular-nums text-gray-700">Último heartbeat: {heartbeatText(t.minutos_desde_heartbeat)}</span>
                {t.condicion === 'INHABILITADO' ? <Tag severity="secondary" icon={<Lock aria-hidden="true" className="mr-1 h-3.5 w-3.5" />} value="Puesto inhabilitado" className="text-xs" /> : null}
              </div>
              {t.motivos_alerta.length > 0 ? (
                <Message
                  severity="error"
                  className="w-full justify-start"
                  content={
                    <ul className="list-disc pl-5 text-sm">
                      {t.motivos_alerta.map((m) => (
                        <li key={m}>{MOTIVO_LABEL[m]}</li>
                      ))}
                    </ul>
                  }
                />
              ) : null}

              {t.lectura && hw && red ? (
                <>
                  <div className="grid grid-cols-3 gap-2 rounded-brand border border-gray-200 bg-accent-ivory p-3">
                    <Gauge label="CPU" value={hw.cpu_uso_pct} />
                    <Gauge label="RAM" value={hw.ram_uso_pct} />
                    <Gauge label="Disco usado" value={hw.disco_usado_pct} danger={discoLibre !== null && discoLibre < UMBRAL_DISCO_LIBRE_PCT} />
                  </div>
                  {hw.estado_energia === 'APAGADO' ? (
                    <p className="text-xs text-gray-600">El agente reportó apagado ordenado; CPU y RAM corresponden a la última lectura.</p>
                  ) : null}

                  <Section title="Equipo vinculado" code="activos">
                    {t.activo ? (
                      <>
                        <Row label="Código institucional"><span className="tabular-nums">{t.activo.codigo_institucional}</span></Row>
                        <Row label="Marca y modelo">{t.activo.marca} {t.activo.modelo}</Row>
                        <Row label="Condición técnica">{CONDICION_TECNICA_LABEL[t.activo.condicion_tecnica] ?? t.activo.condicion_tecnica}</Row>
                      </>
                    ) : (
                      <Row label="Equipo">Sin equipo vinculado</Row>
                    )}
                  </Section>

                  <Section title="Hardware" code="hardware_specs">
                    <Row label="Procesador">{hw.cpu_modelo} · <span className="tabular-nums">{hw.cpu_nucleos}</span> núcleos</Row>
                    <Row label="Memoria RAM"><span className="tabular-nums">{hw.ram_total_gb} GB</span></Row>
                    <Row label="Almacenamiento">
                      <span className="tabular-nums">
                        {hw.disco_total_gb} GB · {discoLibre} % libre
                      </span>
                    </Row>
                    <Row label="Energía">{hw.estado_energia === 'APAGADO' ? 'Apagado' : 'Encendido'}</Row>
                  </Section>

                  <Section title="Red" code="red_specs">
                    <Row label="Hostname del equipo"><span className="tabular-nums">{red.hostname}</span></Row>
                    <Row label="Dirección IPv4"><span className="tabular-nums">{red.ipv4}</span></Row>
                    <Row label="MAC"><span className="tabular-nums">{red.mac}</span></Row>
                    <Row label="Conexión">
                      {red.tipo_conexion === 'ETHERNET' ? 'Ethernet' : 'Wi-Fi'} · <span className="tabular-nums">{red.velocidad_mbps.toLocaleString('es-PE')} Mbps</span>
                    </Row>
                  </Section>

                  <Section title="Sistema operativo" code="sistema_operativo">
                    <Row label="Versión">{t.lectura.sistema_operativo}</Row>
                  </Section>

                  <Section title="Identificación de la lectura" code="bios_serial · recibido_en">
                    <Row label="Serie BIOS"><span className="tabular-nums">{t.lectura.bios_serial}</span></Row>
                    <Row label="Recibido en"><span className="tabular-nums">{formatDateTime(t.lectura.recibido_en)}</span></Row>
                    {t.token_ingesta ? (
                      <Row label="Token de ingesta">
                        {t.token_ingesta.descripcion} · huella SHA-256 <code className="tabular-nums">{t.token_ingesta.huella_hash}…</code>
                        <span className="mt-0.5 block text-xs text-gray-600">El token en claro nunca se muestra (RN-ACT-38).</span>
                      </Row>
                    ) : null}
                  </Section>
                </>
              ) : (
                <Message severity="warn" text="Esta estación aún no ha enviado telemetría. Verifique que el agente local esté instalado y con un token de ingesta vigente." className="w-full justify-start" />
              )}

              <Section title="Componentes del puesto" code="RF-053 · R3">
                <Row label="Monitor">{t.componentes.monitor_codigo ?? '—'}</Row>
                <Row label="Periféricos">{t.componentes.perifericos ?? '—'}</Row>
              </Section>

              {canConfigure ? (
                <div className="sticky bottom-0 -mx-1 flex flex-col gap-2 border-t border-gray-200 bg-card px-1 pt-3 sm:flex-row sm:flex-wrap [&_.p-button]:min-h-[44px]">
                  <Button
                    type="button"
                    label="Configurar puesto"
                    icon={<Settings2 aria-hidden="true" className="mr-2 h-4 w-4" />}
                    severity="secondary"
                    outlined
                    onClick={() => onConfigure(t)}
                  />
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </Sidebar>
    </>
  );
}
