import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Director } from '../three/director';
import urlDaVoz from '../assets/voz/guia-luz-en.m4a';
import falas from '../assets/voz/legendas-luz.json';
import urlDaMusicaComVoz from '../assets/musica/luz-com-voz.m4a';
import urlDaMusicaInteira from '../assets/musica/luz-inteira.m4a';

/** salto do relógio do filme (busca, capítulo): o som cala e só volta com o relógio firme */
const SALTO_S = 0.5;
const FIRME_MS = 150;
/** desvio aceito quando o acerto se ouviria (música, alguém falando) e no silêncio entre as falas */
const DESVIO_AUDIVEL_S = 0.25;
const DESVIO_NO_SILENCIO_S = 0.06;
/** baixar e subir em volta de parada e acerto, e a troca de uma música pela outra */
const PASSAGEM_S = 0.1;
const TROCA_S = 0.3;

const falando = (t: number) => falas.some(([de, ate]) => t > Number(de) - 0.15 && t < Number(ate) + 0.2);

/** Uma faixa do tamanho do filme. O volume é do Web Audio porque o iPhone ignora `audio.volume`. */
class Faixa {
  /** já subiu (ou está subindo) ao volume cheio */
  soa = false;
  private readonly audio: HTMLAudioElement;
  private readonly volume: GainNode;
  private readonly ctx: AudioContext;
  private readonly aoFalhar: () => void;
  private espera: number | undefined;
  private parando = false;
  private acertouEm = 0;

  constructor(ctx: AudioContext, url: string, aoFalhar: () => void) {
    this.ctx = ctx;
    this.aoFalhar = aoFalhar;
    this.audio = new Audio(url);
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    ctx.createMediaElementSource(this.audio).connect(this.volume).connect(ctx.destination);
  }

  /** parte muda; quem a faz soar é o `seguir`, com o relógio do filme andando */
  comecar(t: number) {
    window.clearTimeout(this.espera);
    this.espera = undefined;
    this.parando = false;
    this.soa = false;
    this.rumo(0, 0);
    this.audio.currentTime = t;
    this.acertouEm = performance.now();
    void this.ctx.resume();
    this.audio.play().catch((erro: unknown) => {
      // `AbortError` é a nossa própria pausa; o resto é recusa ou falha
      if ((erro as DOMException).name !== 'AbortError') this.aoFalhar();
    });
  }

  seguir(relogio: () => number, limite: number, subida: number) {
    const t = relogio();
    const { audio } = this;
    if (this.espera !== undefined) return;
    if (audio.paused) {
      if (!(t >= audio.duration)) this.comecar(t);
      return;
    }
    if (audio.seeking || audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
    const fora = Math.abs(audio.currentTime - t) > (this.soa ? limite : DESVIO_AUDIVEL_S);
    if (fora && performance.now() - this.acertouEm > 1000) {
      this.baixar(PASSAGEM_S, () => {
        audio.currentTime = relogio();
        this.acertouEm = performance.now();
      });
    } else if (!fora && !this.soa) {
      this.soa = true;
      this.rumo(1, subida);
    }
  }

  calar(descida: number) {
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
 * O SOM do filme `luz` (ensaio): a voz-guia e a música, cada uma numa faixa
 * que SEGUE o relógio dele, nunca o contrário. Só existem depois de pedidas
 * (os botões ou `?voz=guia`), só tocam a 1× e nunca mudam de velocidade. A
 * música tem duas versões: a que abre espaço para as falas e a inteira.
 */
export function useSomDoFilme(directorRef: RefObject<Director | null>, disponivel: boolean) {
  const [vozPedida, setVoz] = useState(
    () => new URLSearchParams(window.location.search).get('voz') === 'guia'
  );
  const [musicaPedida, setMusica] = useState(false);
  const mesa = useRef<{ voz: Faixa; comVoz: Faixa; inteira: Faixa } | null>(null);
  const pedido = useRef({ voz: vozPedida, musica: musicaPedida });
  const ligado = disponivel && (vozPedida || musicaPedida);

  const pedir = useCallback((voz: boolean, musica: boolean) => {
    pedido.current = { voz, musica };
    setVoz(voz);
    setMusica(musica);
  }, []);

  const abrirMesa = useCallback(() => {
    if (mesa.current) return mesa.current;
    const ctx = new AudioContext();
    const semVoz = () => pedir(false, pedido.current.musica);
    const semMusica = () => pedir(pedido.current.voz, false);
    return (mesa.current = {
      voz: new Faixa(ctx, urlDaVoz, semVoz),
      comVoz: new Faixa(ctx, urlDaMusicaComVoz, semMusica),
      inteira: new Faixa(ctx, urlDaMusicaInteira, semMusica),
    });
  }, [pedir]);

  const alternar = useCallback(
    (qual: 'voz' | 'musica') => {
      const voz = pedido.current.voz !== (qual === 'voz');
      const musica = pedido.current.musica !== (qual === 'musica');
      pedir(voz, musica);
      const m = abrirMesa();
      const t = directorRef.current?.currentTime ?? 0;
      // dentro do clique: é o gesto que o navegador exige, e o iPhone o exige por faixa
      if (qual === 'voz' && voz) m.voz.comecar(t);
      if (musica) (voz ? m.comVoz : m.inteira).comecar(t);
    },
    [directorRef, abrirMesa, pedir]
  );

  useEffect(() => {
    if (!ligado) return;
    const m = abrirMesa();
    const relogio = () => directorRef.current?.currentTime ?? 0;
    const calarTudo = () => Object.values(m).forEach((f) => f.calar(PASSAGEM_S));
    let quadro = 0;
    let anterior = relogio();
    let firmeDesde = Infinity;
    let andouEm = 0;
    const passo = (agora: number) => {
      quadro = requestAnimationFrame(passo);
      const director = directorRef.current;
      if (!director) return;
      const t = director.currentTime;
      const andou = t - anterior;
      anterior = t;
      if (andou < 0 || andou > SALTO_S) firmeDesde = Infinity;
      else if (andou > 0) {
        andouEm = agora;
        if (firmeDesde === Infinity) firmeDesde = agora;
      }
      if (agora - andouEm > FIRME_MS) firmeDesde = Infinity;
      if (agora - firmeDesde < FIRME_MS || firmeDesde === Infinity || director.playbackRate !== 1) {
        calarTudo();
        return;
      }
      const { voz, musica } = pedido.current;
      if (voz) m.voz.seguir(relogio, falando(t) ? DESVIO_AUDIVEL_S : DESVIO_NO_SILENCIO_S, PASSAGEM_S);
      else m.voz.calar(PASSAGEM_S);
      const [entra, sai] = voz ? [m.comVoz, m.inteira] : [m.inteira, m.comVoz];
      if (musica) entra.seguir(relogio, DESVIO_AUDIVEL_S, sai.soa ? TROCA_S : PASSAGEM_S);
      else entra.calar(PASSAGEM_S);
      // a música que sai só baixa quando a outra já soa
      if (!musica || entra.soa) sai.calar(TROCA_S);
    };
    quadro = requestAnimationFrame(passo);
    // aba escondida: o relógio do filme para com os quadros, e o som também
    const aoEsconder = () => document.hidden && calarTudo();
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      cancelAnimationFrame(quadro);
      document.removeEventListener('visibilitychange', aoEsconder);
      calarTudo();
    };
  }, [ligado, directorRef, abrirMesa]);

  return { voz: disponivel && vozPedida, musica: disponivel && musicaPedida, alternar };
}
