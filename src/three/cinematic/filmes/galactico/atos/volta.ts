// A CODA DO GALÁCTICO, A VOLTA PARA CASA — a Lua de raspão, o arco até as
// Américas e o dolly zoom do arremate. Pontos e números nomeados de
// `roteiros/galactico/volta.json`; o instante do céu da coda mora aqui.
import * as THREE from 'three';
import { EZ } from '../../../../world/baseGalactica';
import { AU_PARA_PC } from '../../../../../lib/atlas/frameGalactico';

// ---- A VOLTA PARA CASA (coda de 19/08, pedido literal do dono) ----------
//
// O filme sobe 26.000 anos-luz para dizer "você está aqui" — e volta,
// em quinze segundos, para o único lugar do quadro onde há olhos.
//
// O RELÓGIO DO FILME: os atos rodam no instante do retrato
// (EPOCA_JD_TDB, 2026-01-01 00:00 UTC) — mas às 00:00 UTC o meio-dia
// está sobre o Pacífico, e o dono pediu o pouso com "o dia acontecendo
// com as Américas aparecendo". A coda então pede o céu das 16:00 UTC
// do MESMO dia (meio-dia solar a ~60°O — a Amazônia no centro do dia,
// as duas Américas acesas). O director troca o relógio no gatilho do
// pré-aquecimento (t≥REVEAL_T), o único trecho em que NADA que depende
// dele está em quadro — a câmera está saindo do buraco negro, a
// 26.000 anos-luz de casa.
//
// A geometria é REAL nesse instante: os dois vetores abaixo saem da
// MESMA cadeia do app (efemerides.bin → eclipticaParaEquatorial ×
// AU_PARA_PC), calculados uma vez e pinados como os quadros de medição
// — e voltaParaCasa.test.ts RECOMPUTA pela cadeia e cobra igualdade
// bit a bit: se o instante ou a efeméride mudarem, o juiz grita antes
// de a câmera chegar numa Terra que não está mais lá.
//
// A sorte do instante: a Lua está gibosa (155° do Sol, ~94% acesa) do
// lado ANTI-Sol — exatamente no corredor de quem chega por trás da
// Terra. O raspão passa pelo flanco solar dela, e a chegada vê a Terra
// de noite antes de a volta amanhecer sobre as Américas.
/** o instante do céu da coda: 16:00 UTC de 2026-01-01, em JD TDB */
export const JD_DO_FILME_TDB = 2461042.16753588;
export const TERRA_PC = new THREE.Vector3(
  -9.005623255658378e-7, 0.000004295230365654541, 0.000001861898774935369
);
export const LUA_PC = new THREE.Vector3(
  -8.978208032539119e-7, 0.000004305191642310892, 0.0000018673338296557573
);
/** Terra→anti-Sol (o Sol é a origem da cena) */
const ANTISSOL = TERRA_PC.clone().normalize();
/** Terra→Lua */
const RUMO_DA_LUA = LUA_PC.clone().sub(TERRA_PC).normalize();
/** fora do plano Sol–Terra–Lua */
const FORA_DO_PLANO = new THREE.Vector3()
  .crossVectors(RUMO_DA_LUA, ANTISSOL).normalize();
/** no plano, ⊥ ao rumo da Lua, apontando para o lado ANTI-Sol */
const FLANCO_ANTISSOL = new THREE.Vector3()
  .crossVectors(FORA_DO_PLANO, RUMO_DA_LUA).normalize();
/** no plano, ⊥ ao anti-Sol, para o lado da Lua — o plano da volta */
const LADO_DA_LUA = RUMO_DA_LUA.clone()
  .addScaledVector(ANTISSOL, -RUMO_DA_LUA.dot(ANTISSOL)).normalize();

/** entrada do corredor: 0,017 UA além da Lua, na linha de chegada */
const ENTRADA_DE_CASA = LUA_PC.clone()
  .addScaledVector(RUMO_DA_LUA, 0.017 * AU_PARA_PC)
  .addScaledVector(FLANCO_ANTISSOL, 2e-9);
/** o ponto do raspão: ~6,2 raios lunares, 40° fora do eixo Lua→Terra
 *  no flanco solar — crescente grande no quadro, Terra ainda no fov. */
const RASPAO_DA_LUA = 3.5e-10;
/** raio da volta na Terra (do lado escuro ao claro) */
const VOLTA_R0 = 2.6e-9; // 80.220 km (~12,6 raios terrestres), lado noite
/** o raio do RETRATO de referência — 60.171 km: é nele que a lente de
 *  20° e o deslocamento do retrato foram medidos (v2); a lei da lente
 *  ancorada e a mira do retrato saem dele, qualquer que seja a força */
const VOLTA_R1 = 1.95e-9;
/**
 * O DOLLY ZOOM DO ARREMATE (item 108 v2, pedido do dono em 31/08: "no
 * finalzinho nao tem como fazer um jogo de lente em que o fundo se
 * aproxima mais e mais para a Lua aparecer um pouco maior... nao tem um
 * truque de lente que muda essa perspectiva?"). É o efeito Vertigo: nos
 * últimos segundos a câmera RECUA e a lente FECHA na razão que mantém
 * `d · tan(fov/2)` CONSTANTE. Nessa razão a Terra não muda de tamanho
 * nem de lugar no quadro — e tudo que está atrás dela cresce, porque a
 * lente encolhe o quadro `FORCA_DO_DOLLY` vezes enquanto a Lua, doze
 * vezes mais longe, quase não recua em ângulo. A perspectiva muda; não
 * é zoom. Em 24/09 o dono pediu o efeito "mais proeminente" e escolheu,
 * em vídeo, a força 4 com a Lua mais perto da Terra: ela se esconde
 * atrás do planeta no pouso, nasce da borda dele no meio do recuo e
 * termina globo, 1,8× maior que na v2.
 *
 * A ÂNCORA É DUPLA, e a segunda é de graça: a mira do retrato é um
 * PONTO EM MUNDO medido no raio FINAL (`MIRA_DO_POUSO`, abaixo), então
 * o desvio angular dela cresce com a aproximação pela MESMA lei
 * (`tanβ · R_fim / R`) com que o meio-quadro cresce — a razão entre os
 * dois é constante, e a Terra fica parada no lugar exato do quadro
 * durante todo o efeito, não só do mesmo tamanho.
 *
 * QUEM EXECUTA A LEI É O MOTOR, e por uma primitiva GENÉRICA: o plano
 * do dolly declara `"lente": {"tipo":"ancorada", "centro":"Terra",
 * "distancia":…, "angulo":…}` e o `lerPlanoDeCamera` devolve um fov que
 * é FUNÇÃO DA POSIÇÃO, não do relógio. Nada disso sabe que filme está
 * rodando: qualquer roteiro futuro pede "segure este alvo do tamanho
 * que ele tem a tantos parsecs". O primeiro desenho desta obra fazia o
 * efeito com keyframes de lente em GRAUS, e não fechava: graus
 * interpolam em reta e a lei é uma tangente, então a Terra respirava
 * 1,2% mesmo partindo o efeito em dois planos. Com a primitiva o
 * respiro é ZERO por construção — e o roteiro voltou a ser um plano só.
 */
/** onde o arco pousa: o ponto MAIS PERTO do filme, antes do recuo — o
 *  da v2 aprovada (31/08), 31.669 km. A força do dolly não o move. */
const RAIO_DO_POUSO = VOLTA_R1 / 1.9;
/** A FORÇA do dolly: o recuo vai do pouso até FORCA × o raio dele. É ela
 *  que decide quanto a Lua cresce atrás da Terra; o pouso e a Terra no
 *  quadro não mudam (pedido do dono, 24/09: "que esse efeito fosse um
 *  pouco mais proeminente... evidenciasse melhor o tamanho da lua"). */
const FORCA_DO_DOLLY = 4.0;
/** o raio do ÚLTIMO QUADRO, o fim do recuo */
const RAIO_DO_FIM = RAIO_DO_POUSO * FORCA_DO_DOLLY;
/** a lente do retrato de referência; a lei da lente ancorada sai dela */
const LENTE_DO_RETRATO = 20;
/** a lente que segura a Terra do mesmo tamanho a cada raio */
const lenteAncorada = (raio: number) => 2 * THREE.MathUtils.radToDeg(Math.atan(
  Math.tan(THREE.MathUtils.degToRad(LENTE_DO_RETRATO / 2)) * (VOLTA_R1 / raio)
));
/** a lente do último quadro */
const LENTE_DO_FIM = lenteAncorada(RAIO_DO_FIM);
/**
 * As duas pontas da volta, como DIREÇÕES Terra→câmera. A chegada fica
 * 22° fora do eixo anti-Sol, do lado da Lua (é de lá que o raspão
 * entrega).
 *
 * O POUSO mudou de âncora na v2 do retrato (item 108, conferência do
 * dono de 31/08: "a lua nao está fácil de entender que é a Lua...
 * aproximar mais ela e a terra"). Antes ele era medido a partir do EIXO
 * SOLAR (20° ao norte), e a Lua caía a 32,9° do centro da Terra — para
 * caber os dois, a lente tinha de abrir 52°, e nessa lente a Lua vale
 * 0,51° de disco: 9 px de altura numa janela de 900. Nenhum
 * enquadramento salva 9 px.
 *
 * Agora ele é medido a partir da LINHA ANTI-LUA (Terra→câmera oposta à
 * Lua), a linha em que a Lua se esconde exatamente ATRÁS da Terra. O
 * pouso se afasta dessa linha por `AFASTAMENTO_DA_LUA`, e é esse
 * afastamento que MANDA na separação Terra–Lua no quadro. E como o
 * dolly zoom aumenta a Lua E a distância dela até a Terra na tela na
 * mesma razão, quanto mais forte o dolly menor tem de ser o afastamento,
 * senão a Lua sai do quadro: a 6° (24/09, escolhido pelo dono em vídeo)
 * ela fica escondida atrás da Terra no pouso e termina logo acima do
 * ombro dela. O azimute do afastamento (`AZIMUTE_DO_AFASTAMENTO`, 0° =
 * norte equatorial, 90° = para o Sol) é o que resta de composição: ele
 * decide de que lado a Lua aparece e, de quebra, a latitude
 * subterrestre — 45° põe a Lua na diagonal de cima à direita e as
 * Américas no dia cheio.
 */
const SOLWARD = ANTISSOL.clone().negate();
const NORTE_EQ = new THREE.Vector3(0, 0, 1);
const DIR_CHEGADA = ANTISSOL.clone()
  .multiplyScalar(Math.cos(THREE.MathUtils.degToRad(22)))
  .addScaledVector(LADO_DA_LUA, Math.sin(THREE.MathUtils.degToRad(22)))
  .normalize();
/** Terra→câmera na linha em que a Lua fica escondida atrás da Terra */
const LINHA_ANTI_LUA = RUMO_DA_LUA.clone().negate();
const AFASTAMENTO_DA_LUA = THREE.MathUtils.degToRad(6);
const AZIMUTE_DO_AFASTAMENTO = THREE.MathUtils.degToRad(45);
const NORTE_DA_LINHA = NORTE_EQ.clone()
  .addScaledVector(LINHA_ANTI_LUA, -NORTE_EQ.dot(LINHA_ANTI_LUA)).normalize();
const SOL_DA_LINHA = SOLWARD.clone()
  .addScaledVector(LINHA_ANTI_LUA, -SOLWARD.dot(LINHA_ANTI_LUA)).normalize();
const LADO_DO_POUSO = NORTE_DA_LINHA.clone()
  .multiplyScalar(Math.cos(AZIMUTE_DO_AFASTAMENTO))
  .addScaledVector(SOL_DA_LINHA, Math.sin(AZIMUTE_DO_AFASTAMENTO))
  .normalize();
const DIR_POUSO = LINHA_ANTI_LUA.clone()
  .multiplyScalar(Math.cos(AFASTAMENTO_DA_LUA))
  .addScaledVector(LADO_DO_POUSO, Math.sin(AFASTAMENTO_DA_LUA))
  .normalize();
/** as três estações da volta: onde o arco começa, onde ele pousa (o
 *  ponto mais perto do filme) e onde o recuo do dolly zoom termina —
 *  as duas últimas na mesma linha Terra→câmera. */
const INICIO_DA_VOLTA = TERRA_PC.clone().addScaledVector(DIR_CHEGADA, VOLTA_R0);
const POUSO = TERRA_PC.clone().addScaledVector(DIR_POUSO, RAIO_DO_POUSO);
const FIM_DO_DOLLY = TERRA_PC.clone().addScaledVector(DIR_POUSO, RAIO_DO_FIM);
/**
 * A MIRA DO POUSO — o RETRATO DE FAMÍLIA (item 108). O arremate não
 * mira o centro da Terra: escorrega `DESLOCAMENTO_DO_RETRATO` NA
 * DIREÇÃO EM QUE A LUA APARECE, medido no raio do pouso. A Terra cai
 * para o canto de baixo à esquerda e a Lua sobe para dentro do quadro;
 * o eixo do deslocamento não é mais o norte da tela (v1), e sim o
 * próprio eixo Terra→Lua projetado no plano da tela — assim a
 * composição segue a Lua se o azimute do pouso mudar, em vez de
 * depender de os dois terem sido escolhidos para casar.
 *
 * A mira é um PONTO EM MUNDO, então o desvio angular cresce com a
 * aproximação (0,03° na entrada de casa, 0,3° no raspão, 6,5° no pouso,
 * 3,4° no último quadro): de longe o take continua olhando a Terra, e o
 * retrato só se compõe quando há retrato.
 *
 * O DESLOCAMENTO É MEDIDO NO RAIO FINAL, e não no do pouso — é o que
 * faz a Terra ficar PARADA durante o dolly zoom. O desvio angular vale
 * `atan(tanβ · R_fim / R)` e o meio-quadro vale `tan(f_fim/2) · R_fim /
 * R`: as duas encolhem pelo MESMO fator quando a câmera recua, então a
 * razão entre elas — que é onde a Terra assenta no quadro — não muda.
 */
const DESLOCAMENTO_DO_RETRATO = THREE.MathUtils.degToRad(3.4);
const EIXO_DO_RETRATO = (() => {
  const paraTerra = TERRA_PC.clone().sub(FIM_DO_DOLLY).normalize();
  const paraLua = LUA_PC.clone().sub(FIM_DO_DOLLY).normalize();
  return paraLua.addScaledVector(paraTerra, -paraLua.dot(paraTerra)).normalize();
})();
export const MIRA_DO_POUSO = TERRA_PC.clone()
  .addScaledVector(EIXO_DO_RETRATO, VOLTA_R1 * Math.tan(DESLOCAMENTO_DO_RETRATO));
/**
 * O ROLL QUE PÕE OS POLOS PARA CIMA (pedido do dono): o rig olha o
 * mundo com o up do POLO GALÁCTICO (cameraRig.galacticUp), e no último
 * quadro o dono quer a Terra "no sentido dos polos" — o norte DELA para
 * cima. O ângulo abaixo gira a tela do up galáctico ao up equatorial,
 * medido ao redor do eixo de visada do pouso; o rig aplica roll com
 * rotateZ, que gira ao redor de câmera→trás (−olhar), e o sinal aqui
 * segue essa convenção. O eixo é a visada REAL do último quadro (a
 * mira do retrato, não o centro da Terra), senão o deslocamento do
 * retrato entortaria os polos que ele existe para preservar.
 * voltaParaCasa.test.ts reconstrói a câmera do rig e cobra o
 * alinhamento em graus.
 */
const ROLL_DOS_POLOS = (() => {
  const olhar = MIRA_DO_POUSO.clone().sub(FIM_DO_DOLLY).normalize();
  const upGal = EZ.clone().addScaledVector(olhar, -EZ.dot(olhar)).normalize();
  const upTerra = NORTE_EQ.clone().addScaledVector(olhar, -NORTE_EQ.dot(olhar)).normalize();
  const eixoDoRoll = olhar.clone().negate();
  return Math.atan2(
    new THREE.Vector3().crossVectors(upGal, upTerra).dot(eixoDoRoll),
    upGal.dot(upTerra)
  );
})();
/** 40° fora do eixo Lua→Terra, no flanco solar: crescente no quadro
 *  com a Terra ainda visível. O olhar do take puxa um pouco para a Lua
 *  no joelho para os dois caberem na lente. */
const EIXO_LUA_TERRA = TERRA_PC.clone().sub(LUA_PC).normalize();
const U_RASPAO_MIN = EIXO_LUA_TERRA.clone()
  .multiplyScalar(-Math.cos(THREE.MathUtils.degToRad(40)))
  .addScaledVector(FLANCO_ANTISSOL.clone().negate(), Math.sin(THREE.MathUtils.degToRad(40)))
  .normalize();
const JOELHO_DO_RASPAO = 0.62;
/** duração do take Lua→Terra e do raspão dentro dele, em segundos. O
 *  take encolheu de 12 s para 9 s quando o dolly zoom levou os últimos
 *  3 s da coda (item 108 v2); o raspão continua com os MESMOS 4,8 s de
 *  relógio absoluto de sempre, e é daí que sai a fração abaixo. */
const DUR_DO_TAKE = 9;
const DUR_DO_RASPAO = 4.8;
/** fração do take único dedicada ao fly-by da Lua. */
export const K_LUA_NO_TAKE = DUR_DO_RASPAO / DUR_DO_TAKE;
/** no joelho, o olhar é o meio-ângulo Lua–Terra. O ponto de mira mora
 *  a ~1e-8 pc da câmera (a escala Lua–Terra) — NUNCA a 1 pc. Quando o
 *  rig amortecia a mira (até 24/09), um alvo a 1 pc nunca alcançava a
 *  Terra no play contínuo, e a órbita das Américas acontecia fora de
 *  quadro. */
const ALCANCE_DA_MIRA_PC = 8e-9;

export const PONTOS_VOLTA: Readonly<Record<string, THREE.Vector3>> = {
  Terra: TERRA_PC, Lua: LUA_PC,
  miraDoPouso: MIRA_DO_POUSO,
  entradaDeCasa: ENTRADA_DE_CASA, direcaoDoRaspao: U_RASPAO_MIN,
  inicioDaVolta: INICIO_DA_VOLTA,
  direcaoDaChegada: DIR_CHEGADA, direcaoDoPouso: DIR_POUSO,
  pouso: POUSO, fimDoDolly: FIM_DO_DOLLY,
};

export const NUMEROS_VOLTA: Readonly<Record<string, number>> = {
  distanciaDoRaspao: RASPAO_DA_LUA, joelhoDoRaspao: JOELHO_DO_RASPAO,
  fracaoDaLua: K_LUA_NO_TAKE, duracaoDoTake: DUR_DO_TAKE,
  raioInicialDaVolta: VOLTA_R0, raioDoPouso: RAIO_DO_POUSO,
  raioFinalDaVolta: RAIO_DO_FIM,
  alcanceDaMira: ALCANCE_DA_MIRA_PC, inclinacaoDosPolos: ROLL_DOS_POLOS,
  lenteDoFim: LENTE_DO_FIM,
  // a lente com que o TAKE entrega o filme ao dolly sai da mesma lei
  // da lente ancorada, no raio do pouso: digitá-la à mão faria a
  // emenda saltar no dia em que qualquer um dos dois raios mudasse
  lenteDoPouso: lenteAncorada(RAIO_DO_POUSO),
};
