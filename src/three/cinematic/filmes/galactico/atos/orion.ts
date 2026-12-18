// ATO II DO GALÁCTICO, ÓRION — Betelgeuse à frente, a órbita de assunto em
// volta dela, Rigel de raspão e a dobradiça para o vazio de casa. Pontos
// nomeados de `roteiros/galactico/orion.json`.
import * as THREE from 'three';
import { EX, EY, EZ } from '../../../../world/baseGalactica';
import { BETELGEUSE, RIGEL } from './juntas';

// espiral orbital de Betelgeuse (entrada por baixo, fecha o raio)
const BET_ORBIT_IN = new THREE.Vector3()
  .copy(BETELGEUSE)
  .addScaledVector(EX, Math.cos(1.9) * 14)
  .addScaledVector(EY, Math.sin(1.9) * 14)
  .addScaledVector(EZ, -6);
const BET_ORBIT_OUT = new THREE.Vector3()
  .copy(BETELGEUSE)
  .addScaledVector(EX, Math.cos(-0.4) * 7)
  .addScaledVector(EY, Math.sin(-0.4) * 7)
  .addScaledVector(EZ, 3.5);
// Rigel de raspão (fly-under: passamos 6 pc abaixo dela, sem parar)
const RIGEL_PASS = RIGEL.clone().add(new THREE.Vector3(-4, 14, -9));

export const PONTOS_ORION: Readonly<Record<string, THREE.Vector3>> = {
  Betelgeuse: BETELGEUSE,
  entradaOrbitaBetelgeuse: BET_ORBIT_IN, saidaOrbitaBetelgeuse: BET_ORBIT_OUT,
  controleRigel: RIGEL.clone().add(new THREE.Vector3(-10, -6, -14)),
  raspaoRigel: RIGEL_PASS, Rigel: RIGEL,
};
