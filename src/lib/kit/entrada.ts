// Lo que tipea la persona, convertido en números. Acepta "1.250.000", "1250000" y "2,5".

/** Número de un texto en formato argentino (punto de miles, coma decimal); null si está vacío o no es un número. */
export function numeroDeTexto(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, '').replace(/^\$/, '');
  if (!t) return null;
  // Con coma, la coma es el decimal y los puntos son miles. Sin coma, el punto solo es decimal si no hay más de un punto ni grupos de 3.
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t;
  if (!/^\d+(\.\d+)?$/.test(normal)) return null;
  return Number(normal);
}

/** Formatea un monto mientras se escribe: "1250000" → "1.250.000"; respeta una coma decimal ("2,5"). */
export function formatearMonto(texto: string, decimales = true): string {
  const limpio = texto.replace(/[^\d,]/g, '');
  const [entera, ...resto] = limpio.split(',');
  const miles = (entera ?? '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!decimales || resto.length === 0) return miles;
  return `${miles || '0'},${resto.join('').slice(0, 2)}`;
}

/** Máscara de fecha: "01032026" → "01/03/2026" mientras se escribe. */
export function mascaraFecha(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
