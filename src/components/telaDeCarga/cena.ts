/**
 * O CONTRATO DE UMA TELA DE CARREGAMENTO. Cada tela do rodízio é uma cena
 * que só desenha num canvas: nada de DOM, nada de relógio próprio. Quem a
 * hospeda (um worker com OffscreenCanvas, ou a thread principal quando o
 * aparelho não tem isso) cria o canvas, chama `quadro` a cada quadro e põe
 * o texto por cima em HTML. Assim a mesma cena roda nos dois lugares, e a
 * animação não congela quando a carga do app ocupa a thread principal.
 */

export type IdDaTela = 'nascer' | 'ceu' | 'bercario' | 'galaxia';

/**
 * ABAIXO DE QUE PROPORÇÃO (largura/altura) cada cena se compõe em retrato.
 * O número mora no cabeçalho e nas contas de cada cena; daqui o leem o
 * texto em HTML por cima (`data-retrato`, 05-loading.css) e o tamanho
 * dos rótulos (`rotulos.ts`), para os três trocarem juntos. O nascer não
 * tem degrau: mistura as duas composições pela proporção (0 = nunca).
 * A antessala do `index.html` tem uma cópia (ela pinta antes do JS); o
 * `rodizio.test.ts` cobra que as duas sejam iguais.
 */
export const RETRATO_ABAIXO_DE: Readonly<Record<IdDaTela, number>> = {
  nascer: 0,
  ceu: 0.85,
  bercario: 0.8,
  galaxia: 0.9,
};

export interface EstadoDaCena {
  /** segundos desde a montagem da cena */
  t: number;
  /** segundos desde o quadro anterior */
  dt: number;
  /** 0..1 cru, anda aos trancos como a carga */
  progresso: number;
  /** 0..1 sem degraus, para o que cresce com a carga */
  suave: number;
  /** 0..1 do desfecho depois de 100 % (0 até a carga acabar) */
  fim: number;
  /** "reduzir movimento": tudo ~4× mais lento, sem clarões */
  reduzido: boolean;
}

/**
 * ONDE A CENA QUE ENTRA PÕE O SOL E O LIMBO (frações da tela, de cima
 * para baixo), dito no fim da carga: a cena que souber pode terminar o
 * desfecho com o clarão e o horizonte ali, e a fusão vira continuidade.
 * Ausente, o desfecho de sempre.
 */
export interface ChegadaDaCena {
  sol: readonly [number, number];
  /** a altura do limbo no meio da tela */
  horizonte: number;
}

export interface Cena {
  /** tamanho em px de CSS e a razão de pixel já limitada (≤ 2) */
  redimensionar(largura: number, altura: number, dpr: number): void;
  quadro(e: EstadoDaCena): void;
  /** o Sol da cena que entra (`ChegadaDaCena`); opcional */
  chegada?(c: ChegadaDaCena): void;
  /** solta os recursos e o contexto WebGL */
  soltar(): void;
}

export interface DefinicaoDaCena {
  id: IdDaTela;
  /** segundos do desfecho depois de 100 % */
  duracaoFinal: number;
  /** lança erro quando o aparelho não tem WebGL2 */
  criar(canvas: HTMLCanvasElement | OffscreenCanvas, recursos?: RecursosDaCena): Cena;
}

/**
 * UM RÓTULO QUE ACOMPANHA A CENA (nome de constelação, "você está aqui"):
 * o worker não tem as fontes do app, então o hospedeiro o rasteriza na
 * thread principal, na língua de agora, e entrega o bitmap pronto; a cena
 * o desenha no próprio quadro, colado ao que ele nomeia, e não descola
 * quando a thread principal congela. Sem o bitmap, a cena segue sem ele.
 * O mapa é VIVO: o hospedeiro troca um bitmap por outro (a fonte chegou
 * depois do 1º quadro, a língua ou o tamanho mudou), e a cena relê o
 * mapa a cada quadro.
 */
export interface RotuloPronto {
  bitmap: ImageBitmap;
  /** tamanho em px de CSS (o bitmap vem em px do dispositivo) */
  largura: number;
  altura: number;
}

export interface RecursosDaCena {
  rotulos: ReadonlyMap<string, RotuloPronto>;
}
