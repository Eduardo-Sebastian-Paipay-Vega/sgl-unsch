import type { NotificationData, NotificationKind, NotificationMessage, RenderedEmail } from './types';

/** Campos obligatorios por tipo; una plantilla nunca se renderiza con datos incompletos. */
const REQUIRED_FIELDS: Record<NotificationKind, readonly string[]> = {
  PASSWORD_RESET: ['nombre', 'enlace', 'minutosVigencia'],
  WARRANTY_EXPIRING: ['activoCodigo', 'proveedor', 'numeroContrato', 'fechaFin', 'diasRestantes'],
  CALIBRATION_DUE: ['activoCodigo', 'proximaCalibracion', 'diasRestantes'],
  STOCK_LOW: ['codigo', 'nombre', 'stockActual', 'stockMinimo', 'unidad']
};

export class TemplateDataError extends Error {
  readonly code = 'TEMPLATE_DATA_INVALID';
}

export function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function assertData(kind: NotificationKind, data: NotificationData): void {
  for (const field of REQUIRED_FIELDS[kind]) {
    const v = data[field];
    if (v === undefined || v === null || String(v).trim() === '') {
      throw new TemplateDataError(`Falta el campo "${field}" para ${kind}`);
    }
  }
  if (kind === 'PASSWORD_RESET') {
    let url: URL;
    try {
      url = new URL(String(data.enlace));
    } catch {
      throw new TemplateDataError('El enlace de recuperación no es una URL válida');
    }
    if (url.protocol !== 'https:') throw new TemplateDataError('El enlace de recuperación debe usar https');
  }
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

function dueSentence(dias: number): string {
  if (dias <= 0) return 'vence hoy o ya venció';
  return `vence en ${dias} ${plural(dias, 'día', 'días')}`;
}

function layout(title: string, bodyHtml: string, footer: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#FAF7F3;font-family:Arial,Helvetica,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:6px;overflow:hidden">
<tr><td style="background:#4F000B;color:#fff;padding:16px 24px;font-size:16px;font-weight:bold">SGL-UNSCH · Laboratorios</td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 16px;font-size:18px;color:#4F000B">${escapeHtml(title)}</h1>${bodyHtml}</td></tr>
<tr><td style="padding:12px 24px;background:#f3eee8;font-size:12px;color:#555">${escapeHtml(footer)}</td></tr>
</table></td></tr></table></body></html>`;
}

const FOOTER_AUTO = 'Mensaje automático del Sistema de Gestión Integral de Laboratorios de la UNSCH. No responda a este correo.';

/** Renderiza asunto, texto plano y HTML de un aviso. Todo valor dinámico se escapa. */
export function renderNotification(message: Pick<NotificationMessage, 'kind' | 'data'>): RenderedEmail {
  const { kind, data } = message;
  assertData(kind, data);

  switch (kind) {
    case 'PASSWORD_RESET': {
      const min = Number(data.minutosVigencia);
      const text = [
        `Hola ${data.nombre},`,
        '',
        'Recibimos una solicitud para restablecer la contraseña de su cuenta del SGL-UNSCH.',
        `Abra este enlace en los próximos ${min} minutos (sirve una sola vez):`,
        String(data.enlace),
        '',
        'Si usted no la solicitó, ignore este mensaje: su contraseña actual no cambia.',
        '',
        FOOTER_AUTO
      ].join('\n');
      const html = layout(
        'Restablecer contraseña',
        `<p>Hola ${escapeHtml(data.nombre!)},</p>
<p>Recibimos una solicitud para restablecer la contraseña de su cuenta del SGL-UNSCH.</p>
<p><a href="${escapeHtml(data.enlace!)}" style="display:inline-block;background:#7A1E30;color:#fff;padding:10px 18px;border-radius:4px;text-decoration:none">Crear nueva contraseña</a></p>
<p style="font-size:13px">El enlace vale ${escapeHtml(min)} minutos y sirve una sola vez. Si el botón no funciona, copie esta dirección en el navegador:<br>${escapeHtml(data.enlace!)}</p>
<p style="font-size:13px">Si usted no lo solicitó, ignore este mensaje: su contraseña actual no cambia.</p>`,
        FOOTER_AUTO
      );
      return { subject: 'Restablecer su contraseña — SGL-UNSCH', text, html };
    }
    case 'WARRANTY_EXPIRING': {
      const dias = Number(data.diasRestantes);
      const frase = dueSentence(dias);
      const lines: Array<[string, string | number]> = [
        ['Activo', data.activoCodigo!],
        ['Proveedor', data.proveedor!],
        ['Contrato', data.numeroContrato!],
        ['Fin de garantía', data.fechaFin!]
      ];
      return {
        subject: `Garantía ${dias <= 0 ? 'vencida' : `por vencer (${dias} ${plural(dias, 'día', 'días')})`} — ${data.activoCodigo}`,
        text: [`La garantía del activo ${data.activoCodigo} ${frase}.`, '', ...lines.map(([k, v]) => `${k}: ${v}`), '', 'Gestione el reclamo o la renovación antes del vencimiento.', '', FOOTER_AUTO].join('\n'),
        html: layout(
          'Garantía por vencer',
          `<p>La garantía del activo <strong>${escapeHtml(data.activoCodigo!)}</strong> ${escapeHtml(frase)}.</p>${table(lines)}<p style="font-size:13px">Gestione el reclamo o la renovación antes del vencimiento.</p>`,
          FOOTER_AUTO
        )
      };
    }
    case 'CALIBRATION_DUE': {
      const dias = Number(data.diasRestantes);
      const frase = dueSentence(dias);
      const lines: Array<[string, string | number]> = [
        ['Instrumento', data.activoCodigo!],
        ['Próxima calibración', data.proximaCalibracion!]
      ];
      return {
        subject: `Calibración ${dias <= 0 ? 'vencida' : `próxima (${dias} ${plural(dias, 'día', 'días')})`} — ${data.activoCodigo}`,
        text: [`La calibración del instrumento ${data.activoCodigo} ${frase}.`, '', ...lines.map(([k, v]) => `${k}: ${v}`), '', 'Un instrumento con calibración vencida no debe usarse para mediciones con valor de evidencia.', '', FOOTER_AUTO].join('\n'),
        html: layout(
          'Calibración próxima',
          `<p>La calibración del instrumento <strong>${escapeHtml(data.activoCodigo!)}</strong> ${escapeHtml(frase)}.</p>${table(lines)}<p style="font-size:13px">Un instrumento con calibración vencida no debe usarse para mediciones con valor de evidencia.</p>`,
          FOOTER_AUTO
        )
      };
    }
    case 'STOCK_LOW': {
      const lines: Array<[string, string | number]> = [
        ['Repuesto', `${data.codigo} · ${data.nombre}`],
        ['Stock actual', `${data.stockActual} ${data.unidad}`],
        ['Stock mínimo', `${data.stockMinimo} ${data.unidad}`]
      ];
      return {
        subject: `Stock bajo — ${data.codigo} ${data.nombre}`,
        text: [`El repuesto ${data.codigo} (${data.nombre}) llegó al stock mínimo.`, '', ...lines.map(([k, v]) => `${k}: ${v}`), '', 'Solicite la reposición.', '', FOOTER_AUTO].join('\n'),
        html: layout(
          'Stock en el mínimo',
          `<p>El repuesto <strong>${escapeHtml(data.codigo!)}</strong> (${escapeHtml(data.nombre!)}) llegó al stock mínimo.</p>${table(lines)}<p style="font-size:13px">Solicite la reposición.</p>`,
          FOOTER_AUTO
        )
      };
    }
  }
}

function table(rows: Array<[string, string | number]>): string {
  return `<table role="presentation" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="color:#555;border-bottom:1px solid #eee">${escapeHtml(k)}</td><td style="border-bottom:1px solid #eee"><strong>${escapeHtml(v)}</strong></td></tr>`)
    .join('')}</table>`;
}
