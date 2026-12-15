import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Campo, Chip, Contador, Contenido, Tarjeta } from '../components/ui';
import { AccionesDeAviso, BarraComposicion, CampoMonto, CampoPorcentaje, Cifra, Desplegable, Encabezado, FilaRecibo, Nota } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { htmlGastos, textoAvisoGastos } from '../lib/kit/aviso';
import { numeroDeTexto } from '../lib/kit/entrada';
import { avisoHonorarios, gastosDeIngreso, GASTOS_POR_DEFECTO, SELLADO_PBA } from '../lib/kit/gastos';

const DURACIONES = [12, 24, 36];
const coma = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

export default function GastosDeIngreso() {
  const [referencia, setReferencia] = useState('');
  const [alquiler, setAlquiler] = useState('');
  const [duracion, setDuracion] = useState(24);
  const [deposito, setDeposito] = useState<number | null>(GASTOS_POR_DEFECTO.mesesDeposito);
  const [adelantados, setAdelantados] = useState<number | null>(GASTOS_POR_DEFECTO.mesesAdelantados);
  const [honorarios, setHonorarios] = useState(coma(GASTOS_POR_DEFECTO.honorariosPct));
  const [sellado, setSellado] = useState(coma(GASTOS_POR_DEFECTO.selladoPct));
  const [otros, setOtros] = useState('');
  const { firma } = usePerfil();

  const n = (t: string) => numeroDeTexto(t) ?? 0;
  const resultado = useMemo(() => {
    const monto = numeroDeTexto(alquiler);
    if (monto === null) return null;
    const r = gastosDeIngreso({ alquilerMensual: monto, duracion, mesesDeposito: deposito ?? 0, mesesAdelantados: adelantados ?? 0, honorariosPct: n(honorarios), selladoPct: n(sellado), otros: n(otros) });
    return r.lineas.length ? r : null;
  }, [alquiler, duracion, deposito, adelantados, honorarios, sellado, otros]);
  const avisoHon = avisoHonorarios(n(honorarios));
  const ref = { referencia, quien: firma };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Cuánto necesita " acento="para entrar" despues="?" tono="terracota" bajada="Valores de Provincia de Buenos Aires. Ajustalos a tu caso." />

          <CampoMonto etiqueta="Alquiler mensual" grande placeholder="450.000" value={alquiler} onChangeText={setAlquiler} />
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Duración del contrato</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {DURACIONES.map((m) => <Chip key={m} texto={`${m} meses`} activo={duracion === m} onPress={() => setDuracion(m)} />)}
            </View>
          </View>

          <Tarjeta style={{ gap: 0, paddingVertical: espacio.xs }}>
            <Contador etiqueta="Meses de depósito" valor={deposito} onCambio={setDeposito} maximo={6} />
            <View style={{ height: 1, backgroundColor: color.linea }} />
            <Contador etiqueta="Meses adelantados" valor={adelantados} onCambio={setAdelantados} maximo={6} />
          </Tarjeta>

          <CampoPorcentaje etiqueta="Honorarios" value={honorarios} onChangeText={setHonorarios} ayuda="% del total del contrato · Ley 10.973" />
          {!!avisoHon && <Aviso tono="advertencia" texto={avisoHon} />}

          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Sellos en Provincia</Text>
            <View style={{ gap: espacio.s, alignItems: 'flex-start' }}>
              {SELLADO_PBA.map((o) => <Chip key={o.clave} texto={o.pct === 0 ? o.texto : `${o.texto} · ${coma(o.pct)} %`} activo={n(sellado) === o.pct} onPress={() => setSellado(coma(o.pct))} />)}
            </View>
          </View>

          <Desplegable titulo="Sumar otros gastos" detalle="Informes, certificación de firmas, seguro de caución">
            <CampoMonto etiqueta="Otros gastos" placeholder="0" value={otros} onChangeText={setOtros} />
          </Desplegable>

          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} ayuda="Sale en el aviso y en el PDF." />

          {resultado && (
            <Tarjeta style={{ gap: espacio.m }}>
              <Cifra etiqueta="Total para entrar" valor={precio('ARS', resultado.total)} nota={`Son ${resultado.enAlquileres.toLocaleString('es-AR', { maximumFractionDigits: 1 })} alquileres`} destacada tono="terracota" />
              <BarraComposicion partes={resultado.lineas.map((l) => l.monto)} />
              <View>
                {resultado.lineas.map((l, i) => <FilaRecibo key={l.clave} indice={i} concepto={l.concepto} detalle={l.detalle} monto={precio('ARS', l.monto)} />)}
              </View>
              <Nota texto="Estimación orientativa: no reemplaza el presupuesto de la inmobiliaria." />
            </Tarjeta>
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
