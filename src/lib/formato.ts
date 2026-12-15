/** "USD 150.000", "$ 150.000" o "-" si no hay valor. */
export function precio(moneda: string | null | undefined, valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '-';
  const numero = Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  // En Argentina los pesos se escriben con "$"; los dólares, con "USD".
  const simbolo = moneda === 'ARS' ? '$' : moneda ?? '';
  return `${simbolo} ${numero}`.trim();
}

/** Escapa texto para meterlo en el HTML de un PDF. */
export function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Texto para mostrarle a la persona cuando algo falla. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Ocurrió un error inesperado.';
}
