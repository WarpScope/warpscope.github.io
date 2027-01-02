// A GEOMETRIA COMUM DOS ATOS DO FILME SOLAR — o que mais de um ato usa: a
// régua dos raios, os versores e giros, os pinos dos corpos, o "cima" da
// eclíptica e as unidades. Cada ato (`prologo.ts`, `casa.ts`, `jupiter.ts`,
// `saturno.ts`, `afastamento.ts`, `epilogo.ts`) deriva dos pinos os seus pontos e números
// nomeados; `../montar.ts` os reúne para o leitor dos roteiros.
import * as THREE from 'three';
import { AU_PARA_PC, eclipticaParaEquatorial, galacticaParaEquatorial } from '../../../../../lib/atlas/frameGalactico';
import { AU_KM } from '../../../../../lib/atlas/elementosOrbitais';
import { BODY_AXES, IAU_ORIENTATIONS, type IauOrientation } from '../../../../../lib/atlas/iauOrientation';
import { baseCorpoEquatorial } from '../../../../../lib/atlas/orientacao';
import { RAIO_SOL_PC } from '../../../../escala';
import { JD2_SOLAR_TDB, pino } from '../pinos';

const PC_POR_KM = AU_PARA_PC / AU_KM;
/** raio equatorial em pc, da fonte única BODY_AXES (a mesma do palco) */
export const raioPc = (id: string) => BODY_AXES[id][0] * PC_POR_KM;

export const versor = (v: THREE.Vector3) => v.clone().normalize();
export const rad = THREE.MathUtils.degToRad;
/** a direção a `graus` de `e`, girando para `f` (os dois ortonormais) */
export const girar = (e: THREE.Vector3, f: THREE.Vector3, graus: number) =>
  e.clone().multiplyScalar(Math.cos(rad(graus))).addScaledVector(f, Math.sin(rad(graus))).normalize();
/** a componente de `v` perpendicular a `eixo`, normalizada */
export const perpendicular = (v: THREE.Vector3, eixo: THREE.Vector3) =>
  versor(v.clone().addScaledVector(eixo, -v.dot(eixo)));
export const ate = (de: THREE.Vector3, para: THREE.Vector3) => versor(para.clone().sub(de));
/** o mapa de um corpo no céu `jd`: devolve a direção, do centro dele, da
 *  latitude e longitude (leste) dadas, em graus — a base IAU
 *  (`baseCorpoEquatorial`) com o meridiano girado de W, a convenção dos
 *  mapas do motor (conferida por foto no Valles Marineris) */
export function naSuperficie(orientacao: IauOrientation, jd: number) {
  const base = baseCorpoEquatorial(orientacao, jd);
  const polo = new THREE.Vector3(...base.polo);
  const meridiano = new THREE.Vector3(...base.nodoQ).multiplyScalar(Math.cos(rad(base.wDeg)))
    .addScaledVector(new THREE.Vector3(...base.lesteDeQ), Math.sin(rad(base.wDeg)));
  const leste = new THREE.Vector3().crossVectors(polo, meridiano);
  return (lat: number, lonLeste: number) => meridiano.clone()
    .multiplyScalar(Math.cos(rad(lat)) * Math.cos(rad(lonLeste)))
    .addScaledVector(leste, Math.cos(rad(lat)) * Math.sin(rad(lonLeste)))
    .addScaledVector(polo, Math.sin(rad(lat)));
}

export const SOL = pino('sun');
export const MERCURIO = pino('mercury');
export const VENUS = pino('venus');
export const TERRA = pino('earth');
export const LUA = pino('moon');
export const MARTE = pino('mars');
export const CERES = pino('ceres');
export const JUPITER = pino('jupiter');
export const IO = pino('io');
export const EUROPA = pino('europa');
export const SATURNO = pino('saturn');
export const ENCELADO = pino('enceladus');
export const HIPERION = pino('hyperion');
export const TITA = pino('titan');
export const JAPETO = pino('iapetus');

export const R_MERCURIO = raioPc('mercury');
export const R_VENUS = raioPc('venus');
export const R_TERRA = raioPc('earth');
export const R_LUA = raioPc('moon');
export const R_MARTE = raioPc('mars');
export const R_CERES = raioPc('ceres');
export const R_JUPITER = raioPc('jupiter');
export const R_IO = raioPc('io');
export const R_EUROPA = raioPc('europa');
export const R_SATURNO = raioPc('saturn');
export const R_ENCELADO = raioPc('enceladus');
export const R_HIPERION = raioPc('hyperion');
export const R_TITA = raioPc('titan');
export const R_JAPETO = raioPc('iapetus');
/** o polo norte da eclíptica na cena (equatorial J2000): o cima do filme */
export const CIMA_DA_ECLIPTICA = new THREE.Vector3(...eclipticaParaEquatorial([0, 0, 1])).normalize();
export const POLO_DA_GALAXIA = new THREE.Vector3(...galacticaParaEquatorial([0, 0, 1])).normalize();

// Referencial dos anéis de Saturno no céu dos atos de fora (JD2): E aponta
// o Sol no plano do anel, P é o polo; a face acesa dos anéis é a SUL (o Sol
// está 3,6° abaixo do plano).
export const POLO_DE_SATURNO = new THREE.Vector3(
  ...baseCorpoEquatorial(IAU_ORIENTATIONS.saturn, JD2_SOLAR_TDB).polo
);
export const E_SATURNO = perpendicular(ate(SATURNO, SOL), POLO_DE_SATURNO);
export const F_SATURNO = new THREE.Vector3().crossVectors(POLO_DE_SATURNO, E_SATURNO);
/** ponto em raios de Saturno: raio no plano, azimute (0° = Sol), altura */
export const emSaturno = (raio: number, azGraus: number, altura: number) => SATURNO.clone()
  .addScaledVector(girar(E_SATURNO, F_SATURNO, azGraus), raio * R_SATURNO)
  .addScaledVector(POLO_DE_SATURNO, altura * R_SATURNO);

/**
 * A INCLINAÇÃO QUE PÕE `cima` NO ALTO DO QUADRO: a câmera do rig tem o polo
 * da eclíptica por cima (ou o da galáxia, no plano com `"polo": "galaxia"`:
 * obrigatório a menos de ~30° do da eclíptica); esta é a rotação (radianos, a de `inclinacao`) que
 * leva o cima do rig para a projeção de `cima` no quadro, olhando de `pos`
 * para `mira`.
 */
export function inclinacaoPara(pos: THREE.Vector3, mira: THREE.Vector3, cima: THREE.Vector3, polo = CIMA_DA_ECLIPTICA): number {
  const frente = ate(pos, mira);
  const direita = new THREE.Vector3().crossVectors(frente, polo).normalize();
  const alto = new THREE.Vector3().crossVectors(direita, frente);
  const quer = perpendicular(cima, frente);
  return Math.atan2(-quer.dot(direita), quer.dot(alto));
}

/** a inclinação `para`, a que se chega de `de` pelo lado curto: uma rampa de
 *  +180° a −180° daria uma volta inteira no céu */
export const peloLadoCurto = (de: number, para: number) => de + Math.atan2(Math.sin(para - de), Math.cos(para - de));

/** a direção em que se vê a borda de um corpo, a `raios` do centro dele, no lado
 *  `frente`; `sob` é o versor do centro à câmera, ortogonal a `frente` */
export const naBorda = (sob: THREE.Vector3, frente: THREE.Vector3, raios: number) =>
  sob.clone().multiplyScalar(-Math.sqrt(1 - raios ** -2)).addScaledVector(frente, 1 / raios);

/** uma direção do céu e o lugar dela na imagem: x e y em % da largura e da
 *  altura, da esquerda e do alto — a notação do roteiro */
export type NoQuadro = readonly [direcao: THREE.Vector3, x: number, y: number];

/** o raio (em raios do corpo) de onde ele enche `fracao` da altura do quadro */
export const raiosPara = (fracao: number, lente: number) => 1 / Math.sin(Math.atan(fracao * Math.tan(rad(lente / 2))));

/**
 * O ENQUADRAMENTO PEDIDO PELO ROTEIRO: a mira e a inclinação que põem `a` no
 * lugar dele da imagem, com `b` na direção certa a partir de `a`. `b` é outro
 * astro no quadro ou, num vetor só, o que fica de pé. A mira sai a `alcance` da
 * câmera: longe o bastante para um movimento curto não a girar.
 */
export function enquadrar(
  pos: THREE.Vector3, lente: number, aspecto: number, a: NoQuadro, b: NoQuadro | THREE.Vector3, alcance: number,
  polo = CIMA_DA_ECLIPTICA
): { mira: THREE.Vector3; inclinacao: number } {
  const t = Math.tan(rad(lente / 2));
  const naCamera = ([, x, y]: NoQuadro) => versor(new THREE.Vector3((x / 50 - 1) * t * aspecto, (1 - y / 50) * t, -1));
  /** a base de dois vetores: o primeiro exato, o segundo só no rumo */
  const base = (u: THREE.Vector3, v: THREE.Vector3) => {
    const lado = perpendicular(v, u);
    return new THREE.Matrix4().makeBasis(u, lado, new THREE.Vector3().crossVectors(u, lado));
  };
  const [camB, mundoB] = b instanceof THREE.Vector3 ? [new THREE.Vector3(0, 1, 0), b] : [naCamera(b), b[0]];
  const giro = base(versor(a[0]), mundoB).multiply(base(naCamera(a), camB).transpose());
  const mira = pos.clone().addScaledVector(new THREE.Vector3(0, 0, -1).applyMatrix4(giro), alcance);
  return { mira, inclinacao: inclinacaoPara(pos, mira, new THREE.Vector3(0, 1, 0).applyMatrix4(giro), polo) };
}

// ================= O BRILHO DO SOL NO MAR =================
// O ponto do mar onde a normal divide ao meio o Sol e a câmera; tudo relativo
// ao centro da Terra, com `sol` o versor dela ao Sol.
/** a câmera, a `raio` do centro, no raio que o mar reflete do brilho `n` (versor) */
export function cameraDoBrilho(n: THREE.Vector3, sol: THREE.Vector3, raio: number) {
  const refletido = n.clone().multiplyScalar(2 * n.dot(sol)).sub(sol);
  const nr = n.dot(refletido);
  const ao = -nr * R_TERRA + Math.sqrt((nr * R_TERRA) ** 2 + raio ** 2 - R_TERRA ** 2);
  return n.clone().multiplyScalar(R_TERRA).addScaledVector(refletido, ao);
}
/** o versor do brilho visto da câmera em `c`: bissecção do ângulo a partir do
 *  ponto sob a câmera, para o lado do Sol */
export function brilhoNoMar(c: THREE.Vector3, sol: THREE.Vector3) {
  const sob = versor(c);
  const paraOSol = perpendicular(sol, sob);
  const erroEm = (graus: number) => {
    const n = girar(sob, paraOSol, graus);
    return n.angleTo(sol) - n.angleTo(c.clone().addScaledVector(n, -R_TERRA));
  };
  let [lo, hi] = [0, THREE.MathUtils.radToDeg(sob.angleTo(sol))];
  for (let k = 0; k < 60; k++) {
    const meio = (lo + hi) / 2;
    if (erroEm(meio) > 0) lo = meio; else hi = meio;
  }
  return girar(sob, paraOSol, (lo + hi) / 2);
}

/** o raio do Sol, em pc */
export const R_SOL = RAIO_SOL_PC;
/** o equinócio (+X da cena): está no plano do equador do Sol desenhado e no da eclíptica */
export const EQUINOCIO = new THREE.Vector3(1, 0, 0);
/** a unidade astronômica, em pc */
export const UA = AU_PARA_PC;

/** os pinos dos corpos que a câmera visita, pelo nome que os roteiros usam */
export const PONTOS_DOS_CORPOS: Readonly<Record<string, THREE.Vector3>> = {
  Sol: SOL, Mercurio: MERCURIO, Venus: VENUS, Terra: TERRA, Lua: LUA, Marte: MARTE, Ceres: CERES,
  Jupiter: JUPITER, Io: IO, Saturno: SATURNO, Encelado: ENCELADO, Hiperion: HIPERION,
  Tita: TITA, Japeto: JAPETO,
};
