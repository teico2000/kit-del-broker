import assert from 'node:assert/strict';
import { test } from 'node:test';
import { htmlCompra, htmlTasacion, textoAvisoCompra, textoAvisoTasacion } from '../src/lib/kit/aviso.ts';
import { avisoComision, COMPRA_POR_DEFECTO, gastosDeCompra } from '../src/lib/kit/compra.ts';
import { tasar, veredictoPrecio, type Comparable } from '../src/lib/kit/tasacion.ts';

const comp = (precio: number, metros: number, publicada = false, ajustePct = 0): Comparable => ({ referencia: '', precio, metros, publicada, ajustePct });

test('tasación: mediana del m² homologado por la superficie', () => {
  const r = tasar({ metros: 50, negociacionPct: 0, pideDueno: null, comparables: [comp(110000, 50), comp(120000, 50), comp(130000, 50)] })!;
  assert.equal(r.m2Mediana, 2400);
  assert.equal(r.sugerido, 120000);
  assert.equal(r.minimo, 110000);
  assert.equal(r.maximo, 130000);
  assert.deepEqual(r.avisos, []);
  const desparejos = tasar({ metros: 50, negociacionPct: 0, pideDueno: null, comparables: [comp(100000, 50), comp(120000, 50), comp(150000, 50)] })!;
  assert.match(desparejos.avisos[0], /desparejos/);
});

test('tasación: a las publicadas se les descuenta la negociación y se aplica el ajuste', () => {
  const r = tasar({ metros: 100, negociacionPct: 10, pideDueno: null, comparables: [comp(100000, 100, true), comp(100000, 100, false, -10)] })!;
  assert.equal(r.comparables[0].m2Homologado, 900);
  assert.equal(r.comparables[1].m2Homologado, 900);
  assert.equal(r.sugerido, 90000);
  assert.match(r.avisos[0], /poco firme/);
});

test('tasación: sin superficie o con menos de 2 comparables válidos no hay valor', () => {
  assert.equal(tasar({ metros: 0, negociacionPct: 5, pideDueno: null, comparables: [comp(1, 1), comp(1, 1)] }), null);
  assert.equal(tasar({ metros: 50, negociacionPct: 5, pideDueno: null, comparables: [comp(1000, 10), comp(NaN, 10), comp(1000, 0)] }), null);
});

test('tasación: veredicto sobre lo que pide el dueño', () => {
  const r = tasar({ metros: 50, negociacionPct: 0, pideDueno: 132000, comparables: [comp(100000, 50), comp(120000, 50), comp(150000, 50)] })!;
  assert.equal(Math.round(r.diferenciaPct!), 10);
  assert.equal(veredictoPrecio(r.diferenciaPct)!.tono, 'advertencia');
  assert.equal(veredictoPrecio(3)!.tono, 'exito');
  assert.equal(veredictoPrecio(-20)!.tono, 'info');
  assert.equal(veredictoPrecio(null), null);
  assert.match(textoAvisoTasacion(r, 'USD', 50), /USD 120\.000/);
  assert.doesNotMatch(htmlTasacion(r, 'USD', 50, 0, { referencia: '<b>x</b>' }), /<b>x<\/b>/);
});

test('compraventa: reparte gastos entre comprador y vendedor', () => {
  const r = gastosDeCompra({ ...COMPRA_POR_DEFECTO, precio: 100000, gastosVendedor: 500 })!;
  // Comprador: 3% + 1,5% + 1% (mitad de sellos) + 0,5% = 6%.
  assert.equal(r.comprador.gastos, 6000);
  assert.equal(r.comprador.total, 106000);
  // Vendedor: 3% + 1% + 500.
  assert.equal(r.vendedor.gastos, 4500);
  assert.equal(r.vendedor.neto, 95500);
  assert.match(textoAvisoCompra(r, 'USD', 100000), /Le queda: \*USD 95\.500\*/);
  assert.match(htmlCompra(r, 'USD', 100000), /USD 106\.000/);
});

test('compraventa: vivienda exenta no suma sellos y lo inválido da null', () => {
  const r = gastosDeCompra({ ...COMPRA_POR_DEFECTO, precio: 100000, sellosPct: 0 })!;
  assert.equal(r.comprador.lineas.some((l) => l.clave === 'sellos'), false);
  assert.equal(gastosDeCompra({ ...COMPRA_POR_DEFECTO, precio: 0 }), null);
  assert.equal(gastosDeCompra({ ...COMPRA_POR_DEFECTO, precio: 1, escribanoPct: -1 }), null);
  assert.equal(avisoComision(3, 3), null);
  assert.match(avisoComision(4, 3)!, /Ley 10\.973/);
});
