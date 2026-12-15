import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { color, espacio, fuente, radio, tipo } from '../components/theme';
import { Aviso, Boton, Contenido, Presionable, Tarjeta, TituloSeccion, Vacio } from '../components/ui';
import { deParametros } from '../lib/kit/entradaAjuste';
import { AccionesDeAviso, CifraOscura, GraficoEscalones, Leyenda, TarjetaOscura } from '../features/kit/piezas';
import { useContratos } from '../features/kit/useContratos';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { calcularCronograma, type Periodo } from '../lib/kit/ajuste';
import { htmlAjuste, textoAvisoAjuste } from '../lib/kit/aviso';
import type { ContratoGuardado } from '../lib/kit/contratos';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { fechaATexto, hoyIso } from '../lib/kit/fechas';

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const ESTADO: Record<Periodo['estado'], string> = { base: 'Inicio', real: 'Con datos', proyectado: 'Estimado', pendiente: 'Sin datos todavía' };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mesCorto = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1] ?? '';

function FilaPeriodo({ p, vigente }: { p: Periodo; vigente: boolean }) {
  const [abierto, setAbierto] = useState(vigente);
  const estimado = p.estado === 'proyectado';
  return (
    <Presionable
      accessibilityLabel={`${fechaATexto(p.desde)}, ${p.alquiler === null ? 'sin calcular' : precio('ARS', p.alquiler)}${vigente ? ', vigente' : ''}. ${abierto ? 'Ocultar' : 'Ver'} la cuenta`}
      onPress={() => setAbierto((a) => !a)}
      escala={0.99}
      style={{ paddingVertical: espacio.m, gap: espacio.s }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.m }}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.s }}>
            <Text style={tipo.cuerpoFuerte}>{fechaATexto(p.desde)}</Text>
            {vigente && (
              <View style={{ backgroundColor: color.pino100, borderRadius: radio.s, paddingHorizontal: espacio.s, paddingVertical: 1 }}>
                <Text style={{ fontFamily: fuente.semibold, fontSize: 11, color: color.pino700 }}>Vigente</Text>
              </View>
            )}
          </View>
          <Text style={[tipo.secundario, { fontSize: 13 }, estimado && { color: color.terracota600 }]}>
            {ESTADO[p.estado]}{p.aumentoPct !== null ? ` · ${pct(p.aumentoPct)}` : ''}
          </Text>
        </View>
        <Text style={[tipo.numero, vigente && { color: color.pino700 }]}>{p.alquiler === null ? '—' : precio('ARS', p.alquiler)}</Text>
      </View>
      {abierto && p.estado !== 'base' && (
        <View style={{ gap: 2, padding: espacio.m, borderRadius: radio.s, backgroundColor: color.pino50 }}>
          {p.detalle.map((linea, i) => <Text key={i} style={[tipo.secundario, { fontSize: 13, lineHeight: 18 }]}>{linea}</Text>)}
        </View>
      )}
    </Presionable>
  );
}

/** Resultado del ajuste: lo de hoy y lo próximo arriba, el gráfico, el cronograma y el aviso. */
export default function Cronograma() {
  const params = useLocalSearchParams();
  const entrada = useMemo(() => deParametros(params), [params]);
  const { guardar } = useContratos();
  const { firma } = usePerfil();
  const [guardadoId, setGuardadoId] = useState<string | null>(entrada?.id ?? null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cronograma = useMemo(() => (entrada ? calcularCronograma({
    indice: entrada.indice, alquilerInicial: entrada.alquiler, inicio: entrada.inicio, frecuencia: entrada.frecuencia, duracion: entrada.duracion,
    indices: INDICES_EMPAQUETADOS, rezago: entrada.rezago, supuestoMensual: entrada.supuesto, hoy: hoyIso(),
  }) : null), [entrada]);

  if (!entrada || !cronograma) return <Vacio icono="alert-circle" titulo="Faltan datos del contrato" texto="Volvé a cargar el alquiler y la fecha de inicio." />;

  const { vigente, proximo } = cronograma;
  const ref = { referencia: entrada.referencia, quien: firma };
  const barras = cronograma.periodos.filter((p) => p.alquiler !== null).map((p) => ({
    valor: p.alquiler!, etiqueta: mesCorto(p.desde), estimada: p.estado === 'proyectado', hoy: p.numero === vigente.numero,
  }));
  const hayEstimados = cronograma.periodos.some((p) => p.estado === 'proyectado');
  const anios = `${entrada.inicio.slice(0, 4)}–${String(Number(entrada.inicio.slice(0, 4)) + Math.ceil(entrada.duracion / 12)).slice(2)}`;

  const guardarContrato = () => {
    const c: ContratoGuardado = {
      id: guardadoId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      referencia: entrada.referencia, indice: entrada.indice, alquilerInicial: entrada.alquiler, inicio: entrada.inicio,
      frecuencia: entrada.frecuencia, duracion: entrada.duracion, rezago: entrada.rezago, supuestoMensual: entrada.supuesto, guardado: new Date().toISOString(),
    };
    guardar(c)
      .then(() => { setGuardadoId(c.id); setAviso('Guardado. Te lo recuerdo en el inicio cuando se acerque el aumento.'); })
      .catch(() => setAviso('No se pudo guardar en el teléfono.'));
  };

  return (
    <>
      <Stack.Screen options={{ title: entrada.referencia || 'Cronograma' }} />
      <ScrollView contentContainerStyle={{ paddingTop: espacio.s, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Text style={tipo.secundario}>{entrada.indice} · cada {entrada.frecuencia} meses · {entrada.duracion} meses</Text>

          <TarjetaOscura>
            <CifraOscura
              grande
              etiqueta={`Paga desde el ${fechaATexto(vigente.desde)}`}
              valor={vigente.alquiler === null ? 'Sin datos' : precio('ARS', vigente.alquiler)}
              nota={vigente.aumentoPct !== null ? `${pct(vigente.aumentoPct)} sobre el período anterior · ${vigente.estado === 'proyectado' ? 'estimado' : `con datos del ${entrada.indice === 'IPC' ? 'INDEC' : 'BCRA'}`}` : 'Alquiler inicial del contrato'}
            />
            <View style={{ height: 1, backgroundColor: color.pino700 }} />
            {proximo ? (
              <CifraOscura
                etiqueta={`Próximo ajuste · ${fechaATexto(proximo.desde)}`}
                valor={proximo.alquiler === null ? 'Sin datos todavía' : precio('ARS', proximo.alquiler)}
                marca={proximo.estado === 'proyectado' && proximo.aumentoPct !== null ? `Estimado · ${pct(proximo.aumentoPct)}` : proximo.aumentoPct !== null ? pct(proximo.aumentoPct) : undefined}
              />
            ) : (
              <Text style={[tipo.secundario, { color: color.pino300 }]}>No quedan ajustes dentro del contrato.</Text>
            )}
          </TarjetaOscura>

          {barras.length > 1 && (
            <Tarjeta style={{ gap: espacio.l }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: espacio.s }}>
                <Text style={tipo.seccion}>Cómo sube, {anios}</Text>
                <Leyenda items={[{ texto: 'Con datos', color: color.pino700 }, ...(hayEstimados ? [{ texto: 'Estimado', color: color.terracota400 }] : [])]} />
              </View>
              <GraficoEscalones barras={barras} />
            </Tarjeta>
          )}

          <View style={{ gap: espacio.xs }}>
            <TituloSeccion titulo="Cronograma" />
            <Text style={tipo.secundario}>Tocá un período para ver la cuenta.</Text>
          </View>
          <Tarjeta style={{ paddingVertical: espacio.xs, gap: 0 }}>
            {cronograma.periodos.map((p, i) => (
              <View key={p.numero} style={i > 0 ? { borderTopWidth: 1, borderTopColor: color.linea } : undefined}>
                <FilaPeriodo p={p} vigente={p.numero === vigente.numero} />
              </View>
            ))}
          </Tarjeta>

          {hayEstimados && entrada.supuesto !== null && (
            <Aviso tono="advertencia" texto={`Los estimados completan los meses sin dato con ${entrada.supuesto.toLocaleString('es-AR')} % mensual. No son el monto final: se confirman cuando sale el índice.`} />
          )}
          {cronograma.avisos.filter((a) => !(hayEstimados && entrada.supuesto !== null && a.includes('estimados'))).map((a) => <Aviso key={a} tono="advertencia" texto={a} />)}
          {INDICES_EMPAQUETADOS.provisorio && <Aviso tono="advertencia" texto="Índices provisorios: verificá los valores contra INDEC / BCRA antes de mandarlo." />}

          <Boton titulo={guardadoId ? 'Actualizar contrato guardado' : 'Guardar contrato'} icono="bookmark" variante="secundario" onPress={guardarContrato} />
          {!!aviso && <Aviso tono="exito" texto={aviso} />}
        </Contenido>
      </ScrollView>
      <AccionesDeAviso deshabilitado={false} texto={textoAvisoAjuste(cronograma, ref)} html={htmlAjuste(cronograma, ref)} archivo={`Ajuste de alquiler ${entrada.indice}.pdf`} />
    </>
  );
}
