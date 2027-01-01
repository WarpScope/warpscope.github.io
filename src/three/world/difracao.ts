// ============================================================
// A MANCHA DE DIFRAÇÃO — como a luz de um PONTO se espalha num instrumento,
// calculada aqui a partir da geometria da abertura, nunca de uma figura.
//
// A conta é a dos simuladores de telescópio (STPSF/POPPY, do STScI; Tiny Tim,
// do Hubble): a imagem de um ponto é |transformada de Fourier da abertura|²,
// uma por cor de luz, e a mancha vista é a soma delas. Aberturas de borda reta
// ou circular têm transformada exata: nada de FFT, de grade nem de serrilhado.
//
// Por cima dela, o ESPALHAMENTO fino (polimento do espelho; grãos do olho):
// um campo de grãos de luz (speckle) cuja posição cresce com o comprimento de
// onda — somado nas cores, vira as agulhas radiais que se veem nas fotos.
//
// A placa soma `AMOSTRAS` pares (cor, posição dentro do texel) uma vez por
// escolha, um passe por quadro, e a tabela guarda I·(1 + u²), u em λ/D: o que
// sobra da queda de 1/u² dos espinhos é quase plano, e o meio-float chega da
// borda ao centro.
//
// O QUE É FÍSICA E O QUE É GOSTO. A forma (raios, largura, cores) é a do
// instrumento. Gosto: a força do espalhamento fino, ajustada a olho contra as
// fotos da NASA, e o TAMANHO na tela — num telescópio estes raios ocupam
// segundos de arco, e aqui uma fração da altura do quadro.
// ============================================================
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { DesenhoDasEstrelas } from '../core/engine';

export type Abertura = Exclude<DesenhoDasEstrelas, 'cruz'>;

/** meia-largura da tabela, em λ/D a 550 nm */
export const MEIA_TABELA_LD = 520;
/** lado da tabela, em texels */
export const LADO_DA_TABELA = 1024;
const POR_PASSE = 8;
const PASSES = 32;
export const AMOSTRAS = POR_PASSE * PASSES;

/** O espelho do Webb (m), de `stpsf/constants.py`: centros de 9 dos 18
 *  segmentos (os outros 9 são os opostos), lado, e as três hastes onde elas
 *  cobrem espelho — centro, direção, meio-comprimento. */
const WEBB = {
  diametro: 6.603464,
  lado: 0.758826,
  apotema: 0.6544,
  centros: [
    [0, 1.3235], [1.146185, 0.66175], [1.146185, -0.66175],
    [0, 2.634719], [2.281734, 1.31736], [2.281734, -1.31736],
    [1.142963, 1.97967], [2.285926, 0], [1.142963, -1.97967],
  ],
  larguraDaHaste: 0.1224,
  hastes: [
    [0, 1.9786, 0, 1, 1.311],
    [0.95, -1.64545, 0.5, -0.866025, 1.14],
    [-0.95, -1.64545, -0.5, -0.866025, 1.14],
  ],
};

/** O Hubble em raios do espelho, das tabelas do Tiny Tim: furo do secundário,
 *  largura da haste e os três calços. */
const HUBBLE = {
  furo: 0.33,
  haste: 0.022,
  calco: 0.065,
  calcos: [[0.8921, 0], [-0.4615, 0.7555], [-0.4564, -0.7606]],
};

const f = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const areaDoWebb =
  18 * 1.5 * Math.sqrt(3) * WEBB.lado ** 2 - WEBB.hastes.reduce((s, h) => s + 2 * h[4] * WEBB.larguraDaHaste, 0);
const areaDoHubble =
  Math.PI * (1 - HUBBLE.furo ** 2 - 3 * HUBBLE.calco ** 2) - 4 * (1 - HUBBLE.furo) * HUBBLE.haste;

/** a intensidade de cada abertura no ponto `u` (λ/D), 1 no centro */
const ABERTURA: Record<Abertura, string> = {
  webb: /* glsl */ `
// um lado do hexágono e o oposto: a transformada exata de um polígono, lado a lado
float lados(vec2 k, vec2 v0, vec2 v1) {
  vec2 e = v1 - v0;
  return (k.y * e.x - k.x * e.y) * sinc(0.5 * dot(k, e)) * sin(0.5 * dot(k, v0 + v1));
}

float abertura(vec2 u) {
  vec2 k = u * ${f((2 * Math.PI) / WEBB.diametro)};
  const float L = ${f(WEBB.lado)};
  const float A = ${f(WEBB.apotema)};
  float hex = -2.0 / max(dot(k, k), 1e-6) * (lados(k, vec2(L, 0.0), vec2(0.5 * L, A))
    + lados(k, vec2(0.5 * L, A), vec2(-0.5 * L, A)) + lados(k, vec2(-0.5 * L, A), vec2(-L, 0.0)));
  float rede = 2.0 * (${WEBB.centros.map(([x, y]) => `cos(dot(k, vec2(${f(x)}, ${f(y)})))`).join('\n    + ')});
  vec2 campo = vec2(hex * rede, 0.0);
  ${WEBB.hastes
    .map(([x, y, dx, dy, m]) => `campo -= haste(k, vec2(${f(x)}, ${f(y)}), vec2(${f(dx)}, ${f(dy)}), ${f(m)}, ${f(WEBB.larguraDaHaste)});`)
    .join('\n  ')}
  return dot(campo, campo) / ${f(areaDoWebb ** 2)};
}`,
  hubble: /* glsl */ `
float abertura(vec2 u) {
  vec2 k = u * ${f(Math.PI)};
  float q = length(k);
  const float S = ${f(HUBBLE.furo)};
  float pi = ${f(Math.PI)};
  vec2 campo = vec2(pi * (disco(q) - S * S * disco(S * q)), 0.0);
  const float C = ${f((1 + HUBBLE.furo) / 2)};
  const float M = ${f((1 - HUBBLE.furo) / 2)};
  campo -= haste(k, vec2(C, 0.0), vec2(1.0, 0.0), M, ${f(HUBBLE.haste)});
  campo -= haste(k, vec2(-C, 0.0), vec2(1.0, 0.0), M, ${f(HUBBLE.haste)});
  campo -= haste(k, vec2(0.0, C), vec2(0.0, 1.0), M, ${f(HUBBLE.haste)});
  campo -= haste(k, vec2(0.0, -C), vec2(0.0, 1.0), M, ${f(HUBBLE.haste)});
  float calco = pi * ${f(HUBBLE.calco ** 2)} * disco(${f(HUBBLE.calco)} * q);
  ${HUBBLE.calcos
    .map(([x, y]) => `{ float w = dot(k, vec2(${f(x)}, ${f(y)})); campo -= calco * vec2(cos(w), sin(w)); }`)
    .join('\n  ')}
  return dot(campo, campo) / ${f(areaDoHubble ** 2)};
}`,
  olho: /* glsl */ `
float abertura(vec2 u) { float a = disco(${f(Math.PI)} * length(u)); return a * a; }`,
};

const fragDaMancha = (abertura: Abertura) => /* glsl */ `
precision highp float;
uniform float uLambda[${POR_PASSE}];  // 550 nm / λ
uniform vec3 uPeso[${POR_PASSE}];     // a cor desta luz, já dividida pelas amostras
uniform vec2 uTremor[${POR_PASSE}];
uniform vec4 uEspalha;                // força, joelho (λ/D), queda, tamanho do grão (λ/D)
varying vec2 vUv;

float sinc(float x) { return abs(x) < 1e-3 ? 1.0 - x * x / 6.0 : sin(x) / x; }

// 2·J1(x)/x — as aproximações racionais de Abramowitz & Stegun (9.4.4 e 9.4.6)
float disco(float x) {
  x = abs(x);
  if (x < 3.0) {
    float t = x * x / 9.0;
    return 2.0 * (0.5 + t * (-0.56249997 + t * (0.21093573 + t * (-0.03954289
      + t * (0.00443319 + t * (-0.00031761 + t * 0.00001109))))));
  }
  float t = 3.0 / x;
  float a = 0.79788456 + t * (0.00000156 + t * (0.01659667 + t * (0.00017105
    + t * (-0.00249511 + t * (0.00113653 - t * 0.00020033)))));
  float b = x - 2.35619449 + t * (0.12499612 + t * (0.00005650 + t * (-0.00637879
    + t * (0.00074348 + t * (0.00079824 - t * 0.00029166)))));
  return 2.0 * a * cos(b) / (x * sqrt(x));
}

vec2 haste(vec2 k, vec2 c, vec2 d, float meia, float larg) {
  float a = 2.0 * meia * larg * sinc(dot(k, d) * meia) * sinc((k.x * d.y - k.y * d.x) * 0.5 * larg);
  float fase = dot(k, c);
  return a * vec2(cos(fase), sin(fase));
}

${ABERTURA[abertura]}

// o grão de luz: o quadrado de um campo complexo ao acaso (a estatística do speckle)
vec2 sorte(vec2 p) {
  uvec2 q = uvec2(ivec2(p) + 32768) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  uint m = (n ^ (n >> 15)) * 2798796415u;
  vec2 r = vec2(float(n >> 8), float(m >> 8)) / 16777216.0;
  return sqrt(-2.0 * log(max(r.x, 1e-7))) * vec2(cos(6.2831853 * r.y), sin(6.2831853 * r.y));
}
float grao(vec2 p) {
  vec2 i = floor(p);
  vec2 t = p - i;
  vec2 a = t * t * (3.0 - 2.0 * t);
  vec2 c = mix(mix(sorte(i), sorte(i + vec2(1.0, 0.0)), a.x),
    mix(sorte(i + vec2(0.0, 1.0)), sorte(i + vec2(1.0, 1.0)), a.x), a.y);
  return dot(c, c) * 1.1;
}

void main() {
  vec3 soma = vec3(0.0);
  for (int i = 0; i < ${POR_PASSE}; i++) {
    vec2 u0 = (vUv * 2.0 - 1.0) * ${f(MEIA_TABELA_LD)} + uTremor[i] * ${f((2 * MEIA_TABELA_LD) / LADO_DA_TABELA)};
    vec2 u = u0 * uLambda[i];
    float borda = abertura(u);
    // liso perto do miolo (estourado, o grão viraria mancha), em agulhas longe dele
    float espalhado = uEspalha.x * pow(1.0 + dot(u, u) / (uEspalha.y * uEspalha.y), -0.5 * uEspalha.z)
      * mix(1.0, grao(u / uEspalha.w), 0.35 * smoothstep(40.0, 130.0, length(u)));
    soma += uPeso[i] * (borda + espalhado) * uLambda[i] * uLambda[i] * (1.0 + dot(u0, u0));
  }
  gl_FragColor = vec4(soma, 1.0);
}
`;

/** O espalhamento fino de cada instrumento: força, joelho, queda, grão. */
const ESPALHA: Record<Abertura, readonly [number, number, number, number]> = {
  webb: [4e-5, 18, 2.9, 8],
  hubble: [5e-5, 18, 2.7, 9],
  olho: [1e-4, 20, 2.5, 6],
};

/** a resposta do olho às cores puras (Wyman, Sloan e Shirley 2013), em sRGB linear */
function corPura(nm: number): [number, number, number] {
  const g = (m: number, a: number, b: number) => Math.exp(-0.5 * ((nm - m) * (nm < m ? a : b)) ** 2);
  const x = 0.362 * g(442, 0.0624, 0.0374) + 1.056 * g(599.8, 0.0264, 0.0323) - 0.065 * g(501.1, 0.049, 0.0382);
  const y = 0.821 * g(568.8, 0.0213, 0.0247) + 0.286 * g(530.9, 0.0613, 0.0322);
  const z = 1.217 * g(437, 0.0845, 0.0278) + 0.681 * g(459, 0.0385, 0.0725);
  return [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ];
}

/** As amostras: cor de 410 a 690 nm em passos iguais, posição no texel por uma
 *  sequência de baixa discrepância (R2). Os pesos somam branco. */
export function amostrasDaLuz() {
  const lista = Array.from({ length: AMOSTRAS }, (_, i) => {
    const nm = 410 + (280 * (i + 0.5)) / AMOSTRAS;
    return {
      razao: 550 / nm,
      cor: corPura(nm),
      tremor: [((i * 0.7548776662) % 1) - 0.5, ((i * 0.5698402909) % 1) - 0.5] as const,
    };
  });
  const branco = [0, 1, 2].map((c) => lista.reduce((s, a) => s + a.cor[c], 0));
  return lista.map((a) => ({ ...a, cor: a.cor.map((v, c) => v / branco[c]) }));
}

/** A tabela de uma abertura, calculada na placa aos poucos: um `passo` por quadro. */
export class ManchaDeDifracao {
  private readonly alvo = new THREE.WebGLRenderTarget(LADO_DA_TABELA, LADO_DA_TABELA, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
  });
  private quad: FullScreenQuad | null;
  private readonly luz = amostrasDaLuz();
  private feitos = 0;
  readonly abertura: Abertura;

  constructor(abertura: Abertura) {
    this.abertura = abertura;
    this.quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: fragDaMancha(abertura),
        uniforms: {
          uLambda: { value: new Array(POR_PASSE).fill(1) },
          uPeso: { value: Array.from({ length: POR_PASSE }, () => new THREE.Vector3()) },
          uTremor: { value: Array.from({ length: POR_PASSE }, () => new THREE.Vector2()) },
          uEspalha: { value: new THREE.Vector4(...ESPALHA[abertura]) },
        },
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        transparent: true,
      })
    );
  }

  get textura(): THREE.Texture {
    return this.alvo.texture;
  }

  get pronta(): boolean {
    return this.feitos === PASSES;
  }

  /** soma mais um passe; devolve se a tabela está pronta */
  passo(renderer: THREE.WebGLRenderer): boolean {
    if (!this.quad) return true;
    const u = (this.quad.material as THREE.ShaderMaterial).uniforms;
    for (let i = 0; i < POR_PASSE; i++) {
      // as cores de um passe espalhadas pelo espectro
      const a = this.luz[i * PASSES + this.feitos];
      u.uLambda.value[i] = a.razao;
      u.uPeso.value[i].set(a.cor[0], a.cor[1], a.cor[2]);
      u.uTremor.value[i].set(a.tremor[0], a.tremor[1]);
    }
    const antes = renderer.getRenderTarget();
    const limpava = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.alvo);
    if (this.feitos === 0) renderer.clear();
    this.feitos++;
    this.alvo.texture.generateMipmaps = this.pronta;
    this.quad.render(renderer);
    renderer.setRenderTarget(antes);
    renderer.autoClear = limpava;
    if (this.pronta) this.largarOPasse();
    return this.pronta;
  }

  private largarOPasse(): void {
    (this.quad?.material as THREE.Material | undefined)?.dispose();
    this.quad?.dispose();
    this.quad = null;
  }

  dispose(): void {
    this.largarOPasse();
    this.alvo.dispose();
  }
}

/** o nível mais fino da tabela no miolo da mancha: perto do que uma tela de 1080 linhas pede (1,6) */
const NIVEL_DO_MIOLO = 2;

/** A mancha no ponto `p` (raio 1 na borda desenhada, `borda` em λ/D), comprimida e
 *  apagada na beirada. Pede o `GLSL_COMPRESSAO` antes. */
export const GLSL_MANCHA = /* glsl */ `
uniform sampler2D uMancha; // I·(1 + u²), u em λ/D
vec3 manchaNoPixel(vec2 p, vec3 cor, float luzDela, float borda, float meiaPx, float joelho) {
  float r = length(p);
  float u = r * borda;
  // o nível pela conta, e não pela derivada: o miolo fica sempre no da tela
  // comum, senão a malha dos espelhos aparece nas telas de alta definição
  float nivel = max(log2(borda / meiaPx * ${(LADO_DA_TABELA / (2 * MEIA_TABELA_LD)).toFixed(6)}), mix(${NIVEL_DO_MIOLO.toFixed(1)}, 0.0, smoothstep(60.0, 110.0, u)));
  vec3 luz = cor * textureLod(uMancha, p * borda * ${(0.5 / MEIA_TABELA_LD).toFixed(8)} + 0.5, nivel).rgb * luzDela / (1.0 + u * u);
  // a compressão no canal mais forte guarda a cor da estrela e a dos raios
  float pico = max(max(luz.r, luz.g), max(luz.b, 1e-9));
  return luz / pico * comprimir3(vec3(pico), joelho).r * (1.0 - smoothstep(0.45, 1.0, r));
}
`;

// ─── A LUZ DA ESTRELA NA MANCHA ──────────────────────────────────────────

/** Por instrumento: a luz da estrela no teto da lei (m = −1,5), e o joelho
 *  da compressão. De gosto, nas pranchas de 31/12. */
const LUZ: Record<Abertura, { readonly noTeto: number; readonly joelho: number }> = {
  webb: { noTeto: 1.5e5, joelho: 0.08 },
  hubble: { noTeto: 1.5e5, joelho: 0.08 },
  olho: { noTeto: 3e4, joelho: 0.05 },
};
/** o halo macio do campo ao lado da mancha, que já traz a névoa dela */
export const HALO_COM_A_MANCHA = 0.7;
/** meia-largura da tabela inteira na tela, em fração da altura do quadro */
const OCUPACAO_DA_TABELA = 0.16;
/** até onde a mancha de luz `l` ainda se vê: √l · isto, em λ/D (a queda é 1/u²) */
const ALCANCE_POR_RAIZ_DA_LUZ = 4.7;

/** A mancha de uma estrela tantas magnitudes abaixo do teto da lei (acima dele, a
 *  do teto: nenhuma estrela cresce sem fim): a luz, o raio desenhado em λ/D e a
 *  meia-largura na tela, em fração da altura. Pura. */
export function manchaDaEstrela(abertura: Abertura, magnitudesAbaixoDoTeto: number) {
  const luz = LUZ[abertura].noTeto * Math.pow(10, -0.4 * Math.max(0, magnitudesAbaixoDoTeto));
  const borda = Math.min(MEIA_TABELA_LD, ALCANCE_POR_RAIZ_DA_LUZ * Math.sqrt(luz));
  return { luz, borda, meia: (OCUPACAO_DA_TABELA * borda) / MEIA_TABELA_LD, joelho: LUZ[abertura].joelho };
}
