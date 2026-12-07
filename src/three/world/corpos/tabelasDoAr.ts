// ============================================================
// O GERADOR DAS TABELAS DO AR (AR 6, P2a) — a pré-conta de Bruneton (2017)
// num contexto WebGL2 PRÓPRIO, camada por camada, lida de volta em vetores.
// Sem three: a Terra monta as texturas dela com o que sai daqui.
//
// A casca (shaders de cada passada e a ordem delas) é a de
// atmosphere/model.cc (Copyright (c) 2017 Eric Bruneton, BSD de 3
// cláusulas; o aviso inteiro está em shaders/terra/bruneton/). Trocas:
//  - geometry shader (gl_Layer) → uma camada por vez (framebufferTextureLayer
//    + uniforme `layer`);
//  - CAMINHO DE EXTENSÕES: só EXT_color_buffer_half_float; todas as tabelas
//    em RGBA16F; a mistura por alvo vira a passada dividida em duas (alvos
//    sem mistura, depois os com mistura). É o que roda em mais lugares; o
//    P1b mediu ≤ 0,15% contra o caminho em float32;
//  - contorno "duaspassadas" SEMPRE ligado (o D3D11 desta placa compila
//    errado a segunda de duas leituras de tabela na mesma função, P1d): na
//    2ª ordem a densidade e a irradiância indireta rodam duas vezes, cada
//    uma com uma só tabela de ordem 1 e a outra trocada por zeros, a da
//    névoa lida primeiro, somadas por mistura; a luz refletida pelo chão
//    entra só na primeira metade da densidade (a segunda lê irradiância
//    zero). Só encanamento; nenhuma fórmula da fonte muda;
//  - os seis espectros de cada trio vão por uniforme (U_*), e ATMOSPHERE é
//    um #define que monta a struct com eles.
// ============================================================
import type { CamadaDeDensidade, EspectrosDoTrio, PedidoDoAr, Trio } from '../../../lib/atlas/arTabelado';
import { DEFINICOES_GLSL } from '../../shaders/terra/bruneton/definicoesGlsl';
import { FUNCOES_GLSL } from '../../shaders/terra/bruneton/funcoesGlsl';

/** A unidade de comprimento dos shaders (length_unit_in_meters do demo.cc). */
const UNIDADE_M = 1000;

/** Comentários fora (têm HTML e caracteres fora do ASCII, que o GLSL ES não aceita). */
const limparGLSL = (txt: string) =>
  txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/[^\n\x20-\x7E]/g, ' ');

const num = (x: number) => {
  if (!Number.isFinite(x)) throw new Error(`tabelasDoAr: número inválido ${x}`);
  return x.toExponential(10);
};

function trocarUma(txt: string, de: string, para: string, rotulo: string): string {
  const k = txt.split(de).length - 1;
  if (k !== 1) throw new Error(`tabelasDoAr: ${rotulo} encontrado ${k} vezes (esperado 1)`);
  return txt.replace(de, () => para);
}

/** A leitura das duas tabelas de ordem 1 em GetScattering (functions.glsl); o contorno põe a da névoa primeiro. */
const LEITURA_ORDEM1 = `    IrradianceSpectrum rayleigh = GetScattering(
        atmosphere, single_rayleigh_scattering_texture, r, mu, mu_s, nu,
        ray_r_mu_intersects_ground);
    IrradianceSpectrum mie = GetScattering(
        atmosphere, single_mie_scattering_texture, r, mu, mu_s, nu,
        ray_r_mu_intersects_ground);`;

/** Os uniformes dos seis espectros, na ordem dos campos da struct; os coeficientes vão em m⁻¹ × unidade. */
const UNIFORMES: readonly [keyof EspectrosDoTrio, string, boolean][] = [
  ['solar', 'U_solar', false],
  ['rayleigh', 'U_rayleigh', true],
  ['mieEspalhamento', 'U_mie_s', true],
  ['mieExtincao', 'U_mie_e', true],
  ['absorcao', 'U_absorption', true],
  ['albedo', 'U_albedo', false],
];

/** Os valores dos uniformes U_* de um trio. */
export function uniformesDoTrio(e: EspectrosDoTrio): Record<string, Float32Array> {
  return Object.fromEntries(
    UNIFORMES.map(([campo, u, coef]) => [u, new Float32Array(e[campo].map((v) => v * (coef ? UNIDADE_M : 1)))]),
  );
}

/**
 * O texto GLSL pronto para receber um `main`: cabeçalho, definitions.glsl,
 * a struct por uniforme e functions.glsl. `primeiroANevoa` troca a ordem
 * das duas leituras de ordem 1 (a metade do contorno do D3D11).
 */
export function fonteDoAr(p: PedidoDoAr, primeiroANevoa = false): string {
  return (
    '#version 300 es\n' +
    'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\n' +
    corpoDaFonteDoAr(p, primeiroANevoa)
  );
}

/** O mesmo texto de `fonteDoAr` sem `#version` nem `precision`, para um shader do three (que já os põe). */
export function corpoDaFonteDoAr(p: PedidoDoAr, primeiroANevoa = false): string {
  const T = p.tamanhos;
  const camada = (c: CamadaDeDensidade) =>
    `DensityProfileLayer(${num(c[0] / UNIDADE_M)},${num(c[1])},${num(c[2] * UNIDADE_M)},${num(c[3] * UNIDADE_M)},${num(c[4])})`;
  const perfil = (cs: readonly CamadaDeDensidade[]) => {
    const a = [...cs];
    while (a.length < 2) a.unshift([0, 0, 0, 0, 0]);
    return `DensityProfile(DensityProfileLayer[2](${camada(a[0])},${camada(a[1])}))`;
  };
  let fun = limparGLSL(FUNCOES_GLSL);
  if (p.direcoes !== 16) fun = trocarUma(fun, 'const int SAMPLE_COUNT = 16;', `const int SAMPLE_COUNT = ${p.direcoes};`, 'SAMPLE_COUNT');
  if (primeiroANevoa) {
    const l = LEITURA_ORDEM1.split('\n');
    fun = trocarUma(fun, LEITURA_ORDEM1, [...l.slice(3), ...l.slice(0, 3)].join('\n'), 'leitura de ordem 1');
  }
  return (
    '#define IN(x) const in x\n#define OUT(x) out x\n#define TEMPLATE(x)\n#define TEMPLATE_ARGUMENT(x)\n#define assert(x)\n' +
    `const int TRANSMITTANCE_TEXTURE_WIDTH = ${T.TW};\nconst int TRANSMITTANCE_TEXTURE_HEIGHT = ${T.TH};\n` +
    `const int SCATTERING_TEXTURE_R_SIZE = ${T.R};\nconst int SCATTERING_TEXTURE_MU_SIZE = ${T.MU};\n` +
    `const int SCATTERING_TEXTURE_MU_S_SIZE = ${T.MU_S};\nconst int SCATTERING_TEXTURE_NU_SIZE = ${T.NU};\n` +
    `const int IRRADIANCE_TEXTURE_WIDTH = ${T.IW};\nconst int IRRADIANCE_TEXTURE_HEIGHT = ${T.IH};\n` +
    '#define COMBINED_SCATTERING_TEXTURES\n' +
    // a tabela de transmitância guarda τ e a leitura faz exp(−τ): em RGBA16F exp(−τ) zera e GetTransmittance divide 0/0
    '#define PROFUNDIDADE_OPTICA_NA_TABELA\n' +
    (p.fase === 'HG' ? '#define FASE_HG\n' : '') +
    limparGLSL(DEFINICOES_GLSL) +
    '\n' +
    UNIFORMES.map(([, u]) => `uniform vec3 ${u};\n`).join('') +
    '#define ATMOSPHERE AtmosphereParameters(U_solar, ' +
    `${num(p.raioAngularDoSol)}, ${num(p.raioDoChaoM / UNIDADE_M)}, ${num(p.raioDoTopoM / UNIDADE_M)}, ` +
    `${perfil(p.densidadeRayleigh)}, U_rayleigh, ${perfil(p.densidadeMie)}, U_mie_s, U_mie_e, ${num(p.gDaNevoa)}, ` +
    `${perfil(p.densidadeAbsorcao)}, U_absorption, U_albedo, ${num(Math.cos(p.zenitalMaximoDoSol))})\n` +
    fun
  );
}

// ---------------- shaders-casca (model.cc) ----------------
const VS = '#version 300 es\nlayout(location = 0) in vec2 vertex;\nvoid main() { gl_Position = vec4(vertex, 0.0, 1.0); }';
const CASCA = {
  transmittance: `
    layout(location = 0) out vec3 transmittance;
    void main() {
      transmittance = ComputeTransmittanceToTopAtmosphereBoundaryTexture(ATMOSPHERE, gl_FragCoord.xy);
    }`,
  directIrradiance: `
    layout(location = 0) out vec3 delta_irradiance;
    layout(location = 1) out vec3 irradiance;
    uniform sampler2D transmittance_texture;
    void main() {
      delta_irradiance = ComputeDirectIrradianceTexture(ATMOSPHERE, transmittance_texture, gl_FragCoord.xy);
      irradiance = vec3(0.0);
    }`,
  singleScattering: `
    layout(location = 0) out vec3 delta_rayleigh;
    layout(location = 1) out vec3 delta_mie;
    layout(location = 2) out vec4 scattering;
    uniform mat3 luminance_from_radiance;
    uniform sampler2D transmittance_texture;
    uniform int layer;
    void main() {
      ComputeSingleScatteringTexture(ATMOSPHERE, transmittance_texture, vec3(gl_FragCoord.xy, float(layer) + 0.5),
          delta_rayleigh, delta_mie);
      scattering = vec4(luminance_from_radiance * delta_rayleigh.rgb, (luminance_from_radiance * delta_mie).r);
    }`,
  scatteringDensity: `
    layout(location = 0) out vec3 scattering_density;
    uniform sampler2D transmittance_texture;
    uniform sampler3D single_rayleigh_scattering_texture;
    uniform sampler3D single_mie_scattering_texture;
    uniform sampler3D multiple_scattering_texture;
    uniform sampler2D irradiance_texture;
    uniform int scattering_order;
    uniform int layer;
    void main() {
      scattering_density = ComputeScatteringDensityTexture(ATMOSPHERE, transmittance_texture,
          single_rayleigh_scattering_texture, single_mie_scattering_texture, multiple_scattering_texture,
          irradiance_texture, vec3(gl_FragCoord.xy, float(layer) + 0.5), scattering_order);
    }`,
  indirectIrradiance: `
    layout(location = 0) out vec3 delta_irradiance;
    layout(location = 1) out vec3 irradiance;
    uniform mat3 luminance_from_radiance;
    uniform sampler3D single_rayleigh_scattering_texture;
    uniform sampler3D single_mie_scattering_texture;
    uniform sampler3D multiple_scattering_texture;
    uniform int scattering_order;
    void main() {
      delta_irradiance = ComputeIndirectIrradianceTexture(ATMOSPHERE, single_rayleigh_scattering_texture,
          single_mie_scattering_texture, multiple_scattering_texture, gl_FragCoord.xy, scattering_order);
      irradiance = luminance_from_radiance * delta_irradiance;
    }`,
  multipleScattering: `
    layout(location = 0) out vec3 delta_multiple_scattering;
    layout(location = 1) out vec4 scattering;
    uniform mat3 luminance_from_radiance;
    uniform sampler2D transmittance_texture;
    uniform sampler3D scattering_density_texture;
    uniform int layer;
    void main() {
      float nu;
      delta_multiple_scattering = ComputeMultipleScatteringTexture(ATMOSPHERE, transmittance_texture,
          scattering_density_texture, vec3(gl_FragCoord.xy, float(layer) + 0.5), nu);
      scattering = vec4(luminance_from_radiance * delta_multiple_scattering.rgb / RayleighPhaseFunction(nu), 0.0);
    }`,
};
type NomeDaCasca = keyof typeof CASCA;

/** O texto de todos os shaders do pré-cálculo (o vértice, as cascas e as duas fontes), para a chave das tabelas. */
export function textoDoPreCalculo(p: PedidoDoAr): string {
  return [VS, ...Object.values(CASCA), fonteDoAr(p), fonteDoAr(p, true)].join('\n');
}

/** Meia precisão → número, por tabela de 65 536 entradas. */
let MEIA: Float32Array | null = null;
function tabelaDaMeia(): Float32Array {
  if (MEIA) return MEIA;
  MEIA = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 0x8000 ? -1 : 1;
    const e = (h >> 10) & 31;
    const f = h & 1023;
    MEIA[h] = e === 0 ? s * 2 ** -14 * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + f / 1024);
  }
  return MEIA;
}

/** As tabelas lidas de volta, RGBA por texel (x mais rápido, depois y, depois camada). */
export interface TabelasDoAr {
  /** TW × TH, profundidade óptica até o topo do ar (τ) em 680/550/440 nm; a leitura faz exp(−τ). */
  transmitancia: Float32Array;
  /** (NU·MU_S) × MU × R, combinada: rgb = Rayleigh + múltiplo, a = névoa simples do canal vermelho. */
  espalhamento: Float32Array;
  /** IW × IH, irradiância indireta. */
  irradiancia: Float32Array;
  largura: { W: number; H: number; D: number };
  /** O caminho de extensões e de mistura que rodou, e os tempos (ms); `conta` é o envio dos comandos, a espera pela placa cai na `leitura`. */
  caminho: string;
  ms: { compilar: number; conta: number; leitura: number };
}

/** Multiplicadores por canal aplicados na leitura (o branco de `fatoresDoBranco`); a transmitância não muda. */
export interface FatoresDaLeitura {
  espalhamento: Trio;
  irradiancia: Trio;
}

/**
 * Faz a pré-conta num contexto WebGL2 próprio e devolve as tabelas; o
 * contexto é solto ao fim, com sucesso ou erro.
 */
export function gerarTabelasDoAr(p: PedidoDoAr, fatores?: FatoresDaLeitura): TabelasDoAr {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('tabelasDoAr: sem WebGL2');
  const criados: { tex: WebGLTexture[]; prog: WebGLProgram[]; sh: WebGLShader[] } = { tex: [], prog: [], sh: [] };
  try {
    if (!gl.getExtension('EXT_color_buffer_half_float')) throw new Error('tabelasDoAr: sem EXT_color_buffer_half_float');
    return gerar(gl, p, fatores, criados);
  } finally {
    for (const t of criados.tex) gl.deleteTexture(t);
    for (const s of criados.sh) gl.deleteShader(s);
    for (const q of criados.prog) gl.deleteProgram(q);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

type Tex = { t: WebGLTexture; alvo: number };

function gerar(
  gl: WebGL2RenderingContext,
  p: PedidoDoAr,
  fatores: FatoresDaLeitura | undefined,
  criados: { tex: WebGLTexture[]; prog: WebGLProgram[]; sh: WebGLShader[] },
): TabelasDoAr {
  const T = p.tamanhos;
  const W = T.NU * T.MU_S, H = T.MU, D = T.R;
  const t0 = performance.now();

  // ---- programas: um conjunto para todos os trios, e as duas metades "névoa primeiro" do contorno
  const programa = (cab: string, nome: NomeDaCasca) => {
    const q = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, cab + CASCA[nome]]] as const) {
      const s = gl.createShader(tipo);
      if (!s) throw new Error('tabelasDoAr: createShader');
      criados.sh.push(s);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(q, s);
    }
    gl.linkProgram(q);
    criados.prog.push(q);
    return { q, nome };
  };
  const cab = fonteDoAr(p), cabNevoa = fonteDoAr(p, true);
  const pr = {
    transmittance: programa(cab, 'transmittance'),
    directIrradiance: programa(cab, 'directIrradiance'),
    singleScattering: programa(cab, 'singleScattering'),
    scatteringDensity: programa(cab, 'scatteringDensity'),
    indirectIrradiance: programa(cab, 'indirectIrradiance'),
    multipleScattering: programa(cab, 'multipleScattering'),
    densidadeNevoa: programa(cabNevoa, 'scatteringDensity'),
    irradianciaNevoa: programa(cabNevoa, 'indirectIrradiance'),
  };
  // conferir depois de pedir todos deixa o motor compilar em paralelo
  for (const { q, nome } of Object.values(pr)) {
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) {
      const logs = (gl.getAttachedShaders(q) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' | ');
      throw new Error(`tabelasDoAr: programa ${nome}: contexto perdido ${gl.isContextLost()} | ${logs} | ${gl.getProgramInfoLog(q)}`.slice(0, 1500));
    }
  }
  const t1 = performance.now();

  // ---- tabelas, todas RGBA16F
  const tex = (alvo: number, w: number, h: number, d: number): Tex => {
    const t = gl.createTexture();
    criados.tex.push(t);
    gl.bindTexture(alvo, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(alvo, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(alvo, k, gl.CLAMP_TO_EDGE);
    if (alvo === gl.TEXTURE_3D) gl.texStorage3D(alvo, 1, gl.RGBA16F, w, h, d);
    else gl.texStorage2D(alvo, 1, gl.RGBA16F, w, h);
    return { t, alvo };
  };
  const tex2 = (w: number, h: number) => tex(gl.TEXTURE_2D, w, h, 1);
  const tex3 = () => tex(gl.TEXTURE_3D, W, H, D);
  const transmitancia = tex2(T.TW, T.TH), irradiancia = tex2(T.IW, T.IH), espalhamento = tex3();
  const dIrr = tex2(T.IW, T.IH), dRay = tex3(), dMie = tex3(), dDens = tex3(), zero = tex3(), chaoZero = tex2(T.IW, T.IH);
  const dMult = dRay;
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

  const quad = gl.createVertexArray();
  const vbo = gl.createBuffer();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.bindVertexArray(null);

  const AT = (i: number) => gl.COLOR_ATTACHMENT0 + i;
  const anexar = (i: number, t: Tex | null, camada = 0) => {
    if (!t) gl.framebufferTexture2D(gl.FRAMEBUFFER, AT(i), gl.TEXTURE_2D, null, 0);
    else if (t.alvo === gl.TEXTURE_3D) gl.framebufferTextureLayer(gl.FRAMEBUFFER, AT(i), t.t, 0, camada);
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, AT(i), gl.TEXTURE_2D, t.t, 0);
  };
  let buffers: number[] = [];
  const drawBuffers = (n: number) => {
    buffers = Array.from({ length: n }, (_, i) => AT(i));
    gl.drawBuffers(buffers);
  };
  let espectro: Record<string, Float32Array> = {};
  const usar = (q: WebGLProgram) => {
    gl.useProgram(q);
    for (const [u, v] of Object.entries(espectro)) gl.uniform3fv(gl.getUniformLocation(q, u), v);
  };
  // unidades de textura: limpa todas e liga só as do passo (evita laço de realimentação)
  const ligar = (q: WebGLProgram, texs: [string, Tex][]) => {
    for (let u = 0; u < 6; u++) {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindTexture(gl.TEXTURE_3D, null);
    }
    texs.forEach(([nome, t], u) => {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(t.alvo, t.t);
      gl.uniform1i(gl.getUniformLocation(q, nome), u);
    });
  };
  let caminhoMistura = 'nenhuma mistura mista';
  // a mistura por alvo do model.cc sem OES_draw_buffers_indexed: a passada dividida em duas
  const desenhar = (mistura: boolean[]) => {
    gl.bindVertexArray(quad);
    const algum = mistura.some((b) => b);
    const todos = mistura.length === buffers.length && mistura.every((b) => b);
    if (!algum) {
      gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (todos) {
      gl.enable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    } else {
      caminhoMistura = 'passada dividida em duas';
      const todosBuf = buffers;
      gl.disable(gl.BLEND);
      gl.drawBuffers(todosBuf.map((b, i) => (mistura[i] ? gl.NONE : b)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      gl.drawBuffers(todosBuf.map((b, i) => (mistura[i] ? b : gl.NONE)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
      gl.drawBuffers(todosBuf);
    }
    gl.bindVertexArray(null);
  };
  const inteiro = (q: WebGLProgram, n: string, v: number) => gl.uniform1i(gl.getUniformLocation(q, n), v);
  const fazerTransmitancia = () => {
    anexar(0, transmitancia);
    drawBuffers(1);
    gl.viewport(0, 0, T.TW, T.TH);
    usar(pr.transmittance.q);
    ligar(pr.transmittance.q, []);
    desenhar([]);
  };

  // ---- a pré-conta (Model::Precompute de model.cc), um trio por passada
  gl.blendEquationSeparate(gl.FUNC_ADD, gl.FUNC_ADD);
  gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE);
  p.passadas.forEach((passada, k) => {
    const blend = k > 0;
    espectro = uniformesDoTrio(passada.espectros);
    const mat = (q: WebGLProgram) =>
      gl.uniformMatrix3fv(gl.getUniformLocation(q, 'luminance_from_radiance'), true, new Float32Array(passada.matriz));
    fazerTransmitancia();
    // irradiância direta
    anexar(0, dIrr);
    anexar(1, irradiancia);
    drawBuffers(2);
    gl.viewport(0, 0, T.IW, T.IH);
    usar(pr.directIrradiance.q);
    ligar(pr.directIrradiance.q, [['transmittance_texture', transmitancia]]);
    desenhar([false, blend]);
    // espalhamento simples
    gl.viewport(0, 0, W, H);
    const ps = pr.singleScattering.q;
    usar(ps);
    mat(ps);
    ligar(ps, [['transmittance_texture', transmitancia]]);
    for (let camada = 0; camada < D; ++camada) {
      anexar(0, dRay, camada);
      anexar(1, dMie, camada);
      anexar(2, espalhamento, camada);
      if (camada === 0) drawBuffers(3);
      inteiro(ps, 'layer', camada);
      desenhar([false, false, blend]);
      gl.flush();
    }
    for (let ordem = 2; ordem <= p.ordens; ++ordem) {
      const duas = ordem === 2;
      // densidade de espalhamento; na 2ª ordem, primeiro o ar com a névoa trocada por zeros
      anexar(1, null);
      anexar(2, null);
      drawBuffers(1);
      gl.viewport(0, 0, W, H);
      const pd = pr.scatteringDensity.q;
      usar(pd);
      ligar(pd, [
        ['transmittance_texture', transmitancia],
        ['single_rayleigh_scattering_texture', dRay],
        ['single_mie_scattering_texture', duas ? zero : dMie],
        ['multiple_scattering_texture', dMult],
        ['irradiance_texture', dIrr],
      ]);
      inteiro(pd, 'scattering_order', ordem);
      for (let camada = 0; camada < D; ++camada) {
        anexar(0, dDens, camada);
        inteiro(pd, 'layer', camada);
        desenhar([]);
        gl.flush();
      }
      if (duas) {
        // ... depois a névoa lida primeiro, com o ar trocado por zeros, somada por mistura
        const po = pr.densidadeNevoa.q;
        usar(po);
        ligar(po, [
          ['transmittance_texture', transmitancia],
          ['single_rayleigh_scattering_texture', zero],
          ['single_mie_scattering_texture', dMie],
          ['multiple_scattering_texture', zero],
          // o chão refletido já entrou na primeira metade: aqui a irradiância é zero, senão conta duas vezes
          ['irradiance_texture', chaoZero],
        ]);
        inteiro(po, 'scattering_order', ordem);
        for (let camada = 0; camada < D; ++camada) {
          anexar(0, dDens, camada);
          inteiro(po, 'layer', camada);
          desenhar([true]);
          gl.flush();
        }
      }
      // irradiância indireta (o mesmo contorno na leitura de ordem 1)
      anexar(0, dIrr);
      anexar(1, irradiancia);
      drawBuffers(2);
      gl.viewport(0, 0, T.IW, T.IH);
      const pi = pr.indirectIrradiance.q;
      usar(pi);
      mat(pi);
      ligar(pi, [
        ['single_rayleigh_scattering_texture', dRay],
        ['single_mie_scattering_texture', duas ? zero : dMie],
        ['multiple_scattering_texture', dMult],
      ]);
      inteiro(pi, 'scattering_order', ordem - 1);
      desenhar([false, true]);
      if (duas) {
        const pio = pr.irradianciaNevoa.q;
        usar(pio);
        mat(pio);
        ligar(pio, [
          ['single_rayleigh_scattering_texture', zero],
          ['single_mie_scattering_texture', dMie],
          ['multiple_scattering_texture', zero],
        ]);
        inteiro(pio, 'scattering_order', ordem - 1);
        desenhar([true, true]);
      }
      // espalhamento múltiplo
      gl.viewport(0, 0, W, H);
      const pm = pr.multipleScattering.q;
      usar(pm);
      mat(pm);
      ligar(pm, [
        ['transmittance_texture', transmitancia],
        ['scattering_density_texture', dDens],
      ]);
      for (let camada = 0; camada < D; ++camada) {
        anexar(0, dMult, camada);
        anexar(1, espalhamento, camada);
        inteiro(pm, 'layer', camada);
        desenhar([false, true]);
        gl.flush();
      }
    }
    anexar(1, null);
    anexar(2, null);
  });
  // a transmitância que fica é a de 680/550/440 nm (model.cc refaz depois do laço)
  if (p.passadas.length > 1) {
    espectro = uniformesDoTrio(p.espectrosRGB);
    fazerTransmitancia();
  }
  const t2 = performance.now();

  // ---- leitura de volta, camada por camada, no tipo que a implementação declara
  const ler = (t: Tex, w: number, h: number, camada: number, destino: Float32Array, desvio: number) => {
    anexar(0, t, camada);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    const tipo = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE);
    const formato = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT);
    if (tipo === gl.HALF_FLOAT && formato === gl.RGBA) {
      const meia = new Uint16Array(4 * w * h);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.HALF_FLOAT, meia);
      const m = tabelaDaMeia();
      for (let i = 0; i < meia.length; i++) destino[desvio + i] = m[meia[i]];
    } else {
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, destino.subarray(desvio, desvio + 4 * w * h));
    }
  };
  anexar(1, null);
  drawBuffers(1);
  const vT = new Float32Array(4 * T.TW * T.TH);
  const vI = new Float32Array(4 * T.IW * T.IH);
  const vS = new Float32Array(4 * W * H * D);
  ler(transmitancia, T.TW, T.TH, 0, vT, 0);
  ler(irradiancia, T.IW, T.IH, 0, vI, 0);
  for (let camada = 0; camada < D; camada++) ler(espalhamento, W, H, camada, vS, 4 * W * H * camada);
  anexar(0, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fbo);
  gl.deleteVertexArray(quad);
  gl.deleteBuffer(vbo);
  const erro = gl.getError();
  if (erro !== gl.NO_ERROR) throw new Error(`tabelasDoAr: gl.getError ${erro}`);
  if (fatores) {
    const [er, eg, eb] = fatores.espalhamento;
    for (let i = 0; i < vS.length; i += 4) {
      vS[i] *= er;
      vS[i + 1] *= eg;
      vS[i + 2] *= eb;
      vS[i + 3] *= er;
    }
    for (let i = 0; i < vI.length; i += 4) for (let c = 0; c < 3; c++) vI[i + c] *= fatores.irradiancia[c];
  }
  return {
    transmitancia: vT,
    espalhamento: vS,
    irradiancia: vI,
    largura: { W, H, D },
    caminho: `EXT_color_buffer_half_float, RGBA16F, ${caminhoMistura}, contorno duaspassadas (densidade e irradiância indireta)`,
    ms: { compilar: t1 - t0, conta: t2 - t1, leitura: performance.now() - t2 },
  };
}
