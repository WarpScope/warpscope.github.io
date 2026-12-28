// Serve: chão — o Voltar do navegador leva ao lugar anterior da visita e nunca
// prende: do primeiro lugar, sai do app
// ============================================================
// O runner é `node`, sem DOM: React, janela e histórico de mentira; o hook é
// o de verdade. `desenhar` é um render: os efeitos cuja lista mudou rodam.
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Vaga = { valor?: unknown; lista?: readonly unknown[]; limpa?: (() => void) | void };
let vagas: Vaga[] = [];
let vez = 0;
let depois: (() => void)[] = [];
vi.mock('react', () => ({
  useRef: (inicial: unknown) => (vagas[vez++] ??= { valor: { current: inicial } }).valor,
  useEffectEvent: (f: (...a: unknown[]) => unknown) => {
    const vaga = (vagas[vez++] ??= {});
    const caixa = (vaga.valor ??= { f }) as { f: typeof f; chama?: typeof f };
    caixa.f = f;
    return (caixa.chama ??= (...a) => caixa.f(...a));
  },
  useEffect: (efeito: () => (() => void) | void, lista: readonly unknown[]) => {
    const vaga = (vagas[vez++] ??= {});
    if (vaga.lista && lista.every((v, i) => Object.is(v, vaga.lista?.[i]))) return;
    vaga.lista = lista;
    depois.push(() => {
      vaga.limpa?.();
      vaga.limpa = efeito();
    });
  },
}));

const { useHistorico: historico } = await import('./useHistorico');

/** o histórico da aba: a apresentação e, dela, a entrada do app */
let pilha: string[];
let onde: number;
let ouvintes: Record<string, ((e: unknown) => void)[]>;
let veu: boolean;
const barra = () => new URL(pilha[onde], 'http://x');

/** o app de mentira: um lugar por chave, a câmera é o `d` */
let lugar: string | null;
let camera: number;
let luz: string;
const visitas: string[] = [];
const desenhar = () => {
  vez = 0;
  depois = [];
  historico({
    chave: lugar,
    urlDoLugar: () => {
      const url = new URL(barra());
      url.search = `?foco=${lugar}&d=${camera}${luz}`;
      return url;
    },
    voltarPara: (search) => {
      visitas.push(search);
      const q = new URLSearchParams(search);
      lugar = q.get('foco');
      camera = Number(q.get('d'));
    },
  });
  for (const f of depois) f();
};
const gesto = (tipo = 'pointerdown') => ouvintes[tipo]?.forEach((f) => f({ type: tipo }));
const irPara = (alvo: string, d = 1) => {
  gesto();
  lugar = alvo;
  camera = d;
  desenhar();
};
const voltar = () => {
  onde--;
  ouvintes.popstate?.forEach((f) => f({}));
  desenhar();
};
const montar = (search: string) => {
  pilha = ['/sobre/', `/${search}`];
  onde = 1;
  desenhar();
};

beforeEach(() => {
  vi.useFakeTimers();
  vagas = [];
  ouvintes = {};
  veu = false;
  lugar = 'terra';
  camera = 1;
  luz = '';
  visitas.length = 0;
  const ouvir = {
    addEventListener: (t: string, f: (e: unknown) => void) => (ouvintes[t] ??= []).push(f),
    removeEventListener: () => {},
  };
  vi.stubGlobal('window', {
    ...ouvir,
    get location() {
      return barra();
    },
    history: {
      replaceState: (_: unknown, __: string, url: string) => (pilha[onde] = url),
      pushState: (_: unknown, __: string, url: string) => {
        pilha = [...pilha.slice(0, ++onde), url];
      },
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  });
  vi.stubGlobal('document', { ...ouvir, querySelector: () => (veu ? {} : null) });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useHistorico', () => {
  it('cada destino é uma entrada, e voltar reencontra a câmera de antes', () => {
    montar('?entrada=terra');
    camera = 7;
    irPara('marte', 3);
    vi.advanceTimersByTime(700);
    irPara('venus', 2);
    vi.advanceTimersByTime(700);
    expect(pilha).toEqual(['/sobre/', '/?foco=terra&d=7', '/?foco=marte&d=3', '/?foco=venus&d=2']);
    voltar();
    voltar();
    expect([lugar, camera]).toEqual(['terra', 7]);
    // chegar pelo Voltar não cria entrada nova: o próximo Voltar sai do app
    vi.advanceTimersByTime(5000);
    expect([pilha.length, onde]).toEqual([4, 1]);
  });

  it('sem gesto o endereço de chegada fica como veio', () => {
    montar('?foco=marte&d=5&zzz=1');
    camera = 9;
    vi.advanceTimersByTime(10_000);
    lugar = 'filme';
    desenhar();
    vi.advanceTimersByTime(10_000);
    expect(pilha).toEqual(['/sobre/', '/?foco=marte&d=5&zzz=1']);
  });

  it('dois cliques seguidos são um destino só, e o endereço acompanha a câmera', () => {
    montar('?entrada=terra');
    irPara('marte-orbita');
    vi.advanceTimersByTime(300);
    irPara('marte-corpo');
    vi.advanceTimersByTime(700);
    expect(pilha).toHaveLength(3);
    camera = 4;
    vi.advanceTimersByTime(2000);
    expect(pilha[2]).toBe('/?foco=marte-corpo&d=4');
  });

  it('o que muda sozinho depois do gesto corrige a entrada, não cria outra', () => {
    montar('?entrada=terra');
    gesto();
    vi.advanceTimersByTime(4000);
    lugar = 'fim-do-filme';
    desenhar();
    vi.advanceTimersByTime(700);
    expect(pilha).toEqual(['/sobre/', '/?foco=fim-do-filme&d=1']);
  });

  it('a preferência trocada depois não volta com o lugar', () => {
    montar('?entrada=terra');
    irPara('marte');
    vi.advanceTimersByTime(700);
    luz = '&luz=real';
    vi.advanceTimersByTime(2000);
    voltar();
    expect(visitas).toEqual(['?foco=terra&d=1&luz=real']);
  });

  it('espera o véu do Atlas e então vai ao lugar mais recente', () => {
    montar('?entrada=terra');
    irPara('marte');
    vi.advanceTimersByTime(700);
    irPara('venus');
    vi.advanceTimersByTime(700);
    veu = true;
    voltar();
    voltar();
    expect(visitas).toEqual([]);
    veu = false;
    vi.advanceTimersByTime(150);
    expect(visitas).toEqual(['?foco=terra&d=1']);
  });

  it('?shot= é foto: não mexe no histórico', () => {
    montar('?foco=terra&shot=1');
    irPara('marte');
    vi.advanceTimersByTime(5000);
    expect(pilha).toEqual(['/sobre/', '/?foco=terra&shot=1']);
  });
});
