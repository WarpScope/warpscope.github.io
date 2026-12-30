// ============================================================
// Shaders do campo estelar — pontos com tamanho/brilho por
// magnitude, cor por B-V, extinção pelo gás e spikes de difração.
// ============================================================
import {
  GLSL_NOISE,
  GLSL_GALAXY,
  GLSL_DENSITY_LOCAL,
  GLSL_STAR_COLOR,
  GLSL_STAR_PSF,
  GLSL_COMPRESSAO,
} from './common';
import { GLSL_ORION_BASE } from '../world/nebulosaDeOrion';
import { glslNumber } from '../glslNumber';
import { lerBetaDaEmissao } from '../luzDaCasa';
import { BRANQUEAMENTO_MEIA_ALTURA, FRACAO_DOS_ESPINHOS, LIMIAR_DO_CLARAO } from '../estrela';
import { GLSL_PONTO_NA_BORDA, GLSL_PONTO_NA_BORDA_VARYINGS } from './pontoNaBorda';
import { ESTRELAS_SEGUEM_A_LENTE, pontoSegueALente } from './estrelasDaLente';
import * as THREE from 'three';

// ─── OS ANÉIS NO CAMINHO DO PONTO (13/11) ────────────────────────────────
// O anel com perfil não escreve profundidade e desenha ANTES das estrelas:
// sem isto, o ponto atrás do anel B saía inteiro. A lei é a do clarão
// (`transmitanciaDosAneis`, world/clarao.ts) — a mesma do `ANEL_FRAG`:
//   τ = −ln(max(1 − ā, PISO_DA_TRANSMISSAO)) · fatorTau(r),
//   μ = max(|d·n|, PISO_DO_MU), T = e^{−τ/μ}  (T = 1 onde ā < LIMIAR —
//   o `discard` do material).
// Os números moram AQUI e a CPU os importa; as tabelas (a soma acumulada
// de α por caixa e o fatorTau) são as da CPU, numa textura só, e a GPU as
// lê sem filtro (`texelFetch`): o vértice dá o MESMO número que a CPU dá
// ao clarão da mesma estrela. Com `uAnelLigado` = 0 nada roda e o ponto
// sai bit a bit o de antes.

/** o `discard` do `ANEL_FRAG`: abaixo deste α o anel não desenha */
export const LIMIAR_DO_ANEL = 0.004;
/** o piso do cosseno de visada do `ANEL_FRAG` (rasante sem divisão por 0) */
export const PISO_DO_MU_DO_ANEL = 0.02;
/** o piso de 1 − α do `tauDaOpacidade` (α = 1 sem log de zero) */
export const PISO_DA_TRANSMISSAO_DO_ANEL = 1e-3;
/** o lado da tabela do fatorTau, amostrado em [rInt, rExt]: ~9 km por
 *  amostra contra a transição mais curta (Cassini, 120 km) */
export const AMOSTRAS_DO_FATOR_TAU = 8192;
/** a largura da textura das tabelas (o mínimo que todo WebGL2 aceita é 2048) */
export const LARGURA_DA_TABELA_DO_ANEL = 1024;

const tabelaVazia = new THREE.DataTexture(new Float32Array(1), 1, 1, THREE.RedFormat, THREE.FloatType);
tabelaVazia.needsUpdate = true;

/** os uniforms do anel no caminho — os MESMOS objetos em todo desenhista de
 *  ponto estelar; quem escreve é `escreverAneisNosPontos` (clarao.ts) */
export const UNIFORMES_DOS_ANEIS = {
  /** 0 = nenhum anel com perfil desenhado: o termo nem roda */
  uAnelLigado: { value: 0 },
  /** (centro − câmera) em raios do corpo, subtraído em float64 na CPU */
  uAnelCentro: { value: new THREE.Vector3() },
  /** a normal do plano do anel (unitária) */
  uAnelPolo: { value: new THREE.Vector3(0, 0, 1) },
  /** o raio do corpo em pc (a régua de `uAnelCentro`) */
  uAnelRaioPc: { value: 1 },
  /** os raios da malha (rInt, rExt), em raios do corpo */
  uAnelRaios: { value: new THREE.Vector2(1, 2) },
  /** x = caixas por raio do corpo, y = a caixa de rInt, z = caixas */
  uAnelCaixas: { value: new THREE.Vector3(1, 0, 1) },
  /** o ângulo de um pixel do buffer (a pegada do mipmap); 0 = filtro linear */
  uAnelRadPorPx: { value: 0 },
  /** onde começa a tabela do fatorTau na textura (índice de texel) */
  uAnelBaseDoTau: { value: 0 },
  /** R32F: a soma acumulada de α (em bytes) e, depois, o fatorTau */
  uAnelTabela: { value: tabelaVazia as THREE.Texture },
};

/** O termo em GLSL: `transmitanciaDosAneis(alvo − câmera, em pc)`. */
export const GLSL_ANEIS_NO_CAMINHO = /* glsl */ `
uniform float uAnelLigado;
uniform vec3 uAnelCentro;
uniform vec3 uAnelPolo;
uniform float uAnelRaioPc;
uniform vec2 uAnelRaios;
uniform vec3 uAnelCaixas;
uniform float uAnelRadPorPx;
uniform float uAnelBaseDoTau;
uniform sampler2D uAnelTabela;
float tabelaDoAnel(int i) {
  return texelFetch(uAnelTabela, ivec2(i % ${LARGURA_DA_TABELA_DO_ANEL}, i / ${LARGURA_DA_TABELA_DO_ANEL}), 0).r;
}
float transmitanciaDosAneis(vec3 rel) {
  float l = length(rel);
  if (!(l > 0.0)) return 1.0;
  vec3 d = rel / l;
  float dn = dot(d, uAnelPolo);
  if (dn == 0.0) return 1.0;
  // tudo em raios do corpo: o plano a t da câmera, ENTRE ela e a estrela
  float t = dot(uAnelCentro, uAnelPolo) / dn;
  if (!(t > 0.0 && t < l / uAnelRaioPc)) return 1.0;
  vec3 h = d * t - uAnelCentro;
  float r = length(h);
  if (!(r > uAnelRaios.x && r < uAnelRaios.y)) return 1.0;
  float mu = max(abs(dn), ${glslNumber(PISO_DO_MU_DO_ANEL)});
  float x = (r - uAnelRaios.x) * uAnelCaixas.x + uAnelCaixas.y;
  float erd = dot(h, d) / r;
  float w = max(uAnelRadPorPx * t * sqrt(1.0 + (erd / mu) * (erd / mu)) * uAnelCaixas.x, 1.0);
  // α médio na pegada = (∫ de x − w/2 a x + w/2) / w, a soma acumulada
  // interpolada; a parte inteira subtrai inteiros exatos (bytes somados)
  float xa = x - 0.5 * w;
  float xb = x + 0.5 * w;
  int ia = int(clamp(floor(xa), 0.0, uAnelCaixas.z - 1.0));
  int ib = int(clamp(floor(xb), 0.0, uAnelCaixas.z - 1.0));
  float sa = tabelaDoAnel(ia);
  float sb = tabelaDoAnel(ib);
  float alfa = ((sb - sa) + (xb - float(ib)) * (tabelaDoAnel(ib + 1) - sb)
    - (xa - float(ia)) * (tabelaDoAnel(ia + 1) - sa)) / (255.0 * w);
  if (alfa < ${glslNumber(LIMIAR_DO_ANEL)}) return 1.0;
  float k = (r - uAnelRaios.x) / (uAnelRaios.y - uAnelRaios.x) * ${glslNumber(AMOSTRAS_DO_FATOR_TAU - 1)};
  int k0 = min(int(floor(k)), ${AMOSTRAS_DO_FATOR_TAU - 2});
  int base = int(uAnelBaseDoTau);
  float f0 = tabelaDoAnel(base + k0);
  float fz = f0 + (k - float(k0)) * (tabelaDoAnel(base + k0 + 1) - f0);
  float tau = -log(max(1.0 - alfa, ${glslNumber(PISO_DA_TRANSMISSAO_DO_ANEL)})) * fz;
  return exp(-tau / mu);
}
`;

/**
 * O β da compressão na emissão, resolvido UMA vez — e aqui, que é o módulo
 * dono do fragment que o consome. Os três materiais que desenham ponto
 * estelar (`world/stars.ts`, `world/wrappedStars.ts`,
 * `world/planetas/planetas.ts`) o leem daqui em vez de cada um ler a URL.
 *
 * O guarda de `window` não é paranoia: `vitest.config.ts` roda em
 * `environment: 'node'`, e `planetas.test.ts` importa esta cadeia inteira.
 */
export const BETA_DA_EMISSAO = lerBetaDaEmissao(
  typeof window === 'undefined' ? '' : window.location.search
);

// STAR_VERT é do CAMPO DE CATÁLOGO e só dele (`stars.ts:36`). As cascas
// procedurais têm vertex próprio e compartilham só o STAR_FRAG
// (`wrappedStars.ts:495`) — é por isso que os dois atributos por estrela
// da Onda 3 entram aqui sem tocar em `wrappedStars.ts` (risco 6 do mapa
// da casa: as cascas têm fade fixo em 1 e a cadeia catálogo↔cascas não
// pode mudar).
// (Os dois canais por estrela da Onda 3 saíram do TEXTO do vertex no M2
// da LEI-DA-ESTRELA: `aFade` morreu com a política de dominância — quem
// responde pelo clarão das fortes é a camada da asa (world/clarao.ts),
// que soma óptica POR CIMA e não pede cessão ao ponto. `aFocus` VOLTOU
// ao shader em 12/11 (piloto "toda estrela é um lugar"): é a CESSÃO do
// ponto à estrela que ganha corpo (`director/estrelasNoQuadro.ts`, a
// mesma fórmula do Sol-ponto). Zero em toda estrela sem corpo, e
// `alpha *= 1.0 - 0.0` é exato — o céu sai bit a bit o de antes.)
export const STAR_VERT = /* glsl */ `
attribute float aLogLum;
attribute float aCi;
// 1 = esta estrela está NA FRENTE de todas as nuvens moleculares vivas
// da visada; 0 = há nuvem entre ela e o Sol (item 37). O campo desenha em
// DUAS passadas com o MESMO buffer, uma de cada lado do quad
// multiplicativo das nuvens: as extintas antes dele — essa extinção é a
// certa —, as livres depois. Sem isto o multiply cai sobre o framebuffer
// inteiro e apaga metade da luz de quem está NA FRENTE da nuvem (medido:
// 49,7% numa estrela a 56,5 pc, com a nuvem mais próxima a 121 pc).
attribute float aNaFrenteDasNuvens;
/** 0..1 — quanto o ponto cede ao corpo resolvido da MESMA estrela */
attribute float aFocus;
/** 0 = a passada de trás (a de sempre) · 1 = a passada da frente */
uniform float uLado;

uniform vec3 uCamPos;
uniform float uScreenH;
uniform float uExpoM0;  // magnitude aparente que satura o pico da PSF
uniform float uSigmaPx; // largura da PSF em px a 1080p (o "instrumento")
uniform float uTau;
uniform float uFade;
// INVARIÂNCIA DE APARÊNCIA (parte 2): o pico por pixel de buffer cai
// com pr², e o tonemap (côncavo no pé) esmaga valores pequenos ANTES de
// o olho integrar — a mesma estrela sai mais fraca em retina ("no modo
// performance as estrelas parece que brilham um pocuo mais" — dono).
// ×pr² aqui devolve a cada pixel do buffer o MESMO valor do pixel de
// referência: aparência idêntica em qualquer resolução, só mais nítida.
uniform float uPr2;

varying vec3 vColor;
varying float vSigma;  // sigma da PSF em fração do meio-sprite
varying float vPeak;   // pico da PSF × atenuação total — TODO o resto deriva dele
${GLSL_PONTO_NA_BORDA_VARYINGS}

${GLSL_NOISE}
${GLSL_GALAXY}
${GLSL_DENSITY_LOCAL}
${GLSL_ORION_BASE}
${GLSL_STAR_COLOR}
${GLSL_STAR_PSF}
${GLSL_PONTO_NA_BORDA}
${GLSL_ANEIS_NO_CAMINHO}

void main() {
  // A PASSADA PRIMEIRO, antes de qualquer conta: quem não é desta
  // passada sai do clip e não rasteriza nada. É o preço do conserto do
  // item 37 — uma busca de atributo e uma comparação por estrela na
  // passada que a descarta.
  if (aNaFrenteDasNuvens != uLado) {
    // fora do clip em z, e com TODO varying escrito: um driver que ainda
    // assim rasterizasse o ponto (o piso de 1 px do
    // ALIASED_POINT_SIZE_RANGE) depositaria zero, nunca NaN
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    vSigma = 1.0;
    vPeak = 0.0;
    vCentroPx = vec2(0.0);
    vMeiaPx = 1.0;
    return;
  }
  vec3 worldPos = position;
  float dist = length(worldPos - uCamPos);

  // Magnitude aparente RECALCULADA da posição da câmera. logLum é
  // 0,4·(4,85 − M_V), então M_V = 4,85 − 2,5·logLum e
  // m = M_V + 5·log10(d) − 5. Custa um log2 e dois mads — o preço de
  // "as estrelas reagem a onde eu estou" é praticamente zero; o que era
  // caro no desenho antigo não era a conta, era a resposta errada.
  float m = -0.15 - 2.5 * aLogLum + 5.0 * (log2(max(dist, 1e-3)) * 0.30103);

  // A lei da PSF é compartilhada (GLSL_STAR_PSF, common.ts) — a mesma
  // para o catálogo e para as cascas procedurais.
  float size; float peak; float sigmaFrac;
  starPSF(m, uExpoM0, uSigmaPx, uScreenH, size, peak, sigmaFrac);
  float alpha = 1.0;

  // extinção interestelar: gás entre a câmera e a estrela a apaga e
  // avermelha — só para estrelas com presença real na tela; num ponto
  // subpixel tênue o avermelhamento é ilegível e o mini-raymarch de
  // 6 amostras custaria ~80% do custo total do campo estelar
  vec3 absorb = size > 3.0 ? extinction(uCamPos, worldPos, uTau) : vec3(1.0);
  vec3 col = bvToColor(aCi) * absorb;
  float vis = (absorb.r + absorb.g + absorb.b) / 3.0;
  alpha *= mix(1.0, vis, 0.5);
  // A NUVEM MOLECULAR DE ÓRION (world/nebulosaDeOrion.ts) tapa de verdade
  // as estrelas atrás dela: a coluna da câmera à estrela, MENOS a do Sol
  // à estrela — a magnitude do catálogo já traz o apagamento visto daqui.
  // Só com a câmera na vizinhança dela: longe, o termo nem roda e o
  // caminho das estrelas é o de sempre. O clarão lê a MESMA função
  vec4 daNuvem = orPelaNuvem(uCamPos, worldPos);
  alpha *= daNuvem.a;
  col *= daNuvem.rgb;
  alpha *= uFade; // some ao deixar a vizinhança solar
  alpha *= 1.0 - aFocus; // cede ao corpo da estrela (piloto 12/11)
  // o anel com perfil no caminho a apaga pela opacidade DELE (a lei do
  // clarão); sem anel desenhado o termo nem roda
  if (uAnelLigado > 0.5) alpha *= transmitanciaDosAneis(worldPos - uCamPos);

  vColor = col;
  vSigma = sigmaFrac;
  // A ATENUAÇÃO INTEIRA vive num fator só (alpha) e vPeak a carrega para
  // TODOS os termos do fragment — núcleo, halo, espinhos e branqueamento
  // derivam dele. É a lição da caçada adversarial da Onda 3, preservada
  // depois que o segundo varying (vSat) morreu no M2: quem acrescentar
  // atenuação nova a alpha a dá a todos os termos sem pensar nisso.
  // E vPeak já sai na RÉGUA DE REFERÊNCIA (×uPr2): depósito, gatilhos e
  // doses ficam invariantes de resolução de uma vez.
  vPeak = peak * alpha * uPr2;

  vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = size;
  prenderPontoNoClip(uScreenH);
}
`;

export const STAR_FRAG = /* glsl */ `
precision highp float;

varying vec3 vColor;
varying float vSigma;
varying float vPeak;
${GLSL_PONTO_NA_BORDA_VARYINGS}

// β da compressão na emissão (F2 da luz). ZERO por nascimento, e zero é
// IDENTIDADE EXATA — ver comprimir3 em shaders/common.ts.
uniform float uBeta;
// a dose da cruz por CAMADA: 1 = campo estelar/cascas (a arte do filme,
// resgatada em 16/08); 0 = os dez corpos (lei do fluxo pura — item 43)
uniform float uArteDaCruz;

${GLSL_COMPRESSAO}

void main() {
  // Distância ao centro VERDADEIRO, não ao vértice preso na borda
  // (item 70, causa 2). Sem isto, prender o ponto pintaria uma
  // estrela colada na moldura em vez do rabo da PSF que ainda
  // entra no quadro. r² e |uv| são pares — o sinal de Y do
  // PointCoord antigo não muda o desenho.
  vec2 uv = (gl_FragCoord.xy - vCentroPx) / max(vMeiaPx, 1e-6);
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;

  // A PSF de verdade, com o sigma que o vértice calculou. Como o sprite
  // acompanha o sigma, a integral do gaussiano é o fluxo da estrela:
  // aditivo, o depósito total na tela É a energia recebida. Nada de
  // conservação artificial — ela sai de graça de desenhar a PSF certa.
  float s2 = max(vSigma * vSigma, 1e-6);
  float core = exp(-r2 / (2.0 * s2));
  float halo = exp(-r2 / (18.0 * s2)) * 0.06;

  // ESPINHOS DE DIFRAÇÃO — DUAS doses, escolhidas por camada (uArteDaCruz):
  //  · a LEI DO FLUXO (M2, §5.4): amplitude = fração × pico — segue sendo
  //    a régua dos DEZ CORPOS (item 43: Vênus e Sirius não dividem a
  //    mesma cruz; o conserto do dono fica de pé);
  //  · a ARTE DO FILME, resgatada (16/08, palavras do dono: "as estrelas
  //    quase nao existem mais, o ceu ficou vazio e escuro"): o gatilho de
  //    30/07 — a cruz acende porque o núcleo ESTOUROU, 0,5·log₂(pico)
  //    saturando em pico 4, com a amplitude 0,85 do filme. Era isso que
  //    fazia centenas de estrelas faiscarem; a M2 a trocou pela lei pura
  //    e o céu apagou. Campo estelar e cascas usam 1; os dez corpos, 0.
  float spike = 0.0;
  // vPeak JÁ chega na régua de referência (×uPr2 no vertex) — gatilhos,
  // doses e depósito invariantes de resolução por construção
  float satDoFilme = clamp(0.5 * log2(max(vPeak, 1.0)), 0.0, 1.0);
  float amp = max(${FRACAO_DOS_ESPINHOS} * vPeak, 0.85 * satDoFilme * uArteDaCruz);
  if (amp > ${LIMIAR_DO_CLARAO.toPrecision(8)}) {
    float ax = exp(-abs(uv.y) * 14.0) * exp(-abs(uv.x) * 2.6);
    float ay = exp(-abs(uv.x) * 14.0) * exp(-abs(uv.y) * 2.6);
    spike = (ax + ay) * amp;
  }

  vec3 col = vColor * (core + halo) * vPeak + vColor * spike;
  // núcleo esbranquiçado por SATURAÇÃO SUAVE do sensor — pico/(pico+P₅₀),
  // curva de meia altura ${BRANQUEAMENTO_MEIA_ALTURA.toFixed(1)} (o antigo ponto de clamp pleno), sem degrau
  col += vec3(0.9, 0.95, 1.0) * core * core *
         (vPeak / (vPeak + ${BRANQUEAMENTO_MEIA_ALTURA.toFixed(1)})) * 0.6;

  // A COMPRESSÃO NA EMISSÃO (Lei da Estrela §7). Ela vai no col FINAL e NÃO
  // no peak: o pico é multiplicado pelo perfil logo acima, então comprimi-lo
  // achataria o PERFIL em vez do VALOR — a estrela perderia o formato em vez
  // de perder o excesso. Aqui o que fica limitado é o que se escreve no
  // buffer, que é exatamente o problema: a 1 UA este ponto deposita pico da
  // ordem de 4e11 num alvo half-float que satura em 65.504, e o bloom espalha
  // o infinito resultante pela tela inteira. É esse o item 3 das pendências.
  //
  // O suporte do sprite não muda: com beta acima de 2 o raio comprimido é
  // MENOR que o rSat que o vértice já calculou, então gl_PointSize continua
  // sobrando e starPSF fica intocada.
  gl_FragColor = vec4(comprimir3(col, uBeta), 1.0);
}
`;

/** O fragment do ponto com a cruz trocada pela assinatura da lente de Ajustes
 *  (`estrelasDaLente.ts`): cada material troca de um para o outro com a lente. */
export const STAR_FRAG_DA_LENTE = ESTRELAS_SEGUEM_A_LENTE ? pontoSegueALente(STAR_FRAG) : STAR_FRAG;
