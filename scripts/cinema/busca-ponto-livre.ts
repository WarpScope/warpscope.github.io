// BUSCA, ferramenta de medição (não é teste, não grava nada; leva cerca de dois minutos): o ponto final do anel por dentro livre de pedaço — desloca o fim (e a reta e o gelo
// junto) δρ metros no raio e δs metros ao longo da órbita e mede a menor distância à superfície (raio desenhado 1,28a).
// Uso, na raiz: node node_modules/vite-node/vite-node.mjs -c vitest.config.ts scripts/cinema/busca-ponto-livre.ts
import * as THREE from 'three';

(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { CORTE_LUZ, montarFilmeSolar } = await import('../../src/three/cinematic/filmes/solar/montar');
const { Journey } = await import('../../src/three/cinematic/journey');
const { R_SATURNO, SATURNO } = await import('../../src/three/cinematic/filmes/solar/atos/geometria');
const { omegaDoAnelCpu } = await import('../../src/three/world/corpos/descricaoDoAnel');
const { baseCorpoEquatorial } = await import('../../src/lib/atlas/orientacao');
const { IAU_ORIENTATIONS } = await import('../../src/lib/atlas/iauOrientation');
const { JD2_SOLAR_TDB } = await import('../../src/three/cinematic/filmes/solar/pinos');
const P = await import('../../src/three/world/corpos/pedrasDoAnel');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const idx = (n: string) => filme.shots.findIndex((s) => s.nome === n);
const C = idx('anelPorDentro');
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
type Pedra = { rhoKm: number; sKm: number; zKm: number; raioKm: number };
const R1 = 1 / Math.sqrt(0.61);

const ini = filme.starts[C];
const fim = ini + filme.shots[C].dur;
const camsC: { rhoKm: number; theta: number; zKm: number }[] = [];
for (let t = ini; t < fim; t += 1 / 20) {
  const c = noAnel(journey.at(t).pos);
  if (c.zKm * 1000 < 40) camsC.push(c);
}
camsC.push(noAnel(journey.at(fim - 1e-6).pos));
const c0 = camsC[camsC.length - 1];
const N = P.PEDRAS_POR_TIER.cinema;
const juntar = (cam: { rhoKm: number; theta: number; zKm: number }, tS: number, alcanceM: number) => {
  const out: Pedra[] = [];
  for (let o = 0; o <= 5; o++) for (let i = 0; i < N; i++) for (const img of P.IMAGENS) {
    const p = P.lugarDaPedra(o, i, cam, tS, img);
    if (p.raioKm < 3e-4 || Math.abs(p.zKm) > 0.03) continue;
    if (Math.abs(p.rhoKm - cam.rhoKm) * 1000 > alcanceM) continue;
    let ds = p.sKm - P.R0_KM * cam.theta;
    ds -= 2 * Math.PI * P.R0_KM * Math.round(ds / (2 * Math.PI * P.R0_KM));
    if (Math.abs(ds * (p.rhoKm / P.R0_KM)) * 1000 > 120) continue;
    out.push(p);
  }
  return out;
};
const dist = (p: Pedra, c: { rhoKm: number; theta: number; zKm: number }) => {
  let dphi = p.sKm / P.R0_KM - c.theta;
  dphi -= 2 * Math.PI * Math.round(dphi / (2 * Math.PI));
  return Math.hypot(p.rhoKm * Math.cos(dphi) - c.rhoKm, p.rhoKm * Math.sin(dphi), p.zKm - c.zKm) * 1000 - R1 * p.raioKm * 1000;
};
const pedrasC = juntar(c0, 0, 140);
const TS = Array.from({ length: 61 }, (_, k) => k * 100);
const pedrasD = TS.map((tS) => juntar({ ...c0, theta: c0.theta + omegaDoAnelCpu(c0.rhoKm) * tS }, tS, 60));
const linhas: string[] = [];
for (let dr = -30; dr <= 30; dr += 2) {
  for (let dsM = -30; dsM <= 30; dsM += 5) {
    const dth = dsM / 1000 / c0.rhoKm;
    let mC = Infinity;
    for (const c of camsC) {
      const cc = { rhoKm: c.rhoKm + dr / 1000, theta: c.theta + dth, zKm: c.zKm };
      for (const p of pedrasC) mC = Math.min(mC, dist(p, cc));
    }
    const om = omegaDoAnelCpu(c0.rhoKm + dr / 1000);
    let m60 = Infinity;
    let m600 = Infinity;
    TS.forEach((tS, k) => {
      const cc = { rhoKm: c0.rhoKm + dr / 1000, theta: c0.theta + dth + om * tS, zKm: c0.zKm };
      let m = Infinity;
      for (const p of pedrasD[k]) m = Math.min(m, dist(p, cc));
      if (tS <= 600) m60 = Math.min(m60, m);
      m600 = Math.min(m600, m);
    });
    linhas.push(`${dr} ${dsM} ${mC.toFixed(2)} ${m60.toFixed(2)} ${m600.toFixed(2)}`);
  }
}
const ord = linhas.map((l) => l.split(' ').map(Number)).sort((a, b) => Math.min(b[2], b[4]) - Math.min(a[2], a[4]));
console.log('[busca] δρ δs minC min60 min600 (m), melhores:\n' + ord.slice(0, 15).map((l) => l.join(' ')).join('\n'));
console.log('[busca] radial puro (δs=0):\n' + ord.filter((l) => l[1] === 0).sort((a, b) => a[0] - b[0]).map((l) => l.join(' ')).join('\n'));
