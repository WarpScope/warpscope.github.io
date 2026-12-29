import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ancestral, chaveDoLadrilho, direcaoDe, GRADE_GIBS_4326, janelaNoAncestral, janelaNoGlobo, limitesDoLadrilho,
  OrcamentoLRU, selecionarLadrilhos, type VistaDosLadrilhos,
} from '../../../lib/atlas/gradeDeLadrilhos';
import { LadrilhosDoCorpo } from './ladrilhosDoCorpo';
import { VezDaImagem } from './texturas';

const VISTA_PERTO: VistaDosLadrilhos = {
  posicao: [1.01, 0, 0], eixo: [-1, 0, 0], meioAngulo: 0.5, pxPorRadiano: 1800,
};
const VISTA_AMPLA: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [1.09, 0, 0] };
const VISTA_ESTREITA: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [1.1, 0, 0], meioAngulo: 0.1 };
const VISTA_NIVEL_6: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [1.39, 0, 0], meioAngulo: 0.06 };
const VISTA_NIVEL_5: VistaDosLadrilhos = { ...VISTA_NIVEL_6, posicao: [1.6, 0, 0] };
const VISTA_DISTANTE: VistaDosLadrilhos = {
  posicao: [3, 0, 0], eixo: [-1, 0, 0], meioAngulo: 0.06, pxPorRadiano: 1800,
};
const SOL_DIA = new THREE.Vector3(1, 0, 0);
const SOL_NOITE = new THREE.Vector3(-1, 0, 0);
const GLSL = 'void main() {}';
const resolvidas: Bancada[] = [];

class BitmapFalso {
  readonly url: string;
  fechado = false;
  constructor(url = '') { this.url = url; }
  close() { this.fechado = true; }
}

interface Bancada {
  sut: LadrilhosDoCorpo;
  superficie: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  texturaDoGlobo: THREE.Texture;
  noiteDoGlobo: THREE.Texture;
  chamadas: { url: string; signal: AbortSignal }[];
  falhar: boolean;
  agora: { valor: number };
  uploads: THREE.Texture[];
  vez: VezDaImagem;
  buscar: (url: string, init: RequestInit) => Promise<Response>;
  bitmaps: BitmapFalso[];
  /** o índice da altura: as chaves dos ladrilhos com terra (vazio, nenhuma altura se pede) */
  comTerra: Set<string>;
}

function bancada(
  largura: number,
  faixa: 'cinema' | 'padrao' | 'telefone' = 'cinema',
  buscarOverride?: Bancada['buscar'],
  decodificarOverride?: (blob: Blob, opcoes: ImageBitmapOptions) => Promise<ImageBitmap>,
  /** a cor e a noite de outro servidor, como as da NASA na Terra */
  externo = false,
  /** o renderer, para os testes do aquecimento (sem `compile`, as malhas aparecem logo) */
  quemSobe: ConstructorParameters<typeof LadrilhosDoCorpo>[0]['quemSobe'] = { initTexture: () => {} },
  /** a noite troca a imagem inteira de uma vez, como na Terra */
  junto = false,
): Bancada {
  const cena = new THREE.Group();
  const texturaDoGlobo = new THREE.Texture();
  texturaDoGlobo.userData.largura = largura;
  const noiteDoGlobo = new THREE.Texture();
  noiteDoGlobo.userData.largura = 4096;
  const material = new THREE.ShaderMaterial({
    uniforms: { uMapaDia: { value: texturaDoGlobo }, uMapaNoite: { value: noiteDoGlobo } },
  });
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(1), material);
  cena.add(superficie);
  const chamadas: Bancada['chamadas'] = [];
  const uploads: THREE.Texture[] = [];
  const agora = { valor: 0 };
  const b: Bancada = {
    sut: undefined as unknown as LadrilhosDoCorpo,
    superficie,
    texturaDoGlobo,
    noiteDoGlobo,
    chamadas,
    falhar: false,
    agora,
    uploads,
    vez: new VezDaImagem(),
    bitmaps: [],
    comTerra: new Set(),
    buscar: buscarOverride ?? (async (url, init) => {
      chamadas.push({ url, signal: init.signal as AbortSignal });
      if (b.falhar) throw new Error('rede indisponível');
      return { ok: true, status: 200, blob: async () => ({ url } as unknown as Blob) } as Response;
    }),
  };
  b.sut = new LadrilhosDoCorpo({
    grade: GRADE_GIBS_4326,
    faixa,
    canais: [
      {
        nome: 'cor', url: chaveDoLadrilho, mapaDoGlobo: 'uMapaDia', sampler: 'uMapaLadrilho',
        janela: 'uJanelaDaCor', peso: 'uPesoDaCor', passo: 'uPassoDoGloboNoLadrilho', externo,
      },
      {
        nome: 'noite', url: (l) => `noite/${chaveDoLadrilho(l)}`, mapaDoGlobo: 'uMapaNoite', externo, junto,
        sampler: 'uMapaNoiteDoLadrilho', janela: 'uJanelaDaNoite', peso: 'uPesoDaNoite',
        querPedir: (cosseno, raio) => cosseno < 0.105 + Math.sin(raio),
      },
      {
        nome: 'altura', url: (l) => `altura/${chaveDoLadrilho(l)}`, nivelMaximo: 6,
        existe: (l) => b.comTerra.has(chaveDoLadrilho(l)), dado: true,
        sampler: 'uMapaAlturaDoLadrilho', janela: 'uJanelaDaAltura', peso: 'uPesoDaAltura',
      },
    ],
    superficie,
    material,
    vertexShader: GLSL,
    fragmentShader: GLSL,
    vez: b.vez,
    quemSobe: { ...quemSobe, initTexture: (t) => uploads.push(t) },
    buscar: b.buscar,
    decodificar: decodificarOverride ?? (async (blob) => {
      const bitmap = new BitmapFalso((blob as unknown as { url: string }).url);
      b.bitmaps.push(bitmap);
      return bitmap as unknown as ImageBitmap;
    }),
    agora: () => agora.valor,
  });
  resolvidas.push(b);
  return b;
}

function atualizar(b: Bancada, vista: VistaDosLadrilhos | null, quadro: number, sol = SOL_DIA) {
  b.sut.atualizar(vista, quadro, sol);
}

async function assentar() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

afterEach(() => {
  for (const b of resolvidas.splice(0)) b.sut.descartar();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('ladrilhos sob demanda do corpo', () => {
  it('preserva a esfera de longe e pede o detalhe conforme a largura da imagem inteira', () => {
    const distante = bancada(8192);
    atualizar(distante, VISTA_DISTANTE, 1);
    expect(distante.chamadas).toHaveLength(0);
    expect(distante.superficie.visible).toBe(true);
    const antiga = bancada(4096);
    atualizar(antiga, VISTA_DISTANTE, 1);
    expect(antiga.chamadas.length).toBeGreaterThan(0);
    expect(antiga.chamadas[0]!.url.startsWith('4/')).toBe(true);

    const alta = bancada(8192);
    atualizar(alta, null, 1);
    expect(alta.chamadas).toHaveLength(0);
    atualizar(alta, VISTA_NIVEL_5, 2);
    expect(alta.superficie.visible).toBe(false);
    expect(alta.chamadas.length).toBeGreaterThan(0);
    expect(alta.chamadas[0]!.url.startsWith('5/')).toBe(true);
  });

  it('pede só as folhas de nível sete dos dois canais quando nenhuma textura está pronta', () => {
    const b = bancada(4096);
    const { ladrilhos } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    expect(ladrilhos).toHaveLength(4);
    expect(ladrilhos.every((l) => l.nivel === 7)).toBe(true);
    const chaves = ladrilhos.map(chaveDoLadrilho);
    atualizar(b, VISTA_PERTO, 1, SOL_NOITE);
    expect(b.chamadas.map(({ url }) => url)).toEqual([
      ...chaves.map((chave) => `noite/${chave}`), ...chaves,
    ]);
  });

  it('partilha os uniforms do globo com todas as malhas e limpa os samplers quando invisíveis', () => {
    const b = bancada(8192);
    const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    atualizar(b, VISTA_PERTO, 1);
    for (const malha of malhas) {
      expect(malha.material.uniforms.uMapaDia).toBe(b.superficie.material.uniforms.uMapaDia);
      expect(malha.material.uniforms.uMapaNoite).toBe(b.superficie.material.uniforms.uMapaNoite);
    }
    atualizar(b, null, 2);
    for (const malha of malhas) {
      expect(malha.material.uniforms.uMapaLadrilho!.value).toBeNull();
      expect(malha.material.uniforms.uMapaNoiteDoLadrilho!.value).toBeNull();
    }
    expect(b.superficie.material.uniforms.uMapaDia!.value).toBe(b.texturaDoGlobo);
  });

  it('compila o programa das malhas ao criá-las, num alvo amarrado, e devolve o alvo anterior', () => {
    const anterior = new THREE.WebGLRenderTarget(1, 1);
    let amarrado: THREE.WebGLRenderTarget | null = anterior;
    const compilados: [THREE.Object3D, THREE.WebGLRenderTarget | null][] = [];
    const superficie = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.ShaderMaterial());
    new THREE.Group().add(superficie);
    const sut = new LadrilhosDoCorpo({
      grade: GRADE_GIBS_4326, faixa: 'cinema', canais: [], superficie, material: superficie.material,
      vertexShader: GLSL, fragmentShader: GLSL, vez: new VezDaImagem(),
      quemSobe: {
        initTexture: () => {},
        getRenderTarget: () => amarrado,
        setRenderTarget: (alvo) => { amarrado = alvo as THREE.WebGLRenderTarget | null; },
        compile: (objeto) => { compilados.push([objeto, amarrado]); return new Set(); },
        properties: { get: () => ({}) } as unknown as THREE.WebGLRenderer['properties'],
      },
      buscar: () => Promise.reject(new Error('sem rede')),
      decodificar: () => Promise.reject(new Error('sem bitmap')),
    });
    const malhas = superficie.parent!.children.slice(1);
    expect(compilados).toHaveLength(1);
    expect(compilados[0]![0]).toBe(malhas[0]);
    expect(compilados[0]![1]).not.toBe(anterior);
    expect(compilados[0]![1]).not.toBeNull();
    expect(amarrado).toBe(anterior);
    sut.definirFaixa('telefone');
    expect(compilados).toHaveLength(2);
    sut.descartar();
    sut.definirFaixa('padrao');
    expect(compilados).toHaveLength(2);
  });

  it('pede os ladrilhos atrás do som do filme, e na frente dos outros corpos no foco do Atlas', () => {
    for (const [noFoco, prioridade] of [[false, 'low'], [true, 'auto']] as const) {
      const buscar = vi.fn<Bancada['buscar']>(() => new Promise(() => {}));
      const b = bancada(8192, 'cinema', buscar);
      b.sut.noFoco = noFoco;
      atualizar(b, VISTA_PERTO, 1);
      expect(new Set(buscar.mock.calls.map(([, init]) => init.priority))).toEqual(new Set([prioridade]));
    }
  });

  it('o corpo que perde o foco solta a linha na hora, e no filme o pedido tem a carência de 30 quadros', () => {
    for (const noFoco of [false, true]) {
      const sinais: AbortSignal[] = [];
      const b = bancada(8192, 'cinema', (_url, init) => { sinais.push(init.signal!); return new Promise(() => {}); });
      b.sut.noFoco = noFoco;
      atualizar(b, VISTA_PERTO, 1);
      expect(sinais.length).toBeGreaterThan(0);
      b.sut.noFoco = false;
      atualizar(b, null, 2);
      expect(sinais.every((s) => s.aborted)).toBe(noFoco);
      atualizar(b, null, 31);
      expect(sinais.every((s) => s.aborted)).toBe(true);
    }
  });

  it('mostra as malhas só com o programa ligado, sem segurar os pedidos, e ignora a espera de outra faixa', async () => {
    vi.useFakeTimers();
    const compilados: THREE.Material[] = [];
    const ligados = new Set<THREE.Material>();
    const b = bancada(8192, 'cinema', undefined, undefined, false, {
      initTexture: () => {},
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      compile: (objeto) => {
        const material = (objeto as THREE.Mesh).material as THREE.Material;
        compilados.push(material);
        return new Set([material]);
      },
      properties: {
        get: (m: THREE.Material) => ({ currentProgram: { isReady: () => ligados.has(m) } }),
      } as unknown as THREE.WebGLRenderer['properties'],
    });
    const malhasVisiveis = () => b.superficie.parent!.children.slice(1).some((m) => m.visible);
    atualizar(b, VISTA_PERTO, 1);
    expect(b.chamadas.length).toBeGreaterThan(0);
    expect(malhasVisiveis()).toBe(false);
    expect(b.superficie.visible).toBe(true);
    expect(b.sut.assentados).toBe(false);

    b.sut.definirFaixa('telefone');
    ligados.add(compilados[0]!);
    await vi.advanceTimersByTimeAsync(20);
    atualizar(b, VISTA_PERTO, 2);
    expect(malhasVisiveis()).toBe(false);
    expect(b.superficie.visible).toBe(true);

    ligados.add(compilados[1]!);
    await vi.advanceTimersByTimeAsync(20);
    atualizar(b, VISTA_PERTO, 3);
    expect(malhasVisiveis()).toBe(true);
    expect(b.superficie.visible).toBe(false);
  });

  it('com a tela apagada pede só os ladrilhos da vista, sem a base nem o anel, e o que chega aparece inteiro', async () => {
    const telaDe = (b: Bancada) => new Set(b.chamadas.map(({ url }) => url));
    const vista = new Set(selecionarLadrilhos(GRADE_GIBS_4326, VISTA_AMPLA, { maxLadrilhos: 160, relevoMaximo: 0.0014 })
      .ladrilhos.map((l) => `noite/${chaveDoLadrilho(l)}`));
    for (const apagada of [false, true]) {
      const b = bancada(8192, 'cinema', undefined, undefined, false, undefined, true);
      b.sut.telaApagada = apagada;
      // o Sol do outro lado: a noite, que troca em leva, é o canal da frente
      for (let quadro = 1; quadro <= 3; quadro++) b.sut.atualizar(VISTA_AMPLA, quadro, SOL_NOITE);
      expect([...telaDe(b)].every((url) => vista.has(url))).toBe(apagada);
      if (!apagada) continue;
      let quadro = 4;
      while (!b.sut.assentados && quadro < 400) {
        await assentar();
        b.sut.atualizar(VISTA_AMPLA, quadro++, SOL_NOITE);
      }
      // o relógio não andou: nenhuma fusão a esperar
      expect(b.sut.assentados).toBe(true);
      const foraDaVista = () => [...telaDe(b)].some((url) => !vista.has(url) && !vista.has(`noite/${url}`));
      b.sut.atualizar(VISTA_AMPLA, quadro++, SOL_NOITE);
      expect(foraDaVista()).toBe(false);
      b.sut.telaApagada = false;
      b.sut.atualizar(VISTA_AMPLA, quadro++, SOL_NOITE);
      expect(foraDaVista()).toBe(true);
    }
  });

  it('com a tela apagada o ladrilho que falhou uma vez ainda se espera; o que falhou de vez, não', async () => {
    let ruim: string | undefined;
    const b = bancada(8192, 'cinema', async (url) => {
      ruim ??= url;
      return { ok: url !== ruim, status: url === ruim ? 503 : 200, blob: async () => ({ url } as unknown as Blob) } as Response;
    });
    b.sut.telaApagada = true;
    let quadro = 1;
    const andar = async () => {
      for (let i = 0; i < 60; i++) {
        atualizar(b, VISTA_PERTO, quadro++);
        await assentar();
      }
    };
    await andar();
    expect(b.sut.assentados).toBe(false);
    b.agora.valor = 5_000;
    await andar();
    expect(b.sut.assentados).toBe(true);
  });

  it('o corpo que para no meio cai no prazo; o que vem devagar, não', async () => {
    const passo = async (b: Bancada, t: number, quadro: number) => {
      b.agora.valor = t;
      atualizar(b, VISTA_PERTO, quadro);
      for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
    };
    for (const paraEm of [Infinity, 30_000]) {
      const sinais: AbortSignal[] = [];
      const canos: ReadableStreamDefaultController<Uint8Array>[] = [];
      const b = bancada(8192, 'cinema', async (_url, init) => {
        sinais.push(init.signal!);
        return new Response(new ReadableStream<Uint8Array>({ start: (c) => { canos.push(c); } }));
      });
      let quadro = 1;
      for (let t = 0; t <= 90_000; t += 10_000) {
        if (t <= paraEm) for (const c of canos) c.enqueue(new Uint8Array(1));
        await passo(b, t, quadro++);
      }
      expect(sinais[0]!.aborted).toBe(paraEm !== Infinity);
      expect(b.sut.passos).toBeGreaterThan(0);
    }
  });

  it('só pede cor com o Sol alto sobre a vista', async () => {
    const b = bancada(8192);
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_PERTO, quadro);
      await assentar();
    }
    expect(b.chamadas.length).toBeGreaterThan(0);
    expect(b.chamadas.every(({ url }) => !url.startsWith('noite/'))).toBe(true);
  });

  it('pede a noite em toda a seleção antes de pedir a cor quando o Sol está do outro lado', async () => {
    const b = bancada(8192);
    const { ladrilhos } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_AMPLA, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_AMPLA, quadro, SOL_NOITE);
      await assentar();
    }
    const chaves = ladrilhos.map(chaveDoLadrilho);
    expect(b.chamadas.map(({ url }) => url).slice(0, 2 * chaves.length)).toEqual([
      ...chaves.map((chave) => `noite/${chave}`), ...chaves,
    ]);
  });

  it('reserva até doze buscas e sobe no máximo quatro texturas por quadro, cedendo ao quadro em que a vez subiu', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_AMPLA, 1, SOL_NOITE);
    expect(b.chamadas).toHaveLength(12);
    await assentar();
    b.vez.ligar({ initTexture: () => {} });
    await b.vez.vez();
    void b.vez.subir(new THREE.Texture());
    b.vez.aoQuadro();
    atualizar(b, VISTA_AMPLA, 2, SOL_NOITE);
    expect(b.uploads).toHaveLength(0);
    expect(b.chamadas).toHaveLength(12);
    b.vez.aoQuadro();
    b.vez.liberar();
    for (let quadro = 3; quadro <= 10; quadro++) {
      const antes = b.uploads.length;
      atualizar(b, VISTA_AMPLA, quadro, SOL_NOITE);
      expect(b.uploads.length - antes).toBeLessThanOrEqual(4);
      expect(b.chamadas.length - b.uploads.length).toBeLessThanOrEqual(12);
      await assentar();
    }
    const urls = b.uploads.map((t) => (t.image as BitmapFalso).url);
    expect(urls.some((url) => url.startsWith('noite/'))).toBe(true);
    expect(urls.some((url) => !url.startsWith('noite/'))).toBe(true);
  });

  describe('a leva das luzes da noite', () => {
    /** a rede na mão: cada resposta só sai com `responder` */
    function naMao() {
      const esperando = new Map<string, (ok: boolean) => void>();
      const pedidas: string[] = [];
      const b = bancada(8192, 'cinema', (url) => {
        pedidas.push(url);
        return new Promise((ok, recusar) => esperando.set(url, (bem) => bem
          ? ok({ ok: true, status: 200, blob: async () => ({ url }) } as unknown as Response)
          : recusar(new TypeError('sem rede'))));
      }, undefined, false, undefined, true);
      let quadro = 0;
      const andar = async (ms = 0, n = 6, vista = VISTA_PERTO) => {
        b.agora.valor += ms;
        for (let i = 0; i < n; i++) {
          atualizar(b, vista, ++quadro, SOL_NOITE);
          await assentar();
        }
      };
      const responder = (url: string, bem = true) => {
        esperando.get(url)!(bem);
        esperando.delete(url);
      };
      const pesos = () => b.sut['malhas'].filter((m) => m.visible).map((m) => m.material.uniforms.uPesoDaNoite!.value as number);
      return { b, andar, responder, pedidas, pesos, esperando };
    }

    it('pede só a base, fica na imagem inteira até a última chegar e funde tudo junto; a folha depois troca direto', async () => {
      const { b, andar, responder, pedidas, pesos } = naMao();
      await andar();
      const base = [...pedidas];
      expect(base.length).toBeGreaterThan(1);
      expect(base.every((u) => u.startsWith('noite/5/'))).toBe(true);
      for (const u of base.slice(1)) responder(u);
      await andar(100);
      expect(pedidas).toEqual(base);
      expect(b.sut.levaPorVir).toBe(true);
      expect(new Set(pesos())).toEqual(new Set([0]));
      responder(base[0]!);
      await andar();
      await andar(300, 1);
      expect(new Set(pesos())).toEqual(new Set([0.5]));
      await andar(300, 1);
      expect(new Set(pesos())).toEqual(new Set([1]));
      expect(b.sut.levaPorVir).toBe(false);
      const folha = pedidas.find((u) => u.startsWith('noite/7/'))!;
      responder(folha);
      await andar();
      expect(b.uploads.length).toBe(base.length + 1);
      expect(new Set(pesos())).toEqual(new Set([1]));
    });

    it('a que falha não segura as outras; a presa segura só enquanto a base anda', async () => {
      const { b, andar, responder, pedidas, pesos } = naMao();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      await andar();
      const [presa, ...outras] = [...pedidas];
      for (const u of outras) responder(u, u !== outras[0]);
      await andar();
      await andar(3900, 1);
      expect(b.sut.levaPorVir).toBe(true);
      expect(Math.max(...pesos())).toBe(0);
      await andar(100, 1);
      await andar(600, 1);
      expect(Math.max(...pesos())).toBe(1);
      expect(b.sut.levaPorVir).toBe(false);
      expect(presa).toBeDefined();
    });

    it('sem resposta nenhuma vence no teto, e um salto para outra vista recomeça a conta', async () => {
      const { b, andar } = naMao();
      await andar();
      await andar(14_900, 1);
      expect(b.sut.levaPorVir).toBe(true);
      const outra: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [0, 0, 1.01], eixo: [0, 0, -1] };
      await andar(200, 1, outra);
      expect(b.sut.levaPorVir).toBe(true);
      await andar(15_000, 1, outra);
      expect(b.sut.levaPorVir).toBe(false);
    });
  });

  it('troca de material sem pedir nada de novo: as malhas de antes desenham até vestir, com as mesmas texturas', async () => {
    const b = bancada(4096);
    for (let q = 1; q < 60; q++) {
      atualizar(b, VISTA_ESTREITA, q);
      await assentar();
    }
    const antes = b.sut['malhas'].filter((m) => m.visible);
    const mapas = antes.map((m) => m.material.uniforms.uMapaLadrilho!.value);
    const pedidos = b.chamadas.length;
    const novo = b.superficie.material.clone();
    novo.uniforms = { ...b.superficie.material.uniforms, uArNovo: { value: 1 } };
    expect(b.sut.vestirRoupa()).toBe(false);
    b.sut.prepararRoupa(novo, GLSL);
    atualizar(b, VISTA_ESTREITA, 60);
    expect(b.sut['malhas'].filter((m) => m.visible)).toEqual(antes);
    expect(b.sut.vestirRoupa()).toBe(true);
    atualizar(b, VISTA_ESTREITA, 61);
    const depois = b.sut['malhas'].filter((m) => m.visible);
    expect(depois.map((m) => m.material.uniforms.uMapaLadrilho!.value)).toEqual(mapas);
    expect(depois.every((m) => m.material.uniforms.uArNovo!.value === 1)).toBe(true);
    expect(antes.every((m) => m.parent === null)).toBe(true);
    expect(b.chamadas.length).toBe(pedidos);
  });

  it('a troca que funde deixa a roupa de antes por cima, no mesmo ladrilho, até a troca acabar', async () => {
    const b = bancada(4096);
    for (let q = 1; q < 60; q++) {
      atualizar(b, VISTA_ESTREITA, q);
      await assentar();
    }
    b.sut.prepararRoupa(b.superficie.material.clone(), 'NOVO', true);
    expect(b.sut.vestirRoupa()).toBe(true);
    b.sut.fundirRoupa(0.25);
    atualizar(b, VISTA_ESTREITA, 60);
    const [novas, saem] = [b.sut['malhas'], [...b.sut['saindo']]];
    expect(saem).toHaveLength(novas.length);
    expect(novas.some((m) => m.visible)).toBe(true);
    saem.forEach((m, i) => {
      expect(m.visible).toBe(novas[i]!.visible);
      expect(m.material.uniforms.uMapaLadrilho).toBe(novas[i]!.material.uniforms.uMapaLadrilho);
      expect([m.material.fragmentShader, m.material.blendAlpha, m.material.depthWrite]).toEqual([GLSL, 0.75, false]);
    });
    b.sut.fundirRoupa(1);
    expect(saem.every((m) => m.parent === null)).toBe(true);
    expect(b.sut['saindo']).toHaveLength(0);
  });

  it('usa a janela e o passo da folha mais grossa durante a descida até a fina chegar', async () => {
    const folhas = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, { maxLadrilhos: 160, relevoMaximo: 0.0014 }).ladrilhos;
    const folha = folhas[0]!;
    expect(folha.nivel).toBe(7);
    const raiz = ancestral(folha, 5);
    const meio = ancestral(folha, 6);
    const chaveRaiz = chaveDoLadrilho(raiz);
    const chaveMeio = chaveDoLadrilho(meio);
    const chaveFolha = chaveDoLadrilho(folha);
    const b = bancada(8192);
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const { uJanelaDaCor, uMapaLadrilho, uPassoDoGloboNoLadrilho } = malha.material.uniforms;
    const janelaDaCor = () => (uJanelaDaCor!.value as THREE.Vector4).toArray();
    const urlDaTextura = () => (uMapaLadrilho!.value.image as BitmapFalso).url;
    atualizar(b, VISTA_NIVEL_5, 1);
    expect(uMapaLadrilho!.value).toBe(b.texturaDoGlobo);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(0);
    await assentar();
    atualizar(b, VISTA_NIVEL_5, 2);

    atualizar(b, VISTA_NIVEL_6, 3);
    expect(urlDaTextura()).toBe(chaveRaiz);
    const janelaRaiz = janelaNoAncestral(meio, raiz);
    expect(janelaDaCor()).toEqual([
      janelaRaiz.desvioU, janelaRaiz.desvioV, janelaRaiz.escalaU, janelaRaiz.escalaV,
    ]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(2.5 / 512);
    await assentar();
    atualizar(b, VISTA_NIVEL_6, 4);

    atualizar(b, VISTA_PERTO, 5);
    expect(urlDaTextura()).toBe(chaveMeio);
    const janelaMeio = janelaNoAncestral(folha, meio);
    expect(janelaDaCor()).toEqual([
      janelaMeio.desvioU, janelaMeio.desvioV, janelaMeio.escalaU, janelaMeio.escalaV,
    ]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(5 / 512);
    await assentar();
    atualizar(b, VISTA_PERTO, 6);
    expect(urlDaTextura()).toBe(chaveFolha);
    expect(janelaDaCor()).toEqual([0, 0, 1, 1]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(10 / 512);

    let quadro = 6;
    const globoMenor = new THREE.Texture();
    globoMenor.userData.largura = 4096;
    b.superficie.material.uniforms.uMapaDia!.value = globoMenor;
    atualizar(b, VISTA_PERTO, ++quadro);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(20 / 512);

    const { desvioU, desvioV, escalaU, escalaV } = janelaNoGlobo(GRADE_GIBS_4326, folha);
    for (const largura of [0, undefined]) {
      globoMenor.userData.largura = largura;
      atualizar(b, VISTA_PERTO, ++quadro);
      expect(uMapaLadrilho!.value).toBe(globoMenor);
      expect(uPassoDoGloboNoLadrilho!.value).toBe(0);
      expect(janelaDaCor()).toEqual([desvioU, desvioV, escalaU, escalaV]);
    }
  });

  it('funde em 0,2 s o trecho que sai da imagem inteira e troca direto do ladrilho grosso para o fino', async () => {
    const folha = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, { maxLadrilhos: 160, relevoMaximo: 0.0014 }).ladrilhos[0]!;
    const b = bancada(8192);
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const { uMapaLadrilho, uPesoDaCor } = malha.material.uniforms;
    const url = () => (uMapaLadrilho!.value.image as BitmapFalso | undefined)?.url;
    b.agora.valor = 1000;
    atualizar(b, VISTA_NIVEL_5, 1);
    expect(uPesoDaCor!.value).toBe(0);
    await assentar();
    atualizar(b, VISTA_NIVEL_5, 2);
    expect(url()?.startsWith('5/')).toBe(true);
    const rampa = [];
    for (const [quadro, ms] of [[2, 0], [3, 100], [4, 200], [5, 5000]] as const) {
      b.agora.valor = 1000 + ms;
      atualizar(b, VISTA_NIVEL_5, quadro);
      rampa.push(uPesoDaCor!.value);
    }
    expect(rampa).toEqual([0, 0.5, 1, 1]);

    atualizar(b, VISTA_NIVEL_6, 6);
    await assentar();
    atualizar(b, VISTA_NIVEL_6, 7);
    expect(url()).toBe(chaveDoLadrilho(ancestral(folha, 6)));
    expect(uPesoDaCor!.value).toBe(1);
  });

  it('pede a altura só do índice, no nível seis para a folha de sete, sobe como dado e o chão sobe em 0,2 s', async () => {
    const folhas = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, { maxLadrilhos: 160, relevoMaximo: 0.0014 }).ladrilhos;
    const comTerra = ancestral(folhas[0]!, 6);
    const b = bancada(8192);
    b.comTerra.add(chaveDoLadrilho(comTerra));
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_PERTO, quadro);
      await assentar();
    }
    expect(b.chamadas.map(({ url }) => url).filter((url) => url.startsWith('altura/')))
      .toEqual([`altura/${chaveDoLadrilho(comTerra)}`]);
    const dado = b.uploads.find((t) => (t.image as BitmapFalso).url.startsWith('altura/'))!;
    expect([dado.format, dado.type, dado.colorSpace, dado.generateMipmaps, dado.minFilter, dado.magFilter])
      .toEqual([THREE.RGFormat, THREE.UnsignedByteType, THREE.NoColorSpace, false, THREE.LinearFilter, THREE.LinearFilter]);

    const malhas = b.superficie.parent!.children.slice(1, 1 + folhas.length) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    const pesos = [];
    for (const [quadro, ms] of [[11, 0], [12, 100], [13, 200]] as const) {
      b.agora.valor = ms;
      atualizar(b, VISTA_PERTO, quadro);
      pesos.push(malhas[0]!.material.uniforms.uPesoDaAltura!.value);
    }
    expect(pesos).toEqual([0, 0.5, 1]);
    const janela = janelaNoAncestral(folhas[0]!, comTerra);
    expect((malhas[0]!.material.uniforms.uJanelaDaAltura!.value as THREE.Vector4).toArray())
      .toEqual([janela.desvioU, janela.desvioV, janela.escalaU, janela.escalaV]);
    expect(malhas[0]!.material.uniforms.uMapaAlturaDoLadrilho!.value).toBe(dado);
    // Fora do índice é mar a 0 m: sem textura e peso 0, o chão no raio 1.
    for (const malha of malhas.slice(1)) {
      expect(malha.material.uniforms.uMapaAlturaDoLadrilho!.value).toBeNull();
      expect(malha.material.uniforms.uPesoDaAltura!.value).toBe(0);
    }
  });

  it('com a fonte só até o nível cinco, a folha de sete pede e desenha o ancestral de cinco', async () => {
    const folhas = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, { maxLadrilhos: 160, relevoMaximo: 0.0014 }).ladrilhos;
    const cinco = ancestral(folhas[0]!, 5);
    const b = bancada(8192);
    b.comTerra.add(chaveDoLadrilho(cinco));
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_PERTO, quadro);
      await assentar();
    }
    expect(b.chamadas.map(({ url }) => url).filter((url) => url.startsWith('altura/')))
      .toEqual([`altura/${chaveDoLadrilho(cinco)}`]);
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    expect((malha.material.uniforms.uMapaAlturaDoLadrilho!.value.image as BitmapFalso).url)
      .toBe(`altura/${chaveDoLadrilho(cinco)}`);
  });

  describe('pré-busca do anel fora da tela', () => {
    const naTela = (vista: VistaDosLadrilhos) => new Set(selecionarLadrilhos(GRADE_GIBS_4326, vista, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    }).ladrilhos.map(chaveDoLadrilho));

    it('o anel usa as vagas que a tela deixa com ela em voo, e a tela nova toma do anel só as que faltam', async () => {
      const b = bancada(8192);
      const vista: VistaDosLadrilhos = { ...VISTA_ESTREITA, posicao: [1.3, 0, 0] };
      const tela = naTela(vista);
      atualizar(b, vista, 1);
      expect(b.chamadas.slice(0, tela.size).map(({ url }) => url).every((url) => tela.has(url))).toBe(true);
      const anel = b.chamadas.slice(tela.size);
      expect(anel.length).toBe(12 - tela.size);
      expect(anel.every(({ url }) => !tela.has(url))).toBe(true);

      const giro = 0.6;
      const outra: VistaDosLadrilhos = {
        ...vista, posicao: [1.3 * Math.cos(giro), 0, 1.3 * Math.sin(giro)], eixo: [-Math.cos(giro), 0, -Math.sin(giro)],
      };
      const telaNova = naTela(outra);
      atualizar(b, outra, 2);
      const novas = b.chamadas.slice(12);
      expect(new Set(novas.map(({ url }) => url))).toEqual(telaNova);
      expect(anel.filter(({ signal }) => signal.aborted)).toHaveLength(novas.length);
      expect(anel.some(({ signal }) => !signal.aborted)).toBe(true);
    });

    it('usa só vagas ociosas, sem despejar nada, e não acende malha fora da tela', async () => {
      const b = bancada(8192, 'telefone');
      const vista: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [1.5, 0, 0], meioAngulo: 0.15 };
      const tela = naTela(vista);
      const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
      const sut = b.sut as unknown as { prontas: Map<string, THREE.Texture>; pedidos: Map<string, unknown> };
      for (let quadro = 1; quadro <= 40; quadro++) {
        atualizar(b, vista, quadro);
        expect(sut.prontas.size + sut.pedidos.size).toBeLessThanOrEqual(72 - 16);
        await assentar();
      }
      expect(sut.prontas.size).toBeGreaterThan(tela.size);
      expect(b.uploads.every((t) => sut.prontas.get(`cor/${(t.image as BitmapFalso).url}`) === t)).toBe(true);
      const visiveis = malhas.filter((m) => m.visible);
      expect(visiveis).toHaveLength(tela.size);
      for (const malha of visiveis) {
        expect(tela.has((malha.material.uniforms.uMapaLadrilho!.value.image as BitmapFalso).url)).toBe(true);
      }
    });
  });

  it('desenha a noite com a janela do globo, do ancestral pronto e do próprio ladrilho', async () => {
    const { ladrilhos: [folha] } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    const raiz = ancestral(folha!, 4);
    const urlDaRaiz = `noite/${chaveDoLadrilho(raiz)}`;
    const urlDaFolha = `noite/${chaveDoLadrilho(folha!)}`;
    const b = bancada(4096);
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const { uMapaNoiteDoLadrilho, uJanelaDaNoite } = malha.material.uniforms;
    const janela = () => (uJanelaDaNoite!.value as THREE.Vector4).toArray();
    atualizar(b, VISTA_DISTANTE, 1, SOL_NOITE);
    expect(uMapaNoiteDoLadrilho!.value).toBe(b.noiteDoGlobo);
    const { ladrilhos: [grossa] } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_DISTANTE, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    const { desvioU, desvioV, escalaU, escalaV } = janelaNoGlobo(GRADE_GIBS_4326, grossa!);
    expect(janela()).toEqual([desvioU, desvioV, escalaU, escalaV]);
    await assentar();
    atualizar(b, VISTA_DISTANTE, 2, SOL_NOITE);
    atualizar(b, VISTA_PERTO, 3, SOL_NOITE);
    expect((uMapaNoiteDoLadrilho!.value.image as BitmapFalso).url).toBe(urlDaRaiz);
    const janelaRaiz = janelaNoAncestral(folha!, raiz);
    expect(janela()).toEqual([janelaRaiz.desvioU, janelaRaiz.desvioV, janelaRaiz.escalaU, janelaRaiz.escalaV]);
    await assentar();
    atualizar(b, VISTA_PERTO, 4, SOL_NOITE);
    atualizar(b, VISTA_PERTO, 5, SOL_DIA);
    expect((uMapaNoiteDoLadrilho!.value.image as BitmapFalso).url).toBe(urlDaFolha);
    expect(janela()).toEqual([0, 0, 1, 1]);
  });

  it('pede a folha com o centro a mais de 6° de Sol e a borda já no escuro', async () => {
    const { ladrilhos: [folha] } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_DISTANTE, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    expect(folha!.nivel).toBe(4);
    const { oeste, leste, norte, sul } = limitesDoLadrilho(GRADE_GIBS_4326, folha!);
    const lon = (oeste + leste) / 2;
    const lat = (norte + sul) / 2;
    const sol = new THREE.Vector3(...direcaoDe(lon + 83, 0));
    expect(sol.dot(new THREE.Vector3(...direcaoDe(lon, lat)))).toBeGreaterThan(Math.sin(THREE.MathUtils.degToRad(6)));
    expect(sol.dot(new THREE.Vector3(...direcaoDe(oeste, lat)))).toBeLessThan(0);
    const b = bancada(4096);
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_DISTANTE, quadro, sol);
      await assentar();
    }
    expect(b.chamadas.map(({ url }) => url)).toContain(`noite/${chaveDoLadrilho(folha!)}`);
  });

  it.each([
    { larguraCor: 8192, larguraNoite: 4096, niveisCor: [5], niveisNoite: [4, 5] },
    { larguraCor: 4096, larguraNoite: 8192, niveisCor: [4, 5], niveisNoite: [5] },
  ])(
    'tira o nível mínimo das larguras da cor ($larguraCor) e da noite ($larguraNoite) separadamente',
    async ({ larguraCor, larguraNoite, niveisCor, niveisNoite }) => {
      const b = bancada(larguraCor);
      b.noiteDoGlobo.userData.largura = larguraNoite;
      const vista: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [1.8, 0, 0] };
      for (let quadro = 1; quadro <= 50; quadro++) {
        atualizar(b, vista, quadro, SOL_NOITE);
        await assentar();
      }
      const cor = new Set<number>();
      const noite = new Set<number>();
      for (const { url } of b.chamadas) {
        const partes = url.split('/');
        if (partes[0] === 'noite') noite.add(Number(partes[1]));
        else cor.add(Number(partes[0]));
      }
      expect(cor).toEqual(new Set(niveisCor));
      expect(noite).toEqual(new Set(niveisNoite));
    },
  );

  it('tenta a mesma resposta depois de cinco segundos e silencia a chave na segunda falha', async () => {
    const { ladrilhos } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    const chave = chaveDoLadrilho(ladrilhos[0]!);
    const buscar = vi.fn(async (url: string) => {
      if (url === chave) throw new Error('ladrilho indisponível');
      return { ok: true, blob: async () => new Blob() } as Response;
    });
    const b = bancada(8192, 'cinema', buscar);
    const tentativas = () => buscar.mock.calls.filter(([url]) => url === chave);
    atualizar(b, VISTA_PERTO, 1);
    await assentar();
    b.agora.valor = 4999;
    atualizar(b, VISTA_PERTO, 2);
    await assentar();
    expect(tentativas()).toHaveLength(1);
    b.agora.valor = 5000;
    atualizar(b, VISTA_PERTO, 3);
    await assentar();
    expect(tentativas()).toHaveLength(2);
    b.agora.valor = 100_000;
    atualizar(b, VISTA_PERTO, 4);
    await assentar();
    expect(tentativas()).toHaveLength(2);
  });

  it('pausa sessenta segundos depois de oito falhas consecutivas', async () => {
    const b = bancada(8192);
    b.falhar = true;
    atualizar(b, VISTA_AMPLA, 1);
    await assentar();
    atualizar(b, VISTA_AMPLA, 2);
    await assentar();
    expect(b.chamadas.length).toBeGreaterThanOrEqual(8);
    const total = b.chamadas.length;
    b.agora.valor = 59_999;
    atualizar(b, VISTA_AMPLA, 3);
    expect(b.chamadas).toHaveLength(total);
    b.agora.valor = 60_000;
    atualizar(b, VISTA_AMPLA, 4);
    expect(b.chamadas.length).toBeGreaterThan(total);
  });

  describe('fonte externa lenta ou fora do ar', () => {
    const VISTA_LARGA: VistaDosLadrilhos = {
      posicao: [1.05, 0, 0], eixo: [-Math.cos(0.3), 0, Math.sin(0.3)], meioAngulo: 1.25, pxPorRadiano: 1500,
    };
    const eAltura = (url: string) => url.startsWith('altura/');
    /** a cor e a noite externas respondem como `externa` manda; a altura, do site, responde na hora */
    function comExterna(externa: () => Promise<Response>) {
      const chamadas: Bancada['chamadas'] = [];
      const b = bancada(8192, 'cinema', async (url, init) => {
        chamadas.push({ url, signal: init.signal as AbortSignal });
        if (!eAltura(url)) return externa();
        return { ok: true, status: 200, blob: async () => ({ url } as unknown as Blob) } as Response;
      }, undefined, true);
      b.comTerra = { has: () => true } as unknown as Set<string>;
      const externas = () => chamadas.filter(({ url }) => !eAltura(url));
      const alturas = () => chamadas.filter(({ url }) => eAltura(url));
      return { b, externas, alturas };
    }

    it('a externa leva no máximo oito vagas: as outras quatro ficam para o site', () => {
      const { b, externas, alturas } = comExterna(() => new Promise<Response>(() => {}));
      atualizar(b, VISTA_LARGA, 1);
      expect(externas()).toHaveLength(8);
      expect(alturas()).toHaveLength(4);
    });

    it('pedido externo sem resposta no prazo devolve a vaga e o site segue servido', async () => {
      const { b, externas, alturas } = comExterna(() => new Promise<Response>(() => {}));
      atualizar(b, VISTA_LARGA, 1);
      const presas = externas();
      let quadro = 1;
      for (const ms of [5000, 10_000, 14_999]) {
        b.agora.valor = ms;
        atualizar(b, VISTA_LARGA, ++quadro);
        await assentar();
      }
      expect(presas.some(({ signal }) => signal.aborted)).toBe(false);
      const alturasAntes = alturas().length;
      b.agora.valor = 15_000;
      atualizar(b, VISTA_LARGA, ++quadro);
      expect(presas.every(({ signal }) => signal.aborted)).toBe(true);
      // as oito vagas voltam; oito estouros são oito falhas, e a externa entra na pausa
      const pedidos = (b.sut as unknown as { pedidos: Map<string, unknown> }).pedidos;
      expect([...pedidos.keys()].filter((chave) => !chave.startsWith('altura/'))).toEqual([]);
      expect(externas()).toHaveLength(presas.length);
      await assentar();
      atualizar(b, VISTA_LARGA, ++quadro);
      expect(alturas().length).toBeGreaterThan(alturasAntes);
      expect(b.uploads.some((t) => eAltura((t.image as BitmapFalso).url))).toBe(true);
    });

    it('oito falhas da externa pausam só a externa: a altura do site continua chegando', async () => {
      const { b, externas, alturas } = comExterna(() => Promise.reject(new Error('NASA fora do ar')));
      atualizar(b, VISTA_LARGA, 1);
      await assentar();
      expect(externas()).toHaveLength(8);
      const alturasAntes = alturas().length;
      for (let quadro = 2; quadro <= 10; quadro++) {
        b.agora.valor = quadro * 5000;
        atualizar(b, VISTA_LARGA, quadro);
        await assentar();
      }
      expect(externas()).toHaveLength(8);
      expect(alturas().length).toBeGreaterThan(alturasAntes);
      b.agora.valor = 60_000;
      atualizar(b, VISTA_LARGA, 11);
      expect(externas().length).toBeGreaterThan(8);
    });
  });

  it('aborta buscas que saíram da vista por trinta quadros e fecha bitmap tardio', async () => {
    const chamadas: Bancada['chamadas'] = [];
    const buscar = async (url: string, init: RequestInit) => {
      chamadas.push({ url, signal: init.signal as AbortSignal });
      return { ok: true, blob: async () => new Blob() } as Response;
    };
    let liberar!: (bitmap: ImageBitmap) => void;
    const decodificar = () => new Promise<ImageBitmap>((resolve) => { liberar = resolve; });
    const pendente = bancada(8192, 'cinema', buscar, decodificar);
    atualizar(pendente, VISTA_AMPLA, 1);
    await assentar();
    expect(chamadas).toHaveLength(12);
    for (let quadro = 2; quadro <= 30; quadro++) atualizar(pendente, null, quadro);
    expect(chamadas.every((c) => !c.signal.aborted)).toBe(true);
    atualizar(pendente, null, 31);
    expect(chamadas.every((c) => c.signal.aborted)).toBe(true);
    const atrasado = new BitmapFalso();
    liberar(atrasado as unknown as ImageBitmap);
    await assentar();
    expect(atrasado.fechado).toBe(true);
  });

  it('descartar aborta pedidos, fecha bitmaps entregues e libera texturas prontas dos dois canais', async () => {
    const b = bancada(8192);
    const eNoite = (t: THREE.Texture) => (t.image as BitmapFalso).url.startsWith('noite/');
    for (let quadro = 1; quadro <= 10 && !b.uploads.some((t) => !eNoite(t)); quadro++) {
      atualizar(b, VISTA_AMPLA, quadro, SOL_NOITE);
      await assentar();
    }
    const noite = b.uploads.find(eNoite)!;
    const cor = b.uploads.find((t) => !eNoite(t))!;
    const disposeNoite = vi.spyOn(noite, 'dispose');
    const disposeCor = vi.spyOn(cor, 'dispose');
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const disposeGeometria = vi.spyOn(malha.geometry, 'dispose');
    const disposeMaterial = vi.spyOn(malha.material, 'dispose');
    const pendentes = b.bitmaps.filter((bitmap) => !bitmap.fechado);
    expect(pendentes.length).toBeGreaterThan(0);
    const sinais = b.chamadas.filter(({ url }) => pendentes.some((bitmap) => bitmap.url === url));
    b.sut.descartar();
    expect(disposeNoite).toHaveBeenCalledOnce();
    expect(disposeCor).toHaveBeenCalledOnce();
    expect(disposeGeometria).toHaveBeenCalledOnce();
    expect(disposeMaterial).toHaveBeenCalledOnce();
    expect(sinais).toHaveLength(pendentes.length);
    expect(sinais.every((c) => c.signal.aborted)).toBe(true);
    expect(b.superficie.parent!.children).toEqual([b.superficie]);
    expect(pendentes.every((bitmap) => bitmap.fechado)).toBe(true);
  });

  it('para de pedir numa vista parada com os 96 MiB do telefone em uso, mesmo depois de cinco segundos', async () => {
    const b = bancada(8192, 'telefone');
    const vista: VistaDosLadrilhos = {
      posicao: [1.05, 0, 0], eixo: [-Math.cos(0.3), 0, Math.sin(0.3)], meioAngulo: 1.25, pxPorRadiano: 1500,
    };
    for (let quadro = 1; quadro <= 50; quadro++) {
      atualizar(b, vista, quadro, SOL_NOITE);
      await assentar();
    }
    const naPlaca = new Set<THREE.Texture>();
    const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    expect(malhas.filter((m) => m.visible)).toHaveLength(40);
    for (const malha of malhas.filter((m) => m.visible)) {
      const { uMapaLadrilho, uMapaNoiteDoLadrilho } = malha.material.uniforms;
      for (const uniforme of [uMapaLadrilho, uMapaNoiteDoLadrilho]) {
        if (b.uploads.includes(uniforme!.value)) naPlaca.add(uniforme!.value);
      }
    }
    expect(naPlaca.size).toBe(72);
    const total = b.chamadas.length;
    for (let quadro = 51; quadro <= 150; quadro++) {
      b.agora.valor += 100;
      atualizar(b, vista, quadro, SOL_NOITE);
      await assentar();
    }
    expect(b.chamadas).toHaveLength(total);
  });

  it('com alturas em uso no telefone, as vagas contam bytes: a altura não toma a vaga inteira de uma cor', async () => {
    const b = bancada(8192, 'telefone');
    b.comTerra = { has: () => true } as unknown as Set<string>;
    const vista: VistaDosLadrilhos = {
      posicao: [1.05, 0, 0], eixo: [-Math.cos(0.3), 0, Math.sin(0.3)], meioAngulo: 1.25, pxPorRadiano: 1500,
    };
    for (let quadro = 1; quadro <= 50; quadro++) {
      atualizar(b, vista, quadro, SOL_NOITE);
      await assentar();
    }
    const cores = new Set<THREE.Texture>();
    const alturas = new Set<THREE.Texture>();
    const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    for (const malha of malhas.filter((m) => m.visible)) {
      const { uMapaLadrilho, uMapaNoiteDoLadrilho, uMapaAlturaDoLadrilho } = malha.material.uniforms;
      for (const uniforme of [uMapaLadrilho, uMapaNoiteDoLadrilho]) {
        if (b.uploads.includes(uniforme!.value)) cores.add(uniforme!.value);
      }
      if (b.uploads.includes(uMapaAlturaDoLadrilho!.value)) alturas.add(uMapaAlturaDoLadrilho!.value);
    }
    // 72 vagas de 1,33 MiB: contada como vaga inteira, cada altura tiraria uma cor
    expect(alturas.size).toBeGreaterThan(1);
    expect(cores.size).toBeGreaterThan(72 - alturas.size);
  });

  it('no telefone, a altura das malhas ao Sol é pedida antes da cor das malhas todas no escuro', async () => {
    const b = bancada(8192, 'telefone');
    b.comTerra = { has: () => true } as unknown as Set<string>;
    const vista: VistaDosLadrilhos = {
      posicao: [1.05, 0, 0], eixo: [-Math.cos(0.3), 0, Math.sin(0.3)], meioAngulo: 1.25, pxPorRadiano: 1500,
    };
    const sol = new THREE.Vector3(0, 0, -1);
    for (let quadro = 1; quadro <= 50; quadro++) {
      atualizar(b, vista, quadro, sol);
      await assentar();
    }
    const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    const alturasAoSol = new Set<string>();
    const coresNoEscuro = new Set<string>();
    for (const malha of malhas.filter((m) => m.visible)) {
      const j = malha.material.uniforms.uJanelaGeografica!.value as THREE.Vector4;
      const lado = THREE.MathUtils.radToDeg(j.z);
      const l = {
        nivel: Math.round(Math.log2(288 / lado)),
        linha: Math.round((90 - THREE.MathUtils.radToDeg(j.y + j.w)) / lado),
        coluna: Math.round((THREE.MathUtils.radToDeg(j.x) + 180) / lado),
      };
      const { oeste, leste, norte, sul } = limitesDoLadrilho(GRADE_GIBS_4326, l);
      const cosseno = new THREE.Vector3(...direcaoDe((oeste + leste) / 2, (norte + sul) / 2)).dot(sol);
      if (cosseno > 0.1) alturasAoSol.add(`altura/${chaveDoLadrilho(l.nivel > 6 ? ancestral(l, 6) : l)}`);
      else if (cosseno < -Math.sin(THREE.MathUtils.degToRad(lado * Math.SQRT1_2))) coresNoEscuro.add(chaveDoLadrilho(l));
    }
    const urls = b.chamadas.map(({ url }) => url);
    expect(alturasAoSol.size).toBeGreaterThan(0);
    expect(coresNoEscuro.size).toBeGreaterThan(0);
    expect([...alturasAoSol].filter((url) => !urls.includes(url))).toEqual([]);
    const ultimaAlturaAoSol = Math.max(...[...alturasAoSol].map((url) => urls.indexOf(url)));
    expect(urls.slice(0, ultimaAlturaAoSol).filter((url) => coresNoEscuro.has(url))).toEqual([]);
  });

  it('fecha o bitmap recusado, libera a vaga e tenta de novo após cinco segundos', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_AMPLA, 1, SOL_NOITE);
    await assentar();
    const { url } = b.chamadas.find(({ url }) => url.startsWith('noite/7/'))!;
    const guardar = OrcamentoLRU.prototype.guardar;
    vi.spyOn(OrcamentoLRU.prototype, 'guardar').mockImplementation(function (this: OrcamentoLRU, chave, bytes, quadro) {
      return chave === url && quadro === 2 ? null : guardar.call(this, chave, bytes, quadro);
    });
    atualizar(b, VISTA_AMPLA, 2, SOL_NOITE);
    expect(b.bitmaps.find((bitmap) => bitmap.url === url)?.fechado).toBe(true);
    expect(b.uploads).toHaveLength(4);
    expect(b.chamadas).toHaveLength(17);
    await assentar();
    b.agora.valor = 4999;
    atualizar(b, VISTA_AMPLA, 3, SOL_NOITE);
    expect(b.chamadas.filter((c) => c.url === url)).toHaveLength(1);
    await assentar();
    b.agora.valor = 5000;
    atualizar(b, VISTA_AMPLA, 4, SOL_NOITE);
    expect(b.chamadas.filter((c) => c.url === url)).toHaveLength(2);
  });

  it('despeja uma textura antiga do orçamento LRU', async () => {
    const b = bancada(8192);
    (b.sut as unknown as { orcamento: OrcamentoLRU }).orcamento = new OrcamentoLRU(1_398_101);
    atualizar(b, VISTA_PERTO, 1);
    await assentar();
    atualizar(b, VISTA_PERTO, 2);
    expect(b.uploads).toHaveLength(1);
    const dispose = vi.spyOn(b.uploads[0]!, 'dispose');
    const oposta: VistaDosLadrilhos = { ...VISTA_PERTO, posicao: [-1.01, 0, 0], eixo: [1, 0, 0] };
    for (let quadro = 3; quadro <= 35; quadro++) {
      atualizar(b, oposta, quadro);
      await assentar();
    }
    expect(dispose).toHaveBeenCalledOnce();
    expect(b.uploads.length).toBeGreaterThan(1);
  });
});
