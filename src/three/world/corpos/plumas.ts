// ============================================================
// OS JATOS DE ENCÉLADO (item 134/S4) — as plumas do polo sul, portadas
// do projeto Saturn do dono (`src/effects/plumes.ts`, lá em TSL/WebGPU).
//
// O QUE ATRAVESSA É A MATEMÁTICA, NÃO O CÓDIGO. Lá cada grão é integrado
// por um passe de COMPUTE a cada quadro; a casa é WebGL2/GLSL e não tem
// passe de compute. Aqui a nuvem é ASSADA UMA VEZ na CPU no estado
// ESTACIONÁRIO: cada grão nasce numa das oito fissuras, voa na gravidade
// 1/r² dele e é amostrado num instante ALEATÓRIO do próprio voo. Jato
// contínuo em regime é estacionário — o retrato sai o mesmo em qualquer
// instante; o que se perde é o movimento dos grãos, e o que se ganha é
// zero custo de CPU por quadro e captura reprodutível (a identidade A/B
// da casa não sobrevive a um relógio de parede dentro de uma camada).
//
// A LEI DA ESTRELA: aditivo, sem escrever profundidade — por isso o
// sprite é INSTRUMENTO no cadastro de escala (`src/three/escala.ts`,
// id `plumas-de-encelado`): o grão real tem mícrons, o sprite é o borrão
// de óptica que representa muitos.
//
// O FRAME é o LOCAL do corpo, o mesmo do mesh de superfície (a base IAU
// de `orientacaoNaCena.ts` com a escala do elipsoide): as fissuras ficam
// grudadas nas listras de tigre e o polo sul é o −Y local.
// ============================================================
import * as THREE from 'three';
import { elementosDe } from '../../../lib/atlas/kepler';
import type { QualityLevel } from '../../core/engine';
import type { Phase } from '../../fases';

/**
 * A gravidade local em raios/s², COPIADA dele (`GRAVITY = 0.16`). Não é
 * a de Encélado no SI: o tempo dele é acelerado ~600× (velocidade de
 * escape 0,566 raio/s contra os 239 m/s reais). O que importa para a
 * FORMA da nuvem é a razão v₀/v_escape, e ela é a mesma.
 */
const GRAVIDADE = 0.16;

/** As oito bocas — quatro listras de tigre, dois pés cada (o `jet % 8`). */
const JATOS = 8;

/** dt do integrador. Medido: 1,8 % de erro de distribuição contra dt=0,01. */
const PASSO_S = 0.08;

/**
 * QUANTOS GRÃOS POR TIER — METADE dos dele em cada degrau (`high` 262144,
 * `med` 65536, `low` 16384), e é decisão de custo declarada: o assar é
 * CPU na thread principal e é linear (medido: ~130 ms nos 131072 do
 * cinema, ~32 ms nos 32768), e o preenchimento aditivo a 4 raios já
 * custa +3,2 ms/quadro. A LUZ NÃO MUDA com o tier — quem a conserva é a
 * engorda do grão (ver `atualizar`); `cinema` é só a referência dela.
 */
export const PLUMAS_POR_TIER: Readonly<Record<QualityLevel, number>> = {
  cinema: 131072,
  alta: 32768,
  performance: 8192,
};

const PLUMAS_MAX = PLUMAS_POR_TIER.cinema;

/** a CPU que o assado adiantado toma por quadro, ms, e os grãos por passo dele (~0,5 ms) */
const FATIA_DO_ASSADO_MS = 2;
const GRAOS_POR_PASSO = 512;

/** O alfa por grão no tier de referência — o `0.055` dele. */
const DOSE_BASE = 0.055;

/**
 * DOIS DESENHOS DOS MESMOS JATOS (24/12/2026): o geral, de sempre, em todo o
 * app; e o do filme "O que a luz toca", que olha os jatos contra o Sol e lá o
 * geral virava um cone branco. Quem escolhe é o filme no ar, pelo plano que ele
 * tem — nunca o relógio, o endereço ou a posição da câmera. A visita ao Atlas a
 * partir do filme já é Atlas: volta ao geral. Os dois recebem a mesma luz
 * (`ganhoDoGlobo`), a mesma maré e o mesmo espalhamento; muda onde o grão nasce,
 * o tamanho do borrão e a luz que ele carrega.
 */
export const PLANO_DOS_JATOS = 'enceladoContraluz';

export function pedeJatosDoFilme(fase: Phase, planos: readonly { nome?: string }[]): boolean {
  return (fase === 'journey' || fase === 'end') && planos.some((p) => p.nome === PLANO_DOS_JATOS);
}

/**
 * No desenho do filme, o alfa do grão ao sair da boca: com a luz conservada (ver
 * o vertex) o jato inteiro soma bem menos, e este é o NÍVEL ESCOLHIDO por foto
 * (o dobro): contra o Sol só a raiz chega ao branco.
 */
const DOSE_DO_FILME = 0.11;

/**
 * FEIXES E NÉVOA, no desenho do filme: das oito bocas saem jatos finos dentro de um véu largo, como
 * nas fotos da Cassini em contraluz. No geral cada grão sorteia a direção num
 * leque só, e as oito bocas se fundem num cone. A parte dos grãos que vai no
 * feixe varia de boca para boca (0,4 a 1,6 vez `FEIXE.parte`), e cada boca tem
 * a inclinação dela. `abre` é a largura do leque, `boca` o espalhamento da
 * saída em longitude e latitude (rad). São escolhas de desenho, não medidas.
 */
const FEIXE = { parte: 0.27, abre: 0.045, boca: [0.12, 0.03] } as const;
const NEVOA = { abre: 0.75, boca: [0.6, 0.14] } as const;
const INCLINACAO_DA_BOCA = 0.25;

/**
 * O RUÍDO POR ÍNDICE (nunca sequencial): o grão `i` tem os mesmos
 * números em qualquer tier, então assar um prefixo maior depois é
 * incremental e a nuvem não muda de forma quando a qualidade sobe.
 */
function ruido(i: number, k: number): number {
  let t = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2545f491);
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}

/** desvio de −0,87 a 0,87 em sino (três sorteios), para o jato não ter borda dura */
const leque = (i: number, k: number) =>
  Math.sqrt(3) * ((ruido(i, k) + ruido(i, k + 11) + ruido(i, k + 13)) / 3 - 0.5);

/** as oito bocas em volta do polo sul, cada uma com lugar, inclinação e força próprios */
const BOCAS = Array.from({ length: JATOS }, (_, j) => ({
  lon: (j / JATOS) * Math.PI * 2 + (ruido(j, 9) - 0.5) * 0.35,
  lat: -Math.PI / 2 + 0.08 + ruido(j, 10) * 0.13,
  parteNoFeixe: FEIXE.parte * (0.4 + 1.2 * ruido(j, 12)),
  inclinaX: (ruido(j, 17) - 0.5) * INCLINACAO_DA_BOCA,
  inclinaZ: (ruido(j, 18) - 0.5) * INCLINACAO_DA_BOCA,
}));

/** onde e como o grão nasce: o lugar da boca, o desvio da direção e a semente do borrão */
const nascimento = { lon: 0, lat: 0, desvioX: 0, desvioZ: 0, semente: 0 };

function nascerNoGeral(i: number) {
  nascimento.lon = ((i % JATOS) / JATOS) * Math.PI * 2 + ruido(i, 0) * 0.6;
  nascimento.lat = -Math.PI / 2 + 0.1 + ruido(i, 1) * 0.14;
  nascimento.desvioX = (ruido(i, 2) - 0.5) * 0.45;
  nascimento.desvioZ = (ruido(i, 3) - 0.5) * 0.45;
  nascimento.semente = ruido(i, 7);
}

function nascerNoFilme(i: number) {
  const boca = BOCAS[i % JATOS];
  const noFeixe = ruido(i, 8) < boca.parteNoFeixe;
  const saida = noFeixe ? FEIXE : NEVOA;
  nascimento.lon = boca.lon + (ruido(i, 0) - 0.5) * saida.boca[0];
  nascimento.lat = boca.lat + (ruido(i, 1) - 0.5) * saida.boca[1];
  nascimento.desvioX = leque(i, 2) * saida.abre + boca.inclinaX;
  nascimento.desvioZ = leque(i, 3) * saida.abre + boca.inclinaZ;
  // o tamanho do borrão: miúdo no feixe, para ele sair fino; largo na névoa
  nascimento.semente = noFeixe ? ruido(i, 7) * 0.3 : 0.3 + ruido(i, 7) * 0.7;
}

/**
 * A ATIVIDADE DAS MARÉS (a `plumeActivityUniform` dele): o brilho oscila
 * 4:1 no ciclo diurno, mínimo no periastro e máximo no apoastro, quando
 * as listras são abertas pela flexão. A anomalia média sai dos elementos
 * da casa (Kepler; e = 0,0047 é degenerado em r/a, por isso é M e não r).
 * O atraso do pico em relação ao apoastro (Hedman 2013) NÃO entra — ele
 * mesmo o marca como não verificado.
 */
export function atividadeDasMares(jdTdb: number): number {
  const el = elementosDe('enceladus');
  if (!el || !Number.isFinite(jdTdb)) return 1;
  const grausM = el.elements.M0Deg + el.nDegPerDay * (jdTdb - el.elements.epochJD);
  return 0.625 - 0.375 * Math.cos(grausM * (Math.PI / 180));
}

const PLUMA_VERT = /* glsl */ `
attribute float aSemente;

uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uAlturaPx;
uniform float uDose;
uniform float uGrao;
uniform float uDoFilme;

varying float vAlfa;
varying vec3 vCor;

void main() {
  float alt = max(length(position) - 1.0, 0.0);
  vec3 paraCam = normalize(uCamLocal - position);
  // ESPALHAMENTO PARA A FRENTE do gelo (o fwd dele): o grão acende
  // contra a luz — 2,58 em contraluz total contra 0,18 de frente, os
  // 14× que fazem a foto PIA11688 existir e a de fase baixa não.
  float frente = pow(clamp(dot(paraCam, -uDirSolLocal), 0.0, 1.0), 3.0) * 2.4 + 0.18;
  vCor = mix(vec3(0.80, 0.90, 1.0), vec3(0.95, 0.97, 1.0), clamp(alt / 3.0, 0.0, 1.0));

  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // a escala do modelo (o raio a em pc) sai da própria coluna X — sem
  // uniform novo e sem chance de divergir da matriz que o corpo escreve
  float raioMundo = length((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vAlfa = exp(-alt / 1.4) * frente * uDose;
  float variacao = uDoFilme > 0.5 ? aSemente * 1.4 + 0.45 : aSemente * 0.7 + 0.65;
  float tam = clamp(alt * 0.05 + 0.015, 0.012, 0.16) * variacao * uGrao;
  float px = tam * raioMundo * uAlturaPx * projectionMatrix[1][1] * 0.5 / max(-mv.z, 1e-30);
  // teto de 48 px: POINTS grande trava o Mac a partir de 64 (lei da casa)
  gl_PointSize = clamp(px, 1.0, 48.0);
  // NO FILME O GRÃO GUARDA A LUZ DELE: o borrão que cresce na subida espalha a mesma luz
  // por mais área, a que tinha com 0,015 raio, ao sair da boca. Com o alfa fixo o
  // borrão de 0,16 somava 114× a luz da saída, e o jato virava um cone branco. A
  // conta usa o tamanho já preso ao piso e ao teto, então eles não mudam a luz.
  if (uDoFilme > 0.5) {
    float naBoca = 0.015 * uGrao * (px / tam) / gl_PointSize;
    vAlfa = frente * uDose * naBoca * naBoca;
  }
}
`;

const PLUMA_FRAG = /* glsl */ `
precision highp float;

varying float vAlfa;
varying vec3 vCor;

void main() {
  // O DISCO DELE, verbatim (smoothstep 0,5 -> 0,06 no raio): cheio até 6 % do
  // raio e apagado na borda. A gaussiana da poeira da casa (dust.ts)
  // deposita 2,6× mais luz por grão — seria a pluma dele mais forte.
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float i = 1.0 - smoothstep(0.06, 0.5, r);
  // aditivo (srcAlpha, um): a contribuição é cor·i·alfa, UM fator de
  // disco — o quadrado da poeira da casa apagaria o grão dele
  gl_FragColor = vec4(vCor, i * vAlfa);
}
`;

/** O que o corpo entrega por quadro — tudo já no frame local dele. */
export interface QuadroDasPlumas {
  dirSolLocal: THREE.Vector3;
  camLocal: THREE.Vector3;
  /** o `ganhoDoGlobo` do corpo — a pluma segue a exposição da visita */
  luzGanho: number;
  atividade: number;
  alturaPx: number;
  tier: QualityLevel;
  /** o desenho do filme no lugar do geral (`pedeJatosDoFilme`) */
  doFilme: boolean;
}

/** uma nuvem assada: cada desenho tem a dele, e a do filme só nasce se ele pedir */
class Nuvem {
  readonly geometria = new THREE.BufferGeometry();
  readonly posicoes = new Float32Array(PLUMAS_MAX * 3);
  readonly sementes = new Float32Array(PLUMAS_MAX);
  assados = 0;
  readonly nascer: (i: number) => void;

  constructor(nascer: (i: number) => void) {
    this.nascer = nascer;
    const pos = new THREE.BufferAttribute(this.posicoes, 3);
    const sem = new THREE.BufferAttribute(this.sementes, 1);
    pos.setUsage(THREE.DynamicDrawUsage);
    sem.setUsage(THREE.DynamicDrawUsage);
    this.geometria.setAttribute('position', pos);
    this.geometria.setAttribute('aSemente', sem);
    // o raio 6 é o do descarte dele (grão além disso renasce)
    this.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    this.geometria.setDrawRange(0, 0);
  }
}

export class PlumasDeEncelado {
  readonly pontos: THREE.Points;

  private readonly geral = new Nuvem(nascerNoGeral);
  private doFilme: Nuvem | null = null;
  private readonly material: THREE.ShaderMaterial;

  constructor() {
    this.material = new THREE.ShaderMaterial({
      vertexShader: PLUMA_VERT,
      fragmentShader: PLUMA_FRAG,
      uniforms: {
        uDirSolLocal: { value: new THREE.Vector3(1, 0, 0) },
        uCamLocal: { value: new THREE.Vector3(0, 0, 4) },
        uAlturaPx: { value: 1080 },
        uDose: { value: 0 },
        uGrao: { value: 1 },
        uDoFilme: { value: 0 },
      },
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      transparent: true,
    });

    this.pontos = new THREE.Points(this.geral.geometria, this.material);
    this.pontos.matrixAutoUpdate = false;
  }

  atualizar(q: QuadroDasPlumas) {
    const alvo = PLUMAS_POR_TIER[q.tier];
    const nuvem = this.nuvem(q.doFilme);
    if (alvo > nuvem.assados) this.assar(nuvem, alvo);
    nuvem.geometria.setDrawRange(0, alvo);
    this.pontos.geometry = nuvem.geometria;

    // GRÃO MAIOR, MENOS GRÃOS: a luz total é conservada exatamente
    // (n · dose · tam² = constante) com um número só — sem ele o tier
    // performance seria uma pluma 16× mais fraca, dois universos.
    const grao = Math.cbrt(PLUMAS_MAX / alvo);
    const u = this.material.uniforms;
    (u.uDirSolLocal.value as THREE.Vector3).copy(q.dirSolLocal);
    (u.uCamLocal.value as THREE.Vector3).copy(q.camLocal);
    u.uAlturaPx.value = q.alturaPx;
    u.uGrao.value = grao;
    u.uDoFilme.value = q.doFilme ? 1 : 0;
    u.uDose.value = (q.doFilme ? DOSE_DO_FILME : DOSE_BASE) * grao * q.atividade * q.luzGanho;
  }

  private nuvem(doFilme: boolean): Nuvem {
    return doFilme ? (this.doFilme ??= new Nuvem(nascerNoFilme)) : this.geral;
  }

  /**
   * O ASSADO ADIANTADO, em fatias: com o corpo já pedido e os jatos ainda
   * fora de cena (`RochosoResolvido.atualizar`). Inteiro no quadro da chegada
   * ele travava 115 ms o corte de Encélado; o que faltar até lá, `atualizar`
   * termina de uma vez. O ruído é por índice: a nuvem sai a mesma. No filme,
   * pronta a dele, segue a geral: a visita ao Atlas troca de nuvem em cena.
   */
  assarUmPouco(tier: QualityLevel, doFilme: boolean) {
    const alvo = PLUMAS_POR_TIER[tier];
    const t0 = performance.now();
    for (const nuvem of doFilme ? [this.nuvem(true), this.geral] : [this.geral]) {
      while (nuvem.assados < alvo && performance.now() - t0 < FATIA_DO_ASSADO_MS) {
        this.assar(nuvem, Math.min(alvo, nuvem.assados + GRAOS_POR_PASSO));
      }
    }
  }

  /** A NUVEM EM REGIME, dos `assados` até `n` — ver o cabeçalho. */
  private assar(nuvem: Nuvem, n: number) {
    for (let i = nuvem.assados; i < n; i++) {
      nuvem.nascer(i);
      const { lon, lat } = nascimento;
      const cl = Math.cos(lat);
      const ox = cl * Math.cos(lon);
      const oy = Math.sin(lat);
      const oz = cl * Math.sin(lon);
      // o −0,30 em Y é dele: inclina o jato para o eixo do polo
      let dx = ox + nascimento.desvioX;
      let dy = oy - 0.3;
      let dz = oz + nascimento.desvioZ;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= inv;
      dy *= inv;
      dz *= inv;
      // 0,32..0,58 contra a escape 0,566: quase todos voltam, os mais
      // rápidos escapam — são eles que alimentam o anel E (fase S5)
      const v0 = ruido(i, 4) * 0.26 + 0.32;
      const vida = ruido(i, 5) * 5 + 5;
      const fase = ruido(i, 6) * vida;
      const bx = ox * 1.002;
      const by = oy * 1.002;
      const bz = oz * 1.002;
      const wx = dx * v0;
      const wy = dy * v0;
      const wz = dz * v0;
      let px = bx;
      let py = by;
      let pz = bz;
      let vx = wx;
      let vy = wy;
      let vz = wz;
      const passos = Math.max(1, Math.ceil(fase / PASSO_S));
      const dt = fase / passos;
      for (let k = 0; k < passos; k++) {
        px += vx * dt;
        py += vy * dt;
        pz += vz * dt;
        const r2 = px * px + py * py + pz * pz;
        // caiu de volta ou escapou: o grão RENASCE na mesma boca — é o
        // respawn dele, e é o que mantém o regime estacionário
        if (r2 < 0.990025 || r2 > 36) {
          px = bx; py = by; pz = bz;
          vx = wx; vy = wy; vz = wz;
          continue;
        }
        const g = (GRAVIDADE * dt) / (r2 * Math.sqrt(r2));
        vx -= px * g;
        vy -= py * g;
        vz -= pz * g;
      }
      nuvem.posicoes[i * 3] = px;
      nuvem.posicoes[i * 3 + 1] = py;
      nuvem.posicoes[i * 3 + 2] = pz;
      nuvem.sementes[i] = nascimento.semente;
    }
    nuvem.assados = n;
    nuvem.geometria.attributes.position.needsUpdate = true;
    nuvem.geometria.attributes.aSemente.needsUpdate = true;
  }

  dispose() {
    this.geral.geometria.dispose();
    this.doFilme?.geometria.dispose();
    this.material.dispose();
  }
}
