// Rentabilidad de una propiedad para alquilar: cuánto rinde por año sobre lo que costó.

export type DatosRentabilidad = {
  precioCompra: number;
  alquilerMensual: number;
  /** Meses al año sin inquilino (vacancia). */
  mesesVacios: number;
  /** Gastos anuales a cargo del dueño: impuestos, expensas extraordinarias, mantenimiento. */
  gastosAnuales: number;
};

export type ResultadoRentabilidad = {
  ingresoBrutoAnual: number;
  ingresoNetoAnual: number;
  brutaPct: number;
  netaPct: number;
  /** Años para recuperar lo invertido con el ingreso neto; null si el neto no es positivo. */
  anosDeRecupero: number | null;
};

export function rentabilidad(d: DatosRentabilidad): ResultadoRentabilidad | null {
  const ok = [d.precioCompra, d.alquilerMensual, d.mesesVacios, d.gastosAnuales].every((v) => Number.isFinite(v) && v >= 0);
  if (!ok || d.precioCompra <= 0 || d.alquilerMensual <= 0 || d.mesesVacios > 12) return null;
  const ingresoBrutoAnual = d.alquilerMensual * 12;
  const ingresoNetoAnual = d.alquilerMensual * (12 - d.mesesVacios) - d.gastosAnuales;
  return {
    ingresoBrutoAnual,
    ingresoNetoAnual,
    brutaPct: (ingresoBrutoAnual / d.precioCompra) * 100,
    netaPct: (ingresoNetoAnual / d.precioCompra) * 100,
    anosDeRecupero: ingresoNetoAnual > 0 ? d.precioCompra / ingresoNetoAnual : null,
  };
}
