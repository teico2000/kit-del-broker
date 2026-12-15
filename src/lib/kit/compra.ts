// Gastos de una compraventa: lo que pone el comprador además del precio y lo que le queda al vendedor.
// Todos los porcentajes son editables: cambian por escribanía, inmobiliaria y situación fiscal.

import type { LineaGasto } from './gastos.ts';

export type DatosCompra = {
  precio: number;
  /** Comisión de la inmobiliaria, % del precio, por cada parte. */
  comisionCompradorPct: number;
  comisionVendedorPct: number;
  /** Impuesto de sellos total sobre la escritura, en %; se reparte mitad y mitad. */
  sellosPct: number;
  /** Honorarios del escribano, % del precio (a cargo del comprador). */
  escribanoPct: number;
  /** Certificados, inscripción y aportes, % del precio (a cargo del comprador). */
  tramitesPct: number;
  /** Certificados y deudas que paga el vendedor para poder transferir, monto fijo. */
  gastosVendedor: number;
};

export type ResultadoCompra = {
  comprador: { lineas: LineaGasto[]; gastos: number; total: number };
  vendedor: { lineas: LineaGasto[]; gastos: number; neto: number };
};

/**
 * Valores iniciales para Provincia de Buenos Aires. A CONFIRMAR con el colegio de escribanos y ARBA.
 * Comisión: Ley 10.973 art. 54, en compraventas de 1 % a 3 % por cada parte.
 * Sellos: 2 % de la escritura, repartido entre las partes; la vivienda única puede estar exenta.
 * Escribano: entre 1 % y 2 %; trámites, cerca de 0,5 % (prensa, 2026).
 */
export const COMPRA_POR_DEFECTO = { comisionCompradorPct: 3, comisionVendedorPct: 3, sellosPct: 2, escribanoPct: 1.5, tramitesPct: 0.5, gastosVendedor: 0 } as const;

export const COMISION_COMPRA_PBA = { minimo: 1, maximo: 3 } as const;

export const SELLOS_COMPRA_PBA = [
  { clave: 'general', texto: 'General', pct: 2 },
  { clave: 'exenta', texto: 'Vivienda única exenta', pct: 0 },
] as const;

/** Aviso si alguna comisión queda fuera de la escala de la Ley 10.973 para compraventas. */
export function avisoComision(comprador: number, vendedor: number): string | null {
  const fuera = [comprador, vendedor].filter((p) => Number.isFinite(p) && (p < COMISION_COMPRA_PBA.minimo || p > COMISION_COMPRA_PBA.maximo));
  if (!fuera.length) return null;
  return `En Provincia, la Ley 10.973 fija de ${COMISION_COMPRA_PBA.minimo} % a ${COMISION_COMPRA_PBA.maximo} % por parte en compraventas. Revisá la comisión.`;
}

const p = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

export function gastosDeCompra(d: DatosCompra): ResultadoCompra | null {
  const valores = [d.precio, d.comisionCompradorPct, d.comisionVendedorPct, d.sellosPct, d.escribanoPct, d.tramitesPct, d.gastosVendedor];
  if (valores.some((v) => !Number.isFinite(v) || v < 0) || d.precio <= 0) return null;

  const linea = (lista: LineaGasto[], clave: string, concepto: string, detalle: string, monto: number) => { if (monto > 0) lista.push({ clave, concepto, detalle, monto: Math.round(monto) }); };
  const porc = (pct: number) => (d.precio * pct) / 100;

  const lc: LineaGasto[] = [];
  linea(lc, 'comision', 'Comisión de la inmobiliaria', `${p(d.comisionCompradorPct)} % del precio`, porc(d.comisionCompradorPct));
  linea(lc, 'escribano', 'Honorarios del escribano', `${p(d.escribanoPct)} % del precio`, porc(d.escribanoPct));
  linea(lc, 'sellos', 'Impuesto de sellos', `mitad de ${p(d.sellosPct)} %`, porc(d.sellosPct) / 2);
  linea(lc, 'tramites', 'Certificados e inscripción', `${p(d.tramitesPct)} % del precio`, porc(d.tramitesPct));

  const lv: LineaGasto[] = [];
  linea(lv, 'comision', 'Comisión de la inmobiliaria', `${p(d.comisionVendedorPct)} % del precio`, porc(d.comisionVendedorPct));
  linea(lv, 'sellos', 'Impuesto de sellos', `mitad de ${p(d.sellosPct)} %`, porc(d.sellosPct) / 2);
  linea(lv, 'otros', 'Certificados y deudas', 'monto fijo', d.gastosVendedor);

  const suma = (l: LineaGasto[]) => l.reduce((s, x) => s + x.monto, 0);
  const gc = suma(lc);
  const gv = suma(lv);
  return {
    comprador: { lineas: lc, gastos: gc, total: Math.round(d.precio) + gc },
    vendedor: { lineas: lv, gastos: gv, neto: Math.round(d.precio) - gv },
  };
}
