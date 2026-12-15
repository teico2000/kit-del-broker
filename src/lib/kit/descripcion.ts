// Descripción de aviso armada con una plantilla, sin conexión: título y texto
// listos para pegar en un portal o mandar por WhatsApp.

export type Operacion = 'venta' | 'alquiler';
export type TipoPropiedad = 'departamento' | 'casa' | 'ph' | 'local' | 'oficina' | 'terreno';

export type DatosAviso = {
  operacion: Operacion;
  tipo: TipoPropiedad;
  ambientes: number | null;
  dormitorios: number | null;
  banos: number | null;
  metrosCubiertos: number | null;
  metrosTotales: number | null;
  barrio: string;
  precio: number | null;
  moneda: 'USD' | 'ARS';
  expensas: number | null;
  caracteristicas: Caracteristica[];
  /** Algo propio que el broker quiere sumar, tal cual. */
  extra: string;
};

export const CARACTERISTICAS = [
  { clave: 'luminoso', texto: 'Luminoso' },
  { clave: 'balcon', texto: 'Balcón' },
  { clave: 'patio', texto: 'Patio' },
  { clave: 'parrilla', texto: 'Parrilla' },
  { clave: 'cochera', texto: 'Cochera' },
  { clave: 'amenities', texto: 'Amenities' },
  { clave: 'estrenar', texto: 'A estrenar' },
  { clave: 'reciclado', texto: 'Reciclado' },
  { clave: 'credito', texto: 'Apto crédito' },
  { clave: 'mascotas', texto: 'Acepta mascotas' },
] as const;
export type Caracteristica = (typeof CARACTERISTICAS)[number]['clave'];

const NOMBRE: Record<TipoPropiedad, string> = { departamento: 'Departamento', casa: 'Casa', ph: 'PH', local: 'Local', oficina: 'Oficina', terreno: 'Terreno' };

/** Lo que se dice de cada característica dentro del texto. */
const FRASE: Record<Caracteristica, string> = {
  luminoso: 'muy luminoso',
  balcon: 'con balcón',
  patio: 'con patio',
  parrilla: 'con parrilla',
  cochera: 'con cochera',
  amenities: 'en edificio con amenities',
  estrenar: 'a estrenar',
  reciclado: 'reciclado a nuevo',
  credito: 'apto crédito hipotecario',
  mascotas: 'acepta mascotas',
};

const num = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`;
const dinero = (moneda: string, n: number) => `${moneda === 'ARS' ? '$' : moneda} ${Math.round(n).toLocaleString('es-AR')}`;
const valido = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

function lista(partes: string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;
}

/** "Departamento 3 ambientes con balcón en Palermo": corto, para el título del portal (hasta 70 letras). */
export function tituloAviso(d: DatosAviso): string {
  const partes = [NOMBRE[d.tipo]];
  if (valido(d.ambientes) && d.tipo !== 'terreno') partes.push(plural(d.ambientes, 'ambiente', 'ambientes'));
  else if (valido(d.metrosTotales)) partes.push(`${num(d.metrosTotales)} m²`);
  const destacada = d.caracteristicas.find((c) => c !== 'luminoso' && c !== 'credito' && c !== 'mascotas');
  if (destacada) partes.push(FRASE[destacada]);
  if (d.barrio.trim()) partes.push(`en ${d.barrio.trim()}`);
  let t = partes.join(' ');
  if (d.operacion === 'alquiler') t = `Alquiler: ${t}`;
  return t.length > 70 ? `${t.slice(0, 69).trimEnd()}…` : t;
}

export function descripcionAviso(d: DatosAviso): string {
  const p: string[] = [];
  const accion = d.operacion === 'venta' ? 'Se vende' : 'Se alquila';
  const nombre = NOMBRE[d.tipo].toLowerCase();
  const donde = d.barrio.trim() ? ` en ${d.barrio.trim()}` : '';

  const rasgos: string[] = [];
  if (valido(d.ambientes) && d.tipo !== 'terreno') rasgos.push(plural(d.ambientes, 'ambiente', 'ambientes'));
  const intro = `${accion} ${d.tipo === 'casa' ? 'linda casa' : nombre}${rasgos.length ? ` de ${rasgos.join('')}` : ''}${donde}`;
  const adjetivos = d.caracteristicas.filter((c) => c === 'luminoso' || c === 'estrenar' || c === 'reciclado').map((c) => FRASE[c]);
  p.push(`${intro}${adjetivos.length ? `, ${lista(adjetivos)}` : ''}.`);

  const distribucion: string[] = [];
  if (valido(d.dormitorios)) distribucion.push(plural(d.dormitorios, 'dormitorio', 'dormitorios'));
  if (valido(d.banos)) distribucion.push(plural(d.banos, 'baño', 'baños'));
  const sup: string[] = [];
  if (valido(d.metrosCubiertos)) sup.push(`${num(d.metrosCubiertos)} m² cubiertos`);
  if (valido(d.metrosTotales) && d.metrosTotales !== d.metrosCubiertos) sup.push(`${num(d.metrosTotales)} m² totales`);
  if (distribucion.length || sup.length) {
    p.push([distribucion.length ? `Cuenta con ${lista(distribucion)}` : '', sup.length ? `${distribucion.length ? ', en ' : 'Tiene '}${lista(sup)}` : ''].join('') + '.');
  }

  const extras = d.caracteristicas.filter((c) => !['luminoso', 'estrenar', 'reciclado', 'credito', 'mascotas'].includes(c)).map((c) => FRASE[c].replace(/^con /, '').replace(/^en edificio con /, ''));
  if (extras.length) p.push(`Además tiene ${lista(extras)}.`);
  if (d.caracteristicas.includes('credito') && d.operacion === 'venta') p.push('Apto crédito hipotecario.');
  if (d.caracteristicas.includes('mascotas') && d.operacion === 'alquiler') p.push('Acepta mascotas.');
  if (d.extra.trim()) p.push(d.extra.trim().replace(/([^.!?])$/, '$1.'));

  const cierre: string[] = [];
  if (valido(d.precio)) cierre.push(`${d.operacion === 'venta' ? 'Precio' : 'Alquiler'}: ${dinero(d.moneda, d.precio)}${d.operacion === 'alquiler' ? ' por mes' : ''}`);
  if (valido(d.expensas)) cierre.push(`Expensas: $ ${Math.round(d.expensas).toLocaleString('es-AR')}`);
  if (cierre.length) p.push(cierre.join(' · ') + '.');
  p.push('¡Consultanos para coordinar una visita!');
  return p.join('\n\n');
}
