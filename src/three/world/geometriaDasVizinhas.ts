// ============================================================
// GEOMETRIA ESTÁTICA DAS GALÁXIAS VIZINHAS
// Posições medidas e bases dos discos, compartilhadas pelo gerador de
// partículas e pelos lugares de busca/enquadramento.
// ============================================================
import * as THREE from 'three';

export const GRAU = Math.PI / 180;

/** direção (RA, Dec) em graus → vetor unitário da cena (equatorial J2000) */
export function direcaoDoCeu(raGraus: number, decGraus: number): THREE.Vector3 {
  const a = raGraus * GRAU;
  const d = decGraus * GRAU;
  return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
}

/** o norte e o leste do céu numa direção — a base em que se mede o PA */
function norteELeste(n: THREE.Vector3) {
  const leste = new THREE.Vector3(-n.y, n.x, 0).normalize();
  const norte = new THREE.Vector3().crossVectors(n, leste).normalize();
  return { norte, leste };
}

/** um ângulo de posição (do norte para o leste) → direção no céu */
export function noCeu(n: THREE.Vector3, paGraus: number): THREE.Vector3 {
  const { norte, leste } = norteELeste(n);
  return norte.multiplyScalar(Math.cos(paGraus * GRAU)).addScaledVector(leste, Math.sin(paGraus * GRAU));
}

/**
 * A BASE DE UM DISCO inclinado: `eu` no eixo maior (a linha dos nodos),
 * `ev` no plano, apontando para o lado PERTO, `en` a normal. O lado
 * perto vem da literatura (velocidades ou poeira), e é ele que decide de
 * que lado o disco se ergue para nós.
 */
export interface BaseDoDisco {
  centro: THREE.Vector3;
  eu: THREE.Vector3;
  ev: THREE.Vector3;
  en: THREE.Vector3;
}

function baseDoDisco(
  centro: THREE.Vector3,
  inclinacaoGraus: number,
  paNodosGraus: number,
  paPertoGraus: number
): BaseDoDisco {
  const n = centro.clone().normalize();
  const eu = noCeu(n, paNodosGraus);
  const perto = noCeu(n, paPertoGraus);
  // ortogonaliza o lado perto contra a linha dos nodos (PA ± 90°)
  perto.addScaledVector(eu, -perto.dot(eu)).normalize();
  const i = inclinacaoGraus * GRAU;
  const ev = perto.multiplyScalar(Math.cos(i)).addScaledVector(n, -Math.sin(i)).normalize();
  const en = new THREE.Vector3().crossVectors(eu, ev).normalize();
  return { centro, eu, ev, en };
}

/** onde a visada do Sol para (RA, Dec) fura o plano do disco */
export function noDisco(base: BaseDoDisco, ra: number, dec: number): THREE.Vector3 {
  const d = direcaoDoCeu(ra, dec);
  const t = base.centro.dot(base.en) / d.dot(base.en);
  return d.multiplyScalar(t);
}

/** vetor Sol→posição celeste em parsecs */
export const posicaoDoCeuPc = (ra: number, dec: number, dPc: number) =>
  direcaoDoCeu(ra, dec).multiplyScalar(dPc);

/** GNM: centro dinâmico, inclinação e linha dos nodos do ajuste das
 *  estrelas jovens de van der Marel & Kallivayalil 2014 (ApJ 781, 121,
 *  conferido: 80,05°, −69,30°; i = 26,2°; Θ = 154,5°); lado perto a NE
 *  (van der Marel & Cioni 2001, de memória); distância 49,59 kpc
 *  (Pietrzyński et al. 2019, Nature 567, 200) */
export const DISTANCIA_GNM_PC = 49_590;
export const GNM = baseDoDisco(posicaoDoCeuPc(80.05, -69.3, DISTANCIA_GNM_PC), 26.2, 154.5, 154.5 - 90);

/** PNM: centro óptico (NED, 00h52m44,8s −72°49′43″), 62,44 kpc (Graczyk
 *  et al. 2020, ApJ 904, 13). Não tem disco que se preste a "inclinação":
 *  é alongada AO LONGO da visada, o nordeste mais perto (Scowcroft et al.
 *  2016; Jacyszyn-Dobrzeniecka et al. 2016, de memória) */
export const DISTANCIA_PNM_PC = 62_440;
export const CENTRO_PNM = posicaoDoCeuPc(13.187, -72.829, DISTANCIA_PNM_PC);

/** M31: centro (NED, 00h42m44,3s +41°16′09″), 761 kpc (Li et al. 2021,
 *  ApJ 920, 84, conferido: μ = 24,407 ± 0,032), i = 77°, PA = 38°
 *  (Walterbos & Kennicutt 1987; de memória), lado perto a NO (as faixas
 *  de poeira do lado oeste, de memória) */
export const DISTANCIA_M31_PC = 761_000;
export const M31 = baseDoDisco(posicaoDoCeuPc(10.6847, 41.269, DISTANCIA_M31_PC), 77, 38, 38 - 90);
/** M32 (NED, 00h42m41,8s +40°51′55″) à distância de M31; M110/NGC 205
 *  (NED, 00h40m22,1s +41°41′07″) a 824 kpc (McConnachie et al. 2005,
 *  de memória) */
export const CENTRO_M32 = posicaoDoCeuPc(10.674, 40.865, DISTANCIA_M31_PC);
export const CENTRO_M110 = posicaoDoCeuPc(10.092, 41.685, 824_000);
