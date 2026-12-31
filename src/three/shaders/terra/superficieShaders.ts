import { GLSL_SOMBRA_ECLIPSE } from '../../../lib/atlas/eclipse';
import { GLSL_LUZ_DA_VISITA } from '../../../lib/atlas/luzDaVisita';
import {
  GLSL_NORMAL_LIDA,
  GLSL_QUADRO_TANGENTE,
  GLSL_SOMBRA_DO_HORIZONTE,
  GLSL_SOMBRA_PARCIAL_DO_RELEVO,
} from '../../world/corpos/corpos';
import { GLSL_AR_NO_CAMINHO, GLSL_GUARDAS, GLSL_TRANSMITANCIA_DO_SOL } from './arShaders';
import { GLSL_ALFA_DA_NUVEM, NUVEM_QUEBRADA, RAZAO_CASCA_NUVENS } from './nuvensShaders';

export const TERRA_VERT = /* glsl */ `
varying vec3 vLocal; // posição na ESFERA UNITÁRIA (o raio mora na matriz)
varying vec2 vUv;
void main() {
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * A SUPERFÍCIE. Dia (albedo × N·L), noite (linstep no terminador
 * GEOMÉTRICO — o espec do doador: smoothstep vaza 16% no lado diurno),
 * relevo (normal map em TBN analítica da esfera lat-long, com guarda de
 * polo). Na clássica, o especular segue o Blinn-Phong com F0 = 0,04
 * (CALIBRACAO_ATLAS). Na profundidade, a água tem seu próprio BRDF.
 *
 * `uLuzGanho` e o ECLIPSE multiplicam SÓ a componente direta, com a
 * sombra aplicada pelo chunk único da lib depois do BRDF. As luzes de
 * cidade são emissão e ficam fora de ambos. Não existe termo ambiente.
 *
 * O export de `TERRA_FRAG` deixa `terra.test.ts` conferir o shader montado.
 *
 * A RECEITA DO EYES entra em duas peças: o `ndotl` da DIRETA passa pelo
 * terminador logístico, e a LANTERNA DE LEITURA soma-se ao termo de luz
 * depois do Sol. As cidades usam `linstep` no terminador GEOMÉTRICO para
 * a luz noturna não vazar para o dia. As duas peças valem só para o chão.
 *
 * Na clássica, o especular segue o mesmo `ndotl` da difusa. Na
 * profundidade, o reflexo da água usa a incidência geométrica.
 *
 * As variantes compartilham o cabeçalho, a leitura da superfície e a
 * emissão. Só a profundidade define `REALCE_DO_RELEVO`.
 */
const SUPERFICIE_CABECALHO = /* glsl */ `
uniform sampler2D uMapaDia;
uniform sampler2D uMapaNoite;
uniform sampler2D uMapaNormal;
uniform sampler2D uMapaRugosidade;
uniform vec3 uDirSolLocal;  // corpo→Sol, frame LOCAL do globo (unitário)
uniform vec3 uCamLocal;     // câmera no frame local, em raios equatoriais
uniform float uLuzGanho;    // ganhoDoGlobo(dUA, política) — O escalar único
uniform float uNoiteGanho;  // EARTH_NIGHT_LIGHT_INTENSITY (emissão)
uniform vec3 uNormalEsc;    // (1, a/c, 1): normal do elipsoide escalado
uniform vec3 uEscalaLocal;  // (1, c/a, 1): ponto real do elipsoide
varying vec3 vLocal;
varying vec2 vUv;
${GLSL_GUARDAS}
${GLSL_SOMBRA_ECLIPSE}
${GLSL_LUZ_DA_VISITA}
${GLSL_NORMAL_LIDA}
`;

const SUPERFICIE_ATE_O_ESPECULAR = /* glsl */ `void main() {
  vec3 n = normSeguro(vLocal * uNormalEsc);
  vec3 pElip = vLocal * uEscalaLocal;

  // TBN analítica da esfera lat-long; no polo (leste degenerado) o
  // relevo cede ao normal geométrico em vez de dividir por ~0.
  vec3 leste = vec3(n.z, 0.0, -n.x);
  float lLeste = length(leste);
  vec3 nRelevo = n;
  if (lLeste > 1.0e-4) {
    leste /= lLeste;
    vec3 norte = cross(n, leste);
    vec3 tn = normalLida(texture2D(uMapaNormal, vUv).rgb);
    nRelevo = normSeguro(leste * tn.x + norte * tn.y + n * tn.z);
#ifdef REALCE_DO_RELEVO
    // o relevo realçado (item 232, declarado): alturas ×k → inclinação
    // ×k; o zero do mapa é 128/255 (o mar), que fica onde está. Em k = 1
    // o ramo não corre e a normal é a medida, bit a bit.
    if (uRealceDoRelevo != 1.0) {
      vec2 inclinacao = 1.0 / 255.0 + uRealceDoRelevo * (tn.xy - 1.0 / 255.0);
      nRelevo = normSeguro(leste * inclinacao.x + norte * inclinacao.y + n * tn.z);
    }
#endif
  }

  float ndotlGeo = dot(n, uDirSolLocal);          // terminador geométrico
  // o terminador da LUZ passa pela logística do Eyes (item 93); em
  // real o uniform é 0 e isto volta a ser max(N.L, 0)
  float ndotl = terminadorSuave(dot(nRelevo, uDirSolLocal));
  vec3 albedo = texture2D(uMapaDia, vUv).rgb;

`;

const ESPECULAR_CLASSICO = /* glsl */ `  // especular do oceano: Blinn-Phong normalizado com Fresnel de Schlick,
  // brilho derivado do mapa de rugosidade (clampado — pow nunca vê base
  // fora de [0,1] nem expoente <= 0)
  vec3 v = normSeguro(uCamLocal - pElip);
  vec3 h = normSeguro(uDirSolLocal + v);
  float rug = clamp(texture2D(uMapaRugosidade, vUv).r, 0.05, 1.0);
  float brilho = max(2.0 / max(rug * rug, 4.0e-4) - 2.0, 1.0e-2);
  float ndoth = clamp(dot(nRelevo, h), 0.0, 1.0);
  float dEspec = pow(ndoth, brilho) * (brilho + 8.0) * 0.03978873; // /(8π)
  float vdoth = clamp(dot(v, h), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - vdoth, 5.0);
  float espec = dEspec * fresnel * ndotl;

`;

const GLSL_REFLEXO_DO_MAR = /* glsl */ `
// Cox & Munk (1954), doi:10.1364/JOSA.44.000838, §6.3, mar sem filme:
// sigma_c² + sigma_u² = 0,003 + 0,00512 W, com W em m/s a 41 pés.
// Escolhemos vento fixo de 7 m/s e Beckmann isotrópico. Em Beckmann,
// cada eixo tem variância alfa²/2, daí alfa² = 0,03884 (alfa ≈ 0,197).
const float ALFA2_DO_MAR = 0.003 + 0.00512 * 7.0;

// Smith para Beckmann, aproximação de Walter et al. (2007), eq. (27).
float smithBeckmann(float ndot) {
  float a = ndot / sqrt(ALFA2_DO_MAR * max(1.0 - ndot * ndot, 1.0e-6));
  if (a >= 1.6) return 1.0;
  return (3.535 * a + 2.181 * a * a) / (1.0 + 2.276 * a + 2.577 * a * a);
}

float especularDoMar(float rug, float ndotl, float ndotv, float ndoth, float vdoth) {
  // Especular invertido do Solar System Scope, usado como máscara.
  // Mar e grandes lagos são escuros, terra e rios estreitos tendem a branco.
  // A faixa 0,05–0,5 suaviza os texels mistos das margens.
  float seco = linstep(0.05, 0.5, rug);
  float agua = 1.0 - seco * seco * (3.0 - 2.0 * seco);
  if (agua <= 0.0 || min(ndotl, ndotv) <= 0.0 || ndoth <= 0.0 || vdoth <= 0.0) return 0.0;

  float cos2 = max(ndoth * ndoth, 1.0e-4);
  // D de Beckmann (Walter et al., eq. 25) × π, na escala albedo × N·L da casa.
  float dEspec = exp(-(1.0 - cos2) / (ALFA2_DO_MAR * cos2)) / (ALFA2_DO_MAR * cos2 * cos2);
  float gEspec = smithBeckmann(ndotl) * smithBeckmann(ndotv);
  // Schlick com F0 = ((1,333 − 1)/(1,333 + 1))² ≈ 0,02.
  float fresnel = 0.02 + 0.98 * pow(1.0 - vdoth, 5.0);
  // N·L da irradiância cancela o N·L no denominador do BRDF.
  return agua * dEspec * gEspec * fresnel / (4.0 * max(ndotv, 1.0e-4));
}
`;

const SUPERFICIE_LUZ_DIRETA = /* glsl */ `  // A LUZ ANTES DO ALBEDO (item 93): o Sol passa pelo ganho e pelo
  // eclipse, e a LANTERNA soma-se depois, com a soma saturada em 1. A
  // lanterna leva a sombra do eclipse junto — sem isso a umbra sobre
  // Durango deixava de ser preta e a totalidade sumia do mapa (a
  // divergencia declarada em luzDaVisita.ts). O especular e' lobulo,
  // nao albedo: ele acompanha o Sol e fica fora da lanterna (um fill de
  // camera nao faz brilho de espelho).
  vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 luzSol = vec3(uLuzGanho) * sombras;
  vec3 luz = luzDoGlobo(vec3(ndotl) * luzSol, lanternaDeLeitura(nRelevo, v, sombras));
  vec3 direta = albedo * luz + vec3(espec) * luzSol;

`;

const SUPERFICIE_EMISSAO = /* glsl */ `  // luzes noturnas: EMISSÃO — só no lado escuro, pelo linstep do espec
  // (o smoothstep do doador vazava 16% no lado diurno), fora do ganho.
  float mascaraNoite = linstep(-0.1, 0.1, -ndotlGeo);
  vec3 luzes = texture2D(uMapaNoite, vUv).rgb * (mascaraNoite * uNoiteGanho);

`;

/** A saída da `classica`: o chão como sai da superfície, sem ar no caminho. */
const SUPERFICIE_SAIDA = /* glsl */ `  gl_FragColor = vec4(direta + luzes, 1.0);
}
`;

export const TERRA_FRAG =
  SUPERFICIE_CABECALHO +
  SUPERFICIE_ATE_O_ESPECULAR +
  ESPECULAR_CLASSICO +
  SUPERFICIE_LUZ_DIRETA +
  SUPERFICIE_EMISSAO +
  SUPERFICIE_SAIDA;

/**
 * A SUPERFÍCIE COM AS NUVENS NO CAMINHO DO SOL — o `TERRA_FRAG` inteiro
 * (os mesmos três trechos), menos a luz direta.
 *
 * A GEOMETRIA, no espaço da esfera unitária do mesh (onde o elipsoide é
 * esfera e a casca das nuvens é a esfera de raio r = RAZAO_CASCA_NUVENS):
 * o raio que sai do ponto p rumo ao Sol cruza a casca em
 * q = p + (−b + √(b² + r² − 1))·Ls, com Ls o Sol levado a esse espaço
 * (`uDirSolLocal * uNormalEsc`, normalizado) e b = max(p·Ls, 0). O
 * radicando é ≥ r² − 1 > 0 (nunca NaN), e o grampo em b para o alcance
 * da sombra em ~350 km além do terminador.
 *
 * O TEXEL de q sai por diferença de ângulos a partir do `vUv` do ponto
 * (nunca por `acos`): Δu pelo ângulo assinado entre (−x, z) de p e de q
 * — a convenção da SphereGeometry, u = atan(z, −x)/2π (pinada em
 * terra.test.ts) — e Δv pela diferença de latitude, atan(y, |xz|)/π.
 * A deriva das nuvens entra como `uDeslocU` = fract(−θ/2π), calculado na
 * CPU em float64 (u_nuvem = u_chão − θ/2π); nem θ nem seno ou cosseno
 * dele chegam à GPU.
 *
 * A NUVEM NO CAMINHO. O α que a casca
 * desenha (`alfaDaNuvem`, a opacidade vertical) é lido como a REFLETÂNCIA
 * da nuvem; sem absorção, o que não volta passa — com o Sol a pino, direto
 * + difuso = 1 − α. O texel é um campo quebrado: a fração f = min(α/Rc, 1)
 * dele coberta de nuvem GROSSA, Rc = 0,633 (τc = 23, o limite de nuvem
 * grossa do ISCCP — Rossow & Schiffer 1999 —, pela refletância de duas
 * correntes sem absorção de Bohren 1987, R = (1−g)τ/(2 + (1−g)τ), g =
 * 0,85). Duas parcelas (`nuvemQuebrada`):
 *  - D, o FEIXE DIRETO, lido no texel q do raio do Sol: o que passa pelos
 *    buracos mais o que atravessa a nuvem grossa pela escala delta
 *    (Joseph, Wiscombe & Weinman 1976: o pico de difração, f = g², cai a
 *    centenas de metros do raio, dentro do texel, e conta como direto),
 *    D = 1 − f·(1 − e^(−(1−g²)τ/μ0)), μ0 o cosseno do zênite do Sol NA
 *    casca (≥ 0,055 no terminador);
 *  - F, a DIFUSA que a nuvem transmite e sai pela base, F = f·(1 −
 *    max(α, Rc)), lida no texel logo ACIMA do ponto e espalhada como chega
 *    ao chão: pelo fator de forma h²/(h² + ρ²)², metade dentro de ρ = h, o
 *    α de F é lido com a pegada de 2h (h a altura da casca; nunca menor
 *    que a do pixel), para evitar uma franja creme na borda das nuvens.
 * D passa pelas montanhas e leva o especular; F não (vem da base da
 * nuvem, que está acima delas). As duas são só do Sol: a lanterna (fill
 * de câmera) e as cidades (emissão) não atravessam nuvem nenhuma. Céu
 * limpo (α = 0): D = 1, F = 0 — a luz do `TERRA_FRAG`. As medidas e as
 * contas: `capturas/efeitos-timidos/nuvens/medidas-v2.md`. Vieses
 * declarados: F não segue a encosta; o total não depende de μ0 (Bohren),
 * então com o Sol baixo F sai um pouco alto.
 *
 * AS MONTANHAS: a sombra do relevo
 * medido (ETOPO 2022) sai dos dois mapas de horizonte pelo chunk da casa
 * (`GLSL_SOMBRA_DO_HORIZONTE`, o de Hipérion, no frame de
 * `GLSL_QUADRO_TANGENTE` — o leste/norte do `TERRA_FRAG`) e multiplica o
 * feixe D: é uma sombra do Sol, como a da nuvem. É a sombra SÓ do relevo
 * e PARCIAL (`sombraParcialDoRelevo`, a lei gama da célula): o teste cru
 * apaga o chão plano na faixa que a logística da `assistida` acende
 * além do terminador, e o degrau no seno médio apaga a célula de
 * 9,8 km inteira. Sem os mapas (`uHorizonte` 0: a carga é `classica` e
 * a troca é ao vivo) o fator é 1 exato até a próxima carga.
 *
 * O RELEVO REALÇADO: `uRealceDoRelevo`
 * = k multiplica as alturas — a inclinação da normal (o mar, o zero do
 * mapa, fica plano) e a tangente de cada seno do horizonte, antes da
 * interpolação e da lei gama (`senoDoHorizonte`, que lê o mesmo
 * `REALCE_DO_RELEVO`). É modo declarado (`?relevo=realcado`, k = 3):
 * a ficha e o selo dizem. Uniform e não define — a troca é ao vivo, sem
 * recompilar; em k = 1 os dois ramos não correm.
 *
 * O CÉU NA SOMBRA: o Sol normalizado no zênite já traz
 * o céu dentro; a luz que chega se divide em DIRETO + CÉU pela Rayleigh do
 * SPCTRAL2 (Bird & Riordan 1986): direto = Tr, céu = 0,5·(1 − Tr^0,95),
 * Tr = e^(−τ·m), com τ e a massa m de Chapman do próprio ar do app, e
 * s = céu/(direto + céu) por canal (`fracaoDoCeu`: 9/16/32 % em R/G/B com
 * o Sol a 15°, 4/7/14 % a 40°). Nuvens e montanhas barram só o direto; o
 * céu ilumina como o chão PLANO (sem a encosta ao Sol), vezes a fração do
 * céu que a faceta vê, V = (1 + n_relevo·n)/2 (céu isotrópico, Liu &
 * Jordan 1963). Chão plano aceso e limpo: a soma volta ao termo solar.
 * Medidas e erros declarados (sem a reflexão chão–céu do SPCTRAL2, +1–3 %;
 * o céu acima da casca de nuvens não é barrado por ela; aerossol 0):
 * `capturas/efeitos-timidos/nuvens/medidas-ceu.md`.
 *
 * A LUZ DO PÔR DO SOL: o Sol que chega ao chão (h = 0 km, cosseno
 * do zênite = `ndotlGeo`) passa por `transmitanciaDoSol`, no `luzSol`,
 * como o eclipse — então a difusa, o brilho do mar e a faixa macia da
 * `assistida` avermelham com o Sol baixo, e a lanterna não. Em
 * `assistida` o fator passa pela tradução de tela do `luzDoGlobo`, junto
 * com o cosseno e o eclipse: o chão tinge mais que as nuvens, que somam
 * linear.
 *
 * O AR NO CAMINHO DA CÂMERA (a perspectiva aérea): o que sai do
 * chão (a luz direta, a lanterna e as cidades) chega à câmera atravessado
 * pelo ar, L_visto = L_chão·T_vista + L_ar, com T_vista e L_ar integrados
 * da câmera ao chão pelo MESMO trecho do limbo (`arAtePonto`, com o
 * espalhamento múltiplo) e o ganho do Sol no L_ar. O caminho de vista NÃO
 * é normalizado: olhando para baixo, uma massa de ar dá um véu leve; perto
 * do horizonte, dezenas delas dão o véu forte.
 * SEM CONTAR O AR DUAS VEZES: o mapa do dia (o 8k do Solar System Scope,
 * do Blue Marble da NASA) é refletância de superfície do MODIS, com o ar
 * já removido — o véu entra uma vez, aqui. A normalização do Sol que
 * CHEGA pelo zênite fica (a do pôr do sol, acima): ela segura o meio-dia
 * no brilho do mapa e não acende véu nenhum, só tinge o Sol baixo. O
 * preço, declarado: com o Sol a pino o céu devolve ao chão, em luz
 * difusa, cerca de metade do que o feixe direto perde (o Rayleigh espalha
 * metade para baixo), então o chão sai ~τ/2 claro demais — 9% no azul,
 * 2,5% no vermelho.
 */
export const TERRA_PROFUNDIDADE_FRAG =
  SUPERFICIE_CABECALHO +
  /* glsl */ `uniform sampler2D uMapaNuvens;
uniform float uDeslocU;     // fract(−θ/2π) da deriva das nuvens (CPU, float64)
#define REALCE_DO_RELEVO
uniform float uRealceDoRelevo; // 1 = as alturas medidas; o realçado declarado (Ajustes) as multiplica
${GLSL_ALFA_DA_NUVEM}
${GLSL_TRANSMITANCIA_DO_SOL}
${GLSL_AR_NO_CAMINHO}
${GLSL_QUADRO_TANGENTE}
${GLSL_SOMBRA_DO_HORIZONTE}
${GLSL_SOMBRA_PARCIAL_DO_RELEVO}
const float REFLETANCIA_DA_NUVEM_GROSSA = ${NUVEM_QUEBRADA.refletanciaGrossa}; // Rc: τc = 23, o limite do ISCCP
const float UM_MENOS_G = ${(1 - NUVEM_QUEBRADA.g).toFixed(2)};   // g = ${NUVEM_QUEBRADA.g}, a assimetria da gota
const float UM_MENOS_G2 = ${(1 - NUVEM_QUEBRADA.g ** 2).toFixed(4)}; // a escala delta: o pico de difração f = g² conta como direto
const float ALFA_TETO_DA_SOMBRA = ${NUVEM_QUEBRADA.alfaTeto};
// o campo quebrado: vec2(D, F) a partir do α no raio do Sol (aq), do α
// sobre o ponto com a pegada da difusa (ap) e do cosseno do Sol na casca
vec2 nuvemQuebrada(float aq, float ap, float mu0) {
  float fq = min(aq / REFLETANCIA_DA_NUVEM_GROSSA, 1.0);
  float fp = min(ap / REFLETANCIA_DA_NUVEM_GROSSA, 1.0);
  float ac = max(aq, REFLETANCIA_DA_NUVEM_GROSSA);
  float tc = UM_MENOS_G2 * 2.0 * ac / (UM_MENOS_G * (1.0 - ac));
  return vec2(1.0 - fq * (1.0 - exp(-tc / mu0)), fp * (1.0 - max(ap, REFLETANCIA_DA_NUVEM_GROSSA)));
}
vec2 sombraDasNuvens(vec3 local, vec2 uv) {
  vec3 p = normSeguro(local);
  vec3 ls = normSeguro(uDirSolLocal * uNormalEsc);
  float b = max(dot(p, ls), 0.0);
  float r = ${RAZAO_CASCA_NUVENS};
  float t = -b + sqrt(b * b + r * r - 1.0);
  vec3 q = p + t * ls;
  vec2 a = vec2(-p.x, p.z);
  vec2 c = vec2(-q.x, q.z);
  float rp = length(a);
  float rq = length(c);
  // perto do polo o ângulo em u não existe: Δu = 0, e o atan nunca vê (0, 0)
  float degenerado = step(rp * rq, 1.0e-8);
  float du = (1.0 - degenerado) * atan(a.x * c.y - a.y * c.x, dot(a, c) + degenerado)
    / 6.28318531;
  float dv = (atan(q.y, rq) - atan(p.y, rp)) / 3.14159265;
  // o cosseno do zênite do Sol NA casca (≥ 0,055 no terminador)
  float mu0 = (b + t) / r;
  float aq = min(alfaDaNuvem(uv + vec2(du + uDeslocU, dv), dFdx(uv), dFdy(uv)), ALFA_TETO_DA_SOMBRA);
  // a difusa sai da base, a h km, logo acima do ponto: o α dela com a
  // pegada de 2h em u e em v, nunca menor que a do pixel
  float hKm = (r - 1.0) * RAIO_DO_AR_KM;
  float rho = max(length(vec2(p.x, p.z)), 0.05);
  vec2 gx = dFdx(uv);
  vec2 gy = dFdy(uv);
  vec2 pegadaU = vec2(max(2.0 * hKm / (6.28318531 * RAIO_DO_AR_KM * rho), abs(gx.x) + abs(gy.x)), 0.0);
  vec2 pegadaV = vec2(0.0, max(2.0 * hKm / (3.14159265 * RAIO_DO_AR_KM), abs(gx.y) + abs(gy.y)));
  float ap = min(alfaDaNuvem(uv + vec2(uDeslocU, 0.0), pegadaU, pegadaV), ALFA_TETO_DA_SOMBRA);
  return nuvemQuebrada(aq, ap, mu0);
}
// a fração s da luz do Sol que chega ao chão como CÉU, por canal
vec3 fracaoDoCeu(float cosZenite) {
  float m = massaDeArDeChapman(RAIO_DO_AR_KM / ALTURA_DE_ESCALA_KM, clamp(cosZenite, 0.0, 1.0));
  vec3 direto = exp(-(TAU_RAYLEIGH + TAU_AEROSSOL) * m);
  vec3 ceu = 0.5 * (1.0 - exp(-0.95 * (TAU_RAYLEIGH + TAU_AEROSSOL) * m));
  return ceu / (direto + ceu);
}
// o direto (aceso pela encosta) passa por tDireto; o céu acende como o
// chão plano, na fração vistaDoCeu que a faceta vê
vec3 luzDoSolEDoCeu(vec3 escuro, vec3 aceso, vec3 plano, float tDireto, float vistaDoCeu, vec3 s) {
  return escuro + (1.0 - s) * tDireto * (aceso - escuro) + s * vistaDoCeu * (plano - escuro);
}
` +
  GLSL_REFLEXO_DO_MAR +
  SUPERFICIE_ATE_O_ESPECULAR +
  /* glsl */ `  vec3 v = normSeguro(uCamLocal - pElip);
  vec3 h = normSeguro(uDirSolLocal + v);
  float espec = especularDoMar(
    texture2D(uMapaRugosidade, vUv).r,
    clamp(ndotlGeo, 0.0, 1.0),
    clamp(dot(n, v), 0.0, 1.0),
    clamp(dot(n, h), 0.0, 1.0),
    clamp(dot(v, h), 0.0, 1.0)
  );

  // A LUZ ANTES DO ALBEDO, com as NUVENS e as MONTANHAS NO CAMINHO DO
  // SOL: o feixe direto D da nuvem vezes a sombra parcial do relevo (os
  // mapas de horizonte, sobre a normal geométrica) mais a difusa F que a
  // nuvem deixa passar, e o céu por fora dos dois; a lanterna fica de fora
  // (a mesma do TERRA_FRAG), e o especular é do feixe, então apaga junto.
  // O Sol chega pelo ar (a luz do pôr do sol): a cor dele no chão, como o
  // eclipse, é fator do Sol e só dele.
  vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);
  vec3 luzSol = vec3(uLuzGanho) * sombras * transmitanciaDoSol(0.0, ndotlGeo);
  vec2 nuvens = sombraDasNuvens(vLocal, vUv);
  float transmissao = nuvens.x * sombraParcialDoRelevo(n, vUv, uDirSolLocal);
  vec3 lanterna = lanternaDeLeitura(nRelevo, v, sombras);
  vec3 escuro = luzDoGlobo(vec3(0.0), lanterna);
  vec3 luz = luzDoSolEDoCeu(
    escuro,
    luzDoGlobo(vec3(ndotl) * luzSol, lanterna),
    luzDoGlobo(vec3(terminadorSuave(ndotlGeo)) * luzSol, lanterna),
    transmissao + nuvens.y,
    0.5 * (1.0 + dot(nRelevo, n)),
    fracaoDoCeu(ndotlGeo)
  );
  vec3 direta = albedo * luz + vec3(espec * transmissao) * luzSol;

` +
  SUPERFICIE_EMISSAO +
  /* glsl */ `  // O AR ENTRE A CÂMERA E O CHÃO (a perspectiva aérea): o chão chega
  // atravessado (T_vista) e o ar acende por cima, até o chão do frame
  // esticado (a esfera unitária, onde vLocal mora)
  vec3 vista;
  vec3 veu = arAtePonto(uCamLocal * ESTICA, vLocal, 1.0, uDirSolLocal, vista);
  gl_FragColor = vec4((direta + luzes) * vista + veu * uLuzGanho, 1.0);
}
`;
