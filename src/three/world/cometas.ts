// ============================================================
// OS COMETAS NA CENA — o lado three de `lib/cometas.ts`, no molde das
// sondas (`world/sondas.ts`): onde o núcleo está no instante vivo, o
// marcador e o nome (`projetarCometas`), de onde a câmera o olha ao
// chegar (`poseDoCometa`) e a linha da órbita (`OrbitasDosCometas`, a
// camada `nocometas`). A coma e as caudas moram em `caudasDosCometas.ts`.
//
// A REGRA DE ESCALA: o núcleo tem quilômetros. De longe ele é um
// MARCADOR de instrumento (o anel dos rótulos, que só brilha por cima);
// de perto, um corpo escuro do tamanho medido (`caudasDosCometas.ts`).
//
// O NOME, por decisão desta rodada: só aparece com o cometa em foco ou
// dentro de 6 UA do Sol — onde ele de fato "passa". Os oito o tempo
// todo poriam oito nomes a mais na vista de abertura (que o dono
// aprovou), quase todos a dezenas de UA, apagados.
//
// A LINHA, como a das sondas: só a do cometa EM FOCO — a cônica do
// conjunto osculante que vale na data (ver o cabeçalho de `lib/cometas`).
// ============================================================
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import {
  COMETAS,
  LIMIAR_DE_ATIVIDADE,
  anomaliaDaPosicao,
  brilhoRelativo,
  conjuntoVigente,
  estadoDoCometa,
  nomeConhecido,
  pontoDaConica,
  semieixo,
  type ConjuntoOsculante,
} from '../../lib/cometas';
import { classeEmTexto } from '../atlasConfig';
import { PRIORIDADE_DO_ROTULO, cessaoPorTamanhoAparente, projectForced, raioAparenteNdc } from './labels';
import type { StarLabel } from './labels';
import { LARGURA_DA_FITA_PX } from './orbitas';
import { naCena, poseDoSegmento, type PoseDaSonda } from './sondas';
import { kmParaPc } from '../escala';
import { raioDaCabecaKm } from './caudasDosCometas';

/** o prefixo da chave do rótulo de um cometa — o clique o reconhece */
export const CHAVE_DE_COMETA = 'cometa:';

/** a tinta do cometa: o verde-claro do C₂ da coma, pálido */
const COR_DA_ORBITA: readonly [number, number, number] = [0.6, 0.92, 0.72];
export const COR_DO_MARCADOR_DO_COMETA = 'rgba(176, 238, 200, 0.9)';

/** até onde (UA do Sol) o nome aparece sem foco */
const NOME_ATE_UA = 6;

/** onde o núcleo está na CENA no instante `jd` */
export function posicaoDoCometaNaCena(id: string, jd: number, out = new THREE.Vector3()): THREE.Vector3 | null {
  const e = estadoDoCometa(id, jd);
  return e ? naCena(e[0], e[1], e[2], out) : null;
}

/**
 * A CHEGADA NUM COMETA — o Sol, o núcleo e as caudas no mesmo quadro.
 * O segmento Sol→núcleo de lado (o quadro das sondas), mas o alvo é o
 * PRÓPRIO núcleo: a roda aproxima dele, e não de um ponto vazio do
 * segmento. A esfera de 0,85 vez a distância ao Sol põe o Sol à
 * esquerda, dentro do quadro, e deixa espaço às caudas, que apontam para fora. O piso do
 * zoom é três raios do núcleo: chega-se até ver o corpo escuro.
 */
const FRACAO_DO_RAIO = 0.85;
const CENTRO_NO_SEGMENTO = 1;
export function poseDoCometa(id: string, jd: number, raioDoNucleoKm: number | null): PoseDaSonda | null {
  const p = posicaoDoCometaNaCena(id, jd);
  if (!p) return null;
  return poseDoSegmento(p, FRACAO_DO_RAIO, CENTRO_NO_SEGMENTO, kmParaPc(Math.max(3 * (raioDoNucleoKm ?? 2), 5)));
}

/**
 * O DEGRAU DE PERTO DE UM COMETA (o "Aproximar" da ficha): a mesma
 * direção e o mesmo piso da chegada, com a esfera do tamanho da CABEÇA —
 * o núcleo no centro, a coma e o começo das caudas em quadro. A cabeça de
 * Halley no periélio de 1986 cabe em 10⁶ km; a dos outros cresce com a
 * raiz cúbica da atividade NAQUELA data (`brilhoRelativo`, a mesma
 * grandeza que acende as partículas): o volume da coma segue a produção.
 * Apagado, o cometa é só o núcleo, e o quadro é ele (três raios, o piso
 * do zoom); sem tamanho medido não há o que mostrar de perto (`null`).
 */
export function poseDoCometaDePerto(id: string, jd: number, raioDoNucleoKm: number | null): PoseDaSonda | null {
  const pose = poseDoCometa(id, jd, raioDoNucleoKm);
  const cabeca = raioDaCabecaAcesaKm(id, jd);
  if (!pose || cabeca === undefined) return null;
  if (cabeca !== null) return { ...pose, raio: kmParaPc(cabeca) };
  return raioDoNucleoKm ? { ...pose, raio: kmParaPc(3 * raioDoNucleoKm) } : null;
}

/** o raio da cabeça no instante `jd` (km); `null` = apagado, `undefined` = sem estado */
function raioDaCabecaAcesaKm(id: string, jd: number): number | null | undefined {
  const e = estadoDoCometa(id, jd);
  const cometa = COMETAS.find((c) => c.id === id);
  if (!e || !cometa) return undefined;
  const atividade = brilhoRelativo(cometa, Math.hypot(e[0], e[1], e[2]));
  return atividade > LIMIAR_DE_ATIVIDADE ? raioDaCabecaKm(atividade) : null;
}

/**
 * O QUE ENCHE O QUADRO DE UM COMETA (pc) — a cabeça acesa, ou o núcleo
 * medido quando apagado: a mesma esfera que o "Aproximar" enquadra. É a
 * régua da cessão por tamanho do nome dele, como o raio de um planeta
 * (crítica de 13/11: "Halley" era escrito branco sobre a própria cabeça).
 * `null` sem núcleo medido e apagado.
 */
export function raioDoCorpoDoCometaPc(id: string, jd: number): number | null {
  const cabeca = raioDaCabecaAcesaKm(id, jd);
  if (cabeca) return kmParaPc(cabeca);
  const km = COMETAS.find((c) => c.id === id)?.nucleo.km;
  return cabeca === null && km ? kmParaPc(km / 2) : null;
}

const _pos = new THREE.Vector3();
const AU_PC = naCena(1, 0, 0, new THREE.Vector3()).length();

/** OS NOMES E OS MARCADORES DOS COMETAS — o anel na posição viva */
export function projetarCometas(
  camera: THREE.PerspectiveCamera,
  jd: number,
  foco: string | null,
  comMarcador: boolean
): StarLabel[] {
  const out: StarLabel[] = [];
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
  for (const c of COMETAS) {
    if (!posicaoDoCometaNaCena(c.id, jd, _pos)) continue;
    if (c.id !== foco && _pos.length() > NOME_ATE_UA * AU_PC) continue;
    const l = projectForced(camera, nomeConhecido(c), '', _pos, `${CHAVE_DE_COMETA}${c.id}`);
    if (!l) continue;
    l.distPc = _pos.distanceTo(camera.position);
    // A LEI DOS PLANETAS (`projectCorpos`): o nome sai quando o corpo enche
    // a tela — e o corpo de um cometa aceso é a cabeça
    const raio = raioDoCorpoDoCometaPc(c.id, jd);
    const cessao = raio === null ? 1 : cessaoPorTamanhoAparente(raioAparenteNdc(raio, l.distPc, tanHalfFov));
    l.opacity = 0.95 * cessao;
    if (cessao <= 0) l.causaDoSumico = 'tamanho';
    l.detalhe = classeEmTexto(c.classe);
    l.prioridade = c.id === foco ? PRIORIDADE_DO_ROTULO.foco : PRIORIDADE_DO_ROTULO.cometa;
    if (comMarcador) {
      l.comAnel = true;
      l.corDoAnel = COR_DO_MARCADOR_DO_COMETA;
    }
    out.push(l);
  }
  return out;
}

/** pontos da cônica — a elipse pela anomalia excêntrica, que adensa
 *  perto do periélio, onde a curva dobra */
const PONTOS_DA_ORBITA = 1024;
/** a hipérbole (3I) se desenha até esta distância do Sol */
const HIPERBOLE_ATE_UA = 60;
const ALFA_DA_ORBITA = 0.75;

/** a anomalia da ponta da linha: meia volta, ou onde a hipérbole acaba */
function limiteDaLinha(c: ConjuntoOsculante): number {
  return c[2] < 1 ? Math.PI : Math.acosh((HIPERBOLE_ATE_UA / -semieixo(c) + 1) / c[2]);
}

/** as posições da linha de um conjunto, na cena */
export function amostrarOrbita(c: ConjuntoOsculante): Float64Array {
  const n = PONTOS_DA_ORBITA;
  const pts = new Float64Array((n + 1) * 3);
  const limite = limiteDaLinha(c);
  for (let i = 0; i <= n; i++) {
    const p = pontoDaConica(c, -limite + (2 * limite * i) / n);
    naCena(p[0], p[1], p[2], _pos).toArray(pts, i * 3);
  }
  return pts;
}

/**
 * OS SEGMENTOS DA LINHA contados do COMETA, que toma o lugar do ponto mais
 * perto dele. Entre dois pontos fixos o Halley ficava fora da própria linha (a
 * corda corta a curva); e contado do Sol, um ponto a 35 UA só tem ~300 km de
 * precisão na placa, mais que o núcleo inteiro. Além da ponta da hipérbole o
 * cometa não tem ponto, e a linha acaba onde acabava.
 */
export function segmentosPeloCometa(
  c: ConjuntoOsculante,
  pts: Float64Array,
  cometaUA: readonly number[],
  cometa: THREE.Vector3,
  out: Float32Array
): Float32Array {
  const n = PONTOS_DA_ORBITA;
  const limite = limiteDaLinha(c);
  const maisPerto = Math.round(((anomaliaDaPosicao(c, cometaUA) + limite) / (2 * limite)) * n);
  const fecha = c[2] < 1;
  for (let s = 0; s < n; s++) {
    for (let ponta = 0; ponta < 2; ponta++) {
      const i = s + ponta;
      const eOCometa = i === maisPerto || (fecha && i % n === maisPerto % n);
      const o = s * 6 + ponta * 3;
      out[o] = eOCometa ? 0 : pts[i * 3] - cometa.x;
      out[o + 1] = eOCometa ? 0 : pts[i * 3 + 1] - cometa.y;
      out[o + 2] = eOCometa ? 0 : pts[i * 3 + 2] - cometa.z;
    }
  }
  return out;
}

/**
 * A CAMADA DAS ÓRBITAS DOS COMETAS: a linha do cometa em foco. Os pontos da
 * cônica só mudam quando o conjunto que vale muda (Encke troca a cada 3,3
 * anos); os segmentos, quando o relógio anda.
 */
export class OrbitasDosCometas {
  readonly group = new THREE.Group();
  /** a gaveta (`nocometas`), escrita pelo director antes do `update` */
  ligado = true;
  /** o cometa em foco (a escada é a dona) */
  foco: string | null = null;
  private linha: Line2 | null = null;
  private geo: LineGeometry | null = null;
  private pontos: Float64Array | null = null;
  private jdEscrito = NaN;
  private material: LineMaterial | null = null;
  private conjuntoEscrito: ConjuntoOsculante | null = null;

  constructor() {
    this.group.name = 'cometas';
  }

  update(jd: number) {
    const c = this.ligado && this.foco ? conjuntoVigente(this.foco, jd) : null;
    if (!c) {
      if (this.linha) this.linha.visible = false;
      return;
    }
    if (c !== this.conjuntoEscrito) {
      this.conjuntoEscrito = c;
      this.pontos = amostrarOrbita(c);
      this.jdEscrito = NaN;
      this.geo?.dispose();
      this.geo = new LineGeometry();
      // os pontos de verdade entram logo abaixo, contados do cometa
      this.geo.setPositions(new Float32Array((PONTOS_DA_ORBITA + 1) * 3));
      if (!this.material) {
        this.material = new LineMaterial({
          color: new THREE.Color(COR_DA_ORBITA[0], COR_DA_ORBITA[1], COR_DA_ORBITA[2]),
          linewidth: LARGURA_DA_FITA_PX,
          transparent: true,
          opacity: ALFA_DA_ORBITA,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: true,
        });
      }
      if (this.linha) this.group.remove(this.linha);
      this.linha = new Line2(this.geo, this.material);
      // a caixa da geometria anda com o cometa, e a linha é uma só
      this.linha.frustumCulled = false;
      // logo depois das órbitas (8), com as sondas
      this.linha.renderOrder = 9;
      this.group.add(this.linha);
    }
    if (!this.linha) return;
    this.linha.visible = true;
    const cometa = jd === this.jdEscrito ? null : estadoDoCometa(this.foco!, jd);
    if (!cometa || !this.pontos || !this.geo) return;
    this.jdEscrito = jd;
    naCena(cometa[0], cometa[1], cometa[2], this.linha.position);
    const segmentos = (this.geo.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
    segmentosPeloCometa(c, this.pontos, cometa, this.linha.position, segmentos.array as Float32Array);
    segmentos.needsUpdate = true;
  }

  dispose() {
    this.geo?.dispose();
    this.material?.dispose();
  }
}
