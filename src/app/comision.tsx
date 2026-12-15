import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { BarraInferior, Boton, Chip, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { BarraComposicion, CampoMonto, CampoPorcentaje, Encabezado, FilaRecibo, mandarPorWhatsapp, Nota, TarjetaOscura, CifraOscura } from '../features/kit/piezas';
import { precio } from '../lib/formato';
import { comision, COMISION_POR_DEFECTO, COMPARTIDA } from '../lib/kit/comision';
import { numeroDeTexto } from '../lib/kit/entrada';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const coma = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

/** Cuánto le queda al broker de una operación: la cuenta que nadie hace en voz alta. */
export default function MiComision() {
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [valor, setValor] = useState('');
  const [comprador, setComprador] = useState(coma(COMISION_POR_DEFECTO.compradorPct));
  const [vendedor, setVendedor] = useState(coma(COMISION_POR_DEFECTO.vendedorPct));
  const [compartida, setCompartida] = useState<number>(COMISION_POR_DEFECTO.paraTuInmobiliariaPct);
  const [participacion, setParticipacion] = useState(coma(COMISION_POR_DEFECTO.tuParticipacionPct));
  const [descuentos, setDescuentos] = useState('');

  const n = (t: string) => numeroDeTexto(t) ?? 0;
  const r = numeroDeTexto(valor) === null ? null : comision({
    precio: n(valor), compradorPct: n(comprador), vendedorPct: n(vendedor), paraTuInmobiliariaPct: compartida, tuParticipacionPct: n(participacion), descuentosPct: n(descuentos),
  });
  const plata = (x: number) => precio(moneda, x);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Cuánto te " acento="queda" despues=" a vos?" bajada="De la comisión de una operación, lo que es tuyo después de repartir e impuestos. No sale de tu teléfono." />
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <CampoMonto etiqueta="Precio de la operación" moneda={moneda} grande placeholder="120.000" value={valor} onChangeText={setValor} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><CampoPorcentaje etiqueta="Comprador" value={comprador} onChangeText={setComprador} /></View>
            <View style={{ flex: 1 }}><CampoPorcentaje etiqueta="Vendedor" value={vendedor} onChangeText={setVendedor} /></View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>¿Se comparte con otra inmobiliaria?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {COMPARTIDA.map((c) => <Chip key={c.pct} texto={c.texto} activo={compartida === c.pct} onPress={() => setCompartida(c.pct)} />)}
            </View>
          </View>
          <CampoPorcentaje etiqueta="Tu parte de lo que cobra tu inmobiliaria" value={participacion} onChangeText={setParticipacion} ayuda="100 % si trabajás por tu cuenta." />
          <CampoPorcentaje etiqueta="Impuestos y retenciones" opcional placeholder="0" value={descuentos} onChangeText={setDescuentos} ayuda="Ingresos Brutos, monotributo u otros, sobre tu parte." />

          {r && (
            <View style={{ gap: espacio.l }}>
              <TarjetaOscura>
                <CifraOscura grande etiqueta="Te queda" valor={plata(r.neto)} nota={`De ${plata(r.total)} de comisión total`} />
              </TarjetaOscura>
              <Tarjeta style={{ gap: espacio.s }}>
                <BarraComposicion partes={[r.neto, r.descuentos, r.paraTuInmobiliaria - r.tuParte, r.compartido]} />
                <View>
                  <FilaRecibo indice={0} concepto="Para vos" detalle="Neto" monto={plata(r.neto)} />
                  {r.descuentos > 0 && <FilaRecibo indice={1} concepto="Impuestos" detalle={`${descuentos} % de tu parte`} monto={plata(r.descuentos)} />}
                  {r.paraTuInmobiliaria - r.tuParte > 0 && <FilaRecibo indice={2} concepto="Tu inmobiliaria" monto={plata(r.paraTuInmobiliaria - r.tuParte)} />}
                  {r.compartido > 0 && <FilaRecibo indice={3} concepto="La otra inmobiliaria" detalle="Comisión compartida" monto={plata(r.compartido)} />}
                </View>
                <View style={{ height: 1, backgroundColor: color.linea }} />
                <FilaRecibo concepto="Comisión total" detalle={`${coma(n(comprador) + n(vendedor))} % del precio`} monto={plata(r.total)} />
                <Nota texto="Cuenta orientativa: tus impuestos dependen de tu categoría fiscal." />
              </Tarjeta>
            </View>
          )}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton
          titulo="Mandarme el resumen"
          icono="send"
          variante="secundario"
          deshabilitado={!r}
          onPress={() => {
            if (!r) return;
            void mandarPorWhatsapp([`*Mi comisión* · operación de ${plata(n(valor))}`, `Comisión total: ${plata(r.total)}`, `Para mí: *${plata(r.neto)}*`].join('\n')).catch(() => undefined);
          }}
          style={{ flex: 1 }}
        />
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
