import * as THREE from 'three';
import { chaveDoLadrilho, GRADE_GIBS_4326, matrizDoNivel, type Ladrilho } from '../../../lib/atlas/gradeDeLadrilhos';
import { BODY_AXES } from '../../../lib/atlas/iauOrientation';
import { LADO_DA_JANELA_FINA, LADO_DO_LADRILHO_FINO, NUVEM_FINA } from '../../shaders/terra/nuvensShaders';
import type { QuemSobe } from './texturas';

/**
 * A NUVEM FINA DA TERRA — a janela em toro que `alfaDaNuvem` lê perto da
 * câmera: 8×8 ladrilhos de ~1 km (nível 6 da grade GIBS 4326) ou ~2 km (5)
 * numa textura só de 4128², um canal, sem mips. O ladrilho (linha, coluna)
 * mora na casa (coluna mod 8, linha mod 8); as colunas do nível são
 * múltiplas de 8, então o toro fecha em ±180°. A validade de cada casa sobe
 * em rampa quando o ladrilho chega e cai a 0 quando ele sai; sem pacote,
 * longe ou numa placa pequena a janela não liga e a leitura é a do mapa.
 */

/** ESCOLHA: os níveis pela altura da câmera (km sobre o raio equatorial), do mais fino ao mais grosso */
const NIVEIS_PELA_ALTURA = [
  { nivel: 6, ateKm: 1500 },
  { nivel: 5, ateKm: 4000 },
] as const;
/** quem já está num nível só o larga 10% acima do limiar dele */
const HISTERESE = 0.1;
const RAMPA_MS = 400;
const BUSCAS_AO_MESMO_TEMPO = 4;
const SUBIDAS_POR_QUADRO = 4;
const NOVA_TENTATIVA_MS = 5000;
const RAIO_KM = BODY_AXES.earth[0];
const { casas: CASAS } = NUVEM_FINA;

const modulo = (a: number, n: number) => ((a % n) + n) % n;

/** o nível da janela para a altura, com histerese; `null` = longe demais, a janela desliga */
export function nivelDaNuvemFina(alturaKm: number, atual: number | null): number | null {
  for (const { nivel, ateKm } of NIVEIS_PELA_ALTURA) {
    const limiar = atual !== null && atual >= nivel ? ateKm * (1 + HISTERESE) : ateKm;
    if (alturaKm < limiar) return nivel;
  }
  return null;
}

/** u, v do mapa de nuvens para uma direção no frame da casca (a convenção de `uvDaColuna`) */
export function uvDaDirecao(x: number, y: number, z: number): [number, number] {
  const r = Math.hypot(x, y, z);
  return [modulo(Math.atan2(z, -x) / (2 * Math.PI), 1), Math.asin(THREE.MathUtils.clamp(y / r, -1, 1)) / Math.PI + 0.5];
}

export interface JanelaDaNuvemFina {
  nivel: number;
  colunas: number;
  linhas: number;
  /** a origem do toro: tudo a até 3,5 ladrilhos da câmera cabe em [origem, origem + 8) */
  coluna0: number;
  linha0: number;
  /** a câmera, contínua, em ladrilhos do nível */
  colunaDaCamera: number;
  linhaDaCamera: number;
}

export function janelaDaNuvemFina(u: number, v: number, nivel: number): JanelaDaNuvemFina {
  const { colunas, linhas } = matrizDoNivel(GRADE_GIBS_4326, nivel);
  const colunaDaCamera = u * colunas;
  const linhaDaCamera = (1 - v) * linhas;
  return {
    nivel, colunas, linhas, colunaDaCamera, linhaDaCamera,
    coluna0: modulo(Math.round(colunaDaCamera) - CASAS / 2, colunas),
    linha0: THREE.MathUtils.clamp(Math.round(linhaDaCamera) - CASAS / 2, 0, linhas - CASAS),
  };
}

/** os 64 ladrilhos da janela, do mais perto da câmera ao mais longe */
export function ladrilhosDaJanela(j: JanelaDaNuvemFina): Ladrilho[] {
  const lista: { l: Ladrilho; d: number }[] = [];
  for (let i = 0; i < CASAS; i++) {
    for (let k = 0; k < CASAS; k++) {
      const coluna = (j.coluna0 + k) % j.colunas;
      const linha = j.linha0 + i;
      const dx = modulo(coluna + 0.5 - j.colunaDaCamera + j.colunas / 2, j.colunas) - j.colunas / 2;
      lista.push({ l: { nivel: j.nivel, linha, coluna }, d: Math.max(Math.abs(dx), Math.abs(linha + 0.5 - j.linhaDaCamera)) });
    }
  }
  return lista.sort((a, b) => a.d - b.d).map(({ l }) => l);
}

/** o canto, em texels da janela, da casa do ladrilho: o MESMO que `pontoNaJanelaFina` lê */
export function cantoDaCasa(l: Ladrilho): { x: number; y: number } {
  return { x: (l.coluna % CASAS) * LADO_DO_LADRILHO_FINO, y: (l.linha % CASAS) * LADO_DO_LADRILHO_FINO };
}

/** o que o pacote cobre num nível: o globo, ou uma faixa de linhas e faixas de colunas (inclusivas) */
type CoberturaDoNivel = 'globo' | { linhas: [number, number]; colunas: [number, number][] };

export interface PacoteDaNuvemFina {
  /** dentro do que o pacote cobre; fora o ladrilho não existe (lê o mapa) */
  coberto: (l: Ladrilho) => boolean;
  /** tem arquivo; coberto e sem arquivo é céu limpo */
  existe: (l: Ladrilho) => boolean;
}

/**
 * O `indice.json` do pacote (o gerador `vol18-gera-nuvem-fina.py`): o
 * contrato tem de ser o do toro (516 = 512 + 2 de borda) e a cobertura vem
 * do campo `cobertura`, nível a nível. Sem ela, ou com outro contrato, a
 * janela não liga: "ausente = céu limpo" só vale dentro da cobertura.
 */
export function lerPacoteDaNuvemFina(indice: unknown): PacoteDaNuvemFina | null {
  const { contrato, cobertura, niveis } = (indice ?? {}) as {
    contrato?: { ladoPx?: number; bordaPx?: number };
    cobertura?: Record<string, CoberturaDoNivel>;
    niveis?: Record<string, string[]>;
  };
  if (contrato?.ladoPx !== LADO_DO_LADRILHO_FINO || contrato.bordaPx !== NUVEM_FINA.borda) return null;
  if (!cobertura || !niveis) return null;
  const comArquivo = new Set(Object.values(niveis).flat());
  const coberto = (l: Ladrilho) => {
    const c = cobertura[l.nivel];
    if (!c) return false;
    if (c === 'globo') return true;
    return l.linha >= c.linhas[0] && l.linha <= c.linhas[1] &&
      c.colunas.some(([de, ate]) => l.coluna >= de && l.coluna <= ate);
  };
  return { coberto, existe: (l) => comArquivo.has(chaveDoLadrilho(l)) };
}

/** os 8 bits do ladrilho, um por ponto, de cima (norte) para baixo, sem inverter */
export async function bytesDoLadrilhoFino(blob: Blob): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  try {
    if (bitmap.width !== LADO_DO_LADRILHO_FINO || bitmap.height !== LADO_DO_LADRILHO_FINO) {
      throw new Error(`ladrilho de ${bitmap.width}×${bitmap.height}, esperado ${LADO_DO_LADRILHO_FINO}`);
    }
    const tela = new OffscreenCanvas(bitmap.width, bitmap.height);
    const contexto = tela.getContext('2d', { willReadFrequently: true })!;
    contexto.drawImage(bitmap, 0, 0);
    const rgba = contexto.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const r = new Uint8Array(rgba.length / 4);
    for (let i = 0; i < r.length; i++) r[i] = rgba[4 * i]!;
    return r;
  } finally {
    bitmap.close();
  }
}

export interface UniformsDaNuvemFina {
  uNuvemFina: THREE.IUniform<THREE.DataTexture>;
  uValidadeDaNuvemFina: THREE.IUniform<THREE.DataTexture>;
  uJanelaDaNuvemFina: THREE.IUniform<THREE.Vector4>;
}

const texturaDeUmCanal = (largura: number, altura: number, dados: Uint8Array | null) => {
  const t = new THREE.DataTexture(dados, largura, altura, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

/** os três uniforms, criados UMA vez e compartilhados por referência: até haver pacote, um 1×1 vazio */
export function uniformsDaNuvemFina(): UniformsDaNuvemFina {
  const validade = texturaDeUmCanal(CASAS, CASAS, new Uint8Array(CASAS * CASAS));
  validade.wrapS = validade.wrapT = THREE.RepeatWrapping;
  return {
    uNuvemFina: { value: texturaDeUmCanal(1, 1, new Uint8Array(1)) },
    uValidadeDaNuvemFina: { value: validade },
    uJanelaDaNuvemFina: { value: new THREE.Vector4() },
  };
}

interface OpcoesDaNuvemFina {
  pasta: string;
  uniforms: UniformsDaNuvemFina;
  /** o renderer: sem a cópia parcial ou com textura máxima menor que a janela, ela não liga */
  quemSobe: QuemSobe & Partial<Pick<THREE.WebGLRenderer, 'copyTextureToTexture' | 'capabilities'>>;
  buscar: (url: string, opcoes: RequestInit) => Promise<Response>;
  decodificar: (blob: Blob) => Promise<Uint8Array>;
  agora?: () => number;
  /** a pasta veio da porta `?nuvensFinas=`; a padrão é opcional, e a falta dela não é aviso */
  pastaPelaPorta?: boolean;
}

interface Casa {
  chave: string | null;
  prontaEm: number;
}

export type EstadoDaNuvemFina = 'esperando-indice' | 'sem-pacote' | 'placa-pequena' | 'fora-de-alcance' | 'carregando' | 'assentada';

export class NuvemFinaDoCorpo {
  readonly pasta: string;
  private readonly opcoes: OpcoesDaNuvemFina;
  private readonly agora: () => number;
  private readonly vazia: THREE.DataTexture;
  private pacote: PacoteDaNuvemFina | null | undefined = undefined;
  private janela: THREE.DataTexture | null = null;
  /** a fonte das subidas parciais: nunca vai à placa inteira, só empresta os bytes ao texSubImage2D */
  private readonly fonte = new THREE.DataTexture(null, LADO_DO_LADRILHO_FINO, LADO_DO_LADRILHO_FINO, THREE.RedFormat);
  private readonly zeros = new Uint8Array(LADO_DO_LADRILHO_FINO * LADO_DO_LADRILHO_FINO);
  private readonly destino = new THREE.Vector2();
  private readonly casas: Casa[] = Array.from({ length: CASAS * CASAS }, () => ({ chave: null, prontaEm: 0 }));
  private readonly pedidos = new Map<string, { aborto: AbortController; bytes?: Uint8Array }>();
  private readonly tentarDepoisDe = new Map<string, number>();
  private readonly falhouUmaVez = new Set<string>();
  private nivel: number | null = null;
  private desejados: Ladrilho[] = [];
  /** `nivel/coluna0/linha0` da janela a que `desejados` e `naJanela` correspondem */
  private chaveDaJanela: string | null = null;
  private naJanela: ReadonlySet<string> = new Set();
  private descartado = false;
  /** o corpo é o foco do Atlas: descem com os ladrilhos do chão, e não atrás deles (`LadrilhosDoCorpo.noFoco`) */
  noFoco = false;

  constructor(opcoes: OpcoesDaNuvemFina) {
    this.opcoes = opcoes;
    this.pasta = opcoes.pasta;
    this.agora = opcoes.agora ?? (() => performance.now());
    this.vazia = opcoes.uniforms.uNuvemFina.value;
    this.fonte.unpackAlignment = 1;
    // a pasta padrão é opcional: ausente (404, ou o Vite devolvendo a página do app) só avisa se veio da porta
    const ausente = Symbol('ausente');
    let jsonInvalido = false;
    opcoes.buscar(`${opcoes.pasta}/indice.json`, { credentials: 'omit' })
      .then((resposta) => {
        const html = (resposta.headers?.get?.('content-type') ?? '').includes('text/html');
        if (resposta.ok === false || html) return ausente;
        return (resposta.json() as Promise<unknown>).catch((erro: unknown) => {
          jsonInvalido = true;
          throw erro;
        });
      })
      .then((indice) => {
        if (this.descartado) return;
        if (indice === ausente) {
          this.pacote = null;
          if (opcoes.pastaPelaPorta) console.warn('nuvem fina sem índice:', opcoes.pasta);
          return;
        }
        this.pacote = lerPacoteDaNuvemFina(indice);
        if (!this.pacote) console.warn('nuvem fina: o índice não é do toro (516, borda 2) ou não diz a cobertura:', opcoes.pasta);
        else if (this.cabeNaPlaca()) this.criarJanela();
      })
      .catch((erro: unknown) => {
        if (this.descartado) return;
        this.pacote = null;
        if (opcoes.pastaPelaPorta || jsonInvalido) console.warn('nuvem fina sem índice:', opcoes.pasta, erro);
      });
  }

  private cabeNaPlaca(): boolean {
    const { copyTextureToTexture, capabilities } = this.opcoes.quemSobe;
    return !!copyTextureToTexture && (capabilities?.maxTextureSize ?? 0) >= LADO_DA_JANELA_FINA;
  }

  /** a textura de 17 MB nasce só com o índice: a placa só reserva (zerada), as casas sobem uma a uma */
  private criarJanela(): void {
    const janela = texturaDeUmCanal(LADO_DA_JANELA_FINA, LADO_DA_JANELA_FINA, null);
    janela.source.dataReady = false;
    this.janela = janela;
    this.opcoes.uniforms.uNuvemFina.value = janela;
  }

  /** o sinal para quem fotografa: `assentada` = todo ladrilho da janela chegou (ou não existe) e as rampas acabaram */
  get estado(): EstadoDaNuvemFina {
    if (this.pacote === undefined) return 'esperando-indice';
    if (this.pacote === null) return 'sem-pacote';
    if (!this.janela) return 'placa-pequena';
    if (this.nivel === null) return 'fora-de-alcance';
    const agora = this.agora();
    const pronto = (l: Ladrilho) => {
      if (!this.pacote!.coberto(l)) return true;
      const chave = chaveDoLadrilho(l);
      const casa = this.casas[this.indiceDaCasa(l)]!;
      if (casa.chave === chave) return agora - casa.prontaEm >= RAMPA_MS;
      return this.tentarDepoisDe.get(chave) === Infinity;
    };
    return this.desejados.length > 0 && this.desejados.every(pronto) ? 'assentada' : 'carregando';
  }

  private indiceDaCasa(l: Ladrilho): number {
    return (l.linha % CASAS) * CASAS + (l.coluna % CASAS);
  }

  /** a câmera no frame da casca, em raios equatoriais (o `uCamNuvens`) */
  atualizar(camera: THREE.Vector3): void {
    if (this.descartado) return;
    const u = this.opcoes.uniforms;
    const nivel = this.janela ? nivelDaNuvemFina((camera.length() - 1) * RAIO_KM, this.nivel) : null;
    if (nivel !== this.nivel) {
      this.nivel = nivel;
      this.chaveDaJanela = null;
      for (const casa of this.casas) casa.chave = null;
    }
    if (nivel === null) {
      u.uJanelaDaNuvemFina.value.w = 0;
      // já esvaziada (sem lista, sem pedido): nada a refazer nem alocar
      if (this.desejados.length === 0 && this.pedidos.size === 0) return;
      this.desejados = [];
      this.abortarFora(new Set());
      this.escreverValidade();
      return;
    }
    const [uu, vv] = uvDaDirecao(camera.x, camera.y, camera.z);
    const j = janelaDaNuvemFina(uu, vv, nivel);
    u.uJanelaDaNuvemFina.value.set(j.colunaDaCamera, j.linhaDaCamera, j.colunas, 1);
    const chaveDaJanela = `${nivel}/${j.coluna0}/${j.linha0}`;
    if (chaveDaJanela !== this.chaveDaJanela) {
      this.chaveDaJanela = chaveDaJanela;
      // a ordem (do mais perto ao mais longe) fica a do instante em que a janela mudou
      this.desejados = ladrilhosDaJanela(j);
      this.naJanela = new Set(this.desejados.map(chaveDoLadrilho));
      // quem saiu da janela: validade 0 na hora
      for (const casa of this.casas) if (casa.chave !== null && !this.naJanela.has(casa.chave)) casa.chave = null;
      this.abortarFora(this.naJanela);
    }
    this.subir();
    this.pedir();
    this.escreverValidade();
  }

  private abortarFora(naJanela: ReadonlySet<string>): void {
    for (const [chave, pedido] of this.pedidos) {
      if (naJanela.has(chave)) continue;
      pedido.aborto.abort();
      this.pedidos.delete(chave);
    }
  }

  private subir(): void {
    const pacote = this.pacote!;
    let subidas = 0;
    for (const l of this.desejados) {
      if (subidas === SUBIDAS_POR_QUADRO) break;
      const chave = chaveDoLadrilho(l);
      const casa = this.casas[this.indiceDaCasa(l)]!;
      if (casa.chave === chave || !pacote.coberto(l)) continue;
      // coberto e sem arquivo: céu limpo, sem rede
      const bytes = pacote.existe(l) ? this.pedidos.get(chave)?.bytes : this.zeros;
      if (!bytes) continue;
      this.pedidos.delete(chave);
      this.fonte.image.data = bytes;
      const { x, y } = cantoDaCasa(l);
      this.opcoes.quemSobe.copyTextureToTexture!(this.fonte, this.janela!, null, this.destino.set(x, y));
      casa.chave = chave;
      casa.prontaEm = this.agora();
      subidas++;
    }
  }

  private pedir(): void {
    const pacote = this.pacote!;
    const agora = this.agora();
    for (const l of this.desejados) {
      if (this.pedidos.size >= BUSCAS_AO_MESMO_TEMPO) break;
      const chave = chaveDoLadrilho(l);
      if (!pacote.coberto(l) || !pacote.existe(l) || this.pedidos.has(chave) ||
        this.casas[this.indiceDaCasa(l)]!.chave === chave || agora < (this.tentarDepoisDe.get(chave) ?? 0)) continue;
      const pedido = { aborto: new AbortController(), bytes: undefined as Uint8Array | undefined };
      this.pedidos.set(chave, pedido);
      void this.baixar(chave, pedido);
    }
  }

  private async baixar(chave: string, pedido: { aborto: AbortController; bytes?: Uint8Array }): Promise<void> {
    const { signal } = pedido.aborto;
    try {
      const resposta = await this.opcoes.buscar(`${this.pasta}/${chave}.webp`, {
        signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
        priority: this.noFoco ? 'auto' : 'low', // no filme, atrás do som (`pedacosDeSom.ts`)
      });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const bytes = await this.opcoes.decodificar(await resposta.blob());
      if (bytes.length !== this.zeros.length) throw new Error(`ladrilho com ${bytes.length} pontos`);
      if (!signal.aborted) pedido.bytes = bytes;
    } catch {
      if (signal.aborted) return;
      // a falha lê o mapa; repete uma vez depois de 5 s, como os ladrilhos de altura
      this.tentarDepoisDe.set(chave, this.falhouUmaVez.has(chave) ? Infinity : this.agora() + NOVA_TENTATIVA_MS);
      this.falhouUmaVez.add(chave);
    } finally {
      if (!pedido.bytes && this.pedidos.get(chave) === pedido) this.pedidos.delete(chave);
    }
  }

  private escreverValidade(): void {
    const textura = this.opcoes.uniforms.uValidadeDaNuvemFina.value;
    const dados = textura.image.data as Uint8Array;
    const agora = this.agora();
    let mudou = false;
    for (const [i, casa] of this.casas.entries()) {
      const v = casa.chave === null ? 0 : Math.round(255 * THREE.MathUtils.clamp((agora - casa.prontaEm) / RAMPA_MS, 0, 1));
      if (dados[i] !== v) {
        dados[i] = v;
        mudou = true;
      }
    }
    if (mudou) textura.needsUpdate = true;
  }

  descartar(): void {
    if (this.descartado) return;
    this.descartado = true;
    for (const pedido of this.pedidos.values()) pedido.aborto.abort();
    this.pedidos.clear();
    this.chaveDaJanela = null;
    for (const casa of this.casas) casa.chave = null;
    this.escreverValidade();
    const u = this.opcoes.uniforms;
    u.uJanelaDaNuvemFina.value.w = 0;
    u.uNuvemFina.value = this.vazia;
    this.janela?.dispose();
    this.janela = null;
  }
}
