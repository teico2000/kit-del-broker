import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, Text, View } from 'react-native';
import { espacio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Chip, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { mandarPorWhatsapp } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { mensajeDeError } from '../lib/formato';
import { CARACTERISTICAS, descripcionAviso, tituloAviso, type Caracteristica, type Operacion, type TipoPropiedad } from '../lib/kit/descripcion';
import { numeroDeTexto } from '../lib/kit/entrada';

const OPERACIONES: { valor: Operacion; texto: string }[] = [{ valor: 'venta', texto: 'Venta' }, { valor: 'alquiler', texto: 'Alquiler' }];
const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const TIPOS: { valor: TipoPropiedad; texto: string }[] = [
  { valor: 'departamento', texto: 'Depto.' }, { valor: 'casa', texto: 'Casa' }, { valor: 'ph', texto: 'PH' },
  { valor: 'local', texto: 'Local' }, { valor: 'oficina', texto: 'Oficina' }, { valor: 'terreno', texto: 'Terreno' },
];

export default function Descripcion() {
  const [operacion, setOperacion] = useState<Operacion>('venta');
  const [tipoProp, setTipoProp] = useState<TipoPropiedad>('departamento');
  const [barrio, setBarrio] = useState('');
  const [ambientes, setAmbientes] = useState('');
  const [dormitorios, setDormitorios] = useState('');
  const [banos, setBanos] = useState('');
  const [cubiertos, setCubiertos] = useState('');
  const [totales, setTotales] = useState('');
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [valor, setValor] = useState('');
  const [expensas, setExpensas] = useState('');
  const [marcadas, setMarcadas] = useState<Caracteristica[]>([]);
  const [extra, setExtra] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { firma } = usePerfil();

  const datos = { operacion, tipo: tipoProp, barrio, ambientes: numeroDeTexto(ambientes), dormitorios: numeroDeTexto(dormitorios), banos: numeroDeTexto(banos), metrosCubiertos: numeroDeTexto(cubiertos), metrosTotales: numeroDeTexto(totales), precio: numeroDeTexto(valor), moneda, expensas: numeroDeTexto(expensas), caracteristicas: marcadas, extra };
  const texto = { titulo: tituloAviso(datos), cuerpo: descripcionAviso(datos) };
  const listo = !!(barrio.trim() || ambientes.trim() || cubiertos.trim() || totales.trim());
  const completo = `${texto.titulo}\n\n${texto.cuerpo}${firma ? `\n\n${firma}` : ''}`;
  const alternar = (c: Caracteristica) => setMarcadas((m) => (m.includes(c) ? m.filter((x) => x !== c) : [...m, c]));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Text style={tipo.secundario}>Completá lo que sepas y el texto se arma solo, sin conexión. Después lo retocás donde lo pegues.</Text>
          <Segmentado opciones={OPERACIONES} valor={operacion} onCambio={setOperacion} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
            {TIPOS.map((t) => <Chip key={t.valor} texto={t.texto} activo={tipoProp === t.valor} onPress={() => setTipoProp(t.valor)} />)}
          </View>
          <Campo etiqueta="Barrio o zona" placeholder="Ej.: Palermo" value={barrio} onChangeText={setBarrio} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Ambientes" keyboardType="numeric" value={ambientes} onChangeText={setAmbientes} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Dormitorios" keyboardType="numeric" value={dormitorios} onChangeText={setDormitorios} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Baños" keyboardType="numeric" value={banos} onChangeText={setBanos} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="m² cubiertos" keyboardType="numeric" value={cubiertos} onChangeText={setCubiertos} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="m² totales" keyboardType="numeric" value={totales} onChangeText={setTotales} /></View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Lo que tiene</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {CARACTERISTICAS.map((c) => <Chip key={c.clave} texto={c.texto} activo={marcadas.includes(c.clave)} onPress={() => alternar(c.clave)} />)}
            </View>
          </View>
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta={operacion === 'venta' ? 'Precio' : 'Alquiler'} opcional keyboardType="numeric" value={valor} onChangeText={setValor} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Expensas ($)" opcional keyboardType="numeric" value={expensas} onChangeText={setExpensas} /></View>
          </View>
          <Campo etiqueta="Algo más" opcional placeholder="Ej.: a dos cuadras del subte" value={extra} onChangeText={setExtra} multiline />

          {listo && (
            <Tarjeta style={{ gap: espacio.m }}>
              <Text style={tipo.subtitulo} selectable>{texto.titulo}</Text>
              <Text style={tipo.cuerpo} selectable>{texto.cuerpo}</Text>
            </Tarjeta>
          )}
          {!!error && <Aviso tono="peligro" texto={error} />}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton titulo="WhatsApp" icono="message-circle" deshabilitado={!listo} onPress={() => { setError(null); mandarPorWhatsapp(completo).catch((e) => setError(mensajeDeError(e))); }} style={{ flex: 1 }} />
        <Boton titulo="Compartir" icono="share" variante="secundario" deshabilitado={!listo} onPress={() => { setError(null); Share.share({ message: completo }).catch((e) => setError(mensajeDeError(e))); }} style={{ flex: 1 }} />
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
