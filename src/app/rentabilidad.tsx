import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { espacio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Contenido, Segmentado, Tarjeta } from '../components/ui';
import { Cifra, mandarPorWhatsapp } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { numeroDeTexto } from '../lib/kit/entrada';
import { rentabilidad } from '../lib/kit/rentabilidad';

const MONEDAS = [{ valor: 'USD' as const, texto: 'USD' }, { valor: 'ARS' as const, texto: '$ ARS' }];
const p1 = (n: number) => `${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export default function Rentabilidad() {
  const [moneda, setMoneda] = useState<'USD' | 'ARS'>('USD');
  const [compra, setCompra] = useState('');
  const [alquiler, setAlquiler] = useState('');
  const [vacios, setVacios] = useState('1');
  const [gastos, setGastos] = useState('');
  const { firma } = usePerfil();

  const r = useMemo(() => {
    const c = numeroDeTexto(compra);
    const a = numeroDeTexto(alquiler);
    if (c === null || a === null) return null;
    return rentabilidad({ precioCompra: c, alquilerMensual: a, mesesVacios: numeroDeTexto(vacios) ?? 0, gastosAnuales: numeroDeTexto(gastos) ?? 0 });
  }, [compra, alquiler, vacios, gastos]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Text style={tipo.secundario}>Poné todo en la misma moneda: el precio, el alquiler y los gastos.</Text>
          <Segmentado opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <Campo etiqueta="Precio de compra" icono="home" keyboardType="numeric" placeholder="120.000" value={compra} onChangeText={setCompra} />
          <Campo etiqueta="Alquiler mensual" icono="dollar-sign" keyboardType="numeric" placeholder="700" value={alquiler} onChangeText={setAlquiler} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Meses vacía al año" keyboardType="numeric" value={vacios} onChangeText={setVacios} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Gastos al año" opcional keyboardType="numeric" placeholder="Impuestos, arreglos" value={gastos} onChangeText={setGastos} /></View>
          </View>

          {r && (
            <View style={{ gap: espacio.l }}>
              <Tarjeta style={{ gap: espacio.l }}>
                <Cifra etiqueta="Rentabilidad neta anual" valor={p1(r.netaPct)} nota={`Bruta: ${p1(r.brutaPct)}`} destacada />
                <Cifra etiqueta="Ingreso neto por año" valor={precio(moneda, r.ingresoNetoAnual)} nota={`Bruto: ${precio(moneda, r.ingresoBrutoAnual)}`} />
                <Cifra etiqueta="Se recupera en" valor={r.anosDeRecupero === null ? 'No se recupera' : `${r.anosDeRecupero.toLocaleString('es-AR', { maximumFractionDigits: 1 })} años`} />
              </Tarjeta>
              <Aviso tono="info" texto="No incluye inflación, impuestos a las ganancias ni la suba o baja del valor de la propiedad." />
            </View>
          )}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton
          titulo="Mandar por WhatsApp"
          icono="message-circle"
          deshabilitado={!r}
          onPress={() => {
            if (!r) return;
            void mandarPorWhatsapp([
              '*Rentabilidad estimada*',
              `Precio: ${precio(moneda, numeroDeTexto(compra) ?? 0)} · Alquiler: ${precio(moneda, numeroDeTexto(alquiler) ?? 0)} por mes`,
              `Neta anual: *${p1(r.netaPct)}* (bruta ${p1(r.brutaPct)})`,
              r.anosDeRecupero === null ? '' : `Se recupera en ${r.anosDeRecupero.toLocaleString('es-AR', { maximumFractionDigits: 1 })} años`,
              firma ? `\n— ${firma}` : '',
            ].filter(Boolean).join('\n')).catch(() => undefined);
          }}
          style={{ flex: 1 }}
        />
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
