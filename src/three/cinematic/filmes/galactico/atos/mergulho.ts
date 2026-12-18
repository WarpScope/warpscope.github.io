// ATO III DO GALÁCTICO, O MERGULHO — Antares como portão, o lançamento, as
// ondas de poeira, a frenagem no aglomerado e a curva rasante em
// Sagittarius A*. Pontos e números nomeados de `roteiros/galactico/mergulho.json`.
import * as THREE from 'three';
import { ANTARES, gal } from './juntas';

// Ato III — Antares como portão: quase-parada diante da brasa vermelha
// com o bojo dourado no MESMO eixo (geometria real do céu), e o
// lançamento mais agressivo do filme.
const ANT_GATE = ANTARES.clone().add(new THREE.Vector3(10, 36, 15));
const ANT_PASS = ANTARES.clone().add(new THREE.Vector3(4, -6, 1.5));

// A corrida: waypoints no referencial galactocêntrico (R, azimute, z),
// ~25 pc ABAIXO do plano — a poeira vira um teto de tempestade. Três
// ondas: braço de Sagitário (~6,5 kpc), travessia de nuvem (~5 kpc),
// Scutum-Centaurus (~4 kpc) — cada crista com respiro depois.
const DIVE_1 = gal(6600, 6, -14); // muralha de Sagitário
const DIVE_2 = gal(5100, 13, -8); // dentro da lâmina — travessia de nuvem
const DIVE_3 = gal(3900, 20, -24); // Scutum-Centaurus
const DIVE_4 = gal(1500, 27, -14); // reta final, bojo enchendo o quadro
const CORE_R = 120;
// A aproximação parte destes mesmos 30°: usar 32° a 120 pc criava
// um salto de 4,2 pc no meio do ato III.
const CORE_A = 30;
const CORE_H = -4;
const CORE_IN = gal(CORE_R, CORE_A, CORE_H); // dentro do aglomerado central

// Sagittarius A*: curva rasante — arco de ~150° a 1,5 pc do centro
// (≈30 RS na escala artística — a distância dos presets da demo: é a
// proximidade, não o tamanho, que faz o disco encher o quadro),
// subindo de -0,3 a +0,55 pc (o disco gira de quase-de-perfil para
// levemente de cima: o anel de Einstein varre).
const BH_ARC_IN = 38; // graus
export const BH_ARC_OUT = 190;
export const BH_R = 1.5;
const BH_H_IN = -0.3;
export const BH_H_OUT = 0.55;

export const PONTOS_MERGULHO: Readonly<Record<string, THREE.Vector3>> = {
  portaoAntares: ANT_GATE, Antares: ANTARES, saidaAntares: ANT_PASS,
  passagemAlta: ANTARES.clone().add(new THREE.Vector3(8, 16, 10)),
  passagemBaixa: ANTARES.clone().add(new THREE.Vector3(5.5, 3, 3)),
  entradaSagitario: gal(7400, 4, -28), muralhaSagitario: DIVE_1, saidaSagitario: DIVE_2,
  entradaScutum: gal(4600, 16, -30), muralhaScutum: DIVE_3, saidaScutum: DIVE_4,
  entradaBojo: gal(700, 29, -8), dentroDoBojo: gal(320, 30, -6), aglomeradoCentral: CORE_IN,
};

export const NUMEROS_MERGULHO: Readonly<Record<string, number>> = {
  raioAglomerado: CORE_R, anguloAglomerado: CORE_A, alturaAglomerado: CORE_H,
  raioRasante: BH_R, anguloEntradaRasante: BH_ARC_IN, anguloSaidaRasante: BH_ARC_OUT,
  alturaEntradaRasante: BH_H_IN, alturaSaidaRasante: BH_H_OUT,
};
