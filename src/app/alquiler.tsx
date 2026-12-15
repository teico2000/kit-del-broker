import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Boton, Cargando, Campo, Chip, Contenido, Presionable, Segmentado, Tarjeta, TituloSeccion } from '../components/ui';
import { AccionesDeAviso, Cifra } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { useContratos } from '../features/kit/useContratos';
import { precio } from '../lib/formato';
import { textoAvisoAjuste, htmlAjuste } from '../lib/kit/aviso';
import { calcularCronograma, validar, type Cronograma, type Periodo, type TipoIndice } from '../lib/kit/ajuste';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { numeroDeTexto } from '../lib/kit/entrada';
import type { ContratoGuardado } from '../lib/kit/contratos';
import { fechaATexto, fechaDeTexto, hoyIso } from '../lib/kit/fechas';
import { promedioIPC } from '../lib/kit/indices';

const INDICES: { valor: TipoIndice; texto: string }[] = [{ valor: 'IPC', texto: 'IPC' }, { valor: 'ICL', texto: 'ICL' }];
const FRECUENCIAS = [3, 4, 6, 12];
const DURACIONES = [12, 24, 36];
const REZAGOS: { valor: '1' | '2'; texto: string }[] = [{ valor: '2', texto: '2 meses atrás' }, { valor: '1', texto: 'Mes anterior' }];

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const TONO: Record<Periodo['estado'], string> = { base: 'inicio', real: 'con datos', proyectado: 'estimado', pendiente: 'sin datos' };

function FilaPeriodo({ p }: { p: Periodo }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <Presionable
      accessibilityLabel={`Ajuste ${p.numero}, desde ${fechaATexto(p.desde)}, ${p.alquiler === null ? 'sin calcular' : precio('ARS', p.alquiler)}. ${abierto ? 'Ocultar' : 'Ver'} el cálculo`}
      onPress={() => setAbierto((a) => !a)}
      style={{ paddingVertical: espacio.m, gap: espacio.s }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: espacio.m }}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <Text style={tipo.cuerpoFuerte}>{fechaATexto(p.desde)}</Text>
          <Text style={[tipo.secundario, p.estado === 'proyectado' && { color: color.terracota600 }]}>
            {TONO[p.estado]}{p.aumentoPct !== null ? ` · ${pct(p.aumentoPct)}` : ''}
          </Text>
        </View>
        <Text style={tipo.numero}>{p.alquiler === null ? '—' : precio('ARS', p.alquiler)}</Text>
      </View>
      {abierto && (
        <View style={{ gap: 2, paddingLeft: espacio.m, borderLeftWidth: 2, borderLeftColor: color.linea }}>
          {p.detalle.map((linea, i) => <Text key={i} style={tipo.secundario}>{linea}</Text>)}
        </View>
      )}
    </Presionable>
  );
}

const t = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

/** Si viene de "Contratos guardados", abre con los datos de ese contrato. */
export default function AjusteAlquiler() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { lista } = useContratos();
  if (id && !lista) return <Cargando />;
  const inicial = id ? lista?.find((c) => c.id === id) : undefined;
  return <Formulario key={inicial?.id ?? 'nuevo'} inicial={inicial} />;
}

function Formulario({ inicial }: { inicial?: ContratoGuardado }) {
  const indices = INDICES_EMPAQUETADOS;
  const [indice, setIndice] = useState<TipoIndice>(inicial?.indice ?? 'IPC');
  const [referencia, setReferencia] = useState(inicial?.referencia ?? '');
  const [alquiler, setAlquiler] = useState(inicial ? t(inicial.alquilerInicial) : '');
  const [inicio, setInicio] = useState(inicial ? fechaATexto(inicial.inicio) : '');
  const [duracion, setDuracion] = useState(inicial?.duracion ?? 24);
  const [frecuencia, setFrecuencia] = useState(inicial?.frecuencia ?? 3);
  const [rezago, setRezago] = useState<'1' | '2'>(inicial?.rezago === 1 ? '1' : '2');
  const [supuesto, setSupuesto] = useState(inicial?.supuestoMensual == null ? '' : t(inicial.supuestoMensual));
  const [guardadoId, setGuardadoId] = useState<string | null>(inicial?.id ?? null);
  const [aviso, setAviso] = useState<string | null>(null);
  const { guardar } = useContratos();


  const sugerido = promedioIPC(indices.ipc, 3);
  const datos = useMemo(() => ({
    alquilerInicial: numeroDeTexto(alquiler) ?? NaN,
    inicio: fechaDeTexto(inicio) ?? 'invalida',
    frecuencia,
    duracion,
  }), [alquiler, inicio, frecuencia, duracion]);

  const empezo = alquiler.trim() !== '' || inicio.trim() !== '';
  const error = empezo ? validar(datos) : null;
  const cronograma: Cronograma | null = useMemo(() => {
    if (!empezo || validar(datos)) return null;
    return calcularCronograma({ ...datos, indice, indices, rezago: Number(rezago), supuestoMensual: numeroDeTexto(supuesto), hoy: hoyIso() });
  }, [datos, empezo, indice, indices, rezago, supuesto]);

  const { firma } = usePerfil();
  const ref = { referencia, quien: firma };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Índice del contrato</Text>
            <Segmentado opciones={INDICES} valor={indice} onCambio={setIndice} />
          </View>

          <Campo etiqueta="Propiedad" opcional placeholder="Ej.: Corrientes 1234, 3° B" value={referencia} onChangeText={setReferencia} />
          <Campo etiqueta="Alquiler inicial ($)" icono="dollar-sign" keyboardType="numeric" placeholder="450.000" value={alquiler} onChangeText={setAlquiler} />
          <Campo etiqueta="Inicio del contrato" icono="calendar" keyboardType="numbers-and-punctuation" placeholder="DD/MM/AAAA" value={inicio} onChangeText={setInicio} maxLength={10} error={empezo && inicio.trim() !== '' && !fechaDeTexto(inicio) ? 'Escribila como DD/MM/AAAA.' : undefined} />

          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Duración</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {DURACIONES.map((m) => <Chip key={m} texto={`${m} meses`} activo={duracion === m} onPress={() => setDuracion(m)} />)}
            </View>
          </View>
          <View style={{ gap: espacio.s }}>
            <Text style={tipo.etiqueta}>Se ajusta cada</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s }}>
              {FRECUENCIAS.map((m) => <Chip key={m} texto={`${m} meses`} activo={frecuencia === m} onPress={() => setFrecuencia(m)} />)}
            </View>
          </View>

          {indice === 'IPC' && (
            <View style={{ gap: espacio.s }}>
              <Text style={tipo.etiqueta}>Último IPC que se usa</Text>
              <Segmentado opciones={REZAGOS} valor={rezago} onCambio={setRezago} />
              <Text style={tipo.secundario}>Lo habitual es el último publicado al momento de ajustar: el de dos meses atrás.</Text>
            </View>
          )}

          <View style={{ gap: espacio.s }}>
            <Campo etiqueta="Variación mensual supuesta (%)" opcional keyboardType="numeric" placeholder={sugerido === null ? '2,0' : sugerido.toLocaleString('es-AR', { maximumFractionDigits: 1 })} value={supuesto} onChangeText={setSupuesto} />
            <Text style={tipo.secundario}>Completa los meses que todavía no tienen dato, para proyectar los próximos ajustes.{sugerido !== null ? ` El promedio de los últimos 3 meses cargados es ${sugerido.toLocaleString('es-AR', { maximumFractionDigits: 1 })} %.` : ''}</Text>
          </View>

          {!!error && <Aviso tono="advertencia" texto={error} />}

          {cronograma && (
            <View style={{ gap: espacio.l }}>
              <Tarjeta style={{ gap: espacio.l }}>
                <Cifra etiqueta={`Alquiler vigente desde el ${fechaATexto(cronograma.vigente.desde)}`} valor={cronograma.vigente.alquiler === null ? '—' : precio('ARS', cronograma.vigente.alquiler)} nota={cronograma.vigente.estado === 'proyectado' ? 'Estimado: algún mes de la cuenta usa el supuesto.' : undefined} destacada />
                {cronograma.proximo ? (
                  <Cifra
                    etiqueta={`Próximo ajuste · ${fechaATexto(cronograma.proximo.desde)}`}
                    valor={cronograma.proximo.alquiler === null ? 'Sin datos' : precio('ARS', cronograma.proximo.alquiler)}
                    nota={cronograma.proximo.aumentoPct === null ? undefined : `${pct(cronograma.proximo.aumentoPct)} sobre el período anterior${cronograma.proximo.estado === 'proyectado' ? ' · estimado' : ''}`}
                  />
                ) : (
                  <Text style={tipo.secundario}>No quedan ajustes dentro del contrato.</Text>
                )}
              </Tarjeta>

              {cronograma.avisos.map((a) => <Aviso key={a} tono="advertencia" texto={a} />)}
              {indices.provisorio && <Aviso tono="advertencia" texto="Índices provisorios: verificá los valores contra INDEC / BCRA antes de mandarlo." />}

              <Boton
                titulo={guardadoId ? 'Actualizar contrato guardado' : 'Guardar contrato'}
                icono="bookmark"
                variante="secundario"
                onPress={() => {
                  const c: ContratoGuardado = {
                    id: guardadoId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                    referencia: referencia.trim(), indice, alquilerInicial: datos.alquilerInicial, inicio: datos.inicio,
                    frecuencia, duracion, rezago: Number(rezago), supuestoMensual: numeroDeTexto(supuesto), guardado: new Date().toISOString(),
                  };
                  guardar(c).then(() => { setGuardadoId(c.id); setAviso('Guardado. Lo ves en «Contratos guardados».'); }).catch(() => setAviso('No se pudo guardar en el teléfono.'));
                }}
              />
              {!!aviso && <Aviso tono="exito" texto={aviso} />}

              <View style={{ gap: espacio.xs }}>
                <TituloSeccion titulo="Cronograma" />
                <Text style={tipo.secundario}>Tocá un período para ver la cuenta.</Text>
                <Tarjeta style={{ paddingVertical: espacio.xs }}>
                  {cronograma.periodos.map((p, i) => (
                    <View key={p.numero} style={i > 0 ? { borderTopWidth: 1, borderTopColor: color.linea } : undefined}>
                      <FilaPeriodo p={p} />
                    </View>
                  ))}
                </Tarjeta>
              </View>
            </View>
          )}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso
        deshabilitado={!cronograma}
        texto={cronograma ? textoAvisoAjuste(cronograma, ref) : ''}
        html={cronograma ? htmlAjuste(cronograma, ref) : ''}
        archivo={`Ajuste de alquiler ${indice}.pdf`}
      />
    </KeyboardAvoidingView>
  );
}
