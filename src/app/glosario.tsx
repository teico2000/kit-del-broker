import { ScrollView, Text, View } from 'react-native';
import { color, espacio, fuente, radio, tipo } from '../components/theme';
import { Contenido } from '../components/ui';
import { Desplegable, Encabezado, Grupo } from '../features/kit/piezas';
import { GLOSARIO } from '../lib/kit/glosario';

/** Glosario en simple, con "¿IPC o ICL?" bien arriba (lo pidió Octavio). */
export default function Glosario() {
  return (
    <ScrollView contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
      <Contenido style={{ gap: espacio.xl }}>
        <Encabezado antes="Las palabras del oficio, " acento="en simple" bajada="Para explicárselas a un cliente en una línea." />

        <View style={{ backgroundColor: color.hundido, borderRadius: radio.l, padding: espacio.l, gap: espacio.s }}>
          <Text style={tipo.cuerpoFuerte}>¿IPC o ICL?</Text>
          <Text style={tipo.secundario}><Text style={{ color: color.tinta, fontFamily: fuente.semibold }}>IPC:</Text> cuánto subieron los precios en general, mes a mes. Lo publica el INDEC.</Text>
          <Text style={tipo.secundario}><Text style={{ color: color.tinta, fontFamily: fuente.semibold }}>ICL:</Text> mezcla inflación y salarios. Lo publica el BCRA; lo usan muchos contratos firmados entre 2020 y 2023.</Text>
          <Text style={tipo.secundario}>Usá el que diga el contrato.</Text>
        </View>

        {GLOSARIO.map((g) => (
          <Grupo key={g.titulo} titulo={g.titulo}>
            {g.terminos.map((t) => (
              <Desplegable key={t.clave} titulo={t.termino} detalle={`${t.explicacion.split('. ')[0]}.`}>
                <Text style={tipo.cuerpo}>{t.explicacion}</Text>
              </Desplegable>
            ))}
          </Grupo>
        ))}
      </Contenido>
    </ScrollView>
  );
}
