import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Faixa, tocarComoVideo } from './useSomDoFilme';

let audio: ReturnType<typeof falso>;
let volume: number;
let ctx: AudioContext;

function falso() {
  const a = {
    paused: true,
    seeking: false,
    readyState: 0,
    duration: 299,
    error: null as unknown,
    src: '',
    preload: '',
    idas: [] as number[],
    trecho: null as [number, number] | null,
    em: 0,
    get currentTime() {
      return a.em;
    },
    set currentTime(t: number) {
      a.em = t;
      a.idas.push(t);
    },
    get buffered() {
      return { length: a.trecho ? 1 : 0, start: () => a.trecho![0], end: () => a.trecho![1] };
    },
    play: vi.fn(() => {
      a.paused = false;
      return Promise.resolve();
    }),
    pause: () => (a.paused = true),
  };
  return a;
}

beforeEach(() => {
  vi.useFakeTimers();
  audio = falso();
  volume = 0;
  vi.stubGlobal('window', { setTimeout, clearTimeout });
  vi.stubGlobal('HTMLMediaElement', { HAVE_FUTURE_DATA: 3 });
  vi.stubGlobal('Audio', function () {
    return audio;
  });
  const no = { connect: (d: unknown) => d };
  ctx = {
    currentTime: 0,
    state: 'suspended',
    resume: vi.fn(() => Promise.resolve()),
    createGain: () => ({
      ...no,
      gain: {
        value: 0,
        cancelScheduledValues() {},
        setValueAtTime() {},
        linearRampToValueAtTime: (v: number) => (volume = v),
      },
    }),
    createMediaElementSource: () => no,
  } as unknown as AudioContext;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** já liberada por um toque, com o filme em 5 s */
const nova = () => {
  const f = new Faixa(ctx, 'musica.m4a', () => {});
  f.liberar(5);
  return f;
};
const andar = (f: Faixa, t: number) => {
  f.seguir(() => t, 0.25, 0.1);
  vi.advanceTimersByTime(400);
};

describe('a faixa que segue o filme', () => {
  it('com a rede lenta, espera o download alcançar o filme e só então vai a ele, uma vez', () => {
    const f = nova();
    andar(f, 5);
    audio.trecho = [5, 7];
    audio.readyState = 3;
    for (const t of [8, 8.4, 8.8]) andar(f, t);
    expect(audio.idas).toEqual([5]);
    expect(volume).toBe(0);
    audio.trecho = [5, 12];
    andar(f, 9.2);
    andar(f, 9.2);
    expect(audio.idas).toEqual([5, 9.2]);
    expect(volume).toBe(1);
  });

  it('se o trecho não chega, vai esperar o filme mais adiante', () => {
    const f = nova();
    andar(f, 5);
    vi.advanceTimersByTime(2600);
    andar(f, 8);
    const alvo = audio.idas[1];
    expect(alvo).toBeGreaterThan(11);
    audio.readyState = 4;
    andar(f, 10);
    expect(audio.paused).toBe(true);
    andar(f, alvo);
    expect(audio.paused).toBe(false);
    andar(f, alvo);
    expect(audio.idas).toHaveLength(2);
    expect(volume).toBe(1);
  });

  it('se o som seca no meio, cala: ao voltar, o resto velho não se ouve', () => {
    const f = nova();
    andar(f, 5);
    audio.readyState = 3;
    andar(f, 5);
    expect(volume).toBe(1);
    audio.readyState = 2;
    andar(f, 5.4);
    expect(volume).toBe(0);
  });

  it('sem toque, adianta o download e não tenta tocar: a recusa do navegador desligaria o som', () => {
    const f = new Faixa(ctx, 'musica.m4a', () => {});
    andar(f, 5);
    andar(f, 5.4);
    expect(audio.src).toBe('musica.m4a');
    expect(audio.play).not.toHaveBeenCalled();
    f.liberar(5.8);
    audio.readyState = 3;
    andar(f, 5.8);
    expect(volume).toBe(1);
  });

  it('não baixa nada antes de ser pedida', () => {
    const f = new Faixa(ctx, 'musica.m4a', () => {});
    expect(audio.src).toBe('');
    f.abastecer(0);
    expect(audio.src).toBe('musica.m4a');
  });

  it('o toque libera a faixa muda, e só uma vez', () => {
    const f = new Faixa(ctx, 'musica.m4a', () => {});
    f.liberar(0);
    f.liberar(0);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(volume).toBe(0);
  });

  it('recarrega o arquivo quando a rede caiu no meio', () => {
    const f = nova();
    andar(f, 5);
    audio.error = {};
    audio.src = '';
    vi.advanceTimersByTime(2500);
    f.abastecer(6);
    expect(audio.src).toBe('musica.m4a');
  });
});

describe('a sessão de vídeo do iPhone', () => {
  it('dura o filme: ao sair volta a que estava, e ao retomar entra de novo', () => {
    const audioSession = { type: 'auto' };
    vi.stubGlobal('navigator', { audioSession });
    for (let vez = 0; vez < 2; vez++) {
      const soltar = tocarComoVideo();
      expect(audioSession.type).toBe('playback');
      soltar();
      expect(audioSession.type).toBe('auto');
    }
  });

  it('se outro trocou o tipo no meio do filme, a saída não desfaz a troca', () => {
    const audioSession = { type: 'auto' };
    vi.stubGlobal('navigator', { audioSession });
    const soltar = tocarComoVideo();
    audioSession.type = 'play-and-record';
    soltar();
    expect(audioSession.type).toBe('play-and-record');
  });
});
