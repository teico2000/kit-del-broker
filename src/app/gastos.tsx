import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Campo, Chip, Contenido, Tarjeta } from '../components/ui';
import { AccionesDeAviso, Cifra } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlGastos, textoAvisoGastos } from '../lib/kit/aviso';
import { numeroDeTexto } from '../lib/kit/entrada';
import { avisoHonorarios, gastosDeIngreso, GASTOS_POR_DEFECTO, SELLADO_PBA } from '../lib/kit/gastos';

export default function GastosDeIngreso() {
  const [referencia, setReferencia] = useState('');
  const [alquiler, setAlquiler] = useState('');
  const [duracion, setDuracion] = useState('24');
  const [deposito, setDeposito] = useState(String(GASTOS_POR_DEFECTO.mesesDeposito));
  const [adelantados, setAdelantados] = useState(String(GASTOS_POR_DEFECTO.mesesAdelantados));
  const [honorarios, setHonorarios] = useState(String(GASTOS_POR_DEFECTO.honorariosPct).replace('.', ','));
  const [sellado, setSellado] = useState(String(GASTOS_POR_DEFECTO.selladoPct));
  const [otros, setOtros] = useState('');

  const n = (t: string) => numeroDeTexto(t) ?? 0;
  const resultado = useMemo(() => {
    const monto = numeroDeTexto(alquiler);
    if (monto === null) return null;
    const r = gastosDeIngreso({ alquilerMensual: monto, duracion: n(duracion), mesesDeposito: n(deposito), mesesAdelantados: n(adelantados), honorariosPct: n(honorarios), selladoPct: n(sellado), otros: n(otros) });
    return r.lineas.length ? r : null;
  }, [alquiler, duracion, deposito, adelantados, honorarios, sellado, otros]);

  const { firma } = usePerfil();
  const ref = { referencia, quien: firma };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} />
          <Campo etiqueta="Alquiler mensual ($)" icono="dollar-sign" keyboardType="numeric" placeholder="450.000" value={alquiler} onChangeText={setAlquiler} />
          <Campo etiqueta="Duración del contrato (meses)" keyboardType="numeric" value={duracion} onChangeText={setDuracion} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Meses de depósito" keyboardType="numeric" value={deposito} onChangeText={setDeposito} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Meses adelantados" keyboardType="numeric" value={adelantados} onChangeText={setAdelantados} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Honorarios %" keyboardType="numeric" value={honorarios} onChangeText={setHonorarios} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Sellado %" keyboardType="numeric" value={sellado} onChangeText={setSellado} /></View>
          </View>
          {!!avisoHonorarios(n(honorarios)) && <Aviso tono="advertencia" texto={avisoHonorarios(n(honorarios))!} />}
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Sellos en Provincia</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {SELLADO_PBA.map((o) => <Chip key={o.clave} texto={`${o.texto} · ${o.pct.toLocaleString('es-AR')} %`} activo={n(sellado) === o.pct} onPress={() => setSellado(o.pct.toLocaleString('es-AR'))} />)}
            </View>
          </View>
          <Campo etiqueta="Otros gastos ($)" opcional keyboardType="numeric" placeholder="Informes, firmas, seguro" value={otros} onChangeText={setOtros} />
          <Text style={tipo.secundario}>Honorarios y sellado son un porcentaje del valor total del contrato. Los valores iniciales son los de Provincia de Buenos Aires (Ley 10.973 y Ley Impositiva 2026), a confirmar con el colegio: ajustalos a tu caso.</Text>

          {resultado && (
            <View style={{ gap: espacio.l }}>
              <Tarjeta style={{ gap: espacio.m }}>
                <Cifra etiqueta="Total para entrar" valor={precio('ARS', resultado.total)} nota={`${resultado.enAlquileres.toLocaleString('es-AR', { maximumFractionDigits: 1 })} alquileres`} destacada />
                {resultado.lineas.map((l) => (
                  <View key={l.clave} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio.m, borderTopWidth: 1, borderTopColor: color.linea, paddingTop: espacio.m }}>
                    <View style={{ flexShrink: 1 }}>
                      <Text style={tipo.cuerpoFuerte}>{l.concepto}</Text>
                      <Text style={tipo.secundario}>{l.detalle}</Text>
                    </View>
                    <Text style={tipo.cuerpoFuerte}>{precio('ARS', l.monto)}</Text>
                  </View>
                ))}
              </Tarjeta>
              <Aviso tono="info" texto="Estimación orientativa, no reemplaza el presupuesto de la inmobiliaria." />
            </View>
          )}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!resultado}
        texto={resultado ? textoAvisoGastos(resultado.lineas, resultado.total, ref) : ''}
        html={resultado ? htmlGastos(resultado.lineas, resultado.total, ref) : ''}
        archivo="Gastos de ingreso.pdf"
      />
    </KeyboardAvoidingView>
  );
}
