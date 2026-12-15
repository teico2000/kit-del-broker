// Ajuste de alquiler por IPC o ICL: cronograma período por período, con el detalle de cada cuenta.

import { fechaATexto, mesDeFecha, nombreMesCorto, partesFecha, sumarMes, sumarMesesFecha, type Mes } from './fechas.ts';
import { valorICL, variacionesIPC, type Indices, type VariacionMensual } from './indices.ts';

export type TipoIndice = 'IPC' | 'ICL';

export type DatosAjuste = {
  indice: TipoIndice;
  alquilerInicial: number;
  /** Inicio del contrato, "AAAA-MM-DD". */
  inicio: string;
  /** Cada cuántos meses se ajusta (3, 4, 6, 12). */
  frecuencia: number;
  /** Duración del contrato en meses. */
  duracion: number;
  indices: Pick<Indices, 'ipc' | 'icl'>;
  /**
   * IPC: cuántos meses atrás está el último IPC que se usa. 2 es lo habitual: al ajustar el 1/12 el último publicado es el de octubre.
   */
  rezago?: number;
  /** % mensual con el que se completan los meses sin dato (proyección). null: no se proyecta y esos períodos quedan pendientes. */
  supuestoMensual: number | null;
  /** Hoy, para saber cuál es el alquiler vigente y cuál es el próximo ajuste. */
  hoy: string;
};

export type Estado = 'base' | 'real' | 'proyectado' | 'pendiente';

export type Periodo = {
  numero: number;
  /** Desde cuándo rige este alquiler. */
  desde: string;
  /** Alquiler del período; null si todavía no se puede calcular. */
  alquiler: number | null;
  /** Aumento respecto del período anterior, en %. */
  aumentoPct: number | null;
  estado: Estado;
  /** Las cuentas, línea por línea, para mostrarle al inquilino o al dueño de dónde sale. */
  detalle: string[];
  /** IPC: los meses que entran en el período. */
  meses?: VariacionMensual[];
};

export type Cronograma = {
  indice: TipoIndice;
  periodos: Periodo[];
  /** Período vigente hoy (el último que ya empezó). */
  vigente: Periodo;
  /** Próximo ajuste, si queda alguno dentro del contrato. */
  proximo: Periodo | null;
  /** Problemas de datos o de entrada que el usuario tiene que ver. */
  avisos: string[];
};

export class ErrorDeEntrada extends Error {}

/** Valida lo que tipeó la persona; devuelve el motivo si algo no cierra. */
export function validar(d: Pick<DatosAjuste, 'alquilerInicial' | 'inicio' | 'frecuencia' | 'duracion'>): string | null {
  if (!Number.isFinite(d.alquilerInicial) || d.alquilerInicial <= 0) return 'Poné el alquiler inicial.';
  if (!partesFecha(d.inicio)) return 'La fecha de inicio no es válida. Escribila como DD/MM/AAAA.';
  if (!Number.isInteger(d.duracion) || d.duracion < 1 || d.duracion > 120) return 'La duración tiene que estar entre 1 y 120 meses.';
  if (!Number.isInteger(d.frecuencia) || d.frecuencia < 1 || d.frecuencia > 24) return 'Cada cuántos meses se ajusta tiene que estar entre 1 y 24.';
  return null;
}

const redondear = (n: number) => Math.round(n);
const pct = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Montos con punto de miles y factores con coma decimal, como se leen en Argentina. */
const monto = (n: number) => `$ ${Math.round(n).toLocaleString('es-AR')}`;
const factorTexto = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 6, maximumFractionDigits: 6 });

/** Las fechas de ajuste: inicio + frecuencia, inicio + 2·frecuencia… mientras caigan dentro del contrato. */
export function fechasDeAjuste(inicio: string, frecuencia: number, duracion: number): string[] {
  const fechas: string[] = [];
  for (let k = 1; k * frecuencia < duracion; k++) fechas.push(sumarMesesFecha(inicio, k * frecuencia));
  return fechas;
}

export function calcularCronograma(d: DatosAjuste): Cronograma {
  const error = validar(d);
  if (error) throw new ErrorDeEntrada(error);
  const rezago = d.rezago ?? 2;
  const fechas = fechasDeAjuste(d.inicio, d.frecuencia, d.duracion);
  const avisos: string[] = [];

  const periodos: Periodo[] = [
    { numero: 1, desde: d.inicio, alquiler: d.alquilerInicial, aumentoPct: null, estado: 'base', detalle: ['Alquiler inicial del contrato.'] },
  ];

  let previo = periodos[0]!;
  let fechaPrevia = d.inicio;
  fechas.forEach((fecha, i) => {
    const numero = i + 2;
    const base = previo.alquiler;
    let periodo: Periodo;
    if (d.indice === 'IPC') {
      // El IPC de los `frecuencia` meses que terminan `rezago` meses antes del ajuste, ambos incluidos.
      const ultimo: Mes = sumarMes(mesDeFecha(fecha), -rezago);
      const primero: Mes = sumarMes(ultimo, -(d.frecuencia - 1));
      const { meses, faltantes, factor } = variacionesIPC(d.indices.ipc, primero, ultimo, d.supuestoMensual);
      const proyectado = meses.some((m) => m.supuesta);
      if (factor === null || base === null) {
        periodo = { numero, desde: fecha, alquiler: null, aumentoPct: null, estado: 'pendiente', meses, detalle: [`Falta el IPC de ${faltantes.map(nombreMesCorto).join(', ')}.`] };
      } else {
        const alquiler = redondear(base * factor);
        periodo = {
          numero, desde: fecha, alquiler, aumentoPct: (factor - 1) * 100, estado: proyectado ? 'proyectado' : 'real', meses,
          detalle: [
            ...meses.map((m) => `${nombreMesCorto(m.mes)}: ${m.variacion >= 0 ? '+' : ''}${pct(m.variacion)} %${m.supuesta ? ' (supuesto)' : ''}`),
            `Acumulado: ${pct((factor - 1) * 100)} %`,
            `${monto(base)} × ${factorTexto(factor)} = ${monto(alquiler)}`,
          ],
        };
      }
    } else {
      const antes = valorICL(d.indices.icl, fechaPrevia, d.supuestoMensual);
      const ahora = valorICL(d.indices.icl, fecha, d.supuestoMensual);
      if (!antes || !ahora || base === null) {
        const motivo = !d.indices.icl.length ? 'No hay valores del ICL cargados.' : `Falta el ICL del ${fechaATexto(!antes ? fechaPrevia : fecha)}.`;
        periodo = { numero, desde: fecha, alquiler: null, aumentoPct: null, estado: 'pendiente', detalle: [motivo] };
      } else {
        const factor = ahora.valor / antes.valor;
        const alquiler = redondear(base * factor);
        periodo = {
          numero, desde: fecha, alquiler, aumentoPct: (factor - 1) * 100, estado: antes.supuesto || ahora.supuesto ? 'proyectado' : 'real',
          detalle: [
            `ICL al ${fechaATexto(fechaPrevia)}: ${antes.valor.toLocaleString('es-AR', { maximumFractionDigits: 4 })}${antes.supuesto ? ' (supuesto)' : ''}`,
            `ICL al ${fechaATexto(fecha)}: ${ahora.valor.toLocaleString('es-AR', { maximumFractionDigits: 4 })}${ahora.supuesto ? ' (supuesto)' : ''}`,
            `Variación: ${pct((factor - 1) * 100)} %`,
            `${monto(base)} × ${factorTexto(factor)} = ${monto(alquiler)}`,
          ],
        };
      }
    }
    periodos.push(periodo);
    previo = periodo;
    fechaPrevia = fecha;
  });

  if (periodos.some((p) => p.estado === 'proyectado')) avisos.push('Los montos marcados como estimados completan los meses sin índice con una variación supuesta: se confirman cuando sale el dato oficial.');
  if (periodos.some((p) => p.estado === 'pendiente')) avisos.push(d.indice === 'ICL' && !d.indices.icl.length
    ? 'Esta versión no tiene valores del ICL cargados. Hay que actualizar los índices.'
    : 'Hay períodos que no se pueden calcular porque faltan datos del índice. Podés cargar un supuesto mensual para estimarlos.');

  const vigente = [...periodos].reverse().find((p) => p.desde <= d.hoy) ?? periodos[0]!;
  const proximo = periodos.find((p) => p.desde > d.hoy) ?? null;
  return { indice: d.indice, periodos, vigente, proximo, avisos };
}
