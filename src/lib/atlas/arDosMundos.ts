// ============================================================
// O AR DE VÊNUS, MARTE, TITÃ E PLUTÃO — uma ficha por mundo e uma
// conta só para os quatro. A Terra tem o ar dela (shaders/terra/
// arShaders.ts) e Saturno o véu (luzDaVisita.ts); corpo sem ficha aqui
// não tem ar, e o shader dele não muda.
//
// A CONTA. Ar exponencial de altura de escala H, com a coluna vertical
// `tau` no nível do mapa. Dois termos:
//  - o DIFUSO (a luz que ricocheteou muito): a cor média medida do mundo
//    (`reguaDosMapas`), acesa pela mesma luz do globo (`luzDoGlobo`). No
//    disco ele cobre o mapa conforme o caminho cresce até a borda; fora do
//    disco é a névoa opaca. Plutão não tem: a névoa dele é rala.
//  - o SIMPLES (um desvio só): fase/4 × coluna iluminada. É o que acende a
//    borda contra o Sol. Leva o ganho da visita, como a superfície.
// No disco, o mapa JÁ é o mundo fotografado de cima, com o ar dentro: só
// entra o que excede a visada a pino (o `1 − luz/massa`), e o centro do
// disco cheio continua a medida.
//
// DE ONDE VÊM OS NÚMEROS (L = lido no texto da fonte, E = estimado):
//  VÊNUS — H 4,8 km (L) e o topo do que se vê com coluna 1: Pere et al.
//   2016, trânsito de 2012, arXiv 1608.08544. A fase (0,9 a g 0,78 + 0,1 a g 0)
//   é AJUSTADA à curva de brilho medida de 150° a 178° (L, Mallama & Hilton
//   2018, arXiv 1808.01973): o modelo fica a ~20 % dela. Lavagem 0,3 (E).
//  MARTE — H 11 km (L, ficha da NASA); coluna 0,7, "a média típica" (L,
//   Vincendon 2014); poeira 0,743 a g 0,889 + 0,257 a g 0,094, ϖ 0,975 no
//   vermelho (L, Chen-Chen 2019, arXiv 1905.01074). ϖ 0,90 no verde e 0,75
//   no azul (E, dentro da faixa 0,6–0,9 de Pollack 1995).
//  TITÃ — a coluna acima de 80 km, 1,012e7·λ^−2,339, com H 65 km (L,
//   Tomasko 2008 via Bazzon 2014, arXiv 1409.3421), levada a 150 km e dali
//   com H 45 km (L, García Muñoz 2017, arXiv 1704.07460): a borda opaca cai
//   a 304/322/343 km (R/G/B; medida: 225–275 na Pioneer, 250–350 na Cassini).
//   A fase é ajustada para o disco a 166° brilhar como o cheio (L, o mesmo
//   artigo); a divisão por cor é E. A camada solta a ~500 km não entra.
//  PLUTÃO — H 50 km e coluna 0,018 (L, Gladstone 2016, arXiv 1604.05356;
//   Cheng 2017, arXiv 1702.07771); a fase reproduz a tabela 4 de Cheng
//   (607 nm). A cor (azul contra o Sol, neutra de frente) vem das razões
//   lidas ali; a divisão entre coluna e fase é E. As ~20 camadas não entram.
// ============================================================
import { GLSL_CHAPMAN, massaDeArDeChapman } from './arMedido';
import { BODY_AXES } from './iauOrientation';
import { GLSL_SOMBRA_ECLIPSE } from './eclipse';
import { GLSL_LUZ_DA_VISITA } from './luzDaVisita';
import { alvoDoMapa } from './reguaDosMapas';

type Rgb = readonly [number, number, number];

export interface ArDoMundo {
  /** altura de escala (km) */
  alturaKm: number;
  /** coluna óptica vertical no nível do mapa, por cor */
  tau: Rgb;
  /** quanto do mapa o difuso cobre por massa de ar a mais; 0 = sem difuso */
  lavagem: number;
  /** ϖ × peso do lobo para a frente, por cor, e o g dele */
  frente: Rgb;
  gFrente: number;
  /** o resto do espalhamento, por cor, e o g dele */
  resto: Rgb;
  gResto: number;
}

/**
 * ONDE O QUE SE VÊ É ATMOSFERA: os quatro gigantes, o topo de nuvens de
 * Vênus e a névoa de Titã. A ficha não lhes dá linha de relevo — o chão,
 * mesmo onde o radar o mediu, não aparece na imagem —, e o grão do close,
 * que é grão de chão, não entra (em Titã ele era toda a mancha do disco).
 */
export const SO_ATMOSFERA: ReadonlySet<string> = new Set(['jupiter', 'saturn', 'uranus', 'neptune', 'venus', 'titan']);

/** A coluna de Titã no nível do chão, extrapolada do ar acima de 150 km. */
const tauDeTita = (nm: number) =>
  1.012e7 * nm ** -2.339 * Math.exp(-(150 - 80) / 65) * Math.exp(150 / 45);

export const AR_DOS_MUNDOS: Readonly<Record<string, ArDoMundo>> = {
  venus: {
    alturaKm: 4.8, tau: [1, 1, 1], lavagem: 0.3,
    frente: [0.9, 0.9, 0.9], gFrente: 0.78, resto: [0.1, 0.1, 0.1], gResto: 0,
  },
  mars: {
    alturaKm: 11, tau: [0.7, 0.7, 0.7], lavagem: 0.23, // (1 − g médio 0,673) × coluna
    frente: [0.724, 0.669, 0.557], gFrente: 0.889, resto: [0.251, 0.231, 0.193], gResto: 0.094,
  },
  titan: {
    alturaKm: 45, tau: [tauDeTita(650), tauDeTita(550), tauDeTita(450)], lavagem: 2,
    frente: [0.82, 0.79, 0.72], gFrente: 0.83, resto: [0.1, 0.1, 0.1], gResto: 0.1,
  },
  pluto: {
    alturaKm: 50, tau: [0.018, 0.027, 0.054], lavagem: 0,
    frente: [0.34, 0.4, 0.4], gFrente: 0.85, resto: [0.22, 0.147, 0.073], gResto: 0,
  },
};

/** ∫₀^τ (1 − e^−t)/t dt: a largura da borda opaca, em alturas de escala. */
function larguraOpaca(tau: number): number {
  if (tau > 5) return Math.log(tau) + 0.5772157;
  let termo = 1;
  let soma = 0;
  for (let n = 1; n <= 24; n++) {
    termo *= -tau / n;
    soma -= termo / n;
  }
  return soma;
}

/** A coluna da visada rente ao chão, de fora a fora. */
const colunaRasante = (tau: number, h: number) => 2 * tau * massaDeArDeChapman(1 / h, 0);

/** Onde a casca acaba: a visada com coluna 0,001. */
const COLUNA_DO_TOPO = 0.001;
/** O ar mais fino que isto (px) é desenhado com esta largura e a mesma luz. */
const LARGURA_MINIMA_PX = 0.7;

export interface BordaDoAr {
  /** a altura de escala DESENHADA, em raios (≥ a medida) */
  altura: number;
  /** a altura de verdade (em alturas de escala) que a beira do disco mostra */
  zNaBeira: number;
  /** o que resta do brilho depois de alargar — a luz total não muda */
  forca: number;
  /** o raio da casca, em raios do mundo */
  raioDoTopo: number;
}

/**
 * A BORDA MENOR QUE UM PIXEL. Vênus a 3 raios tem H de 0,2 px: desenhada
 * crua, ela pisca. Abaixo de `LARGURA_MINIMA_PX` a exponencial é alargada em
 * torno da altura onde a visada fica opaca, e o brilho cai para a luz
 * somada ao longo da borda continuar a mesma. De perto, tudo isto é 1.
 */
export function bordaDoAr(id: string, raioPx: number, alvo: BordaDoAr): BordaDoAr {
  const ar = AR_DOS_MUNDOS[id];
  const h = ar.alturaKm / BODY_AXES[id][0];
  const alarga = Math.max(1, LARGURA_MINIMA_PX / Math.max(h * raioPx, 1e-6));
  const verde = colunaRasante(ar.tau[1], h);
  const zOpaco = Math.max(0, Math.log(verde));
  alvo.altura = h * alarga;
  alvo.zNaBeira = zOpaco * (1 - 1 / alarga);
  alvo.forca =
    larguraOpaca(verde) / (alarga * larguraOpaca(verde * Math.exp(-alvo.zNaBeira)));
  alvo.raioDoTopo = 1 + (zDoTopo(id) - alvo.zNaBeira) * alvo.altura;
  return alvo;
}

/** A altura do topo da casca, em alturas de escala. */
export function zDoTopo(id: string): number {
  const ar = AR_DOS_MUNDOS[id];
  const h = ar.alturaKm / BODY_AXES[id][0];
  return Math.log(colunaRasante(Math.max(...ar.tau), h) / COLUNA_DO_TOPO);
}

/** O raio da borda que se vê, em raios do mundo: a altura onde a visada rente
 *  fica opaca, ou o chão. Corpo sem ficha aqui: 1. */
export function raioDaBordaVisivel(id: string): number {
  const ar = AR_DOS_MUNDOS[id];
  if (!ar) return 1;
  const h = ar.alturaKm / BODY_AXES[id][0];
  return 1 + Math.max(0, Math.log(ar.tau[1] * massaDeArDeChapman(1 / h, 0))) * h;
}

/** Faixas do disco da fonte, paralelas à borda (as do ar da Terra). */
const FAIXAS_DO_DISCO = 32;

/**
 * A LUZ DE UMA FONTE DISTANTE ATRAVÉS DESTE AR — o irmão de
 * `transmitanciaDoSolVisto` (a Terra) para o clarão e a lente, que são
 * somados por cima da casca: sem isto o Sol brilhava inteiro na frente da
 * névoa opaca de Titã. Multiplica `luz` no lugar. `cam` e `dir` (unitária,
 * câmera → fonte) no frame do corpo, em raios de a; `raioAngular` é o do
 * disco da fonte (0 = estrela). Vale com a câmera dentro do ar. Abaixo do
 * chão a coluna fica presa na rente: quem esconde ali é a profundidade.
 */
export function filtrarPeloAr(
  id: string,
  cam: Readonly<{ x: number; y: number; z: number }>,
  dir: Readonly<{ x: number; y: number; z: number }>,
  raioAngular: number,
  luz: [number, number, number]
): void {
  const { alturaKm, tau } = AR_DOS_MUNDOS[id];
  const [a, b, c] = BODY_AXES[id];
  const h = alturaKm / a;
  // o frame esticado, onde o chão é a esfera unitária (o eixo Y é o polo)
  const px = cam.x;
  const py = (cam.y * a) / c;
  const pz = (cam.z * a) / b;
  const dx = dir.x;
  const dy = (dir.y * a) / c;
  const dz = (dir.z * a) / b;
  const r = Math.hypot(px, py, pz);
  const zenite = Math.acos(
    Math.min(1, Math.max(-1, (px * dx + py * dy + pz * dz) / (r * Math.hypot(dx, dy, dz))))
  );
  // a beira do disco mais funda no ar: acima do topo não há o que filtrar (o
  // caso de quase todo quadro)
  const fundo = Math.min(zenite + raioAngular, Math.PI);
  if (!(r * (fundo > Math.PI / 2 ? Math.sin(fundo) : 1) <= 1 + zDoTopo(id) * h)) return;
  // o mundo menor que o disco da fonte é trânsito: tapa uma fatia, não apaga
  if (r > 1 && Math.asin(1 / r) <= raioAngular) return;
  const coluna = (x: number, mu: number) => Math.exp(-(x - 1) / h) * massaDeArDeChapman(x / h, mu);
  const n = raioAngular > 0 ? FAIXAS_DO_DISCO : 1;
  const soma = [0, 0, 0];
  let peso = 0;
  for (let k = 0; k < n; k++) {
    const f = raioAngular > 0 ? -1 + (2 * k + 1) / n : 0;
    const w = Math.sqrt(1 - f * f);
    const chi = zenite - f * raioAngular;
    const mu = Math.cos(chi);
    const massa =
      mu >= 0
        ? coluna(r, mu)
        : Math.max(0, 2 * coluna(Math.max(1, r * Math.sin(chi)), 0) - coluna(r, -mu));
    for (let i = 0; i < 3; i++) soma[i] += w * Math.exp(-tau[i] * massa);
    peso += w;
  }
  for (let i = 0; i < 3; i++) luz[i] *= soma[i] / peso;
}

/** A cor do difuso: a média medida do mapa (luminância p₀ da régua). */
export function corDoDifuso(id: string): Rgb {
  const { p0, RG, BG } = alvoDoMapa(id);
  const g = p0 / (0.2126 * RG + 0.7152 + 0.0722 * BG);
  return [g * RG, g, g * BG];
}

/** Os uniforms da ficha — os mesmos objetos servem ao globo e à casca. */
export function uniformsDoAr(id: string): Record<string, { value: number | number[] }> {
  const ar = AR_DOS_MUNDOS[id];
  const h = ar.alturaKm / BODY_AXES[id][0];
  return {
    uArAltura: { value: h },
    uArNivel: { value: raioDaBordaVisivel(id) },
    uArTau: { value: [...ar.tau] },
    uArLavagem: { value: ar.lavagem },
    uArDifusa: { value: ar.lavagem > 0 ? [...corDoDifuso(id)] : [0, 0, 0] },
    uArFrente: { value: [...ar.frente] },
    uArResto: { value: [...ar.resto] },
    uArG: { value: [ar.gFrente, ar.gResto] },
  };
}

/**
 * O trecho comum. Quem inclui traz `GLSL_SOMBRA_ECLIPSE`,
 * `GLSL_LUZ_DA_VISITA` e os uniforms `uDirSolLocal` e `uLuzGanho` antes.
 *
 * A sombra de eclipse do ar é o cone no ponto, com a normal virada para o
 * Sol: a beira contra a luz não tem "lado noturno" que a isente.
 *
 * `uArNivel` é a borda que se vê: a altura onde a visada rente fica opaca —
 * 265 km em Titã, 30 em Marte, 18 em Vênus, o chão em Plutão. O difuso sai
 * dali, com a normal DALI; com a do chão, Titã abria em dois anéis.
 *
 * `arSobreODisco`: a luz simples em forma fechada. M é a massa de ar da
 * visada e M0 a do Sol (Chapman; além do terminador, a que passa rente ao
 * chão), e `parte` é a coluna acima da sombra do mundo — o crepúsculo. O nível
 * de onde ela sai é onde τ·(M + M0) = 1, achado em duas passadas: contra a
 * marcha exata erra 1 a 3 % até a fase 150° e emenda com a casca na borda.
 */
export const GLSL_AR_DOS_MUNDOS = /* glsl */ `
uniform float uArAltura;   // altura de escala, em raios
uniform vec3 uArTau;       // coluna vertical no nível do mapa
uniform float uArNivel;    // raio da borda opaca (ou o chão)
uniform float uArLavagem;
uniform vec3 uArDifusa;
uniform vec3 uArFrente;
uniform vec3 uArResto;
uniform vec2 uArG;
${GLSL_CHAPMAN}
float loboDoAr(float g, float c) {
  float q = max(1.0 + g * g - 2.0 * g * c, 1.0e-4);
  return (1.0 - g * g) / (q * sqrt(q));
}
// fase/4 com o cosseno do desvio: 1 = a luz que segue reto, contra o Sol
vec3 quartoDaFaseDoAr(float c) {
  return 0.25 * (uArFrente * loboDoAr(uArG.x, c) + uArResto * loboDoAr(uArG.y, c));
}
vec3 arSobreODisco(vec3 chao, vec3 nChao, vec3 dirCam, vec3 p) {
  float sobe = max(dot(nChao, dirCam), 0.0);
  float nivel = uArNivel;
  vec3 n = nChao;
  vec3 nDifusa = nChao;
  float massaDoChao = massaDeArDeChapman(1.0 / uArAltura, min(sobe, 1.0));
  float massa = 1.0;
  float massaDoSol = 1.0;
  float parte = 1.0;
  for (int i = 0; i < 3; i++) {
    n = normalize(nChao + dirCam * (sqrt(max(sobe * sobe + nivel * nivel - 1.0, 1.0e-6)) - sobe));
    float mu0 = clamp(dot(n, uDirSolLocal), -1.0, 1.0);
    float x = nivel / uArAltura;
    massa = massaDeArDeChapman(x, clamp(dot(n, dirCam), 0.0, 1.0));
    massaDoSol = massaDeArDeChapman(x, abs(mu0));
    if (mu0 < 0.0) {
      float s = sqrt(max(1.0 - mu0 * mu0, 1.0e-6));
      massaDoSol = max(2.0 * exp(min((1.0 - s) * x, 60.0)) * massaDeArDeChapman(s * x, 0.0) - massaDoSol, 0.0);
      parte = exp(-clamp((1.0 / s - nivel) / uArAltura, 0.0, 60.0));
    }
    if (i == 0) nDifusa = n;
    nivel = 1.0 + clamp(log(uArTau.g * (massa + massaDoSol)), 0.0, 8.0) * uArAltura;
  }
  vec3 sombra = fatorDeEclipse(p, uDirSolLocal, 1.0);
  float luz = terminadorSuave(dot(nDifusa, uDirSolLocal));
  vec3 difusa = uArDifusa * luzDoGlobo(vec3(luz) * uLuzGanho * sombra, lanternaDeLeitura(nDifusa, dirCam, sombra));
  float soma = max(massa + massaDoSol, 1.0e-3);
  vec3 simples = quartoDaFaseDoAr(-dot(dirCam, uDirSolLocal))
    * (massa / soma) * (1.0 - exp(-uArTau * parte * soma)) * max(1.0 - luz / max(massaDoChao, 1.0), 0.0);
  return mix(chao, difusa, 1.0 - exp(-uArLavagem * max(massaDoChao - 1.0, 0.0)))
    + simples * uLuzGanho * sombra;
}
`;

/** O vertex da casca: a esfera da casa, no raio do topo do ar. */
export const CASCA_DO_AR_VERT = /* glsl */ `
uniform float uArRaioDoTopo;
varying vec3 vNaCasca; // em raios de a, antes do achatamento
void main() {
  vNaCasca = position * uArRaioDoTopo;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vNaCasca, 1.0);
}
`;

/** Passos da visada na casca. */
const AMOSTRAS = 12;

/**
 * O AR FORA DO DISCO, na face de trás da casca: sobre o globo o fragmento
 * morre no depth dele, e o que sobra é o anel. Tudo no frame esticado, onde
 * o chão é a esfera unitária — os 20 km de achatamento de Marte são quase
 * duas alturas de escala.
 *
 * Sai pré-multiplicado: luz + (1 − alfa) × o que está atrás, então a névoa
 * de Titã tapa as estrelas. A visada opaca marcha só a metade de cá.
 */
export const CASCA_DO_AR_FRAG = /* glsl */ `
uniform vec3 uDirSolLocal;
uniform vec3 uCamLocal;
uniform float uLuzGanho;
uniform vec3 uEscalaLocal;
uniform vec3 uArBorda; // (altura desenhada em raios, z na beira, força)
uniform float uArZDoTopo;
varying vec3 vNaCasca;
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_AR_DOS_MUNDOS}
// a coluna do ponto até o Sol, em colunas verticais do chão
float colunaAteOSol(float r, float c, float densidade) {
  if (c >= 0.0) return densidade * massaDeArDeChapman(r / uArAltura, min(c, 1.0));
  float rasante = r * sqrt(max(1.0 - c * c, 1.0e-6));
  if (rasante < 1.0) return 1.0e6; // o mundo na frente do Sol
  return max(
    2.0 * exp(-(rasante - 1.0) / uArAltura) * massaDeArDeChapman(rasante / uArAltura, 0.0)
      - densidade * massaDeArDeChapman(r / uArAltura, min(-c, 1.0)),
    0.0);
}
void main() {
  vec3 cam = uCamLocal / uEscalaLocal;
  vec3 sol = normalize(uDirSolLocal / uEscalaLocal);
  vec3 raio = normalize(vNaCasca - cam);
  // o ponto mais perto do centro, a partir do fragmento (sem perda de float)
  vec3 m = vNaCasca - dot(vNaCasca, raio) * raio;
  float rm = max(length(m), 1.0e-4);
  vec3 dirM = m / rm;
  float tCam = dot(cam, raio);  // < 0: o ponto rente está à frente da câmera
  // de fora, abaixo de 1 só há a fresta entre a malha do globo e a esfera
  float z = uArBorda.y + ((tCam < 0.0 ? max(rm, 1.0) : rm) - 1.0) / uArBorda.x;
  float r0 = 1.0 + z * uArAltura;
  float largura = sqrt(max(r0, 1.0e-3) * uArAltura);
  // a coluna da visada inteira e a parte dela à frente da câmera
  float y = min(abs(tCam) / (1.4142136 * largura), 1.0e3);
  float cauda = 0.5 * erfcEscalada(y) * exp(-max(z + y * y, -60.0));
  float aFrente = tCam < 0.0 ? max(exp(-z) - cauda, 0.0) : cauda;
  float rente = max(massaDeArDeChapman(max(r0, 1.0e-3) / uArAltura, 0.0), 1.0);
  vec3 coluna = uArTau * 2.0 * rente * aFrente;
  vec3 opacidade = 1.0 - exp(-coluna);

  float rTopo = 1.0 + uArZDoTopo * uArAltura;
  float tTopo = sqrt(max(rTopo * rTopo - r0 * r0, 1.0e-6));
  // o começo da visada: onde já não há o que tapar (0,1 da coluna fina)
  float meia = min(tTopo, sqrt(max(12.25, 2.0 * log(max(10.0 * coluna.b, 1.0)))) * largura);
  float t0 = max(-meia, tCam);
  float t1 = tCam >= 0.0 ? max(tTopo, tCam) : (coluna.r > 10.0 ? max(0.0, t0) : meia);
  float dt = (t1 - t0) / ${AMOSTRAS.toFixed(1)};
  float mSol = dot(dirM, sol);
  float rSol = dot(raio, sol);
  vec3 vista = vec3(1.0);
  vec3 simples = vec3(0.0);
  for (int i = 0; i < ${AMOSTRAS}; i++) {
    float t = t0 + (float(i) + 0.5) * dt;
    float r = sqrt(r0 * r0 + t * t);
    float densidade = exp(-max((r - 1.0) / uArAltura, 0.0));
    vec3 passa = exp(-uArTau * densidade * dt / uArAltura);
    float ate = colunaAteOSol(r, (r0 * mSol + t * rSol) / r, densidade);
    simples += vista * (1.0 - passa) * exp(-uArTau * ate);
    vista *= passa;
  }

  vec3 sombra = fatorDeEclipse(dirM * r0 * uEscalaLocal, uDirSolLocal, 1.0);
  // o difuso sai de onde a visada opaca para (ou do ponto rente, se acima)
  vec3 nivel = normalize(dirM * r0 - raio * sqrt(max(uArNivel * uArNivel - r0 * r0, 1.0e-6)));
  float luzDifusa = terminadorSuave(dot(nivel, sol));
  vec3 difusa = luzDoGlobo(vec3(luzDifusa) * uLuzGanho * sombra, lanternaDeLeitura(nivel, -raio, sombra));
  vec3 luz = uArDifusa * difusa * opacidade
    + quartoDaFaseDoAr(rSol) * simples * max(1.0 - luzDifusa / rente, 0.0) * uLuzGanho * sombra;
  float some = uArBorda.z * (1.0 - smoothstep(uArZDoTopo - 2.0, uArZDoTopo, z));
  gl_FragColor = vec4(luz * some, dot(opacidade, vec3(1.0 / 3.0)) * some);
}
`;
