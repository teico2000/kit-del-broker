import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { color, espacio, fuente, tipo } from '../components/theme';
import { BarraInferior, Boton, Cargando, Contenido, Pildora, Tarjeta, Vacio } from '../components/ui';
import { aParametros } from '../lib/kit/entradaAjuste';
import { Encabezado } from '../features/kit/piezas';
import { useContratos } from '../features/kit/useContratos';
import { precio } from '../lib/formato';
import { cuandoAjusta, ordenarPorAjuste, resumir, type ContratoGuardado } from '../lib/kit/contratos';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { fechaATexto, hoyIso } from '../lib/kit/fechas';

const nuevo = () => router.push('/alquiler');
const verCronograma = (c: ContratoGuardado) => router.push({
  pathname: '/cronograma',
  params: aParametros({ indice: c.indice, referencia: c.referencia, alquiler: c.alquilerInicial, inicio: c.inicio, duracion: c.duracion, frecuencia: c.frecuencia, rezago: c.rezago, supuesto: c.supuestoMensual, id: c.id }),
});

function Accion({ texto, onPress, peligro = false }: { texto: string; onPress: () => void; peligro?: boolean }) {
  return <Text accessibilityRole="button" onPress={onPress} suppressHighlighting style={{ fontFamily: fuente.semibold, fontSize: 14, color: peligro ? color.terracota600 : color.pino700, paddingVertical: espacio.xs }}>{texto}</Text>;
}

export default function Contratos() {
  const { lista, quitar } = useContratos();
  const resumenes = useMemo(() => (lista ? ordenarPorAjuste(lista.map((c) => resumir(c, INDICES_EMPAQUETADOS, hoyIso()))) : null), [lista]);

  if (!resumenes) return <Cargando />;
  if (!resumenes.length) {
    return <Vacio icono="bookmark" titulo="Todavía no guardaste contratos" texto="Calculá un ajuste de alquiler y tocá «Guardar contrato» para seguirlo desde acá." accion={{ titulo: 'Calcular un ajuste', onPress: nuevo }} />;
  }
  return (
    <>
      <ScrollView contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.l }}>
          <Encabezado antes="Lo que " acento="se viene" bajada="Ordenados por el próximo aumento. Se guardan solo en este teléfono." />
          {resumenes.map(({ contrato: c, vigente, proximo, diasParaAjuste }) => {
            const cerca = diasParaAjuste !== null && diasParaAjuste <= 15;
            return (
              <Tarjeta key={c.id} onPress={() => verCronograma(c)} accessibilityLabel={`${c.referencia || 'Contrato sin nombre'}. ${cuandoAjusta(diasParaAjuste)}`} style={{ gap: espacio.s }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.m }}>
                  <Text style={[tipo.cuerpoFuerte, { flexShrink: 1 }]} numberOfLines={1}>{c.referencia || 'Contrato sin nombre'}</Text>
                  <Pildora texto={cuandoAjusta(diasParaAjuste)} tono={cerca ? 'alerta' : 'neutro'} />
                </View>
                <Text style={[tipo.secundario, { fontSize: 13 }]}>{c.indice} · cada {c.frecuencia} meses · desde el {fechaATexto(c.inicio)}</Text>
                <View style={{ flexDirection: 'row', gap: espacio.l }}>
                  <View style={{ gap: 2 }}>
                    <Text style={tipo.etiqueta}>Hoy</Text>
                    <Text style={tipo.numero}>{vigente.alquiler === null ? '—' : precio('ARS', vigente.alquiler)}</Text>
                  </View>
                  {proximo && (
                    <View style={{ gap: 2 }}>
                      <Text style={tipo.etiqueta}>{fechaATexto(proximo.desde)}</Text>
                      <Text style={[tipo.numero, { color: proximo.estado === 'proyectado' ? color.terracota600 : color.pino700 }]}>{proximo.alquiler === null ? 'Sin datos' : precio('ARS', proximo.alquiler)}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flexDirection: 'row', gap: espacio.l }}>
                  <Accion texto="Editar" onPress={() => router.push({ pathname: '/alquiler', params: { id: c.id } })} />
                  <Accion texto="Quitar" peligro onPress={() => { void quitar(c.id); }} />
                </View>
              </Tarjeta>
            );
          })}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton titulo="Calcular otro ajuste" icono="plus" variante="secundario" onPress={nuevo} style={{ flex: 1 }} />
      </BarraInferior>
    </>
  );
}
