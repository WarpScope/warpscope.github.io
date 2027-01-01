// "A VIDA DAS ESTRELAS", CENAS III e IV — ONDE NASCEM: a Nebulosa de Órion e as
// Plêiades (roteiro V6 do Astra, 01/01/2027). Pontos e números de
// `roteiros/estelar/vida-orion.json`; os lugares na imagem e os tamanhos são os
// do roteiro.
import * as THREE from 'three';
import { CENTRO_DE_ORION, REFERENCIAL_DE_ORION } from '../../../../world/nebulosaDeOrion';
import { POLO_DA_GALAXIA, ate, enquadrar, peloLadoCurto, perpendicular } from '../../solar/atos/geometria';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { local } from './orion';

const DEITADO = 16 / 9;
const EM_PE = 390 / 844;

// ================= 04 — ENTRAR NA NEBULOSA =================
// Pelo sul, por baixo da borda da tigela: dali a cavidade clara fica entre a
// escarpa da Barra, à esquerda, e a parede do oeste. A câmera avança em
// diagonal e sobe; a escarpa, que está perto, escorre para baixo. Não passa de
// ~3 pc da estrela: mais fundo o gás em volta vira névoa (`orion.ts`).
const CENTRO = new THREE.Vector3(...CENTRO_DE_ORION);
const NORTE = new THREE.Vector3(...REFERENCIAL_DE_ORION.norte);
export const LENTE_DE_ORION = { deitado: [62, 44], emPe: [74, 58] } as const;
const ORION_DE = local(0.2, -4, 4);
const ORION_PARA = local(1.1, -1.2, 2.6);
const naNebulosa = (pos: THREE.Vector3, emPe: boolean, lente: number, x: number, y: number) => {
  const olhar = ate(pos, CENTRO);
  return enquadrar(pos, lente, emPe ? EM_PE : DEITADO, [olhar, x, y], perpendicular(NORTE, olhar), pos.distanceTo(CENTRO), POLO_DA_GALAXIA);
};
const NEBULOSA_DE = naNebulosa(ORION_DE, false, LENTE_DE_ORION.deitado[0], 56, 42);
const NEBULOSA_PARA = naNebulosa(ORION_PARA, false, LENTE_DE_ORION.deitado[1], 50, 39);
const NEBULOSA_EM_PE_DE = naNebulosa(ORION_DE, true, LENTE_DE_ORION.emPe[0], 50, 39);
const NEBULOSA_EM_PE_PARA = naNebulosa(ORION_PARA, true, LENTE_DE_ORION.emPe[1], 50, 39);

// ================= 05 — AS PLÊIADES; 06 — ENTRE AS IRMÃS =================
// O referencial do aglomerado, com a origem em Alcione: x para a direita de
// quem olha do Sol, y para o norte, z para o fundo. Atlas e Alcione são o par
// que o corte aproxima.
const { Alcyone: ALCIONE, Atlas: ATLAS } = ESTRELAS_DO_FILME;
const FUNDO = ALCIONE.clone().normalize();
const ALTO = perpendicular(new THREE.Vector3(0, 0, 1), FUNDO);
const DIREITA = new THREE.Vector3().crossVectors(FUNDO, ALTO);
const noGrupo = (x: number, y: number, z: number) =>
  ALCIONE.clone().addScaledVector(DIREITA, x).addScaledVector(ALTO, y).addScaledVector(FUNDO, z);

export const LENTE_DAS_PLEIADES = { deitado: 36, emPe: 52 };
/** de frente, como se vê da Terra, com o grupo em metade da altura */
const PLEIADES = noGrupo(0.15, 0.1, -5.2);
const MEIO_DO_GRUPO = noGrupo(0.15, 0.1, 0);
const GRUPO_DEITADO = enquadrar(
  PLEIADES, LENTE_DAS_PLEIADES.deitado, DEITADO, [FUNDO, 49, 43], ALTO, PLEIADES.distanceTo(MEIO_DO_GRUPO), POLO_DA_GALAXIA
);
/** em pé, o eixo maior do grupo em diagonal, com Atlas no alto */
const GRUPO_EM_PE = enquadrar(
  PLEIADES, LENTE_DAS_PLEIADES.emPe, EM_PE, [FUNDO, 50, 39], [ate(PLEIADES, ATLAS), 25, 25],
  PLEIADES.distanceTo(MEIO_DO_GRUPO), POLO_DA_GALAXIA
);

export const LENTE_DO_PAR = { deitado: 42, emPe: 62 };
/** Atlas perto da câmera, Alcione quase duas vezes mais longe: de lado, a da frente desliza primeiro */
const PAR_DE = noGrupo(-1.56, -0.1, -0.8);
const PAR_PARA = noGrupo(-1.43, -0.1, -1.02);
const noPar = (pos: THREE.Vector3, emPe: boolean) => {
  const [longe, perto] = [ate(pos, ALCIONE), ate(pos, ATLAS)];
  return emPe
    ? enquadrar(pos, LENTE_DO_PAR.emPe, EM_PE, [longe, 62, 54], [perto, 34, 28], pos.distanceTo(ALCIONE), POLO_DA_GALAXIA)
    : enquadrar(pos, LENTE_DO_PAR.deitado, DEITADO, [longe, 56, 42], perpendicular(ALTO, longe), pos.distanceTo(ALCIONE), POLO_DA_GALAXIA);
};
const NO_PAR_DE = noPar(PAR_DE, false);
const NO_PAR_PARA = noPar(PAR_PARA, false);
const NO_PAR_EM_PE_DE = noPar(PAR_DE, true);
const NO_PAR_EM_PE_PARA = noPar(PAR_PARA, true);

/** os pontos nomeados das cenas, em pc */
export const PONTOS_VIDA_ORION: Readonly<Record<string, THREE.Vector3>> = {
  vidaOrionDe: ORION_DE, vidaOrionPara: ORION_PARA,
  vidaOrionMiraDe: NEBULOSA_DE.mira, vidaOrionMiraPara: NEBULOSA_PARA.mira,
  vidaOrionMiraEmPeDe: NEBULOSA_EM_PE_DE.mira, vidaOrionMiraEmPePara: NEBULOSA_EM_PE_PARA.mira,
  vidaPleiades: PLEIADES, vidaPleiadesMira: GRUPO_DEITADO.mira, vidaPleiadesMiraEmPe: GRUPO_EM_PE.mira,
  vidaIrmasDe: PAR_DE, vidaIrmasPara: PAR_PARA,
  vidaIrmasMiraDe: NO_PAR_DE.mira, vidaIrmasMiraPara: NO_PAR_PARA.mira,
  vidaIrmasMiraEmPeDe: NO_PAR_EM_PE_DE.mira, vidaIrmasMiraEmPePara: NO_PAR_EM_PE_PARA.mira,
};

/** os números nomeados das cenas: inclinações em rad, lentes em graus */
export const NUMEROS_VIDA_ORION: Readonly<Record<string, number>> = {
  vidaOrionLenteDe: LENTE_DE_ORION.deitado[0], vidaOrionLentePara: LENTE_DE_ORION.deitado[1],
  vidaOrionLenteEmPeDe: LENTE_DE_ORION.emPe[0], vidaOrionLenteEmPePara: LENTE_DE_ORION.emPe[1],
  vidaOrionInclinacaoDe: NEBULOSA_DE.inclinacao,
  vidaOrionInclinacaoPara: peloLadoCurto(NEBULOSA_DE.inclinacao, NEBULOSA_PARA.inclinacao),
  vidaOrionInclinacaoEmPeDe: NEBULOSA_EM_PE_DE.inclinacao,
  vidaOrionInclinacaoEmPePara: peloLadoCurto(NEBULOSA_EM_PE_DE.inclinacao, NEBULOSA_EM_PE_PARA.inclinacao),
  vidaPleiadesLente: LENTE_DAS_PLEIADES.deitado, vidaPleiadesLenteEmPe: LENTE_DAS_PLEIADES.emPe,
  vidaPleiadesInclinacao: GRUPO_DEITADO.inclinacao, vidaPleiadesInclinacaoEmPe: GRUPO_EM_PE.inclinacao,
  vidaIrmasLente: LENTE_DO_PAR.deitado, vidaIrmasLenteEmPe: LENTE_DO_PAR.emPe,
  vidaIrmasInclinacaoDe: NO_PAR_DE.inclinacao, vidaIrmasInclinacaoPara: peloLadoCurto(NO_PAR_DE.inclinacao, NO_PAR_PARA.inclinacao),
  vidaIrmasInclinacaoEmPeDe: NO_PAR_EM_PE_DE.inclinacao,
  vidaIrmasInclinacaoEmPePara: peloLadoCurto(NO_PAR_EM_PE_DE.inclinacao, NO_PAR_EM_PE_PARA.inclinacao),
};
