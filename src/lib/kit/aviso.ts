// El aviso listo para mandar: texto para WhatsApp y HTML para pasar a PDF.

import { escapar, precio } from '../formato.ts';
import type { Cronograma, Periodo } from './ajuste.ts';
import { fechaATexto } from './fechas.ts';
import type { LineaGasto } from './gastos.ts';

const pesos = (n: number | null) => (n === null ? 'a calcular' : precio('ARS', n));
const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const marca = (p: Periodo) => (p.estado === 'proyectado' ? ' (estimado)' : '');

export type Referencia = { referencia?: string; quien?: string };

/** Texto corto para WhatsApp: alquiler de hoy, próximo ajuste y de dónde sale. */
export function textoAvisoAjuste(c: Cronograma, ref: Referencia = {}): string {
  const l: string[] = [];
  l.push(`*Ajuste de alquiler*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`);
  l.push(`Índice: ${c.indice}`);
  l.push('');
  l.push(`Alquiler vigente (desde el ${fechaATexto(c.vigente.desde)}): *${pesos(c.vigente.alquiler)}*`);
  if (c.proximo) {
    l.push(`Próximo ajuste (${fechaATexto(c.proximo.desde)}): *${pesos(c.proximo.alquiler)}*${marca(c.proximo)}${c.proximo.aumentoPct !== null ? ` · ${pct(c.proximo.aumentoPct)}` : ''}`);
    if (c.proximo.estado !== 'pendiente') {
      l.push('');
      l.push('Cómo se calcula:');
      l.push(...c.proximo.detalle.map((x) => `• ${x}`));
    }
  } else {
    l.push('No quedan ajustes dentro del contrato.');
  }
  if (c.avisos.length) { l.push(''); l.push(...c.avisos.map((a) => `_${a}_`)); }
  if (ref.quien) { l.push(''); l.push(`— ${ref.quien}`); }
  return l.join('\n');
}

export function textoAvisoGastos(lineas: LineaGasto[], total: number, ref: Referencia = {}): string {
  const l: string[] = [`*Gastos de ingreso*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`, ''];
  for (const x of lineas) l.push(`• ${x.concepto} (${x.detalle}): ${precio('ARS', x.monto)}`);
  l.push('', `*Total: ${precio('ARS', total)}*`);
  if (ref.quien) l.push('', `— ${ref.quien}`);
  return l.join('\n');
}

const ESTILO = `
  @page { margin: 28pt; }
  body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #1C1A17; font-size: 11pt; line-height: 1.45; }
  .marca { font-weight: 700; letter-spacing: .08em; text-transform: uppercase; font-size: 9pt; color: #1D4A3F; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-size: 22pt; margin: 4pt 0 2pt; }
  .ref { color: #6E6860; margin-bottom: 14pt; }
  .caja { background: #F1F5F2; border-radius: 10pt; padding: 12pt 14pt; margin-bottom: 12pt; }
  .caja b { font-family: Georgia, serif; font-size: 20pt; color: #1D4A3F; display: block; }
  table { width: 100%; border-collapse: collapse; margin-top: 8pt; }
  th, td { text-align: left; padding: 5pt 6pt; border-bottom: 1px solid #E7E2DA; font-size: 10pt; vertical-align: top; }
  th { color: #6E6860; font-weight: 600; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .05em; }
  td.num, th.num { text-align: right; }
  .est { color: #A64B25; }
  .nota { color: #6E6860; font-size: 9pt; margin-top: 14pt; }
  .pie { margin-top: 18pt; color: #6E6860; font-size: 9pt; }
`;

const documento = (cuerpo: string) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${ESTILO}</style></head><body>${cuerpo}</body></html>`;

/** Cronograma completo, con el detalle de cada ajuste, para pasar a PDF. */
export function htmlAjuste(c: Cronograma, ref: Referencia = {}): string {
  const filas = c.periodos.map((p) => `<tr>
    <td>${p.numero}</td><td>${escapar(fechaATexto(p.desde))}</td>
    <td class="num ${p.estado === 'proyectado' ? 'est' : ''}">${escapar(pesos(p.alquiler))}${p.estado === 'proyectado' ? ' *' : ''}</td>
    <td class="num">${p.aumentoPct === null ? '' : escapar(pct(p.aumentoPct))}</td>
    <td>${p.estado === 'base' ? '' : escapar(p.detalle.slice(-2).join(' · '))}</td></tr>`).join('');
  return documento(`
    <div class="marca">PropiedadLibre · Kit del broker</div>
    <h1>Ajuste de alquiler por ${c.indice}</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}</div>
    <div class="caja">Alquiler vigente desde el ${escapar(fechaATexto(c.vigente.desde))}<b>${escapar(pesos(c.vigente.alquiler))}</b></div>
    ${c.proximo ? `<div class="caja">Próximo ajuste: ${escapar(fechaATexto(c.proximo.desde))}<b>${escapar(pesos(c.proximo.alquiler))}${c.proximo.estado === 'proyectado' ? ' *' : ''}</b></div>` : ''}
    <table><tr><th>#</th><th>Desde</th><th class="num">Alquiler</th><th class="num">Aumento</th><th>Cálculo</th></tr>${filas}</table>
    ${c.avisos.map((a) => `<div class="nota">${escapar(a)}</div>`).join('')}
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Cálculo orientativo hecho con PropiedadLibre. Verificá los valores del índice contra la fuente oficial (INDEC / BCRA) antes de firmar.</div>`);
}

export function htmlGastos(lineas: LineaGasto[], total: number, ref: Referencia = {}): string {
  const filas = lineas.map((x) => `<tr><td>${escapar(x.concepto)}</td><td>${escapar(x.detalle)}</td><td class="num">${escapar(precio('ARS', x.monto))}</td></tr>`).join('');
  return documento(`
    <div class="marca">PropiedadLibre · Kit del broker</div>
    <h1>Gastos de ingreso</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}</div>
    <div class="caja">Total para entrar<b>${escapar(precio('ARS', total))}</b></div>
    <table><tr><th>Concepto</th><th>Detalle</th><th class="num">Monto</th></tr>${filas}</table>
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Estimación orientativa: los porcentajes pueden variar según la jurisdicción y la inmobiliaria.</div>`);
}
