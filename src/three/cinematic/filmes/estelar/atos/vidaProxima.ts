// "A VIDA DAS ESTRELAS", CENA X — A QUE FICA: Próxima Centauri (roteiro V6 do
// Astra, 01/01/2027). Primeiro de perto, com uma mancha andando para a borda;
// depois inteira, com Alfa Centauri ao lado, até o fim do filme. Pontos e
// números de `roteiros/estelar/vida-proxima.json`; os lugares na imagem e os
// tamanhos são os do roteiro.
import * as THREE from 'three';
import { estrelaVisitavelPorNome, raioDaEstrelaPc } from '../../../../../lib/atlas/estrelasVisitaveis';
import { POLO_DA_GALAXIA, ate, enquadrar, peloLadoCurto, perpendicular, rad, raiosPara, versor } from '../../solar/atos/geometria';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { galactica } from './vidaBetelgeuse';

const DEITADO = 16 / 9;
const EM_PE = 390 / 844;
const PROXIMA = ESTRELAS_DO_FILME['Proxima Centauri'];
const ALFA_CENTAURI = ESTRELAS_DO_FILME['Rigil Kentaurus'];
const R_PROXIMA = raioDaEstrelaPc(estrelaVisitavelPorNome('Proxima Centauri')!);

// ================= 16 — A VIZINHA =================
export const LENTE_DA_VIZINHA = { deitado: 30, emPe: 47 };
const DE_PERTO = raiosPara(1.35, LENTE_DA_VIZINHA.deitado);
/** a grande mancha na data do filme, a partir do centro da estrela (medida por três fotos de lados diferentes) */
const MANCHA = galactica(85, -20);
/** a câmera passa ao sul dela e se afasta: a mancha vai para a borda, contra o céu escuro do norte galáctico */
const SUL = perpendicular(POLO_DA_GALAXIA, MANCHA).negate();
const AFASTAMENTO = [20, 38] as const;
const aoSul = (graus: number) => MANCHA.clone().multiplyScalar(Math.cos(rad(graus))).addScaledVector(SUL, Math.sin(rad(graus)));
/** o centro da estrela em (x, y) e a mancha no rumo de `mancha` */
const vizinha = (graus: number, emPe: boolean) => {
  const u = aoSul(graus);
  const pos = PROXIMA.clone().addScaledVector(u, DE_PERTO * R_PROXIMA);
  const aMancha = ate(pos, PROXIMA.clone().addScaledVector(MANCHA, R_PROXIMA));
  return emPe
    ? enquadrar(pos, LENTE_DA_VIZINHA.emPe, EM_PE, [versor(u).negate(), 50, 62], [aMancha, 50, 40], DE_PERTO * R_PROXIMA)
    : enquadrar(pos, LENTE_DA_VIZINHA.deitado, DEITADO, [versor(u).negate(), 42, 50], [aMancha, 58, 44], DE_PERTO * R_PROXIMA);
};
const VIZINHA_DE = vizinha(AFASTAMENTO[0], false);
const VIZINHA_PARA = vizinha(AFASTAMENTO[1], false);
const VIZINHA_EM_PE_DE = vizinha(AFASTAMENTO[0], true);
const VIZINHA_EM_PE_PARA = vizinha(AFASTAMENTO[1], true);

// ================= 17 — PERMANECER =================
export const LENTE_DO_FIM = { deitado: 38, emPe: 54 };
/** o lado calmo dela, com Alfa Centauri a 14°: sai de junto da borda enquanto a câmera recua */
const OLHAR_DO_FIM = galactica(12, 24);
const noFim = (fracao: number, emPe: boolean) => {
  const d = raiosPara(fracao, LENTE_DO_FIM.deitado) * R_PROXIMA;
  const pos = PROXIMA.clone().addScaledVector(OLHAR_DO_FIM, -d);
  const alfa = ate(pos, ALFA_CENTAURI);
  return {
    pos,
    ...(emPe
      ? enquadrar(pos, LENTE_DO_FIM.emPe, EM_PE, [OLHAR_DO_FIM, 50, 40], [alfa, 28, 16], d, POLO_DA_GALAXIA)
      : enquadrar(pos, LENTE_DO_FIM.deitado, DEITADO, [OLHAR_DO_FIM, 50, 43], [alfa, 70, 38], d, POLO_DA_GALAXIA)),
  };
};
const FIM_DE = noFim(0.58, false);
const FIM_PARA = noFim(0.42, false);
const FIM_EM_PE_DE = noFim(0.58, true);
const FIM_EM_PE_PARA = noFim(0.42, true);

/** os pontos nomeados da cena, em pc */
export const PONTOS_VIDA_PROXIMA: Readonly<Record<string, THREE.Vector3>> = {
  vidaVizinhaDe: aoSul(AFASTAMENTO[0]), vidaVizinhaPara: aoSul(AFASTAMENTO[1]),
  vidaVizinhaMiraDe: VIZINHA_DE.mira, vidaVizinhaMiraPara: VIZINHA_PARA.mira,
  vidaVizinhaMiraEmPeDe: VIZINHA_EM_PE_DE.mira, vidaVizinhaMiraEmPePara: VIZINHA_EM_PE_PARA.mira,
  vidaFimDe: FIM_DE.pos, vidaFimPara: FIM_PARA.pos,
  vidaFimMiraDe: FIM_DE.mira, vidaFimMiraPara: FIM_PARA.mira,
  vidaFimMiraEmPeDe: FIM_EM_PE_DE.mira, vidaFimMiraEmPePara: FIM_EM_PE_PARA.mira,
};

/** os números nomeados da cena: distâncias em pc, inclinações em rad, lentes em graus */
export const NUMEROS_VIDA_PROXIMA: Readonly<Record<string, number>> = {
  vidaVizinhaRaio: DE_PERTO * R_PROXIMA,
  vidaVizinhaLente: LENTE_DA_VIZINHA.deitado, vidaVizinhaLenteEmPe: LENTE_DA_VIZINHA.emPe,
  vidaVizinhaInclinacaoDe: VIZINHA_DE.inclinacao,
  vidaVizinhaInclinacaoPara: peloLadoCurto(VIZINHA_DE.inclinacao, VIZINHA_PARA.inclinacao),
  vidaVizinhaInclinacaoEmPeDe: VIZINHA_EM_PE_DE.inclinacao,
  vidaVizinhaInclinacaoEmPePara: peloLadoCurto(VIZINHA_EM_PE_DE.inclinacao, VIZINHA_EM_PE_PARA.inclinacao),
  vidaFimLente: LENTE_DO_FIM.deitado, vidaFimLenteEmPe: LENTE_DO_FIM.emPe,
  vidaFimInclinacao: FIM_PARA.inclinacao, vidaFimInclinacaoEmPe: FIM_EM_PE_PARA.inclinacao,
};
