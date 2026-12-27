// A dose antecipada é por corpo; o gate de tamanho continua dono do resto.
import { LUAS_DO_SISTEMA } from '../atlasConfig';
import type { ApoiosDoRoteiro } from '../cinematic/filme';
import type { Phase } from '../fases';
import type { PrazoDoFilme } from '../world/corpos/texturas';

/**
 * No Atlas, só foco e pai de lua: os dois que o enquadramento declarou.
 * A medição que limitou a dose em 22/08 mora no NORTE, Ajustes.
 *
 * DESDE O ITEM 115 SÃO DUAS FUNÇÕES e não uma, porque quem lê já não é
 * só a carga: a descarga precisa saber QUEM segura os texels, e as duas
 * mãos têm garantias diferentes. Esta solta no clique seguinte do
 * visitante — é o caso que a carência de 15 s existe para amortecer.
 */
export function corpoNoFocoDoAtlas(fase: Phase, foco: string | null, id: string): boolean {
  if (fase !== 'atlas' || !foco) return false;
  return id === foco || id === LUAS_DO_SISTEMA.find((l) => l.id === foco)?.pai;
}

/**
 * O DESTINO: o foco do Atlas sem o pai da lua. É o único dos dois que pede
 * o teto do tier antes de estar grande na tela — a câmera vai até ele, e
 * a carga antecipada existe para ele chegar nítido. O pai segura os texels
 * pelo `corpoNoFocoDoAtlas` e pede o degrau da tela (peso de rede, 18/10).
 */
export function corpoEDestinoDoAtlas(fase: Phase, foco: string | null, id: string): boolean {
  return fase === 'atlas' && foco === id;
}

/** o pai de cada lua, lido sem alocar (a vizinhança é perguntada por corpo e por tick) */
const PAI_DA_LUA = new Map(LUAS_DO_SISTEMA.map((l) => [l.id, l.pai]));

/**
 * A VIZINHANÇA do foco: o SISTEMA dele — o planeta e as luas, ou, com o
 * foco numa lua, o pai e as irmãs. São os corpos que o próximo clique
 * alcança ou que girar a câmera mostra; com a rede quieta, o que já estiver
 * armado sobe ao teto (`TexturasDoCorpo.aoTick`), para o clique não chegar
 * no piso (peso de rede, 18/10: a Lua 6,6 s e Dione 4,6 s no 1024). O foco
 * não é vizinho dele mesmo — ele é o destino.
 */
export function corpoNaVizinhancaDoAtlas(fase: Phase, foco: string | null, id: string): boolean {
  if (fase !== 'atlas' || !foco || id === foco) return false;
  const sistema = PAI_DA_LUA.get(foco) ?? foco;
  return id === sistema || PAI_DA_LUA.get(id) === sistema;
}

/**
 * A REDE DEIXA A VIZINHANÇA DESCER? Nunca com a economia de dados pedida
 * (`navigator.connection.saveData`); na tela de toque, só depois de o foco
 * estar inteiro — o telefone não divide a banda do que o visitante olha.
 */
export function vizinhancaLiberada(
  economiaDeDados: boolean,
  telaDeToque: boolean,
  focoInteiro: boolean
): boolean {
  return !economiaDeDados && (!telaDeToque || focoInteiro);
}

/**
 * No filme, quem decide é o motor (`montarApoiosDoRoteiro`): com o caminho
 * da câmera e os pinos, cada corpo fica pedido só em volta das vezes em que
 * aparece, e o `preload.corpos` do roteiro adianta esse pedido; no filme que
 * não dá palco ao motor, o pedido do roteiro vale até o fim. Nos dois casos a
 * descarga nunca tira do filme um corpo que ele vai mostrar em seguida.
 *
 * 'journey' OU 'end' CONTAM COMO FILME (item 225): a legenda do
 * encerramento ("pálido ponto azul") vive na fase 'end', e até aqui só
 * 'journey' segurava a textura — a carência de 15 s descarregava Terra
 * e Lua bem na hora da citação. `end` é o MESMO filme, só congelado no
 * último quadro do roteiro (ver `fases.ts`), então o segurador tem de
 * valer nas duas.
 */
export function corpoPedidoPeloRoteiro(
  fase: Phase,
  t: number,
  id: string,
  apoios: ApoiosDoRoteiro
): boolean {
  return (fase === 'journey' || fase === 'end') && apoios.preAquecerCorpo(t, id);
}

/**
 * O prazo das imagens de um corpo no filme (`prazoDasImagens`), em segundos de
 * relógio: a 2× ele cai à metade. PARADO (`ritmo` 0, ou na tela final) o filme não corre contra
 * ninguém: a ordem fica e o teto vem todo.
 */
export function prazoDoRoteiro(
  fase: Phase,
  t: number,
  id: string,
  apoios: ApoiosDoRoteiro,
  ritmo: number
): PrazoDoFilme | null {
  if (fase !== 'journey' && fase !== 'end') return null;
  const prazo = apoios.prazoDasImagens(t, id);
  if (!prazo) return null;
  if (ritmo > 0 && fase === 'journey') {
    prazo.faltaS /= ritmo;
    prazo.tetoS /= ritmo;
    prazo.fimS /= ritmo;
  } else prazo.fimS = Number.POSITIVE_INFINITY;
  return prazo;
}

/** quanto tempo de motor a tela de título fica à mostra antes de pedir a 1ª imagem dos filmes */
export const ESPERA_DO_CARTAZ_S = 2;

/**
 * O RELÓGIO DO CARTAZ (19/12): segundos de motor com a tela de título à
 * mostra — fase `intro`, a tela de carga fora, fora do modo foto, sem a
 * economia de dados pedida pelo aparelho e fora da tela de toque. Qualquer
 * um deles falhando zera. A tela de toque fica de fora até o telefone de
 * verdade julgar a memória (no simulado, 28,6 MB de rede a cada visita ao
 * título): o Safari não tem `navigator.connection`, e lá a economia de
 * dados nunca barraria.
 */
export function relogioDoCartaz(
  s: number,
  dtS: number,
  fase: Phase,
  telaDeCarga: boolean,
  foto: boolean,
  economiaDeDados: boolean,
  telaDeToque: boolean
): number {
  return fase === 'intro' && !telaDeCarga && !foto && !economiaDeDados && !telaDeToque ? s + dtS : 0;
}

/**
 * O CARTAZ PRÉ-AQUECIDO (19/12): com o título à mostra há
 * `ESPERA_DO_CARTAZ_S`, o corpo que a câmera de t = 0 de algum filme do
 * cartaz MOSTRA (`emVista`, sem a antecedência) fica pedido como o filme o
 * pede no 1º quadro depois do clique — o mesmo segurador e o mesmo teto —,
 * então o clique não espera textura. Ao sair do título, quem o destino não
 * pede é solto pela descarga de sempre.
 */
export function corpoPedidoPeloCartaz(
  fase: Phase,
  cartazS: number,
  id: string,
  filmes: readonly ApoiosDoRoteiro[]
): boolean {
  if (fase !== 'intro' || cartazS < ESPERA_DO_CARTAZ_S) return false;
  for (let i = 0; i < filmes.length; i++) if (filmes[i].emVista(0, id)) return true;
  return false;
}

/**
 * Efemérides continuam idempotentes/abortáveis; isto só declara a intenção.
 * Com o relógio do cartaz andando elas descem JÁ, 2 s à frente das texturas
 * dele: pedidas só no clique, esperavam atrás dos mapas no ar (19/12, a
 * 10 Mbit: +0,9 s no Atlas, que abria sem elas, e +9,6 s no Endereço).
 */
export function efemeridesPrecisamPreCarga(
  fase: Phase,
  t: number,
  apoios: ApoiosDoRoteiro,
  cartazS: number
): boolean {
  return cartazS > 0 || fase === 'atlas' || (fase === 'journey' && apoios.precisaEfemerides(t));
}
