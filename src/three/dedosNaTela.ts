// ============================================================
// OS DEDOS NA TELA — onde cada um está, a distância entre dois e o que os
// dois andaram JUNTOS. Só o estado, sem DOM, como o `arrastoDePonteiro.ts`,
// que segue dono do gesto de um dedo só. Dois lugares o usam: a pinça e a
// inclinação do Atlas (`director/gestos.ts`) e a pilotagem do voo livre
// (`cinematic/cameraRig.ts`).
// ============================================================
import { CLIQUE_PX_DEDO } from './arrastoDePonteiro';
import type { PassoDeArrasto, ToqueDePonteiro } from './arrastoDePonteiro';

interface Ponto {
  readonly x: number;
  readonly y: number;
}

/**
 * O QUE OS DOIS ANDARAM JUNTOS num eixo. O navegador entrega um dedo por
 * evento: com sinais iguais sai a parte comum (o menor dos dois) e com
 * sinais opostos, que é a pinça, as duas contas zeram. Um dedo parado
 * servindo de apoio também não anda junto com ninguém.
 */
class PassoEmComum {
  private readonly porDedo = new Map<number, number>();

  somar(id: number, passo: number): number {
    this.porDedo.set(id, (this.porDedo.get(id) ?? 0) + passo);
    if (this.porDedo.size !== 2) return 0;
    const [[idA, a], [idB, b]] = [...this.porDedo];
    if (a * b < 0) {
      this.porDedo.set(idA, 0);
      this.porDedo.set(idB, 0);
      return 0;
    }
    if (a * b === 0) return 0;
    const comum = Math.sign(a) * Math.min(Math.abs(a), Math.abs(b));
    this.porDedo.set(idA, a - comum);
    this.porDedo.set(idB, b - comum);
    return comum;
  }

  limpar() {
    this.porDedo.clear();
  }
}

export class DedosNaTela {
  private readonly dedos = new Map<number, Ponto>();
  private readonly comumX = new PassoEmComum();
  private readonly comumY = new PassoEmComum();

  get quantos(): number {
    return this.dedos.size;
  }

  /** a distância entre os dois dedos, em px; 0 quando não são dois */
  get distancia(): number {
    if (this.dedos.size !== 2) return 0;
    const [a, b] = [...this.dedos.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /** o dedo que ficou sozinho, e onde ele está */
  get sozinho(): (Ponto & { id: number }) | null {
    if (this.dedos.size !== 1) return null;
    const [[id, ponto]] = this.dedos;
    return { id, ...ponto };
  }

  pousar(evento: ToqueDePonteiro) {
    this.dedos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
    this.recomecar();
  }

  /** o passo DESTE dedo e o dos dois juntos; `null` para quem não pousou aqui */
  mover(evento: ToqueDePonteiro): { passo: PassoDeArrasto; juntos: PassoDeArrasto } | null {
    const antes = this.dedos.get(evento.pointerId);
    if (!antes) return null;
    this.dedos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
    const passo = { dx: evento.clientX - antes.x, dy: evento.clientY - antes.y };
    if (this.dedos.size !== 2) return { passo, juntos: { dx: 0, dy: 0 } };
    return {
      passo,
      juntos: {
        dx: this.comumX.somar(evento.pointerId, passo.dx),
        dy: this.comumY.somar(evento.pointerId, passo.dy),
      },
    };
  }

  /** devolve se este dedo estava mesmo na conta, que recomeça com os que ficaram */
  levantar(evento: ToqueDePonteiro): boolean {
    if (!this.dedos.delete(evento.pointerId)) return false;
    this.recomecar();
    return true;
  }

  esquecer() {
    this.dedos.clear();
    this.recomecar();
  }

  private recomecar() {
    this.comumX.limpar();
    this.comumY.limpar();
  }
}

/** quantas vezes a velocidade do lugar os dedos pedem no máximo: perto de um
 *  mundo, três alturas por segundo, que nem um quadro lento atravessa */
export const EMPUXO_MAX = 30;
/** 100 px além da folga pedem cinco vezes; cada 23 px a mais dobram o pedido */
const EMPUXO_AOS_100_PX = 5;
const CURVA_DO_EMPUXO = 3;

/**
 * QUANTO OS DOIS DEDOS EMPURRAM no voo livre, em vezes a velocidade do
 * lugar: abrir avança (positivo), fechar recua. Conta o que a distância
 * mudou desde que são dois, passada a folga do toque, e nasce do zero:
 * pouco gesto rasteja, muito gesto corre.
 */
export function empuxoDosDedos(partida: number, agora: number): number {
  const mudou = agora - partida;
  const passou = Math.abs(mudou) - CLIQUE_PX_DEDO;
  if (!(partida > 0) || !(passou > 0)) return 0;
  const forca =
    (EMPUXO_AOS_100_PX * Math.expm1((CURVA_DO_EMPUXO * passou) / 100)) / Math.expm1(CURVA_DO_EMPUXO);
  return Math.sign(mudou) * Math.min(forca, EMPUXO_MAX);
}
