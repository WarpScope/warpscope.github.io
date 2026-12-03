import * as THREE from 'three';
import {
  ancestral,
  chaveDoLadrilho,
  janelaNoAncestral,
  janelaNoGlobo,
  ladoEmGraus,
  limitesDoLadrilho,
  OrcamentoLRU,
  selecionarLadrilhos,
  type GradeDeLadrilhos,
  type Ladrilho,
  type VistaDosLadrilhos,
} from '../../../lib/atlas/gradeDeLadrilhos';
import { ANISOTROPIA_DOS_MAPAS, type QuemSobe, type VezDaImagem } from './texturas';

const MIB = 1024 ** 2;
const BYTES_POR_LADRILHO = 1_398_101;
const TETOS = {
  cinema: { bytes: 384 * MIB, malhas: 160, nivel: 7 },
  padrao: { bytes: 192 * MIB, malhas: 96, nivel: 7 },
  telefone: { bytes: 96 * MIB, malhas: 40, nivel: 6 },
};
export type FaixaDosLadrilhos = keyof typeof TETOS;

interface OpcoesDosLadrilhos {
  grade: GradeDeLadrilhos;
  faixa: FaixaDosLadrilhos;
  urlDaCor: (ladrilho: Ladrilho) => string;
  superficie: THREE.Mesh;
  material: THREE.ShaderMaterial;
  vertexShader: string;
  fragmentShader: string;
  vez: VezDaImagem;
  quemSobe: QuemSobe;
  buscar: (url: string, opcoes: RequestInit) => Promise<Response>;
  decodificar: (blob: Blob, opcoes: ImageBitmapOptions) => Promise<ImageBitmap>;
  agora?: () => number;
}

interface Pedido {
  aborto: AbortController;
  ultimoQuadro: number;
  bitmap?: ImageBitmap;
}

function geometriaComSaia(): THREE.BufferGeometry {
  const lado = 32;
  const passo = lado + 1;
  const uv: number[] = [];
  const posicoes: number[] = [];
  const saia: number[] = [];
  const indices: number[] = [];
  const vertice = (u: number, v: number, marca: number) => {
    uv.push(u, v);
    posicoes.push(u, v, 0);
    saia.push(marca);
  };
  for (let y = 0; y <= lado; y++) {
    for (let x = 0; x <= lado; x++) {
      vertice(x / lado, y / lado, 0);
      if (x === lado || y === lado) continue;
      const a = y * passo + x;
      indices.push(a, a + 1, a + passo, a + 1, a + passo + 1, a + passo);
    }
  }

  const borda: number[] = [];
  for (let i = 0; i < lado; i++) {
    borda[i] = i;
    borda[i + lado] = i * passo + lado;
    borda[i + 2 * lado] = lado * passo + lado - i;
    borda[i + 3 * lado] = (lado - i) * passo;
  }
  const inicioDaSaia = saia.length;
  for (let i = 0; i < borda.length; i++) {
    const a = borda[i]!;
    const proximo = (i + 1) % borda.length;
    const b = borda[proximo]!;
    vertice(uv[2 * a]!, uv[2 * a + 1]!, 1);
    indices.push(a, inicioDaSaia + i, b, b, inicioDaSaia + i, inicioDaSaia + proximo);
  }

  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    .setAttribute('aSaia', new THREE.Float32BufferAttribute(saia, 1))
    .setIndex(indices);
}

export class LadrilhosDoCorpo {
  private readonly opcoes: OpcoesDosLadrilhos;
  private readonly agora: () => number;
  private readonly geometria = geometriaComSaia();
  private readonly malhas: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  private readonly pedidos = new Map<string, Pedido>();
  private readonly prontas = new Map<string, THREE.Texture>();
  private readonly tentarDepoisDe = new Map<string, number>();
  private orcamento = new OrcamentoLRU(0);
  private faixa: FaixaDosLadrilhos | null = null;
  private falhasSeguidas = 0;
  private pausaAte = 0;
  private quadroDaSubida = -1;
  private descartado = false;

  constructor(opcoes: OpcoesDosLadrilhos) {
    this.opcoes = opcoes;
    this.agora = opcoes.agora ?? (() => performance.now());
    this.definirFaixa(opcoes.faixa);
  }

  definirFaixa(faixa: FaixaDosLadrilhos): void {
    if (this.descartado || faixa === this.faixa) return;
    this.limparMalhasETexturas();
    this.faixa = faixa;
    const { bytes, malhas } = TETOS[faixa];
    this.orcamento = new OrcamentoLRU(bytes);
    const { superficie, material: base, vertexShader, fragmentShader } = this.opcoes;
    for (let i = 0; i < malhas; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          ...base.uniforms,
          uJanelaGeografica: { value: new THREE.Vector4() },
          uJanelaDaCor: { value: new THREE.Vector4() },
          uMapaLadrilho: { value: null },
          uPassoDoGloboNoLadrilho: { value: 0 },
        },
        depthTest: base.depthTest,
        depthWrite: base.depthWrite,
        depthFunc: base.depthFunc,
        transparent: base.transparent,
        side: base.side,
        // O fantasma do campo lê position cru. Nesta malha o próprio
        // vértice projeta a grade no chão, inclusive no passe só de depth.
        allowOverride: false,
      });
      const malha = new THREE.Mesh(this.geometria, material);
      malha.matrixAutoUpdate = false;
      malha.matrix = superficie.matrix;
      malha.layers.mask = superficie.layers.mask;
      malha.renderOrder = superficie.renderOrder;
      malha.frustumCulled = false;
      malha.visible = false;
      malha.onBeforeRender = (_renderer, cena) => {
        material.colorWrite = cena.overrideMaterial === null;
      };
      this.malhas.push(malha);
      superficie.parent!.add(malha);
    }
  }

  atualizar(vista: VistaDosLadrilhos | null, quadro: number): void {
    if (this.descartado) return;
    const globo = this.opcoes.material.uniforms.uMapaDia.value as THREE.Texture | null;
    const larguraDoGlobo = globo?.userData.largura ?? 0;
    const nivelMinimo = larguraDoGlobo >= 8192 ? 5 : 4;
    const grade = this.opcoes.grade;
    const teto = TETOS[this.faixa!];
    const folhas = vista && globo ? selecionarLadrilhos(
      { ...grade, nivelMaximo: Math.min(grade.nivelMaximo, teto.nivel) },
      vista,
      { maxLadrilhos: teto.malhas, relevoMaximo: 0.0014 }
    ).ladrilhos : [];
    const ativas = folhas.some((l) => l.nivel >= nivelMinimo) ? folhas : [];
    const desejados = new Map<string, Ladrilho>();
    for (const l of ativas) {
      // Guarda na placa a textura que cobre esta folha neste quadro.
      const reserva = this.reserva(l, quadro);
      const primeiro = Math.max(nivelMinimo, (reserva?.nivel ?? 0) + 1);
      for (let nivel = primeiro; nivel <= l.nivel; nivel++) {
        const a = ancestral(l, nivel);
        desejados.set(chaveDoLadrilho(a), a);
      }
    }
    for (const [chave, pedido] of this.pedidos) {
      if (desejados.has(chave)) pedido.ultimoQuadro = quadro;
      else if (quadro - pedido.ultimoQuadro >= 30) {
        pedido.aborto.abort();
        if (pedido.bitmap) {
          pedido.bitmap.close();
          this.pedidos.delete(chave);
        }
      }
    }
    this.subir(desejados, quadro);
    this.pedir(desejados, quadro);
    for (const [i, malha] of this.malhas.entries()) {
      const l = ativas[i];
      malha.visible = l !== undefined;
      if (!l) {
        malha.material.uniforms.uMapaLadrilho.value = null;
        continue;
      }
      const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
      const rad = Math.PI / 180;
      const u = malha.material.uniforms;
      u.uJanelaGeografica.value.set(oeste * rad, sul * rad, (leste - oeste) * rad, (norte - sul) * rad);
      const reserva = larguraDoGlobo > 0 ? this.reserva(l, quadro) : undefined;
      const { desvioU, desvioV, escalaU, escalaV } = reserva?.janela ?? janelaNoGlobo(grade, l);
      u.uJanelaDaCor.value.set(desvioU, desvioV, escalaU, escalaV);
      u.uMapaLadrilho.value = reserva?.textura ?? globo;
      u.uPassoDoGloboNoLadrilho.value = reserva ? (360 / larguraDoGlobo) / ladoEmGraus(grade, reserva.nivel) : 0;
    }
    this.opcoes.superficie.visible = ativas.length === 0;
  }

  private reserva(l: Ladrilho, quadro: number) {
    for (let nivel = l.nivel; nivel >= this.opcoes.grade.nivelRaiz; nivel--) {
      const a = ancestral(l, nivel);
      const chave = chaveDoLadrilho(a);
      const textura = this.prontas.get(chave);
      if (textura) {
        this.orcamento.usar(chave, quadro);
        return { nivel, textura, janela: janelaNoAncestral(l, a) };
      }
    }
  }

  private pedir(desejados: ReadonlyMap<string, Ladrilho>, quadro: number): void {
    const agora = this.agora();
    if (agora < this.pausaAte) return;
    for (const [chave, ladrilho] of desejados) {
      if (this.pedidos.size >= 6) break;
      if (this.prontas.has(chave) || this.pedidos.has(chave) || agora < (this.tentarDepoisDe.get(chave) ?? 0)) continue;
      const pedido = { aborto: new AbortController(), ultimoQuadro: quadro };
      this.pedidos.set(chave, pedido);
      void this.baixar(chave, ladrilho, pedido);
    }
  }

  private async baixar(chave: string, ladrilho: Ladrilho, pedido: Pedido): Promise<void> {
    const { signal } = pedido.aborto;
    try {
      const resposta = await this.opcoes.buscar(this.opcoes.urlDaCor(ladrilho), {
        signal,
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const bytes = await resposta.blob();
      if (signal.aborted) return;
      const bitmap = await this.opcoes.decodificar(bytes, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      if (signal.aborted) bitmap.close();
      else pedido.bitmap = bitmap;
    } catch {
      if (!signal.aborted) this.registrarFalha(chave);
    } finally {
      if (!pedido.bitmap) this.pedidos.delete(chave);
    }
  }

  private subir(desejados: ReadonlyMap<string, Ladrilho>, quadro: number): void {
    if (this.opcoes.vez.temAVez || this.quadroDaSubida === quadro) return;
    this.quadroDaSubida = quadro;
    let subidas = 0;
    for (const chave of desejados.keys()) {
      const bitmap = this.pedidos.get(chave)?.bitmap;
      if (!bitmap) continue;
      const despejadas = this.orcamento.guardar(chave, BYTES_POR_LADRILHO, quadro);
      if (!despejadas) continue;
      this.pedidos.delete(chave);
      for (const id of despejadas) {
        this.prontas.get(id)!.dispose();
        this.prontas.delete(id);
      }
      const textura = new THREE.Texture(bitmap);
      textura.colorSpace = THREE.SRGBColorSpace;
      textura.flipY = false;
      textura.wrapS = textura.wrapT = THREE.ClampToEdgeWrapping;
      textura.anisotropy = ANISOTROPIA_DOS_MAPAS;
      textura.needsUpdate = true;
      try {
        this.opcoes.quemSobe.initTexture(textura);
        this.prontas.set(chave, textura);
        this.tentarDepoisDe.delete(chave);
        this.falhasSeguidas = 0;
      } catch {
        this.orcamento.soltar(chave);
        textura.dispose();
        this.registrarFalha(chave);
      } finally {
        bitmap.close();
      }
      if (++subidas === 4) break;
    }
  }

  private registrarFalha(chave: string): void {
    const agora = this.agora();
    this.tentarDepoisDe.set(chave, this.tentarDepoisDe.has(chave) ? Infinity : agora + 5000);
    if (++this.falhasSeguidas === 8) {
      this.pausaAte = agora + 60000;
      this.falhasSeguidas = 0;
    }
  }

  private limparMalhasETexturas(): void {
    for (const malha of this.malhas) {
      malha.removeFromParent();
      malha.material.dispose();
    }
    this.malhas.length = 0;
    for (const [chave, textura] of this.prontas) {
      this.orcamento.soltar(chave);
      textura.dispose();
    }
    this.prontas.clear();
    this.opcoes.superficie.visible = true;
  }

  descartar(): void {
    if (this.descartado) return;
    this.descartado = true;
    for (const pedido of this.pedidos.values()) {
      pedido.aborto.abort();
      pedido.bitmap?.close();
    }
    this.pedidos.clear();
    this.tentarDepoisDe.clear();
    this.limparMalhasETexturas();
    this.geometria.dispose();
  }
}
