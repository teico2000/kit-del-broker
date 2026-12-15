// Fechas del Kit del broker: texto "AAAA-MM-DD" y "AAAA-MM", sin zonas horarias.
// Todo es aritmética de calendario, para que el resultado sea el mismo en cualquier teléfono.

const DOS = (n: number) => String(n).padStart(2, '0');
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export type Mes = string; // "AAAA-MM"

/** Devuelve [año, mes, día] si el texto es una fecha de calendario real; si no, null. */
export function partesFecha(iso: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [a, me, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(a, me - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== me - 1 || f.getUTCDate() !== d) return null;
  return [a, me, d];
}

/** Acepta "DD/MM/AAAA" (como lo tipea la gente) y lo pasa a "AAAA-MM-DD"; null si no es una fecha válida. */
export function fechaDeTexto(texto: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const iso = `${m[3]}-${DOS(Number(m[2]))}-${DOS(Number(m[1]))}`;
  return partesFecha(iso) ? iso : null;
}

/** "DD/MM/AAAA" a partir de "AAAA-MM-DD". */
export function fechaATexto(iso: string): string {
  const p = partesFecha(iso);
  return p ? `${DOS(p[2])}/${DOS(p[1])}/${p[0]}` : iso;
}

export function hoyIso(d = new Date()): string {
  return `${d.getFullYear()}-${DOS(d.getMonth() + 1)}-${DOS(d.getDate())}`;
}

export const mesDeFecha = (iso: string): Mes => iso.slice(0, 7);

/** Suma meses a un mes "AAAA-MM" (n puede ser negativo). */
export function sumarMes(mes: Mes, n: number): Mes {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${DOS((total % 12) + 1)}`;
}

/** Cuántos meses hay de `desde` a `hasta` (negativo si hasta es anterior). */
export function mesesEntre(desde: Mes, hasta: Mes): number {
  const [a1, m1] = desde.split('-').map(Number) as [number, number];
  const [a2, m2] = hasta.split('-').map(Number) as [number, number];
  return (a2 - a1) * 12 + (m2 - m1);
}

/** Suma meses a una fecha; si el día no existe en el mes de destino queda el último (31/01 + 1 mes = 28/02). */
export function sumarMesesFecha(iso: string, n: number): string {
  const p = partesFecha(iso);
  if (!p) return iso;
  const mes = sumarMes(`${p[0]}-${DOS(p[1])}`, n);
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return `${mes}-${DOS(Math.min(p[2], ultimo))}`;
}

export const nombreMes = (mes: Mes): string => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return `${MESES_LARGOS[m - 1] ?? mes} ${a}`;
};

export const nombreMesCorto = (mes: Mes): string => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return `${MESES_CORTOS[m - 1] ?? mes} ${a}`;
};

/** "1 de marzo de 2026" a partir de "AAAA-MM-DD". */
export function fechaLarga(iso: string): string {
  const p = partesFecha(iso);
  return p ? `${p[2]} de ${MESES_LARGOS[p[1] - 1]} de ${p[0]}` : iso;
}
