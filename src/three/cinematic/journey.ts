// ============================================================
// A Viagem — roteiro cinematográfico em SHOTS parametrizados.
//
// CORTE DE 19/08 — o roteiro repensado depois da reprovação do dono
// ("muito enfadonho... minutos sem nada acontecer... feio viajar de
// lado"). As duas leis dele, agora executáveis em roteiroPerfil.test:
//   - A FRENTE É A VISÃO PRINCIPAL: em travessia a câmera olha para
//     onde vai ("os aviões não voam de lado"); lado e traseira são
//     acentos DECLARADOS (`lingua`), nunca o normal.
//   - TEMPO SEM ATIVIDADE NÃO EXISTE: trecho parado encurta, acelera
//     ou ganha evento. Quietude só quando é a mensagem — e curta.
//
// Quatro atos e uma coda, ~3min13 (os intervalos derivam de STARTS).
// Corte de 19/08 à noite: o dono ainda via "periodos longos da camera
// se movimentando sem nenhuma acao" e pediu câmera mais cinematográfica
// (fly-by, take único). O que mudou é DURAÇÃO e a coda; a abertura e
// os QUADROS de medição ficam.
//   I   CASA (0–30s)        — parede de fogo e hélice exponencial,
//                             INTACTAS (composição aprovada pelo dono).
//   II  ÓRION (30–80s)      — Sirius, corredor curto, a TRAVA das Três
//                             Marias, o passo ao lado, Betelgeuse,
//                             Rigel, a dobradiça: CASA.
//   III O MERGULHO (80–135s) — Antares, lançamento, duas ondas (a
//                             segunda agora é um BEAT, o berçário),
//                             freio no aglomerado, curva rasante.
//   IV  A REVELAÇÃO (135–176s) — fuga, subida, holds EXATOS mais
//                             curtos, travessia que mostra os braços,
//                             "você está aqui".
//   CODA A VOLTA (176–193s) — mergulho e UM take Lua→Terra de 12 s
//                             (a Lua passa à frente, a Terra fica no
//                             fundo, depois a volta até as Américas).
//
// Sistema editorial (revisão "outros olhos" da rodada 26):
//   - legendas são JANELAS em tempo de viagem (captions[], com dur) —
//     função pura de t: seek/scrub/2× mostram a legenda certa;
//   - o ASSUNTO do shot sempre tem etiqueta (target), o fundo fica
//     mudo ou limitado durante o beat (quiet);
//   - a linha de DESTINO (dest) diz para onde se vai, com distância viva;
//   - a LÍNGUA do shot declara o olhar (`lingua`): 'frente' (padrão),
//     'assunto' (órbita contemplando um alvo) ou 'tras' (acento curto).
//
// Holds de medição são EXATOS por construção — posição, mira, fov e
// roll idênticos às rodadas 16–25 (roll do rig antigo assado; ver
// GATE_*). Um hold nunca é um corte: a câmera chega em movimento e
// POUSA no enquadramento.
// O MOTOR. O filme galáctico (planos, pontos, datas) é montado em
// `filmes/galactico/montar.ts`; `new Journey()` sem argumentos o toca.
// ============================================================
import * as THREE from 'three';
import { glide } from './movimentos';
import type { Shot } from './lerSequencia';
import { idiomaAtual } from '../../lib/idioma';
import { INICIOS_DO_GALACTICO, PLANOS_DO_GALACTICO } from './filmes/galactico/montar';

const clamp01 = (x: number) => THREE.MathUtils.clamp(x, 0, 1);
/** a duração de um corte: o início do último plano mais a duração dele */
const duracaoDoCorte = (planos: readonly Shot[], inicios: readonly number[]) =>
  inicios[inicios.length - 1] + planos[planos.length - 1].dur;

// legendas achatadas em janelas absolutas [t0, t0+dur)
const janelasDeLegenda = (planos: readonly Shot[], inicios: readonly number[]) =>
  planos.flatMap((s, i) =>
    (s.captions ?? []).map((c) => ({
      t0: inicios[i] + c.at * s.dur,
      t1: inicios[i] + c.at * s.dur + (c.dur ?? 8.6),
      shotIndex: i,
      shotEnd: inicios[i] + s.dur,
      text: c.text,
      sub: c.sub,
      en: c.en,
      bridge: c.bridge ?? false,
    }))
  ).sort((a, b) => a.t0 - b.t0);
type JanelaDeLegenda = ReturnType<typeof janelasDeLegenda>[number];

/**
 * O TEXTO DA LEGENDA NA LÍNGUA VIVA (item 130/F3). O RITMO NÃO PASSA
 * POR AQUI: entrada (`t0`), janela (`t1`) e passe pelo corte (`bridge`)
 * saem do roteiro em segundos e não olham o texto — trocar de língua no
 * meio do filme troca a frase e não move um quadro. Quem não tem `en`
 * fica em português na tela inglesa, de propósito.
 *
 * Consultado A CADA quadro (o Director compara o que está no ar com o
 * que deveria estar), e é por isso que a troca de idioma aparece no
 * quadro seguinte sem ninguém avisar o filme.
 */
function legendaNaLingua(w: JanelaDeLegenda): { text: string; sub?: string } {
  return w.en && idiomaAtual() === 'en' ? w.en : { text: w.text, sub: w.sub };
}

export interface JourneyScriptAudit {
  duration: number;
  shotCount: number;
  /** janelas dos planos com a língua do olhar — é o que a lei executável
   *  (roteiroPerfil.test) usa para cobrar frente de quem não declarou */
  shots: { t0: number; dur: number; lingua: 'frente' | 'assunto' | 'tras' }[];
  captions: {
    t0: number;
    t1: number;
    shotIndex: number;
    text: string;
    sub?: string;
    bridge: boolean;
  }[];
  overlaps: { first: string; second: string; at: number }[];
  crossings: {
    text: string;
    shotIndex: number;
    shotEnd: number;
    t1: number;
    bridge: boolean;
  }[];
}

/**
 * Auditoria editorial do filme. Ela torna erro de roteiro verificável:
 * legendas não se atropelam nem vazam por um corte sem passe explícito.
 * Sem argumentos audita o galáctico; qualquer outro corte passa os
 * planos e os inícios dele.
 */
export function auditarRoteiro(
  planos: readonly Shot[] = PLANOS_DO_GALACTICO,
  inicios: readonly number[] = INICIOS_DO_GALACTICO
): JourneyScriptAudit {
  const janelas = janelasDeLegenda(planos, inicios);
  const overlaps = janelas.slice(1).flatMap((current, i) => {
    const previous = janelas[i];
    return current.t0 < previous.t1
      ? [{ first: previous.text, second: current.text, at: current.t0 }]
      : [];
  });
  const crossings = janelas.filter(
    (caption) => caption.shotIndex < planos.length - 1 && caption.t1 > caption.shotEnd
  ).map(({ text, shotIndex, shotEnd, t1, bridge }) => ({
    text,
    shotIndex,
    shotEnd,
    t1,
    bridge,
  }));

  return {
    duration: duracaoDoCorte(planos, inicios),
    shotCount: planos.length,
    shots: planos.map((s, i) => ({ t0: inicios[i], dur: s.dur, lingua: s.lingua ?? 'frente' })),
    captions: janelas.map(({ t0, t1, shotIndex, text, sub, bridge }) => ({
      t0,
      t1,
      shotIndex,
      text,
      sub,
      bridge,
    })),
    overlaps,
    crossings,
  };
}
interface JourneySample {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  /** o progresso da lente no plano (o que leva `fov0` a `fov1`) — a lente
   *  em pé (`retrato`) anda com ele */
  kLente: number;
  /** o tempo do plano, 0 a 1, e o progresso da trajetória nele: a mira e a
   *  inclinação em pé andam com eles */
  k: number;
  ke: number;
  warp: number; // 0..1 para pós-processamento
  roll: number; // radianos
  luz: number; // 0..1 — a luz do roteiro (`camera.luz`); 0 sem a curva
  /** o índice do plano — a junta entre dois é o único lugar onde o rig amacia */
  plano: number;
}

export interface JourneyMeta {
  /** assunto(s) do shot — etiqueta forçada ('SOL' | 'SGR' | id de corpo da casa | nome HYG) */
  target?: string[];
  /** fundo mudo durante o beat */
  quiet: boolean;
  /** destino da linha de rumo ('SGR' | nome HYG) */
  dest?: string;
  /** a lente de cinema que o diretor escolheu para o shot (ausente: nenhuma) */
  lenteDeCinema?: Shot['lenteDeCinema'];
  /** a força dos fantasmas da lente no shot (ausente: 1) */
  fantasmasDaLente?: Shot['fantasmasDaLente'];
  /** as camadas que o plano desliga (ausente: as do Atlas valem) */
  camadas?: Shot['camadas'];
}

/** a legenda esmaece no último trecho da janela dela, em tempo de filme */
export const SAIDA_DA_LEGENDA_S = 0.5;
/** ...e entra no primeiro trecho, também em tempo de filme (antes era
 *  animação CSS em tempo de parede: a 4× comia 65% da janela) */
export const ENTRADA_DA_LEGENDA_S = 1.4;

/**
 * A curva da entrada: a MESMA `cubic-bezier(0.22, 1, 0.36, 1)` que o CSS
 * usava. Resolve x(s) = p por Newton e, se a derivada some, por bisseção;
 * devolve y(s). Fora de [0, 1], os extremos exatos (sem NaN).
 */
function curvaDaEntrada(p: number): number {
  if (!(p > 0)) return 0;
  if (p >= 1) return 1;
  const [x1, y1, x2, y2] = [0.22, 1, 0.36, 1];
  const coord = (s: number, a: number, b: number) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  let s = p;
  for (let n = 0; n < 8; n++) {
    const erro = coord(s, x1, x2) - p;
    if (Math.abs(erro) < 1e-7) return coord(s, y1, y2);
    const d = 3 * (1 - s) * (1 - s) * x1 + 6 * (1 - s) * s * (x2 - x1) + 3 * s * s * (1 - x2);
    if (Math.abs(d) < 1e-6) break;
    s -= erro / d;
    if (s < 0 || s > 1) break;
  }
  let lo = 0;
  let hi = 1;
  s = p;
  for (let n = 0; n < 40; n++) {
    if (coord(s, x1, x2) < p) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return coord(s, y1, y2);
}

export class Journey {
  readonly duration: number;
  readonly planos: readonly Shot[];
  private readonly inicios: readonly number[];
  private readonly janelas: readonly JanelaDeLegenda[];

  /** um corte é a lista de planos e os inícios deles; sem argumentos, o galáctico */
  constructor(planos: readonly Shot[] = PLANOS_DO_GALACTICO, inicios: readonly number[] = INICIOS_DO_GALACTICO) {
    this.planos = planos;
    this.inicios = inicios;
    this.duration = duracaoDoCorte(planos, inicios);
    this.janelas = janelasDeLegenda(planos, inicios);
  }

  shotAt(t: number): { i: number; k: number } {
    if (t <= 0) return { i: 0, k: 0 };
    if (t >= this.duration) return { i: this.planos.length - 1, k: 1 };
    let i = this.planos.length - 1;
    for (let s = 0; s < this.planos.length; s++) {
      if (t < this.inicios[s] + this.planos[s].dur) {
        i = s;
        break;
      }
    }
    return { i, k: clamp01((t - this.inicios[i]) / this.planos[i].dur) };
  }

  /** o instante em que o plano `i` começa — a junta com o anterior */
  inicioDoPlano(i: number): number {
    return this.inicios[i];
  }

  /** o plano `i` abre num corte seco (`corte` no roteiro): o rig não amacia a junta dele */
  abreNumCorte(i: number): boolean {
    return this.planos[i].corte === true;
  }

  at(t: number): JourneySample {
    const { i, k } = this.shotAt(t);
    const s = this.planos[i];
    const ke = (s.ease ?? glide)(k);
    const pos = s.pos(ke, new THREE.Vector3());
    const look = s.look(ke, new THREE.Vector3());
    // Lente ANCORADA (o dolly zoom) manda sobre o par de graus: ela é
    // função da posição, não do relógio. Sem `fovEase`, a lente
    // interpolada acompanha o mesmo `ke` da trajetória.
    const kLente = s.fovEase ? s.fovEase(k) : ke;
    const fov = s.fovDe ? s.fovDe(pos) : THREE.MathUtils.lerp(s.fov0, s.fov1, kLente);

    return {
      pos,
      look,
      fov,
      kLente,
      k,
      ke,
      warp: clamp01(s.warp ? s.warp(k) : 0),
      roll: s.roll ? s.roll(k) : 0,
      luz: s.luz ? s.luz(k) : 0,
      plano: i,
    };
  }

  /**
   * Legenda ativa como FUNÇÃO PURA de t (janela [entrada, entrada+dur)):
   * seek, scrub e 2× mostram exatamente o que o espectador deve ver.
   * A SAÍDA (20/11/2026) também: `opacidade` desce de 1 a 0 no último
   * `SAIDA_DA_LEGENDA_S` da janela e chega a zero quando ela fecha — antes a
   * legenda sumia de um quadro para o outro. A saída mede até o fim do
   * filme quando a janela passa dele (a última legenda fecha antes do fim).
   * A ENTRADA (21/11/2026) é `entrada`, 0 → 1 no primeiro
   * `ENTRADA_DA_LEGENDA_S`, separada para `opacidade` seguir sendo só a
   * saída. Sem legenda no ar, as duas em 0.
   */
  captionAt(t: number): {
    index: number;
    opacidade: number;
    entrada: number;
    key: { caption: string; sub?: string };
  } {
    for (let i = this.janelas.length - 1; i >= 0; i--) {
      const w = this.janelas[i];
      if (t >= w.t0 && t < w.t1) {
        const fala = legendaNaLingua(w);
        const fim = Math.min(w.t1, this.duration);
        return {
          index: i,
          opacidade: Math.max(0, Math.min(1, (fim - t) / SAIDA_DA_LEGENDA_S)),
          entrada: curvaDaEntrada((t - w.t0) / ENTRADA_DA_LEGENDA_S),
          key: { caption: fala.text, sub: fala.sub },
        };
      }
    }
    return { index: -1, opacidade: 0, entrada: 0, key: { caption: '' } };
  }

  metaAt(t: number): JourneyMeta {
    const s = this.planos[this.shotAt(t).i];
    return { target: s.target, quiet: s.quiet ?? false, dest: s.dest, lenteDeCinema: s.lenteDeCinema, fantasmasDaLente: s.fantasmasDaLente, camadas: s.camadas };
  }

  /** cada marca da barra É uma legenda — leva o título junto, para o HUD
   *  poder nomear o capítulo em vez de mostrar um traço anônimo */
  get tickTimes(): { t: number; text: string; plano: number }[] {
    return this.janelas.map((w) => ({
      t: w.t0 / this.duration,
      text: legendaNaLingua(w).text,
      plano: w.shotIndex,
    }));
  }
}
