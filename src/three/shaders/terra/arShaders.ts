import {
  ALTURA_DE_ESCALA_KM,
  ALTURA_DO_TOPO_DO_AR_KM,
  COMPRIMENTOS_DE_ONDA_UM,
  ESPALHAMENTO_MULTIPLO,
  RAIO_ANGULAR_DO_SOL_NA_TERRA,
  RAIO_DO_AR_KM,
  tauRayleighAoNivelDoMar,
} from '../../../lib/atlas/arMedido';
import { GLSL_SOMBRA_ECLIPSE } from '../../../lib/atlas/eclipse';
import { BODY_AXES } from '../../../lib/atlas/iauOrientation';

/** Casca da atmosfera: 1,025 — o `outerRadiusRatio` do espec Nishita, e
 *  o único valor para o qual o polinômio de O'Neil abaixo é válido. */
export const RAZAO_CASCA_ATMOSFERA = 1.025;

/** Constantes Nishita/O'Neil — espec do atmosphereShader.ts do doador,
 *  declaradas número a número. O polinômio de profundidade óptica só
 *  vale para scaleDepth 0,25 e razão de casca 1,025 (dito no GLSL). */
export const ATMOSFERA = {
  kRayleigh: 0.0025,
  kMie: 0.0015,
  eSun: 10,
  g: 0.76,
  amostras: 23,
  scaleDepth: 0.25,
  comprimentosDeOnda: COMPRIMENTOS_DE_ONDA_UM,
} as const;

// ------------------------------------------------------------
// GLSL — shaders PRÓPRIOS, no padrão da casa: template strings,
// helpers com guarda, nenhum chunk do three.
// ------------------------------------------------------------

/** Helpers compartilhados: toda divisão com denominador saneado, todo
 *  pow com base clampada. */
export const GLSL_GUARDAS = /* glsl */ `
vec3 normSeguro(vec3 v) { return v / max(length(v), 1.0e-6); }
float linstep(float a, float b, float x) {
  return clamp((x - a) / (b - a), 0.0, 1.0);
}
`;

/**
 * A LUZ DO PÔR DO SOL — a cor do Sol que CHEGA
 * a um ponto da Terra depois de atravessar o ar LIMPO. A `altura` h em
 * km, o Sol a χ do zênite:
 *
 *     T(λ) = exp(−τ(λ) · e^(−h/H) · Ch(x, χ)),  x = (R + h)/H.
 *
 * - τ é o Rayleigh MEDIDO ao nível do mar, τ_R = 0,008569·λ⁻⁴·(1 +
 *   0,0113·λ⁻² + 0,00013·λ⁻⁴), λ em µm — a forma de Hansen & Travis
 *   (1974), conferida por Bucholtz (1995, Appl. Opt. 34, 2765) —, nos
 *   três λ do limbo: ≈ (0,0493; 0,0841; 0,1772). O aerossol tem nome e
 *   vale zero: ar limpo — sem poeira nem fumaça.
 * - H = 8 km, a altura de escala do Rayleigh; R, o raio equatorial.
 * - Ch é a massa de ar da atmosfera exponencial esférica: a forma
 *   assintótica clássica de Chapman (1931) para χ ≤ 90°,
 *   Ch ≈ √(πx/2)·e^(y²)·erfc(y), y = √(x/2)·cos χ (ver Smith & Smith
 *   1972, JGR 77, 3592). Contra a integral numérica em x ≈ 797 ela erra
 *   menos de 0,15% de 0° a 90° (35,4 no horizonte). O produto e^(y²)·
 *   erfc(y) sai sem exponencial nenhuma (Abramowitz & Stegun 7.1.26 até
 *   y = 3, a série assintótica 7.1.23 dali em diante; 0,07% na emenda),
 *   então nada estoura no zênite (y ≈ 20) nem dá NaN no horizonte.
 *
 * NORMALIZADA PELO ZÊNITE na mesma altura: entra T(χ)/T(0) =
 * exp(−τ·e^(−h/H)·(Ch(χ) − Ch(0))). O mapa do dia já é o planeta
 * fotografado com o Sol alto e não existe termo de perspectiva aérea —
 * então o fator é 1 com o Sol a pino e só o Sol baixo avermelha: no chão,
 * a 30° de altura ≈ (0,95; 0,92; 0,84), a 10° (0,80; 0,68; 0,45),
 * no horizonte (0,18; 0,055; 0,002) — vermelho fundo.
 *
 * ABAIXO DO HORIZONTE o ponto não vê o Sol, mas a política `assistida`
 * acende o chão numa faixa logística além do terminador: χ é grampeado em
 * 90°, e a faixa guarda a forma com a cor do Sol posto. As nuvens usam
 * o mesmo grampo até o horizonte DELAS, e além dele apagam a parte
 * solar (ver `NUVENS_PROFUNDIDADE_FRAG`).
 *
 * O ar medido vale para a luz que chega e, na `profundidade`, para o
 * limbo (`ATMOSFERA_PROFUNDIDADE_FRAG`). O limbo clássico segue O'Neil
 * (`ATMOSFERA_FRAG`), com altura de escala de ~40 km: usado na luz que
 * chega, ele pinta este Sol de âmbar até o meio-dia.
 */
export const GLSL_TRANSMITANCIA_DO_SOL = /* glsl */ `
const vec3 TAU_RAYLEIGH = vec3(${COMPRIMENTOS_DE_ONDA_UM.map((l) => tauRayleighAoNivelDoMar(l).toFixed(5)).join(', ')});
const vec3 TAU_AEROSSOL = vec3(0.0); // ar limpo — sem poeira nem fumaça
const float ALTURA_DE_ESCALA_KM = ${ALTURA_DE_ESCALA_KM.toFixed(1)};
const float RAIO_DO_AR_KM = ${RAIO_DO_AR_KM.toFixed(4)};

// e^(y²)·erfc(y) para y >= 0, sem exponencial: A&S 7.1.26 até 3, a
// série assintótica 7.1.23 dali em diante
float erfcEscalada(float y) {
  if (y < 3.0) {
    float t = 1.0 / (1.0 + 0.3275911 * y);
    return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  }
  float q = 1.0 / (y * y);
  return 0.5641895835 / y * (1.0 - q * (0.5 - q * (0.75 - q * 1.875)));
}
// a massa de ar de Chapman, x = (R + h)/H, mu = cos χ em [0, 1]
float massaDeArDeChapman(float x, float mu) {
  return sqrt(1.5707963 * x) * erfcEscalada(sqrt(0.5 * x) * mu);
}
vec3 transmitanciaDoSol(float alturaKm, float cosZenite) {
  float x = (RAIO_DO_AR_KM + alturaKm) / ALTURA_DE_ESCALA_KM;
  float excesso = massaDeArDeChapman(x, clamp(cosZenite, 0.0, 1.0)) - massaDeArDeChapman(x, 1.0);
  return exp(-(TAU_RAYLEIGH + TAU_AEROSSOL) * exp(-alturaKm / ALTURA_DE_ESCALA_KM) * excesso);
}
`;

/** Amostras do raio da câmera no ar medido: contra 4.000 passos, 16 erram
 *  menos de 2% do chão a 60 km de altura tangente, de dia, no terminador
 *  e contra o Sol. */
const AMOSTRAS_DO_AR_MEDIDO = 16;

/**
 * O AR NO CAMINHO — o trecho ÚNICO que o limbo, o chão e as
 * nuvens da `profundidade` usam para o ar entre a câmera e o que ela vê:
 * o espalhamento simples do ar medido (a física do limbo, abaixo) mais o
 * múltiplo da tabela (`ESPALHAMENTO_MULTIPLO`), e a transmitância do
 * caminho. Quem inclui traz `GLSL_GUARDAS`, `GLSL_SOMBRA_ECLIPSE` e
 * `GLSL_TRANSMITANCIA_DO_SOL` antes.
 *
 * TUDO NO FRAME ESTICADO (y·a/c), onde o chão é a esfera unitária — a 8
 * km de escala, os 21 km do achatamento nos polos seriam um anel 14×
 * claro demais ou um vão. As distâncias voltam a km pelo comprimento do
 * raio no frame de verdade; a altura erra no máximo 0,34% dela mesma.
 *
 * `arNoCaminho` marcha o raio m + t·raio de tInicio a tFim (m é o ponto
 * de máxima aproximação do centro, calculado de quem chama a partir do
 * fragmento, nunca da câmera distante — sem perda de float a 60 raios),
 * em `AMOSTRAS_DO_AR_MEDIDO` passos iguais. Cada passo soma pela forma que
 * conserva energia, fonte·T_vista·(1 − e^(−Δτ)), com T_vista o que o
 * caminho já atravessado deixou passar — um passo opaco (o rasante tem
 * τ azul ≈ 12) não estoura nem some. A fonte é P(θ)/4·T_sol (só se o
 * Sol alcança a amostra) + π·Ψ(h, cos χ), e as duas passam pelo eclipse
 * da amostra (`fatorDeEclipseNoAr`; fora de eclipse, vec3(1.0) exato).
 * Devolve a luz nas unidades do chão (π·L/E, sem o ganho) e deixa a
 * transmitância em `vista`.
 *
 * `arAtePonto` é o ar da câmera até um ponto visto (o chão, o topo de
 * uma nuvem): o caminho começa onde o raio entra no ar (ou na câmera, se
 * ela está dentro dele) e termina onde o raio cruza a esfera de raio
 * `raioDoFim` — a mais perto do ponto, de fora ou de dentro. As raízes só
 * depois de o radicando ser grampeado em 0: nada de NaN, nem com a
 * câmera no ar.
 */
export const GLSL_AR_NO_CAMINHO = /* glsl */ `
uniform sampler2D uEspalhamentoMultiplo; // π·Ψ de Hillaire (2020), feita uma vez na CPU
const vec3 ESTICA = vec3(1.0, ${(BODY_AXES.earth[0] / BODY_AXES.earth[2]).toFixed(7)}, 1.0); // o elipsoide vira a esfera unitária
const float TOPO_DO_AR = ${((RAIO_DO_AR_KM + ALTURA_DO_TOPO_DO_AR_KM) / RAIO_DO_AR_KM).toFixed(7)};
const float TOPO_DO_AR_KM = ${ALTURA_DO_TOPO_DO_AR_KM.toFixed(1)};
const vec2 GRADE_DO_MULTIPLO = vec2(${ESPALHAMENTO_MULTIPLO.colunas.toFixed(1)}, ${ESPALHAMENTO_MULTIPLO.linhas.toFixed(1)});

// o raio do Sol até um ponto a alturaKm, cosseno do zênite cosZenite,
// passa por cima do globo?
bool solAlcancaOAr(float alturaKm, float cosZenite) {
  float r = RAIO_DO_AR_KM + alturaKm;
  return cosZenite >= 0.0 || r * r * (1.0 - cosZenite * cosZenite) >= RAIO_DO_AR_KM * RAIO_DO_AR_KM;
}

// o caminho do Sol até o ponto, em massas de ar verticais do nível do
// mar (a profundidade óptica é τ × caminho) — quem chama já perguntou
// solAlcancaOAr
float caminhoDoSol(float alturaKm, float cosZenite) {
  float r = RAIO_DO_AR_KM + alturaKm;
  float densidade = exp(-alturaKm / ALTURA_DE_ESCALA_KM);
  if (cosZenite >= 0.0) return densidade * massaDeArDeChapman(r / ALTURA_DE_ESCALA_KM, min(cosZenite, 1.0));
  float rRasante = r * sqrt(max(1.0 - cosZenite * cosZenite, 0.0));
  float hRasante = max(rRasante - RAIO_DO_AR_KM, 0.0);
  return max(
    2.0 * exp(-hRasante / ALTURA_DE_ESCALA_KM) * massaDeArDeChapman(rRasante / ALTURA_DE_ESCALA_KM, 0.0)
      - densidade * massaDeArDeChapman(r / ALTURA_DE_ESCALA_KM, min(-cosZenite, 1.0)),
    0.0
  );
}

// π·Ψ no ponto: a coluna pelo cos χ, a linha pela raiz da altura relativa
vec3 espalhamentoMultiplo(float alturaKm, float cosZenite) {
  vec2 celula = vec2(
    0.5 * clamp(cosZenite, -1.0, 1.0) + 0.5,
    sqrt(clamp(alturaKm / TOPO_DO_AR_KM, 0.0, 1.0))
  );
  return texture2D(uEspalhamentoMultiplo, (0.5 + celula * (GRADE_DO_MULTIPLO - 1.0)) / GRADE_DO_MULTIPLO).rgb;
}

vec3 arNoCaminho(vec3 m, vec3 raio, float tInicio, float tFim, vec3 solLocal, out vec3 vista) {
  float m2 = dot(m, m);
  float passo = max(tFim - tInicio, 0.0) / float(${AMOSTRAS_DO_AR_MEDIDO});
  float passoKm = passo * RAIO_DO_AR_KM * length(raio / ESTICA);
  vec3 sol = normSeguro(solLocal * ESTICA);
  float mSol = dot(m, sol);
  float raioSol = dot(raio, sol);
  // a fase de Rayleigh, P(θ) = ¾(1 + cos²θ), já dividida por 4
  float cosFase = dot(normSeguro(raio / ESTICA), solLocal);
  float quartoDaFase = 0.1875 * (1.0 + cosFase * cosFase);
  vista = vec3(1.0); // o que chega da amostra à câmera
  vec3 luz = vec3(0.0);
  for (int i = 0; i < ${AMOSTRAS_DO_AR_MEDIDO}; i++) {
    float t = tInicio + (float(i) + 0.5) * passo;
    float r = sqrt(m2 + t * t);
    float hKm = max(r - 1.0, 0.0) * RAIO_DO_AR_KM;
    float cosZenite = (mSol + t * raioSol) / max(r, 1.0e-6);
    vec3 atravessa = exp(-TAU_RAYLEIGH * (exp(-hKm / ALTURA_DE_ESCALA_KM) * passoKm / ALTURA_DE_ESCALA_KM));
    vec3 fonte = espalhamentoMultiplo(hKm, cosZenite);
    if (solAlcancaOAr(hKm, cosZenite)) fonte += quartoDaFase * exp(-TAU_RAYLEIGH * caminhoDoSol(hKm, cosZenite));
    vec3 ponto = (m + t * raio) / ESTICA;
    vec3 sombraDoAr = fatorDeEclipseNoAr(ponto, normSeguro(ponto), cosZenite);
    luz += fonte * sombraDoAr * vista * (1.0 - atravessa);
    vista *= atravessa;
  }
  return luz;
}

vec3 arAtePonto(vec3 camera, vec3 ponto, float raioDoFim, vec3 solLocal, out vec3 vista) {
  vec3 paraOPonto = ponto - camera;
  float distancia = length(paraOPonto);
  vec3 raio = paraOPonto / max(distancia, 1.0e-6);
  float tPonto = dot(ponto, raio);
  vec3 m = ponto - tPonto * raio;
  float m2 = dot(m, m);
  float topo2 = TOPO_DO_AR * TOPO_DO_AR;
  vista = vec3(1.0);
  if (m2 >= topo2) return vec3(0.0);
  float tInicio = max(-sqrt(topo2 - m2), tPonto - distancia);
  float corda = sqrt(max(raioDoFim * raioDoFim - m2, 0.0));
  float tFim = abs(tPonto + corda) < abs(tPonto - corda) ? -corda : corda;
  return arNoCaminho(m, raio, tInicio, max(tFim, tInicio), solLocal, vista);
}
`;

export const ATMOSFERA_VERT = /* glsl */ `
varying vec3 vPosRaios; // ponto da casca externa, em raios equatoriais
void main() {
  vPosRaios = position * ${RAZAO_CASCA_ATMOSFERA};
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * As duas cascas de ar usam o MESMO cabeçalho e os mesmos objetos de
 * uniform. O texto montado do `ATMOSFERA_FRAG` fica idêntico.
 */
export const ATMOSFERA_CABECALHO = /* glsl */ `
uniform vec3 uCamLocal;
uniform vec3 uDirSolLocal;
uniform float uLuzGanho;
varying vec3 vPosRaios;
${GLSL_GUARDAS}
${GLSL_SOMBRA_ECLIPSE}
`;

/**
 * A ATMOSFERA — Rayleigh + Mie por scattering simples (Nishita via a
 * formulação de O'Neil, GPU Gems 2), com as constantes do espec do
 * doador. O polinômio `escalaOtica` só é válido para scaleDepth 0,25 e
 * casca 1,025 — os DOIS números estão pinados nas
 * constantes exportadas. Tudo em unidades de raio equatorial, frame
 * local: nenhum número da cena (1e-10 pc) entra aqui.
 *
 * O ECLIPSE entra na FONTE do espalhamento, DENTRO do laço — cada
 * amostra do caminho pergunta ao MESMO cone se o Sol a alcança. Um
 * fator único no fim apaga o crepúsculo de 360°: a umbra
 * tem ~200 km e o caminho rasante do raio tem ~2.850 km de ar, então o
 * que sobrevive é a fração ILUMINADA do caminho, ponderada pela
 * densidade. O piso do ar (`PISO_CREPUSCULO_NO_AR`) segura o caso em
 * que o caminho INTEIRO cai na sombra. A derivação mora em `eclipse.ts`.
 *
 * A SOMBRA DO PRÓPRIO GLOBO. O'Neil confia que `escalaOtica(angLuz)`
 * cresça até apagar a amostra cujo Sol está atrás do planeta. Mas o polinômio
 * só vale até um pouco além do horizonte, e no limbo NOTURNO o raio da
 * câmera desce tão rasante quanto o do Sol — os dois termos explodem
 * juntos, a diferença cai abaixo de zero, o `clamp` a põe em 0 e a
 * amostra sai SEM extinção nenhuma: pontos brancos e vermelhos na borda
 * escura, que o bloom abre num anel branco em volta do disco pequeno.
 * A amostra só espalha luz do Sol se o raio dela até o Sol não cruza a
 * esfera de raio 1 (`solAlcancaAmostra`). A guarda deixa intacta, bit a
 * bit, a parcela da amostra que vê o Sol, inclusive no crepúsculo.
 */
export const ATMOSFERA_FRAG = ATMOSFERA_CABECALHO + /* glsl */ `const float RAIO_INT = 1.0;
const float RAIO_EXT = ${RAZAO_CASCA_ATMOSFERA};
const float ESCALA = ${(1 / (RAZAO_CASCA_ATMOSFERA - 1)).toFixed(1)};
const float PROF = ${ATMOSFERA.scaleDepth};
const float ESCALA_SOBRE_PROF = ${(1 / (RAZAO_CASCA_ATMOSFERA - 1) / ATMOSFERA.scaleDepth).toFixed(1)};
const float KR = ${ATMOSFERA.kRayleigh};
const float KM = ${ATMOSFERA.kMie};
const float E_SUN = ${ATMOSFERA.eSun.toFixed(1)};
const float G = ${ATMOSFERA.g};
const float G2 = ${(ATMOSFERA.g * ATMOSFERA.g).toFixed(4)};
const float QUATRO_PI = 12.566371;
const vec3 INV_LAMBDA4 = vec3(
  ${(1 / ATMOSFERA.comprimentosDeOnda[0] ** 4).toFixed(5)},
  ${(1 / ATMOSFERA.comprimentosDeOnda[1] ** 4).toFixed(5)},
  ${(1 / ATMOSFERA.comprimentosDeOnda[2] ** 4).toFixed(5)}
);

// profundidade óptica de O'Neil — válida SÓ para PROF 0,25 / casca 1,025
float escalaOtica(float fCos) {
  float x = 1.0 - fCos;
  return PROF * exp(-0.00287 + x * (0.459 + x * (3.83 + x * (-6.80 + x * 5.25))));
}

// a amostra VÊ o Sol? Só se o raio dela até o Sol não atravessa o globo
// (raio 1): o Sol acima do horizonte, ou abaixo dele mas por cima da
// curvatura — a distância do centro ao raio, h²(1 − cos²), passa de 1
bool solAlcancaAmostra(float angLuz, float altura) {
  return angLuz >= 0.0 || altura * altura * (1.0 - angLuz * angLuz) > 1.0;
}

void main() {
  vec3 raio = vPosRaios - uCamLocal;
  float fim = length(raio);
  raio /= max(fim, 1.0e-6);

  // entrada do raio na casca externa; câmera DENTRO dela começa nela
  // (max com 0 — sem ramo separado, sem NaN: o det já vem clampado)
  float b = 2.0 * dot(uCamLocal, raio);
  float c = dot(uCamLocal, uCamLocal) - RAIO_EXT * RAIO_EXT;
  float det = max(0.0, b * b - 4.0 * c);
  float perto = max(0.5 * (-b - sqrt(det)), 0.0);

  vec3 inicio = uCamLocal + raio * perto;
  float comprimento = max(fim - perto, 0.0);
  float alturaInicio = max(length(inicio), 1.0e-6);
  float angInicio = dot(raio, inicio) / alturaInicio;
  float offsetInicio = exp(-1.0 / PROF) * escalaOtica(angInicio);

  float passo = comprimento / float(${ATMOSFERA.amostras});
  float passoEscalado = passo * ESCALA;
  vec3 passoVec = raio * passo;
  vec3 ponto = inicio + passoVec * 0.5;
  vec3 acumulada = vec3(0.0);
  for (int i = 0; i < ${ATMOSFERA.amostras}; i++) {
    float altura = max(length(ponto), 1.0e-6);
    // O CHÃO PARA O RAIO (06/10): abaixo de 0,99 raio (o polar é 0,99665)
    // a amostra está DENTRO da Terra sólida — o raio cruzou o globo e o
    // resto do caminho fica atrás dele. Sem isto, no fragmento que vaza
    // pelo depth do disco (vista da Lua, near de 3 km: a frente do globo
    // e a casca de trás ficam a poucos passos de depth), exp(160·(1 − h))
    // passa de 65504, o alvo de meio-float grava infinito e o bloom o
    // espalha em NaN — os quadros PRETOS da Lua a 3,5°. Raio que não
    // toca o chão nunca entra aqui: o resto é bit a bit.
    if (altura < 0.99) break;
    float prof = exp(ESCALA_SOBRE_PROF * (RAIO_INT - altura));
    float angLuz = dot(uDirSolLocal, ponto) / altura;
    float angCam = dot(raio, ponto) / altura;
    float dispersao = clamp(
      offsetInicio + prof * (escalaOtica(angLuz) - escalaOtica(angCam)),
      0.0, 50.0
    );
    vec3 atenua = exp(-dispersao * (INV_LAMBDA4 * (KR * QUATRO_PI) + KM * QUATRO_PI));
    // ITEM 95: a sombra entra na FONTE desta amostra, com o piso do
    // crepúsculo. angLuz já é o cosseno Sol-zênite do ponto — o mesmo
    // ndotlGeo que o chunk usa para esvair a sombra pelo terminador — e
    // ponto/altura é a normal radial dele. Fora de eclipse o chunk
    // devolve vec3(1.0) EXATO e a multiplicação é identidade bit a bit.
    //
    // O CUSTO, declarado: isto põe o cone de eclipse DENTRO do laço —
    // ${ATMOSFERA.amostras} chamadas de fatorDeEclipseNoAr por fragmento do anel de
    // ar, não uma por fragmento. A mitigação é real e está no chunk: a
    // saída antecipada "if (uEclipseAtivo < 0.5) return vec3(1.0);"
    // (src/lib/atlas/eclipse.ts) faz com que, FORA de eclipse, o preço
    // seja ${ATMOSFERA.amostras} comparações de um uniforme mais o max contra o piso —
    // nenhuma das raízes, projeções e length do cone. Com eclipse
    // ativo, o corpo inteiro roda nas ${ATMOSFERA.amostras} amostras, e é aí que o preço
    // mora. NÃO MEDIDO COM gpu-profile: não há número de quadro ou de
    // ms para este trecho — a medição pertence ao regime do item 99, e
    // até ela existir esta é uma forma de custo conhecida, não um custo
    // quantificado.
    vec3 sombraDoAr = fatorDeEclipseNoAr(ponto, ponto / altura, angLuz);
    if (solAlcancaAmostra(angLuz, altura)) {
      acumulada += (atenua * sombraDoAr) * (prof * passoEscalado);
    }
    ponto += passoVec;
  }

  float fCos = dot(uDirSolLocal, raio);
  float faseR = 0.75 * (1.0 + fCos * fCos);
  float faseM = 1.5 * ((1.0 - G2) / (2.0 + G2)) * (1.0 + fCos * fCos)
    / pow(max(1.0 + G2 - 2.0 * G * fCos, 1.0e-4), 1.5);
  vec3 rayleigh = acumulada * (INV_LAMBDA4 * (KR * E_SUN));
  vec3 mie = acumulada * (KM * E_SUN);
  gl_FragColor = vec4((faseR * rayleigh + faseM * mie) * uLuzGanho, 1.0);
}
`;

/**
 * O LIMBO DO AR MEDIDO (variante `profundidade`) — o espalhamento
 * simples de Rayleigh com os MESMOS números da luz do pôr do sol
 * (`GLSL_TRANSMITANCIA_DO_SOL`: τ_R de Hansen & Travis/Bucholtz nos três
 * λ, H = 8 km, o raio equatorial, aerossol zero). O coeficiente na
 * altura h é β(λ, h) = (τ_R(λ)/H)·e^(−h/H) por km; a fase de Rayleigh,
 * P(θ) = ¾(1 + cos²θ), com média 1 na esfera.
 *
 * A CONTA, nas unidades do chão (o `TERRA_FRAG` escreve albedo·N·L·ganho,
 * que é π·L/E de um Lambert): L_ar = ganho·π·∫ β·P/(4π)·T_sol·T_vista ds
 * = ganho·(P/4)·∫ β·T_sol·T_vista ds. Nenhum ganho inventado, nenhum
 * E_SUN: o brilho do anel é o que o ar medido devolve.
 *
 * O RAIO DA CÂMERA vai de onde entra no ar (ou da câmera, se ela está
 * dentro) até onde sai ou bate no chão, e é marchado pelo trecho único
 * `arNoCaminho` (`GLSL_AR_NO_CAMINHO`) — o mesmo do véu sobre o chão e
 * sobre as nuvens, com o espalhamento múltiplo da tabela de Hillaire
 * (`ESPALHAMENTO_MULTIPLO`) somado ao simples na fonte de cada
 * amostra.
 *
 * O SOL ATÉ A AMOSTRA, analítico: com o Sol acima do horizonte da
 * amostra (χ ≤ 90°), Chapman como no chão; abaixo dele, o raio do Sol
 * desce até a altura rasante h_r = r·sen χ − R e sobe — o caminho é o
 * rasante inteiro menos a metade que fica atrás da amostra,
 * 2·e^(−h_r/H)·Ch(x_r, 90°) − e^(−h/H)·Ch(x, 180° − χ), a identidade de
 * Chapman com o e^(x(1 − sen χ)) já dobrado no expoente (h_r ≥ 0, então
 * nada passa de 1). Raio rasante que bate no globo: luz zero.
 *
 * O CHÃO É O ELIPSOIDE (o frame esticado do trecho) e o ECLIPSE entra
 * amostra a amostra, como no O'Neil. Sobre o disco os fragmentos de trás
 * morrem no depth da superfície, como os da `ATMOSFERA_FRAG`: o ar sobre
 * o chão e sobre as nuvens é o véu dos shaders deles (`arAtePonto`).
 *
 * AS GUARDAS: as raízes só depois de o radicando ser positivo, o
 * cosseno de Chapman grampeado em [0, 1], o rasante grampeado em 0, o
 * ponto de máxima aproximação calculado a partir do fragmento (perto do
 * ar) e não da câmera distante — sem perda de float a 60 raios.
 */
/**
 * O DISCO DO SOL FICA FORA DO ALFA DAS DUAS CASCAS DO LIMBO: a extinção
 * dele já é a medida por cor na CPU (`transmitanciaDoSolVisto`), e
 * esmaecer de novo aqui daria T². 1 dentro do raio angular do Sol, 0
 * fora, com uma rampa de um pixel na borda; o ângulo pelo produto
 * vetorial, no frame não esticado (em float32 o 1 − cos some nesse
 * tamanho). O raio é o médio (`RAIO_ANGULAR_DO_SOL_NA_TERRA`, ±1,7 % no
 * ano). O ponto do Sol e o clarão desenhados na cena fora do disco seguem
 * esmaecidos: a casca não os separa.
 */
export const GLSL_DENTRO_DO_DISCO_DO_SOL = /* glsl */ `
const float SEN_RAIO_DO_SOL = ${Math.sin(RAIO_ANGULAR_DO_SOL_NA_TERRA).toExponential(6)};
float dentroDoDiscoDoSol(vec3 direcao, vec3 sol) {
  float senAngulo = length(cross(direcao, sol));
  float borda = max(fwidth(senAngulo), 1.0e-7);
  float dentro = clamp((SEN_RAIO_DO_SOL + 0.5 * borda - senAngulo) / borda, 0.0, 1.0);
  return dot(direcao, sol) > 0.0 ? dentro : 0.0;
}
`;

export const ATMOSFERA_PROFUNDIDADE_FRAG =
  ATMOSFERA_CABECALHO +
  GLSL_TRANSMITANCIA_DO_SOL +
  GLSL_AR_NO_CAMINHO +
  GLSL_DENTRO_DO_DISCO_DO_SOL +
  /* glsl */ `
void main() {
  // antes de qualquer saída antecipada: a derivada da borda (fwidth) só é
  // definida fora de desvio que muda de pixel para pixel
  float foraDoDisco = 1.0 - dentroDoDiscoDoSol(normalize(vPosRaios - uCamLocal), uDirSolLocal);
  // o raio no frame esticado, a partir do fragmento (perto do ar)
  vec3 noAr = vPosRaios * ESTICA;
  vec3 paraOFragmento = noAr - uCamLocal * ESTICA;
  float distancia = length(paraOFragmento);
  vec3 raio = paraOFragmento / max(distancia, 1.0e-6);
  float tFragmento = dot(noAr, raio);
  vec3 m = noAr - tFragmento * raio; // o ponto do raio mais perto do centro
  float m2 = dot(m, m);
  float tCamera = tFragmento - distancia;
  float topo2 = TOPO_DO_AR * TOPO_DO_AR;
  // raio que erra o ar: T = 1, nada soma e o fundo passa inteiro
  if (m2 >= topo2) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float meiaCorda = sqrt(topo2 - m2);
  float tInicio = max(-meiaCorda, tCamera);
  float tFim = meiaCorda;
  bool paradoNoChao = false;
  if (m2 < 1.0) {
    // o chão para o raio — só se a câmera está antes da saída do globo
    float meiaCordaDoChao = sqrt(1.0 - m2);
    if (tCamera < meiaCordaDoChao) {
      tFim = min(tFim, -meiaCordaDoChao);
      paradoNoChao = true;
    }
  }
  if (tFim <= tInicio) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 vista;
  vec3 ar = arNoCaminho(m, raio, tInicio, tFim, uDirSolLocal, vista);
  // A COMPOSIÇÃO (material com fatores 1 e 1 − alfa): saída = ar + T·fundo,
  // T a transmitância da visada; atrás do chão analítico, T = 0. O alfa é
  // escalar (a média dos três canais): o que está atrás do limbo esmaece sem
  // avermelhar — a transmitância por cor pediria dois passes ou a mistura de
  // duas fontes, que o WebGL2 não tem em todo navegador. E o halo das
  // estrelas fortes (o ClaraoDoCampo) soma depois da cena, fora deste alfa:
  // atrás do ar baixo a estrela perde o ponto e guarda o halo.
  float opaco = paradoNoChao ? 1.0 : clamp(1.0 - (vista.r + vista.g + vista.b) / 3.0, 0.0, 1.0);
  opaco *= foraDoDisco;
  gl_FragColor = vec4(ar * uLuzGanho, opaco);
}
`;

/**
 * A FUSÃO DO AR (a troca do ar de hoje pelo tabelado com a Terra na tela): o
 * fragmento inteiro, com um peso na saída. As duas roupas da mesma casca
 * desenham uma sobre a outra, a que sai por baixo. A que entra pesa u; a que
 * sai pesa (1 − u)/(1 − u·a), e assim, com o mesmo alfa a nas duas, o fundo
 * passa 1 − a em toda a fusão: nada clareia nem escurece no meio do caminho.
 * `emLuz` = a casca do limbo, que soma luz já pesada (ar + T·fundo).
 */
export function comPesoDaFusao(frag: string, quem: 'entra' | 'sai', emLuz: boolean): string {
  const main = 'void main() {';
  if (frag.split(main).length !== 2) throw new Error('comPesoDaFusao: o fragmento tem de ter um main só');
  const peso = quem === 'entra' ? 'uFusaoDoAr' : '(1.0 - uFusaoDoAr) / max(1.0 - uFusaoDoAr * gl_FragColor.a, 1.0e-4)';
  return `${frag.replace(main, 'void desenhar() {')}
uniform float uFusaoDoAr;
void main() {
  desenhar();
  gl_FragColor${emLuz ? '' : '.a'} *= ${peso};
}
`;
}
