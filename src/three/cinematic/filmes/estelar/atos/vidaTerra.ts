// "A VIDA DAS ESTRELAS", CENA VI — O QUE ACONTECE COM A TERRA (roteiro V6 do
// Astra, 01/01/2027). Aldebaran, que já foi parecida com o Sol; num corte, o
// mar de hoje com o reflexo do Sol, que no fim do plano chega ao lugar da
// imagem onde Sírius A aparece. Pontos e números de
// `roteiros/estelar/vida-terra.json`.
import * as THREE from 'three';
import { estrelaVisitavelPorNome, raioDaEstrelaPc } from '../../../../../lib/atlas/estrelasVisitaveis';
import { IAU_ORIENTATIONS } from '../../../../../lib/atlas/iauOrientation';
import { JD_DO_FILME_TDB, TERRA_PC } from '../../galactico/atos/volta';
import {
  POLO_DA_GALAXIA, R_TERRA, brilhoNoMar, cameraDoBrilho, enquadrar, naSuperficie, peloLadoCurto, perpendicular, rad, raiosPara, versor,
} from '../../solar/atos/geometria';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { galactica } from './vidaBetelgeuse';

const DEITADO = 16 / 9;
const EM_PE = 390 / 844;

// ================= 10 — ALDEBARAN =================
export const LENTE_DE_ALDEBARAN = { deitado: 40, emPe: 56 };
const ALDEBARAN = ESTRELAS_DO_FILME.Aldebaran;
const RAIO = raioDaEstrelaPc(estrelaVisitavelPorNome('Aldebaran')!);
const DISTANCIA = raiosPara(0.6, LENTE_DE_ALDEBARAN.deitado) * RAIO;
/** a câmera olha o sul da Via Láctea, com a faixa de pé, à direita da estrela */
const FAIXA = { longitude: 50, aoLado: 27 };
const DE_PE = galactica(FAIXA.longitude + 90, 0);
const OLHAR = galactica(FAIXA.longitude, -FAIXA.aoLado);
/** o arco em volta da estrela, em graus */
const ARCO = 12;
const emVolta = (graus: number) => OLHAR.clone().negate().applyAxisAngle(DE_PE, rad(graus));
const ALDEBARAN_DE = emVolta(-ARCO / 2);
const ALDEBARAN_PARA = emVolta(ARCO / 2);
const aldebaranNoQuadro = (rumo: THREE.Vector3, emPe: boolean, x: number, y: number) => enquadrar(
  ALDEBARAN.clone().addScaledVector(rumo, DISTANCIA), emPe ? LENTE_DE_ALDEBARAN.emPe : LENTE_DE_ALDEBARAN.deitado,
  emPe ? EM_PE : DEITADO, [rumo.clone().negate(), x, y], DE_PE, DISTANCIA
);
const ALDEBARAN_MIRA_DE = aldebaranNoQuadro(ALDEBARAN_DE, false, 48, 43);
const ALDEBARAN_MIRA_PARA = aldebaranNoQuadro(ALDEBARAN_PARA, false, 38, 43);
const ALDEBARAN_EM_PE_DE = aldebaranNoQuadro(ALDEBARAN_DE, true, 50, 39);
const ALDEBARAN_EM_PE_PARA = aldebaranNoQuadro(ALDEBARAN_PARA, true, 50, 39);

// ================= 11 — O MAR DE HOJE =================
// O Atlântico Norte, limpo de nuvens na data do filme. A câmera está ao norte
// do reflexo, olhando para o sul, e anda para noroeste: o Sol desce de 30° para
// 27° e o reflexo clareia até a última fala. Mais alto que isso o mar devolve
// pouca luz; mais baixo, o branco estoura e perde a forma.
export const LENTE_DO_MAR = { deitado: 34, emPe: 50 };
/** onde o reflexo começa e acaba no mapa (latitude, longitude leste) */
export const REFLEXO = { de: [34.5, -41], para: [39.5, -51] } as const;
export const ALTURA_KM = 1300;
const SOL_NA_TERRA = TERRA_PC.clone().negate().normalize();
const R_ORBITA = R_TERRA * (1 + ALTURA_KM / 6378.1366);
const noMapa = naSuperficie(IAU_ORIENTATIONS.earth, JD_DO_FILME_TDB);
const cameraSobre = ([lat, lon]: readonly [number, number]) => cameraDoBrilho(noMapa(lat, lon), SOL_NA_TERRA, R_ORBITA);
const MAR_DE = cameraSobre(REFLEXO.de);
const MAR_PARA = cameraSobre(REFLEXO.para);
/** o horizonte nivelado deitado; em pé, um pouco oblíquo */
const OBLIQUO = 5;
const reflexoNoQuadro = (c: THREE.Vector3, emPe: boolean, x: number, y: number) => {
  const reflexo = brilhoNoMar(c, SOL_NA_TERRA).multiplyScalar(R_TERRA).sub(c);
  const alcance = reflexo.length();
  const rumo = reflexo.normalize();
  return enquadrar(
    TERRA_PC.clone().add(c), emPe ? LENTE_DO_MAR.emPe : LENTE_DO_MAR.deitado, emPe ? EM_PE : DEITADO,
    [rumo, x, y], perpendicular(versor(c), rumo).applyAxisAngle(rumo, emPe ? rad(OBLIQUO) : 0), alcance, POLO_DA_GALAXIA
  );
};
const MAR_MIRA_DE = reflexoNoQuadro(MAR_DE, false, 44, 43);
const MAR_MIRA_PARA = reflexoNoQuadro(MAR_PARA, false, 38, 42);
const MAR_EM_PE_DE = reflexoNoQuadro(MAR_DE, true, 50, 40);
const MAR_EM_PE_PARA = reflexoNoQuadro(MAR_PARA, true, 50, 23);

/** os pontos nomeados da cena, em pc */
export const PONTOS_VIDA_TERRA: Readonly<Record<string, THREE.Vector3>> = {
  vidaAldebaranDe: ALDEBARAN_DE, vidaAldebaranPara: ALDEBARAN_PARA,
  vidaAldebaranMiraDe: ALDEBARAN_MIRA_DE.mira, vidaAldebaranMiraPara: ALDEBARAN_MIRA_PARA.mira,
  vidaAldebaranMiraEmPe: ALDEBARAN_EM_PE_DE.mira,
  vidaTerra: TERRA_PC,
  vidaMarDe: versor(MAR_DE), vidaMarPara: versor(MAR_PARA),
  vidaMarMiraDe: MAR_MIRA_DE.mira, vidaMarMiraPara: MAR_MIRA_PARA.mira,
  vidaMarMiraEmPeDe: MAR_EM_PE_DE.mira, vidaMarMiraEmPePara: MAR_EM_PE_PARA.mira,
};

/** os números nomeados da cena: distâncias em pc, inclinações em rad, lentes em graus */
export const NUMEROS_VIDA_TERRA: Readonly<Record<string, number>> = {
  vidaAldebaranDistancia: DISTANCIA,
  vidaAldebaranLente: LENTE_DE_ALDEBARAN.deitado, vidaAldebaranLenteEmPe: LENTE_DE_ALDEBARAN.emPe,
  vidaAldebaranInclinacaoDe: ALDEBARAN_MIRA_DE.inclinacao,
  vidaAldebaranInclinacaoPara: peloLadoCurto(ALDEBARAN_MIRA_DE.inclinacao, ALDEBARAN_MIRA_PARA.inclinacao),
  vidaAldebaranInclinacaoEmPeDe: ALDEBARAN_EM_PE_DE.inclinacao,
  vidaAldebaranInclinacaoEmPePara: peloLadoCurto(ALDEBARAN_EM_PE_DE.inclinacao, ALDEBARAN_EM_PE_PARA.inclinacao),
  vidaMarRaio: R_ORBITA,
  vidaMarLente: LENTE_DO_MAR.deitado, vidaMarLenteEmPe: LENTE_DO_MAR.emPe,
  vidaMarInclinacaoDe: MAR_MIRA_DE.inclinacao,
  vidaMarInclinacaoPara: peloLadoCurto(MAR_MIRA_DE.inclinacao, MAR_MIRA_PARA.inclinacao),
  vidaMarInclinacaoEmPeDe: MAR_EM_PE_DE.inclinacao,
  vidaMarInclinacaoEmPePara: peloLadoCurto(MAR_EM_PE_DE.inclinacao, MAR_EM_PE_PARA.inclinacao),
};
