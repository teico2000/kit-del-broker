import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Campo, Chip, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { AccionesDeAviso, Cifra } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlCompra, textoAvisoCompra } from '../lib/kit/aviso';
import { avisoComision, COMPRA_POR_DEFECTO, gastosDeCompra, SELLOS_COMPRA_PBA } from '../lib/kit/compra';
import { numeroDeTexto } from '../lib/kit/entrada';
import type { LineaGasto } from '../lib/kit/gastos';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const t = (n: number) => n.toLocaleString('es-AR');

function Lineas({ lineas, moneda }: { lineas: LineaGasto[]; moneda: string }) {
  return lineas.map((l) => (
    <View key={l.clave} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio.m, borderTopWidth: 1, borderTopColor: color.linea, paddingTop: espacio.m }}>
      <View style={{ flexShrink: 1 }}>
        <Text style={tipo.cuerpoFuerte}>{l.concepto}</Text>
        <Text style={tipo.secundario}>{l.detalle}</Text>
      </View>
      <Text style={tipo.cuerpoFuerte}>{precio(moneda, l.monto)}</Text>
    </View>
  ));
}

export default function GastosDeCompra() {
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [referencia, setReferencia] = useState('');
  const [valor, setValor] = useState('');
  const [comComprador, setComComprador] = useState(t(COMPRA_POR_DEFECTO.comisionCompradorPct));
  const [comVendedor, setComVendedor] = useState(t(COMPRA_POR_DEFECTO.comisionVendedorPct));
  const [sellos, setSellos] = useState(t(COMPRA_POR_DEFECTO.sellosPct));
  const [escribano, setEscribano] = useState(t(COMPRA_POR_DEFECTO.escribanoPct));
  const [tramites, setTramites] = useState(t(COMPRA_POR_DEFECTO.tramitesPct));
  const [vendedor, setVendedor] = useState('');

  const n = (x: string) => numeroDeTexto(x) ?? 0;
  const precioVenta = numeroDeTexto(valor);
  const r = useMemo(() => (precioVenta === null ? null : gastosDeCompra({
    precio: precioVenta,
    comisionCompradorPct: n(comComprador),
    comisionVendedorPct: n(comVendedor),
    sellosPct: n(sellos),
    escribanoPct: n(escribano),
    tramitesPct: n(tramites),
    gastosVendedor: n(vendedor),
  })), [precioVenta, comComprador, comVendedor, sellos, escribano, tramites, vendedor]);
  const aviso = avisoComision(n(comComprador), n(comVendedor));
  const { firma } = usePerfil();
  const ref = { referencia, quien: firma };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} />
          <Campo etiqueta="Precio de venta" icono="home" keyboardType="numeric" placeholder="120.000" value={valor} onChangeText={setValor} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Comisión comprador %" keyboardType="numeric" value={comComprador} onChangeText={setComComprador} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Comisión vendedor %" keyboardType="numeric" value={comVendedor} onChangeText={setComVendedor} /></View>
          </View>
          {!!aviso && <Aviso tono="advertencia" texto={aviso} />}
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Impuesto de sellos (se reparte mitad y mitad)</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {SELLOS_COMPRA_PBA.map((o) => <Chip key={o.clave} texto={`${o.texto} · ${t(o.pct)} %`} activo={n(sellos) === o.pct} onPress={() => setSellos(t(o.pct))} />)}
            </View>
            <Campo etiqueta="Sellos %" sinEtiqueta keyboardType="numeric" value={sellos} onChangeText={setSellos} />
          </View>
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Escribano %" keyboardType="numeric" value={escribano} onChangeText={setEscribano} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Trámites %" keyboardType="numeric" value={tramites} onChangeText={setTramites} /></View>
          </View>
          <Campo etiqueta="Gastos del vendedor" opcional keyboardType="numeric" placeholder="Certificados, deudas" value={vendedor} onChangeText={setVendedor} />
          <Text style={tipo.secundario}>Valores iniciales de Provincia de Buenos Aires (Ley 10.973 y sellos al 2 %), a confirmar con el escribano: ajustalos a tu caso.</Text>

          {r && precioVenta !== null && (
            <View style={{ gap: espacio.l }}>
              <Tarjeta style={{ gap: espacio.m }}>
                <Cifra etiqueta="El comprador pone en total" valor={precio(moneda, r.comprador.total)} nota={`${precio(moneda, r.comprador.gastos)} de gastos · ${t(Math.round((r.comprador.gastos / precioVenta) * 1000) / 10)} % del precio`} destacada />
                <Lineas lineas={r.comprador.lineas} moneda={moneda} />
              </Tarjeta>
              <Tarjeta style={{ gap: espacio.m }}>
                <Cifra etiqueta="Al vendedor le queda" valor={precio(moneda, r.vendedor.neto)} nota={`${precio(moneda, r.vendedor.gastos)} de gastos`} />
                <Lineas lineas={r.vendedor.lineas} moneda={moneda} />
              </Tarjeta>
              <Aviso tono="info" texto="No incluye hipoteca ni impuestos a la ganancia del vendedor. Estimación orientativa." />
            </View>
          )}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!r || precioVenta === null}
        texto={r && precioVenta !== null ? textoAvisoCompra(r, moneda, precioVenta, ref) : ''}
        html={r && precioVenta !== null ? htmlCompra(r, moneda, precioVenta, ref) : ''}
        archivo="Gastos de compraventa.pdf"
      />
    </KeyboardAvoidingView>
  );
}
