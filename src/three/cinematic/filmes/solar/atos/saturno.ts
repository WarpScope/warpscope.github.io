// O ATO III DO FILME SOLAR — Saturno, os anéis, Encélado, Titã, Jápeto e
// Hipérion. Pontos e números nomeados de `roteiros/solar/saturno.json`.
import * as THREE from 'three';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../../../lib/atlas/iauOrientation';
import { JD2_SOLAR_TDB } from '../pinos';
import {
  CIMA_DA_ECLIPTICA, ENCELADO, E_SATURNO, F_SATURNO, HIPERION, JAPETO, JUPITER, POLO_DE_SATURNO, R_ENCELADO, R_HIPERION,
  R_JAPETO, R_SATURNO, R_TITA, SATURNO, SOL, TITA, ate, emSaturno, girar, naSuperficie, perpendicular, rad, versor,
} from './geometria';

// ================= ATO III — SATURNO =================
// Referencial dos anéis (`POLO_DE_SATURNO`, `E_SATURNO`, `F_SATURNO`,
// `emSaturno`): em `geometria.ts`, comum com o ato V de "luz".
/** o mesmo, por distância, azimute e elevação (negativa = face sul, acesa) */
const vistaDeSaturno = (d: number, azGraus: number, elevGraus: number) =>
  emSaturno(d * Math.cos(rad(elevGraus)), azGraus, d * Math.sin(rad(elevGraus)));
const azimute = (p: THREE.Vector3) => {
  const v = p.clone().sub(SATURNO);
  return THREE.MathUtils.radToDeg(Math.atan2(v.dot(F_SATURNO), v.dot(E_SATURNO)));
};
const AZ_CHEGADA = azimute(JUPITER);
const AZ_ENCELADO = azimute(ENCELADO);
/** o sentido em que o rasante gira: do lado de Júpiter para o de Encélado */
const GIRO = Math.sign(((AZ_ENCELADO - AZ_CHEGADA + 540) % 360) - 180);
const az = (graus: number) => AZ_CHEGADA + GIRO * graus;
/** o raio do anel desenhado (até o F), em raios de Saturno */
export const RAIO_DOS_ANEIS = 2.326;
/** o único cruzamento do plano dentro do anel: a travessia da camada, no anel A */
export const RAIO_DO_CRUZAMENTO = 2.13;
const CHEGADA_A_SATURNO = emSaturno(14, az(0), -14 * Math.sin(rad(2)));
const SOBRE_O_ANEL_A = emSaturno(2.25, az(60), -0.04);
/** A TRAVESSIA DA CAMADA (14/11, pedido do dono: "o anel deve ter alguma
 *  espessura"). A camada do A tem ~8 m e pedaços de centímetros a 20 m,
 *  parados no instante do filme: é a câmera que chega perto e devagar.
 *  Ela anda numa reta pelo ponto `travessia`, subindo `subida` graus
 *  sobre o plano, da face acesa (sul) para a norte, com o rumo `rumo`
 *  graus para dentro a partir do sentido do giro: de lado para Saturno,
 *  para os pedaços passarem com paralaxe. Perto do plano a distância ao
 *  ponto cai (e depois sobe) por razão constante — um fator e a cada
 *  `tau` s —, e no `miolo` (km pelo caminho, de cada lado) a velocidade
 *  fica constante, `miolo`/`tau`. O rasante entrega a `entrada` km do
 *  plano e a travessia termina a `saida` km do outro lado. As durações
 *  do rasante e da subida são escolha; a da travessia e os pesos dos
 *  ritmos saem das contas abaixo, para as duas juntas passarem com a
 *  mesma velocidade. O ponto fica `desvio` km para dentro do raio
 *  declarado: ali o caminho passa a mais de 2,5 m da superfície de todo
 *  pedaço de 60 cm ou mais do sorteio (conferido contra `lugarDaPedra`
 *  com o relógio parado, contando como presentes todos os sorteados;
 *  no raio redondo um pedaço de 1 m passava a 30 cm da lente). */
const TRAVESSIA = {
  az: 67.6, rumo: 22, subida: 45, entrada: 2, miolo: 0.012, tau: 2, saida: 0.03, desvio: -0.01,
  rasante: 6, cruzamento: 6.1,
};
const KM_EM_RAIOS = 1 / BODY_AXES.saturn[0]!;
const PONTO_DA_TRAVESSIA = emSaturno(RAIO_DO_CRUZAMENTO + TRAVESSIA.desvio * KM_EM_RAIOS, az(TRAVESSIA.az), 0);
const RUMO_DA_TRAVESSIA = girar(
  girar(E_SATURNO, F_SATURNO, az(TRAVESSIA.az) + GIRO * 90),
  girar(E_SATURNO, F_SATURNO, az(TRAVESSIA.az)).negate(),
  TRAVESSIA.rumo
).multiplyScalar(Math.cos(rad(TRAVESSIA.subida))).addScaledVector(POLO_DE_SATURNO, Math.sin(rad(TRAVESSIA.subida)));
/** o ponto a `km` do ponto da travessia pelo caminho: antes dele (face sul) se positivo, depois se negativo */
const naTravessia = (km: number) =>
  PONTO_DA_TRAVESSIA.clone().addScaledVector(RUMO_DA_TRAVESSIA, -km * KM_EM_RAIOS * R_SATURNO);
const kmAteATravessia = (p: THREE.Vector3) => p.distanceTo(PONTO_DA_TRAVESSIA) / (KM_EM_RAIOS * R_SATURNO);
const ENTRADA_NO_CAMINHO = TRAVESSIA.entrada / Math.sin(rad(TRAVESSIA.subida));
const SAIDA_NO_CAMINHO = TRAVESSIA.saida / Math.sin(rad(TRAVESSIA.subida));
const ENTRADA_NO_ANEL = naTravessia(ENTRADA_NO_CAMINHO);
const SAIDA_DO_ANEL = naTravessia(-SAIDA_NO_CAMINHO);
/** o horizonte do anel DEITADO no quadro, com o anel em cima e Saturno
 *  embaixo: o roll que leva o "cima" do filme (a eclíptica) ao polo de
 *  Saturno visto da travessia — a conta do `lookAt` da câmera do rig */
function rollAtePolo(de: THREE.Vector3, para: THREE.Vector3): number {
  const z = de.clone().sub(para).normalize();
  const x = new THREE.Vector3().crossVectors(CIMA_DA_ECLIPTICA, z).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  return Math.atan2(-POLO_DE_SATURNO.dot(x), POLO_DE_SATURNO.dot(y));
}
const SUBIDA = emSaturno(2.8, az(100), 0.6);
/** AS CONTAS DAS JUNTAS, em fatores e por segundo (ln da distância ao
 *  ponto da travessia). O rasante parte parado (`quadratic`) e chega à
 *  entrada a `taxaNaEntrada`; a freada da travessia parte dessa taxa e
 *  cai a 1/`tau` na borda do miolo (`linear` + `easeOut`, o peso do
 *  linear é a taxa final); o miolo e a saída andam a 1/`tau`; a subida
 *  parte a 1/`tau` (`settle` + `glide`) e pousa parada na subida, onde
 *  Encélado começa. */
const FATORES_DO_RASANTE = Math.log(kmAteATravessia(SOBRE_O_ANEL_A) / ENTRADA_NO_CAMINHO);
const TAXA_NA_ENTRADA = (2 * FATORES_DO_RASANTE) / TRAVESSIA.rasante;
const FATORES_DA_FREADA = Math.log(ENTRADA_NO_CAMINHO / TRAVESSIA.miolo);
const DURACAO_DA_FREADA = (3 * FATORES_DA_FREADA) / (TAXA_NA_ENTRADA + 2 / TRAVESSIA.tau);
const PESO_DA_FREADA = DURACAO_DA_FREADA / (TRAVESSIA.tau * FATORES_DA_FREADA);
const DURACAO_DA_SAIDA = TRAVESSIA.tau * Math.log(SAIDA_NO_CAMINHO / TRAVESSIA.miolo);
const DURACAO_DA_TRAVESSIA = DURACAO_DA_FREADA + 2 * TRAVESSIA.tau + DURACAO_DA_SAIDA;
const FATORES_DA_SUBIDA = Math.log(kmAteATravessia(SUBIDA) / SAIDA_NO_CAMINHO);
const PESO_DA_ARRANCADA = TRAVESSIA.cruzamento / (TRAVESSIA.tau * FATORES_DA_SUBIDA * 2.2);
/** Encélado pelo lado do DIA: a câmera vem da subida (Encélado a ~60° de
 *  fase), cruza a linha do Sol e no joelho o vê a 30° de fase, 12° ao sul
 *  do equador (o polo sul e os jatos no limbo, acesos de lado); depois do
 *  joelho segue girando para o lado da noite (fase 115°) */
const SOL_EM_ENCELADO = ate(ENCELADO, SOL);
const LADO_DA_SUBIDA = perpendicular(ate(ENCELADO, SUBIDA), SOL_EM_ENCELADO);
/** a direção a `fase` graus do Sol, do lado oposto ao da subida, `sul` graus abaixo do equador */
const naNoiteDeEncelado = (fase: number, sul: number) => versor(
  girar(SOL_EM_ENCELADO, LADO_DA_SUBIDA, -fase).addScaledVector(POLO_DE_SATURNO, -Math.tan(rad(sul)))
);
const JOELHO_DE_ENCELADO = naNoiteDeEncelado(30, 12);
const DEPOIS_DE_ENCELADO = ENCELADO.clone().addScaledVector(naNoiteDeEncelado(115, 10), 14 * R_ENCELADO);
/** o acento traseiro: recuando até a fase 165° e só até 25 raios (a 40 a
 *  lua saía com ~16 px de raio), o crescente com as plumas em contraluz,
 *  ~26 px de raio, e o Sol a ~15° dele, no quadro (a foto da Cassini) */
const SAIDA_DE_ENCELADO = ENCELADO.clone().addScaledVector(naNoiteDeEncelado(165, 6), 25 * R_ENCELADO);
/** TITÃ (cena 17). Em JD2 Titã está a 165,2° do ponto subsolar de
 *  Saturno — atrás do planeta para quem vem do Sol, mas fora da sombra
 *  (a 14,8° do eixo dela, que a 19,7 raios tem 2,9° de meia-abertura).
 *  Visto de Titã, o Sol fica a ~5° da saída de Encélado: a câmera que
 *  vem do planeta chega pelo lado do dia, com o Sol às costas. No joelho
 *  a fase é `fase`, girada para o lado de Jápeto (para onde ela sai) */
const RASPAO_DE_TITA = { fase: 30, raio: 2.6, saida: 40 };
const SOL_EM_TITA = ate(TITA, SOL);
const JOELHO_DE_TITA = girar(SOL_EM_TITA, perpendicular(ate(TITA, JAPETO), SOL_EM_TITA), RASPAO_DE_TITA.fase);
const SAIDA_DE_TITA = TITA.clone().addScaledVector(ate(TITA, JAPETO), RASPAO_DE_TITA.saida * R_TITA);
/** JÁPETO (cena 18). Em JD2 o Sol está sobre 9,2°S, 244,7°L do mapa —
 *  no meio da face escura (Cassini Regio, que no mapa do motor vai de
 *  127°L a 18°L passando por 250°L, entre ~45°S e ~55°N): a face clara
 *  acesa são as calotas e a borda leste. A crista do relevo desenhado
 *  (relevo-japeto.mjs, até 20 km) corre no equador de 114°L a 307°L,
 *  quase toda do lado do dia (o terminador cruza o equador em 154,7°L e
 *  334,7°L), mas com o Sol quase a pino. O joelho fica sobre 45°S,
 *  255°L, a fase 37°: a face escura acesa em cima e a calota clara do
 *  sul embaixo, com a fronteira entre elas (~67°S) no meio do disco */
const RASPAO_DE_JAPETO = { lat: -45, lon: 255, raio: 2.2, saida: 40 };
const JOELHO_DE_JAPETO = versor(
  naSuperficie(IAU_ORIENTATIONS.iapetus, JD2_SOLAR_TDB)(RASPAO_DE_JAPETO.lat, RASPAO_DE_JAPETO.lon)
);
const SAIDA_DE_JAPETO = JAPETO.clone().addScaledVector(ate(JAPETO, HIPERION), RASPAO_DE_JAPETO.saida * R_JAPETO);
/** o cartão-postal: pela face acesa (sul), do lado do Sol em que Hipérion
 *  está, perto do Sol (fase 35–60°): o anel aberto 22–24° à câmera, a
 *  sombra do planeta no anel ao lado do globo, sem engolir o anel */
const LADO_DO_POSTAL = Math.sign(azimute(HIPERION)) || 1;
const POSTAL_1 = vistaDeSaturno(10, LADO_DO_POSTAL * 35, -22);
export const POSTAL_2 = vistaDeSaturno(10.5, LADO_DO_POSTAL * 60, -24);
/** Hipérion de passagem pelo lado do Sol (fase 45°, acesa). O joelho fica
 *  no meio entre o lado de onde a câmera vem (a saída de Jápeto, 91° de
 *  fase) e o lado para onde ela vai (o postal, 160°), girando em torno
 *  da direção do Sol: a câmera vira 80° até o joelho e 127° depois dele.
 *  Girado para o lado da saída de Encélado (a entrada antiga), a virada
 *  da chegada era de 135° e na gravação a lua sumia do quadro no chicote */
const SOL_EM_HIPERION = ate(HIPERION, SOL);
const JOELHO_DE_HIPERION = girar(SOL_EM_HIPERION, versor(
  perpendicular(ate(HIPERION, SAIDA_DE_JAPETO), SOL_EM_HIPERION)
    .add(perpendicular(ate(HIPERION, POSTAL_1), SOL_EM_HIPERION))
), 45);

/** os pontos nomeados do ato III, em pc */
export const PONTOS_SATURNO: Readonly<Record<string, THREE.Vector3>> = {
  chegadaASaturno: CHEGADA_A_SATURNO, sobreOAnelA: SOBRE_O_ANEL_A,
  travessia: PONTO_DA_TRAVESSIA, entradaNoAnel: ENTRADA_NO_ANEL,
  mioloSul: naTravessia(TRAVESSIA.miolo), mioloNorte: naTravessia(-TRAVESSIA.miolo),
  saidaDoAnel: SAIDA_DO_ANEL, subida: SUBIDA,
  joelhoDeEncelado: JOELHO_DE_ENCELADO, depoisDeEncelado: DEPOIS_DE_ENCELADO,
  saidaDeEncelado: SAIDA_DE_ENCELADO, joelhoDeTita: JOELHO_DE_TITA, saidaDeTita: SAIDA_DE_TITA,
  joelhoDeJapeto: JOELHO_DE_JAPETO, saidaDeJapeto: SAIDA_DE_JAPETO,
  joelhoDeHiperion: JOELHO_DE_HIPERION,
  postal1: POSTAL_1, postal2: POSTAL_2,
  postalDe: ate(SATURNO, POSTAL_1), postalPara: ate(SATURNO, POSTAL_2),
};

/** os números nomeados do ato III: distâncias em pc */
export const NUMEROS_SATURNO: Readonly<Record<string, number>> = {
  raspaoDeEncelado: 3.5 * R_ENCELADO, raspaoDeTita: RASPAO_DE_TITA.raio * R_TITA,
  raspaoDeJapeto: RASPAO_DE_JAPETO.raio * R_JAPETO, raspaoDeHiperion: 3 * R_HIPERION,
  raioDoPostalDe: POSTAL_1.distanceTo(SATURNO), raioDoPostalPara: POSTAL_2.distanceTo(SATURNO),
  /** em radianos */
  inclinacaoNoAnel: rollAtePolo(PONTO_DA_TRAVESSIA, SATURNO),
  /** a travessia da camada: durações em s, frações do relógio e pesos dos ritmos */
  duracaoDoRasante: TRAVESSIA.rasante, duracaoDaTravessia: DURACAO_DA_TRAVESSIA,
  duracaoDoCruzamento: TRAVESSIA.cruzamento,
  fimDaFreada: DURACAO_DA_FREADA / DURACAO_DA_TRAVESSIA,
  fimDoMiolo: (DURACAO_DA_FREADA + 2 * TRAVESSIA.tau) / DURACAO_DA_TRAVESSIA,
  pesoDaFreada: PESO_DA_FREADA, restoDaFreada: 1 - PESO_DA_FREADA,
  pesoDaArrancada: PESO_DA_ARRANCADA, restoDaArrancada: 1 - PESO_DA_ARRANCADA,
};
