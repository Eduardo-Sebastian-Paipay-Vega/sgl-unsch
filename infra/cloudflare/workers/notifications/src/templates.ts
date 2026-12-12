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

const FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Origen público (https) del que se sirven los logos; se deriva del enlace del propio aviso. */
function assetOrigin(data: NotificationData): string {
  try {
    return new URL(String(data.enlace)).origin;
  } catch {
    return 'https://paipay.org';
  }
}

function layout(title: string, bodyHtml: string, footer: string, origin: string, preheader = ''): string {
  const logo = `${origin}/emblema-unsch.png`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#FAF7F3;font-family:${FONT};color:#2b2b2b;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F3"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #eadfd3">
<tr><td style="background:#4F000B;padding:22px 28px;border-bottom:4px solid #AF8846">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="56" valign="middle"><img src="${escapeHtml(logo)}" width="46" height="55" alt="Emblema UNSCH" style="display:block;border:0;outline:none;height:55px;width:46px"></td>
<td valign="middle" style="padding-left:14px;font-family:${FONT}">
<div style="font-size:19px;line-height:23px;font-weight:700;color:#ffffff;letter-spacing:.2px">SGL-UNSCH</div>
<div style="font-size:12px;line-height:17px;color:#e9d9b8">Sistema de Gestión Integral de Laboratorios</div>
</td></tr></table></td></tr>
<tr><td style="padding:32px 32px 8px"><h1 style="margin:0 0 18px;font-size:22px;line-height:28px;color:#4F000B;font-family:${FONT}">${escapeHtml(title)}</h1>
<div style="font-size:15px;line-height:23px;color:#2b2b2b">${bodyHtml}</div></td></tr>
<tr><td style="padding:16px 32px 28px"></td></tr>
<tr><td style="background:#f3eee8;padding:20px 32px;border-top:1px solid #eadfd3;font-size:12px;line-height:18px;color:#6b6258">
<strong style="color:#4F000B">Universidad Nacional de San Cristóbal de Huamanga</strong><br>
Oficina de Tecnologías de la Información y Comunicaciones (OTIC) · Ayacucho, Perú<br>
<span style="display:block;margin-top:8px">${escapeHtml(footer)}</span></td></tr>
</table>
<div style="padding:14px 0 0;font-size:11px;color:#9a8f84;font-family:${FONT}">© ${new Date().getUTCFullYear()} UNSCH · SGL-UNSCH</div>
</td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="background:#7A1E30;border-radius:6px"><a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`;
}

function notice(html: string, tone: 'info' | 'warn' = 'info'): string {
  const [bg, bar] = tone === 'warn' ? ['#fdf3e3', '#AF8846'] : ['#f7f1ea', '#7A1E30'];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0"><tr><td style="background:${bg};border-left:4px solid ${bar};padding:12px 16px;font-size:13px;line-height:20px;color:#3d352e">${html}</td></tr></table>`;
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
      const enlace = String(data.enlace);
      const html = layout(
        'Restablezca su contraseña',
        `<p style="margin:0 0 14px">Hola <strong>${escapeHtml(data.nombre!)}</strong>,</p>
<p style="margin:0 0 6px">Recibimos una solicitud para restablecer la contraseña de su cuenta del SGL-UNSCH. Para continuar:</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0 0;font-size:14px;line-height:21px">
<tr><td valign="top" style="padding:3px 10px 3px 0;color:#7A1E30;font-weight:700">1.</td><td style="padding:3px 0">Pulse el botón <strong>Crear nueva contraseña</strong>.</td></tr>
<tr><td valign="top" style="padding:3px 10px 3px 0;color:#7A1E30;font-weight:700">2.</td><td style="padding:3px 0">Escriba y confirme su nueva contraseña.</td></tr>
<tr><td valign="top" style="padding:3px 10px 3px 0;color:#7A1E30;font-weight:700">3.</td><td style="padding:3px 0">Inicie sesión con ella.</td></tr></table>
${button(enlace, 'Crear nueva contraseña')}
${notice(`<strong>Vigencia:</strong> el enlace vale <strong>${escapeHtml(min)} minutos</strong> y sirve <strong>una sola vez</strong>.`)}
<p style="margin:0 0 4px;font-size:13px;color:#6b6258">Si el botón no funciona, copie esta dirección en su navegador:</p>
<p style="margin:0 0 18px;font-size:12px;line-height:18px;word-break:break-all"><a href="${escapeHtml(enlace)}" style="color:#7A1E30">${escapeHtml(enlace)}</a></p>
${notice('<strong>¿No fue usted?</strong> Ignore este mensaje: su contraseña actual no cambia. Nunca comparta este enlace; el personal de la UNSCH no se lo pedirá.', 'warn')}`,
        FOOTER_AUTO,
        assetOrigin(data),
        `Cree su nueva contraseña del SGL-UNSCH. El enlace vale ${min} minutos.`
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
          FOOTER_AUTO,
          assetOrigin(data)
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
          FOOTER_AUTO,
          assetOrigin(data)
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
          FOOTER_AUTO,
          assetOrigin(data)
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
