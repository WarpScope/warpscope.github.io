// O epílogo retorna à nossa vizinha, Próxima Centauri.
import * as THREE from 'three';
import { raioDaEstrelaPc, estrelaVisitavelPorNome } from '../../../../../lib/atlas/estrelasVisitaveis';
import { UA, ate } from '../../solar/atos/geometria';
import { ESTRELAS_DO_FILME } from '../estrelas';
import { PONTOS_FICAM } from './ficam';

const PROXIMA = ESTRELAS_DO_FILME['Proxima Centauri'];
const TRAPPIST = ESTRELAS_DO_FILME['TRAPPIST-1'];
const RAIO = raioDaEstrelaPc(estrelaVisitavelPorNome('Proxima Centauri')!);
const PARA_PROXIMA = ate(TRAPPIST, PROXIMA);
const SAIDA_DE_TRAPPIST = TRAPPIST.clone().addScaledVector(PARA_PROXIMA, 300 * UA);
const DE_PROXIMA_PARA_TRAPPIST = PARA_PROXIMA.clone().negate();
const PERTO = 6;
const RECUO = 7.5;

export const PONTOS_EPILOGO: Readonly<Record<string, THREE.Vector3>> = {
  saidaDeTrappist: SAIDA_DE_TRAPPIST,
  pertoDeProxima: PROXIMA.clone().addScaledVector(DE_PROXIMA_PARA_TRAPPIST, PERTO * RAIO),
  recuoDeProxima: PROXIMA.clone().addScaledVector(DE_PROXIMA_PARA_TRAPPIST, RECUO * RAIO),
};

export const NUMEROS_EPILOGO: Readonly<Record<string, number>> = { lenteDeProxima: 40 };

/** para os testes */
export const EPILOGO = { PERTO, RECUO, RAIO, centro: PROXIMA, partida: PONTOS_FICAM.sistemaAberto } as const;
