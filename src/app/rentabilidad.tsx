import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, fuente, radio, tipo } from '../components/theme';
import { Campo, Contador, Contenido, Pildora, Segmentado, Tarjeta } from '../components/ui';
import { AccionesDeAviso, CampoMonto, Encabezado, Nota } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlRentabilidad, textoAvisoRentabilidad } from '../lib/kit/aviso';
import { numeroDeTexto } from '../lib/kit/entrada';
import { rentabilidad, type DatosRentabilidad } from '../lib/kit/rentabilidad';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const p1 = (n: number) => `${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const TOPE_ANIOS = 30;

function Mini({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.papel, borderRadius: radio.m, padding: espacio.m, gap: 2 }}>
      <Text style={[tipo.secundario, { fontSize: 12 }]}>{etiqueta}</Text>
      <Text style={tipo.numero}>{valor}</Text>
      <Text style={[tipo.secundario, { fontSize: 12 }]}>{nota}</Text>
    </View>
  );
}

/** Barra de 0 a 30 años: dónde cae el recupero de la inversión. */
function BarraRecupero({ anios }: { anios: number | null }) {
  const pct = anios === null ? 100 : Math.min(100, (anios / TOPE_ANIOS) * 100);
  return (
    <View style={{ gap: espacio.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height: 8, borderRadius: 4, backgroundColor: color.hundido, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: anios === null || anios > TOPE_ANIOS ? color.terracota400 : color.info }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['0', '10 años', '20 años', '30'].map((t) => <Text key={t} style={{ fontFamily: fuente.texto, fontSize: 10, color: color.tinta500 }}>{t}</Text>)}
      </View>
    </View>
  );
}

export default function Rentabilidad() {
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [referencia, setReferencia] = useState('');
  const [compra, setCompra] = useState('');
  const [alquiler, setAlquiler] = useState('');
  const [vacios, setVacios] = useState<number | null>(1);
  const [gastos, setGastos] = useState('');
  const { firma } = usePerfil();

  const datos: DatosRentabilidad | null = useMemo(() => {
    const c = numeroDeTexto(compra);
    const a = numeroDeTexto(alquiler);
    if (c === null || a === null) return null;
    return { precioCompra: c, alquilerMensual: a, mesesVacios: vacios ?? 0, gastosAnuales: numeroDeTexto(gastos) ?? 0 };
  }, [compra, alquiler, vacios, gastos]);
  const r = datos ? rentabilidad(datos) : null;
  const ref = { referencia, quien: firma };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Cuánto " acento="rinde" despues=" por año?" tono="info" bajada="Todo en la misma moneda: precio, alquiler y gastos." />
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><CampoMonto etiqueta="Precio de compra" moneda={moneda} placeholder="120.000" value={compra} onChangeText={setCompra} /></View>
            <View style={{ flex: 1 }}><CampoMonto etiqueta="Alquiler por mes" moneda={moneda} placeholder="700" value={alquiler} onChangeText={setAlquiler} /></View>
          </View>
          <Tarjeta style={{ gap: 0, paddingVertical: espacio.xs }}>
            <Contador etiqueta="Meses vacía al año" valor={vacios} onCambio={setVacios} maximo={12} />
          </Tarjeta>
          <CampoMonto etiqueta="Gastos al año" opcional moneda={moneda} placeholder="Impuestos, arreglos" value={gastos} onChangeText={setGastos} />
          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} />

          {r && (
            <Tarjeta style={{ gap: espacio.l }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <View style={{ gap: 2 }}>
                  <Text style={tipo.etiqueta}>Rentabilidad neta anual</Text>
                  <Text style={[tipo.hero, { color: r.netaPct > 0 ? color.pino700 : color.terracota600 }]}>{p1(r.netaPct)}</Text>
                </View>
                <Pildora texto={`Bruta ${p1(r.brutaPct)}`} tono="neutro" />
              </View>
              <View style={{ flexDirection: 'row', gap: espacio.m }}>
                <Mini etiqueta="Ingreso neto por año" valor={precio(moneda, r.ingresoNetoAnual)} nota={`Bruto: ${precio(moneda, r.ingresoBrutoAnual)}`} />
                <Mini etiqueta="Se recupera en" valor={r.anosDeRecupero === null ? 'Nunca' : `${r.anosDeRecupero.toLocaleString('es-AR', { maximumFractionDigits: 1 })} años`} nota="Sin contar la inflación" />
              </View>
              <BarraRecupero anios={r.anosDeRecupero} />
              <Nota texto="No incluye inflación, impuestos a las ganancias ni la suba o baja del valor de la propiedad." />
            </Tarjeta>
          )}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!r || !datos}
        texto={r && datos ? textoAvisoRentabilidad(datos, r, moneda, ref) : ''}
        html={r && datos ? htmlRentabilidad(datos, r, moneda, ref) : ''}
        archivo="Rentabilidad.pdf"
      />
    </KeyboardAvoidingView>
  );
}
