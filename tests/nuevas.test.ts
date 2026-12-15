import assert from 'node:assert/strict';
import { test } from 'node:test';
import { htmlCompra, htmlTasacion, textoAvisoCompra, textoAvisoTasacion } from '../src/lib/kit/aviso.ts';
import { cuandoAjusta, diasEntre, guardarContrato, leerContratos, ordenarPorAjuste, proximosAjustes, quitarContrato, resumir, type ContratoGuardado } from '../src/lib/kit/contratos.ts';
import { descripcionAviso, tituloAviso, type DatosAviso } from '../src/lib/kit/descripcion.ts';
import { avisoComision, COMPRA_POR_DEFECTO, gastosDeCompra } from '../src/lib/kit/compra.ts';
import { firma, leerPerfil, PERFIL_VACIO } from '../src/lib/kit/perfil.ts';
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


const contrato = (id: string, inicio: string): ContratoGuardado => ({ id, referencia: id, indice: 'IPC', alquilerInicial: 100000, inicio, frecuencia: 3, duracion: 24, rezago: 2, supuestoMensual: 2, guardado: '2026-12-01T00:00:00Z' });

test('contratos: se guardan, se reemplazan y se descarta lo roto', () => {
  let l = guardarContrato([], contrato('a', '2026-01-01'));
  l = guardarContrato(l, contrato('b', '2026-02-01'));
  l = guardarContrato(l, { ...contrato('a', '2026-01-01'), referencia: 'nuevo' });
  assert.deepEqual(l.map((c) => c.referencia), ['nuevo', 'b']);
  assert.deepEqual(quitarContrato(l, 'b').map((c) => c.id), ['a']);
  const texto = JSON.stringify([...l, { id: 'x' }, contrato('mal', 'no-fecha')]);
  assert.equal(leerContratos(texto).length, 2);
  assert.deepEqual(leerContratos('{roto'), []);
  assert.deepEqual(leerContratos(null), []);
});

test('contratos: próximo ajuste y orden', () => {
  const ipc: Record<string, number> = {};
  for (let m = 1; m <= 12; m++) ipc[`2026-${String(m).padStart(2, '0')}`] = 2;
  const hoy = '2026-12-15';
  const a = resumir(contrato('a', '2026-01-01'), { ipc, icl: [] }, hoy);
  const b = resumir(contrato('b', '2026-02-01'), { ipc, icl: [] }, hoy);
  assert.equal(a.proximo!.desde, '2027-01-01');
  assert.equal(a.diasParaAjuste, 17);
  assert.equal(b.diasParaAjuste, diasEntre(hoy, '2027-02-01'));
  assert.deepEqual(ordenarPorAjuste([b, a]).map((r) => r.contrato.id), ['a', 'b']);
  assert.equal(cuandoAjusta(1), 'Ajusta mañana');
  assert.equal(cuandoAjusta(null), 'Sin ajustes pendientes');
});

test('descripción: título corto y texto con lo cargado', () => {
  const d: DatosAviso = { operacion: 'venta', tipo: 'departamento', ambientes: 3, dormitorios: 2, banos: 1, metrosCubiertos: 70, metrosTotales: 78, barrio: 'Palermo', precio: 150000, moneda: 'USD', expensas: 90000, caracteristicas: ['luminoso', 'balcon', 'credito'], extra: 'A dos cuadras del subte' };
  assert.equal(tituloAviso(d), 'Departamento 3 ambientes con balcón en Palermo');
  const t = descripcionAviso(d);
  assert.match(t, /^Se vende departamento de 3 ambientes en Palermo, muy luminoso\./);
  assert.match(t, /Cuenta con 2 dormitorios y 1 baño, en 70 m² cubiertos y 78 m² totales\./);
  assert.match(t, /Además tiene balcón\./);
  assert.match(t, /Apto crédito hipotecario\./);
  assert.match(t, /A dos cuadras del subte\./);
  assert.match(t, /Precio: USD 150\.000 · Expensas: \$ 90\.000\./);
  const alq = { ...d, operacion: 'alquiler' as const, caracteristicas: [], precio: 800000, moneda: 'ARS' as const };
  assert.match(tituloAviso(alq), /^Alquiler: /);
  assert.match(descripcionAviso(alq), /Alquiler: \$ 800\.000 por mes · Expensas/);
});

test('inicio: solo los aumentos de los próximos 30 días', () => {
  const ipc: Record<string, number> = {};
  for (let m = 1; m <= 12; m++) ipc[`2026-${String(m).padStart(2, '0')}`] = 2;
  const r = proximosAjustes([contrato('lejos', '2026-02-01'), contrato('cerca', '2026-01-01')], { ipc, icl: [] }, '2026-12-15');
  assert.deepEqual(r.map((x) => x.contrato.id), ['cerca']);
});

test('perfil: firma con lo cargado y lectura tolerante', () => {
  assert.equal(firma({ nombre: 'Ana Pérez', inmobiliaria: '', matricula: '1234', telefono: ' 11 5555-5555 ' }), 'Ana Pérez · Mat. 1234 · 11 5555-5555');
  assert.equal(firma(PERFIL_VACIO), undefined);
  assert.deepEqual(leerPerfil('{roto'), PERFIL_VACIO);
  assert.equal(leerPerfil(JSON.stringify({ nombre: 'Ana', telefono: 5 })).telefono, '');
});
