// A ABERTURA DE "O QUE A LUZ TOCA" — a Terra nasce sobre o horizonte da Lua,
// num plano só, em tempo real de órbita. Pontos e números nomeados de
// `roteiros/solar/luz-abertura.json`.
//
// A câmera anda num círculo de raio k·R em volta da Lua, à velocidade
// orbital verdadeira ω = √(GM/r³), no plano que contém a direção Lua→Terra
// e deixa o Sol a ~6° de elevação no ponto do horizonte sob a Terra (luz
// rasante; a conta de `capturas/cinema-1812/solar/lab/ferramentas/S1.mjs`).
// Nada mais se move: o céu está parado no relógio `a`, então a Terra sobe
// porque a câmera gira em volta da Lua. A mira gira junto (presa ao
// horizonte, nivelado no terço de baixo do quadro) e a lente é fixa. O FIM
// SAI DA CONTA: a base da Terra 0,15° acima do horizonte, medida da câmera
// (com a paralaxe, que é desse tamanho). A duração é da montagem: 30 s, o
// trecho final da mesma órbita (a conta inteira, do topo da Terra 0,4° acima
// do horizonte, dava 42,28 s, longo com a Terra já no quadro).
import * as THREE from 'three';
import { BODY_AXES } from '../../../../../lib/atlas/iauOrientation';
import { CIMA_DA_ECLIPTICA, LUA, R_LUA, R_TERRA, SOL, TERRA, perpendicular, rad, versor } from './geometria';

/** GM da Lua, km³/s² */
const GM_LUA = 4902.8;
/** o raio da órbita, em raios da Lua — o fotografado no ensaio de 19/12
 *  (resultado.md de `capturas/cinema-1812/solar/atos-1-2/`): acima de 1,25 o
 *  chão fica nítido, e quanto mais alto mais devagar a Terra sobe */
const K_ORBITA = 1.3;
/** a elevação do Sol no ponto do horizonte sob a Terra, no meio do plano */
const SOL_NO_HORIZONTE = 6;
/** a base da Terra no fim, graus acima do horizonte */
const BASE_NO_FIM = 0.15;
/** a duração do plano, s: a montagem abre 12,28 s adiante na órbita, com a
 *  Terra já meio nascida; o último quadro (e o corte para o Sol) não muda */
export const DURACAO_DA_ABERTURA = 30;
/** a lente (graus, vertical), deitado e em pé. A de em pé não passa de 18°:
 *  o corte para o Sol herda a lente e o tamanho da Terra, e o Sol só sai como
 *  disco com manchas enchendo 1/10 da altura do quadro (`JANELA_DO_QUADRO`, em
 *  `estrela.ts`); com 22° ele enchia 8% e saía branco estourado. Com 17° enche
 *  10,6%, e o chão fica com a ampliação da lente deitada */
const LENTE = 15;
const LENTE_EM_PE = 17;
/** o horizonte sob a Terra, abaixo do centro do quadro deitado (fração da altura) */
const HORIZONTE_ABAIXO_DO_CENTRO = 0.2;

const r = K_ORBITA * R_LUA;
/** a velocidade angular da órbita, rad/s */
export const OMEGA_DA_ABERTURA = Math.sqrt(GM_LUA / (K_ORBITA * BODY_AXES.moon[0]) ** 3);
/** a altura da órbita sobre o chão, km */
export const ALTURA_DA_ABERTURA_KM = (K_ORBITA - 1) * BODY_AXES.moon[0];

/** o mergulho do horizonte visto de r: o ângulo dele abaixo da horizontal local */
const MERGULHO = Math.acos(1 / K_ORBITA);
const u = versor(TERRA.clone().sub(LUA));
const s = versor(SOL.clone().sub(LUA));
// o plano da órbita: u e w, com w girado em volta de u até o Sol ficar a
// SOL_NO_HORIZONTE no ponto do horizonte sob a Terra com ela no horizonte
// (δ = 0): sen(el) = cos δ·|s⊥|·cos p → a primeira raiz (p > 0) da conta do laboratório
const w0 = perpendicular(s, u);
const w1 = new THREE.Vector3().crossVectors(u, w0);
const sPerp = Math.sqrt(1 - s.dot(u) ** 2);
const p = Math.acos(Math.sin(rad(SOL_NO_HORIZONTE)) / sPerp);
const w = w0.clone().multiplyScalar(Math.cos(p)).addScaledVector(w1, Math.sin(p));

/** a vertical local da câmera no ângulo θ (de u, no plano u–w) */
const vertical = (theta: number) => u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(w, Math.sin(theta));
/** a horizontal no rumo da Terra (θ diminui: a câmera anda para ela) */
const rumo = (theta: number) => u.clone().multiplyScalar(Math.sin(theta)).addScaledVector(w, -Math.cos(theta));
const cameraEm = (theta: number) => LUA.clone().addScaledVector(vertical(theta), r);

/** a elevação (rad) do centro da Terra sobre o horizonte geométrico visto de
 *  `pos`, de altura r, com `cima` a vertical local; e o raio angular dela */
export function terraSobreOHorizonte(pos: THREE.Vector3, cima: THREE.Vector3) {
  const paraTerra = TERRA.clone().sub(pos);
  const dist = paraTerra.length();
  const elevacao = Math.asin(paraTerra.dot(cima) / dist) + Math.acos(R_LUA / pos.distanceTo(LUA));
  return { elevacao, raio: Math.asin(R_TERRA / dist) };
}

const borda = (theta: number, lado: 1 | -1) => {
  const { elevacao, raio } = terraSobreOHorizonte(cameraEm(theta), vertical(theta));
  return elevacao + lado * raio;
};
/** θ em que a borda da Terra (topo +1, base −1) fica a `graus` do horizonte;
 *  a elevação cresce quando θ diminui */
function anguloEm(lado: 1 | -1, graus: number): number {
  let a = Math.PI / 2 + MERGULHO - rad(5);
  let b = Math.PI / 2 + MERGULHO + rad(5);
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (borda(m, lado) > rad(graus)) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
const THETA_PARA = anguloEm(-1, BASE_NO_FIM);
/** o começo: a duração para trás do fim, à velocidade da órbita */
const THETA_DE = THETA_PARA + OMEGA_DA_ABERTURA * DURACAO_DA_ABERTURA;

// a mira: o horizonte sob a Terra a HORIZONTE_ABAIXO_DO_CENTRO do quadro
// deitado, presa à vertical local (gira junto com a câmera)
const ACIMA_DA_HORIZONTAL = Math.atan(2 * Math.tan(rad(LENTE / 2)) * HORIZONTE_ABAIXO_DO_CENTRO) - MERGULHO;
const visada = (theta: number) =>
  rumo(theta).multiplyScalar(Math.cos(ACIMA_DA_HORIZONTAL)).addScaledVector(vertical(theta), Math.sin(ACIMA_DA_HORIZONTAL));
const ALCANCE_DA_MIRA = TERRA.distanceTo(LUA);
const miraEm = (theta: number) => cameraEm(theta).addScaledVector(visada(theta), ALCANCE_DA_MIRA);

/** a rolagem (rad, `rotateZ` depois do `lookAt` com o polo da eclíptica no
 *  alto) que deixa a vertical local de pé no quadro: o horizonte nivelado */
function rolagemEm(theta: number): number {
  const f = visada(theta);
  const direita = new THREE.Vector3().crossVectors(f, CIMA_DA_ECLIPTICA).normalize();
  const cima = new THREE.Vector3().crossVectors(direita, f);
  const c = vertical(theta);
  return Math.atan2(-c.dot(direita), c.dot(cima));
}

/** a Terra no último quadro: quanto o centro dela fica abaixo do centro do
 *  quadro e o raio angular dela (rad) — o lugar e o tamanho que o Sol herda no corte */
export const TERRA_NO_ULTIMO_QUADRO = (() => {
  const pos = cameraEm(THETA_PARA);
  const paraTerra = versor(TERRA.clone().sub(pos));
  const f = visada(THETA_PARA);
  const c = vertical(THETA_PARA);
  // o desvio fica todo na vertical do quadro (a Terra está no plano da órbita)
  const abaixo = Math.atan2(-paraTerra.dot(perpendicular(c, f)), paraTerra.dot(f));
  return { abaixoDoCentro: abaixo, raioAngular: Math.asin(R_TERRA / TERRA.distanceTo(pos)), lente: LENTE, lenteEmPe: LENTE_EM_PE };
})();

/** os pontos nomeados da abertura, em pc (as direções, versores) */
export const PONTOS_LUZ_ABERTURA: Readonly<Record<string, THREE.Vector3>> = {
  luzAberturaDe: vertical(THETA_DE), luzAberturaPara: vertical(THETA_PARA),
  luzMiraDaAberturaDe: miraEm(THETA_DE), luzMiraDaAberturaPara: miraEm(THETA_PARA),
};

/** os números nomeados da abertura: distância em pc, duração em s, rolagem em rad, lentes em graus */
export const NUMEROS_LUZ_ABERTURA: Readonly<Record<string, number>> = {
  luzRaioDaAbertura: r, luzDuracaoDaAbertura: DURACAO_DA_ABERTURA,
  luzRolagemDaAberturaDe: rolagemEm(THETA_DE), luzRolagemDaAberturaPara: rolagemEm(THETA_PARA),
  luzLenteDaAbertura: LENTE, luzLenteDaAberturaEmPe: LENTE_EM_PE,
};
