// "A VIDA DAS ESTRELAS", CENAS I, II e V — BETELGEUSE E O SOL (roteiro V6 do
// Astra, 01/01/2027). O filme abre colado em Betelgeuse e recua até ela caber
// no quadro; compara-a com o Sol; e, depois do nascimento das estrelas, volta à
// mesma vista para responder por que ela morre tão cedo. Pontos e números de
// `roteiros/estelar/vida-abertura.json` e `vida-pressao.json`; os lugares na
// imagem e os tamanhos são os do roteiro. O Sol inteiro (03) é o de
// `vidaSirius.ts`.
import * as THREE from 'three';
import { galacticaParaEquatorial } from '../../../../../lib/atlas/frameGalactico';
import { POLO_DA_GALAXIA, R_SOL, SOL, enquadrar, naBorda, peloLadoCurto, perpendicular, rad, raiosPara } from '../../solar/atos/geometria';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { R_BETELGEUSE } from './betelgeuse';

const DEITADO = 16 / 9;
const EM_PE = 390 / 844;
const BETELGEUSE = ESTRELAS_DO_FILME.Betelgeuse;
/** uma direção do céu por longitude e latitude galácticas, em graus */
export const galactica = (l: number, b: number) => new THREE.Vector3(
  ...galacticaParaEquatorial([Math.cos(rad(b)) * Math.cos(rad(l)), Math.cos(rad(b)) * Math.sin(rad(l)), Math.sin(rad(b))])
).normalize();

/** Betelgeuse inteira ou de frente: a câmera a `raios` dela, olhando para `olhar`, e o centro dela em (x, y) */
const deFrente = (olhar: THREE.Vector3, raios: number, emPe: boolean, lente: number, x: number, y: number) => enquadrar(
  BETELGEUSE.clone().addScaledVector(olhar, -raios * R_BETELGEUSE), lente, emPe ? EM_PE : DEITADO,
  [olhar, x, y], POLO_DA_GALAXIA, raios * R_BETELGEUSE, POLO_DA_GALAXIA
);

// ================= 01 — UM ÚNICO RECUO; 07 — MAIS COMBUSTÍVEL =================
export const LENTE_DO_RECUO = { deitado: 50, emPe: 68 };
/** as estrelas azuis de Órion à direita dela, longe da legenda */
const OLHAR = galactica(260, -35);
/** em raios: o plasma enche o quadro; ela inteira; mais perto, na volta */
const PERTO = 1.26;
const INTEIRA = raiosPara(0.58, LENTE_DO_RECUO.deitado);
const DE_VOLTA = raiosPara(0.76, LENTE_DO_RECUO.deitado);
const recuo = (raios: number, emPe: boolean, x: number, y: number) =>
  deFrente(OLHAR, raios, emPe, emPe ? LENTE_DO_RECUO.emPe : LENTE_DO_RECUO.deitado, x, y);
/** deitado, a borda da esquerda entra primeiro; em pé, a do alto */
const RECUO_DE = recuo(PERTO, false, 58, 44);
const RECUO_PARA = recuo(INTEIRA, false, 43, 44);
const RECUO_EM_PE_DE = recuo(PERTO, true, 50, 72);
const RECUO_EM_PE_PARA = recuo(INTEIRA, true, 50, 40);
const VOLTA_PARA = recuo(DE_VOLTA, false, 48, 43);
const VOLTA_EM_PE_PARA = recuo(DE_VOLTA, true, 50, 40);
const aRaios = (raios: number) => BETELGEUSE.clone().addScaledVector(OLHAR, -raios * R_BETELGEUSE);

// ================= 08 — A PRESSÃO =================
export const LENTE_DA_PRESSAO = { deitado: 32, emPe: 48 };
const ALTURA_DA_PRESSAO = 1.6;
// ================= 09 — A MEDIDA =================
export const LENTE_DA_MEDIDA = { deitado: 42, emPe: 55 };
/** o lado da grande célula quente, contra o céu mais escuro */
const OLHAR_DA_MEDIDA = galactica(80, -35);
const MEDIDA = raiosPara(0.53, LENTE_DA_MEDIDA.deitado);
const MEDIDA_DEITADO = deFrente(OLHAR_DA_MEDIDA, MEDIDA, false, LENTE_DA_MEDIDA.deitado, 50, 42);
const MEDIDA_EM_PE = deFrente(OLHAR_DA_MEDIDA, MEDIDA, true, LENTE_DA_MEDIDA.emPe, 50, 39);

// ================= 02 — A BORDA DO SOL =================
export const LENTE_DA_BORDA = { deitado: 22, emPe: 35 };
const ALTURA_DA_BORDA = 1.4;

/**
 * UM PASSEIO AO LONGO DA BORDA: a câmera a `raios` do centro anda de lado,
 * olhando sempre para a borda no azimute `az` (graus, do norte galáctico); o que
 * está perto desliza mais que a borda. `graus` conta de `meio`, o ponto do corpo
 * debaixo dela.
 */
function passeio(centro: THREE.Vector3, raio: number, raios: number, meio: THREE.Vector3, az: number) {
  const frente = perpendicular(POLO_DA_GALAXIA, meio).applyAxisAngle(meio, rad(az));
  const sob = (graus: number) => meio.clone().applyAxisAngle(frente, rad(graus));
  const quadro = (graus: number, emPe: boolean, lente: number, x: number, y: number, giro: number) => {
    const u = sob(graus);
    const borda = naBorda(u, frente, raios);
    return enquadrar(
      centro.clone().addScaledVector(u, raios * raio), lente, emPe ? EM_PE : DEITADO, [borda, x, y],
      perpendicular(u, borda).applyAxisAngle(borda, rad(giro)), Math.sqrt(raios ** 2 - 1) * raio, POLO_DA_GALAXIA
    );
  };
  return { sob, quadro };
}

/** do laranja para as células quase brancas */
const PRESSAO = passeio(BETELGEUSE, R_BETELGEUSE, ALTURA_DA_PRESSAO, galactica(260, 35), 90);
const ARCO_DA_PRESSAO = [20, 0] as const;
const PRESSAO_DE = PRESSAO.quadro(ARCO_DA_PRESSAO[0], false, LENTE_DA_PRESSAO.deitado, 47, 37, 7.7);
const PRESSAO_PARA = PRESSAO.quadro(ARCO_DA_PRESSAO[1], false, LENTE_DA_PRESSAO.deitado, 47, 37, 7.7);
const PRESSAO_EM_PE_DE = PRESSAO.quadro(ARCO_DA_PRESSAO[0], true, LENTE_DA_PRESSAO.emPe, 50, 28, 7.7);
const PRESSAO_EM_PE_PARA = PRESSAO.quadro(ARCO_DA_PRESSAO[1], true, LENTE_DA_PRESSAO.emPe, 50, 28, 7.7);

/** um arco de plasma da data do filme atravessa o quadro */
const BORDA = passeio(SOL, R_SOL, ALTURA_DA_BORDA, galactica(90, -10), 110);
const ARCO_DA_BORDA = [-6, 6] as const;
const BORDA_DE = BORDA.quadro(ARCO_DA_BORDA[0], false, LENTE_DA_BORDA.deitado, 50, 57, 0);
const BORDA_PARA = BORDA.quadro(ARCO_DA_BORDA[1], false, LENTE_DA_BORDA.deitado, 50, 47, 0);
const BORDA_EM_PE_DE = BORDA.quadro(ARCO_DA_BORDA[0], true, LENTE_DA_BORDA.emPe, 50, 49, -20);
const BORDA_EM_PE_PARA = BORDA.quadro(ARCO_DA_BORDA[1], true, LENTE_DA_BORDA.emPe, 50, 49, -20);

/** os pontos nomeados das cenas, em pc */
export const PONTOS_VIDA_BETELGEUSE: Readonly<Record<string, THREE.Vector3>> = {
  vidaRecuoDe: aRaios(PERTO), vidaRecuoPara: aRaios(INTEIRA), vidaVoltaPara: aRaios(DE_VOLTA),
  vidaRecuoMiraDe: RECUO_DE.mira, vidaRecuoMiraPara: RECUO_PARA.mira, vidaVoltaMiraPara: VOLTA_PARA.mira,
  vidaRecuoMiraEmPeDe: RECUO_EM_PE_DE.mira, vidaRecuoMiraEmPePara: RECUO_EM_PE_PARA.mira, vidaVoltaMiraEmPePara: VOLTA_EM_PE_PARA.mira,
  vidaPressaoDe: PRESSAO.sob(ARCO_DA_PRESSAO[0]), vidaPressaoPara: PRESSAO.sob(ARCO_DA_PRESSAO[1]),
  vidaPressaoMiraDe: PRESSAO_DE.mira, vidaPressaoMiraPara: PRESSAO_PARA.mira,
  vidaPressaoMiraEmPeDe: PRESSAO_EM_PE_DE.mira, vidaPressaoMiraEmPePara: PRESSAO_EM_PE_PARA.mira,
  vidaMedida: BETELGEUSE.clone().addScaledVector(OLHAR_DA_MEDIDA, -MEDIDA * R_BETELGEUSE),
  vidaMedidaMira: MEDIDA_DEITADO.mira, vidaMedidaMiraEmPe: MEDIDA_EM_PE.mira,
  vidaBordaDe: BORDA.sob(ARCO_DA_BORDA[0]), vidaBordaPara: BORDA.sob(ARCO_DA_BORDA[1]),
  vidaBordaMiraDe: BORDA_DE.mira, vidaBordaMiraPara: BORDA_PARA.mira,
  vidaBordaMiraEmPeDe: BORDA_EM_PE_DE.mira, vidaBordaMiraEmPePara: BORDA_EM_PE_PARA.mira,
};

/** os números nomeados das cenas: distâncias em pc, inclinações em rad, lentes em graus */
export const NUMEROS_VIDA_BETELGEUSE: Readonly<Record<string, number>> = {
  vidaRecuoLente: LENTE_DO_RECUO.deitado, vidaRecuoLenteEmPe: LENTE_DO_RECUO.emPe,
  vidaRecuoInclinacaoDe: RECUO_DE.inclinacao, vidaRecuoInclinacaoPara: peloLadoCurto(RECUO_DE.inclinacao, RECUO_PARA.inclinacao),
  vidaRecuoInclinacaoEmPeDe: RECUO_EM_PE_DE.inclinacao, vidaRecuoInclinacaoEmPePara: peloLadoCurto(RECUO_EM_PE_DE.inclinacao, RECUO_EM_PE_PARA.inclinacao),
  vidaVoltaInclinacaoDe: RECUO_PARA.inclinacao, vidaVoltaInclinacaoPara: peloLadoCurto(RECUO_PARA.inclinacao, VOLTA_PARA.inclinacao),
  vidaVoltaInclinacaoEmPe: VOLTA_EM_PE_PARA.inclinacao,
  vidaPressaoRaio: ALTURA_DA_PRESSAO * R_BETELGEUSE,
  vidaPressaoLente: LENTE_DA_PRESSAO.deitado, vidaPressaoLenteEmPe: LENTE_DA_PRESSAO.emPe,
  vidaPressaoInclinacaoDe: PRESSAO_DE.inclinacao, vidaPressaoInclinacaoPara: peloLadoCurto(PRESSAO_DE.inclinacao, PRESSAO_PARA.inclinacao),
  vidaPressaoInclinacaoEmPeDe: PRESSAO_EM_PE_DE.inclinacao,
  vidaPressaoInclinacaoEmPePara: peloLadoCurto(PRESSAO_EM_PE_DE.inclinacao, PRESSAO_EM_PE_PARA.inclinacao),
  vidaMedidaLente: LENTE_DA_MEDIDA.deitado, vidaMedidaLenteEmPe: LENTE_DA_MEDIDA.emPe,
  vidaMedidaInclinacao: MEDIDA_DEITADO.inclinacao, vidaMedidaInclinacaoEmPe: MEDIDA_EM_PE.inclinacao,
  vidaBordaRaio: ALTURA_DA_BORDA * R_SOL,
  vidaBordaLente: LENTE_DA_BORDA.deitado, vidaBordaLenteEmPe: LENTE_DA_BORDA.emPe,
  vidaBordaInclinacaoDe: BORDA_DE.inclinacao, vidaBordaInclinacaoPara: peloLadoCurto(BORDA_DE.inclinacao, BORDA_PARA.inclinacao),
  vidaBordaInclinacaoEmPeDe: BORDA_EM_PE_DE.inclinacao,
  vidaBordaInclinacaoEmPePara: peloLadoCurto(BORDA_EM_PE_DE.inclinacao, BORDA_EM_PE_PARA.inclinacao),
};
