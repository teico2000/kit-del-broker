import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Chip, Contador, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { CampoMonto, compartirTexto, Encabezado, mandarPorWhatsapp } from '../features/kit/piezas';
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
  const [ambientes, setAmbientes] = useState<number | null>(null);
  const [dormitorios, setDormitorios] = useState<number | null>(null);
  const [banos, setBanos] = useState<number | null>(null);
  const [cubiertos, setCubiertos] = useState('');
  const [totales, setTotales] = useState('');
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [valor, setValor] = useState('');
  const [expensas, setExpensas] = useState('');
  const [marcadas, setMarcadas] = useState<Caracteristica[]>([]);
  const [extra, setExtra] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { firma } = usePerfil();

  const datos = { operacion, tipo: tipoProp, barrio, ambientes, dormitorios, banos, metrosCubiertos: numeroDeTexto(cubiertos), metrosTotales: numeroDeTexto(totales), precio: numeroDeTexto(valor), moneda, expensas: numeroDeTexto(expensas), caracteristicas: marcadas, extra };
  const texto = { titulo: tituloAviso(datos), cuerpo: descripcionAviso(datos) };
  const listo = !!(barrio.trim() || ambientes || cubiertos.trim() || totales.trim());
  const completo = `${texto.titulo}\n\n${texto.cuerpo}${firma ? `\n\n${firma}` : ''}`;
  const alternar = (c: Caracteristica) => setMarcadas((m) => (m.includes(c) ? m.filter((x) => x !== c) : [...m, c]));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="Un aviso " acento="que se lea" bajada="Completá lo que sepas y el texto se arma solo, sin conexión. Después lo retocás donde lo pegues." />
          <Segmentado opciones={OPERACIONES} valor={operacion} onCambio={setOperacion} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
            {TIPOS.map((t) => <Chip key={t.valor} texto={t.texto} activo={tipoProp === t.valor} onPress={() => setTipoProp(t.valor)} />)}
          </View>
          <Campo etiqueta="Barrio o zona" placeholder="Ej.: Palermo" value={barrio} onChangeText={setBarrio} />
          <Tarjeta style={{ gap: 0, paddingVertical: espacio.xs }}>
            <Contador etiqueta="Ambientes" valor={ambientes} onCambio={setAmbientes} inicial={2} />
            <View style={{ height: 1, backgroundColor: color.linea }} />
            <Contador etiqueta="Dormitorios" valor={dormitorios} onCambio={setDormitorios} />
            <View style={{ height: 1, backgroundColor: color.linea }} />
            <Contador etiqueta="Baños" valor={banos} onCambio={setBanos} />
          </Tarjeta>
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><CampoMonto etiqueta="m² cubiertos" moneda={null} value={cubiertos} onChangeText={setCubiertos} /></View>
            <View style={{ flex: 1 }}><CampoMonto etiqueta="m² totales" moneda={null} value={totales} onChangeText={setTotales} /></View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Lo que tiene</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {CARACTERISTICAS.map((c) => <Chip key={c.clave} texto={c.texto} activo={marcadas.includes(c.clave)} onPress={() => alternar(c.clave)} />)}
            </View>
          </View>
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><CampoMonto etiqueta={operacion === 'venta' ? 'Precio' : 'Alquiler'} opcional moneda={moneda} value={valor} onChangeText={setValor} /></View>
            <View style={{ flex: 1 }}><CampoMonto etiqueta="Expensas" opcional value={expensas} onChangeText={setExpensas} /></View>
          </View>
          <Campo etiqueta="Algo más" opcional placeholder="Ej.: a dos cuadras del subte" value={extra} onChangeText={setExtra} multiline />

          {listo && (
            <Tarjeta style={{ gap: espacio.m }}>
              <Text style={tipo.etiqueta}>Así queda</Text>
              <Text style={tipo.subtitulo} selectable>{texto.titulo}</Text>
              <Text style={tipo.cuerpo} selectable>{texto.cuerpo}</Text>
            </Tarjeta>
          )}
          {!!error && <Aviso tono="peligro" texto={error} />}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton titulo="WhatsApp" icono="message-circle" deshabilitado={!listo} onPress={() => { setError(null); mandarPorWhatsapp(completo).catch((e) => setError(mensajeDeError(e))); }} style={{ flex: 1 }} />
        <Boton titulo={Platform.OS === 'web' ? 'Copiar' : 'Compartir'} icono={Platform.OS === 'web' ? 'copy' : 'share'} variante="secundario" deshabilitado={!listo} onPress={() => { setError(null); compartirTexto(completo).catch((e) => setError(mensajeDeError(e))); }} style={{ flex: 1 }} />
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
