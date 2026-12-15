import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Cargando, Chip, Contenido, Segmentado } from '../components/ui';
import { aParametros, type EntradaAjuste } from '../lib/kit/entradaAjuste';
import { CampoFecha, CampoMonto, CampoPorcentaje, Desplegable, Encabezado, EtiquetaGrupo } from '../features/kit/piezas';
import { useContratos } from '../features/kit/useContratos';
import { precio } from '../lib/formato';
import { calcularCronograma, validar, type TipoIndice } from '../lib/kit/ajuste';
import type { ContratoGuardado } from '../lib/kit/contratos';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { formatearMonto, numeroDeTexto } from '../lib/kit/entrada';
import { fechaATexto, fechaDeTexto, hoyIso } from '../lib/kit/fechas';
import { promedioIPC } from '../lib/kit/indices';

const INDICES: { valor: TipoIndice; texto: string }[] = [{ valor: 'IPC', texto: 'IPC' }, { valor: 'ICL', texto: 'ICL' }];
const FRECUENCIAS = [3, 4, 6, 12];
const DURACIONES = [12, 24, 36];
const REZAGOS: { valor: '1' | '2'; texto: string }[] = [{ valor: '2', texto: '2 meses atrás' }, { valor: '1', texto: 'Mes anterior' }];
const coma = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

/** Si viene de "Contratos guardados" (?id=), abre con los datos de ese contrato para corregirlos. */
export default function AjusteAlquiler() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { lista } = useContratos();
  if (id && !lista) return <Cargando />;
  const inicial = id ? lista?.find((c) => c.id === id) : undefined;
  return <Formulario key={inicial?.id ?? 'nuevo'} inicial={inicial} />;
}

function Formulario({ inicial }: { inicial?: ContratoGuardado }) {
  const indices = INDICES_EMPAQUETADOS;
  const sugerido = promedioIPC(indices.ipc, 3);
  const [indice, setIndice] = useState<TipoIndice>(inicial?.indice ?? 'IPC');
  const [referencia, setReferencia] = useState(inicial?.referencia ?? '');
  const [alquiler, setAlquiler] = useState(inicial ? formatearMonto(String(inicial.alquilerInicial)) : '');
  const [inicio, setInicio] = useState(inicial ? fechaATexto(inicial.inicio) : '');
  const [duracion, setDuracion] = useState(inicial?.duracion ?? 24);
  const [frecuencia, setFrecuencia] = useState(inicial?.frecuencia ?? 3);
  const [rezago, setRezago] = useState<'1' | '2'>(inicial?.rezago === 1 ? '1' : '2');
  const [supuesto, setSupuesto] = useState(inicial ? (inicial.supuestoMensual === null ? '' : coma(inicial.supuestoMensual)) : sugerido === null ? '' : coma(Math.round(sugerido * 10) / 10));

  const datos = useMemo(() => ({ alquilerInicial: numeroDeTexto(alquiler) ?? NaN, inicio: fechaDeTexto(inicio) ?? 'invalida', frecuencia, duracion }), [alquiler, inicio, frecuencia, duracion]);
  const empezo = alquiler.trim() !== '' && inicio.length === 10;
  const error = empezo ? validar(datos) : null;
  const entrada: EntradaAjuste | null = empezo && !error ? {
    indice, referencia: referencia.trim(), alquiler: datos.alquilerInicial, inicio: datos.inicio, duracion, frecuencia,
    rezago: Number(rezago), supuesto: numeroDeTexto(supuesto), id: inicial?.id,
  } : null;
  // Es una cuenta chica (un período cada pocos meses): se recalcula en cada cambio.
  const vigente = entrada ? calcularCronograma({ ...entrada, alquilerInicial: entrada.alquiler, indices, supuestoMensual: entrada.supuesto, hoy: hoyIso() }).vigente : null;

  const detalleAvanzado = indice === 'IPC'
    ? `IPC de ${rezago === '2' ? '2 meses atrás' : 'el mes anterior'} · faltantes al ${supuesto || '—'} % mensual`
    : `Faltantes al ${supuesto || '—'} % mensual`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="¿Cuánto paga " acento="desde hoy" despues="?" bajada="Con el monto y la fecha de inicio alcanza. El resto ya viene con lo habitual." />

          <CampoMonto etiqueta="Alquiler inicial" grande placeholder="450.000" value={alquiler} onChangeText={setAlquiler} />
          <CampoFecha etiqueta="Inicio del contrato" value={inicio} onChangeText={setInicio} />

          <View style={{ gap: espacio.s }}>
            <EtiquetaGrupo texto="Índice del contrato" accion={{ titulo: '¿Cuál uso?', onPress: () => router.push('/glosario') }} />
            <Segmentado opciones={INDICES} valor={indice} onCambio={setIndice} />
          </View>

          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Duración</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {DURACIONES.map((m) => <Chip key={m} texto={`${m} meses`} activo={duracion === m} onPress={() => setDuracion(m)} />)}
            </View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Se ajusta cada</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {FRECUENCIAS.map((m) => <Chip key={m} texto={m === frecuencia ? `${m} meses` : String(m)} activo={frecuencia === m} onPress={() => setFrecuencia(m)} />)}
            </View>
          </View>

          <Desplegable titulo="Opciones avanzadas" detalle={detalleAvanzado}>
            {indice === 'IPC' && (
              <View style={{ gap: espacio.s }}>
                <Text style={tipo.etiqueta}>Último IPC que se usa</Text>
                <Segmentado opciones={REZAGOS} valor={rezago} onCambio={setRezago} />
                <Text style={tipo.secundario}>Lo habitual es el último publicado al momento de ajustar: el de dos meses atrás.</Text>
              </View>
            )}
            <CampoPorcentaje
              etiqueta="Variación mensual para los meses sin dato"
              opcional
              placeholder={sugerido === null ? '2' : coma(Math.round(sugerido * 10) / 10)}
              value={supuesto}
              onChangeText={setSupuesto}
              ayuda={`Sirve para proyectar los próximos ajustes.${sugerido !== null ? ` El promedio de los últimos 3 meses es ${coma(Math.round(sugerido * 100) / 100)} %.` : ''} Vacío: esos períodos quedan sin calcular.`}
            />
          </Desplegable>

          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} ayuda="Sale en el aviso y en el PDF." />

          {!!error && <Aviso tono="advertencia" texto={error} />}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <View style={{ flex: 1, gap: espacio.m }}>
          {vigente && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={tipo.secundario}>Desde el {fechaATexto(vigente.desde)} paga</Text>
              <Text style={[tipo.numero, { color: color.pino700 }]}>{vigente.alquiler === null ? '—' : precio('ARS', vigente.alquiler)}</Text>
            </View>
          )}
          <Boton
            titulo="Ver cronograma y mandar"
            icono="arrow-right"
            deshabilitado={!entrada}
            onPress={() => { if (entrada) router.push({ pathname: '/cronograma', params: aParametros(entrada) }); }}
          />
        </View>
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
