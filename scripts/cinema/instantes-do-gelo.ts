// INSTANTES, ferramenta de medição (não é teste, não grava nada: o JSON sai na tela): a câmera e a data em cinco
// momentos da descida e do gelo, a entrada de `projeta-instantes.ts`.
// Uso, na raiz: node node_modules/vite-node/vite-node.mjs -c vitest.config.ts scripts/cinema/instantes-do-gelo.ts
import * as THREE from 'three';

(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { CORTE_LUZ, montarFilmeSolar } = await import('../../src/three/cinematic/filmes/solar/montar');
const { Journey } = await import('../../src/three/cinematic/journey');
const { JourneyRig } = await import('../../src/three/cinematic/cameraRig');
const { R_SATURNO, SATURNO } = await import('../../src/three/cinematic/filmes/solar/atos/geometria');
const { baseCorpoEquatorial } = await import('../../src/lib/atlas/orientacao');
const { IAU_ORIENTATIONS } = await import('../../src/lib/atlas/iauOrientation');
const { JD2_SOLAR_TDB } = await import('../../src/three/cinematic/filmes/solar/pinos');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};
const C = plano('anelPorDentro');
const D = plano('anelGelo');
const KM_R = 60268;
const base = baseCorpoEquatorial(IAU_ORIENTATIONS.saturn, JD2_SOLAR_TDB);
const BX = new THREE.Vector3(...base.nodoQ);
const BZ = new THREE.Vector3(...base.polo);
const BY = new THREE.Vector3().crossVectors(BZ, BX);
const noAnel = (p: THREE.Vector3) => {
  const c = p.clone().sub(SATURNO).divideScalar(R_SATURNO).multiplyScalar(KM_R);
  let theta = Math.atan2(c.dot(BY), c.dot(BX));
  if (theta < 0) theta += 2 * Math.PI;
  return { rhoKm: Math.hypot(c.dot(BX), c.dot(BY)), theta, zKm: c.dot(BZ) };
};

const linha = (t: number) => {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 1e-15, 1);
  new JourneyRig(journey, filme.cima).apply(cam, t, 0);
  cam.updateMatrixWorld();
  const u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const f = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
  const c = noAnel(journey.at(t).pos);
  return { t, jd: filme.jdDoFilme(t), fx: f.x, fy: f.y, fz: f.z, ux: u.x, uy: u.y, uz: u.z, fov: journey.at(t).fov,
    rho: c.rhoKm, z: c.zKm, eixoX: Math.cos(c.theta), eixoY: Math.sin(c.theta) };
};
const b = { entrada: linha(C.inicio + 0.5), meioC: linha(C.inicio + 9.75), junta: linha(D.inicio), meioD: linha(D.inicio + 5), fimD: linha(D.fim - 0.2) };
console.log(JSON.stringify({ 'b-direto': b }, null, 1));
