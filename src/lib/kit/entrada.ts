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
