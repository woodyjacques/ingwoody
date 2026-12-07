import { escapeHtml } from '../common/utils/text';

/**
 * Plantillas HTML en español con el estilo de ingwoody.com: fondo crema, tinta verde oscuro,
 * títulos serif y botón verde. Se usa fondo claro porque muchos clientes de correo
 * ignoran el modo oscuro y los fondos oscuros se leen mal.
 */
const C = {
  bg: '#f7f4ee',
  surface: '#ffffff',
  ink: '#15201b',
  ink2: '#3f4d46',
  muted: '#74817b',
  line: '#e3ddd1',
  forest: '#1e5a46',
  forestSoft: '#dfeee7',
  sand: '#d8b48a',
};

export interface Button {
  label: string;
  url: string;
  variant?: 'primary' | 'ghost' | 'danger';
}

export interface LayoutOptions {
  title: string;
  preheader?: string;
  greeting?: string;
  paragraphs: string[]; // texto plano (se escapa) o HTML si empieza con "<html>"
  buttons?: Button[];
  quote?: string;
  footerNote?: string;
  signature?: string;
  frontendUrl: string;
}

function p(text: string): string {
  if (text.startsWith('<html>')) return `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:${C.ink2}">${text.slice(6)}</p>`;
  return `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:${C.ink2}">${escapeHtml(text)}</p>`;
}

function button(b: Button): string {
  const bg = b.variant === 'danger' ? '#fff' : b.variant === 'ghost' ? '#fff' : C.forest;
  const color = b.variant === 'primary' || !b.variant ? '#fff' : b.variant === 'danger' ? '#9b2c2c' : C.ink;
  const border = b.variant === 'primary' || !b.variant ? C.forest : b.variant === 'danger' ? '#e3b9b9' : C.line;
  return `<a href="${escapeHtml(b.url)}" style="display:inline-block;margin:4px 8px 4px 0;padding:13px 22px;border-radius:999px;background:${bg};color:${color};border:1.5px solid ${border};font-weight:700;font-size:15px;text-decoration:none">${escapeHtml(b.label)}</a>`;
}

export function layout(o: LayoutOptions): string {
  const buttons = o.buttons?.length ? `<div style="margin:22px 0 10px">${o.buttons.map(button).join('')}</div>` : '';
  const quote = o.quote
    ? `<blockquote style="margin:18px 0;padding:14px 18px;border-left:4px solid ${C.sand};background:${C.bg};border-radius:0 12px 12px 0;color:${C.ink};font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(o.quote)}</blockquote>`
    : '';
  const greeting = o.greeting ? `<p style="margin:0 0 14px;font-size:16px;color:${C.ink}">${escapeHtml(o.greeting)}</p>` : '';
  const footerNote = o.footerNote ? `<p style="margin:14px 0 0;font-size:13px;color:${C.muted};line-height:1.5">${escapeHtml(o.footerNote)}</p>` : '';
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(o.title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};font-family:Manrope,-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;color:transparent">${escapeHtml(o.preheader || o.title)}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.bg};padding:28px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px">
  <tr><td style="padding:0 6px 16px">
    <a href="${escapeHtml(o.frontendUrl)}" style="text-decoration:none;color:${C.ink}">
      <span style="display:inline-block;width:34px;height:34px;border-radius:50%;background:${C.forest};color:#fff;text-align:center;line-height:34px;font-weight:700;font-family:Georgia,serif;vertical-align:middle">T</span>
      <span style="display:inline-block;margin-left:10px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:600;vertical-align:middle">Talento</span>
      <span style="display:inline-block;margin-left:8px;font-size:12px;color:${C.muted};vertical-align:middle;font-weight:600;letter-spacing:.08em;text-transform:uppercase">por Ing. Woody</span>
    </a>
  </td></tr>
  <tr><td style="background:${C.surface};border:1px solid ${C.line};border-radius:20px;padding:30px 28px">
    <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;color:${C.ink};font-weight:600">${escapeHtml(o.title)}</h1>
    ${greeting}
    ${o.paragraphs.map(p).join('')}
    ${quote}
    ${buttons}
    ${footerNote}
    <p style="margin:26px 0 0;font-size:14px;color:${C.ink2}">${escapeHtml(o.signature || 'Ing. Woody · Talento')}</p>
  </td></tr>
  <tr><td style="padding:18px 8px;text-align:center;font-size:12px;color:${C.muted};line-height:1.6">
    Talento es una plataforma creada por <a href="https://ingwoody.com" style="color:${C.forest};text-decoration:none;font-weight:600">Ing. Woody</a>.<br>
    Recibes este correo porque tienes una cuenta en <a href="${escapeHtml(o.frontendUrl)}" style="color:${C.forest};text-decoration:none">talento.ingwoody.com</a>.
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
