import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Cargando, Contenido, Pildora, Tarjeta, Vacio } from '../components/ui';
import { useContratos } from '../features/kit/useContratos';
import { precio } from '../lib/formato';
import { cuandoAjusta, ordenarPorAjuste, resumir } from '../lib/kit/contratos';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { fechaATexto, hoyIso } from '../lib/kit/fechas';

const nuevo = () => router.push('/alquiler');

export default function Contratos() {
  const { lista, quitar } = useContratos();
  const resumenes = useMemo(() => (lista ? ordenarPorAjuste(lista.map((c) => resumir(c, INDICES_EMPAQUETADOS, hoyIso()))) : null), [lista]);

  if (!resumenes) return <Cargando />;
  if (!resumenes.length) {
    return <Vacio icono="bookmark" titulo="Todavía no guardaste contratos" texto="Calculá un ajuste de alquiler y tocá «Guardar contrato» para seguirlo desde acá." accion={{ titulo: 'Calcular un ajuste', onPress: nuevo }} />;
  }
  return (
    <ScrollView contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
      <Contenido style={{ gap: espacio.m }}>
        <Text style={tipo.secundario}>Ordenados por el próximo aumento. Se guardan solo en este teléfono.</Text>
        {resumenes.map(({ contrato: c, vigente, proximo, diasParaAjuste }) => (
          <Tarjeta key={c.id} onPress={() => router.push({ pathname: '/alquiler', params: { id: c.id } })} accessibilityLabel={`${c.referencia || 'Contrato sin nombre'}. ${cuandoAjusta(diasParaAjuste)}`} style={{ gap: espacio.s }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.m }}>
              <Text style={[tipo.cuerpoFuerte, { flexShrink: 1 }]} numberOfLines={1}>{c.referencia || 'Contrato sin nombre'}</Text>
              <Pildora texto={cuandoAjusta(diasParaAjuste)} tono={diasParaAjuste !== null && diasParaAjuste <= 15 ? 'alerta' : 'neutro'} />
            </View>
            <Text style={tipo.secundario}>{c.indice} · cada {c.frecuencia} meses · desde el {fechaATexto(c.inicio)}</Text>
            <Text style={tipo.secundario}>
              Hoy {vigente.alquiler === null ? '—' : precio('ARS', vigente.alquiler)}
              {proximo ? ` · ${fechaATexto(proximo.desde)}: ${proximo.alquiler === null ? 'sin datos' : precio('ARS', proximo.alquiler)}${proximo.estado === 'proyectado' ? ' (estimado)' : ''}` : ''}
            </Text>
            <Text accessibilityRole="button" onPress={() => { void quitar(c.id); }} suppressHighlighting style={[tipo.secundario, { color: color.terracota600, alignSelf: 'flex-start', paddingVertical: espacio.xs }]}>Quitar</Text>
          </Tarjeta>
        ))}
      </Contenido>
    </ScrollView>
  );
}
