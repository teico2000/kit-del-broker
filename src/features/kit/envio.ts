// El aviso que se está por mandar: lo arma cada calculadora y lo lee la
// pantalla "Así le llega". Vive en memoria; no hace falta guardarlo.

export type Envio = { texto: string; html: string; archivo: string };

let pendiente: Envio | null = null;

export function prepararEnvio(e: Envio): void {
  pendiente = e;
}

export function envioPendiente(): Envio | null {
  return pendiente;
}
