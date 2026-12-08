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
 *
 * De perto (menos de um texel por pixel) a bilinear desenha o texel de
 * ~4,9 km em losangos: a 408 km são ~15 px. Ali entra a B-spline cúbica
 * de quatro leituras bilineares (Sigg & Hadwiger 2005), que só reconstrói
 * o mapa (suaviza: um texel isolado cai para ~0,44) e não inventa
 * detalhe; entre 0,5 e 1 texel por pixel mistura com a de sempre, e de
 * 1 texel por pixel para cima a leitura é a de antes, sem tocar a vista
 * de longe.
 *
 * A NUVEM FINA (com "Terra de perto" e um pacote de ladrilhos de ~1 km):
 * perto da câmera a leitura passa a uma janela em toro de 8×8 ladrilhos
 * (`NuvemFinaDoCorpo`), e fora dela, com o ponto da tela maior que o do
 * dado, enquanto um ladrilho não chegou ou sem pacote é a do mapa
 * (`alfaDoMapa`, a de antes). O ladrilho é dado de 8 bits na curva do mapa,
 * então a curva sRGB → linear entra depois do filtro (a placa decodifica
 * antes de filtrar: aproximação confessada).
 */
export const NUVEM_FINA = { miolo: 512, borda: 2, casas: 8 } as const;
export const LADO_DO_LADRILHO_FINO = NUVEM_FINA.miolo + 2 * NUVEM_FINA.borda;
export const LADO_DA_JANELA_FINA = NUVEM_FINA.casas * LADO_DO_LADRILHO_FINO;
/**
 * A fina entra inteira até 1 ponto fino por pixel e sai até 2: o toro não tem
 * mips, e acima de 1 ponto por pixel a leitura pula pontos (com 1,5 a 3, a
 * beira de trás das nuvens pequenas saía serrilhada na vista inclinada).
 */
const PEGADA_FINA = { inteira: 1.0, fora: 2.0 } as const;
/** a pena da janela, em ladrilhos da câmera: a JS garante tudo a até 3,5 dentro do toro */
const PENA_DA_JANELA = { inteira: 3.0, fora: 3.5 } as const;
export const GLSL_ALFA_DA_NUVEM = /* glsl */ `
uniform sampler2D uNuvemFina;
uniform sampler2D uValidadeDaNuvemFina;
uniform vec4 uJanelaDaNuvemFina; // coluna e linha da câmera em ladrilhos, colunas do nível, ativa
// A B-spline cúbica de quatro leituras bilineares (Sigg & Hadwiger 2005), a mesma nas duas leituras:
// para p em texels (já − 0,5), as posições c0, c1 em texels e o peso g0 (g1 = 1 − g0).
void cubicaB(vec2 p, out vec2 c0, out vec2 c1, out vec2 g0) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  g0 = w0 + w1;
  c0 = i - 0.5 + w1 / g0;
  c1 = i + 1.5 + w3 / (1.0 - g0);
}
float alfaDoMapa(vec2 uv, vec2 ddx, vec2 ddy) {
  vec2 tam = vec2(textureSize(uMapaNuvens, 0));
  float pegada = max(length(ddx * tam), length(ddy * tam));
  float peso = clamp(2.0 - 2.0 * pegada, 0.0, 1.0);
  float bilinear = peso < 1.0 ? textureGrad(uMapaNuvens, uv, ddx, ddy).r : 0.0;
  if (peso <= 0.0) return clamp(bilinear, 0.0, 1.0);
  vec2 c0; vec2 c1; vec2 g0;
  cubicaB(uv * tam - 0.5, c0, c1, g0);
  c0 = c0 / tam;
  c1 = c1 / tam;
  vec2 g1 = 1.0 - g0;
  float cubica = g0.y * (g0.x * textureLod(uMapaNuvens, c0, 0.0).r + g1.x * textureLod(uMapaNuvens, vec2(c1.x, c0.y), 0.0).r)
    + g1.y * (g0.x * textureLod(uMapaNuvens, vec2(c0.x, c1.y), 0.0).r + g1.x * textureLod(uMapaNuvens, c1, 0.0).r);
  return clamp(mix(bilinear, cubica, peso), 0.0, 1.0);
}
// O ponto da janela (em texels) do ponto t (em ladrilhos do nível): a casa é o ladrilho módulo ${NUVEM_FINA.casas}.
vec2 pontoNaJanelaFina(vec2 t) {
  return mod(floor(t), ${NUVEM_FINA.casas.toFixed(1)}) * ${LADO_DO_LADRILHO_FINO.toFixed(1)} + ${NUVEM_FINA.borda.toFixed(1)} + fract(t) * ${NUVEM_FINA.miolo.toFixed(1)};
}
// Só textureLod nas texturas da janela: esta função roda em laços e depois de retornos antecipados.
float alfaFino(vec2 t, float pegadaFina) {
  float peso = clamp(2.0 - 2.0 * pegadaFina, 0.0, 1.0);
  vec2 ponto = pontoNaJanelaFina(t);
  float bilinear = peso < 1.0 ? textureLod(uNuvemFina, ponto / ${LADO_DA_JANELA_FINA.toFixed(1)}, 0.0).r : 0.0;
  float c = bilinear;
  if (peso > 0.0) {
    vec2 c0; vec2 c1; vec2 g0;
    cubicaB(ponto - 0.5, c0, c1, g0);
    c0 = c0 / ${LADO_DA_JANELA_FINA.toFixed(1)};
    c1 = c1 / ${LADO_DA_JANELA_FINA.toFixed(1)};
    vec2 g1 = 1.0 - g0;
    float cubica = g0.y * (g0.x * textureLod(uNuvemFina, c0, 0.0).r + g1.x * textureLod(uNuvemFina, vec2(c1.x, c0.y), 0.0).r)
      + g1.y * (g0.x * textureLod(uNuvemFina, vec2(c0.x, c1.y), 0.0).r + g1.x * textureLod(uNuvemFina, c1, 0.0).r);
    c = mix(bilinear, cubica, peso);
  }
  c = clamp(c, 0.0, 1.0);
  return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}
// Uma saída só: com vários retornos antecipados o D3D11 avisa de variável sem valor nos laços de marcha.
// pesoFino é quanto da leitura veio da janela fina (0: o mapa exato; 1: a fina exata).
float alfaEPesoDaNuvem(vec2 uv, vec2 ddx, vec2 ddy, out float pesoFino) {
  float peso = 0.0;
  float pegadaFina = 0.0;
  vec2 t = vec2(0.0);
  if (uJanelaDaNuvemFina.w > 0.0) {
    float colunas = uJanelaDaNuvemFina.z;
    vec2 grade = vec2(colunas, 0.5 * colunas);
    t = vec2(fract(uv.x), 1.0 - uv.y) * grade;
    vec2 d = t - uJanelaDaNuvemFina.xy;
    float dx = d.x - colunas * floor(d.x / colunas + 0.5);
    // rampas lineares (a casa não usa smoothstep nestes shaders: lei pinada em terra.test.ts)
    float pena = clamp((${PENA_DA_JANELA.fora.toFixed(1)} - max(abs(dx), abs(d.y))) / ${(PENA_DA_JANELA.fora - PENA_DA_JANELA.inteira).toFixed(1)}, 0.0, 1.0);
    pegadaFina = max(length(ddx * grade), length(ddy * grade)) * ${NUVEM_FINA.miolo.toFixed(1)};
    peso = pena * clamp((${PEGADA_FINA.fora.toFixed(1)} - pegadaFina) / ${(PEGADA_FINA.fora - PEGADA_FINA.inteira).toFixed(1)}, 0.0, 1.0);
    // além dos polos (as tomadas deslocadas passam de v = 0 ou 1) não há ladrilho
    if (t.y < 0.0 || t.y >= grade.y) peso = 0.0;
    if (peso > 0.0) {
      // A validade linear entre as casas, apertada: a casa do ponto pesa ao menos 1/4 na leitura
      // bilinear, então 4v − 3 é zero sempre que ela é inválida e nunca lê um ladrilho que não chegou.
      float validade = textureLod(uValidadeDaNuvemFina, t / ${NUVEM_FINA.casas.toFixed(1)}, 0.0).r;
      peso = peso * clamp(4.0 * validade - 3.0, 0.0, 1.0);
    }
  }
  // peso 0 devolve a leitura do mapa exata; peso 1, a fina exata
  float alfa = 0.0;
  if (peso < 1.0) alfa = alfaDoMapa(uv, ddx, ddy);
  if (peso > 0.0) alfa = mix(alfa, alfaFino(t, pegadaFina), peso);
  pesoFino = peso;
  return alfa;
}
float alfaDaNuvem(vec2 uv, vec2 ddx, vec2 ddy) {
  float pesoFino = 0.0;
  return alfaEPesoDaNuvem(uv, ddx, ddy, pesoFino);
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
const ESPESSURA_OPTICA_KM = '10.0';
const FRACAO_MULTIPLA_OPACA = '0.5';
const DISCO_DO_SOL = Math.sin((0.53 * Math.PI) / 180).toFixed(5);

export const NUVENS_PROFUNDIDADE_FRAG =
  NUVENS_CABECALHO +
  /* glsl */ `uniform vec3 uCamNuvens; // câmera no frame DA CASCA, em raios equatoriais
${GLSL_ALFA_DA_NUVEM}
${GLSL_TRANSMITANCIA_DO_SOL}
${GLSL_AR_NO_CAMINHO}
const float RAIO_KM = ${BODY_AXES.earth[0].toFixed(1)};
const float ESPESSURA_KM = ${ESPESSURA_OPTICA_KM};
const float ALFA_TETO = 0.98;
const float TAU_TETO = ${(-Math.log(1 - 0.98)).toFixed(4)};
const float ENVOLTA = ${(-NUVEM_TERMINADOR.lo).toFixed(2)};
const float ESCALA_DO_RELEVO_KM = ${((2 * 2 * Math.PI * BODY_AXES.earth[0]) / 8192).toFixed(2)}; // 2 texels do 8192
const float RAZAO_TETO = 2.0;
const float FRACAO_MULTIPLA_OPACA = ${FRACAO_MULTIPLA_OPACA};
const int PASSOS_DA_SOMBRA = 6;
const float PASSO_KM = 8.0;
const float SUAVIDADE_KM = 1.0;
const float DISCO_DO_SOL = ${DISCO_DO_SOL}; // 0,53°, em cosseno no horizonte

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

// Só no volume: o compilador HLSL também especializa este ramo para y = 0.
export const GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME = GLSL_TRANSMITANCIA_DO_SOL.replace(
  '  float q = 1.0 / (y * y);\n  return 0.5641895835 / y',
  '  float z = max(y, 3.0);\n  float q = 1.0 / (z * z);\n  return 0.5641895835 / z',
);

/**
 * O ruído de valor de `GLSL_RUIDO_DE_VALOR` com sorteio inteiro exato. O relevo
 * da nuvem lê a grade em coordenadas de centenas a milhares (RAIO_DO_AR_KM / célula);
 * ali o sorteio por seno perde os dígitos e cada placa desenha outro campo (cruzes
 * no D3D11, blocos no Vulkan). Prova: capturas/terra-hero-0212/vol16-hash-*.
 */
export const GLSL_RUIDO_DA_NUVEM = /* glsl */ `
float sorteioDaNuvem(vec3 i) {
  highp uvec3 q = uvec3(ivec3(i) + 1048576) * uvec3(1597334673u, 3812015801u, 2798796415u);
  highp uint h = (q.x ^ q.y ^ q.z) * 1597334673u;
  h ^= h >> 16u;
  h *= 2246822507u;
  h ^= h >> 13u;
  return float(h) / 4294967296.0;
}
float ruido(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = sorteioDaNuvem(i);
  float n100 = sorteioDaNuvem(i + vec3(1.0, 0.0, 0.0));
  float n010 = sorteioDaNuvem(i + vec3(0.0, 1.0, 0.0));
  float n110 = sorteioDaNuvem(i + vec3(1.0, 1.0, 0.0));
  float n001 = sorteioDaNuvem(i + vec3(0.0, 0.0, 1.0));
  float n101 = sorteioDaNuvem(i + vec3(1.0, 0.0, 1.0));
  float n011 = sorteioDaNuvem(i + vec3(0.0, 1.0, 1.0));
  float n111 = sorteioDaNuvem(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}
`;

/**
 * Volume sob a casca existente. Beer–Lambert (PBRT 4e §11.2) converte
 * a opacidade do mapa em espessura óptica e resolve a extinção nas duas
 * marchas (pbr-book.org/4ed/Volume_Scattering/Transmittance). A coluna
 * sobe com (τ/τ_teto)^0,6 e o detalhe abaixo do texel é inventado e
 * confessado (`tauEsculpido`). A marcha solar parte do PRÓPRIO ponto:
 * o flanco voltado ao Sol sai da nuvem logo, o oposto atravessa a massa.
 * A parcela simples conserva a reflexão calibrada da laje plana
 * (`normalizacaoDaLaje`); a múltipla perde luz rumo ao Sol mais devagar.
 */
export const NUVENS_VOLUME_FRAG =
  NUVENS_CABECALHO +
  /* glsl */ `uniform vec3 uCamNuvens;
${GLSL_ALFA_DA_NUVEM}
${GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME}
${GLSL_AR_NO_CAMINHO}
${GLSL_RUIDO_DA_NUVEM}
const float TETO_DO_VOLUME = ${RAZAO_CASCA_NUVENS};
const float ALFA_TETO = ${NUVEM_QUEBRADA.alfaTeto};
const float TAU_TETO = ${(-Math.log(1 - NUVEM_QUEBRADA.alfaTeto)).toFixed(7)};
const float PI = ${Math.PI};
const float ESPESSURA_OPTICA_KM = ${ESPESSURA_OPTICA_KM};
const float FRACAO_MULTIPLA_OPACA = ${FRACAO_MULTIPLA_OPACA};
const float DISCO_DO_SOL = ${DISCO_DO_SOL};
// Escolha: 1 km é o meio da faixa das bases baixas (0–2 km, NOAA/NASA
// Sky Watcher Chart, p. 2). O mapa não mede a altitude da base.
const float BASE_KM = 1.0;
const float RAIO_DA_BASE = 1.0 + BASE_KM / RAIO_DO_AR_KM;
const float ESPESSURA_MAX_KM = (TETO_DO_VOLUME - 1.0) * RAIO_DO_AR_KM - BASE_KM;
// Escolha, não medida: espessura ∝ (τ/τ_teto)^0,6, inspirada na relação
// adiabática τ ∝ H^(5/3) (citada de memória). Alfa 0,5 dá ~3 km; 0,9, ~6 km.
const float EXPOENTE_DA_ALTURA = 0.6;
// ESCOLHA: o mapa lido em cinco pontos a 11 km (centro e quatro vizinhos),
// com pegada fixa também de 11 km (pouco mais de um texel do 4k), dá o
// contraste (maior |vizinho − centro|) e o alfa médio dos cinco.
// MEDIDO em 07/12 no conjunto, mediana por região (capturas/terra-hero-0212/
// vol9-forma-medidas.txt): o contraste sozinho não separa os cúmulos pequenos
// de V6/V7 (0,04) da névoa de V4 (0,06); dividido por max(alfa médio; 0,02),
// sim — névoa 0,32 (P90 0,78), miolo do banco de V5 0,18, borda do banco 0,53,
// cúmulos 1,32 (P25 1,03). Limiares: ESCOLHA nessas medidas e nas fotos.
const float RAIO_DO_CONTRASTE_KM = 11.0;
const float PISO_DO_ALFA = 0.02;
const float RELATIVO_LISO = 0.3;
const float RELATIVO_SALPICADO = 0.6;
// ESCOLHA: relevo no topo dos bancos densos (alfa médio 0,3 → 0,5; o miolo do
// banco de V5 tem 0,45), que o contraste relativo deixa liso; pede um contraste
// mínimo (0,02 → 0,05), então o mapa uniforme segue sem ruído.
const float ALFA_DO_BANCO_LISO = 0.3;
const float ALFA_DO_BANCO_DENSO = 0.5;
const float CONTRASTE_DO_TOPO_LISO = 0.02;
const float CONTRASTE_DO_TOPO_CHEIO = 0.05;
// Escolhas da escultura inventada: células de ~10, 4,5, 2 e 0,9 km;
// força 0,6 na borda fina e 0,25 no topo denso, onde a opacidade satura
// (com 0,9 a névoa fina do nadir virava cúmulos furados: foto do ciclo 2).
const float CELULA_DA_BORDA_KM = 10.0;
const float RAZAO_DAS_CELULAS = 0.45;
const int OITAVAS_DA_BORDA = 4;
const float FORCA_NA_BORDA = 0.6;
const float FORCA_NO_TOPO = 0.25;
// E[(2n − 1)²] medido com GLSL_RUIDO_DA_NUVEM no teste de área.
// Escolha: k = 1,8 arredonda o topo e mantém o vale acima de zero.
const float MEDIA_DO_QUADRADO_DO_RUIDO = 0.1356001;
const float CONTRASTE_DO_LOBULO = 1.8;
// Escolha: o lóbulo não desce abaixo de −0,5. Sem piso chega a −1,55 perto dos nós de
// sorteio ~0 ou ~1 e cava furos estreitos que, no banco de força ~0,55, leem como pontinhos
// escuros (capturas/terra-hero-0212/vol17-pontos-*). A compensação, medida no teste de área,
// devolve a média a zero.
const float PISO_DO_LOBULO = 0.5;
const float COMPENSACAO_DO_PISO = 0.0204452;
// Escolha do dono: queda reduzida a um quarto, sem compensação de laje,
// para escurecer a base e o flanco quando o Sol atravessa mais nuvem.
const float EXTINCAO_DA_MULTIPLA = 0.25;
// Escolhas de orçamento: 16 passos de vista; 4 de luz, em fatias 1:2:4:8
// até o teto (curtas perto do ponto, onde mora o flanco).
// Abaixo de 1/255 de transmissão, resta menos de um nível de opacidade de 8 bits.
const int PASSOS_DA_VISTA = 16;
const int PASSOS_DA_LUZ = 4;
const float FATIAS_DA_LUZ = 15.0;
const float MU0_MINIMO = 0.1;
const float TRANSMISSAO_MINIMA = 1.0 / 255.0;

float meiaCorda(float raio, float impacto2) {
  return sqrt(max(raio * raio - impacto2, 0.0));
}

vec2 uvDaColuna(vec3 n) {
  // A convenção da SphereGeometry, no frame que gira junto com o mapa.
  float longitude = 0.0;
  if (n.x != 0.0) longitude = atan(n.z, -n.x);
  else longitude = sign(n.z) * PI * 0.5;
  return vec2(fract(longitude / (2.0 * PI)), asin(clamp(n.y, -1.0, 1.0)) / PI + 0.5);
}

// Uma pegada em km no mapa, independente da câmera e da resolução do mapa.
// Como no relevo da casca funda, a escultura vai a zero junto aos polos.
float contrasteLocalDoMapa(vec2 uv, float cosLat, out float alfaMedio) {
  vec2 leste = vec2(RAIO_DO_CONTRASTE_KM / (2.0 * PI * RAIO_DO_AR_KM * max(cosLat, 0.05)), 0.0);
  vec2 norte = vec2(0.0, RAIO_DO_CONTRASTE_KM / (PI * RAIO_DO_AR_KM));
  float centro = alfaDaNuvem(uv, leste, norte);
  float aL = alfaDaNuvem(vec2(fract(uv.x + leste.x), uv.y), leste, norte);
  float aO = alfaDaNuvem(vec2(fract(uv.x - leste.x), uv.y), leste, norte);
  float aN = alfaDaNuvem(uv + norte, leste, norte);
  float aS = alfaDaNuvem(uv - norte, leste, norte);
  alfaMedio = (centro + aL + aO + aN + aS) * 0.2;
  return max(max(abs(aL - centro), abs(aO - centro)), max(abs(aN - centro), abs(aS - centro)));
}

// Desvio de média zero do lóbulo cujo perfil é 1 + k·(E[d²] − d²), com piso.
float desvioDoLobulo(float n) {
  float d = 2.0 * n - 1.0;
  return max(CONTRASTE_DO_LOBULO * (MEDIA_DO_QUADRADO_DO_RUIDO - d * d), -PISO_DO_LOBULO) - COMPENSACAO_DO_PISO;
}

// O filtro do pixel só reduz amplitude. A soma dos pesos sem filtro
// (1 + 1/2 + 1/4 + 1/8) é a mesma nas duas marchas.
float ruidoDaBorda(vec3 n, float pixelKm) {
  float acumulado = 0.0;
  float amplitude = 1.0;
  float celula = CELULA_DA_BORDA_KM;
  // Giro fixo entre oitavas: 112,6° em torno de (2, 2, 1)/3 (quatérnio de inteiros, matriz exata em 13 avos),
  // que mistura os três eixos; um giro em torno de um eixo deixa oitavas vizinhas com um eixo da grade em comum.
  // Por extenso, fora do laço: carregado pelo laço sai errado no D3D11 (riscos verticais; medido em 07/12, capturas/terra-hero-0212/vol15-giro-*).
  vec3 n1 = vec3(3.0 * n.x + 4.0 * n.y + 12.0 * n.z, 12.0 * n.x + 3.0 * n.y - 4.0 * n.z, -4.0 * n.x + 12.0 * n.y - 3.0 * n.z) / 13.0;
  vec3 n2 = vec3(3.0 * n1.x + 4.0 * n1.y + 12.0 * n1.z, 12.0 * n1.x + 3.0 * n1.y - 4.0 * n1.z, -4.0 * n1.x + 12.0 * n1.y - 3.0 * n1.z) / 13.0;
  vec3 n3 = vec3(3.0 * n2.x + 4.0 * n2.y + 12.0 * n2.z, 12.0 * n2.x + 3.0 * n2.y - 4.0 * n2.z, -4.0 * n2.x + 12.0 * n2.y - 3.0 * n2.z) / 13.0;
  for (int o = 0; o < OITAVAS_DA_BORDA; o++) {
    float peso = linstep(1.0, 2.0, celula / max(pixelKm, 1.0e-3));
    if (peso <= 0.0) break;
    acumulado += amplitude * peso * desvioDoLobulo(ruido((o == 0 ? n : o == 1 ? n1 : o == 2 ? n2 : n3) * (RAIO_DO_AR_KM / celula) + float(o) * 17.0));
    amplitude *= 0.5;
    celula *= RAZAO_DAS_CELULAS;
  }
  return acumulado / 1.875;
}

float fatorDaBorda(float forca, float desvio) {
  return 1.0 + forca * desvio;
}

// A escultura multiplica τ por um fator de média 1. Céu limpo e mapa
// liso pulam o ruído; a força vem do contraste, modulada pela coluna.
float tauEsculpido(float alfa, vec3 n, float pixelKm, float forcaDoContraste) {
  float tau = -log(1.0 - clamp(alfa, 0.0, ALFA_TETO));
  if (tau <= 0.0 || forcaDoContraste <= 0.0) return tau;
  float forca = forcaDoContraste * mix(FORCA_NA_BORDA, FORCA_NO_TOPO, min(tau / TAU_TETO, 1.0));
  return tau * fatorDaBorda(forca, ruidoDaBorda(n, pixelKm));
}

// O teto do τ esculpido sem rodar o ruído: o lóbulo chega no máximo a
// k·E[d²] menos a compensação do piso, os pesos das oitavas somam no máximo 1,875/1,875 e a força é a
// do contraste vezes a maior das duas; 0,1% de folga de arredondamento. Testado.
float tauMaximo(float alfa, float forcaDoContraste) {
  float fator = 1.0 + forcaDoContraste * max(FORCA_NA_BORDA, FORCA_NO_TOPO)
    * (CONTRASTE_DO_LOBULO * MEDIA_DO_QUADRADO_DO_RUIDO - COMPENSACAO_DO_PISO);
  return -log(1.0 - clamp(alfa, 0.0, ALFA_TETO)) * fator * 1.001;
}

float espessuraDaColuna(float tau) {
  return ESPESSURA_MAX_KM * pow(clamp(tau / TAU_TETO, 0.0, 1.0), EXPOENTE_DA_ALTURA);
}

float extincaoDaColuna(float tau) {
  // τ/espessura em forma fechada, sem 0/0: vai a zero no céu limpo e,
  // acima do teto, a coluna presa no teto leva o τ inteiro.
  float r = tau / TAU_TETO;
  return (TAU_TETO / ESPESSURA_MAX_KM) * pow(clamp(r, 0.0, 1.0), 1.0 - EXPOENTE_DA_ALTURA) * max(r, 1.0);
}

float raioDoTopo(float tau) {
  return min(RAIO_DA_BASE + espessuraDaColuna(tau) / RAIO_DO_AR_KM, TETO_DO_VOLUME);
}

// f(x) = (1 − e^(−x))/x, a transmissão média de uma laje de τ = x; série
// perto de zero.
float mediaDaLaje(float x) {
  return x < 1.0e-3 ? 1.0 - 0.5 * x : (1.0 - exp(-x)) / x;
}

// Lei de reflexão da laje, não estado do mundo: numa laje plana e
// uniforme, a média de exp(−τ até o Sol) pesada pela vista vale
// f(τ(1/μ + 1/μ0))/f(τ/μ); dividir por ela devolve exatamente a reflexão
// calibrada (Lambert, a da casca funda) em qualquer ângulo. Fica entre 1
// e 1 + μ/μ0 <= 11.
float normalizacaoDaLaje(float tau, float mu, float mu0) {
  return mediaDaLaje(tau / mu) / mediaDaLaje(tau * (1.0 / mu + 1.0 / mu0));
}

// Uma leitura do mapa no ponto sorteado de cada trecho. Recortar pelas
// esferas da coluna resolve nuvens mais finas que um passo. A densidade
// é uniforme na vertical de cada coluna.
float tauNoTrecho(
  vec3 m, vec3 rumo, float impacto2, vec2 trecho, float sorteio, vec2 gx, vec2 gy, float pixelKm, float forcaDoContraste,
  out float centro, out float tauVertical
) {
  centro = mix(trecho.x, trecho.y, sorteio);
  vec3 n = normSeguro(m + centro * rumo);
  float pesoFino = 0.0;
  float alfa = alfaEPesoDaNuvem(uvDaColuna(n), gx, gy, pesoFino);
  // O relevo inventado cede ao dado fino amostra a amostra.
  float forca = forcaDoContraste * (1.0 - pesoFino);
  // Trecho fora do topo mais alto possível: zero, sem pagar o ruído.
  float cordaMaxima = meiaCorda(raioDoTopo(tauMaximo(alfa, forca)), impacto2);
  tauVertical = 0.0;
  if (trecho.y <= -cordaMaxima || trecho.x >= cordaMaxima) return 0.0;
  tauVertical = tauEsculpido(alfa, n, pixelKm, forca);
  if (tauVertical <= 0.0) return 0.0;
  float topo = raioDoTopo(tauVertical);
  float corda = meiaCorda(topo, impacto2);
  vec2 dentro = vec2(max(trecho.x, -corda), min(trecho.y, corda));
  if (dentro.y <= dentro.x) return 0.0;
  float base = meiaCorda(RAIO_DA_BASE, impacto2);
  vec2 frente = vec2(dentro.x, min(dentro.y, -base));
  vec2 fundo = vec2(max(dentro.x, base), dentro.y);
  float dFrente = max(frente.y - frente.x, 0.0);
  float dFundo = max(fundo.y - fundo.x, 0.0);
  // Se um passo pega as duas pontas no limbo, ilumina a maior delas.
  vec2 iluminado = dFrente >= dFundo ? frente : fundo;
  centro = (iluminado.x + iluminado.y) * 0.5;
  // Converte a marcha em km e a normaliza pela escala radial da coluna.
  float km = (dFrente + dFundo) * RAIO_DO_AR_KM * length(rumo / ESTICA);
  return extincaoDaColuna(tauVertical) * km / max(length(n / ESTICA), 1.0e-6);
}

// Do próprio ponto até o teto, no plano tangente: o raio sobe mu0 km por
// km andado (o mesmo mu0 da normalização, então a laje plana fecha a
// conta). Em ~86 km, o maior caminho, a curvatura baixa o chão 0,6 km.
float tauAteOSol(vec3 ponto, vec3 nPonto, vec3 sol, float mu0, vec2 gx, vec2 gy, float pixelKm, float forcaDoContraste) {
  float alturaKm = (length(ponto) - 1.0) * RAIO_DO_AR_KM;
  float caminhoKm = max((TETO_DO_VOLUME - 1.0) * RAIO_DO_AR_KM - alturaKm, 0.0) / mu0;
  vec3 horizontal = normSeguro(sol - dot(sol, nPonto) * nPonto);
  float avancoKm = sqrt(max(1.0 - mu0 * mu0, 0.0));
  float tau = 0.0;
  float inicio = 0.0;
  float largura = caminhoKm / FATIAS_DA_LUZ;
  for (int i = 0; i < PASSOS_DA_LUZ; i++) {
    float fim = inicio + largura;
    vec3 n = normSeguro(nPonto + horizontal * (0.5 * (inicio + fim) * avancoKm / RAIO_DO_AR_KM));
    float pesoFino = 0.0;
    float alfa = alfaEPesoDaNuvem(uvDaColuna(n), gx, gy, pesoFino);
    float forca = forcaDoContraste * (1.0 - pesoFino);
    float tauVertical = 0.0;
    if (alturaKm + inicio * mu0 < BASE_KM + espessuraDaColuna(tauMaximo(alfa, forca))) {
      tauVertical = tauEsculpido(alfa, n, pixelKm, forca);
    }
    if (tauVertical > 0.0) {
      float topoKm = BASE_KM + espessuraDaColuna(tauVertical);
      float dentroKm = max(min(alturaKm + fim * mu0, topoKm) - max(alturaKm + inicio * mu0, BASE_KM), 0.0);
      tau += extincaoDaColuna(tauVertical) * dentroKm / mu0;
    }
    inicio = fim;
    largura *= 2.0;
  }
  return tau;
}

void main() {
  vec2 gx = dFdx(vUv);
  vec2 gy = dFdy(vUv);
  vec3 camera = uCamNuvens * ESTICA;
  vec3 casca = vLocal * TETO_DO_VOLUME;
  vec3 rumo = normSeguro(casca - camera);
  float tCasca = dot(casca, rumo);
  vec3 m = casca - tCasca * rumo;
  float impacto2 = dot(m, m);
  float corda = meiaCorda(TETO_DO_VOLUME, impacto2);
  float entrada = max(-corda, dot(camera, rumo));
  // O chão opaco corta a corda. Fora do disco, o raio pode ver a outra
  // ponta da camada por cima do limbo.
  float saida = impacto2 < 1.0 ? -meiaCorda(RAIO_DA_BASE, impacto2) : corda;
  if (saida <= entrada) discard;

  vec3 sol = normSeguro(uDirSolLocal * ESTICA);
  float passo = (saida - entrada) / float(PASSOS_DA_VISTA);
  // O pixel em km na casca, descontando a costura de u.
  vec3 nCasca = normSeguro(casca);
  float cosLat = sqrt(max(1.0 - nCasca.y * nCasca.y, 0.0));
  vec2 du = vec2(gx.x - floor(gx.x + 0.5), gy.x - floor(gy.x + 0.5));
  float pixelKm = PI * RAIO_DO_AR_KM * max(
    length(vec2(2.0 * cosLat * du.x, gx.y)), length(vec2(2.0 * cosLat * du.y, gy.y))
  );
  // A força da escultura, fixa no mundo: o lóbulo pelo contraste relativo
  // ou pelo relevo do topo denso, o maior dos dois.
  float alfaMedio;
  float contraste = contrasteLocalDoMapa(vUv, cosLat, alfaMedio);
  float relativo = contraste / max(alfaMedio, PISO_DO_ALFA);
  float forcaDoContraste = max(linstep(RELATIVO_LISO, RELATIVO_SALPICADO, relativo),
    linstep(ALFA_DO_BANCO_LISO, ALFA_DO_BANCO_DENSO, alfaMedio) * linstep(CONTRASTE_DO_TOPO_LISO, CONTRASTE_DO_TOPO_CHEIO, contraste))
    * linstep(0.0, 0.05, cosLat);
  float vista = 1.0;
  float centroOptico = 0.0;
  vec3 corPiso = vec3(0.0);
  vec3 corSimples = vec3(0.0);
  vec3 corMultipla = vec3(0.0);
  // Escolha de amostragem: ruído de gradiente intercalado (Jimenez 2014),
  // avançando pela razão áurea a cada passo. O sorteio não usa tempo.
  float sorteio = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < PASSOS_DA_VISTA; i++) {
    float inicio = entrada + float(i) * passo;
    float centro, tauVertical;
    float tau = tauNoTrecho(
      m, rumo, impacto2, vec2(inicio, inicio + passo), fract(sorteio + float(i) * 0.618034), gx, gy, pixelKm,
      forcaDoContraste, centro, tauVertical
    );
    if (tau <= 0.0) continue;
    float atravessa = exp(-tau);
    float peso = vista * (1.0 - atravessa);
    vec3 ponto = m + centro * rumo;
    vec3 n = normSeguro(ponto * ESTICA);
    float ndotl = dot(n, uDirSolLocal);
    // O topo óptico da calibração é o do modo fundo. A geometria abaixo
    // do teto usa a espessura reescalada, só para as marchas.
    float topoOpticoKm = ESPESSURA_OPTICA_KM * tauVertical / TAU_TETO;
    float cosDoPorDoSol = -sqrt(max(2.0 * topoOpticoKm / RAIO_DO_AR_KM, 0.0));
    float solAcima = linstep(cosDoPorDoSol - DISCO_DO_SOL, cosDoPorDoSol, ndotl);
    vec3 pesado = peso * fatorDeEclipse(ponto / ESTICA, n, ndotl);
    corPiso += pesado * ${NUVEM_TERMINADOR.pisoNoturno.toFixed(2)};
    if (solAcima > 0.0) {
      vec3 nPonto = normSeguro(ponto);
      float mu0 = max(dot(sol, nPonto), MU0_MINIMO);
      float mu = max(abs(dot(rumo, nPonto)), 0.05);
      float tauSolar = tauAteOSol(ponto, nPonto, sol, mu0, gx, gy, pixelKm, forcaDoContraste);
      float multipla = FRACAO_MULTIPLA_OPACA * (1.0 - exp(-tauVertical));
      vec3 luz = linstep(${NUVEM_TERMINADOR.lo.toFixed(2)}, ${NUVEM_TERMINADOR.hi.toFixed(2)}, ndotl)
        * solAcima * transmitanciaDoSol(topoOpticoKm, ndotl) * pesado;
      corSimples += luz * (1.0 - multipla) * normalizacaoDaLaje(tauVertical, mu, mu0) * exp(-tauSolar);
      corMultipla += luz * multipla * exp(-EXTINCAO_DA_MULTIPLA * tauSolar);
    }
    centroOptico += peso * centro;
    vista *= atravessa;
    if (vista <= TRANSMISSAO_MINIMA) break;
  }
  float alfa = 1.0 - vista;
  if (alfa <= 0.0) discard;
  vec3 visivel = m + (centroOptico / alfa) * rumo;
  vec3 cor = max(corPiso, corSimples + corMultipla);
  vec3 arAtravessado;
  vec3 veu = arAtePonto(camera, visivel, length(visivel), uDirSolLocal, arAtravessado);
  gl_FragColor = vec4((cor / alfa * arAtravessado + veu) * uLuzGanho, alfa);
}
`;
