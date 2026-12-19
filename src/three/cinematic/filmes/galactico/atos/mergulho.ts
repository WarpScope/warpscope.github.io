// ATO III DO GALÁCTICO, O MERGULHO — Antares como portão, o lançamento, as
// ondas de poeira e a frenagem no aglomerado central (o buraco negro é o
// ato seguinte, `centro.ts`). O ato abre num corte, já na chegada a
// Antares. Pontos e números nomeados de `roteiros/galactico/mergulho.json`.
import * as THREE from 'three';
import { ANTARES, gal } from './juntas';

// Ato III — Antares como portão: quase-parada diante da brasa vermelha
// com o bojo dourado no MESMO eixo (geometria real do céu), e o
// lançamento mais agressivo do filme.
const ANT_GATE = ANTARES.clone().add(new THREE.Vector3(10, 36, 15));
const ANT_PASS = ANTARES.clone().add(new THREE.Vector3(4, -6, 1.5));
// Só a âncora distante da curva da chegada: o plano abre num corte e toca a
// fatia final dela, e nenhum quadro mostra a câmera neste ponto.
const ANCORA_DA_CHEGADA = new THREE.Vector3(52, 296, -52);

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

export const PONTOS_MERGULHO: Readonly<Record<string, THREE.Vector3>> = {
  ancoraDaChegada: ANCORA_DA_CHEGADA, portaoAntares: ANT_GATE, Antares: ANTARES, saidaAntares: ANT_PASS,
  passagemAlta: ANTARES.clone().add(new THREE.Vector3(8, 16, 10)),
  passagemBaixa: ANTARES.clone().add(new THREE.Vector3(5.5, 3, 3)),
  entradaSagitario: gal(7400, 4, -28), muralhaSagitario: DIVE_1, saidaSagitario: DIVE_2,
  entradaScutum: gal(4600, 16, -30), muralhaScutum: DIVE_3, saidaScutum: DIVE_4,
  entradaBojo: gal(700, 29, -8), dentroDoBojo: gal(320, 30, -6), aglomeradoCentral: CORE_IN,
};

export const NUMEROS_MERGULHO: Readonly<Record<string, number>> = {
  raioAglomerado: CORE_R, anguloAglomerado: CORE_A, alturaAglomerado: CORE_H,
};
