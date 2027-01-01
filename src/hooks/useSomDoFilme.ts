import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Director } from '../three/director';
import type { SomDoFilme } from '../three/cinematic/filme';
import { PedacosDeSom, serveEmPedacos, temAte } from '../lib/pedacosDeSom';

/** salto do relógio do filme (busca, capítulo): o som cala e só volta com o relógio firme */
const SALTO_S = 0.5;
const FIRME_MS = 150;
/** desvio aceito quando o acerto se ouviria (música, alguém falando) e no silêncio entre as falas */
const DESVIO_AUDIVEL_S = 0.25;
const DESVIO_NO_SILENCIO_S = 0.06;
/** baixar e subir em volta de parada e acerto, e a troca de uma música pela outra */
const PASSAGEM_S = 0.1;
const TROCA_S = 0.3;
/** entre dois acertos: soando, o acerto se ouve; muda, só não pode atropelar a busca */
const ENTRE_ACERTOS_MS = 1000;
const ENTRE_ACERTOS_MUDA_MS = 600;
/** o que tem de haver à frente do ponto para valer a pena ir a ele */
const TEM_DE_SOBRA_S = 1;
/** sem o trecho de agora na mão, quanto se espera por ele antes de ir esperar o filme mais adiante */
const DESISTIR_DO_TRECHO_MS = 2500;
/** `<audio>` que quebrou (rede caída no meio): de quanto em quanto tempo se recarrega */
const RECARREGAR_MS = 2000;

const falando = (falas: SomDoFilme['falas'], t: number) => falas.some(([de, ate]) => t > de - 0.15 && t < ate + 0.2);

/** Uma faixa do tamanho do filme. O volume é do Web Audio porque o iPhone ignora `audio.volume`. */
export class Faixa {
  /** já subiu (ou está subindo) ao volume cheio */
  soa = false;
  private readonly audio = new Audio();
  private readonly url: string;
  private readonly volume: GainNode;
  private readonly ctx: AudioContext;
  private readonly aoFalhar: () => void;
  private espera: number | undefined;
  private parando = false;
  private acertouEm = 0;
  /** foi posta adiante do filme e espera, parada, ele chegar */
  private naFrente = false;
  private pedacos: PedacosDeSom | null = null;
  private aberta = false;
  private liberada = false;

  constructor(ctx: AudioContext, url: string, aoFalhar: () => void) {
    this.ctx = ctx;
    this.aoFalhar = aoFalhar;
    this.url = url;
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    ctx.createMediaElementSource(this.audio).connect(this.volume).connect(ctx.destination);
  }

  /** só a faixa pedida gasta rede; aqui ela se adianta, mesmo com o filme parado */
  abastecer(t: number) {
    if (!this.aberta) {
      this.aberta = true;
      if (serveEmPedacos()) this.pedacos = new PedacosDeSom(this.audio, this.url, () => this.abrirInteira());
      else this.abrirInteira();
    } else if (this.audio.error && performance.now() - this.acertouEm > RECARREGAR_MS) {
      // a rede caiu no meio do arquivo: o elemento morre, a faixa pedida não
      this.acertouEm = performance.now();
      this.abrirInteira();
    }
    this.pedacos?.abastecer(t);
  }

  /**
   * O começo ainda vem? Só o que vem em pedaços sabe dizer: o arquivo inteiro é
   * o navegador que baixa, e o iPhone pode não o adiantar com a faixa parada.
   */
  porVir(t: number) {
    return this.pedacos !== null && temAte(this.audio.buffered, t) - t < TEM_DE_SOBRA_S;
  }

  get passos() {
    return this.pedacos?.passos ?? 0;
  }

  private abrirInteira() {
    this.pedacos = null;
    this.audio.preload = 'auto';
    this.audio.src = this.url;
  }

  /** dentro de um toque: o navegador exige o gesto, e o iPhone o exige por faixa. Nada soa. */
  liberar(t: number) {
    if (this.ctx.state !== 'running') void this.ctx.resume();
    if (this.liberada) return;
    if (this.audio.paused) this.comecar(t);
    this.liberada = true;
  }

  /** parte muda; quem a faz soar é o `seguir`, com o relógio do filme andando */
  comecar(t: number) {
    window.clearTimeout(this.espera);
    this.espera = undefined;
    this.parando = false;
    this.soa = false;
    this.rumo(0, 0);
    this.abastecer(t);
    this.irA(t);
    void this.ctx.resume();
    this.tocar();
  }

  private irA(t: number, naFrente = false) {
    this.naFrente = naFrente;
    this.audio.currentTime = t;
    this.acertouEm = performance.now();
  }

  private tocar() {
    this.audio.play().catch((erro: unknown) => {
      // `AbortError` é a nossa própria pausa; o resto é recusa ou falha
      if ((erro as DOMException).name === 'AbortError') return;
      this.liberada = false;
      this.aoFalhar();
    });
  }

  seguir(relogio: () => number, limite: number, subida: number) {
    const t = relogio();
    const { audio } = this;
    this.abastecer(t);
    // sem toque ainda o navegador recusaria, e a recusa apaga o pedido: espera-se por ele
    if (!this.liberada || this.espera !== undefined) return;
    const adiante = audio.currentTime - t;
    if (this.naFrente && adiante > 0.05) {
      // o trecho chegou antes do filme: para aqui, e o filme é que a alcança
      if (!audio.paused && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) audio.pause();
      return;
    }
    if (audio.paused) {
      if (this.naFrente && adiante > -DESVIO_AUDIVEL_S) this.tocar();
      else if (!(t >= audio.duration)) this.comecar(t);
      return;
    }
    const pronta = !audio.seeking && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    const fora = Math.abs(adiante) > (this.soa ? limite : DESVIO_AUDIVEL_S);
    if (pronta && !fora) {
      if (!this.soa) {
        this.soa = true;
        this.rumo(1, subida);
      }
      return;
    }
    // secou: quando voltar, volta do ponto velho, e esse resto não se ouve
    if (!pronta && this.soa) {
      this.soa = false;
      this.rumo(0, 0);
    }
    if (!fora) return;
    // correr atrás do relógio sem o trecho na mão joga fora o que já vinha a
    // caminho, e a faixa nunca o alcança: espera-se o download passar por `t`
    const desde = performance.now() - this.acertouEm;
    if (!this.soa && temAte(audio.buffered, t) - t < TEM_DE_SOBRA_S) {
      // rede justa: vai mais adiante, com folga maior que a espera que não bastou
      if (desde > DESISTIR_DO_TRECHO_MS) this.irA(Math.min(t + desde / 1000 + 1, audio.duration || t), !this.pedacos);
      return;
    }
    if (desde < (this.soa ? ENTRE_ACERTOS_MS : ENTRE_ACERTOS_MUDA_MS)) return;
    if (this.soa) this.baixar(PASSAGEM_S, () => this.irA(relogio()));
    else this.irA(t);
  }

  calar(descida: number) {
    this.naFrente = false;
    if (this.audio.paused || this.parando) return;
    this.baixar(descida, () => {
      this.parando = false;
      this.audio.pause();
    });
    this.parando = true;
  }

  private baixar(descida: number, depois: () => void) {
    window.clearTimeout(this.espera);
    this.soa = false;
    this.rumo(0, descida);
    this.espera = window.setTimeout(() => {
      this.espera = undefined;
      depois();
    }, descida * 1000);
  }

  private rumo(valor: number, segundos: number) {
    const { gain } = this.volume;
    const agora = this.ctx.currentTime;
    gain.cancelScheduledValues(agora);
    gain.setValueAtTime(gain.value, agora);
    gain.linearRampToValueAtTime(valor, agora + segundos);
  }
}

/**
 * O iPhone (Safari 16.4+) cala o Web Audio com a chave de silencioso; um filme
 * toca mesmo assim, como o vídeo de qualquer página. Devolve o que desfaz.
 */
export function tocarComoVideo(): () => void {
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!sessao) return () => {};
  const antes = sessao.type;
  sessao.type = 'playback';
  return () => {
    // trocado por outro motivo no meio, o tipo é de quem trocou
    if (sessao.type === 'playback') sessao.type = antes;
  };
}

/**
 * O SOM de um filme narrado (`Filme.som`): a voz-guia e a música, cada uma numa
 * faixa que SEGUE o relógio dele, nunca o contrário. Nascem ligadas (pedido do
 * dono, 28/12) e esperam o primeiro toque; só tocam a 1× e nunca mudam de
 * velocidade. `doFilme` é o som do filme em cena; ausente, tudo se cala.
 */
export function useSomDoFilme(directorRef: RefObject<Director | null>, doFilme: SomDoFilme | undefined) {
  const [vozPedida, setVoz] = useState(true);
  const [musicaPedida, setMusica] = useState(true);
  /** as faixas de cada filme já aberto: o toque que as liberou no iPhone vale por faixa */
  const mesas = useRef<{ ctx: AudioContext; de: Map<SomDoFilme, { voz: Faixa; comVoz: Faixa; inteira: Faixa }> } | null>(null);
  /** desfaz a sessão de filme; só existe enquanto o filme tem som */
  const soltarSessao = useRef<(() => void) | null>(null);
  const pedido = useRef({ voz: vozPedida, musica: musicaPedida });
  const tocando = vozPedida || musicaPedida ? doFilme : undefined;

  const pedir = useCallback((voz: boolean, musica: boolean) => {
    pedido.current = { voz, musica };
    setVoz(voz);
    setMusica(musica);
  }, []);

  const abrirMesa = useCallback(
    (som: SomDoFilme) => {
      soltarSessao.current ??= tocarComoVideo();
      mesas.current ??= { ctx: new AudioContext(), de: new Map() };
      const { ctx, de } = mesas.current;
      const pronta = de.get(som);
      if (pronta) return pronta;
      const semVoz = () => pedir(false, pedido.current.musica);
      const semMusica = () => pedir(pedido.current.voz, false);
      const nova = {
        voz: new Faixa(ctx, som.voz, semVoz),
        comVoz: new Faixa(ctx, som.musicaComVoz, semMusica),
        inteira: new Faixa(ctx, som.musicaInteira, semMusica),
      };
      de.set(som, nova);
      return nova;
    },
    [pedir]
  );

  /** dentro de um toque: o do cartaz, o de Iniciar ou o de Retomar, a barra de espaço, os botões */
  const liberar = useCallback(
    (som: SomDoFilme | undefined) => {
      const { voz, musica } = pedido.current;
      if (!som || (!voz && !musica)) return;
      const m = abrirMesa(som);
      const t = directorRef.current?.instanteDoSom ?? 0;
      if (voz) m.voz.liberar(t);
      if (musica) (voz ? m.comVoz : m.inteira).liberar(t);
    },
    [directorRef, abrirMesa]
  );

  const alternar = useCallback(
    (qual: 'voz' | 'musica') => {
      pedir(pedido.current.voz !== (qual === 'voz'), pedido.current.musica !== (qual === 'musica'));
      liberar(doFilme);
    },
    [pedir, liberar, doFilme]
  );

  useEffect(() => {
    if (!tocando) return;
    const m = abrirMesa(tocando);
    const relogio = () => directorRef.current?.instanteDoSom ?? 0;
    const calarTudo = () => Object.values(m).forEach((f) => f.calar(PASSAGEM_S));
    const dono = directorRef.current;
    if (dono) {
      dono.somDaAbertura = (t) => {
        const { voz, musica } = pedido.current;
        const vem = [voz && m.voz, musica && (voz ? m.comVoz : m.inteira)].filter((f) => f && f.porVir(t)) as Faixa[];
        return { porVir: vem.length > 0, passos: vem.reduce((soma, f) => soma + f.passos, 0) };
      };
    }
    let quadro = 0;
    let anterior = relogio();
    let emAnterior = performance.now();
    let firmeDesde = Infinity;
    let andouEm = 0;
    const passo = (agora: number) => {
      quadro = requestAnimationFrame(passo);
      const director = directorRef.current;
      if (!director) return;
      const t = director.instanteDoSom;
      const em = performance.now();
      const andou = t - anterior;
      // o engasgo não é salto: o filme andou o que o relógio de parede andou, e o som também
      const saltou = andou - (em - emAnterior) / 1000;
      anterior = t;
      emAnterior = em;
      if (andou < 0 || saltou > SALTO_S) firmeDesde = Infinity;
      else if (andou > 0) {
        andouEm = agora;
        if (firmeDesde === Infinity) firmeDesde = agora;
      }
      if (agora - andouEm > FIRME_MS) firmeDesde = Infinity;
      const { voz, musica } = pedido.current;
      const [entra, sai] = voz ? [m.comVoz, m.inteira] : [m.inteira, m.comVoz];
      if (voz) m.voz.abastecer(t);
      if (musica) entra.abastecer(t);
      if (agora - firmeDesde < FIRME_MS || firmeDesde === Infinity || director.playbackRate !== 1) {
        calarTudo();
        return;
      }
      if (voz) m.voz.seguir(relogio, falando(tocando.falas, t) ? DESVIO_AUDIVEL_S : DESVIO_NO_SILENCIO_S, PASSAGEM_S);
      else m.voz.calar(PASSAGEM_S);
      if (musica) entra.seguir(relogio, DESVIO_AUDIVEL_S, sai.soa ? TROCA_S : PASSAGEM_S);
      else entra.calar(PASSAGEM_S);
      // a música que sai só baixa quando a outra já soa
      if (!musica || entra.soa) sai.calar(TROCA_S);
    };
    quadro = requestAnimationFrame(passo);
    // aba escondida: o relógio do filme para com os quadros, e o som também
    const aoEsconder = () => document.hidden && calarTudo();
    document.addEventListener('visibilitychange', aoEsconder);
    // o filme aberto por link não teve toque nenhum: o primeiro que vier libera
    const aoTocar = () => {
      // Esc e afins não contam como gesto: pedir o som neles só traria a recusa
      if (navigator.userActivation?.isActive !== false) liberar(tocando);
    };
    window.addEventListener('click', aoTocar, true);
    window.addEventListener('keydown', aoTocar, true);
    return () => {
      if (dono) dono.somDaAbertura = null;
      cancelAnimationFrame(quadro);
      document.removeEventListener('visibilitychange', aoEsconder);
      window.removeEventListener('click', aoTocar, true);
      window.removeEventListener('keydown', aoTocar, true);
      calarTudo();
      soltarSessao.current?.();
      soltarSessao.current = null;
    };
  }, [tocando, directorRef, abrirMesa, liberar]);

  return { voz: !!doFilme && vozPedida, musica: !!doFilme && musicaPedida, alternar, liberar };
}
