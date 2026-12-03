import { GLSL_SOMBRA_ECLIPSE } from '../../../lib/atlas/eclipse';
import { BODY_AXES } from '../../../lib/atlas/iauOrientation';
import { GLSL_AR_NO_CAMINHO, GLSL_GUARDAS, GLSL_TRANSMITANCIA_DO_SOL } from './arShaders';

/** Casca das nuvens: +0,15% do raio — alto o bastante para o depth
 *  separar (medido: ~800× o passo de depth nesta geometria de câmera),
 *  baixo o bastante para não parecer uma segunda superfície. */
export const RAZAO_CASCA_NUVENS = 1.0015;
/**
 * A NUVEM QUEBRADA da sombra no chão (as contas em
 * `TERRA_PROFUNDIDADE_FRAG`): `refletanciaGrossa` é o Rc da nuvem grossa
 * (τc = 23, o limite do ISCCP, pela refletância de Bohren 1987), `g` a
 * assimetria da gota que a mesma Bohren e a escala delta usam, `alfaTeto`
 * o α mais alto que a sombra lê (o τ de α = 1 é infinito).
 */
export const NUVEM_QUEBRADA = { refletanciaGrossa: 0.633, g: 0.85, alfaTeto: 0.98 } as const;

/** Piso noturno do terminador de NUVENS — espec de
 *  cloudTerminatorMath.ts do doador (LO −0,25, HI 0,12, piso 0,03).
 *  Vale só para a casca de nuvens, multiplicado pelo MESMO `uLuzGanho`
 *  de tudo. */
export const NUVEM_TERMINADOR = { lo: -0.25, hi: 0.12, pisoNoturno: 0.03 } as const;

/**
 * AS NUVENS — casca própria a +0,15% do raio, translúcida, com o
 * terminador do espec do doador (linstep −0,25→0,12 e piso noturno 0,03,
 * só das nuvens) multiplicado pelo MESMO uLuzGanho de tudo. O eclipse é
 * o MESMO da superfície (a casca está 0,15% acima — a geometria do cone
 * é idêntica dentro de sub-pixel): uma nuvem dentro da umbra escurece
 * junto com o oceano embaixo dela.
 *
 * A variante `profundidade` reusa o cabeçalho. O texto montado do
 * `NUVENS_FRAG` fica idêntico.
 */
const NUVENS_CABECALHO = /* glsl */ `
uniform sampler2D uMapaNuvens;
uniform vec3 uDirSolLocal; // no frame DA CASCA (a deriva é da CPU)
uniform float uLuzGanho;
varying vec3 vLocal;
varying vec2 vUv;
${GLSL_GUARDAS}
${GLSL_SOMBRA_ECLIPSE}
`;

export const NUVENS_FRAG = NUVENS_CABECALHO + /* glsl */ `void main() {
  float cobertura = texture2D(uMapaNuvens, vUv).r;
  vec3 n = normSeguro(vLocal);
  float ndotl = dot(n, uDirSolLocal);
  float dia = max(
    linstep(${NUVEM_TERMINADOR.lo.toFixed(2)}, ${NUVEM_TERMINADOR.hi.toFixed(2)}, ndotl),
    ${NUVEM_TERMINADOR.pisoNoturno.toFixed(2)}
  );
  vec3 sombra = fatorDeEclipse(vLocal * ${RAZAO_CASCA_NUVENS}, n, ndotl);
  gl_FragColor = vec4(vec3(dia * uLuzGanho) * sombra, cobertura);
}
`;

// ------------------------------------------------------------
// A VARIANTE `profundidade`: sombra no chão, relevo pela luz e caminho
// inclinado. `TerraResolvida.definirVariante` escolhe o shader pela porta
// `?terra=` e pelo preset.
// ------------------------------------------------------------

/**
 * A OPACIDADE DE UM TEXEL DE NUVEM — a função ÚNICA que a casca
 * `profundidade` desenha (na vertical, μ = 1) e que a sombra no chão
 * mede: a nuvem que se vê e a que tapa o Sol são o mesmo número. O
 * canal `clouds` é cor, então o texel chega decodificado de sRGB
 * (≈ c^2,2) — é o MESMO valor que a casca clássica usa de alfa. Quem
 * inclui declara `uMapaNuvens` antes; as derivadas vêm de fora porque
 * as amostras deslocadas e as dos laços não podem pedir a derivada
 * implícita.
 */
export const GLSL_ALFA_DA_NUVEM = /* glsl */ `
float alfaDaNuvem(vec2 uv, vec2 ddx, vec2 ddy) {
  return clamp(textureGrad(uMapaNuvens, uv, ddx, ddy).r, 0.0, 1.0);
}
`;

/**
 * AS NUVENS COM PROFUNDIDADE usam o mesmo cabeçalho, terminador e
 * eclipse do `NUVENS_FRAG`.
 *
 * 1. CAMINHO INCLINADO (Beer–Lambert): a camada vista de lado é mais
 *    espessa, α_vista = 1 − (1 − α)^(1/μ), μ o cosseno entre a normal da
 *    casca e a direção da câmera (`uCamNuvens`, no frame DA CASCA — a
 *    deriva desfeita na CPU como a do Sol), com μ ≥ 0,05 no limbo.
 *
 * 2. RELEVO PELA LUZ. A ALTURA DO TOPO É INFERIDA DA ESPESSURA ÓPTICA DO
 *    MAPA REAL de nuvens — não há medida de altura nele: τ = −ln(1 − α)
 *    (a mesma α que a casca desenha), grampeado em α 0,98, e a altura
 *    vai linear em τ até 10 km. Os 10 km são a espessura de uma nuvem de
 *    convecção funda (base a ~1–2 km, topo na tropopausa a ~11–12 km); as
 *    camadas finas ficam com centenas de metros.
 *    O CAMPO É PRÉ-FILTRADO na escala das células de nuvem: a altura é
 *    lida com a pegada de `ESCALA_DO_RELEVO_KM` (dois texels do mapa de
 *    8192, ≈ 9,8 km — o nível de mip 1 do 8k, o 0 do 4k; nunca menor que
 *    a pegada do pixel), e a normal sai por diferenças centrais a ±essa
 *    mesma distância: o relevo tem ~20 km de lado, o tamanho de uma
 *    célula. Usar o 8k cru a ±1 texel dá o granulado da compressão. A
 *    escala é em km, então 4k e 8k desenham o mesmo relevo. Referencial
 *    leste/norte do `TERRA_FRAG`; o relevo some perto do polo (ρ < 0,05).
 *    O relevo entra como RAZÃO de difusas envoltas D(nRelevo·L)/D(n·L),
 *    grampeada em `RAZAO_TETO`, multiplicando a parte SOLAR do termo
 *    `dia` (o piso noturno não é Sol e fica de fora): onde o mapa é plano
 *    a razão é 1 e a nuvem sai com o brilho e a faixa dia/noite da
 *    `classica`. A envolta é a do próprio terminador das nuvens
 *    (−lo = 0,25), nunca um piso de ambiente.
 *
 * 3. SOMBRA PRÓPRIA com o Sol baixo: seis passos de 8 km rumo ao Sol no
 *    MESMO campo filtrado (48 km de alcance), entrando abaixo de 20° de
 *    elevação e inteira abaixo de 10°; o raio sobe tan(E) por km (E
 *    grampeado em 0 — abaixo do horizonte vale o rasante). A pegada de
 *    ~10 km cobre o vão de 8 km entre os passos e evita cópias tracejadas
 *    da sombra de topos estreitos. A penumbra cresce com a distância ao
 *    topo que tapa (1 km por passo), então a borda não marca os passos.
 *
 * 4. DUAS PARCELAS DE LUZ: numa nuvem espessa a luz que volta
 *    ao olho é sobretudo de espalhamento MÚLTIPLO — o fóton já andou
 *    quilômetros dentro dela e sai difuso, sem lembrar a face por onde
 *    entrou; o relevo de pequena escala não o sombreia. Num véu fino
 *    quase todo fóton espalha uma vez só (a chance de um segundo
 *    espalhamento cresce com τ ≈ α). Então a parte solar se divide: a
 *    fração SIMPLES leva a razão do relevo e a sombra própria; a fração
 *    MÚLTIPLA, `FRACAO_MULTIPLA_OPACA`·α (0,5 na nuvem opaca, → 0 no véu),
 *    leva só o termo `dia` da esfera. O lado à sombra fica cinza, sem
 *    termo de ambiente.
 *
 * 5. A LUZ DO PÔR DO SOL: a parte solar passa por
 *    `transmitanciaDoSol` na altura do topo inferido (em km), e só existe
 *    com o Sol acima do horizonte DA NUVEM: um topo a h km o vê até
 *    cos χ = −√(2h/R) (≈ −0,056, 3,2° além do terminador, a 10 km). A
 *    borda é o próprio disco do Sol, 0,53°, sumindo atrás desse horizonte
 *    (`linstep`, sem smoothstep): as nuvens altas ficam vermelhas depois
 *    das baixas, e além disso a nuvem fica só com o piso noturno. A faixa
 *    até −0,25 do `NUVEM_TERMINADOR` guarda a forma onde ainda há Sol; o
 *    piso noturno não é Sol e fica branco.
 *
 * 6. O AR NO CAMINHO DA CÂMERA: a nuvem chega atravessada pelo
 *    ar e com o véu por cima, pelo MESMO trecho do chão e do limbo
 *    (`arAtePonto`), até o TOPO inferido (a esfera de raio 1 + topo/R no
 *    frame esticado, onde a casca mora em `RAZAO_CASCA_NUVENS`): a nuvem
 *    alta leva menos véu que a baixa. A mistura pelo alfa faz o resto — a
 *    fração α do pixel vê a nuvem e o ar acima dela, a fração 1 − α vê o
 *    chão com o véu dele, sem o ar contar duas vezes.
 *
 * Ordem de desenho e depth são os da casca clássica (o material é que
 * decide: ordem 8, sem escrever depth); o limbo do ar medido desenha
 * ANTES dela (`TerraResolvida.vestirVariante`), então a nuvem na borda
 * tapa o ar que fica atrás dela.
 */
export const NUVENS_PROFUNDIDADE_FRAG =
  NUVENS_CABECALHO +
  /* glsl */ `uniform vec3 uCamNuvens; // câmera no frame DA CASCA, em raios equatoriais
${GLSL_ALFA_DA_NUVEM}
${GLSL_TRANSMITANCIA_DO_SOL}
${GLSL_AR_NO_CAMINHO}
const float RAIO_KM = ${BODY_AXES.earth[0].toFixed(1)};
const float ESPESSURA_KM = 10.0;
const float ALFA_TETO = 0.98;
const float TAU_TETO = ${(-Math.log(1 - 0.98)).toFixed(4)};
const float ENVOLTA = ${(-NUVEM_TERMINADOR.lo).toFixed(2)};
const float ESCALA_DO_RELEVO_KM = ${((2 * 2 * Math.PI * BODY_AXES.earth[0]) / 8192).toFixed(2)}; // 2 texels do 8192
const float RAZAO_TETO = 2.0;
const float FRACAO_MULTIPLA_OPACA = 0.5;
const int PASSOS_DA_SOMBRA = 6;
const float PASSO_KM = 8.0;
const float SUAVIDADE_KM = 1.0;
const float DISCO_DO_SOL = ${Math.sin((0.53 * Math.PI) / 180).toFixed(5)}; // 0,53°, em cosseno no horizonte

float alturaDeAlfa(float alfa) {
  return ESPESSURA_KM * (-log(1.0 - min(alfa, ALFA_TETO)) / TAU_TETO);
}
float alturaKm(vec2 uv, vec2 ddx, vec2 ddy) {
  return alturaDeAlfa(alfaDaNuvem(uv, ddx, ddy));
}
float difusaEnvolta(float x) {
  return max(x + ENVOLTA, 0.0) / (1.0 + ENVOLTA);
}

void main() {
  vec2 ddx = dFdx(vUv);
  vec2 ddy = dFdy(vUv);
  float alfa = alfaDaNuvem(vUv, ddx, ddy);
  vec3 n = normSeguro(vLocal);
  float ndotl = dot(n, uDirSolLocal);

  // o referencial leste/norte do TERRA_FRAG; no polo (rho → 0) o relevo
  // some em vez de dividir por ~0
  vec3 leste = vec3(n.z, 0.0, -n.x);
  float rho = length(leste);
  leste /= max(rho, 1.0e-6);
  vec3 norte = cross(n, leste);
  float pesoPolo = linstep(0.0, 0.05, rho);
  float kmPorU = 6.28318531 * RAIO_KM * max(rho, 0.05);
  float kmPorV = 3.14159265 * RAIO_KM;

  // o campo de altura FILTRADO na escala das células: pegada isotrópica
  // em km (nunca menor que a do pixel), e as tomadas a ±essa distância
  vec2 tomadaU = vec2(ESCALA_DO_RELEVO_KM / kmPorU, 0.0);
  vec2 tomadaV = vec2(0.0, ESCALA_DO_RELEVO_KM / kmPorV);
  vec2 pegadaU = vec2(max(tomadaU.x, abs(ddx.x) + abs(ddy.x)), 0.0);
  vec2 pegadaV = vec2(0.0, max(tomadaV.y, abs(ddx.y) + abs(ddy.y)));
  float hL = alturaKm(vUv + tomadaU, pegadaU, pegadaV);
  float hO = alturaKm(vUv - tomadaU, pegadaU, pegadaV);
  float hN = alturaKm(vUv + tomadaV, pegadaU, pegadaV);
  float hS = alturaKm(vUv - tomadaV, pegadaU, pegadaV);
  float gLeste = (hL - hO) / (2.0 * ESCALA_DO_RELEVO_KM);
  float gNorte = (hN - hS) / (2.0 * ESCALA_DO_RELEVO_KM);
  vec3 nRelevo = normSeguro(n - pesoPolo * (gLeste * leste + gNorte * norte));
  float razao = clamp(
    difusaEnvolta(dot(nRelevo, uDirSolLocal)) / max(difusaEnvolta(ndotl), 1.0e-4),
    0.0, RAZAO_TETO
  );

  float pesoSombra = pesoPolo * (1.0 - linstep(
    ${Math.sin((10 * Math.PI) / 180).toFixed(4)}, ${Math.sin((20 * Math.PI) / 180).toFixed(4)}, ndotl
  ));
  float sombraPropria = 1.0;
  if (pesoSombra > 0.0) {
    vec2 horizontal = vec2(dot(uDirSolLocal, leste), dot(uDirSolLocal, norte));
    float cosE = length(horizontal);
    vec2 rumo = horizontal / max(cosE, 1.0e-4);
    vec2 passoUv = PASSO_KM * vec2(rumo.x / kmPorU, rumo.y / kmPorV);
    float subida = PASSO_KM * max(ndotl, 0.0) / max(cosE, 1.0e-3);
    // o MESMO campo filtrado do relevo, no ponto de partida também
    float h0 = alturaKm(vUv, pegadaU, pegadaV);
    float luz = 1.0;
    for (int i = 1; i <= PASSOS_DA_SOMBRA; i++) {
      float f = float(i);
      float acima = alturaKm(vUv + passoUv * f, pegadaU, pegadaV) - h0 - subida * f;
      // penumbra que cresce com a distância ao topo que tapa (1 km por
      // passo): a borda da sombra não marca o espaçamento dos passos
      luz = min(luz, 1.0 - clamp(acima / (SUAVIDADE_KM * f), 0.0, 1.0));
    }
    sombraPropria = mix(1.0, luz, pesoSombra);
  }

  // as duas parcelas: a simples leva relevo e sombra própria, a múltipla
  // (FRACAO_MULTIPLA_OPACA·α) só o termo da esfera; o Sol chega ao topo
  // pelo ar (a luz do pôr do sol), e o piso noturno, que não é Sol, não.
  // O Sol só existe acima do horizonte DESTA nuvem: o topo a h km o vê até
  // cos = −√(2h/R) (≈ −0,056 a 10 km), e some ao longo do próprio disco
  float multipla = FRACAO_MULTIPLA_OPACA * alfa;
  float topoKm = alturaDeAlfa(alfa);
  float cosDoPorDoSol = -sqrt(2.0 * topoKm / RAIO_KM);
  float solAcimaDoHorizonte = linstep(cosDoPorDoSol - DISCO_DO_SOL, cosDoPorDoSol, ndotl);
  vec3 dia = max(
    linstep(${NUVEM_TERMINADOR.lo.toFixed(2)}, ${NUVEM_TERMINADOR.hi.toFixed(2)}, ndotl)
      * mix(razao * sombraPropria, 1.0, multipla)
      * transmitanciaDoSol(topoKm, ndotl) * solAcimaDoHorizonte,
    vec3(${NUVEM_TERMINADOR.pisoNoturno.toFixed(2)})
  );
  vec3 sombra = fatorDeEclipse(vLocal * ${RAZAO_CASCA_NUVENS}, n, ndotl);
  float mu = dot(n, normSeguro(uCamNuvens - vLocal * ${RAZAO_CASCA_NUVENS}));
  float alfaVista = 1.0 - pow(max(1.0 - alfa, 0.0), 1.0 / max(mu, 0.05));
  // o ar entre a câmera e o TOPO inferido desta nuvem (6.)
  vec3 vista;
  vec3 veu = arAtePonto(
    uCamNuvens * ESTICA, vLocal * ${RAZAO_CASCA_NUVENS}, 1.0 + topoKm / RAIO_DO_AR_KM, uDirSolLocal, vista
  );
  gl_FragColor = vec4(dia * uLuzGanho * sombra * vista + veu * uLuzGanho, alfaVista);
}
`;
