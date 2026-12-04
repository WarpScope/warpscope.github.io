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
const VISTA_DISTANTE: VistaDosLadrilhos = {
  posicao: [3, 0, 0], eixo: [-1, 0, 0], meioAngulo: 0.5, pxPorRadiano: 1800,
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
}

function bancada(
  largura: number,
  faixa: 'cinema' | 'padrao' | 'telefone' = 'cinema',
  buscarOverride?: Bancada['buscar'],
  decodificarOverride?: (blob: Blob, opcoes: ImageBitmapOptions) => Promise<ImageBitmap>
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
        janela: 'uJanelaDaCor', passo: 'uPassoDoGloboNoLadrilho',
      },
      {
        nome: 'noite', url: (l) => `noite/${chaveDoLadrilho(l)}`, mapaDoGlobo: 'uMapaNoite',
        sampler: 'uMapaNoiteDoLadrilho', janela: 'uJanelaDaNoite',
        querPedir: (cosseno, raio) => cosseno < 0.105 + Math.sin(raio),
      },
    ],
    superficie,
    material,
    vertexShader: GLSL,
    fragmentShader: GLSL,
    vez: b.vez,
    quemSobe: { initTexture: (t) => uploads.push(t) },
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
});

describe('ladrilhos sob demanda do corpo', () => {
  it('preserva a esfera de longe e pede o detalhe conforme a largura da imagem inteira', () => {
    const distante = bancada(8192);
    atualizar(distante, VISTA_DISTANTE, 1);
    expect(distante.chamadas).toHaveLength(0);
    expect(distante.superficie.visible).toBe(true);
    const antiga = bancada(4096);
    atualizar(antiga, VISTA_PERTO, 1);
    expect(antiga.chamadas.length).toBeGreaterThan(0);
    expect(antiga.chamadas[0]!.url.startsWith('4/')).toBe(true);

    const alta = bancada(8192);
    atualizar(alta, null, 1);
    expect(alta.chamadas).toHaveLength(0);
    atualizar(alta, VISTA_PERTO, 2);
    expect(alta.superficie.visible).toBe(false);
    expect(alta.chamadas.length).toBeGreaterThan(0);
    expect(alta.chamadas[0]!.url.startsWith('5/')).toBe(true);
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
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_PERTO, quadro, SOL_NOITE);
      await assentar();
    }
    const urls = b.chamadas.map(({ url }) => url);
    const primeiraCor = urls.findIndex((url) => !url.startsWith('noite/'));
    expect(primeiraCor).toBeGreaterThanOrEqual(6);
    expect(urls.slice(primeiraCor).every((url) => !url.startsWith('noite/'))).toBe(true);
  });

  it('reserva até seis buscas e sobe no máximo quatro texturas por quadro, cedendo à vez ocupada', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_PERTO, 1, SOL_NOITE);
    expect(b.chamadas).toHaveLength(6);
    await assentar();
    await b.vez.vez();
    atualizar(b, VISTA_PERTO, 2, SOL_NOITE);
    expect(b.uploads).toHaveLength(0);
    expect(b.chamadas).toHaveLength(6);
    b.vez.liberar();
    for (let quadro = 3; quadro <= 10; quadro++) {
      const antes = b.uploads.length;
      atualizar(b, VISTA_PERTO, quadro, SOL_NOITE);
      expect(b.uploads.length - antes).toBeLessThanOrEqual(4);
      expect(b.chamadas.length - b.uploads.length).toBeLessThanOrEqual(6);
      await assentar();
    }
    const urls = b.uploads.map((t) => (t.image as BitmapFalso).url);
    expect(urls.some((url) => url.startsWith('noite/'))).toBe(true);
    expect(urls.some((url) => !url.startsWith('noite/'))).toBe(true);
  });

  it('usa a janela e o passo da textura de detalhe disponível', async () => {
    const folhas = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, { maxLadrilhos: 160, relevoMaximo: 0.0014 }).ladrilhos;
    const folha = folhas.find((l) => l.nivel === 7)!;
    expect(folha).toBeDefined();
    const raiz = ancestral(folha, 5);
    const meio = ancestral(folha, 6);
    const chaveRaiz = chaveDoLadrilho(raiz);
    const chaveMeio = chaveDoLadrilho(meio);
    const chaveFolha = chaveDoLadrilho(folha);
    const liberacoes = new Map<string, (bitmap: ImageBitmap) => void>();
    const buscar = async (url: string) =>
      ({ ok: true, blob: async () => ({ url } as unknown as Blob) }) as Response;
    const decodificar = async (blob: Blob) => {
      const { url } = blob as unknown as { url: string };
      if (url === chaveMeio || url === chaveFolha) {
        return new Promise<ImageBitmap>((resolve) => liberacoes.set(url, resolve));
      }
      return new BitmapFalso(url) as unknown as ImageBitmap;
    };
    const b = bancada(8192, 'cinema', buscar, decodificar);
    atualizar(b, VISTA_PERTO, 1);
    const malha = b.superficie.parent!.children[1 + folhas.indexOf(folha)] as THREE.Mesh<
      THREE.BufferGeometry, THREE.ShaderMaterial
    >;
    const { uJanelaDaCor, uMapaLadrilho, uPassoDoGloboNoLadrilho } = malha.material.uniforms;
    const janelaDaCor = () => (uJanelaDaCor!.value as THREE.Vector4).toArray();
    expect(uMapaLadrilho!.value).toBe(b.texturaDoGlobo);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(0);
    const janelaGlobo = janelaNoGlobo(GRADE_GIBS_4326, folha);
    const janelaNoMapaInteiro = [janelaGlobo.desvioU, janelaGlobo.desvioV, janelaGlobo.escalaU, janelaGlobo.escalaV];
    expect(janelaDaCor()).toEqual(janelaNoMapaInteiro);
    let quadro = 1;
    const texturaDaVista = () => uMapaLadrilho!.value as THREE.Texture;
    const esperarTextura = async (url: string) => {
      for (let i = 0; i < 40 && (texturaDaVista().image as BitmapFalso | undefined)?.url !== url; i++) {
        atualizar(b, VISTA_PERTO, ++quadro);
        await assentar();
      }
      expect((texturaDaVista().image as BitmapFalso).url).toBe(url);
    };
    await esperarTextura(chaveRaiz);
    const janelaRaiz = janelaNoAncestral(folha, raiz);
    expect(janelaDaCor()).toEqual([
      janelaRaiz.desvioU, janelaRaiz.desvioV, janelaRaiz.escalaU, janelaRaiz.escalaV,
    ]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(2.5 / 512);
    liberacoes.get(chaveMeio)?.(new BitmapFalso(chaveMeio) as unknown as ImageBitmap);
    await esperarTextura(chaveMeio);
    const janelaMeio = janelaNoAncestral(folha, meio);
    expect(janelaDaCor()).toEqual([
      janelaMeio.desvioU, janelaMeio.desvioV, janelaMeio.escalaU, janelaMeio.escalaV,
    ]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(5 / 512);
    liberacoes.get(chaveFolha)?.(new BitmapFalso(chaveFolha) as unknown as ImageBitmap);
    await esperarTextura(chaveFolha);
    expect(janelaDaCor()).toEqual([0, 0, 1, 1]);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(10 / 512);

    const globoMenor = new THREE.Texture();
    globoMenor.userData.largura = 4096;
    b.superficie.material.uniforms.uMapaDia!.value = globoMenor;
    atualizar(b, VISTA_PERTO, ++quadro);
    expect(uPassoDoGloboNoLadrilho!.value).toBe(20 / 512);

    for (const largura of [0, undefined]) {
      globoMenor.userData.largura = largura;
      atualizar(b, VISTA_PERTO, ++quadro);
      expect(uMapaLadrilho!.value).toBe(globoMenor);
      expect(uPassoDoGloboNoLadrilho!.value).toBe(0);
      expect(janelaDaCor()).toEqual(janelaNoMapaInteiro);
    }
  });

  it('desenha a noite com a janela do globo, do ancestral pronto e do próprio ladrilho', async () => {
    const { ladrilhos: [folha] } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    const raiz = ancestral(folha!, 4);
    const urlDaRaiz = `noite/${chaveDoLadrilho(raiz)}`;
    const urlDaFolha = `noite/${chaveDoLadrilho(folha!)}`;
    const aguardar = new Set([5, 6, 7].map((nivel) => `noite/${chaveDoLadrilho(ancestral(folha!, nivel))}`));
    const liberacoes: (() => void)[] = [];
    const b = bancada(8192, 'cinema', undefined, async (blob) => {
      const { url } = blob as unknown as { url: string };
      if (aguardar.has(url)) await new Promise<void>((resolve) => { liberacoes.push(resolve); });
      return new BitmapFalso(url) as unknown as ImageBitmap;
    });
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const { uMapaNoiteDoLadrilho, uJanelaDaNoite } = malha.material.uniforms;
    const janela = () => (uJanelaDaNoite!.value as THREE.Vector4).toArray();
    atualizar(b, VISTA_PERTO, 1, SOL_NOITE);
    expect(uMapaNoiteDoLadrilho!.value).toBe(b.noiteDoGlobo);
    const { desvioU, desvioV, escalaU, escalaV } = janelaNoGlobo(GRADE_GIBS_4326, folha!);
    expect(janela()).toEqual([desvioU, desvioV, escalaU, escalaV]);
    await assentar();
    atualizar(b, VISTA_PERTO, 2, SOL_NOITE);
    expect((uMapaNoiteDoLadrilho!.value.image as BitmapFalso).url).toBe(urlDaRaiz);
    const janelaRaiz = janelaNoAncestral(folha!, raiz);
    expect(janela()).toEqual([janelaRaiz.desvioU, janelaRaiz.desvioV, janelaRaiz.escalaU, janelaRaiz.escalaV]);
    for (const liberar of liberacoes) liberar();
    await assentar();
    atualizar(b, VISTA_PERTO, 3, SOL_NOITE);
    atualizar(b, VISTA_PERTO, 4, SOL_DIA);
    expect((uMapaNoiteDoLadrilho!.value.image as BitmapFalso).url).toBe(urlDaFolha);
    expect(janela()).toEqual([0, 0, 1, 1]);
  });

  it('pede um ancestral com o centro a mais de 6° de Sol e a borda já no escuro', async () => {
    const { ladrilhos: [folha] } = selecionarLadrilhos(GRADE_GIBS_4326, VISTA_PERTO, {
      maxLadrilhos: 160, relevoMaximo: 0.0014,
    });
    const raiz = ancestral(folha!, 4);
    const { oeste, leste, norte, sul } = limitesDoLadrilho(GRADE_GIBS_4326, raiz);
    const lon = (oeste + leste) / 2;
    const lat = (norte + sul) / 2;
    const sol = new THREE.Vector3(...direcaoDe(lon + 83, 0));
    expect(sol.dot(new THREE.Vector3(...direcaoDe(lon, lat)))).toBeGreaterThan(Math.sin(THREE.MathUtils.degToRad(6)));
    expect(sol.dot(new THREE.Vector3(...direcaoDe(oeste, lat)))).toBeLessThan(0);
    const b = bancada(8192);
    for (let quadro = 1; quadro <= 10; quadro++) {
      atualizar(b, VISTA_PERTO, quadro, sol);
      await assentar();
    }
    expect(b.chamadas.map(({ url }) => url)).toContain(`noite/${chaveDoLadrilho(raiz)}`);
  });

  it.each([
    { larguraCor: 8192, larguraNoite: 4096, inicioCor: '5/', inicioNoite: 'noite/4/' },
    { larguraCor: 4096, larguraNoite: 8192, inicioCor: '4/', inicioNoite: 'noite/5/' },
  ])(
    'tira o nível mínimo das larguras da cor ($larguraCor) e da noite ($larguraNoite) separadamente',
    async ({ larguraCor, larguraNoite, inicioCor, inicioNoite }) => {
      const b = bancada(larguraCor);
      b.noiteDoGlobo.userData.largura = larguraNoite;
      for (let quadro = 1; quadro <= 10; quadro++) {
        atualizar(b, VISTA_PERTO, quadro, SOL_NOITE);
        await assentar();
      }
      const urls = b.chamadas.map(({ url }) => url);
      expect(urls.find((url) => !url.startsWith('noite/'))).toMatch(new RegExp(`^${inicioCor}`));
      expect(urls.find((url) => url.startsWith('noite/'))).toMatch(new RegExp(`^${inicioNoite}`));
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
    atualizar(b, VISTA_PERTO, 1);
    await assentar();
    atualizar(b, VISTA_PERTO, 2);
    await assentar();
    expect(b.chamadas.length).toBeGreaterThanOrEqual(8);
    const total = b.chamadas.length;
    b.agora.valor = 59_999;
    atualizar(b, VISTA_PERTO, 3);
    expect(b.chamadas).toHaveLength(total);
    b.agora.valor = 60_000;
    atualizar(b, VISTA_PERTO, 4);
    expect(b.chamadas.length).toBeGreaterThan(total);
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
    atualizar(pendente, VISTA_PERTO, 1);
    await assentar();
    expect(chamadas).toHaveLength(6);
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
      atualizar(b, VISTA_PERTO, quadro, SOL_NOITE);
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

  it('fecha o bitmap recusado, libera a vaga e tenta de novo após cinco segundos', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_PERTO, 1, SOL_NOITE);
    await assentar();
    const { url } = b.chamadas.find(({ url }) => url.startsWith('noite/7/'))!;
    const guardar = OrcamentoLRU.prototype.guardar;
    vi.spyOn(OrcamentoLRU.prototype, 'guardar').mockImplementation(function (this: OrcamentoLRU, chave, bytes, quadro) {
      return chave === url && quadro === 2 ? null : guardar.call(this, chave, bytes, quadro);
    });
    atualizar(b, VISTA_PERTO, 2, SOL_NOITE);
    expect(b.bitmaps.find((bitmap) => bitmap.url === url)?.fechado).toBe(true);
    expect(b.uploads).toHaveLength(4);
    expect(b.chamadas).toHaveLength(11);
    await assentar();
    b.agora.valor = 4999;
    atualizar(b, VISTA_PERTO, 3, SOL_NOITE);
    expect(b.chamadas.filter((c) => c.url === url)).toHaveLength(1);
    await assentar();
    b.agora.valor = 5000;
    atualizar(b, VISTA_PERTO, 4, SOL_NOITE);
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
