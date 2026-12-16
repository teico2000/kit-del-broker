// El aviso listo para mandar: texto para WhatsApp y HTML para pasar a PDF.

import { escapar, precio } from '../formato.ts';
import type { Cronograma, Periodo } from './ajuste.ts';
import { fechaATexto } from './fechas.ts';
import type { ResultadoCompra } from './compra.ts';
import type { DatosCredito, ResultadoCredito } from './credito.ts';
import type { LineaGasto } from './gastos.ts';
import type { DatosRentabilidad, ResultadoRentabilidad } from './rentabilidad.ts';
import { veredictoPrecio, type ResultadoTasacion } from './tasacion.ts';

const pesos = (n: number | null) => (n === null ? 'a calcular' : precio('ARS', n));
export const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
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
  .marca { display: flex; align-items: center; gap: 6pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; font-size: 9pt; color: #1D4A3F; }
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

/** Encabezado de cada PDF: monograma de PropiedadLibre y nombre del Kit. */
const MARCA = `<div class="marca"><svg class="logo" viewBox="0 0 512 512" width="20" height="20" aria-hidden="true"><rect width="512" height="512" rx="120" fill="#18181B"/><polyline points="98,214 230,120 348,206" fill="none" stroke="#FFF" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><line x1="155" y1="252" x2="155" y2="420" stroke="#FFF" stroke-width="36" stroke-linecap="round"/><circle cx="214" cy="302" r="62" fill="none" stroke="#FFF" stroke-width="36"/><circle cx="214" cy="302" r="21" fill="#FFC53D"/><line x1="362" y1="216" x2="362" y2="392" stroke="#FFC53D" stroke-width="36" stroke-linecap="round"/></svg><span>PropiedadLibre · Kit del broker</span></div>`;

export const documento = (cuerpo: string) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${ESTILO}</style></head><body>${cuerpo}</body></html>`;

/** Cronograma completo, con el detalle de cada ajuste, para pasar a PDF. */
export function htmlAjuste(c: Cronograma, ref: Referencia = {}): string {
  const filas = c.periodos.map((p) => `<tr>
    <td>${p.numero}</td><td>${escapar(fechaATexto(p.desde))}</td>
    <td class="num ${p.estado === 'proyectado' ? 'est' : ''}">${escapar(pesos(p.alquiler))}${p.estado === 'proyectado' ? ' *' : ''}</td>
    <td class="num">${p.aumentoPct === null ? '' : escapar(pct(p.aumentoPct))}</td>
    <td>${p.estado === 'base' ? '' : escapar(p.detalle.slice(-2).join(' · '))}</td></tr>`).join('');
  return documento(`
    ${MARCA}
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
    ${MARCA}
    <h1>Gastos de ingreso</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}</div>
    <div class="caja">Total para entrar<b>${escapar(precio('ARS', total))}</b></div>
    <table><tr><th>Concepto</th><th>Detalle</th><th class="num">Monto</th></tr>${filas}</table>
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Estimación orientativa: los porcentajes pueden variar según la jurisdicción y la inmobiliaria.</div>`);
}

const m2Texto = (moneda: string, n: number) => `${precio(moneda, n)}/m²`;

/** Resumen para WhatsApp: valor sugerido, rango y de dónde sale. */
export function textoAvisoTasacion(r: ResultadoTasacion, moneda: string, metros: number, ref: Referencia = {}): string {
  const l: string[] = [`*Tasación orientativa*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`, ''];
  l.push(`Valor sugerido: *${precio(moneda, r.sugerido)}*`);
  l.push(`Rango: ${precio(moneda, r.minimo)} a ${precio(moneda, r.maximo)}`);
  l.push(`Base: ${m2Texto(moneda, r.m2Mediana)} × ${metros.toLocaleString('es-AR')} m², con ${r.comparables.length} propiedades parecidas.`);
  const v = veredictoPrecio(r.diferenciaPct);
  if (v) l.push('', v.texto);
  if (ref.quien) l.push('', `— ${ref.quien}`);
  return l.join('\n');
}

/** Informe de tasación para el propietario, para pasar a PDF. */
export function htmlTasacion(r: ResultadoTasacion, moneda: string, metros: number, negociacionPct: number, ref: Referencia = {}): string {
  const filas = r.comparables.map((c, i) => `<tr>
    <td>${i + 1}</td><td>${escapar(c.referencia.trim() || '—')}</td><td>${c.publicada ? 'Publicada' : 'Vendida'}</td>
    <td class="num">${escapar(precio(moneda, c.precio))}</td><td class="num">${c.metros.toLocaleString('es-AR')}</td>
    <td class="num">${escapar(m2Texto(moneda, c.m2))}</td><td class="num">${c.ajustePct ? escapar(pct(c.ajustePct)) : ''}</td>
    <td class="num">${escapar(m2Texto(moneda, c.m2Homologado))}</td></tr>`).join('');
  const v = veredictoPrecio(r.diferenciaPct);
  return documento(`
    ${MARCA}
    <h1>Tasación orientativa</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}${ref.referencia ? ' · ' : ''}${metros.toLocaleString('es-AR')} m²</div>
    <div class="caja">Valor sugerido<b>${escapar(precio(moneda, r.sugerido))}</b>Rango: ${escapar(precio(moneda, r.minimo))} a ${escapar(precio(moneda, r.maximo))}</div>
    ${v ? `<div class="nota">${escapar(v.texto)}</div>` : ''}
    <table><tr><th>#</th><th>Propiedad</th><th>Tipo</th><th class="num">Precio</th><th class="num">m²</th><th class="num">Por m²</th><th class="num">Ajuste</th><th class="num">Homologado</th></tr>${filas}</table>
    <div class="nota">Valor por m² de referencia (mediana): ${escapar(m2Texto(moneda, r.m2Mediana))}. A las publicadas se les descontó ${negociacionPct.toLocaleString('es-AR')} % de negociación.</div>
    ${r.avisos.map((a) => `<div class="nota">${escapar(a)}</div>`).join('')}
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Tasación orientativa por comparables, sin inspección técnica. No reemplaza una tasación profesional firmada por un martillero.</div>`);
}

/** Resumen de gastos de compraventa para WhatsApp. */
export function textoAvisoCompra(r: ResultadoCompra, moneda: string, precioVenta: number, ref: Referencia = {}): string {
  const l: string[] = [`*Gastos de compraventa*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`, `Precio: ${precio(moneda, precioVenta)}`, '', '*Comprador*'];
  for (const x of r.comprador.lineas) l.push(`• ${x.concepto} (${x.detalle}): ${precio(moneda, x.monto)}`);
  l.push(`Total a poner: *${precio(moneda, r.comprador.total)}*`, '', '*Vendedor*');
  for (const x of r.vendedor.lineas) l.push(`• ${x.concepto} (${x.detalle}): ${precio(moneda, x.monto)}`);
  l.push(`Le queda: *${precio(moneda, r.vendedor.neto)}*`);
  if (ref.quien) l.push('', `— ${ref.quien}`);
  return l.join('\n');
}

export function htmlCompra(r: ResultadoCompra, moneda: string, precioVenta: number, ref: Referencia = {}): string {
  const tabla = (lineas: LineaGasto[]) => `<table><tr><th>Concepto</th><th>Detalle</th><th class="num">Monto</th></tr>${lineas.map((x) => `<tr><td>${escapar(x.concepto)}</td><td>${escapar(x.detalle)}</td><td class="num">${escapar(precio(moneda, x.monto))}</td></tr>`).join('')}</table>`;
  return documento(`
    ${MARCA}
    <h1>Gastos de compraventa</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}${ref.referencia ? ' · ' : ''}Precio ${escapar(precio(moneda, precioVenta))}</div>
    <div class="caja">El comprador pone en total<b>${escapar(precio(moneda, r.comprador.total))}</b></div>
    ${tabla(r.comprador.lineas)}
    <div class="caja" style="margin-top:14pt">Al vendedor le queda<b>${escapar(precio(moneda, r.vendedor.neto))}</b></div>
    ${tabla(r.vendedor.lineas)}
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Estimación orientativa para Provincia de Buenos Aires. No incluye hipoteca ni impuestos a la ganancia del vendedor; confirmá con el escribano.</div>`);
}

const p1 = (n: number) => `${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const anios = (n: number | null) => (n === null ? 'No se recupera con este ingreso' : `${n.toLocaleString('es-AR', { maximumFractionDigits: 1 })} años`);

export function textoAvisoRentabilidad(d: DatosRentabilidad, r: ResultadoRentabilidad, moneda: string, ref: Referencia = {}): string {
  const l = [`*Rentabilidad estimada*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`, ''];
  l.push(`Precio: ${precio(moneda, d.precioCompra)} · Alquiler: ${precio(moneda, d.alquilerMensual)} por mes`);
  l.push(`Neta anual: *${p1(r.netaPct)}* (bruta ${p1(r.brutaPct)})`);
  l.push(`Ingreso neto por año: ${precio(moneda, r.ingresoNetoAnual)}`);
  l.push(`Se recupera en: ${anios(r.anosDeRecupero)}`);
  if (ref.quien) l.push('', `— ${ref.quien}`);
  return l.join('\n');
}

export function htmlRentabilidad(d: DatosRentabilidad, r: ResultadoRentabilidad, moneda: string, ref: Referencia = {}): string {
  const fila = (a: string, b: string) => `<tr><td>${escapar(a)}</td><td class="num">${escapar(b)}</td></tr>`;
  return documento(`
    ${MARCA}
    <h1>Rentabilidad estimada</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}</div>
    <div class="caja">Rentabilidad neta anual<b>${escapar(p1(r.netaPct))}</b>Bruta: ${escapar(p1(r.brutaPct))}</div>
    <table><tr><th>Dato</th><th class="num">Valor</th></tr>
      ${fila('Precio de compra', precio(moneda, d.precioCompra))}
      ${fila('Alquiler mensual', precio(moneda, d.alquilerMensual))}
      ${fila('Meses vacía al año', String(d.mesesVacios))}
      ${fila('Gastos al año', precio(moneda, d.gastosAnuales))}
      ${fila('Ingreso bruto por año', precio(moneda, r.ingresoBrutoAnual))}
      ${fila('Ingreso neto por año', precio(moneda, r.ingresoNetoAnual))}
      ${fila('Se recupera en', anios(r.anosDeRecupero))}
    </table>
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}No incluye inflación, impuestos a las ganancias ni la suba o baja del valor de la propiedad.</div>`);
}

const pesosAvisos = (n: number) => precio('ARS', n);

export function textoAvisoCredito(d: DatosCredito, r: ResultadoCredito, ref: Referencia = {}): string {
  const l = [`*Simulación de crédito hipotecario UVA*${ref.referencia ? ` · ${ref.referencia.trim()}` : ''}`, ''];
  l.push(`Propiedad: ${precio('USD', d.precio)} · Préstamo: ${precio('USD', r.prestamoUsd)} (${d.financiadoPct.toLocaleString('es-AR')} %)`);
  l.push(`Plazo: ${d.plazoAnios} años · TNA ${d.tnaPct.toLocaleString('es-AR')} %`);
  l.push(`Primera cuota: *${pesosAvisos(r.cuotaPesos)}* (se ajusta por UVA)`);
  l.push(`Ingreso neto que pide el banco: *${pesosAvisos(r.ingresoNecesario)}* por mes`);
  l.push(`Ahorro necesario: ${precio('USD', r.efectivoUsd)} (anticipo ${precio('USD', r.anticipoUsd)} + gastos ${precio('USD', r.gastosUsd)})`);
  l.push('', `_Dólar a ${pesosAvisos(d.tipoCambio)}. Simulación orientativa: cada banco tiene sus condiciones._`);
  if (ref.quien) l.push('', `— ${ref.quien}`);
  return l.join('\n');
}

export function htmlCredito(d: DatosCredito, r: ResultadoCredito, ref: Referencia = {}): string {
  const fila = (a: string, b: string) => `<tr><td>${escapar(a)}</td><td class="num">${escapar(b)}</td></tr>`;
  return documento(`
    ${MARCA}
    <h1>Crédito hipotecario UVA</h1>
    <div class="ref">${escapar(ref.referencia?.trim() || '')}</div>
    <div class="caja">Primera cuota<b>${escapar(pesosAvisos(r.cuotaPesos))}</b>Se ajusta todos los meses por UVA (inflación).</div>
    <div class="caja">Ingreso neto que pide el banco<b>${escapar(pesosAvisos(r.ingresoNecesario))}</b>La cuota no puede pasar el ${d.cuotaIngresoPct.toLocaleString('es-AR')} % del ingreso.</div>
    <table><tr><th>Dato</th><th class="num">Valor</th></tr>
      ${fila('Precio de la propiedad', precio('USD', d.precio))}
      ${fila(`Préstamo (${d.financiadoPct.toLocaleString('es-AR')} %)`, `${precio('USD', r.prestamoUsd)} · ${pesosAvisos(r.prestamoPesos)}`)}
      ${fila('Plazo', `${d.plazoAnios} años (${r.cuotas} cuotas)`)}
      ${fila('Tasa nominal anual', `${d.tnaPct.toLocaleString('es-AR')} % + UVA`)}
      ${fila('Anticipo', precio('USD', r.anticipoUsd))}
      ${fila(`Gastos de compra (${d.gastosPct.toLocaleString('es-AR')} %)`, precio('USD', r.gastosUsd))}
      ${fila('Ahorro necesario', precio('USD', r.efectivoUsd))}
      ${fila('Dólar usado', pesosAvisos(d.tipoCambio))}
    </table>
    <div class="pie">${ref.quien ? `${escapar(ref.quien)} · ` : ''}Simulación orientativa con sistema francés. Cada banco fija su tasa, plazo, monto máximo y seguros: confirmá con el banco.</div>`);
}
