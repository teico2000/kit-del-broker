import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Campo, Chip, Contenido, Tarjeta } from '../components/ui';
import { AccionesDeAviso, CampoMonto, CampoPorcentaje, Cifra, CifraOscura, Desplegable, Encabezado, FilaRecibo, Nota, TarjetaOscura } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlCredito, textoAvisoCredito } from '../lib/kit/aviso';
import { alcanceConIngreso, credito, CREDITO_POR_DEFECTO, PLAZOS, type DatosCredito } from '../lib/kit/credito';
import { numeroDeTexto } from '../lib/kit/entrada';

const coma = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const FINANCIADO = [70, 75, 80];

export default function Credito() {
  const [referencia, setReferencia] = useState('');
  const [valor, setValor] = useState('');
  const [dolar, setDolar] = useState('');
  const [financiado, setFinanciado] = useState<number>(CREDITO_POR_DEFECTO.financiadoPct);
  const [plazo, setPlazo] = useState<number>(CREDITO_POR_DEFECTO.plazoAnios);
  const [tna, setTna] = useState(coma(CREDITO_POR_DEFECTO.tnaPct));
  const [gastos, setGastos] = useState(coma(CREDITO_POR_DEFECTO.gastosPct));
  const [relacion, setRelacion] = useState(coma(CREDITO_POR_DEFECTO.cuotaIngresoPct));
  const [ingreso, setIngreso] = useState('');
  const { firma } = usePerfil();

  const n = (t: string) => numeroDeTexto(t) ?? 0;
  const base = { financiadoPct: financiado, plazoAnios: plazo, tnaPct: n(tna), tipoCambio: n(dolar), cuotaIngresoPct: n(relacion) };
  const datos: DatosCredito | null = numeroDeTexto(valor) === null || numeroDeTexto(dolar) === null ? null : { ...base, precio: n(valor), gastosPct: n(gastos) };
  const r = datos ? credito(datos) : null;
  const alcance = numeroDeTexto(ingreso) !== null && numeroDeTexto(dolar) !== null ? alcanceConIngreso(n(ingreso), base) : null;
  const ref = { referencia, quien: firma };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Le " acento="dan" despues=" el crédito?" bajada="Cuota inicial de un crédito UVA, ingreso que pide el banco y ahorro que necesita." />

          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 3 }}><CampoMonto etiqueta="Precio" moneda="USD" grande placeholder="120.000" value={valor} onChangeText={setValor} /></View>
            <View style={{ flex: 2 }}><CampoMonto etiqueta="Dólar hoy" placeholder="1.450" value={dolar} onChangeText={setDolar} /></View>
          </View>

          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>El banco presta</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {FINANCIADO.map((p) => <Chip key={p} texto={`${p} %`} activo={financiado === p} onPress={() => setFinanciado(p)} />)}
            </View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Plazo</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {PLAZOS.map((a) => <Chip key={a} texto={`${a} años`} activo={plazo === a} onPress={() => setPlazo(a)} />)}
            </View>
          </View>

          <Desplegable titulo="Tasa y condiciones" detalle={`TNA ${tna || '—'} % + UVA · cuota hasta ${relacion || '—'} % del ingreso · gastos ${gastos || '—'} %`}>
            <CampoPorcentaje etiqueta="Tasa nominal anual" value={tna} onChangeText={setTna} ayuda="Diciembre 2026: entre 6,5 % y 7,5 % según el banco." />
            <CampoPorcentaje etiqueta="Tope de cuota sobre el ingreso" value={relacion} onChangeText={setRelacion} ayuda="Lo habitual es 25 % del ingreso neto del hogar." />
            <CampoPorcentaje etiqueta="Gastos de compra y del crédito" value={gastos} onChangeText={setGastos} ayuda="Escritura, sellos, comisión y tasación: entre 8 % y 10 % del precio." />
          </Desplegable>

          <Campo etiqueta="Propiedad o cliente" opcional placeholder="Ej.: Laura, depto. en Palermo" value={referencia} onChangeText={setReferencia} />

          {r && datos && (
            <View style={{ gap: espacio.l }}>
              <TarjetaOscura>
                <CifraOscura grande etiqueta="Primera cuota" valor={precio('ARS', r.cuotaPesos)} nota={`${precio('USD', r.cuotaUsd)} · ${r.cuotas} cuotas · se ajusta por UVA`} />
                <View style={{ height: 1, backgroundColor: color.pino700 }} />
                <CifraOscura etiqueta="Ingreso neto que pide el banco" valor={precio('ARS', r.ingresoNecesario)} nota="Por mes, sumando los ingresos del hogar" />
              </TarjetaOscura>
              <Tarjeta style={{ gap: espacio.s }}>
                <Cifra etiqueta="Ahorro que necesita" valor={precio('USD', r.efectivoUsd)} destacada tono="terracota" />
                <View>
                  <FilaRecibo indice={0} concepto="Préstamo" detalle={`${financiado} % · ${precio('ARS', r.prestamoPesos)}`} monto={precio('USD', r.prestamoUsd)} />
                  <FilaRecibo indice={2} concepto="Anticipo" detalle={`${100 - financiado} % del precio`} monto={precio('USD', r.anticipoUsd)} />
                  <FilaRecibo indice={3} concepto="Gastos de compra" detalle={`${gastos} % del precio`} monto={precio('USD', r.gastosUsd)} />
                </View>
                <Nota texto="Simulación orientativa con sistema francés. Cada banco fija tasa, monto máximo y seguros." />
              </Tarjeta>
            </View>
          )}

          <Desplegable titulo="¿Hasta cuánto puede comprar?" detalle="Con el ingreso del cliente, el préstamo máximo y la propiedad que le alcanza.">
            <CampoMonto etiqueta="Ingreso neto del hogar, por mes" placeholder="4.000.000" value={ingreso} onChangeText={setIngreso} />
            {alcance ? (
              <View style={{ flexDirection: 'row', gap: espacio.m }}>
                <View style={{ flex: 1 }}><Cifra etiqueta="Le prestan hasta" valor={precio('USD', alcance.prestamoMaxUsd)} /></View>
                <View style={{ flex: 1 }}><Cifra etiqueta="Propiedad de hasta" valor={precio('USD', alcance.propiedadMaxUsd)} /></View>
              </View>
            ) : (
              <Text style={tipo.secundario}>Cargá también el dólar de hoy, arriba.</Text>
            )}
          </Desplegable>
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!r || !datos}
        texto={r && datos ? textoAvisoCredito(datos, r, ref) : ''}
        html={r && datos ? htmlCredito(datos, r, ref) : ''}
        archivo="Crédito hipotecario UVA.pdf"
      />
    </KeyboardAvoidingView>
  );
}
