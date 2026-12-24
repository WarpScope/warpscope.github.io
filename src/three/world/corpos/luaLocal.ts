// A LUA LOCAL DA ABERTURA DE "LUZ" (plano `luaTerraNasce`): um leque de
// terreno medido (LDEM 64 do LRO, cor LDAM) em volta do ponto sob a
// câmera, encaixado num recorte da esfera global. Nas bordas do leque a
// altura, a cor e a normal já chegam às da Lua global (assado nos
// recursos). Fora daquele plano, e se qualquer recurso falhar, a Lua é a
// global de sempre: este módulo nunca tira nada da tela.
import * as THREE from 'three';
import {
  ANISOTROPIA_DOS_MAPAS,
  PRAZO_SEM_BYTES_S,
  carregarPelaRede,
  descartarTextura,
  vezDoCarregador,
  type CarregadorDeTextura,
  type VezDaImagem,
} from './texturas';

/** a carta do leque (gerada junto com os recursos; ângulos em radianos, km) */
export const CARTA_DA_LUA_LOCAL = {
  C: [-0.5607939287808812, -0.8199210569240953, 0.11506359048360226],
  e1: [-0.2009926518929792, 0, -0.9795927489957384],
  e2: [0.803188722111766, -0.5724766025022108, -0.1647981075740683],
  az0: 1.717042270182614,
  dMin: -0.4516785624867252,
  dMax: 0.4471660022903548,
  roMin: 0.26124405576442394,
  roMax: 0.8203047484373349,
  NA: 502,
  NR: 486,
  V0: 0.004272727272727261,
  V1: 0.91,
  HMIN: -12,
  HESC: 24,
  R: 1737.4,
  corteS: 0.00796812749003984,
  corteT: 0.00823045267489712,
} as const;

export const PLANO_DA_LUA_LOCAL = 'luaTerraNasce';
const PASTA = 'textures/atlas/moon/abertura/';

const f = (x: number) => {
  const s = String(x);
  return /[.e]/.test(s) ? s : `${s}.0`;
};
const v3 = (a: readonly number[]) => `vec3(${a.map(f).join(', ')})`;
const K = CARTA_DA_LUA_LOCAL;

/** o recorte da esfera global dentro do leque — só com `uLuaCorte` ligado */
export const GLSL_RECORTE_DA_LUA_LOCAL = /* glsl */ `
uniform float uLuaCorte;
void recorteDaLuaLocal(vec3 p) {
  if (uLuaCorte < 0.5) return;
  vec3 d = normalize(p);
  float ro = acos(clamp(dot(d, ${v3(K.C)}), -1.0, 1.0));
  float az = atan(dot(d, ${v3(K.e2)}), dot(d, ${v3(K.e1)})) - ${f(K.az0)};
  az -= 6.283185307179586 * floor(az / 6.283185307179586 + 0.5);
  float s = (az - ${f(K.dMin)}) / ${f(K.dMax - K.dMin)};
  float t = (ro - ${f(K.roMin)}) / ${f(K.roMax - K.roMin)};
  if (s > ${f(K.corteS)} && s < ${f(1 - K.corteS)} && t > ${f(K.corteT)} && t < 1.0) discard;
}
`;

/** a grade regular do leque, reconstruída das alturas de 16 bits */
export function geometriaDaLuaLocal(alturas: Uint16Array): THREE.BufferGeometry {
  const { NA, NR, C, e1, e2 } = K;
  const nv = (NA + 1) * (NR + 1);
  if (alturas.length !== nv) throw new Error(`lua local: ${alturas.length} alturas, esperava ${nv}`);
  const pos = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  const idx = new Uint32Array(NA * NR * 6);
  for (let j = 0; j <= NR; j++) {
    const ro = K.roMin + ((K.roMax - K.roMin) * j) / NR;
    const c = Math.cos(ro);
    const s = Math.sin(ro);
    for (let i = 0; i <= NA; i++) {
      const v = j * (NA + 1) + i;
      const az = K.az0 + K.dMin + ((K.dMax - K.dMin) * i) / NA;
      const ca = Math.cos(az);
      const sa = Math.sin(az);
      const k = 1 + ((alturas[v] / 65535) * K.HESC + K.HMIN) / K.R;
      for (let e = 0; e < 3; e++) pos[v * 3 + e] = (c * C[e] + s * (ca * e1[e] + sa * e2[e])) * k;
      uv[v * 2] = i / NA;
      uv[v * 2 + 1] = K.V0 + ((K.V1 - K.V0) * j) / NR;
    }
  }
  // sentido dos triângulos: para fora (decidido no primeiro, igual na grade)
  const a = new THREE.Vector3().fromArray(pos, 0);
  const b = new THREE.Vector3().fromArray(pos, (NA + 1) * 3);
  const d = new THREE.Vector3().fromArray(pos, 3);
  const fora = b.sub(a).cross(d.sub(a)).dot(a) > 0;
  let o = 0;
  for (let j = 0; j < NR; j++) {
    for (let i = 0; i < NA; i++) {
      const p = j * (NA + 1) + i;
      const q = p + 1;
      const r = p + NA + 1;
      const t = r + 1;
      if (fora) idx.set([p, r, q, q, r, t], o);
      else idx.set([p, q, r, q, t, r], o);
      o += 6;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export interface RecursosDaLuaLocal {
  geometria: THREE.BufferGeometry;
  cor: THREE.Texture;
  normal: THREE.Texture;
}

/** o maior lado dos dois mapas (a normal, 4096×2048): aparelho com teto menor fica com a Lua global */
export const LADO_DA_LUA_LOCAL_PX = 4096;
/**
 * quanto a local pode segurar a cortina DEPOIS de a Lua global estar pronta.
 * Não é espera fixa: local pronta (ou caída) não espera nada, e antes de a
 * global chegar a cortina já estava fechada por ela.
 */
export const ESPERA_DA_LUA_LOCAL_S = 3;

export interface OpcoesDaLuaLocal {
  base: string;
  /** o teto de textura do aparelho (o mesmo dos mapas globais) */
  maxTextureSize?: number;
  /** o sinal da sessão: cai junto com o Director */
  sinal?: AbortSignal;
  carregarTextura?: CarregadorDeTextura;
  /** só os testes: o fetch das alturas */
  buscar?: typeof fetch;
}

type Estado = 'nada' | 'carregando' | 'pronta' | 'falhou' | 'desistiu' | 'semCapacidade';

/**
 * A CARGA — pedida quando o plano entra na tela. As duas imagens passam
 * pelo carregador, pela vez da imagem (uma decodificação e uma subida por
 * vez) e pelo cancelamento da casa. Sem byte nenhum há `PRAZO_SEM_BYTES_S`
 * ela desiste, como um lote de corpo. Falha, desistência ou aparelho sem
 * teto deixam a Lua global sozinha; o que chegar depois de um cancelamento
 * é descartado aqui, nunca mostrado.
 */
export class LuaLocal {
  estado: Estado = 'nada';
  recursos: RecursosDaLuaLocal | null = null;
  private readonly opcoes: OpcoesDaLuaLocal;
  private readonly carregar: CarregadorDeTextura;
  private readonly vez: VezDaImagem;
  /** o cancelamento DESTA tentativa (o da sessão o dispara também) */
  private corte: AbortController | null = null;
  private ultimoByteS = Number.NaN;
  private chegouByte = false;

  constructor(opcoes: OpcoesDaLuaLocal) {
    this.opcoes = opcoes;
    this.carregar = opcoes.carregarTextura ?? carregarPelaRede;
    this.vez = vezDoCarregador(opcoes.carregarTextura);
    const teto = opcoes.maxTextureSize;
    if (typeof teto === 'number' && teto < LADO_DA_LUA_LOCAL_PX) this.estado = 'semCapacidade';
  }

  get carregando(): boolean {
    return this.estado === 'carregando';
  }

  pedir(): void {
    if (this.estado !== 'nada' || this.opcoes.sinal?.aborted) return;
    this.estado = 'carregando';
    this.ultimoByteS = Number.NaN;
    this.chegouByte = true;
    const corte = new AbortController();
    this.corte = corte;
    this.opcoes.sinal?.addEventListener('abort', () => corte.abort(), { once: true, signal: corte.signal });
    const sinal = corte.signal;
    const pasta = `${this.opcoes.base}${PASTA}`;
    const aoChegar = () => {
      this.chegouByte = true;
    };
    const imagem = async (nome: string, cor: boolean): Promise<THREE.Texture> => {
      let segura = false;
      let pedida: Promise<void> | undefined;
      const aVez = (aoAndar?: () => void) =>
        (pedida ??= this.vez.vez(sinal, aoAndar).then(() => {
          segura = true;
          if (sinal.aborted) throw new Error('carga cancelada');
        }));
      try {
        const tex = await this.carregar(`${pasta}${nome}`, sinal, aoChegar, aVez);
        try {
          await aVez(aoChegar);
          if (cor) tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = ANISOTROPIA_DOS_MAPAS;
          if (this.vez.ligada) await this.vez.subir(tex, sinal);
        } catch (erro) {
          descartarTextura(tex);
          throw erro;
        }
        return tex;
      } finally {
        if (segura) this.vez.liberar();
      }
    };
    const alturas = (this.opcoes.buscar ?? fetch)(`${pasta}alturas.bin`, { signal: sinal }).then(async (r) => {
      if (!r.ok) throw new Error(`alturas.bin: HTTP ${r.status}`);
      const dado = await r.arrayBuffer();
      aoChegar();
      return geometriaDaLuaLocal(new Uint16Array(dado));
    });
    void Promise.allSettled([alturas, imagem('cor.webp', true), imagem('normal.webp', false)]).then((r) => {
      const [g, c, n] = r;
      // a tentativa ainda é a viva? (cancelada, solta ou trocada: o que chegou vai fora)
      const viva = this.corte === corte && !sinal.aborted;
      if (viva && g.status === 'fulfilled' && c.status === 'fulfilled' && n.status === 'fulfilled') {
        this.recursos = { geometria: g.value, cor: c.value, normal: n.value };
        this.estado = 'pronta';
        this.corte = null;
        return;
      }
      if (g.status === 'fulfilled') g.value.dispose();
      if (c.status === 'fulfilled') descartarTextura(c.value);
      if (n.status === 'fulfilled') descartarTextura(n.value);
      if (!viva) return;
      // uma parte caiu: as outras param já (não ficam descendo para ninguém)
      corte.abort();
      this.corte = null;
      this.estado = 'falhou';
      console.warn('[lua local] recurso falhou; a Lua global segue.', r.find((x) => x.status === 'rejected'));
    });
  }

  /** uma vez por tick do corpo: a carga muda há `PRAZO_SEM_BYTES_S` desiste */
  aoTick(tS: number): void {
    if (this.estado !== 'carregando') return;
    if (this.chegouByte || Number.isNaN(this.ultimoByteS)) {
      this.chegouByte = false;
      this.ultimoByteS = tS;
      return;
    }
    if (tS - this.ultimoByteS < PRAZO_SEM_BYTES_S) return;
    this.corte?.abort();
    this.corte = null;
    this.estado = 'desistiu';
    console.warn('[lua local] carga muda, desisti; a Lua global segue.');
  }

  /**
   * O filme acabou de fato: cancela o que desce, devolve o que subiu e volta
   * ao começo — a próxima sessão do filme pede de novo (também depois de
   * falha ou desistência).
   */
  soltar(): void {
    this.corte?.abort();
    this.corte = null;
    this.recursos?.geometria.dispose();
    if (this.recursos) {
      descartarTextura(this.recursos.cor);
      descartarTextura(this.recursos.normal);
    }
    this.recursos = null;
    if (this.estado !== 'semCapacidade') this.estado = 'nada';
  }

  dispose(): void {
    this.soltar();
  }
}
