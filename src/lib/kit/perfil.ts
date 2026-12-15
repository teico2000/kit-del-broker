// Datos del broker que firman cada aviso y PDF. Se guardan solo en el teléfono.

export type Perfil = { nombre: string; inmobiliaria: string; matricula: string; telefono: string };

export const PERFIL_VACIO: Perfil = { nombre: '', inmobiliaria: '', matricula: '', telefono: '' };

export function leerPerfil(texto: string | null): Perfil {
  if (!texto) return PERFIL_VACIO;
  try {
    const d: unknown = JSON.parse(texto);
    if (!d || typeof d !== 'object') return PERFIL_VACIO;
    const r = d as Record<string, unknown>;
    const s = (v: unknown) => (typeof v === 'string' ? v.slice(0, 120) : '');
    return { nombre: s(r.nombre), inmobiliaria: s(r.inmobiliaria), matricula: s(r.matricula), telefono: s(r.telefono) };
  } catch {
    return PERFIL_VACIO;
  }
}

/** "Ana Pérez · Inmobiliaria Sur · Mat. 1234 · 11 5555-5555"; undefined si no cargó nada. */
export function firma(p: Perfil): string | undefined {
  const partes = [p.nombre, p.inmobiliaria, p.matricula ? `Mat. ${p.matricula}` : '', p.telefono].map((x) => x.trim()).filter(Boolean);
  return partes.length ? partes.join(' · ') : undefined;
}
