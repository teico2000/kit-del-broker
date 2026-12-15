import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textoAvisoAjuste, textoAvisoGastos, htmlAjuste } from '../src/lib/kit/aviso.ts';
import { calcularCronograma, ErrorDeEntrada, fechasDeAjuste, validar, type DatosAjuste } from '../src/lib/kit/ajuste.ts';
import { fechaATexto, fechaDeTexto, mesesEntre, sumarMes, sumarMesesFecha } from '../src/lib/kit/fechas.ts';
import { gastosDeIngreso } from '../src/lib/kit/gastos.ts';
import { promedioIPC, valorICL, variacionesIPC } from '../src/lib/kit/indices.ts';
import { rentabilidad } from '../src/lib/kit/rentabilidad.ts';

// Serie inventada para las cuentas: 2% todos los meses de 2026, salvo octubre (3%).
const ipc: Record<string, number> = {};
for (let m = 1; m <= 12; m++) ipc[`2026-${String(m).padStart(2, '0')}`] = m === 10 ? 3 : 2;
ipc['2025-12'] = 2;

const base: DatosAjuste = {
  indice: 'IPC', alquilerInicial: 100000, inicio: '2026-01-01', frecuencia: 3, duracion: 24,
  indices: { ipc, icl: [] }, supuestoMensual: null, hoy: '2026-06-15',
};

test('fechas: sumar meses recorta al último día del mes', () => {
  assert.equal(sumarMesesFecha('2026-01-31', 1), '2026-02-28');
  assert.equal(sumarMesesFecha('2028-01-31', 1), '2028-02-29');
  assert.equal(sumarMesesFecha('2026-11-15', 3), '2027-02-15');
  assert.equal(sumarMes('2026-01', -2), '2025-11');
  assert.equal(mesesEntre('2025-11', '2026-02'), 3);
});

test('fechas: DD/MM/AAAA se valida de verdad', () => {
  assert.equal(fechaDeTexto('1/3/2026'), '2026-03-01');
  assert.equal(fechaDeTexto('31/02/2026'), null);
  assert.equal(fechaDeTexto('2026-03-01'), null);
  assert.equal(fechaATexto('2026-03-01'), '01/03/2026');
});

test('fechasDeAjuste: no incluye el vencimiento del contrato', () => {
  assert.deepEqual(fechasDeAjuste('2026-01-01', 6, 24), ['2026-07-01', '2027-01-01', '2027-07-01']);
  assert.deepEqual(fechasDeAjuste('2026-01-01', 12, 12), []);
});

test('IPC: el primer ajuste usa los 3 meses que terminan 2 antes (dic, ene, feb) y encadena', () => {
  const c = calcularCronograma(base);
  const p2 = c.periodos[1]!;
  assert.equal(p2.desde, '2026-04-01');
  assert.deepEqual(p2.meses!.map((m) => m.mes), ['2025-12', '2026-01', '2026-02']);
  assert.equal(p2.alquiler, Math.round(100000 * 1.02 ** 3));
  assert.equal(p2.estado, 'real');
  // El segundo ajuste (1/7) usa ene-mar? no: mar, abr, may. Todos al 2%.
  const p3 = c.periodos[2]!;
  assert.deepEqual(p3.meses!.map((m) => m.mes), ['2026-03', '2026-04', '2026-05']);
  assert.equal(p3.alquiler, Math.round(p2.alquiler! * 1.02 ** 3));
});

test('IPC: con rezago 1 corre la ventana un mes', () => {
  const c = calcularCronograma({ ...base, rezago: 1 });
  assert.deepEqual(c.periodos[1]!.meses!.map((m) => m.mes), ['2026-01', '2026-02', '2026-03']);
});

test('IPC: vigente y próximo según la fecha de hoy', () => {
  const c = calcularCronograma(base); // hoy 15/6: rige el de abril; sigue julio
  assert.equal(c.vigente.numero, 2);
  assert.equal(c.proximo?.desde, '2026-07-01');
  const antes = calcularCronograma({ ...base, hoy: '2025-12-01' });
  assert.equal(antes.vigente.numero, 1);
});

test('IPC: meses sin dato quedan pendientes, o proyectados si hay supuesto', () => {
  const sinDatos = calcularCronograma({ ...base, indices: { ipc: {}, icl: [] } });
  assert.equal(sinDatos.periodos[1]!.estado, 'pendiente');
  assert.equal(sinDatos.periodos[1]!.alquiler, null);
  assert.equal(sinDatos.periodos[2]!.alquiler, null); // no se puede encadenar sobre un pendiente
  assert.ok(sinDatos.avisos.length > 0);

  const proyectado = calcularCronograma({ ...base, indices: { ipc: {}, icl: [] }, supuestoMensual: 1 });
  assert.equal(proyectado.periodos[1]!.estado, 'proyectado');
  assert.equal(proyectado.periodos[1]!.alquiler, Math.round(100000 * 1.01 ** 3));
});

test('ICL: cociente entre el valor del día de ajuste y el del período anterior', () => {
  const icl: [string, number][] = [['2026-01-01', 1], ['2026-04-01', 1.2], ['2026-07-01', 1.5]];
  const c = calcularCronograma({ ...base, indice: 'ICL', indices: { ipc: {}, icl }, duracion: 9 });
  assert.equal(c.periodos[1]!.alquiler, 120000);
  assert.equal(c.periodos[2]!.alquiler, 150000);
  assert.equal(c.periodos[2]!.estado, 'real');
});

test('ICL: usa el último valor publicado hasta la fecha y proyecta más allá del último dato', () => {
  const icl: [string, number][] = [['2026-01-01', 1], ['2026-01-02', 1.01]];
  assert.deepEqual(valorICL(icl, '2026-01-01', null), { valor: 1, supuesto: false });
  assert.deepEqual(valorICL(icl, '2025-12-31', null), null);
  assert.equal(valorICL(icl, '2026-02-02', null), null);
  const p = valorICL(icl, '2026-03-02', 2)!;
  assert.equal(p.supuesto, true);
  assert.ok(Math.abs(p.valor - 1.01 * 1.02 ** 2) < 1e-9);
});

test('ICL sin datos cargados: pendiente y con aviso claro', () => {
  const c = calcularCronograma({ ...base, indice: 'ICL' });
  assert.equal(c.periodos[1]!.estado, 'pendiente');
  assert.match(c.avisos.join(' '), /ICL/);
});

test('validar rechaza entradas imposibles', () => {
  assert.ok(validar({ alquilerInicial: 0, inicio: '2026-01-01', frecuencia: 3, duracion: 24 }));
  assert.ok(validar({ alquilerInicial: 1, inicio: '2026-02-30', frecuencia: 3, duracion: 24 }));
  assert.ok(validar({ alquilerInicial: 1, inicio: '2026-01-01', frecuencia: 0, duracion: 24 }));
  assert.equal(validar({ alquilerInicial: 1, inicio: '2026-01-01', frecuencia: 3, duracion: 24 }), null);
  assert.throws(() => calcularCronograma({ ...base, alquilerInicial: NaN }), ErrorDeEntrada);
});

test('variacionesIPC y promedioIPC', () => {
  const r = variacionesIPC({ '2026-01': 10 }, '2026-01', '2026-02', 5);
  assert.deepEqual(r.meses.map((m) => m.supuesta), [false, true]);
  assert.ok(Math.abs(r.factor! - 1.1 * 1.05) < 1e-12);
  assert.equal(variacionesIPC({}, '2026-01', '2026-01', null).factor, null);
  assert.equal(promedioIPC({ '2026-01': 1, '2026-02': 2, '2026-03': 3, '2026-04': 4 }, 3), 3);
  assert.equal(promedioIPC({}), null);
});

test('gastos de ingreso: depósito, adelantado y honorarios sobre el total del contrato', () => {
  const r = gastosDeIngreso({ alquilerMensual: 500000, duracion: 24, mesesDeposito: 1, mesesAdelantados: 1, honorariosPct: 4, selladoPct: 0, otros: 50000 });
  const por = Object.fromEntries(r.lineas.map((l) => [l.clave, l.monto]));
  assert.equal(por.adelantado, 500000);
  assert.equal(por.deposito, 500000);
  assert.equal(por.honorarios, 480000);
  assert.equal(por.sellado, undefined);
  assert.equal(r.total, 1530000);
  assert.ok(Math.abs(r.enAlquileres - 3.06) < 1e-9);
  assert.deepEqual(gastosDeIngreso({ alquilerMensual: 0, duracion: 24, mesesDeposito: 1, mesesAdelantados: 1, honorariosPct: 4, selladoPct: 0, otros: 0 }).lineas, []);
});

test('rentabilidad bruta, neta y años de recupero', () => {
  const r = rentabilidad({ precioCompra: 100000, alquilerMensual: 500, mesesVacios: 1, gastosAnuales: 500 })!;
  assert.equal(r.ingresoBrutoAnual, 6000);
  assert.equal(r.ingresoNetoAnual, 5000);
  assert.equal(r.brutaPct, 6);
  assert.equal(r.netaPct, 5);
  assert.equal(r.anosDeRecupero, 20);
  assert.equal(rentabilidad({ precioCompra: 0, alquilerMensual: 1, mesesVacios: 0, gastosAnuales: 0 }), null);
  assert.equal(rentabilidad({ precioCompra: 1000, alquilerMensual: 10, mesesVacios: 0, gastosAnuales: 500 })!.anosDeRecupero, null);
});

test('avisos: el texto de WhatsApp lleva alquiler vigente, próximo ajuste y cuenta; el HTML escapa lo que tipea la gente', () => {
  const c = calcularCronograma(base);
  const t = textoAvisoAjuste(c, { referencia: 'Corrientes 1234 3B', quien: 'Bruno' });
  assert.match(t, /Corrientes 1234 3B/);
  assert.match(t, /Alquiler vigente \(desde el 01\/04\/2026\)/);
  assert.match(t, /Próximo ajuste \(01\/07\/2026\)/);
  assert.match(t, /Acumulado/);
  assert.match(t, /— Bruno/);
  assert.ok(htmlAjuste(c, { referencia: '<script>x</script>' }).includes('&lt;script&gt;'));
  const g = textoAvisoGastos([{ clave: 'a', concepto: 'Depósito', detalle: '1 mes', monto: 1000 }], 1000);
  assert.match(g, /Total: \$ 1\.000/);
});

test('numeroDeTexto entiende el formato argentino', async () => {
  const { numeroDeTexto } = await import('../src/lib/kit/entrada.ts');
  assert.equal(numeroDeTexto('1.250.000'), 1250000);
  assert.equal(numeroDeTexto('1250000'), 1250000);
  assert.equal(numeroDeTexto('$ 450.000'), 450000);
  assert.equal(numeroDeTexto('2,5'), 2.5);
  assert.equal(numeroDeTexto('4.15'), 4.15);
  assert.equal(numeroDeTexto('1.234,56'), 1234.56);
  assert.equal(numeroDeTexto(''), null);
  assert.equal(numeroDeTexto('abc'), null);
  assert.equal(numeroDeTexto('1,2,3'), null);
});

test('fuentes: IPC desde niveles, ICL en formato v3 y v4, y el archivo generado se puede volver a leer', async () => {
  const f = await import('../src/lib/kit/fuentes.ts');
  assert.deepEqual(f.ipcDesdeNiveles({ data: [['2026-02-01', 102], ['2026-01-01', 100], ['2026-03-01', 105.06]] }), { '2026-02': 2, '2026-03': 3 });
  assert.throws(() => f.ipcDesdeNiveles({}));
  const csv = [
    'Codigo;Descripcion;Clasificador;Periodo;Indice_IPC;v_m_IPC;v_i_a_IPC;Region',
    '0;NIVEL GENERAL;Nivel general y divisiones COICOP;201612;100;NA;NA;Nacional',
    '0;NIVEL GENERAL;Nivel general y divisiones COICOP;202609;12510,1;2,1;32,9;Nacional',
    '0;NIVEL GENERAL;Nivel general y divisiones COICOP;202609;12000;9,9;30;GBA',
    '01;Alimentos;Nivel general y divisiones COICOP;202609;13000;3,5;34;Nacional',
    '0;NIVEL GENERAL;Nivel general y divisiones COICOP;202610;12785,9;2,2;33,1;Nacional',
  ].join('\r\n');
  assert.deepEqual(f.ipcDesdeCsvIndec(csv), { '2026-09': 2.1, '2026-10': 2.2 });
  assert.throws(() => f.ipcDesdeCsvIndec('a;b;c\n1;2;3'));
  assert.deepEqual(f.iclDesdeBcra({ results: [{ idVariable: 40, fecha: '2026-01-02', valor: 2 }] }), [['2026-01-02', 2]]);
  assert.deepEqual(f.iclDesdeBcra({ results: [{ idVariable: 40, detalle: [{ fecha: '2026-01-03', valor: 3 }] }] }), [['2026-01-03', 3]]);
  assert.deepEqual(f.normalizarICL([['2026-01-02', 2], ['2026-01-01', 1], ['2026-01-02', 2.5]]), [['2026-01-01', 1], ['2026-01-02', 2.5]]);
  const texto = f.archivoDeIndices({ provisorio: false, actualizado: '2026-12-10', ipc: { '2026-01': 2.1 }, icl: [['2026-01-01', 1.5]] });
  assert.match(texto, /'2026-01': 2\.1,/);
  assert.match(texto, /\['2026-01-01', 1\.5\],/);
  assert.match(texto, /provisorio: false/);
});

test('gastos en Provincia: honorarios fuera de la escala de la Ley 10.973 avisan', async () => {
  const g = await import('../src/lib/kit/gastos.ts');
  assert.equal(g.avisoHonorarios(1.5), null);
  assert.equal(g.avisoHonorarios(2), null);
  assert.match(g.avisoHonorarios(4.15)!, /fuera de escala/);
  assert.match(g.avisoHonorarios(0.5)!, /fuera de escala/);
  assert.equal(g.GASTOS_POR_DEFECTO.honorariosPct, 2);
});
