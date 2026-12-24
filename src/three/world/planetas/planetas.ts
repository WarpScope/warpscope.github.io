// ============================================================
// A CAMADA `planetas` (D3 da Onda 4) — os pontos fotométricos dos
// corpos do sistema, desenhados pela MESMA PSF das 328.749 estrelas do
// campo: o Sol e os nove do retrato congelado, mais a LUA desde 30/08
// (item 108). Onze vértices, uma lei só.
//
// ------------------------------------------------------------
// POR QUE A LUA ENTROU (item 108, a terceira perna)
// ------------------------------------------------------------
// A régua do palco (`corpos.ts`, `LIMIAR_DO_GATE_PX`) sempre prometeu,
// por escrito, que abaixo de 4 px "um globo texturizado não comunica
// nada que o ponto fotométrico já não comunique — e o ponto tem a
// fotometria certa". Para as luas essa promessa era vazia: elas não
// tinham ponto. O resultado, MEDIDO no quadro final do filme
// (`capturas/item108-lua-fotometria.json`): a Lua a 389 mil km, que é
// magnitude −12,7, saía com pico 148 de 255 enquanto SETE das dez
// fontes de fundo do rastro saíam acima dela, a mais viva com 230
// (`item108-lua-ponto-fotometria-v2.json` tem as dez com coordenada). A
// ordem fotométrica do céu estava invertida por ordens de grandeza.
// (ERRATA de 31/08: o texto dizia "dez, entre 166 e 244". Esse número
// vinha de uma varredura que não exigia MÁXIMO LOCAL — OITO das dez
// eram o mesmo borrão, x 775–781 × y 343–347, uma fonte compacta
// sentada no halo da Terra a 394 px do centro dela, logo fora do corte
// de 340 px. O fato não muda; o topo do fundo é 230.)
//
// A CAUSA, e ela não é do filme: o GLOBO e o PONTO vivem em unidades
// diferentes. O globo é exposto "para si" (`luzDaVisita.ts`, Sol = 1 —
// a fotografia da visita que o dono escolheu), e nessa régua a
// superfície da Lua vale o albedo dela, ~0,12, dê-se onde estiver. O
// ponto é normalizado por `EXPO_M0` — a régua em que a estrela vive. As
// duas só se encontram no CROSSFADE: o ponto carrega o fluxo verdadeiro
// enquanto o disco é pequeno e cede (`aCede`) quando o disco cresce o
// bastante para carregá-lo sozinho. Sem ponto, um corpo resolvido
// pequeno cai no vão entre as duas réguas — e foi o olho do dono que o
// viu primeiro.
//
// E POR QUE NÃO SE CONSERTA DO LADO DO GLOBO — é ESCOLHA DE DESENHO, e
// a razão não é o teto: na régua de tela a superfície da Lua ali vale
// ~3,5e4 por pixel, abaixo do teto do half-float do composer (65.504);
// quem estoura esse teto é a Terra ao lado (~1,8e5). O motivo verdadeiro
// é o PERFIL: o ponto tem a compressão na emissão (`β·asinh`, Lei §7)
// justamente para carregar fluxo grande em pouco pixel, e o globo não
// tem nem deve ter — comprimir o globo achataria o modelado da
// superfície, que é a coisa que o globo existe para mostrar. A
// arquitetura da casa já respondia a pergunta: quem carrega fluxo
// grande em pouco pixel é o ponto.
//
// A DOUTRINA, em uma frase: nada aqui é inflado. Um planeta aparece
// quando o brilho aparente dele manda, como no céu de verdade — e é por
// isso que este arquivo não tem nenhum tamanho, nenhuma exposição
// própria e nenhum escalar didático. O que ele tem é posição real
// (D1), magnitude por quadro (D3) e a PSF compartilhada da casa
// (`GLSL_STAR_PSF`, `shaders/common.ts`).
//
// ------------------------------------------------------------
// 0. O QUE O M4 DA LEI DA ESTRELA FECHOU (2026-08-22)
// ------------------------------------------------------------
// "Não são estrelas: consomem o INSTRUMENTO da lei e mantêm a fase
// MH18" — a frase mora na linha `planetas` de
// `cadastroDeRepresentacoes.ts`, que é o censo cobrado por teste; a §4
// da Lei enxugou a entrada M4 quando ela fechou. As duas metades são o contrato
// desta camada, e a segunda é tão importante quanto a primeira:
//
//   CONSOME o instrumento — exposição de referência, largura da PSF e
//     β da compressão chegam numa `CalibracaoDaCasa` (`estrela.ts`),
//     escrita UMA vez no construtor. Antes vinham por duas portas
//     laterais: `{expoM0, sigmaPx}` do material do CAMPO DE CATÁLOGO
//     (pela interface `PsfDoCampo`, que morreu aqui) e o β de
//     `shaders/starShaders`. Nenhuma das duas era a lei, e a primeira
//     amarrava a calibração dos dez corpos a uma representação que
//     ainda vai migrar (M3): mover o ponto-zero do catálogo teria
//     movido os planetas junto, calado.
//
//   NÃO consome o resto — nem a repartição (`repartir`), nem a
//     radiância de corpo negro, nem o clarão de asas. Planeta não é
//     fonte: o brilho dele é luz do Sol refletida, a cor é albedo por
//     banda e a fase é MH18 (`fotometria.ts`, §5.4 da Lei). É por isso
//     que a linha do cadastro diz `destino: 'instrumento'` e não
//     `migra`: a camada consome a LEI (parâmetros) e não a implementa.
//
// O que NÃO mudou no pixel, e é a razão de o M4 ser "risco baixo": o
// director sempre entregou ao campo os MESMOS `EXPO_M0`/`SIGMA_PX` de
// `luzDaCasa`, então trocar quem os passa é bit-idêntico por
// construção. O que muda é a DIREÇÃO da dependência.
//
// ------------------------------------------------------------
// 1. A PONTE DE FRAME (D1) — uma rotação e uma multiplicação
// ------------------------------------------------------------
// A cena JÁ é heliocêntrica equatorial J2000 cartesiana em pc com o Sol
// na ORIGEM (`galaxy.ts:42-53` + `config.ts:172-179`). Logo a ponte é
//     posição de cena = eclipticaParaEquatorial(vetorUA) × AU_PARA_PC,
// e o Sol é o vértice 0 em (0,0,0) — não por convenção, por construção.
// PROIBIDO (pinado por teste de texto-fonte, que cobra a AUSÊNCIA dos
// dois nomes neste arquivo) o caminho galactocêntrico composto de
// `frameGalactico` + `galaxy`: ele dá a volta por 8.150 pc e erra a
// origem em 0,1134 UA MEDIDOS, além de morrer na quantização de float32
// (o epsilon a 8.150 pc é ~100 UA — risco declarado no mapa da casa).
//
// As posições NASCEM ESTÁTICAS: escritas UMA vez no construtor, a
// partir da época FIXA (`retrato2026.ts`, D4). É esse o estado do
// filme, e ele não tem relógio nenhum — o anti-padrão nº 6 da casa
// continua pinado pela ausência de `Date` neste arquivo.
//
// A MÁQUINA DO TEMPO (Onda 5, F4/D2) não desfaz isso: ela acrescenta um
// SEGUNDO caminho, `escreverInstante`, que só roda quando alguém de
// fora entrega um `jd` e uma fonte de efeméride. O relógio é do
// Director — a camada nunca pergunta que horas são, e por isso o teste
// de texto-fonte que proíbe `Date` aqui segue valendo palavra por
// palavra. Sem esse chamador, esta camada é exatamente a da Onda 4.
//
// ------------------------------------------------------------
// 2. UMA CONVENÇÃO SÓ DE MAGNITUDE — o porquê de `aMagBase` ser em pc
// ------------------------------------------------------------
// A F1 entrega DUAS leis (fotometria.ts), e elas falam unidades
// diferentes:
//     planetária  m = H + 5·log10(r_UA) + 5·log10(d_obs_UA) − 2,5·log10(Φ)
//     estelar     m = M_V + 5·log10(d_pc/10)
// Deixar as duas no shader significaria uma ramificação por vértice E
// duas réguas de distância no mesmo laço — erro esperando acontecer.
// Em vez disso o atributo é NORMALIZADO para uma convenção única:
//
//     aMagBase = a magnitude do corpo visto de 1 pc, em fase zero.
//
// Com ela o vertex tem UMA linha para os onze:
//     m = aMagBase + 5·log10(d_pc) − 2,5·log10(Φ)
// (o Sol entra com Φ = 1, ver abaixo). A conversão dos nove é exata e
// derivada do conversor ÚNICO, nunca de um literal novo:
//     aMagBase_pc = aMagBase_UA + 5·log10(UA por pc),
// porque 5·log10(d_pc · UA_por_pc) = 5·log10(d_pc) + 5·log10(UA_por_pc).
// O Sol entra direto: `−0,15` É a magnitude dele a 1 pc.
//
// O PONTO-ZERO DO SOL, e por que a função do campo não entra aqui. A
// lei de magnitude aparente do catálogo (`lodStellar.ts`) é
// `−0,15 − 2,5·logLum + 5·log10(d)`, e com logLum 0 (o Sol) dá
// exatamente `−0,15 + 5·log10(d)` — equivalente a M_V☉ = 4,85, MEDIDO
// pela F1 (o 4,83 publicado difere 0,02 mag; ver o cabeçalho de
// `fotometria.ts`). Reusar a FUNÇÃO seria o erro: ela CLAMPA a
// distância em 1e-3 pc = 206 UA e satura exatamente DENTRO do domínio
// profundo — achado da F1, pinado em `fotometria.test.ts`, e o motivo
// de o teste de texto-fonte desta camada cobrar que o nome dela NÃO
// apareça neste arquivo. Aqui a mesma lei é escrita SEM o clamp, com
// uma guarda mínima contra d = 0 (`DIST_MIN_PC`), e a igualdade do
// ponto-zero com a função do campo avaliada em 1 pc (onde o clamp não
// age) é pinada em `planetas.test.ts`.
//
// A CONTA QUE A GPU FAZ, e não outra: `log2(x) · 0,30103`, o mesmo
// idioma do `STAR_VERT` (`starShaders.ts`) e do espelho JS que vive ao
// lado dele. Não vira `Math.log10` no espelho TS abaixo pelo mesmo
// motivo de lá: o espelho existe para PREVER o pixel da GPU.
//
// FASE DO PONTO (D10 / F8): Φ sai de `fatorDeFaseDoPonto` (polinomial
// por corpo, domínio + emenda contínua com Lambert fora; Saturno
// com termo de anel; a Lua com a lei própria de [ALLEN76]). O ângulo
// ainda é Sol–corpo–observador (Sol na origem). `faseDoVertice`
// CONTINUA Lambert — é o espelho geométrico que a cessão do globo lê;
// o brilho do ponto é `aFase`.
//
// ------------------------------------------------------------
// 3. O QUE ESTA CAMADA NÃO FAZ
// ------------------------------------------------------------
// Sem extinção interestelar e sem cessão (`aFade`/`aFocus`): o gás
// entre a câmera e um planeta a 40 UA é nada, e ninguém cede a ninguém
// dentro do sistema solar. Sem `uFocus`. Não assina a troca de
// qualidade e não zera a contagem de estabilidade da captura (D8:
// qualidade não recria geometria — e esta camada não tem geometria para
// recriar). Sem alocação por quadro: três uniforms, escritos só quando
// mudam (M4 da casa).
//
// O FRAGMENT é o `STAR_FRAG` do campo, IMPORTADO e não copiado. É o que
// torna a fotometria relativa planeta↔estrela honesta de verdade: os
// dois pontos passam pelo mesmo gaussiano, pelo mesmo halo, pelos
// mesmos espinhos de difração e pelo mesmo `discard r² > 1`.
// ============================================================
import * as THREE from 'three';
import { AU_PARA_PC, eclipticaParaEquatorial } from '../../../lib/atlas/frameGalactico';
import { GLSL_STAR_PSF } from '../../shaders/common';
import { GLSL_PONTO_NA_BORDA, GLSL_PONTO_NA_BORDA_VARYINGS } from '../../shaders/pontoNaBorda';
import { fluxoDeMagnitude, picoDaPsf } from '../../luzDaCasa';
import type { CalibracaoDaCasa } from '../../estrela';
import {
  GLSL_ANEIS_NO_CAMINHO,
  STAR_FRAG,
  STAR_FRAG_DA_LENTE,
  UNIFORMES_DOS_ANEIS,
} from '../../shaders/starShaders';
import { UNIFORMES_DA_ASSINATURA, seguirALente } from '../../shaders/estrelasDaLente';
import { needsAttributeWrite } from '../lodStellar';
import { IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import { baseCorpoEquatorial } from '../../../lib/atlas/orientacao';
import {
  A_MAG_BASE,
  FOTOMETRIA,
  IDS_DOS_PONTOS,
  IDS_FOTOMETRIA,
  aMagBaseDe,
  betaEfetivoAnel,
  fatorDeFaseDoPonto,
} from './fotometria';
import { EPOCA_ISO, EPOCA_JD_TDB, IDS_RETRATO, RETRATO_2026 } from './retrato2026';

// A CHAVE DA CAMADA (`PLANETAS_DEFAULT_ON`) E A PORTA `?plan=1`
// MORRERAM NO M4 — regra (iv) do §4 da Lei: a porta que protegia uma
// representação morre no commit que a migra, e o lado A vira captura +
// teste numérico, nunca ramo de runtime. Elas nasceram na F3/F4 para o
// caso de a camada ter de voltar ao `false` — a chave está em `true`
// desde 2026-08-11 e desde então `(CHAVE || debug.has('plan'))` era um
// ramo que nenhuma URL alcançava. O que fica é `?noplan=1`, que NÃO é
// a porta de volta de uma migração: é a LENTE das réguas
// (`luz-do-quadro` isola o clarão com ela, `planeta-pixel` faz o diff
// com ela, o painel do Atlas a lista como camada viva) e continua
// governando a CAMADA e só ela — o domínio profundo (janelas `deep`,
// near piecewise, voo proporcional) é fundação sem porta, como o near.

/**
 * UA por pc, DERIVADO do conversor único (`AU_PARA_PC`,
 * `frameGalactico.ts`) — nunca um literal novo. O ida-e-volta
 * `1/(1/x)` custa no máximo 1 ulp (~1e-11 relativo, 2e-11 mag depois do
 * `5·log10`), e vale o preço de não ter um segundo 206.264,806 no
 * repositório para divergir em silêncio.
 */
export const UA_POR_PC = 1 / AU_PARA_PC;

/**
 * O deslocamento que traz a lei planetária (distância em UA) para a
 * régua de pc da cena: `5·log10(UA por pc)`. Ver a seção 2 do
 * cabeçalho.
 */
export const DESLOCAMENTO_UA_PARA_PC = 5 * Math.log10(UA_POR_PC);

/**
 * O ponto-zero do CAMPO: a magnitude do Sol a 1 pc. Redigitado da lei
 * do catálogo (`lodStellar.ts`) de propósito — a igualdade com ela
 * avaliada em 1 pc é pinada em `planetas.test.ts`, e o que NÃO pode
 * entrar aqui é a função inteira, que clampa em 1e-3 pc = 206 UA bem no
 * meio do domínio profundo (achado da F1).
 */
export const PONTO_ZERO_SOL_PC = -0.15;

/** `log10(2)` como a GPU o escreve (`STAR_VERT`) — ver a seção 2. */
export const LOG10_DE_2 = 0.30103;

/** Guarda contra d = 0 na lei de magnitude (D3), em pc. */
export const DIST_MIN_PC = 1e-9;

/**
 * Anos-luz por pc — o MESMO fator que o rótulo da casa já usa para
 * falar com o visitante (`LabelCanvas.ts:128`). Só serve ao readout do
 * `?dbgplan`: nenhuma conta de pixel passa por aqui.
 */
const AL_POR_PC = 3.262;

/**
 * Piso do fator de fase. Φ = 0 (conjunção exata) manda `m` a +∞, que é
 * a resposta certa da física e a errada para um float: `magAparente`
 * (F1) devolve `+Infinity` e deixa a decisão para quem desenha. Quem
 * desenha é este arquivo, e a decisão é um piso — 1e-6 vale 15 mag de
 * penalidade, o que apaga qualquer corpo desta tabela muito antes de
 * qualquer pixel.
 */
export const FASE_MIN = 1e-6;

/**
 * A cessão do ponto também é MAGNITUDE (06/10/2026): `m += aCede · k`
 * nos nove e na Lua, nunca no Sol. O alpha (1 − aCede) sozinho não
 * apaga ponto saturado (pico 10⁷ × 0,05 ainda é branco puro); somar
 * magnitude encolhe o halo junto. k = 12 é pinado pelo teste de
 * monotonicidade estrita em `planetas.test.ts` (com 14 a luz combinada
 * já recua 0,47 % na janela de 4–12 px; com 20, 4,08 %).
 */
export const CESSAO_EM_MAG = 12;

/**
 * `aMagBase` dos dez na convenção única (magnitude a 1 pc, fase zero).
 * O Sol pelo ponto-zero do campo; os nove pelo `A_MAG_BASE` da F1
 * (que já carrega a efeméride dentro, via `r_UA` do retrato) deslocado
 * para a régua de pc.
 */
export const A_MAG_BASE_PC: Record<string, number> = {
  sun: PONTO_ZERO_SOL_PC,
  ...Object.fromEntries(
    IDS_RETRATO.map((id) => [id, A_MAG_BASE[id] + DESLOCAMENTO_UA_PARA_PC])
  ),
};

/**
 * O FATOR DE FASE do vertex, espelhado em TS. Φ = (1+cos α)/2 com α
 * medido no corpo, entre a direção do Sol (a ORIGEM) e a direção do
 * observador. As guardas são as do shader, na mesma ordem: divisão por
 * `max(·, ·)` em vez de `normalize` (o Sol tem posição nula e
 * `normalize(0)` é NaN — e NaN×0 continua NaN, então mascarar depois
 * não salvaria), e o piso `FASE_MIN`.
 */
export function faseDoVertice(
  px: number, py: number, pz: number,
  cx: number, cy: number, cz: number
): number {
  const ox = cx - px;
  const oy = cy - py;
  const oz = cz - pz;
  const dObs = Math.max(Math.hypot(ox, oy, oz), DIST_MIN_PC);
  const rSol = Math.max(Math.hypot(px, py, pz), 1.0e-30);
  const cosAlfa = (-px * ox - py * oy - pz * oz) / (rSol * dObs);
  return Math.max(0.5 * (1 + cosAlfa), FASE_MIN);
}

/**
 * A LEI DE MAGNITUDE do vertex, espelhada em TS — uma linha para os
 * dez (seção 2 do cabeçalho). `fase` é o FATOR (saída de
 * `faseDoVertice`), 1 para o Sol. Espelho, não fonte: se o VERT mudar,
 * este espelho e a paridade em `planetas.test.ts` quebram — é o alarme.
 */
export function magDoVertice(aMagBasePc: number, dPc: number, fase: number): number {
  const d = Math.max(dPc, DIST_MIN_PC);
  const f = Math.max(fase, FASE_MIN);
  return aMagBasePc + 5 * (Math.log2(d) * LOG10_DE_2) - 2.5 * (Math.log2(f) * LOG10_DE_2);
}

// O PICO da PSF que o readout do `?dbgplan` publica (e a RÉGUA 3,
// `scripts/visual/planeta-pixel.mjs`, consome) vem de `luzDaCasa.ts` —
// era a segunda cópia TS da lei e morreu no F0. Quem tem os uniformes
// verdadeiros (`uExpoM0`, `uSigmaPx`, `uScreenH`) continua sendo a
// camada; o que mudou é que a conta tem UM endereço.

/**
 * O AR DA TERRA NO PONTO VEM DEPOIS DA COMPRESSÃO, a regra do disco do Sol
 * (`cirurgiaDaFotosfera`, stellarBody.ts): ele é filtro no caminho, não
 * brilho da fonte. Dentro da curva os canais saíam quase iguais e o Sol
 * pequeno nascia creme. Longe do ar `vAr` é 1 exato e a cor não muda um bit.
 */
const ESCRITA_FINAL_DO_PONTO = 'gl_FragColor = vec4(comprimir3(col, uBeta), 1.0);';
function comOArNoCaminho(frag: string): string {
  if (!frag.includes(ESCRITA_FINAL_DO_PONTO)) {
    throw new Error('planetas: a escrita final do STAR_FRAG mudou de forma');
  }
  return frag
    .replace('varying vec3 vColor;', 'varying vec3 vColor;\nvarying vec3 vAr;')
    .replace(ESCRITA_FINAL_DO_PONTO, 'gl_FragColor = vec4(comprimir3(col, uBeta) * vAr, 1.0);');
}
const PONTO_FRAG = comOArNoCaminho(STAR_FRAG);
const PONTO_FRAG_DA_LENTE = comOArNoCaminho(STAR_FRAG_DA_LENTE);

const PLANETAS_VERT = /* glsl */ `
attribute float aMagBase; // magnitude a 1 pc, fase zero (convenção única)
attribute vec3 aCor;      // RGB linear da F1 (iluminante × razão de banda)
attribute float aEhSol;   // 1 no vértice 0, 0 nos outros dez — ver o alpha
attribute float aCede;    // cessão sob corpo resolvido (Onda 6, F2a) — ver o alpha
attribute float aFase;    // Φ MH18 (D10) — CPU; o Sol escreve 1
attribute float aRaio;    // raio do globo (pc), publicado pelo corpo resolvido; 0 sem globo
attribute vec3 aAr;       // o ar da Terra no raio câmera→corpo, por canal (1 longe dele)

${GLSL_ANEIS_NO_CAMINHO}
uniform vec3 uCamPos;
uniform float uScreenH;
uniform float uExpoM0;  // a MESMA exposição do campo (StarField publica)
uniform float uSigmaPx; // o MESMO instrumento do campo
uniform float uPr2;     // invariância de aparência — a mesma do campo

varying vec3 vColor;
varying vec3 vAr;
varying float vSigma;
varying float vPeak;
${GLSL_PONTO_NA_BORDA_VARYINGS}

${GLSL_STAR_PSF}
${GLSL_PONTO_NA_BORDA}

void main() {
  vec3 worldPos = position;
  vec3 paraObs = uCamPos - worldPos;
  float dPc = max(length(paraObs), ${DIST_MIN_PC.toExponential(1)});

  // Φ do ponto: atributo MH18 (D10). O Sol escreve 1 na CPU.
  float fase = max(aFase, ${FASE_MIN.toExponential(1)});
  fase = mix(fase, 1.0, aEhSol);

  // m = aMagBase + 5·log10(d_pc) − 2,5·log10(Φ). log2·0,30103 é a conta
  // que a GPU faz no campo (STAR_VERT) — o espelho TS repete esta.
  float m = aMagBase + 5.0 * (log2(dPc) * ${LOG10_DE_2})
                     - 2.5 * (log2(fase) * ${LOG10_DE_2});
  // A CESSÃO EM MAGNITUDE (CESSAO_EM_MAG): o halo encolhe com o ponto,
  // que o alpha sozinho não apaga quando saturado. Nunca no Sol (fator
  // 0); com aCede = 0 a soma é 0,0 exato.
  m += aCede * ${CESSAO_EM_MAG.toFixed(1)} * (1.0 - aEhSol);

  // A PSF compartilhada da casa, sem uma vírgula de diferença.
  float size; float peak; float sigmaFrac;
  starPSF(m, uExpoM0, uSigmaPx, uScreenH, size, peak, sigmaFrac);

  // O alpha desta camada tem UM dono desde o M1 da Lei da Estrela: a
  // CESSÃO sob corpo resolvido (aCede). Para os nove, quem a escreve é o
  // globo (terra.ts/cessaoAlvo, régua do disco); para o SOL
  // (vértice 0) é a REPARTIÇÃO da lei — aCede = wResolvido, escrito pelo
  // director por quadro. O uGain do crossfade reverso (deepPointGain)
  // morreu no M1 junto com a entrega {0,02; 0,05} pc: o Sol-ponto não
  // entrega o bastão a ninguém — ele apaga quando a magnitude manda,
  // como qualquer estrela. Com aCede = 0 o fator (1 − aCede) é 1,0 EXATO
  // em IEEE754 — fora do corpo resolvido nada muda.
  // Quem decide o brilho dos nove segue sendo a física, não uma rampa.
  // O alpha cede num fator só: espinhos e branqueamento derivam de vPeak
  // no STAR_FRAG (M2 — o clamp \`sat\` morreu; item 43: a cruz de Vênus
  // vem na dose do brilho DELA, não na dose única da saturação).
  float alpha = 1.0 - aCede;
  // o anel com perfil no caminho, pela lei do campo (starShaders.ts): o
  // Sol e os nove vistos através do anel de Saturno apagam como as estrelas
  if (uAnelLigado > 0.5) alpha *= transmitanciaDosAneis(-paraObs);

  vColor = aCor;
  vAr = aAr;
  vSigma = sigmaFrac;
  vPeak = peak * alpha * uPr2;

  // A POSIÇÃO NA TELA sai da diferença para a câmera, feita ANTES da
  // vista — não de \`projectionMatrix * modelViewMatrix * vec4(worldPos,
  // 1.0)\`: com câmera e corpo a ~1e-6 pc da origem, o produto das duas
  // matrizes em float32 perdia a profundidade inteira (medido 24/09: a
  // da Lua errava mais que o raio dela, e o teste contra o próprio globo
  // virava cara ou coroa a cada quadro — a Lua piscando entre ponto e
  // globo no fim do filme, item 225). E o ponto NUNCA se esconde atrás
  // do PRÓPRIO globo (Lei §1: a óptica não é ocluída pelo corpo que a
  // causa): mesma direção, puxado para a frente da face visível. Sobre o
  // globo quem o apaga é a cessão; outro corpo à frente ainda o esconde.
  float dObs = max(length(paraObs), 1e-30);
  vec3 naFrente = -paraObs * (max(dObs - 1.5 * aRaio, 0.5 * dObs) / dObs);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * naFrente, 1.0);
  gl_PointSize = size;
  prenderPontoNoClip(uScreenH);
}
`;

// (`PsfDoCampo` — a interface própria por onde o campo de catálogo
// entregava `{expoM0, sigmaPx}` a esta camada — MORREU no M4. Ela
// resolvia o problema certo (não redigitar 3,5/0,85 aqui) pelo caminho
// errado: fazia a calibração dos dez corpos ser "o que o CATÁLOGO
// tiver", quando os dois são clientes do MESMO instrumento. Agora o
// tipo é `CalibracaoDaCasa`, da lei, e o número vem de `luzDaCasa` pelo
// director — que o entrega igual ao campo, na mesma linha.)

/**
 * O que a camada precisa da efeméride — e NADA além disto. O
 * `MotorEfemerides` (`lib/atlas/efemerides.ts`) satisfaz esta forma
 * sem saber que ela existe, e assim a camada não importa o motor: o
 * módulo dele carrega tabela, cache, registro orbital e os elementos
 * de Kepler, peso que o filme não paga porque o Director só o busca
 * quando o visitante mexe no tempo. Mesmo padrão do `PsfDoCampo`.
 */
export interface FonteDeEfemerides {
  posicaoHeliocentrica(
    bodyId: string,
    jdTdb: number
  ): { x: number; y: number; z: number };
}

export class Planetas {
  readonly points: THREE.Points;
  readonly material: THREE.ShaderMaterial;

  /**
   * A porta do quadro (D7/D11a). O director a escreve ANTES do
   * `update`, antes de qualquer camada desenhar — as portas
   * governam a CAMADA, nunca o palco (o domínio profundo é fundação,
   * como o near).
   */
  ligado = false;

  /** digitais dos uniforms — só escreve o que mudou (M4). */
  private readonly camAnterior = new THREE.Vector3(NaN, NaN, NaN);
  private screenHAnterior = NaN;
  /** rascunho da projeção do `?dbgplan` (fora do caminho do quadro). */
  private readonly rascunho = new THREE.Vector3();
  /** `?dbgplan`: alvo, cede, diâmetro px, emQuadro, carregando — 5 por ponto, NaN = o palco não escreveu */
  private readonly depuracao = new Float64Array(IDS_DOS_PONTOS.length * 5).fill(Number.NaN);
  /**
   * O CACHE POR JD do caminho vivo. Nasce NaN e não na época, de
   * propósito: assim o primeiro `escreverInstante(EPOCA)` roda a
   * conta inteira em vez de ser engolido pelo cache — e é isso que faz
   * o A/B de `?jd=EPOCA` provar alguma coisa (se a efeméride viva na
   * época não reproduzisse o retrato bit a bit, as três vistas
   * profundas mudariam de md5).
   */
  private jdEscrito = Number.NaN;
  /** entrada da ponte de frame, reusada — ver `escreverInstante`. */
  private readonly rascunhoUA: [number, number, number] = [0, 0, 0];

  constructor(instrumento: CalibracaoDaCasa) {
    const n = IDS_DOS_PONTOS.length;
    const posicao = new Float32Array(n * 3);
    const magBase = new Float32Array(n);
    const cor = new Float32Array(n * 3);
    const ehSol = new Float32Array(n);
    // a cessão nasce 0 nos do retrato (ponto inteiro) e 1 nos SEM
    // retrato: sem posição no mundo o vértice tem de nascer MUDO, e
    // `aCede = 1` é o mecanismo que já existe para isso — o fator
    // (1 − aCede) zera `vPeak`, e com ele o STAR_FRAG devolve preto
    // EXATO (cor, halo, espinhos e branqueamento derivam todos dele).
    const cede = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const id = IDS_DOS_PONTOS[i];
      if (id === 'sun') {
        // o Sol É a origem da cena — não é posicionado, é onde tudo mede.
        ehSol[i] = 1;
      } else if (id in RETRATO_2026) {
        // D1: uma rotação e uma multiplicação, e nada mais.
        const v = RETRATO_2026[id as keyof typeof RETRATO_2026].vetorUA;
        const eq = eclipticaParaEquatorial([v[0], v[1], v[2]]);
        posicao[i * 3] = eq[0] * AU_PARA_PC;
        posicao[i * 3 + 1] = eq[1] * AU_PARA_PC;
        posicao[i * 3 + 2] = eq[2] * AU_PARA_PC;
      } else {
        // SEM RETRATO (a Lua): posição e magnitude ficam ZERO até o
        // corpo resolvido escrever as duas em `escreverPontoDeCorpo`.
        // O zero não é um lugar nem um brilho — é o estado mudo que o
        // `aCede = 1` ao lado esconde; o vértice não desenha um pixel
        // antes do primeiro passo do palco.
        cede[i] = 1;
      }
      magBase[i] = id in A_MAG_BASE_PC ? A_MAG_BASE_PC[id] : 0;
      const c = FOTOMETRIA[id].corLinear;
      cor[i * 3] = c[0];
      cor[i * 3 + 1] = c[1];
      cor[i * 3 + 2] = c[2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posicao, 3));
    geo.setAttribute('aMagBase', new THREE.BufferAttribute(magBase, 1));
    geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 3));
    geo.setAttribute('aEhSol', new THREE.BufferAttribute(ehSol, 1));
    // cessão sob corpo resolvido (Onda 6, F2a): só o gate do globo
    // escreve, via `escreverCessao`, nunca o quadro
    geo.setAttribute('aCede', new THREE.BufferAttribute(cede, 1));
    // Φ MH18: nasce 1 (fase zero) até o primeiro update com câmera.
    const fase0 = new Float32Array(n);
    fase0.fill(1);
    geo.setAttribute('aFase', new THREE.BufferAttribute(fase0, 1));
    // o raio do globo: 0 até o corpo resolvido publicá-lo (`escreverRaio`)
    geo.setAttribute('aRaio', new THREE.BufferAttribute(new Float32Array(n), 1));
    geo.setAttribute('aAr', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    // Plutão, o mais distante da tabela, está a 35,4 UA = 1,72e-4 pc.
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e-3);

    this.material = new THREE.ShaderMaterial({
      vertexShader: PLANETAS_VERT,
      // O MESMO fragment do ponto do catálogo — importado, não copiado.
      fragmentShader: PONTO_FRAG,
      uniforms: {
        ...UNIFORMES_DOS_ANEIS,
        uCamPos: { value: new THREE.Vector3() },
        uScreenH: { value: 1080 },
        // O INSTRUMENTO DA LEI (M4): exposição de referência, largura da
        // PSF e β da compressão chegam JUNTOS, na `CalibracaoDaCasa` de
        // `estrela.ts`. Antes vinham de dois lugares — os dois primeiros
        // do material do campo de catálogo, o terceiro de
        // `shaders/starShaders` —, e nenhum dos dois era a lei.
        uExpoM0: { value: instrumento.expoM0 },
        uSigmaPx: { value: instrumento.sigmaPx },
        // o β é o da EMISSÃO e é o mesmo dos outros pontos da casa: o
        // vértice 0 é o Sol, o ponto que estoura o half-float
        uBeta: { value: instrumento.beta },
        // lei do fluxo PURA: planeta não ganha a cruz de arte do filme
        uArteDaCruz: { value: 0 },
        uPr2: { value: 1 },
        ...UNIFORMES_DA_ASSINATURA,
      },
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      // depthTest TRUE desde a Onda 6 (F0, inventário de D1). O motivo
      // do false era a esfera do Sol: o disco artístico de 2.269 UA
      // engolfa o sistema inteiro e, se ELE escrevesse depth, furaria
      // os onze pontos — mas ele NÃO escreve (nada escrevia). Contra o
      // buffer novo, que só o grupo dos corpos resolvidos escreve, o
      // teste é o comportamento correto: ponto atrás de corpo resolvido
      // some, como no céu de verdade. Com nada escrevendo depth ainda,
      // true é no-op por construção — as 18 vistas bit-idênticas da F0
      // são a prova.
      depthTest: true,
      transparent: true,
    });
    seguirALente(this.material, PONTO_FRAG, PONTO_FRAG_DA_LENTE);

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    // slots ocupados hoje: −1…0,5 (sol/*.js), 1 (lâminas), 2 (campo),
    // 3 (clarão), 4 (poeira), 5 (nuvens CO), 6 (marcador).
    this.points.renderOrder = 7;
  }

  /**
   * AS POSIÇÕES DE CENA DOS VÉRTICES, na ordem de `IDS_DOS_PONTOS` —
   * e os dez do retrato são o PREFIXO dela, que é o que mantém certo
   * todo consumidor que indexa por `IDS_FOTOMETRIA`/`CORPOS_DO_SISTEMA`
   * (órbitas, rótulos, escada, selo). O
   * Float32Array VIVO do atributo, o mesmo que a GPU lê e o mesmo que a
   * máquina do tempo reescreve. Somente leitura por contrato: quem
   * escreve aqui é `escreverInstante`, e mais ninguém.
   *
   * Existe porque os rótulos do Atlas (Onda 5) precisam saber onde os
   * corpos ESTÃO, e a alternativa — o rótulo ler o retrato congelado —
   * seria a segunda fonte de verdade que a máquina do tempo desmentiria
   * no primeiro salto de data: o nome de Marte flutuando onde Marte
   * estava em 2026.
   */
  get posicoes(): Float32Array {
    return this.points.geometry.getAttribute('position').array as Float32Array;
  }

  /**
   * O MESMO PONTO PARA QUEM MORA LONGE DA ORIGEM (os planetas de outras
   * estrelas, segunda passada do filme estelar). O vertex, o fragment e
   * os uniformes são OS DESTA camada — objetos compartilhados, então a
   * tela, o instrumento, o `uPr2` e a lente andam juntos —, e a única
   * diferença é a origem: quem usa este material escreve `position`
   * RELATIVA À CÂMERA, e a câmera dele fica em zero. A 12 pc da origem o
   * float32 tem passo de 0,2 UA, e as sete órbitas de TRAPPIST-1 cabem
   * em 0,06 UA: com posição absoluta os sete pontos cairiam num só.
   */
  materialIrmao(): THREE.ShaderMaterial {
    const m = new THREE.ShaderMaterial({
      vertexShader: PLANETAS_VERT,
      fragmentShader: PONTO_FRAG,
      uniforms: { ...this.material.uniforms, uCamPos: { value: new THREE.Vector3() } },
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      transparent: true,
    });
    seguirALente(m, PONTO_FRAG, PONTO_FRAG_DA_LENTE);
    return m;
  }

  /**
   * O quadro inteiro da camada: a porta e os uniforms.
   *
   * O CORTE DE DISTÂNCIA MORREU NO M1 da Lei da Estrela, junto com a
   * entrega ponto→clarão que o justificava. Até lá a camada sumia em
   * `LIMIAR_SISTEMA_SOLAR_PC` (0,05 pc) porque o Sol entregava o bastão
   * ao `SunStar` exatamente ali; sem SunStar, o Sol-ponto é o dono do
   * Sol em TODA distância de ponto, e cortá-lo em 0,05 pc o apagaria
   * aceso (m −6,65 ali — dez vezes Vênus). Quem apaga a camada agora é
   * a FÍSICA, como o cabeçalho sempre prometeu: a 100 pc o Sol tem
   * m 9,85 (invisível a olho nu), no núcleo galáctico m 19,4; Júpiter
   * já era invisível a 0,05 pc (m ≈ 14,2, pico de PSF ~1e-6 — quatro
   * ordens abaixo de um passo de 8 bits, pinado por teste). O custo de
   * submeter 11 vértices sempre é nada — e é o preço de não ter um
   * segundo mecanismo de LOD onde a magnitude já decide.
   */
  update(screenH: number, camPos: THREE.Vector3, pr2 = 1) {
    this.points.visible = this.ligado;
    const u = this.material.uniforms;
    if (!this.camAnterior.equals(camPos)) {
      this.camAnterior.copy(camPos);
      (u.uCamPos.value as THREE.Vector3).copy(camPos);
      this.escreverFase(camPos);
    }
    if (screenH !== this.screenHAnterior) {
      this.screenHAnterior = screenH;
      u.uScreenH.value = screenH;
    }
    u.uPr2.value = pr2;
  }

  /**
   * O CAMINHO VIVO (Onda 5, F4/D2) — o método PRÓPRIO que reescreve o
   * instante. Mora FORA do `update` porque o `update` é o quadro (e os
   * testes de texto o pinam como tal): isto aqui só roda quando o
   * instante muda, e nunca é chamado se ninguém entregar uma fonte.
   *
   * ESCREVE OS DOIS ATRIBUTOS, e o segundo é o que quase se esquece: a
   * efeméride está congelada em `position` E em `aMagBase`, porque o
   * `aMagBase` carrega o `5·log10(r_UA)` do retrato dentro (seção 2 do
   * cabeçalho). Mover o corpo sem recalcular a magnitude deixaria
   * Marte no periélio com o brilho do afélio — o defeito silencioso
   * que a decisão D2 nomeia. A aritmética do SHADER não muda uma
   * vírgula: o que a GPU recebe continuam sendo onze floats por
   * atributo, e é por isso que os md5 das três vistas profundas podem
   * ser exigidos bit a bit.
   *
   * AS TRÊS OBRIGAÇÕES DA ESCRITA INSTANCIADA (NORTE, Onda 3), com o
   * que cada uma vira num buffer de onze vértices:
   *  (i) `Math.fround` ANTES de decidir — INTEGRAL, e é a que carrega
   *      o peso: o buffer é float32 e a conta é float64. Sem ela, a
   *      efeméride avaliada na época daria "mudou" em todo corpo e o
   *      A/B de `?jd=EPOCA` subiria upload sem um bit diferente.
   *  (ii) Teto de faixas — aqui o teto é ZERO: nunca se abre
   *      `addUpdateRange`. Os dois atributos somados têm 160 bytes, e
   *      o upload cheio deles é mais barato que a contabilidade das
   *      faixas; o problema que o teto resolve (faixas crescendo sem
   *      ninguém consumir enquanto o objeto está invisível) não pode
   *      existir onde faixa nenhuma é aberta.
   *  (iii) Latch de upload cheio — inaplicável pelo mesmo motivo: o
   *      latch protege quem MISTURA upload cheio com faixa parcial, e
   *      aqui todo upload é cheio.
   *
   * ALOCAÇÃO: duas por corpo e por INSTANTE — o `{x,y,z}` que o motor
   * devolve e o vetor que a ponte de frame cria. A entrada da ponte é
   * rascunho reusado. Elas não caem no quadro do filme: no filme este
   * método nunca é chamado, e no Atlas parado o `jd` não muda e a
   * primeira linha devolve `false`.
   *
   * Devolve se ALGUM valor mudou de verdade (o oráculo dos testes).
   */
  escreverInstante(jdTdb: number, fonte: FonteDeEfemerides): boolean {
    if (!Number.isFinite(jdTdb) || jdTdb === this.jdEscrito) return false;
    this.jdEscrito = jdTdb;
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const mag = this.points.geometry.getAttribute('aMagBase') as THREE.BufferAttribute;
    const posArray = pos.array as Float32Array;
    const magArray = mag.array as Float32Array;
    let moveu = false;
    let brilhou = false;
    // o vértice 0 é o Sol: ele É a origem da cena em qualquer instante,
    // e a magnitude dele a 1 pc não depende de efeméride nenhuma. O laço
    // PARA no fim do retrato de propósito: os corpos SEM retrato (a Lua)
    // são escritos pelo corpo resolvido deles, que é quem honra o PINO
    // do filme — perguntar aqui à efeméride poria o ponto onde a Lua não
    // está sempre que o relógio for sequestrado por um `?jd=`.
    for (let i = 1; i < IDS_FOTOMETRIA.length; i++) {
      const id = IDS_FOTOMETRIA[i];
      const p = fonte.posicaoHeliocentrica(id, jdTdb);
      this.rascunhoUA[0] = p.x;
      this.rascunhoUA[1] = p.y;
      this.rascunhoUA[2] = p.z;
      // D1 de novo, e a MESMA ponte do construtor: uma rotação e uma
      // multiplicação. Um segundo caminho aqui seria a segunda fonte de
      // verdade que o teste de texto-fonte existe para proibir.
      const eq = eclipticaParaEquatorial(this.rascunhoUA);
      if (this.gravar(posArray, i * 3, eq[0] * AU_PARA_PC)) moveu = true;
      if (this.gravar(posArray, i * 3 + 1, eq[1] * AU_PARA_PC)) moveu = true;
      if (this.gravar(posArray, i * 3 + 2, eq[2] * AU_PARA_PC)) moveu = true;
      // e o `r` VIVO entra na magnitude pelo conversor único da F1 —
      // `aMagBaseDe`, o mesmo que produziu a tabela congelada.
      const rUA = Math.hypot(p.x, p.y, p.z);
      const base = aMagBaseDe(FOTOMETRIA[id].H, rUA) + DESLOCAMENTO_UA_PARA_PC;
      if (this.gravar(magArray, i, base)) brilhou = true;
    }
    if (moveu) pos.needsUpdate = true;
    if (brilhou) mag.needsUpdate = true;
    if ((moveu || brilhou) && Number.isFinite(this.camAnterior.x)) {
      this.escreverFase(this.camAnterior);
    }
    return moveu || brilhou;
  }

  /**
   * A CESSÃO SOB CORPO RESOLVIDO (Onda 6, F2a; SUAVE desde a F2b) —
   * método IRMÃO do `update`, como `escreverInstante`: quem decide é o
   * CORPO resolvido (régua do disco × presença do globo; o Director
   * escreve aqui, reafirmando TODO quadro — cicatriz C2), nunca o quadro
   * desta camada. Contínua em [0,1]: 1 apaga o ponto do corpo (alpha e
   * `CESSAO_EM_MAG` no vertex), 0 devolve a fotometria, e o meio é o
   * crossfade do handoff (terra.ts/cessaoAlvo).
   *
   * Escrita idempotente pela mesma lei do instante (`gravar`): reescrever
   * o mesmo valor a 60 Hz não sobe upload. Devolve se algo mudou.
   */
  /**
   * O PONTO DE UM CORPO SEM RETRATO (item 108) — método IRMÃO de
   * `escreverInstante`, e a diferença entre os dois é QUEM SABE ONDE O
   * CORPO ESTÁ. Para os nove do retrato é a efeméride desta camada; para
   * a Lua é o corpo resolvido (`corpos/lua.ts`), porque só ele conhece o
   * PINO das 16:00 que a coda do filme mira. Uma fonte de posição por
   * corpo, nunca duas — o ponto e o globo NÃO podem discordar de lugar.
   *
   * Escreve os DOIS atributos que a posição carrega, pela mesma lição do
   * `escreverInstante`: `position` e o `aMagBase`, que leva o
   * `5·log10(r_UA)` heliocêntrico dentro. Centro não-finito (a Lua sem
   * efeméride e sem pino) não escreve NADA — quem apaga o vértice nesse
   * caso é a cessão que o corpo publica, e ela é 1.
   *
   * Devolve se algo mudou de verdade (escrita idempotente, `gravar`).
   */
  escreverPontoDeCorpo(id: string, centroPc: THREE.Vector3): boolean {
    const i = (IDS_DOS_PONTOS as readonly string[]).indexOf(id);
    if (i < 0) return false;
    const { x, y, z } = centroPc;
    if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z))) return false;
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const mag = this.points.geometry.getAttribute('aMagBase') as THREE.BufferAttribute;
    const posArray = pos.array as Float32Array;
    const magArray = mag.array as Float32Array;
    let moveu = false;
    if (this.gravar(posArray, i * 3, x)) moveu = true;
    if (this.gravar(posArray, i * 3 + 1, y)) moveu = true;
    if (this.gravar(posArray, i * 3 + 2, z)) moveu = true;
    // o `r` heliocêntrico sai do próprio centro (o Sol é a origem da
    // cena por construção) e entra na magnitude pelo conversor ÚNICO da
    // F1 — o mesmo `aMagBaseDe` que produziu a tabela congelada.
    const rUA = Math.hypot(x, y, z) * UA_POR_PC;
    const base = aMagBaseDe(FOTOMETRIA[id].H, rUA) + DESLOCAMENTO_UA_PARA_PC;
    const brilhou = this.gravar(magArray, i, base);
    if (moveu) pos.needsUpdate = true;
    if (brilhou) mag.needsUpdate = true;
    if ((moveu || brilhou) && Number.isFinite(this.camAnterior.x)) {
      this.escreverFase(this.camAnterior);
    }
    return moveu || brilhou;
  }

  /** Φ de cada ponto, reescrito quando a câmera ou o instante muda. */
  private escreverFase(camPos: THREE.Vector3) {
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const attr = this.points.geometry.getAttribute('aFase') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const jd = Number.isFinite(this.jdEscrito) ? this.jdEscrito : EPOCA_JD_TDB;
    let mudou = false;
    for (let i = 0; i < IDS_DOS_PONTOS.length; i++) {
      const id = IDS_DOS_PONTOS[i];
      if (id === 'sun') {
        if (this.gravar(arr, i, 1)) mudou = true;
        continue;
      }
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const ox = camPos.x - px;
      const oy = camPos.y - py;
      const oz = camPos.z - pz;
      const rSol = Math.max(Math.hypot(px, py, pz), 1.0e-30);
      const dObs = Math.max(Math.hypot(ox, oy, oz), DIST_MIN_PC);
      const cos = Math.min(1, Math.max(-1, (-px * ox - py * oy - pz * oz) / (rSol * dObs)));
      let B = 0;
      if (id === 'saturn') {
        const { polo } = baseCorpoEquatorial(IAU_ORIENTATIONS.saturn, jd);
        const sinBetaS = Math.min(
          1,
          Math.max(-1, -(polo[0] * px + polo[1] * py + polo[2] * pz) / rSol)
        );
        const sinBetaE = Math.min(
          1,
          Math.max(-1, (polo[0] * ox + polo[1] * oy + polo[2] * oz) / dObs)
        );
        B = betaEfetivoAnel(Math.asin(sinBetaE), Math.asin(sinBetaS));
      }
      if (this.gravar(arr, i, fatorDeFaseDoPonto(id, Math.acos(cos), B))) mudou = true;
    }
    if (mudou) attr.needsUpdate = true;
  }

  // (O fio da pupila — `escreverExposicao`, o `expoM0` reescrito por
  // quadro — morreu no M2 com a pupila inteira: `uExpoM0` é o do campo,
  // escrito UMA vez na construção, constante como o contrato do VERT
  // sempre prometeu.)

  escreverCessao(id: string, cede: number): boolean {
    return this.escreverAtributo('aCede', id, cede);
  }

  /**
   * OS PONTOS ATRAVÉS DO AR DA TERRA: a transmitância por canal do raio
   * câmera→corpo, na ordem de `IDS_DOS_PONTOS` (`SolNoQuadro.arDosPontos`),
   * aplicada pelo fragment depois da compressão. Com ar em algum raio a
   * camada desenha DEPOIS da casca (7,5, terra.ts): a casca só apaga o fundo
   * por igual nos três canais, e atrás dela o ar contaria duas vezes.
   */
  escreverArDaTerra(ar: Readonly<Float64Array>) {
    const attr = this.points.geometry.getAttribute('aAr') as THREE.BufferAttribute;
    let mudou = false;
    let comAr = false;
    for (let k = 0; k < ar.length; k++) {
      if (this.gravar(attr.array as Float32Array, k, ar[k])) mudou = true;
      if (ar[k] !== 1) comAr = true;
    }
    if (mudou) attr.needsUpdate = true;
    this.points.renderOrder = comAr ? 7.75 : 7;
  }

  /** o raio do globo que o corpo resolvido desenha — é à frente dele que
   *  o ponto é posto, para o próprio globo nunca o esconder */
  escreverRaio(id: string, raioPc: number): boolean {
    return this.escreverAtributo('aRaio', id, raioPc);
  }

  /** `?dbgplan`: o estado da cessão que o corpo devolveu ao palco neste quadro — só o readout lê */
  escreverDepuracao(id: string, alvo: number, cede: number, diamPx: number, emQuadro: boolean, carregando: boolean) {
    const k = (IDS_DOS_PONTOS as readonly string[]).indexOf(id) * 5;
    if (k < 0) return;
    const d = this.depuracao;
    d[k] = alvo;
    d[k + 1] = cede;
    d[k + 2] = diamPx;
    d[k + 3] = emQuadro ? 1 : 0;
    d[k + 4] = carregando ? 1 : 0;
  }

  private escreverAtributo(nome: string, id: string, valor: number): boolean {
    const i = (IDS_DOS_PONTOS as readonly string[]).indexOf(id);
    if (i < 0) return false;
    const attr = this.points.geometry.getAttribute(nome) as THREE.BufferAttribute;
    if (!this.gravar(attr.array as Float32Array, i, valor)) return false;
    attr.needsUpdate = true;
    return true;
  }

  /**
   * Uma escrita idempotente num Float32Array: `fround` ANTES de
   * comparar (obrigação (i)), e nada acontece quando o slot já tem o
   * valor. Devolve se escreveu.
   */
  private gravar(array: Float32Array, i: number, valor: number): boolean {
    const alvo = Math.fround(valor);
    if (!needsAttributeWrite(array[i], alvo)) return false;
    array[i] = alvo;
    return true;
  }

  /**
   * `?dbgplan` (D7) — a auditoria da régua 2, no molde do `?dbgstar`.
   * Lê o Float32Array REAL do atributo (é o que a GPU vai ler) e projeta
   * com a câmera DO QUADRO, para que a comparação com a régua 1 (vitest
   * puro) julgue a mesma coisa dos dois lados.
   *
   * UNIDADES VOLTADAS AO VISITANTE (decisão do dono): distâncias em UA e
   * anos-luz; o pc aparece anotado como o que é — régua interna da cena.
   */
  dbg(camera: THREE.PerspectiveCamera, larguraPx: number, alturaPx: number): string {
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const mag = this.points.geometry.getAttribute('aMagBase') as THREE.BufferAttribute;
    const c = camera.position;
    const dHome = c.length();
    const u = this.material.uniforms;
    const expoM0 = u.uExpoM0.value as number;
    const sigmaPx = u.uSigmaPx.value as number;
    const pr2 = u.uPr2.value as number;
    const linhas = [
      `[dbgplan] época ${EPOCA_ISO} = JD ${EPOCA_JD_TDB} TDB · ` +
        // o instante VIVO, quando há um: é por ele que a régua sabe se
        // está lendo o retrato ou a efeméride de outra data (F4)
        `instante ${Number.isFinite(this.jdEscrito) ? this.jdEscrito : 'retrato'} · ` +
        `câmera a ${(dHome * UA_POR_PC).toFixed(3)} UA ` +
        `(${(dHome * AL_POR_PC).toFixed(6)} anos-luz; ${dHome} pc, régua interna) · ` +
        `tela ${larguraPx}×${alturaPx} px · ` +
        `expoM0=${expoM0} · sigmaPx=${sigmaPx} · ` +
        `visível=${this.points.visible}`,
    ];
    for (let i = 0; i < pos.count; i++) {
      const id = IDS_DOS_PONTOS[i];
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ndc = this.rascunho.set(x, y, z).project(camera);
      const px = ((ndc.x + 1) / 2) * larguraPx;
      const py = ((1 - ndc.y) / 2) * alturaPx;
      const dObs = Math.hypot(c.x - x, c.y - y, c.z - z);
      const faseAttr = this.points.geometry.getAttribute('aFase') as THREE.BufferAttribute;
      const fase = i === 0 ? 1 : faseAttr.getX(i);
      // o alpha de TODO vértice é (1 − aCede) desde o M1 — para o Sol o
      // aCede é o wResolvido da lei, para os nove e a Lua é a cessão ao
      // globo. O pico PUBLICADO já leva o alpha, senão a régua 3 leria
      // "o Sol pode acender" numa distância em que ele está cedido ao
      // corpo; e o `m` leva a MESMA cessão em magnitude do vertex
      // (`CESSAO_EM_MAG`, nunca no Sol), senão o pico sairia maior que
      // o desenhado.
      const cedeAttr = this.points.geometry.getAttribute('aCede') as THREE.BufferAttribute;
      const cede = cedeAttr.getX(i);
      const alpha = 1 - cede;
      const m =
        magDoVertice(mag.getX(i), dObs, fase) + (i === 0 ? 0 : cede * CESSAO_EM_MAG);
      const psf = {
        E: fluxoDeMagnitude(m, expoM0),
        pico: picoDaPsf(m, expoM0, sigmaPx, alturaPx),
      };
      // o estado da cessão (E1 do ponto de luz), NO FIM da linha: a régua
      // `planeta-pixel` lê o começo dela e conta as linhas do bloco
      const d = this.depuracao;
      const k = i * 5;
      const cessao = Number.isNaN(d[k + 1])
        ? ''
        : ` · alvo=${d[k].toFixed(6)} cede=${d[k + 1].toFixed(6)} diamPx=${d[k + 2].toFixed(3)} ` +
          `emQuadro=${d[k + 3] === 1} carregando=${d[k + 4] === 1}`;
      // a coluna eclíptica é a do RETRATO; corpo sem retrato (a Lua) não
      // tem uma — a linha dele mostra `—` em vez de fingir um vetor
      const ua =
        id === 'sun'
          ? ([0, 0, 0] as const)
          : (RETRATO_2026 as Record<string, { vetorUA: readonly number[] } | undefined>)[id]
              ?.vetorUA;
      linhas.push(
        `[dbgplan] ${id.padEnd(8)} ` +
          (ua
            ? `ecl=(${ua[0].toFixed(9)}, ${ua[1].toFixed(9)}, ${ua[2].toFixed(9)}) UA · `
            : 'ecl=(sem retrato) · ') +
          `cena=(${x}, ${y}, ${z}) pc[régua interna] · ` +
          `ndc=(${ndc.x.toFixed(9)}, ${ndc.y.toFixed(9)}, ${ndc.z.toFixed(9)}) · ` +
          `px=(${px.toFixed(6)}, ${py.toFixed(6)}) · ` +
          `dObs=${(dObs * UA_POR_PC).toFixed(6)} UA · fase=${fase.toFixed(9)} · ` +
          `m=${m.toFixed(6)} · E=${psf.E.toExponential(6)} · ` +
          `pico=${(psf.pico * alpha).toExponential(6)}` +
          cessao +
          // o pico COMO DESENHADO (o vertex multiplica por uPr2 = DPR²):
          // o `pico` acima é o da régua 3, por DPR 1
          ` · picoTela=${(psf.pico * alpha * pr2).toExponential(6)}`
      );
    }
    return linhas.join('\n');
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
