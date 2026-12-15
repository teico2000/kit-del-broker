import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatearMonto, mascaraFecha, numeroDeTexto } from '../src/lib/kit/entrada.ts';
import { fechaLarga } from '../src/lib/kit/fechas.ts';

test('monto: se formatea mientras se escribe y se vuelve a leer igual', () => {
  assert.equal(formatearMonto('450000'), '450.000');
  assert.equal(formatearMonto('$ 1250000'), '1.250.000');
  assert.equal(formatearMonto('2,55'), '2,55');
  assert.equal(formatearMonto('2,555'), '2,55');
  assert.equal(formatearMonto(',5'), '0,5');
  assert.equal(formatearMonto('0045'), '45');
  assert.equal(formatearMonto('1500,5', false), '1.500');
  assert.equal(numeroDeTexto(formatearMonto('1250000')), 1250000);
  assert.equal(numeroDeTexto(formatearMonto('2,5')), 2.5);
});

test('fecha: máscara DD/MM/AAAA y fecha larga', () => {
  assert.equal(mascaraFecha('0103'), '01/03');
  assert.equal(mascaraFecha('01032026'), '01/03/2026');
  assert.equal(mascaraFecha('01/03/20269'), '01/03/2026');
  assert.equal(mascaraFecha('1'), '1');
  assert.equal(fechaLarga('2026-03-01'), '1 de marzo de 2026');
});

test('ajuste: los datos van y vuelven por la ruta sin perderse', async () => {
  const { aParametros, deParametros } = await import('../src/lib/kit/entradaAjuste.ts');
  const e = { indice: 'ICL' as const, referencia: 'Corrientes 1234', alquiler: 450000, inicio: '2026-03-01', duracion: 24, frecuencia: 3, rezago: 2, supuesto: 2.5, id: 'abc' };
  assert.deepEqual(deParametros(aParametros(e)), e);
  assert.equal(deParametros(aParametros({ ...e, supuesto: null, id: undefined }))!.supuesto, null);
  assert.equal(deParametros({ ...aParametros(e), inicio: '2026-02-30' }), null);
  assert.equal(deParametros({}), null);
});
