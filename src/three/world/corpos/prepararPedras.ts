import type { Filme } from '../../cinematic/filme';
import { assadoFeito, receberAssado, type AssadoDasPedras } from './pedrasDoAnel';

let trabalhador: Worker | null = null;

/**
 * AS PEDRAS DO ANEL ASSADAS ANTES DA HORA: o filme que mostra Saturno pede o
 * assado a um trabalhador ao entrar, para quem salta até o anel não pagar a
 * conta num quadro só. Nunca antes disso: pedido durante a carga da página,
 * ele a atrasava 0,25–0,5 s (medido em 23/12). Uma vez por página; qualquer
 * falha deixa o caminho em fatias (`assarUmPouco`, `assarJa`) como estava.
 */
export function prepararPedrasDoFilme(filme: Filme) {
  if (trabalhador || assadoFeito() || !filme.apoios.pedeCorpo('saturn')) return;
  let w: Worker;
  try {
    w = new Worker(new URL('./assadoEmWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    return;
  }
  trabalhador = w;
  const soltar = () => {
    w.terminate();
    trabalhador = null;
  };
  w.onmessage = (e: MessageEvent<AssadoDasPedras>) => {
    soltar();
    if (!assadoFeito()) receberAssado(e.data);
  };
  w.onerror = soltar;
  w.postMessage(null);
}
