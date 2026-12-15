import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Boton, Campo, Contenido, Segmentado, Tarjeta, TituloSeccion } from '../components/ui';
import { AccionesDeAviso, Cifra } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlTasacion, textoAvisoTasacion } from '../lib/kit/aviso';
import { numeroDeTexto } from '../lib/kit/entrada';
import { MINIMO_COMPARABLES, NEGOCIACION_POR_DEFECTO, tasar, veredictoPrecio, type Comparable } from '../lib/kit/tasacion';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const TIPOS = [{ valor: 'publicada' as const, texto: 'Publicada' }, { valor: 'vendida' as const, texto: 'Vendida' }];
const MAXIMO = 8;

type Fila = { id: number; referencia: string; precio: string; metros: string; tipo: 'publicada' | 'vendida'; ajuste: string };
const filaVacia = (id: number): Fila => ({ id, referencia: '', precio: '', metros: '', tipo: 'publicada', ajuste: '' });

/** Número con signo: "-10" o "+5" o "5". */
function ajusteDeTexto(t: string): number {
  const negativo = t.trim().startsWith('-');
  const n = numeroDeTexto(t.replace(/^[\s+-]+/, ''));
  return n === null ? 0 : negativo ? -n : n;
}

function FilaComparable({ f, numero, onCambio, onQuitar }: { f: Fila; numero: number; onCambio: (f: Fila) => void; onQuitar?: () => void }) {
  return (
    <Tarjeta style={{ gap: espacio.m }}>
      <TituloSeccion titulo={`Comparable ${numero}`} accion={onQuitar ? { titulo: 'Quitar', onPress: onQuitar } : undefined} />
      <Segmentado opciones={TIPOS} valor={f.tipo} onCambio={(tipo) => onCambio({ ...f, tipo })} />
      <Campo etiqueta="Dirección o link" opcional placeholder="Ej.: Moreno 850, 2° A" value={f.referencia} onChangeText={(referencia) => onCambio({ ...f, referencia })} />
      <View style={{ flexDirection: 'row', gap: espacio.m }}>
        <View style={{ flex: 3 }}><Campo etiqueta="Precio" keyboardType="numeric" placeholder="95.000" value={f.precio} onChangeText={(precio) => onCambio({ ...f, precio })} /></View>
        <View style={{ flex: 2 }}><Campo etiqueta="m²" keyboardType="numeric" placeholder="60" value={f.metros} onChangeText={(metros) => onCambio({ ...f, metros })} /></View>
      </View>
      <Campo etiqueta="Ajuste (%)" opcional keyboardType="numbers-and-punctuation" placeholder="Ej.: -10 si está mejor que la tuya" value={f.ajuste} onChangeText={(ajuste) => onCambio({ ...f, ajuste })} />
    </Tarjeta>
  );
}

export default function Tasacion() {
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [referencia, setReferencia] = useState('');
  const [metros, setMetros] = useState('');
  const [pide, setPide] = useState('');
  const [negociacion, setNegociacion] = useState(String(NEGOCIACION_POR_DEFECTO));
  const [filas, setFilas] = useState<Fila[]>([filaVacia(1), filaVacia(2), filaVacia(3)]);

  const m = numeroDeTexto(metros);
  const neg = numeroDeTexto(negociacion) ?? 0;
  const r = useMemo(() => {
    if (m === null) return null;
    const comparables: Comparable[] = filas.map((f) => ({
      referencia: f.referencia,
      precio: numeroDeTexto(f.precio) ?? NaN,
      metros: numeroDeTexto(f.metros) ?? NaN,
      publicada: f.tipo === 'publicada',
      ajustePct: ajusteDeTexto(f.ajuste),
    }));
    return tasar({ metros: m, comparables, negociacionPct: neg, pideDueno: numeroDeTexto(pide) });
  }, [m, neg, filas, pide]);

  const veredicto = r ? veredictoPrecio(r.diferenciaPct) : null;
  const { firma } = usePerfil();
  const ref = { referencia, quien: firma };
  const cambiar = (f: Fila) => setFilas((fs) => fs.map((x) => (x.id === f.id ? f : x)));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Text style={tipo.secundario}>Cargá la propiedad y entre 3 y 5 parecidas de la zona. Todos los precios en la misma moneda.</Text>
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <Campo etiqueta="Propiedad a tasar" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Superficie (m²)" keyboardType="numeric" placeholder="65" value={metros} onChangeText={setMetros} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Pide el dueño" opcional keyboardType="numeric" placeholder="110.000" value={pide} onChangeText={setPide} /></View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Campo etiqueta="Descuento por negociación (%)" keyboardType="numeric" value={negociacion} onChangeText={setNegociacion} />
            <Text style={tipo.secundario}>Se descuenta a las publicadas, porque se suelen cerrar por debajo de lo que piden.</Text>
          </View>

          {filas.map((f, i) => (
            <FilaComparable key={f.id} f={f} numero={i + 1} onCambio={cambiar} onQuitar={filas.length > MINIMO_COMPARABLES ? () => setFilas((fs) => fs.filter((x) => x.id !== f.id)) : undefined} />
          ))}
          {filas.length < MAXIMO && (
            <Boton titulo="Sumar comparable" icono="plus" variante="secundario" onPress={() => setFilas((fs) => [...fs, filaVacia(Math.max(...fs.map((x) => x.id)) + 1)])} />
          )}

          {r && m !== null && (
            <View style={{ gap: espacio.l }}>
              <Tarjeta style={{ gap: espacio.l }}>
                <Cifra etiqueta="Valor sugerido" valor={precio(moneda, r.sugerido)} nota={`Rango: ${precio(moneda, r.minimo)} a ${precio(moneda, r.maximo)}`} destacada />
                <Cifra etiqueta="Valor por m² de referencia" valor={precio(moneda, r.m2Mediana)} nota={`Mediana de ${r.comparables.length} comparables · promedio ${precio(moneda, r.m2Promedio)}`} />
              </Tarjeta>
              {veredicto && <Aviso tono={veredicto.tono} texto={veredicto.texto} />}
              {r.avisos.map((a) => <Aviso key={a} tono="advertencia" texto={a} />)}
              <Text style={[tipo.secundario, { color: color.tinta500 }]}>Tasación orientativa por comparables. No reemplaza una tasación firmada por un martillero.</Text>
            </View>
          )}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!r || m === null}
        texto={r && m !== null ? textoAvisoTasacion(r, moneda, m, ref) : ''}
        html={r && m !== null ? htmlTasacion(r, moneda, m, neg, ref) : ''}
        archivo="Tasación orientativa.pdf"
      />
    </KeyboardAvoidingView>
  );
}
