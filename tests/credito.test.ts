import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comision, COMISION_POR_DEFECTO } from '../src/lib/kit/comision.ts';
import { alcanceConIngreso, credito, CREDITO_POR_DEFECTO, factorCuota } from '../src/lib/kit/credito.ts';

test('crédito: cuota francesa como en la prensa (USD 100.000, 7,5 %, 20 años)', () => {
  // iProfesional, 12/2026: ~581 UVA ≈ $ 1.340.000 por mes. Con el dólar a $ 1.663 da lo mismo.
  const r = credito({ precio: 100000 / 0.8, financiadoPct: 80, plazoAnios: 20, tnaPct: 7.5, tipoCambio: 1663, gastosPct: 8, cuotaIngresoPct: 25 })!;
  assert.equal(Math.round(r.prestamoUsd), 100000);
  assert.equal(Math.round(r.cuotaUsd), 806);
  assert.ok(Math.abs(r.cuotaPesos - 1340000) < 5000);
  assert.ok(Math.abs(r.ingresoNecesario - 5360000) < 20000);
  assert.equal(r.cuotas, 240);
  assert.equal(Math.round(r.anticipoUsd), 25000);
  assert.equal(Math.round(r.efectivoUsd), 35000);
});

test('crédito: tasa cero, datos malos y alcance con un ingreso', () => {
  assert.equal(factorCuota(0, 100), 0.01);
  assert.equal(credito({ ...CREDITO_POR_DEFECTO, precio: 0, tipoCambio: 1000 }), null);
  assert.equal(credito({ ...CREDITO_POR_DEFECTO, precio: 100, tipoCambio: 0 }), null);
  const d = { financiadoPct: 75, plazoAnios: 20, tnaPct: 7, tipoCambio: 1500, cuotaIngresoPct: 25 };
  const a = alcanceConIngreso(4000000, d)!;
  const ida = credito({ ...d, precio: a.propiedadMaxUsd, gastosPct: 0 })!;
  assert.ok(Math.abs(ida.ingresoNecesario - 4000000) < 1);
  assert.equal(alcanceConIngreso(0, d), null);
});

test('comisión: compartida, participación e impuestos', () => {
  const r = comision({ precio: 100000, compradorPct: 3, vendedorPct: 3, paraTuInmobiliariaPct: 50, tuParticipacionPct: 40, descuentosPct: 10 })!;
  assert.equal(r.total, 6000);
  assert.equal(r.paraTuInmobiliaria, 3000);
  assert.equal(r.compartido, 3000);
  assert.equal(r.tuParte, 1200);
  assert.equal(r.descuentos, 120);
  assert.equal(r.neto, 1080);
  assert.equal(comision({ ...COMISION_POR_DEFECTO, precio: 0 }), null);
  assert.equal(comision({ ...COMISION_POR_DEFECTO, precio: 1, tuParticipacionPct: 120 }), null);
});

test('avisos de crédito y rentabilidad: texto para WhatsApp y PDF sin HTML inyectado', async () => {
  const { htmlCredito, textoAvisoCredito, htmlRentabilidad, textoAvisoRentabilidad } = await import('../src/lib/kit/aviso.ts');
  const { rentabilidad } = await import('../src/lib/kit/rentabilidad.ts');
  const d = { ...CREDITO_POR_DEFECTO, precio: 120000, tipoCambio: 1450 };
  const r = credito(d)!;
  assert.match(textoAvisoCredito(d, r, { quien: 'Ana' }), /Primera cuota: \*\$ [\d.]+\*/);
  assert.doesNotMatch(htmlCredito(d, r, { referencia: '<script>x</script>' }), /<script>/);
  const dr = { precioCompra: 120000, alquilerMensual: 700, mesesVacios: 1, gastosAnuales: 900 };
  const rr = rentabilidad(dr)!;
  assert.match(textoAvisoRentabilidad(dr, rr, 'USD'), /Neta anual: \*5,7 %\*/);
  assert.match(htmlRentabilidad(dr, rr, 'USD'), /17,6 años/);
});
