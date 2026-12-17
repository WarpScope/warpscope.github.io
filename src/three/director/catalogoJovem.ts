import type { CatalogueTable } from '../cartography/galacticAssets';
import { RelogioDaNovaTentativa } from '../world/corpos/texturas';

export type EstadoDoCatalogoJovem = 'espera' | 'baixando' | 'falhou' | 'chegou' | 'pronto';

interface AvisosDoCatalogoJovem {
  /** a tabela chegou: guardar nos catálogos e refazer o mundo */
  chegou: (tabela: CatalogueTable) => void;
  /** refazer o mundo com a tabela já guardada */
  refazer: () => void;
  mudou: (estado: EstadoDoCatalogoJovem) => void;
}

/** os gestos que adiam a troca para um momento calmo */
const GESTOS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown'];
/**
 * as saídas do toque sem `pointerup`: o telefone que troca de aplicativo, a
 * janela que perde o foco, o menu do botão direito que engole o soltar
 */
const SOLTAM_TUDO = ['blur', 'visibilitychange'];

/**
 * O CATÁLOGO JOVEM ADIADO (gaia-ob, só na entrada na Terra), com dono: o
 * Director cria um por carga que adiou o catálogo e o solta com ela.
 * 'espera' até o Director mandar `pedir` (a Terra sossegou, ou o visitante
 * partiu do Atlas); 'falhou' baixa de novo pelo relógio único; 'chegou' é o
 * catálogo em mãos e o mundo na tela ainda sem ele — se a troca que o leva
 * falhar ou cair sem outra no lugar, o relógio refaz o mundo SEM baixar de
 * novo; 'pronto' quando o mundo na tela já o tem, e os ouvintes de gesto saem.
 */
export class CatalogoJovemAdiado {
  estado: EstadoDoCatalogoJovem = 'espera';
  /** o último gesto (ms) e os ponteiros apertados, que o `momentoCalmo` do Director lê */
  ultimoGestoMs = -Infinity;
  /** por `pointerId`: um `pointerdown` repetido sem o `pointerup` não conta duas vezes */
  private readonly ponteiros = new Set<number>();
  get apertados() {
    return this.ponteiros.size;
  }
  private readonly relogio = new RelogioDaNovaTentativa();
  private readonly ouvintes = new AbortController();

  private readonly baixar: (sinal: AbortSignal) => Promise<CatalogueTable>;
  /** o sinal da carga: abortado, nada mais acontece e os ouvintes saem */
  private readonly sinal: AbortSignal;
  private readonly ao: AvisosDoCatalogoJovem;

  constructor(
    baixar: (sinal: AbortSignal) => Promise<CatalogueTable>,
    sinal: AbortSignal,
    ao: AvisosDoCatalogoJovem,
    alvoDosGestos: EventTarget
  ) {
    this.baixar = baixar;
    this.sinal = sinal;
    this.ao = ao;
    sinal.addEventListener('abort', () => this.ouvintes.abort(), { once: true });
    const marcar = (e: Event) => {
      const { pointerId, buttons } = e as PointerEvent;
      if (e.type === 'pointermove') {
        if (this.apertados === 0) return;
        // o soltar que não chegou (o mouse voltou sem botão apertado)
        if (buttons === 0) {
          this.ponteiros.delete(pointerId);
          return;
        }
      }
      this.ultimoGestoMs = performance.now();
      if (e.type === 'pointerdown') this.ponteiros.add(pointerId);
      else if (e.type === 'pointerup' || e.type === 'pointercancel') this.ponteiros.delete(pointerId);
    };
    // na captura a janela ouve também o `blur` de cada botão que perde o foco
    // (o próprio `pointerdown` o causa): só o da janela solta
    const soltar = (e: Event) => {
      if (e.type === 'blur' && e.target !== alvoDosGestos) return;
      this.ponteiros.clear();
    };
    const opcoes = { capture: true, passive: true, signal: this.ouvintes.signal };
    for (const tipo of GESTOS) alvoDosGestos.addEventListener(tipo, marcar, opcoes);
    for (const tipo of SOLTAM_TUDO) alvoDosGestos.addEventListener(tipo, soltar, opcoes);
  }

  private mudar(estado: EstadoDoCatalogoJovem) {
    this.estado = estado;
    if (estado === 'pronto') this.ouvintes.abort();
    this.ao.mudou(estado);
  }

  /** a hora de pedir chegou; só vale em 'espera' (e na nova tentativa de 'falhou') */
  pedir() {
    if ((this.estado !== 'espera' && this.estado !== 'falhou') || this.sinal.aborted) return;
    this.mudar('baixando');
    this.baixar(this.sinal).then(
      (tabela) => {
        if (this.sinal.aborted) return;
        this.relogio.zerar();
        this.mudar('chegou');
        this.ao.chegou(tabela);
      },
      (erro: unknown) => {
        if (this.sinal.aborted) return;
        console.warn('[catálogo jovem] não chegou; tenta de novo.', erro);
        this.mudar('falhou');
      }
    );
  }

  /**
   * O mundo pedido é o que leva o catálogo à tela pela primeira vez (forjas
   * novas, momento calmo)? Só com ele em mãos: a chave na tela que some
   * (`forcarGalaxia` a zera) não pode refazer as forjas depois de 'pronto'.
   */
  trazNaTroca(chave: string, naTela: string | null): boolean {
    return this.estado === 'chegou' && chave.endsWith('|ob') && !naTela?.endsWith('|ob');
  }

  /**
   * A cada tick, depois do pedido: a falha da rede baixa de novo pelo relógio;
   * com o catálogo em mãos, o mundo na tela que já o tem fecha o ciclo, e sem
   * troca nenhuma a caminho (a que o levava falhou, abortou ou nem começou) o
   * relógio refaz o mundo — `vence` só é lido sem troca pendente, porque ele
   * marca o instante da falha na primeira leitura.
   */
  cuidar(agoraS: number, mundo: { naTelaComOb: boolean; trocaPendente: boolean }) {
    if (this.sinal.aborted) return;
    if (this.estado === 'falhou') {
      if (this.relogio.vence(agoraS)) this.pedir();
      return;
    }
    if (this.estado !== 'chegou') return;
    if (mundo.naTelaComOb) {
      this.mudar('pronto');
      return;
    }
    if (!mundo.trocaPendente && this.relogio.vence(agoraS)) this.ao.refazer();
  }
}
