// ============================================================
// O SOBREVOO DA ENTRADA NA TERRA (`?entrada=terra`, fatia 3, 12/12/2026).
// Pedido do dono: "um movimento de câmera inicial extremamente suave e
// elegante, que dê a sensação de estar sobrevoando a Terra. O visitante pode
// assumir o controle imediatamente, interrompendo naturalmente esse
// movimento. Respeite a preferência de movimento reduzido."
//
// NÃO É UM SEGUNDO JEITO DE MOVER A CÂMERA: isto só diz QUANTO girar em cada
// quadro, e o Director entrega o passo ao MESMO `addOrbitDelta` do dedo
// (a caixa de entrada, o filtro da inércia, o freio do solo). Aqui não há
// câmera, só o envelope no tempo.
//
// O ENVELOPE: entra em `ENTRADA_S` (smoothstep, o primeiro quadro visto já
// anda, quase parado), cruza até `CRUZEIRO_ATE_S` e sai em `SAIDA_S`. Acaba
// sozinho porque é o movimento INICIAL, não um protetor de tela: o Sol ainda
// está no quadro quando ele para, e a cena volta a assentar (o `captura` das
// ferramentas de foto e a GPU de quem deixou a aba aberta).
// ============================================================

/** a taxa de cruzeiro, em graus de órbita por segundo (a órbita a 408 km dá ~0,065) */
export const SOBREVOO_GRAUS_POR_S = 0.04;
/** a entrada, em segundos */
const ENTRADA_S = 2;
/** o fim do cruzeiro, em segundos desde o início */
const CRUZEIRO_ATE_S = 24;
/** a saída natural, em segundos */
const SAIDA_S = 8;
/** a saída quando o visitante interrompe sem tomar a câmera na mão (roda, tecla, painel) */
const SAIDA_DO_GESTO_S = 0.8;
/** o maior passo de relógio que um quadro conta (aba que volta, quadro travado) */
const DT_MAXIMO_S = 0.25;

const suave = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export class Sobrevoo {
  /** a taxa de cruzeiro em graus/s — campo aberto para a régua das capturas */
  grausPorSegundo = SOBREVOO_GRAUS_POR_S;
  private estado: 'parado' | 'andando' | 'acabou' = 'parado';
  private t = 0;
  /** o instante e o fator do envelope em que o visitante interrompeu */
  private corte: { t: number; k: number } | null = null;

  /** anda agora (só uma vez por visita) */
  iniciar() {
    if (this.estado === 'parado') this.estado = 'andando';
  }

  get andando(): boolean {
    return this.estado === 'andando';
  }

  /** anda e ninguém o interrompeu: a câmera ainda não é do visitante */
  get livre(): boolean {
    return this.estado === 'andando' && this.corte === null;
  }

  /**
   * O VISITANTE CHEGOU. `seco`: o dedo tomou a câmera (o passo para já e a
   * inércia do próprio rig é a passagem, a superfície fica 1:1 sob o dedo);
   * senão sai em `SAIDA_DO_GESTO_S`. Uma vez interrompido, não volta.
   */
  interromper(seco: boolean) {
    if (this.estado === 'parado') this.estado = 'acabou';
    if (this.estado !== 'andando') return;
    if (seco) {
      this.estado = 'acabou';
      return;
    }
    if (!this.corte) this.corte = { t: this.t, k: this.envelope(this.t) };
  }

  private envelope(t: number): number {
    return suave(t / ENTRADA_S) * (1 - suave((t - CRUZEIRO_ATE_S) / SAIDA_S));
  }

  /** o giro deste quadro, em radianos de órbita (0 parado) */
  passo(dt: number): number {
    if (this.estado !== 'andando' || !(dt > 0)) return 0;
    this.t += Math.min(dt, DT_MAXIMO_S);
    let k: number;
    if (this.corte) {
      k = this.corte.k * (1 - suave((this.t - this.corte.t) / SAIDA_DO_GESTO_S));
      if (this.t - this.corte.t >= SAIDA_DO_GESTO_S) this.estado = 'acabou';
    } else {
      k = this.envelope(this.t);
      if (this.t >= CRUZEIRO_ATE_S + SAIDA_S) this.estado = 'acabou';
    }
    return k * this.grausPorSegundo * (Math.PI / 180) * Math.min(dt, DT_MAXIMO_S);
  }
}
