import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { espacio, tipo } from '../components/theme';
import { Aviso, Campo, Chip, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { AccionesDeAviso, BarraComposicion, CampoMonto, CampoPorcentaje, Cifra, Desplegable, Encabezado, FilaRecibo, Nota } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlCompra, textoAvisoCompra } from '../lib/kit/aviso';
import { avisoComision, COMPRA_POR_DEFECTO, gastosDeCompra, SELLOS_COMPRA_PBA } from '../lib/kit/compra';
import { numeroDeTexto } from '../lib/kit/entrada';
import type { LineaGasto } from '../lib/kit/gastos';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const t = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

function Lado({ etiqueta, valor, nota, lineas, moneda, tono }: { etiqueta: string; valor: string; nota: string; lineas: LineaGasto[]; moneda: string; tono: 'terracota' | 'pino' }) {
  return (
    <Tarjeta style={{ gap: espacio.m }}>
      <Cifra etiqueta={etiqueta} valor={valor} nota={nota} destacada tono={tono} />
      <BarraComposicion partes={lineas.map((l) => l.monto)} />
      <View>{lineas.map((l, i) => <FilaRecibo key={l.clave} indice={i} concepto={l.concepto} detalle={l.detalle} monto={precio(moneda, l.monto)} />)}</View>
    </Tarjeta>
  );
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
  const { firma } = usePerfil();

  const n = (x: string) => numeroDeTexto(x) ?? 0;
  const precioVenta = numeroDeTexto(valor);
  const r = precioVenta === null ? null : gastosDeCompra({
    precio: precioVenta, comisionCompradorPct: n(comComprador), comisionVendedorPct: n(comVendedor),
    sellosPct: n(sellos), escribanoPct: n(escribano), tramitesPct: n(tramites), gastosVendedor: n(vendedor),
  });
  const aviso = avisoComision(n(comComprador), n(comVendedor));
  const ref = { referencia, quien: firma };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Cuánto cuesta " acento="escriturar" despues="?" tono="terracota" bajada="Lo que pone el comprador además del precio y lo que le queda al vendedor. Valores de Provincia de Buenos Aires." />
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <CampoMonto etiqueta="Precio de venta" moneda={moneda} grande placeholder="120.000" value={valor} onChangeText={setValor} />

          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><CampoPorcentaje etiqueta="Comisión comprador" value={comComprador} onChangeText={setComComprador} /></View>
            <View style={{ flex: 1 }}><CampoPorcentaje etiqueta="Comisión vendedor" value={comVendedor} onChangeText={setComVendedor} /></View>
          </View>
          {!!aviso && <Aviso tono="advertencia" texto={aviso} />}

          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Impuesto de sellos · mitad y mitad</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {SELLOS_COMPRA_PBA.map((o) => <Chip key={o.clave} texto={`${o.texto} · ${t(o.pct)} %`} activo={n(sellos) === o.pct} onPress={() => setSellos(t(o.pct))} />)}
            </View>
          </View>

          <Desplegable titulo="Escribano y trámites" detalle={`Escribano ${escribano || '0'} % · trámites ${tramites || '0'} % · sellos ${sellos || '0'} %`}>
            <CampoPorcentaje etiqueta="Honorarios del escribano" value={escribano} onChangeText={setEscribano} ayuda="Entre 1 % y 2 % del precio, a cargo del comprador." />
            <CampoPorcentaje etiqueta="Certificados e inscripción" value={tramites} onChangeText={setTramites} />
            <CampoPorcentaje etiqueta="Impuesto de sellos total" value={sellos} onChangeText={setSellos} />
            <CampoMonto etiqueta="Gastos del vendedor" opcional moneda={moneda} placeholder="Certificados, deudas" value={vendedor} onChangeText={setVendedor} />
          </Desplegable>

          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} ayuda="Sale en el aviso y en el PDF." />

          {r && precioVenta !== null && (
            <View style={{ gap: espacio.l }}>
              <Lado etiqueta="El comprador pone en total" valor={precio(moneda, r.comprador.total)} nota={`${precio(moneda, r.comprador.gastos)} de gastos · ${t(Math.round((r.comprador.gastos / precioVenta) * 1000) / 10)} % del precio`} lineas={r.comprador.lineas} moneda={moneda} tono="terracota" />
              <Lado etiqueta="Al vendedor le queda" valor={precio(moneda, r.vendedor.neto)} nota={`${precio(moneda, r.vendedor.gastos)} de gastos`} lineas={r.vendedor.lineas} moneda={moneda} tono="pino" />
              <Nota texto="No incluye hipoteca ni impuestos a la ganancia del vendedor. Confirmá los valores con el escribano." />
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
