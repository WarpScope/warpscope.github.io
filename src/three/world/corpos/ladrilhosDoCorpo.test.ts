import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ancestral, chaveDoLadrilho, GRADE_GIBS_4326, janelaNoAncestral, janelaNoGlobo,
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
  chamadas: { url: string; signal: AbortSignal }[];
  falhar: boolean;
  agora: { valor: number };
  uploads: THREE.Texture[];
  vez: VezDaImagem;
  buscar: (url: string, init: RequestInit) => Promise<Response>;
  bitmap: BitmapFalso;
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
  const material = new THREE.ShaderMaterial({ uniforms: { uMapaDia: { value: texturaDoGlobo } } });
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(1), material);
  cena.add(superficie);
  const chamadas: Bancada['chamadas'] = [];
  const uploads: THREE.Texture[] = [];
  const agora = { valor: 0 };
  const bitmap = new BitmapFalso();
  const b: Bancada = {
    sut: undefined as unknown as LadrilhosDoCorpo,
    superficie,
    texturaDoGlobo,
    chamadas,
    falhar: false,
    agora,
    uploads,
    vez: new VezDaImagem(),
    bitmap,
    buscar: buscarOverride ?? (async (url, init) => {
      chamadas.push({ url, signal: init.signal as AbortSignal });
      if (b.falhar) throw new Error('rede indisponível');
      return { ok: true, status: 200, blob: async () => new Blob() } as Response;
    }),
  };
  b.sut = new LadrilhosDoCorpo({
    grade: GRADE_GIBS_4326,
    faixa,
    urlDaCor: (l) => `${l.nivel}/${l.linha}/${l.coluna}`,
    superficie,
    material,
    vertexShader: GLSL,
    fragmentShader: GLSL,
    vez: b.vez,
    quemSobe: { initTexture: (t) => uploads.push(t) },
    buscar: b.buscar,
    decodificar: decodificarOverride ?? (async () => bitmap as unknown as ImageBitmap),
    agora: () => agora.valor,
  });
  resolvidas.push(b);
  return b;
}

function atualizar(b: Bancada, vista: VistaDosLadrilhos | null, quadro: number) {
  b.sut.atualizar(vista, quadro);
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

  it('partilha o uniform do globo com todas as malhas e limpa o sampler de detalhe quando invisíveis', () => {
    const b = bancada(8192);
    const malhas = b.superficie.parent!.children.slice(1) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    atualizar(b, VISTA_PERTO, 1);
    for (const malha of malhas) {
      expect(malha.material.uniforms.uMapaDia).toBe(b.superficie.material.uniforms.uMapaDia);
    }
    atualizar(b, null, 2);
    for (const malha of malhas) {
      expect(malha.material.uniforms.uMapaLadrilho!.value).toBeNull();
    }
    expect(b.superficie.material.uniforms.uMapaDia!.value).toBe(b.texturaDoGlobo);
  });

  it('reserva até seis buscas e sobe no máximo quatro texturas por quadro, cedendo à vez ocupada', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_PERTO, 1);
    expect(b.chamadas).toHaveLength(6);
    await assentar();
    await b.vez.vez();
    atualizar(b, VISTA_PERTO, 2);
    expect(b.uploads).toHaveLength(0);
    b.vez.liberar();
    atualizar(b, VISTA_PERTO, 3);
    expect(b.uploads).toHaveLength(4);
    await assentar();
    atualizar(b, VISTA_PERTO, 4);
    expect(b.uploads).toHaveLength(8);
    await assentar();
    atualizar(b, VISTA_PERTO, 5);
    expect(b.uploads.length).toBeLessThanOrEqual(12);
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

  it('descartar aborta, fecha bitmaps entregues e libera as texturas prontas', async () => {
    const b = bancada(8192);
    atualizar(b, VISTA_PERTO, 1);
    await assentar();
    atualizar(b, VISTA_PERTO, 2);
    expect(b.uploads.length).toBeGreaterThan(0);
    const textura = b.uploads[0]!;
    const dispose = vi.spyOn(textura, 'dispose');
    const malha = b.superficie.parent!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    const disposeGeometria = vi.spyOn(malha.geometry, 'dispose');
    const disposeMaterial = vi.spyOn(malha.material, 'dispose');
    b.sut.descartar();
    expect(dispose).toHaveBeenCalledOnce();
    expect(disposeGeometria).toHaveBeenCalledOnce();
    expect(disposeMaterial).toHaveBeenCalledOnce();
    expect(b.chamadas.slice(6).every((c) => c.signal.aborted)).toBe(true);
    expect(b.superficie.parent!.children).toEqual([b.superficie]);
    expect(b.bitmap.fechado).toBe(true);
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
