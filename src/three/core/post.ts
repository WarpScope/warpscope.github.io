// ============================================================
// Pós-processamento — bloom HDR (Unreal) + gradação de filme.
// ============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FILM_SHADER } from '../shaders/dustShaders';
import { GLSL_COMPRESSAO } from '../shaders/common';
import { definirLenteDasEstrelas } from '../shaders/estrelasDaLente';
import { BETA_DA_ASA, FRACAO_DA_ASA } from '../estrela';
import { porCurva, type ModoDaLente, type QualityLevel } from './engine';
import type { PoliticaDeLuz } from '../../lib/atlas/luz';
import { PasseDaLente, type FonteDoReflexo } from '../lente/passeDaLente';
import { igualarAConvencao } from './profundidade';

// KNEE pré-ACES (rodada 19): compressão asinh do compósito HDR — o tone
// map de divulgação da referência (Lupton 2004; Filmic/AgX) comprime
// 1,5–2 dex acima de um knee em ~3% do pico, e é ISSO (não perfil de
// massa) que faz o R90 dela chegar a 0,55·R_disco. Por camada não
// funciona: cada sprite aditivo é minúsculo e asinh(x)≈x — a compressão
// tem de ver a soma. uAmt segue a rampa da galáxia (interior intocado).
// ?knee= (β em luz linear; ausente = β 0,45, o default LIGADO da rodada 20;
// ?knee=0 desliga) e ?kneemode=lum|rgb —
// rgb dessatura altas-luzes como filme; lum preserva o matiz do halo.
const KNEE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uAmt: { value: 0 },
    uBeta: { value: 0.3 },
    uMode: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAmt;
    uniform float uBeta;
    uniform float uMode;
    varying vec2 vUv;
    // A DEFINIÇÃO SAIU DAQUI e foi para shaders/common.ts (GLSL_COMPRESSAO),
    // sem uma vírgula de mudança no corpo: a F2 da luz precisou da MESMA curva
    // na emissão do ponto, e escrever a segunda cópia numa casa que já tem
    // Ballesteros em três e a PSF em quatro seria o erro conhecido. As duas
    // chamadas abaixo continuam exatamente como estavam — o que mudou foi o
    // endereço da função, não o texto que o compilador recebe.
    ${GLSL_COMPRESSAO}
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 x = max(c.rgb, 0.0);
      vec3 knee;
      if (uMode > 0.5) {
        knee = uBeta * asinh3(x / uBeta);
      } else {
        float y = dot(x, vec3(0.2126, 0.7152, 0.0722));
        float ky = uBeta * asinh3(vec3(y / uBeta)).x;
        knee = x * (y > 1e-6 ? ky / y : 1.0);
      }
      gl_FragColor = vec4(mix(x, knee, uAmt), c.a);
    }
  `,
};

/**
 * O β DA COMPRESSÃO DENTRO DO BLOOM — o joelho que age no passa-alta, não no
 * quadro. Vale 0,45 desde 15/08, e o número vem da rodada de medição daquele
 * dia (`docs/PENDENCIAS.md`, bloco ONDA DA LUZ), não de gosto: com
 * `?bemis=300&bbloom=0.45&bombro=40` o quadro lavado a 1 UA caiu de 100% para
 * 3,8%, a 2.000 UA de 92% para 1,9%, e o borrão de 900 px fixos para 168→120
 * px na escada inteira. É o mesmo 0,45 do joelho do compósito (a rodada 20,
 * logo acima) — e ser o mesmo número não é coincidência de digitação: as duas
 * curvas comprimem a mesma faixa de HDR, e usar dois joelhos diferentes para
 * isso seria a casa discordando de si mesma sem ter medido nada a mais.
 *
 * SEM PORTA desde o M2 (regra iv do §4): `?bbloom=`, que era o caminho de
 * volta, morreu. O lado A do A/B — o passa-alta de addons intacto — vive nas
 * capturas versionadas (ver `domarPassaAlta`).
 */
export const BETA_DO_BLOOM = 0.45;

/**
 * O PESO POR MIP da pirâmide do bloom — DERIVADO da asa da lei, não
 * digitado (M2 da LEI-DA-ESTRELA, §1: "a mesma asa tem de existir na
 * pirâmide do bloom"). A conta: a asa Moffat tem brilho de superfície
 * ∝ θ^(−2β); a energia dela numa OITAVA [θ, 2θ] vai com θ^(2−2β), então
 * cada dobra de raio carrega 2^(2−2β) da anterior. Cada mip da pirâmide
 * dobra o σ do anterior — logo o peso de cada nível é o do anterior
 * vezes esta razão, e a soma dos gaussianos fica CONFINADA sob a asa
 * explícita, que é a dona da extensão (§1: um dono).
 *
 * O que isto mata, medido: os pesos de fábrica ([1; 0,8; 0,6; 0,4; 0,2]
 * achatados ainda mais pelo lerp do `radius` 0,58 → ~[0,54..0,66]) davam
 * ao mip 5 — σ ≈ 190 px em 900 px — quase o MESMO peso do mip 1. É
 * exatamente o halo constante de ~160–180 px do item 3: um número
 * puramente geométrico que não conhece fluxo. Com a razão da lei
 * (2^(2−4,8) ≈ 0,144) o mip 5 pesa 4×10⁻⁴ do primeiro e o borrão passa a
 * ser ditado pela FONTE (a asa explícita encolhe com a luz), nunca pelo
 * kernel.
 *
 * A pirâmide NÃO foi estendida (8–12 mips era o outro caminho do §1):
 * com pesos em lei de potência os mips além do 5º pesariam < 1e-4 do
 * primeiro — custo sem imagem. Escolha declarada aqui.
 */
export const PESO_POR_MIP = Math.pow(2, 2 - 2 * BETA_DA_ASA);

/**
 * A FRAÇÃO DO BLOOM na partição de energia da asa — DERIVADA, não
 * calibrada (§1: "a fração de energia que cabe a cada um é DECLARADA
 * como número", e "o desenho explícito é o dono da asa"). A leitura
 * operacional da cláusula: a pirâmide INTEIRA não pode somar mais halo
 * do que a própria asa explícita carrega. A soma dos pesos da pirâmide
 * é `PESO_DA_PIRAMIDE · Σᵢ PESO_POR_MIPⁱ`; igualá-la a `FRACAO_DA_ASA`
 * dá o peso do primeiro mip:
 *
 *     PESO_DA_PIRAMIDE = FRACAO_DA_ASA / Σᵢ₌₀..₄ PESO_POR_MIPⁱ ≈ 0,051
 *
 * Zero número livre: mexer na asa (β, fração) move a pirâmide junto.
 *
 * O QUE ISTO MATOU, medido na âncora do dono (15.800 UA, alvo ~8 px de
 * raio): com peso 1 o borrão media 37 px; com 0,35 → 27; com 0,2 → 24;
 * SEM bloom o quadro honesto mede 14 px — o excesso era todo o σ≈12 px
 * do primeiro mip sobre o núcleo saturado, espalhamento que a lei
 * atribui à ASA, não ao kernel. Com a fração derivada o aceite do M2
 * (borrão ≤ 20 px) fecha com folga — o número final está no registro
 * do commit, medido pela régua da luz.
 */
const SOMA_DAS_RAZOES = Array.from({ length: 5 }, (_, i) => Math.pow(PESO_POR_MIP, i)).reduce(
  (a, b) => a + b,
  0
);
export const PESO_DA_PIRAMIDE = FRACAO_DA_ASA / SOMA_DAS_RAZOES;

/**
 * O OMBRO da curva acima, em luz linear. Vale 40, e o 40 é o que separa este
 * conserto do proibido. Abaixo do ombro a identidade é EXATA e todo clarão
 * legítimo — Sirius, as heroes, a Terra, o bojo — passa bit a bit; só o Sol
 * vive acima dele.
 *
 * O NÚMERO É MEDIDO PELO FRACASSO DO ZERO: a primeira rodada (asinh puro, sem
 * ombro, β = 0,45 no passa-alta inteiro) tirou 180 de 255 de Betelgeuse — "as
 * estrelas diminuem", exatamente o que o dono proibiu por escrito. Com o ombro
 * em 40 as vistas `terra`, `interno`, `faceon`, `hero200`, `solestrela` e
 * `soldisco` saem com delta máximo de 1 nível (ULP de compilador) e só `hero8`
 * muda — e ali mudar É o mecanismo funcionando: a vista está a 0,6 pc de
 * Betelgeuse, que é um mini-Sol com a mesma doença.
 *
 * A porta `?bombro=`, que varria o ombro sem mexer no β (`?bombro=0` era a
 * primeira rodada, a que reprovou), morreu no M2 junto com `?bbloom=`.
 */
export const OMBRO_DO_BLOOM = 40;

/**
 * A CIRURGIA DE TEXTO no passa-alta do `UnrealBloomPass` — ombro + `β·asinh`
 * dentro do filtro, o item 2 da cadeia de curvas. Vive aqui, solta, porque desde a
 * faixa de guarda do item 70 são DUAS máquinas de bloom por quadro (a da lei e
 * a do campo) e as duas precisam da MESMA curva: escrever a segunda cópia numa
 * casa que já tem Ballesteros em três lugares seria o erro conhecido.
 *
 * O porquê de comprimir DENTRO do passa-alta (e não antes do bloom) está no
 * cabeçalho de `Post.domarOBloom`, que é quem a chama pela lei.
 *
 * A curva age no MAIOR CANAL e os outros dois acompanham: canal a canal, dois
 * canais acima do ombro saíam iguais, e o Sol laranja no ar da Terra espalhava
 * amarelo-limão.
 */
function domarPassaAlta(bloom: UnrealBloomPass) {
  // LEI SEM PORTA desde o M2 (regra iv do §4): `?bbloom=`/`?bombro=`
  // morreram no commit que migrou o bloom para a lei — o lado A do A/B
  // vive nas capturas versionadas e nos números deste cabeçalho, nunca
  // num ramo de runtime.
  const beta = BETA_DO_BLOOM;
  const t = OMBRO_DO_BLOOM;
  const mat = (bloom as unknown as { materialHighPassFilter: THREE.ShaderMaterial })
    .materialHighPassFilter;
  const u = (bloom as unknown as { highPassUniforms: Record<string, { value: unknown }> })
    .highPassUniforms;
  u.uBetaBloom = { value: beta };
  u.uOmbroT = { value: t };
  mat.uniforms.uBetaBloom = u.uBetaBloom as { value: number };
  mat.uniforms.uOmbroT = u.uOmbroT as { value: number };
  const ALVO = 'vec4 texel = texture2D( tDiffuse, vUv );';
  if (!mat.fragmentShader.includes(ALVO)) {
    throw new Error('domarOBloom: o passa-alta do UnrealBloomPass mudou de forma');
  }
  mat.fragmentShader = mat.fragmentShader
    .replace(
      'uniform sampler2D tDiffuse;',
      `uniform sampler2D tDiffuse;\nuniform float uBetaBloom;\nuniform float uOmbroT;\n${GLSL_COMPRESSAO}`
    )
    .replace(
      ALVO,
      `${ALVO}\n\tfloat maior = max( texel.r, max( texel.g, texel.b ) );\n\tif ( maior > uOmbroT ) texel.rgb *= ( uOmbroT + comprimir3( vec3( maior - uOmbroT ), uBetaBloom ).x ) / maior;`
    );
  mat.needsUpdate = true;
}

/**
 * O COBERTOR DO CAMPO — a resposta da R2 ao "cobertor curto" que o dono
 * nomeou (item 44): o bloom era UM para a cena inteira, e o kernel que dá
 * respiro ao campo estelar lava o Sol distante (4/11 na escada), enquanto
 * o kernel da lei que disciplina o Sol apaga o céu ("a galaxia parece
 * vazia... tem bilhoes de estrelas e nem parece"). Ordem dele, dada duas
 * vezes: "vai no bloom seletivo então, cada camada com seu cobertor".
 *
 * A partir daqui são DOIS cobertores por quadro, na MESMA máquina:
 *
 *  - o PRINCIPAL veste a pirâmide da LEI (`governarPiramide`) e cobre o
 *    que vive na camada 0 — Sol, planetas, galáxia, nebulosa: é o kernel
 *    do M2, o que passou 11/11 com 20 px na âncora de 15.800 UA;
 *  - o passe do CAMPO (`ClaraoDoCampo`) desenha só a `CAMADA_DO_CAMPO` —
 *    hoje, os gêmeos do clarão das estrelas fortes (os pontos do catálogo
 *    saíram dela em 20/11/2026: no rascunho com a faixa de guarda todo
 *    fragmento deles caía no `discard`) — e veste nela o kernel do FILME,
 *    inteiro — a forma [1; 0,8; 0,6; 0,4; 0,2] com raio 0,58 que dava ao
 *    céu o respiro que o dono cobrou de volta.
 *
 * O LIMIAR do campo já chega na régua de referência SEM conta nova (escrito
 * quando os pontos do catálogo ainda entravam aqui): o
 * depósito das três camadas é ×pr² no vertex desde a parte 2 da
 * invariância — escalar o limiar por pr² aqui seria compensar duas vezes.
 * Galáxia e nebulosa ficam FORA do passe do campo na primeira leva, por
 * decisão declarada no mapa da R2: são 4 M de partículas, e o segundo
 * render delas não se paga antes de o dono sentir falta.
 */
export const CAMADA_DO_CAMPO = 1;

/**
 * A camada dos OCULTADORES do rascunho do campo — as SUPERFÍCIES OPACAS
 * dos corpos resolvidos (fotosfera do Sol, globos de Terra/Lua/rochosos/
 * gigantes). Cada corpo marca o próprio globo ao criá-lo; atmosfera,
 * nuvens, anéis e glows FICAM DE FORA — são vazados/translúcidos, e um
 * fantasma de anel engoliria estrela que se vê pelos buracos. Quem lê a
 * camada é a etapa 1a do `ClaraoDoCampo`: os globos entram no rascunho
 * SÓ com profundidade (colorWrite falso), e o depth test que os materiais
 * do campo já carregam corta estrela escondida — era o item 47, cobrado
 * pelo dono NA TELA: "vejo estrelas através do sol".
 */
export const CAMADA_DOS_OCULTADORES = 2;

/**
 * O FANTASMA COM RELEVO — o traje de profundidade da etapa 1a desloca o
 * vértice do mesmo jeito que a superfície visível desloca. Era um
 * `MeshBasicMaterial` sem cor: a esfera CRUA da malha. Nos corpos com mapa
 * de altura (`RELEVO_DA_LUA`, `corpos/rochoso.ts`) a silhueta visível não
 * é essa esfera — a ponta de Hipérion vai a 1,37 raio, a borda de Mimas
 * sobe e desce 5 % — e o clarão de estrela ATRÁS da ponta vazava pelo
 * rascunho do campo, que só via a esfera.
 *
 * UM material para todos os ocultadores: o relevo entra por uniforme, e
 * quem o escreve é o próprio globo, a cada draw (`relevoNoFantasma`). Em
 * repouso o relevo é (0, 0) e o mapa é um texel preto: o fator do raio dá
 * 1 exato, e o vértice sai pela MESMA conta do `MeshBasicMaterial`
 * (`begin_vertex` + `project_vertex`) — o depth dos corpos sem relevo não
 * muda.
 */
const TEXEL_PRETO = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
TEXEL_PRETO.needsUpdate = true;
const FANTASMAS = new WeakSet<THREE.Material>();

function criarFantasma(): THREE.ShaderMaterial {
  const fantasma = new THREE.ShaderMaterial({
    // o deslocamento de `ROCHOSO_VERT_RELEVO` (rochoso.ts), letra por letra
    vertexShader: /* glsl */ `
uniform sampler2D uMapaAltura;
uniform vec2 uRelevo;  // (escala, viés) do globo deste draw; (0,0) = a malha crua
void main() {
  #include <begin_vertex>
  transformed *= 1.0 + uRelevo.y + texture2D(uMapaAltura, uv).r * uRelevo.x;
  #include <project_vertex>
}
`,
    fragmentShader: /* glsl */ `void main() {}`,
    uniforms: {
      uMapaAltura: { value: TEXEL_PRETO },
      uRelevo: { value: new THREE.Vector2(0, 0) },
    },
    colorWrite: false,
  });
  FANTASMAS.add(fantasma);
  return fantasma;
}

/**
 * Liga um globo com relevo ao fantasma. O three chama `onBeforeRender` do
 * objeto ANTES de subir os uniformes, e com `overrideMaterial` o `material`
 * que chega é o próprio fantasma: só nesse caso o globo escreve nele o SEU
 * mapa de altura e o SEU (escala, viés), e no `onAfterRender` devolve o
 * repouso — o próximo ocultador nunca herda o relevo deste. O
 * `uniformsNeedUpdate` é obrigatório: o fantasma é o MESMO material draw
 * após draw, e o three só reenvia uniforme quando o material troca. Os
 * ganchos que o globo já tinha continuam rodando antes.
 */
export function relevoNoFantasma(globo: THREE.Mesh, superficie: THREE.ShaderMaterial): void {
  const antes = globo.onBeforeRender;
  const depois = globo.onAfterRender;
  globo.onBeforeRender = (renderer, cena, camera, geometria, material, grupo) => {
    antes.call(globo, renderer, cena, camera, geometria, material, grupo);
    if (!FANTASMAS.has(material)) return;
    const f = material as THREE.ShaderMaterial;
    f.uniforms.uMapaAltura.value = superficie.uniforms.uMapaAltura.value ?? TEXEL_PRETO;
    (f.uniforms.uRelevo.value as THREE.Vector2).copy(superficie.uniforms.uRelevo.value);
    f.uniformsNeedUpdate = true;
  };
  globo.onAfterRender = (renderer, cena, camera, geometria, material, grupo) => {
    depois.call(globo, renderer, cena, camera, geometria, material, grupo);
    if (!FANTASMAS.has(material)) return;
    const f = material as THREE.ShaderMaterial;
    f.uniforms.uMapaAltura.value = TEXEL_PRETO;
    (f.uniforms.uRelevo.value as THREE.Vector2).set(0, 0);
    f.uniformsNeedUpdate = true;
  };
}

const FORMA_DO_FILME = [1.0, 0.8, 0.6, 0.4, 0.2];
const FORCA_DO_FILME = 0.72;
const RAIO_DO_FILME = 0.58;

/**
 * A FAIXA DE GUARDA do cobertor do campo, em px de CSS — o conserto do item
 * 70 ("girar a câmera acende e apaga o céu inteiro").
 *
 * A DOENÇA, medida pelo MB1 em 25/08: o rascunho do campo era do TAMANHO DO
 * QUADRO, então uma estrela forte deixava de existir para o cobertor no pixel
 * em que o centro dela cruzava a borda — e o pedestal de 250–300 px que ela
 * deitava sobre a tela inteira ia embora de uma vez. Na família `fov` do MB1
 * isso valia resíduo 3,80 degraus contra piso 0,34 + folga 2,00, com a luz do
 * quadro caindo 27,0% num passo de câmera só; na `zoomDeRoda`, o Sol saindo
 * pela borda de baixo levava junto a âncora de Vênus, 1,74 px de salto contra
 * um teto de 1,02.
 *
 * O CONSERTO é enxergar ALÉM do quadro: o rascunho passa a ter `2·MARGEM` px
 * a mais em cada eixo, e a câmera do rascunho ganha o mesmo tanto de frustum
 * (`setViewOffset` com deslocamento negativo — a densidade de pixel NÃO muda,
 * é o mesmo px de CSS de sempre, só há mais deles). A fonte continua
 * contribuindo enquanto estiver a menos de `MARGEM` px de fora, e some quando
 * o que lhe restava de pedestal já não chegava ao quadro.
 *
 * O NÚMERO É MEDIDO, e é o menor que zera o MB1 com folga — a varredura
 * inteira está no registro do commit e no item 70:
 *
 *   margem   fov k5 (resíduo / luz)     zoomDeRoda k8 (salto)
 *   0 px     3,80 degraus / −27,0%      1,74 px      ← a doença
 *   64 px    (ver o registro)           (ver o registro)
 *   128 px   ...                        ...
 *
 * MÚLTIPLO DE 32 por obrigação, não por gosto: a pirâmide tem cinco mips e o
 * mais grosso vive a 1/32 da resolução; margem que não seja múltiplo de 32
 * desalinha a grade de texels de algum nível contra a grade do quadro, e o
 * interior — que este conserto NÃO quer mexer — passaria a se reamostrar
 * sozinho.
 *
 * O PREÇO ESTÁ DECLARADO: o passe do campo é o mais caro do quadro, e a área
 * dele cresce ((w+2M)·(h+2M))/(w·h). O número medido com `gpu-profile` está no
 * registro do commit e no item 70.
 */
export const MARGEM_DO_CAMPO = 128;
/**
 * O LIMIAR DO CAMPO É ZERO — e o zero é a correção do aceite negado
 * (17/08, dono: "perdemos muitas estrelas, densidade parece que caiu").
 * O 0,82 do cobertor único existia para a FOTOSFERA e a galáxia não
 * florescerem — mas no rascunho do campo só existe estrela, e cada uma
 * enfrentava o limiar SOZINHA: sem o fundo da galáxia por baixo, as
 * fracas que floresciam no cobertor único perdiam o gatilho e o céu
 * esvaziava. Limiar aqui é censo, não proteção: com zero, todo pontinho
 * respira na proporção da própria luz — quem doma o topo é a compressão
 * do passa-alta (ombro 40 / β 0,45), a mesma de sempre.
 */
const LIMIAR_DO_CAMPO = 0;

/**
 * A SOMA COM RECORTE — o blend aditivo do passe de addons mais a janela: o
 * composite cobre o rascunho INTEIRO (quadro + faixa de guarda) e o quadro é
 * o retângulo do meio dele. `uEscala`/`uDeslocamento` são essa janela em UV,
 * e são a única diferença para o `CopyShader` que o `blendMaterial` do
 * `UnrealBloomPass` usava (`opacity` valia 1 — identidade).
 *
 * NASCE NUMA FÁBRICA, e isso é guarda, não estilo: material do three é objeto
 * de CPU pura, então o gate consegue AFERIR o objeto que o passe usa em vez
 * de procurar a palavra no arquivo. A varredura de texto que guardava isto
 * até 25/08 aceitava `premultipliedAlpha: false // outrora
 * premultipliedAlpha: true` — a sabotagem passava porque a palavra continuava
 * escrita, num comentário.
 */
/**
 * A PROFUNDIDADE DOS DOIS ALVOS EM QUE A CENA É RASTERIZADA (o da cena e
 * o rascunho do campo), sob a profundidade invertida
 * (`core/profundidade.ts`): ponto flutuante de 32 bits. Em 24 bits
 * inteiros a invertida não separa nada além de near × 2^24, como a de
 * sempre; é o ponto flutuante que dá precisão relativa à distância. Sem a
 * invertida não entra nada: o alvo fica com a profundidade padrão do three.
 */
function profundidadeDoAlvo(invertida: boolean): { depthTexture?: THREE.DepthTexture } {
  return invertida ? { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) } : {};
}

export function criarSomaComRecorte(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      uEscala: { value: new THREE.Vector2(1, 1) },
      uDeslocamento: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uEscala;
      uniform vec2 uDeslocamento;
      varying vec2 vUv;
      void main() {
        gl_FragColor = texture2D(tDiffuse, vUv * uEscala + uDeslocamento);
      }
    `,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    // `premultipliedAlpha` NÃO é detalhe, e custou uma tarde: com ele o
    // aditivo do three é `blendFuncSeparate(ONE, ONE, ...)` — a cor entra
    // inteira; sem ele é `blendFunc(SRC_ALPHA, ONE)` e a cor entra
    // MULTIPLICADA pelo alpha do composite, que é `bloomStrength · Σ
    // fatores · alpha` e quase nunca vale 1. O `blendMaterial` do
    // `UnrealBloomPass` nasce premultiplicado; a primeira versão desta não,
    // e o céu saiu 28% mais escuro (luz média do quadro 10,17 contra 14,10
    // bytes na vista `fov-0` do MB1) — o respiro das estrelas que o dono
    // cobrou em 17/08, pago sem ninguém pedir. Com a linha abaixo a soma
    // reproduz o de addons: `MARGEM_DO_CAMPO = 0` devolve o quadro de
    // antes da obra (14,10 bytes, resíduo 3,80, luz −27,0%), e é assim que
    // se sabe que a faixa de guarda é a ÚNICA coisa que esta obra mudou.
    premultipliedAlpha: true,
  });
}

/**
 * O PASSE DO CAMPO — o segundo cobertor, SEM segunda máquina.
 *
 * O desenho da R2 pedia "modo só-brilho no passe"; a leitura do
 * passe de addons mostrou um caminho mais barato que a flag: o
 * `UnrealBloomPass` já deposita o clarão puro numa textura própria
 * (`renderTargetsHorizontal[0]`) ANTES do blend aditivo final. Então o
 * passe (1) desenha só o campo — os gêmeos do clarão, via
 * `CAMADA_DO_CAMPO` — no buffer OCIOSO do composer (o writeBuffer: o
 * bloom principal não troca buffers, e knee/OutputPass reescrevem cada
 * pixel dele depois — rascunho de graça, zero alvo novo na VRAM);
 * (2) roda a MESMA máquina do bloom vestida de filme em cima do
 * rascunho — o blend interno do passe cai no próprio rascunho e
 * morre ali; (3) soma SÓ o clarão ao quadro principal, com o mesmo
 * blend aditivo dele. As estrelas não contam duas vezes: a
 * imagem direta delas só existe no render principal.
 *
 * LIMITE DECLARADO (v1): o rascunho do campo não tem os ocultadores
 * (Sol e planetas vivem na camada 0), então estrela ATRÁS de um disco
 * resolvido ainda deposita clarão por cima dele — de frente para um
 * corpo próximo, um brilho fantasma fraco pode vazar no lado noturno.
 * Se a tela cobrar, o conserto conhecido é desenhar os ocultadores no
 * rascunho só com profundidade (colorWrite falso) — nunca voltar ao
 * cobertor único.
 *
 * O QUE MUDOU NO ITEM 70 (a faixa de guarda, `MARGEM_DO_CAMPO`). O
 * "SEM segunda máquina" acima era verdade enquanto o rascunho tinha o
 * TAMANHO DO QUADRO: dava para pegar o buffer ocioso do composer
 * emprestado e vestir a máquina da lei de filme por um passe. Com a
 * faixa de guarda o rascunho é MAIOR que o quadro, e nenhum buffer do
 * composer tem esse tamanho — nem a pirâmide da lei, que vive no
 * tamanho do quadro e teria de ser realocada DUAS VEZES POR QUADRO para
 * ser emprestada (o `setSize` do passe de addons dispara `dispose()` em 11
 * alvos quando a medida muda). Então agora são duas máquinas de
 * verdade, cada uma no seu tamanho, e o preço — VRAM e tempo de GPU —
 * está declarado no cabeçalho de `MARGEM_DO_CAMPO`. Em troca some a
 * dança de vestir e despir a máquina da lei a cada quadro: esta nasce
 * de filme e morre de filme.
 */

class ClaraoDoCampo extends Pass {
  private readonly quad = new FullScreenQuad();
  private readonly corDeLimpezaVelha = new THREE.Color();
  private readonly bloom: UnrealBloomPass;
  private readonly cena: THREE.Scene;
  private readonly camera: THREE.Camera;
  /** o rascunho COM a faixa de guarda — quadro + 2·MARGEM em cada eixo */
  private rascunho: THREE.WebGLRenderTarget;
  /** o quadro em px de CSS, para a conta da janela dentro do rascunho */
  private larguraCss = 1;
  private alturaCss = 1;
  /** o traje dos ocultadores: geometria verdadeira (com o relevo de quem
   *  tem, `relevoNoFantasma`), zero cor — só depth */
  private readonly fantasma = criarFantasma();
  /** a câmera de lente larga do rascunho — cópia, para a do app não ser
   *  tocada por este passe (ver a cicatriz em `render`) */
  private readonly cameraLarga = new THREE.PerspectiveCamera();
  private readonly somaComRecorte = criarSomaComRecorte();

  constructor(
    cena: THREE.Scene,
    camera: THREE.Camera,
    largura: number,
    altura: number,
    pixelRatio: number,
    profundidadeInvertida: boolean
  ) {
    super();
    this.cena = cena;
    this.camera = camera;
    this.needsSwap = false;
    // A MÁQUINA DO CAMPO nasce vestida de filme e no tamanho do rascunho.
    // O raio 0,58 entra na CONSTRUÇÃO (a máquina da lei o pina em 0 pelo
    // motivo oposto — ver `governarPiramide`).
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(largura + 2 * MARGEM_DO_CAMPO, altura + 2 * MARGEM_DO_CAMPO),
      FORCA_DO_FILME,
      RAIO_DO_FILME,
      LIMIAR_DO_CAMPO
    );
    const m = this.maquina();
    if (
      !m.compositeMaterial ||
      !m.renderTargetsHorizontal?.length ||
      !m.renderTargetsVertical?.length ||
      !m.renderTargetBright ||
      !m.materialHighPassFilter ||
      !m.highPassUniforms?.tDiffuse ||
      !m.separableBlurMaterials?.length ||
      !(m.nMips > 0)
    ) {
      throw new Error('ClaraoDoCampo: o UnrealBloomPass mudou de forma');
    }
    // a MESMA curva do passa-alta da máquina da lei: as duas comprimem a
    // mesma faixa de HDR, e duas curvas seria a casa discordando de si
    domarPassaAlta(this.bloom);
    const fatores = m.compositeMaterial.uniforms.bloomFactors.value as number[];
    for (let i = 0; i < fatores.length; i++) fatores[i] = FORMA_DO_FILME[i];
    this.rascunho = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      ...profundidadeDoAlvo(profundidadeInvertida),
    });
    this.rascunho.texture.name = 'ClaraoDoCampo.rascunho';
    this.redimensionar(largura, altura, pixelRatio);
  }

  private maquina() {
    return this.bloom as unknown as {
      compositeMaterial: THREE.ShaderMaterial;
      renderTargetsHorizontal: THREE.WebGLRenderTarget[];
      renderTargetsVertical: THREE.WebGLRenderTarget[];
      renderTargetBright: THREE.WebGLRenderTarget;
      materialHighPassFilter: THREE.ShaderMaterial;
      highPassUniforms: Record<string, { value: unknown }>;
      separableBlurMaterials: THREE.ShaderMaterial[];
      nMips: number;
      threshold: number;
      strength: number;
      radius: number;
      bloomTintColors: THREE.Vector3[];
      clearColor: THREE.Color;
    };
  }

  /**
   * AS TRÊS ETAPAS DA MÁQUINA, SEM A SOMA FINAL (item 94). O
   * `UnrealBloomPass.render` termina SEMPRE somando o clarão de volta no
   * buffer de entrada — e aqui esse buffer é o RASCUNHO, cuja soma
   * ninguém lê: o passo 3 deste passe recorta direto de
   * `renderTargetsHorizontal[0]`. Era um passe aditivo de tela cheia por
   * quadro jogado fora — 1,43× a área do quadro desde a faixa de guarda.
   * O preço declarado é depender da forma interna do passe, que o
   * construtor já cobra por `throw`; o corpo abaixo é o do
   * `UnrealBloomPass.render` dos addons, etapa por etapa, menos o blend.
   */
  private soOClarao(renderer: THREE.WebGLRenderer) {
    const m = this.maquina();
    // as direções são estáticos de runtime que o .d.ts dos addons não
    // declara — o mesmo tipo de escape do `maquina()`
    const { BlurDirectionX, BlurDirectionY } = UnrealBloomPass as unknown as {
      BlurDirectionX: THREE.Vector2;
      BlurDirectionY: THREE.Vector2;
    };
    renderer.getClearColor(this.corDeLimpezaVelha);
    const alphaVelho = renderer.getClearAlpha();
    renderer.setClearColor(m.clearColor, 0);
    // 1. passa-alta do rascunho
    m.highPassUniforms.tDiffuse.value = this.rascunho.texture;
    m.highPassUniforms.luminosityThreshold.value = m.threshold;
    this.quad.material = m.materialHighPassFilter;
    renderer.setRenderTarget(m.renderTargetBright);
    renderer.clear();
    this.quad.render(renderer);
    // 2. a pirâmide de borrões progressivos
    let entrada: THREE.WebGLRenderTarget = m.renderTargetBright;
    for (let i = 0; i < m.nMips; i++) {
      const blur = m.separableBlurMaterials[i];
      this.quad.material = blur;
      blur.uniforms.colorTexture.value = entrada.texture;
      blur.uniforms.direction.value = BlurDirectionX;
      renderer.setRenderTarget(m.renderTargetsHorizontal[i]);
      renderer.clear();
      this.quad.render(renderer);
      blur.uniforms.colorTexture.value = m.renderTargetsHorizontal[i].texture;
      blur.uniforms.direction.value = BlurDirectionY;
      renderer.setRenderTarget(m.renderTargetsVertical[i]);
      renderer.clear();
      this.quad.render(renderer);
      entrada = m.renderTargetsVertical[i];
    }
    // 3. o composite da pirâmide — o que o passo seguinte deste passe lê
    this.quad.material = m.compositeMaterial;
    m.compositeMaterial.uniforms.bloomStrength.value = m.strength;
    m.compositeMaterial.uniforms.bloomRadius.value = m.radius;
    m.compositeMaterial.uniforms.bloomTintColors.value = m.bloomTintColors;
    renderer.setRenderTarget(m.renderTargetsHorizontal[0]);
    renderer.clear();
    this.quad.render(renderer);
    renderer.setClearColor(this.corDeLimpezaVelha, alphaVelho);
  }

  /**
   * O composer chama `setSize` de todo passe com px de BUFFER; este passe
   * precisa do quadro em px de CSS (a faixa de guarda é do mesmo lado da
   * fronteira que a pirâmide, que vive em CSS desde a parte 3 da
   * invariância) E do pixelRatio, então quem o dimensiona é o `Post`, por
   * `redimensionar`. Sobrescrito para o composer não o dimensionar errado.
   */
  setSize() {}

  redimensionar(largura: number, altura: number, pixelRatio: number) {
    this.larguraCss = Math.max(1, largura);
    this.alturaCss = Math.max(1, altura);
    const lg = this.larguraCss + 2 * MARGEM_DO_CAMPO;
    const al = this.alturaCss + 2 * MARGEM_DO_CAMPO;
    // o rascunho em px de BUFFER (a densidade do quadro, sem mudança de
    // amostragem); a pirâmide em px de CSS, como a da lei
    this.rascunho.setSize(Math.round(lg * pixelRatio), Math.round(al * pixelRatio));
    this.bloom.setSize(lg, al);
    (this.somaComRecorte.uniforms.uEscala.value as THREE.Vector2).set(
      this.larguraCss / lg,
      this.alturaCss / al
    );
    (this.somaComRecorte.uniforms.uDeslocamento.value as THREE.Vector2).set(
      MARGEM_DO_CAMPO / lg,
      MARGEM_DO_CAMPO / al
    );
  }

  render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ) {
    // O autoClear fica PRESO em falso do primeiro ao último draw — a
    // mesma disciplina do corpo do passe de addons, e ela não é estilo: o
    // FullScreenQuad.render é um renderer.render(), e com a limpeza
    // automática ligada a soma do passo 3 LIMPARIA o quadro inteiro
    // antes de somar (o Sol e a nebulosa sumiam da tela — defeito da
    // primeira montagem deste passe, provado e consertado no ato).
    const limpavaSozinho = renderer.autoClear;
    renderer.autoClear = false;

    // 1. só o campo no rascunho — com o fundo (a nebulosa panorâmica)
    //    FORA, senão o céu inteiro entraria no cobertor do campo
    const fundo = this.cena.background;
    renderer.getClearColor(this.corDeLimpezaVelha);
    const alphaVelho = renderer.getClearAlpha();
    this.cena.background = null;
    renderer.setClearColor(0x000000, 0);
    // A FAIXA DE GUARDA (item 70): a MESMA densidade de pixel, mais
    // frustum. `setViewOffset` com deslocamento NEGATIVO pede o quadro
    // inteiro MAIS `MARGEM` px de cada lado; a estrela que acabou de sair
    // pela borda continua sendo desenhada, e o pedestal dela continua
    // caindo sobre o quadro em vez de sumir de uma vez.
    //
    // E A LENTE LARGA VIVE NUMA CÂMERA À PARTE. A primeira versão chamava
    // `setViewOffset` na câmera DO APP e desfazia no fim do passe, e isso
    // é uma armadilha conhecida do three: `setViewOffset` escreve
    // `camera.aspect = fullWidth/fullHeight` e o `clearViewOffset` NÃO o
    // devolve — a câmera sai do passe com o aspect reescrito. Aqui os dois
    // valores COINCIDEM (o quadro é a janela), então nada se movia; mas o
    // passe passaria a depender de uma coincidência, e quem mudasse
    // `redimensionar` herdaria uma câmera adulterada sem nenhum aviso.
    // Com a cópia, a câmera do app sai deste passe sem um bit mexido — e
    // o `z-fighting`, que chacoalha a câmera de fora por `setViewOffset`,
    // continua chacoalhando o que ele quer medir.
    const camera = this.camera as THREE.PerspectiveCamera;
    const larga = this.cameraLarga;
    // `false` porque `Object3D.copy` é RECURSIVO por omissão: com filhos
    // na câmera (um rig, uma luz pendurada) isto clonaria a árvore inteira
    // a cada quadro.
    larga.copy(camera, false);
    // a `copy` não leva a convenção de profundidade: igualada ANTES do
    // `setViewOffset`, que refaz a projeção já na convenção certa
    igualarAConvencao(larga, camera);
    // a matriz de mundo vem PRONTA da câmera do app (ela pode estar num
    // rig, e recalcular a partir do local devolveria outra pose)
    larga.matrixWorld.copy(camera.matrixWorld);
    larga.matrixWorldInverse.copy(camera.matrixWorldInverse);
    larga.matrixWorldAutoUpdate = false;
    // e a faixa SOMA-se a uma janela que já exista: o `z-fighting` chacoalha
    // a câmera por `setViewOffset` de fora, e sobrescrever a janela dele
    // apagaria o chacoalho justo no passe que ele está medindo
    const jv = camera.view?.enabled === true ? camera.view : null;
    larga.setViewOffset(
      jv ? jv.fullWidth : this.larguraCss,
      jv ? jv.fullHeight : this.alturaCss,
      (jv ? jv.offsetX : 0) - MARGEM_DO_CAMPO,
      (jv ? jv.offsetY : 0) - MARGEM_DO_CAMPO,
      (jv ? jv.width : this.larguraCss) + 2 * MARGEM_DO_CAMPO,
      (jv ? jv.height : this.alturaCss) + 2 * MARGEM_DO_CAMPO
    );
    renderer.setRenderTarget(this.rascunho);
    renderer.clear();
    // 1a. os OCULTADORES primeiro, só profundidade: as superfícies
    //     opacas enchem o depth do rascunho e o depth test que o campo
    //     já carrega corta estrela ATRÁS de corpo — nem ponto, nem
    //     clarão ("vejo estrelas através do sol", item 47, morto aqui)
    larga.layers.set(CAMADA_DOS_OCULTADORES);
    this.cena.overrideMaterial = this.fantasma;
    renderer.render(this.cena, larga);
    this.cena.overrideMaterial = null;
    // 1b. e o campo por cima, agora com o mundo sólido no caminho
    larga.layers.set(CAMADA_DO_CAMPO);
    renderer.render(this.cena, larga);
    this.cena.background = fundo;
    renderer.setClearColor(this.corDeLimpezaVelha, alphaVelho);

    // 2. a máquina do campo, que já é de filme, sobre o rascunho — as
    //    três etapas que importam, SEM a soma final que ninguém lia
    //    (item 94; era `bloom.render(...)` inteiro)
    this.soOClarao(renderer);

    // 3. só o clarão, somado ao quadro principal — e RECORTADO: o
    //    composite cobre o rascunho, o quadro é a janela do meio dele
    this.somaComRecorte.uniforms.tDiffuse.value = this.maquina().renderTargetsHorizontal[0].texture;
    this.quad.material = this.somaComRecorte;
    renderer.setRenderTarget(readBuffer);
    this.quad.render(renderer);

    renderer.autoClear = limpavaSozinho;
  }

  dispose() {
    this.quad.dispose();
    this.somaComRecorte.dispose();
    this.fantasma.dispose();
    this.rascunho.dispose();
    this.bloom.dispose();
  }
}

/**
 * AS AMOSTRAS DO ALVO DA CENA — o MSAA que esta casa não tinha (item
 * 120, F1 · L6 do contrato do NASA Eyes).
 *
 * O renderer nasce `antialias: false` (`core/engine.ts`) e essa flag só
 * governa o framebuffer do CANVAS, que neste app recebe um quad de tela
 * cheia e nada mais — ligá-la é INERTE, e foi medido assim em 31/08.
 * Quem rasteriza a cena 3D é o alvo PRÓPRIO de `CenaResolvidaUmaVez`
 * (item 144) — até 03/09 era o `renderTarget1` do composer, e isso
 * custava o dobro do que a beira vale: ver o cabeçalho daquela classe.
 * É este o parâmetro que produz o pixel, e é o mesmo que a referência
 * escreve (`new WebGLRenderTarget(x, y, {samples: 4})`, offset 261 634
 * do bundle deles).
 *
 * QUATRO, e o número não é gosto: `MAX_SAMPLES` do ANGLE/Metal no M1 é 4
 * — medido pela sonda em 31/08 —, então 4 é ao mesmo tempo o que a
 * referência usa e o teto desta placa. Pedir 8 seria pedir 4 com outro
 * nome.
 *
 * POR QUE ELE PASSOU A SER OBRIGATÓRIO, e é a diferença entre esta
 * medição e a do item 115, que REPROVOU a mesma peça: lá a fita ainda
 * tinha a SAIA ANALÍTICA (`fwidth`), que já suavizava a beira sozinha —
 * o MSAA comprava 0,070 de delta médio na zona da fita, quase nada, e o
 * preço não se pagava. O F1 APOSENTOU a saia (§5d de `world/orbitas.ts`,
 * L5 do contrato): a fita agora tem beira DURA e miolo CHAPADO, como a
 * do Eyes, e o único suavizador que resta é este. As duas peças são um
 * pacote; medir uma sem a outra dá a resposta errada, nos dois sentidos.
 */
export const AMOSTRAS_DO_ALVO = 4;

/**
 * A ESCADA DE QUALIDADE DECIDE AS AMOSTRAS (item 120, F1) — porque o
 * preço é real e está MEDIDO nesta máquina (`ANGLE Metal, Apple M1`,
 * `gpu-profile.mjs` em modo `cru` com `SEM_VSYNC=1`, lados A e B
 * alternados na mesma sequência).
 *
 * `cinema` e `alta` levam as QUATRO amostras da referência.
 * `performance` leva **DUAS**, e o meio-termo é medido, não escolhido:
 *
 *   - com ZERO, a fita fica em UM pixel de dispositivo duro — FWHM
 *     1,121 px, subida 0,932 — e o zoom mostra a ESCADA que o item 83
 *     nasceu para matar. Foi fotografado assim antes de a decisão ser
 *     tomada (4ª linha de `capturas/item120-f1-fita-ampliada.png`).
 *   - com DUAS, a fita volta a FWHM **1,793** px e subida **1,260** —
 *     praticamente o que as quatro dão nesse regime (1,862 / 1,291), a
 *     um terço do preço.
 *   - o preço das duas, medido neste tier em duas repetições alternadas
 *     (`gpu-profile` em modo `cru` com `SEM_VSYNC=1`, dpr 1): **+2,5 a
 *     +3,5 ms/quadro, +22,4% a +23,7%** (14,6 → 18,1 ms com a máquina
 *     carregada; 11,2 → 13,7 ms com ela livre). A porcentagem repete; o
 *     absoluto depende do que mais está rodando, e por isso vão os dois.
 *
 * DUAS AMOSTRAS BASTAM AQUI porque `performance` roda em `pixelRatio`
 * 1,0: a fita tem ~1,2 px de dispositivo, e o que falta é UM degrau
 * intermediário na beira, não quatro. Em dpr 2 seria diferente, e é por
 * isso que os outros dois tiers não herdam este número.
 *
 * E A VÁLVULA JÁ EXISTE: o engine mede o fps e o Director desce de tier
 * quando o visitante escolheu Auto, então uma placa que não aguenta o
 * MSAA cheio cai para `performance` e paga um terço.
 */
export const AMOSTRAS_POR_TIER: Record<QualityLevel, number> = {
  cinema: AMOSTRAS_DO_ALVO,
  alta: AMOSTRAS_DO_ALVO,
  performance: 2,
};

/**
 * A CENA RESOLVE O MSAA UMA VEZ (item 144, 03/09).
 *
 * A DOENÇA, medida no M1 dele: com as amostras no `renderTarget1` do
 * composer, QUATRO desenhos por quadro caíam num alvo multiamostrado — a
 * cena, o blend aditivo do bloom, a soma do `ClaraoDoCampo` e o
 * `OutputPass` — e o three resolve o alvo (blit dos 15 MP em Retina) ao
 * fim de CADA `render()`. Com os cobertores desligados o MSAA custava
 * 24 ms; com eles, 67 ms — 37% do quadro em cinema 2560×1500 (5,3 fps
 * contra 10,5 no código de 24/08, `capturas/desempenho-m1-03-09.txt`).
 * O preço não era a beira suavizada: eram os três resolves a mais e o
 * ROP de quatro amostras em quads que não têm beira nenhuma.
 *
 * O CONSERTO: a cena 3D cai num alvo multiamostrado PRÓPRIO, resolvido
 * uma vez — e o resolve cai DIRETO na textura do `renderTarget1` do
 * composer, porque o alvo COMPARTILHA essa textura (`alvo.texture =
 * destino.texture`; o three cria a textura de GL uma vez e os dois
 * framebuffers a apontam). Zero cópia, zero passe a mais: o buffer do
 * composer volta a ser liso (e sem profundidade, que ninguém lê ali) e
 * já nasce com a cena dentro. Todo passe depois deste vê exatamente o
 * que via — a soma e o blend são lineares, e somar depois de resolver é
 * o mesmo que resolver depois de somar (medido: ≤ 1 nível em ≤ 0,02%
 * dos pixels nas quatro vistas-sentinela, a assinatura do ULP).
 *
 * A primeira versão desta obra copiava o alvo resolvido com um quad de
 * tela cheia. Era +100% em 2560×1500 mas −15% em 1200×900 (medido, A/B
 * alternado): no chip da Apple a cópia logo depois do resolve custa mais
 * que o resolve. A cópia ficou só como CAMINHO DE SEGURANÇA, para o caso
 * de o `readBuffer` não ser o destino — o grampo em `Post.render` é o
 * que garante que ele é.
 *
 * DUAS OBRIGAÇÕES da textura compartilhada: (1) trocar as amostras
 * dispõe os DOIS alvos (`aplicarAmostras`), porque dispor um apaga a
 * textura de GL que o outro ainda aponta; (2) `resolveDepthBuffer` fica
 * em falso — ninguém lê a profundidade resolvida e o blit dela custava
 * ~4 ms em 1200×900 Retina.
 */
/** uma cena desenhada POR CIMA do que já está no buffer, sem limpar — as
 *  estrelas S sobre o buraco (`Post.addSobreOBuraco`) */
class CenaSobreOBuraco extends Pass {
  private cena: THREE.Scene;
  private camera: THREE.Camera;

  constructor(cena: THREE.Scene, camera: THREE.Camera) {
    super();
    this.cena = cena;
    this.camera = camera;
    this.needsSwap = false;
    this.enabled = false;
  }

  render(renderer: THREE.WebGLRenderer, _escrita: THREE.WebGLRenderTarget, leitura: THREE.WebGLRenderTarget) {
    const limpar = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.renderToScreen ? null : leitura);
    renderer.render(this.cena, this.camera);
    renderer.autoClear = limpar;
  }
}

class CenaResolvidaUmaVez extends Pass {
  /** o alvo multiamostrado — `samples` decide o pixel, ver `aplicarAmostras` */
  readonly alvo: THREE.WebGLRenderTarget;
  /** o `renderTarget1` do composer — dono da textura em que o alvo resolve */
  private destino: THREE.WebGLRenderTarget;
  private copia: THREE.ShaderMaterial;
  private quad: FullScreenQuad;
  private cena: THREE.Scene;
  private camera: THREE.Camera;
  /** quem montou os dois framebuffers (o primeiro `render`) — ver o `dispose` do destino */
  private renderer: THREE.WebGLRenderer | null = null;

  constructor(
    cena: THREE.Scene,
    camera: THREE.Camera,
    amostras: number,
    destino: THREE.WebGLRenderTarget,
    profundidadeInvertida: boolean
  ) {
    super();
    this.cena = cena;
    this.camera = camera;
    this.destino = destino;
    this.needsSwap = false;
    this.alvo = new THREE.WebGLRenderTarget(destino.width, destino.height, {
      type: THREE.HalfFloatType,
      samples: amostras,
      resolveDepthBuffer: false,
      ...profundidadeDoAlvo(profundidadeInvertida),
    });
    this.alvo.texture = destino.texture;
    // OS DOIS VIVEM OU MORREM JUNTOS. O composer redimensiona e dispõe o
    // destino por conta própria (`EffectComposer.setSize`), e dispor um
    // alvo apaga a textura de GL que o OUTRO ainda aponta: o alvo da cena
    // ficava com um framebuffer órfão, a cena sumia e o bloom, somando
    // num buffer que ninguém mais limpava, virava um lençol cinza que
    // crescia até engolir a tela (item 146 — visto em Retina, onde a
    // ordem das chamadas de tamanho deixava o alvo sem dispor). Quem
    // dispõe o destino dispõe o alvo; a volta é explícita em
    // `Post.aplicarAmostras`.
    destino.addEventListener('dispose', () => {
      // A CONTA DO THREE VÊ DUAS TEXTURAS ONDE HÁ UMA (13/11/2026): ao
      // montar cada um dos dois framebuffers ele soma 1 em
      // `info.memory.textures`, mesmo quando a textura de GL já existe; ao
      // dispor, quem chega primeiro apaga a textura e desconta 1, e o
      // segundo não acha mais o que descontar. Sem esta linha cada troca de
      // amostras (a troca de tier) deixava +1 na régua do juiz de memória
      // sem nenhuma textura de GL a mais — medido criando e apagando
      // texturas no próprio contexto WebGL.
      const montado = (rt: THREE.WebGLRenderTarget) =>
        (this.renderer!.properties.get(rt) as { __webglFramebuffer?: unknown }).__webglFramebuffer !==
        undefined;
      const contadaDuasVezes = this.renderer !== null && montado(this.alvo) && montado(destino);
      this.alvo.dispose();
      if (contadaDuasVezes) this.renderer!.info.memory.textures--;
    });
    this.copia = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms),
      vertexShader: CopyShader.vertexShader,
      fragmentShader: CopyShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    this.quad = new FullScreenQuad(this.copia);
  }

  /**
   * O alvo segue o TAMANHO DO DESTINO, não o número que o composer
   * passa: textura compartilhada exige os dois framebuffers do mesmo
   * tamanho, e o composer redimensiona o destino antes de chamar os
   * passes. `sincronizar` fecha o caso em que a ordem das chamadas
   * deixou o alvo para trás (item 146) — comparar dois inteiros por
   * quadro não custa nada.
   */
  setSize() {
    this.sincronizar();
  }

  private sincronizar() {
    const d = this.destino;
    if (this.alvo.width !== d.width || this.alvo.height !== d.height) {
      this.alvo.setSize(d.width, d.height);
    }
  }

  render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ) {
    this.sincronizar();
    this.renderer = renderer;
    const limpavaSozinho = renderer.autoClear;
    renderer.autoClear = false;
    // 1. a cena no alvo multiamostrado — o ÚNICO resolve do quadro
    //    acontece no fim deste render, dentro do three, e cai na textura
    //    do destino (compartilhada)
    renderer.setRenderTarget(this.alvo);
    renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
    renderer.render(this.cena, this.camera);
    // 2. caminho de segurança: se o composer entregou OUTRO buffer como
    //    leitura, a cena resolvida vai para lá por cópia
    if (readBuffer !== this.destino) {
      this.copia.uniforms.tDiffuse.value = this.alvo.texture;
      renderer.setRenderTarget(readBuffer);
      this.quad.render(renderer);
    }
    renderer.autoClear = limpavaSozinho;
  }

  dispose() {
    this.alvo.dispose();
    this.copia.dispose();
    this.quad.dispose();
  }
}

/**
 * O QUE UMA ABERTURA DO HALO DE CONTORNO ENTREGA (C6) — a matemática
 * pura mora em `core/contornoDaUi.ts` (`ContornoDaUi.desenhar`), que
 * chama `Post.acenderHalo`/`apagarHalo` com isto já calculado. `cor` é
 * o `THREE.Vector3` cru — ver o porquê em `COR_ACENTO`, contornoDaUi.ts.
 */
export interface ParametrosDoHalo {
  retangulo: { x: number; y: number; largura: number; altura: number };
  /** 0..1, JÁ multiplicada pelo envelope de tempo — vira `uHalo` direto */
  intensidade: number;
  progresso: number;
  sigma: number;
  cor: THREE.Vector3;
  /** onde o ponto quente está AGORA, px de CSS — a borda (esquerda na
   *  mesa, topo no telefone) já decidida em `pontoQuente`,
   *  `core/contornoDaUi.ts`. */
  pontoQuente: { x: number; y: number };
  /** σ do ponto quente em cada eixo, px de CSS — ver `pontoQuente`. */
  larguraDoQuente: { x: number; y: number };
}

export class Post {
  readonly composer: EffectComposer;
  readonly bloom: UnrealBloomPass;
  private cena: CenaResolvidaUmaVez;
  private claraoDoCampo: ClaraoDoCampo;
  private passeDaLente: PasseDaLente;
  private film: ShaderPass;
  private knee: ShaderPass;
  private kneeOn = false;
  private outputPass!: OutputPass;
  private renderer: THREE.WebGLRenderer;
  /**
   * O MSAA ESCOLHIDO À MÃO — `null` = quem manda é o tier (item 145).
   * Nasce de `?msaa=N` (a URL vence no boot) e passa a ser o controle
   * vivo do painel de Ajustes, por `forcarAmostras`.
   */
  private amostrasForcadas: number | null;
  /**
   * O tier da última aplicação. Guardado para `forcarAmostras` reaplicar
   * pelo MESMO caminho de `aplicarAmostras` sem pedir o tier a ninguém —
   * quem chama de fora continua sendo só o Director, nos dois pontos de
   * sempre. Nasce em `cinema` porque é o que o construtor monta
   * (`AMOSTRAS_DO_ALVO` = as amostras do cinema).
   */
  private tierDasAmostras: QualityLevel = 'cinema';

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer = renderer;
    const q = new URLSearchParams(window.location.search);
    // os buffers do composer são LISOS e sem profundidade: a cena não
    // rasteriza mais neles (ver `CenaResolvidaUmaVez`), e quad de
    // pós-processamento não testa profundidade
    // O alvo nasce em px de CSS e o pixel ratio entra por `setPixelRatio`,
    // EXATAMENTE como o construtor padrão do composer faz: com um alvo
    // próprio ele assume pixel ratio 1 e toma a largura do alvo como
    // largura lógica — dado em px de buffer, o primeiro `setPixelRatio(2)`
    // dobrava tudo de novo (5120×3200 numa janela de 2560×1600) e o alvo
    // da cena ficava para trás (item 146: cena sumida, lençol cinza).
    const css = renderer.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(css.x, css.y, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
      })
    );
    this.composer.setPixelRatio(renderer.getPixelRatio());
    // O CAMINHO DE VOLTA E O LADO A DA BANCADA, no molde da `?bbloom=0`
    // (morta no M2):
    // `?msaa=0` devolve o alvo sem amostras — o quadro anterior a esta
    // obra —, `?msaa=N` varre e vence a escada de tiers. Ausente, quem
    // manda é o tier (`aplicarAmostras`). Desde o item 145 esta leitura
    // SEMEIA o controle vivo do painel: a URL vence no boot e o painel
    // manda depois (`forcarAmostras`).
    const pedido = q.get('msaa');
    const forcado = pedido === null ? Number.NaN : Math.trunc(Number(pedido));
    this.amostrasForcadas = Number.isFinite(forcado) ? Math.max(0, forcado) : null;
    // UM ALVO SÓ, e é o da cena — resolvido uma vez. Ver `aplicarAmostras`.
    this.cena = new CenaResolvidaUmaVez(
      scene,
      camera,
      this.amostrasForcadas ?? AMOSTRAS_DO_ALVO,
      this.composer.renderTarget1,
      renderer.capabilities.reversedDepthBuffer
    );
    this.composer.addPass(this.cena);

    // (A porta de medição `?knee2=` morreu no M2: o experimento que ela
    // permitia — joelho ANTES do bloom — foi medido em 15/08, perdeu para
    // o ombro dentro do passa-alta, e o ombro é padrão. Regra iv do §4:
    // o lado A vive nas capturas versionadas, nunca num ramo de runtime.
    // A CADEIA DE CURVAS da casa, contada — §7 da Lei exige o número:
    //   1. β·asinh na EMISSÃO por fonte (β = 300, `?bemis=` é a volta);
    //   2. ombro + β·asinh DENTRO do passa-alta do bloom (40 / 0,45);
    //   3. joelho asinh no compósito pós-bloom (β = 0,45, só na vista
    //      externa — rampa da galáxia);
    //   4. ACES no OutputPass.
    // Quatro curvas, nesta ordem, com os desvios declarados no selo.)

    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.72, // força
      // O COBERTOR deixou de ser um só (R2 do item 44, ordem do dono:
      // "cada camada com seu cobertor"): este passe é o PRINCIPAL —
      // pirâmide da LEI via governarPiramide, com o raio pinado em 0
      // para o lerp do passe não achatar os pesos derivados — e
      // disciplina o que vive na camada 0: Sol, planetas, galáxia,
      // nebulosa. O respiro do campo estelar mora no segundo cobertor,
      // o ClaraoDoCampo logo abaixo.
      0,
      0.82 // limiar — preserva a fotosfera e faz estrelas HDR florescerem
    );
    this.composer.addPass(this.bloom);
    // o `addPass` acabou de dimensionar o bloom em px FÍSICOS (o composer
    // multiplica pelo pixel ratio); a pirâmide vive em px de CSS — a mesma
    // conta de `setSize`, que só roda no primeiro resize (item 3, 20/11/2026)
    this.bloom.setSize(css.x, css.y);
    this.domarOBloom();
    this.governarPiramide();
    // o segundo cobertor: o clarão do campo entra ANTES do knee/ACES,
    // aditivo, como o mapa da R2 manda
    const tamanho = renderer.getSize(new THREE.Vector2());
    this.claraoDoCampo = new ClaraoDoCampo(
      scene,
      camera,
      tamanho.x,
      tamanho.y,
      renderer.getPixelRatio(),
      renderer.capabilities.reversedDepthBuffer
    );
    this.composer.addPass(this.claraoDoCampo);
    // os fantasmas da lente de cinema: HDR, depois do bloom (fantasma não
    // floresce) e antes do knee/ACES; desligado com `nenhuma`
    this.passeDaLente = new PasseDaLente(camera);
    this.composer.addPass(this.passeDaLente);

    // knee asinh no HDR composto (depois do bloom, antes do ACES).
    // Default LIGADO com β=0,45 (rodada 20: com chromsat=0,5 na extinção,
    // knee 0,45 + exp 1,05 venceu os DOIS gates — edge 0,8275, face
    // 0,0517). ?knee=0 desliga; ?knee=β varre (nas duas curvas);
    // ?kneemode=lum|rgb. O β padrão é POR CURVA — ver `betaDoJoelho`.
    this.knee = new ShaderPass(KNEE_SHADER as never);
    const raw = q.get('knee');
    this.betaDaPorta = raw === null ? null : parseFloat(raw);
    const beta = this.betaDoJoelho();
    this.kneeOn = Number.isFinite(beta) && beta > 0;
    if (this.kneeOn) {
      (this.knee.uniforms as Record<string, { value: number }>).uBeta.value = beta;
      (this.knee.uniforms as Record<string, { value: number }>).uMode.value =
        q.get('kneemode') === 'lum' ? 0 : 1;
    }
    // ?kneeamt= força o amount (a rampa galaxyFade zera o knee DENTRO
    // da galáxia; o gate do céu interno precisa varrê-lo de dentro)
    const rawAmt = q.get('kneeamt');
    this.forcedAmt = rawAmt === null ? null : parseFloat(rawAmt);
    if (this.kneeOn && this.forcedAmt !== null && Number.isFinite(this.forcedAmt)) {
      (this.knee.uniforms as Record<string, { value: number }>).uAmt.value = this.forcedAmt;
    }
    // com uAmt = 0 o shader é identidade (mix(x, knee, 0) === x) e o passe
    // vira uma cópia HDR de tela cheia. O gate segue o MESMO amount que o
    // frame vai usar — ver setGalaxy.
    this.knee.enabled = this.kneeOn && (this.forcedAmt ?? 0) > 0;
    this.composer.addPass(this.knee);

    // OutputPass (ACES + sRGB) ANTES da gradação: grão, vinheta e
    // elevação de negros operam em espaço de DISPLAY, como autorados.
    // Antes do tonemap, o joelho do ACES esmagava o lift e o grão.
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
    this.film = new ShaderPass(FILM_SHADER as never);
    this.composer.addPass(this.film);
    // O HALO DE CONTORNO (C6) mede px de CSS contra a janela — semeado
    // aqui com o mesmo `css`/pixelRatio do construtor, e mantido por
    // `setSize` daqui pra frente (ver lá embaixo).
    (this.film.uniforms as Record<string, { value: THREE.Vector2 }>).uResolution.value.set(
      css.x,
      css.y
    );
    (this.film.uniforms as Record<string, { value: number }>).uPixelRatio.value =
      renderer.getPixelRatio();
  }

  /**
   * A COMPRESSÃO DENTRO DO BLOOM, no filtro de passa-alta — PADRÃO desde
   * 15/08, com `BETA_DO_BLOOM` e `OMBRO_DO_BLOOM`. As portas `?bbloom=β` e
   * `?bombro=T`, que foram o caminho de volta e a bancada de comparação,
   * morreram no M2 (regra iv do §4): o lado A do A/B — o passa-alta de
   * addons intacto — vive nas capturas versionadas, nunca num ramo de
   * runtime.
   *
   * POR QUE AQUI E NÃO ANTES DO BLOOM. Medido em 15/08: um joelho aplicado ao
   * quadro inteiro antes do bloom conserta a tela branca e RE-GRADUA O FILME —
   * a Terra escurece até 199 de 255 em 77% do quadro e a galáxia de face perde
   * luz em 40% dos pixels. É o preço de comprimir a imagem para conter uma
   * fonte só.
   *
   * O `UnrealBloomPass` tem duas metades: o passa-alta separa o que vai
   * florescer, borra numa pirâmide de mips e compõe; e no fim ele soma esse
   * clarão POR CIMA do buffer de entrada, que continua intacto
   * (`UnrealBloomPass.js`, o blend aditivo do `basic` sobre o readBuffer).
   * Logo, comprimir DENTRO do passa-alta toca só o clarão: a imagem direta —
   * Terra, planetas, superfícies, galáxia — não passa pela curva. É a
   * diferença entre domar o brilho espalhado e re-graduar o filme.
   *
   * A restrição do dono, palavra dele: "eu nao quero que as estrelas de fundo
   * diminuam ou morram". É contra isso que esta curva é medida — não basta o
   * Sol encolher.
   *
   * A cirurgia é de texto, no molde de `ctx.tuneLic` (`world/stellarBody.ts`):
   * o fragment de addons é reescrito no ponto de uso, com agulha em
   * `post.test`… que não existe — quem cobra é `luzDaCasa.test.ts`, por
   * varredura, e a régua da luz, por medição.
   */
  private domarOBloom() {
    domarPassaAlta(this.bloom);
  }

  /**
   * A PIRÂMIDE GOVERNADA PELA LEI (M2, de volta na R2): os pesos por mip
   * saem de `PESO_POR_MIP` (derivado de `BETA_DA_ASA` — a conta no
   * cabeçalho da constante), com o raio pinado em 0 na construção para o
   * lerp do passe não os achatar de volta. O bloom fica cuidando
   * do BRILHO perto da fonte (abaixo do ombro); a EXTENSÃO é da asa
   * explícita (`world/clarao.ts`), que é a dona declarada (§1).
   *
   * (O meio-termo da madrugada de 16→17/08 — a forma do filme a 30% no
   * cobertor único — morreu aqui: era o remendo que dava meio respiro ao
   * campo lavando meio Sol. O respiro inteiro do campo mora no
   * `ClaraoDoCampo`; a varredura invertida vigia a volta do remendo.)
   */
  private governarPiramide() {
    const composite = (this.bloom as unknown as { compositeMaterial: THREE.ShaderMaterial })
      .compositeMaterial;
    const fatores = composite.uniforms.bloomFactors?.value as number[] | undefined;
    if (!fatores || fatores.length === 0) {
      throw new Error('governarPiramide: o composite do UnrealBloomPass mudou de forma');
    }
    for (let i = 0; i < fatores.length; i++)
      fatores[i] = PESO_DA_PIRAMIDE * Math.pow(PESO_POR_MIP, i);
  }

  /**
   * Sgr A* entra logo depois da cena e ANTES do bloom: o disco de
   * acreção floresce como qualquer fonte HDR. O setSize aqui é cinto de
   * segurança: o EffectComposer já repassa o tamanho a todos os passes
   * (setSize itera this.passes), inclusive aos inseridos depois.
   */
  addBlackHole(pass: Pass) {
    this.composer.insertPass(pass, 1);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    pass.setSize(size.x, size.y);
  }

  /**
   * AS ESTRELAS S (13/11/2026) entram logo DEPOIS do passe do buraco: na
   * posição verdadeira, sem a lente do buraco inflado (ver
   * `world/estrelasS.ts`), e ainda ANTES do bloom — florescem como
   * qualquer estrela. O passe nasce desligado; quem o liga a cada quadro
   * é o Director, só perto do centro.
   */
  addSobreOBuraco(cena: THREE.Scene, camera: THREE.Camera, buraco: Pass): Pass {
    const pass = new CenaSobreOBuraco(cena, camera);
    this.composer.insertPass(pass, this.composer.passes.indexOf(buraco) + 1);
    return pass;
  }

  /**
   * O knee agora liga só na vista externa (setGalaxy), então o primeiro uso
   * do programa dele cairia no MEIO do filme — o mesmo hitch de compilação
   * síncrona que o warm-up existe para evitar (era o que o BH fazia ao
   * cruzar 2,4 kpc). Entra no warm-up junto com os quads de pós; a
   * geometria tem de ser a do FullScreenQuad (position+uv, sem normal).
   */
  get warmupMaterials(): THREE.Material[] {
    return [...(this.kneeOn ? [this.knee.material] : []), ...this.passeDaLente.materiaisDeTela];
  }

  /** Os fantasmas e o anel da lente, na cena deles (ver `PasseDaLente.aquecer`). */
  aquecerLente(renderer: THREE.WebGLRenderer): Promise<unknown> {
    return this.passeDaLente.aquecer(renderer);
  }

  /** amplitude do grão por preset de qualidade */
  setGrain(v: number) {
    (this.film.uniforms as Record<string, { value: number }>).uGrain.value = v;
  }

  /**
   * O HALO DE CONTORNO (C6, adotado) — LIGA/RETARGETA para o quadro
   * corrente. Escreve direto nos uniforms do `FILM_SHADER` (`uHalo` e
   * companhia); `uHalo = intensidade` é o que o branch do shader lê
   * para saber que há algo a desenhar. Chamado todo quadro que o halo
   * está vivo por `ContornoDaUi.desenhar` — nunca de fora daquele
   * módulo.
   */
  acenderHalo(p: ParametrosDoHalo): void {
    const u = this.film.uniforms as Record<string, { value: unknown }>;
    (u.uHalo as { value: number }).value = p.intensidade;
    (u.uHaloRetangulo.value as THREE.Vector4).set(
      p.retangulo.x,
      p.retangulo.y,
      p.retangulo.largura,
      p.retangulo.altura
    );
    (u.uHaloProgresso as { value: number }).value = p.progresso;
    (u.uHaloSigma as { value: number }).value = p.sigma;
    (u.uHaloCor.value as THREE.Vector3).copy(p.cor);
    (u.uHaloPontoQuente.value as THREE.Vector2).set(p.pontoQuente.x, p.pontoQuente.y);
    (u.uHaloLarguraDoQuente.value as THREE.Vector2).set(
      p.larguraDoQuente.x,
      p.larguraDoQuente.y
    );
  }

  /** DESLIGA o halo — `uHalo = 0` é o branch do shader saindo de vez, sem custo. */
  apagarHalo(): void {
    (this.film.uniforms as Record<string, { value: number }>).uHalo.value = 0;
  }

  setSize(w: number, h: number) {
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    // A EXTENSÃO DO BLOOM NA RÉGUA DE REFERÊNCIA (parte 3 da invariância,
    // cobrada pelo dono no aceite do bloom seletivo: "ficou muito corpo
    // redondo bojudo"). O composer dimensiona os passes em px FÍSICOS, e
    // com isso o σ da pirâmide media em buffer: em retina a mesma energia
    // concentrava na METADE do tamanho visual — a bola densa em cima da
    // cruz fina, e o borrão do Sol a 1 UA caindo de 30 para 8 px de CSS
    // (medido na perna DPR 2). A pirâmide inteira (bright + mips) passa a
    // viver em px de CSS: mesmo halo visual em qualquer tela, DPR 1
    // bit-idêntico (css == buffer), e o trem de mips 4× mais barato em
    // retina. O blend final amostra o composite para o buffer cheio, como
    // sempre fez.
    this.bloom.setSize(w, h);
    // e o cobertor do campo no MESMO lado da fronteira, mais a faixa de
    // guarda do item 70 (o rascunho dele precisa também do pixelRatio —
    // ver `ClaraoDoCampo.redimensionar`)
    this.claraoDoCampo.redimensionar(w, h, this.renderer.getPixelRatio());
    // o halo de contorno (C6) mede px de CSS contra a janela — a mesma
    // fronteira do resto deste método
    (this.film.uniforms as Record<string, { value: THREE.Vector2 }>).uResolution.value.set(w, h);
    (this.film.uniforms as Record<string, { value: number }>).uPixelRatio.value =
      this.renderer.getPixelRatio();
  }

  /**
   * A PORTA `?nobloom=1`, e ela deixou de mentir (item 72). Até 25/08 a porta
   * apagava só `bloom.enabled`, e o SEGUNDO cobertor — o `ClaraoDoCampo` —
   * seguia inteiro, porque chama a própria máquina na mão e nunca passou pelo
   * `enabled` de ninguém. Medido então: `?nobloom=1` mudava 0,35% da luz do
   * quadro a 40 UA e o halo de 250–300 px de uma estrela forte continuava lá.
   * Quem lia a linha do `NORTE.md` ("perto do Sol, A/B só com `&nobloom=1`")
   * acreditava estar sem bloom nenhum e não estava — foi essa crença que quase
   * enterrou o diagnóstico do item 70.
   *
   * Agora a porta apaga OS DOIS passes. Ela move pixel nas vistas que a usam,
   * e o delta entrou declarado (as dez vistas `…nb` do `ab-identidade`, o
   * `z-fighting`, a prova 8 do `atlas-smoke` e a lente do `planeta-pixel`).
   */
  set bloomLigado(ligado: boolean) {
    this.bloom.enabled = ligado;
    this.claraoDoCampo.enabled = ligado;
  }

  /** a lente de cinema no ar; o passe da lente lê este campo. Nasce em
   *  `nenhuma`, como o passe: quem a liga é o Director, que a cada quadro
   *  entrega a efetiva (a escolhida, a do tier ou a do filme). */
  lente: ModoDaLente = 'nenhuma';

  definirLente(modo: ModoDaLente) {
    this.lente = modo;
    this.passeDaLente.definirLente(modo);
    definirLenteDasEstrelas(modo);
  }

  /** a força da lente escolhida em Ajustes, em % (o passe a multiplica no reflexo inteiro) */
  definirForcaDaLente(forca: number) {
    this.passeDaLente.definirForca(forca);
  }

  /** a força dos fantasmas da lente na cena do filme, de 0 a 1 (o passe a multiplica só nos fantasmas e no anel) */
  definirFantasmasDaLente(fracao: number) {
    this.passeDaLente.definirFantasmas(fracao);
  }

  /** a sujeira da lente escolhida em Ajustes, em % (o passe a multiplica na sujeira da receita) */
  definirSujeiraDaLente(sujeira: number) {
    this.passeDaLente.definirSujeira(sujeira);
  }

  /** A luz do Sol que a lente recebe neste quadro (o Director, ao lado de `setWarp`). */
  atualizarLente(
    dUA: number,
    politica: PoliticaDeLuz,
    roteiro: number,
    visibilidade: number,
    transmitancia: readonly [number, number, number],
    fonte: FonteDoReflexo | null = null
  ) {
    this.passeDaLente.atualizar(dUA, politica, roteiro, visibilidade, transmitancia, fonte);
  }

  /** O clarão de superfície que acende os raios da lente (o Director, logo depois de `atualizarLente`). */
  definirClaraoNaLente(pos: THREE.Vector3, forca: number, luz: THREE.Vector4, sempre: boolean) {
    this.passeDaLente.definirClarao(pos, forca, luz, sempre);
  }

  private galaxyMode = 0;
  private forcedAmt: number | null = null;
  private betaDaPorta: number | null = null;

  /**
   * O β DO JOELHO DA VISTA EXTERNA, pela curva viva (R1b da régua única).
   * O 0,45 venceu os gates da rodada 20 sobre o ACES e fica nele. O tom
   * neutro não tem o ombro do ACES e abria o bojo: 0,27 o devolve ao
   * aprovado (L* do bojo, t=168: 80,4 → 76,7 contra 76,8 no ACES;
   * t=150: 47,2 → 45,9 contra 46,2). `?knee=` vence as duas curvas.
   */
  private betaDoJoelho(): number {
    return this.betaDaPorta ?? porCurva(this.renderer.toneMapping, 0.45, 0.27);
  }

  // (`setGradacao` — a gradação por contexto do Atlas, F6 — morreu no M1
  // da LEI-DA-ESTRELA junto com `claraoDoAtlas`: o bloom deixou de ter um
  // apagador de 100× por modo. Ver a lápide em `atlasConfig.ts`.)

  /**
   * Modo galáxia (0..1): o bojo é uma fonte HDR enorme — sem
   * moderação o bloom engole a tela inteira. Sobe o limiar e
   * baixa a força conforme a galáxia domina o quadro.
   */
  setGalaxy(k: number) {
    this.galaxyMode = k;
    // o knee segue a mesma rampa da vista externa que a auto-exposição
    if (this.kneeOn) {
      const amt = this.forcedAmt ?? k;
      (this.knee.uniforms as Record<string, { value: number }>).uAmt.value = amt;
      // a curva pode trocar em Ajustes sem recarga: o β segue a viva
      (this.knee.uniforms as Record<string, { value: number }>).uBeta.value = this.betaDoJoelho();
      // Dentro do disco (galaxyFade = 0) o passe só copia o buffer HDR.
      // Desligá-lo é bit-exato: mix(x, knee, 0) === x, e o knee é finito
      // para qualquer half-float. Limiar EXATAMENTE 0, não 1e-3 — a rampa
      // atravessa (0, 1e-3] em toda travessia do disco, e ali a
      // contribuição existe. E o amount é o forcedAmt quando há: o gate do
      // céu varre o knee de DENTRO com ?kneeamt=, onde k vale 0.
      this.knee.enabled = amt > 0;
    }
  }

  /** Pulso de bloom durante acelerações da viagem (0..1). */
  setWarp(k: number) {
    const g = this.galaxyMode;
    // moderação mais firme na vista externa: o bojo é uma fonte HDR
    // enorme e virava uma bola branca que engolia barra e fendas.
    // (força e limiar são INSTRUMENTO e seguem moduláveis por modo; o
    // RAIO deixou de ser knob no M2 — pinado em 0 na construção, porque
    // o lerp dele reflatten os pesos que a lei derivou. Ver
    // governarPiramide.)
    this.bloom.strength = (0.72 - 0.34 * g) * (1 + k * 0.4);
    this.bloom.threshold = 0.82 + 0.52 * g;
    (this.film.uniforms as Record<string, { value: number }>).uCA.value =
      0.00012 + k * 0.00042;
  }

  /**
   * AS AMOSTRAS DO TIER (item 120, F1) — chamada pelo Director no
   * `onQuality` e na semeadura inicial, o mesmo caminho do grão e dos
   * passos do raymarch.
   *
   * O `dispose()` é o que faz a troca VALER: o three só lê `samples` em
   * `setupRenderTarget`, e essa só roda quando o alvo não tem
   * framebuffer. Sem ele, mudar o número escreveria um campo que ninguém
   * consulta e o tier trocaria nada. Nada se perde na destruição — a
   * `CenaResolvidaUmaVez` limpa o alvo antes de desenhar, todo quadro.
   *
   * O ESCOLHIDO À MÃO VENCE (`?msaa=` no boot, o controle do painel
   * depois): uma bancada — ou um visitante — que fixou o número não
   * pode ser desfeita pela auto-degradação no meio da medida.
   */
  aplicarAmostras(tier: QualityLevel) {
    this.tierDasAmostras = tier;
    const alvo = this.amostrasForcadas ?? AMOSTRAS_POR_TIER[tier];
    const rt = this.cena.alvo;
    if (rt.samples === alvo) return;
    rt.samples = alvo;
    // o dono da textura compartilhada PRIMEIRO: o ouvinte dele dispõe o
    // alvo e acerta a conta do three enquanto os dois framebuffers ainda
    // existem (dispor o alvo antes deixava a conta com 1 a mais por troca)
    this.composer.renderTarget1.dispose();
    rt.dispose();
  }

  /** o MSAA escolhido à mão agora; `null` = o do preset (item 145) */
  get amostras(): number | null {
    return this.amostrasForcadas;
  }

  /**
   * O CONTROLE VIVO DO PAINEL (item 145). Palavras do dono: *"se a
   * pessoa quiser ela desliga isso, mas como eu não tenho hoje o toggle
   * não consigo nem entender direito em tempo real qual é o impacto em
   * performance e em qualidade visual"* — o número que ele compara é o
   * dos quadros/s do próprio painel, e por isso a troca não recarrega.
   *
   * O override mora AQUI, dentro do Post, e a reaplicação passa pelo
   * mesmo `aplicarAmostras` de sempre — é ele que dispõe os dois alvos,
   * que é o que faz a troca valer. Um caminho paralelo que escrevesse
   * `samples` daqui seria a sabotagem silenciosa descrita ali em cima,
   * com outro nome.
   *
   * `null` devolve a escada de tiers: o preset volta a mandar, e o Auto
   * volta a poder mudar o número sozinho ao trocar de degrau.
   */
  forcarAmostras(amostras: number | null) {
    this.amostrasForcadas = amostras;
    this.aplicarAmostras(this.tierDasAmostras);
  }

  /**
   * O GRAMPO DOS BUFFERS. O `EffectComposer` não reinicia
   * `readBuffer`/`writeBuffer` a cada quadro, e com o joelho ligado o
   * número de trocas é ímpar — sem o grampo os dois buffers alternariam
   * de papel de um quadro para o outro. A `CenaResolvidaUmaVez` resolve
   * a cena na textura do `renderTarget1`; o grampo é o que garante que
   * é ELE o `readBuffer` que o passe seguinte lê (senão o passe cai no
   * caminho de segurança e paga a cópia).
   */
  render(time: number) {
    (this.film.uniforms as Record<string, { value: number }>).uTime.value = time;
    this.composer.readBuffer = this.composer.renderTarget1;
    this.composer.writeBuffer = this.composer.renderTarget2;
    this.composer.render();
  }

  dispose() {
    // EffectComposer.dispose() NÃO dispõe os passes: o UnrealBloom
    // sozinho retém 11 render targets HDR na VRAM
    this.cena.dispose();
    this.claraoDoCampo.dispose();
    this.passeDaLente.dispose();
    this.bloom.dispose();
    this.film.dispose();
    this.knee.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
  }
}
