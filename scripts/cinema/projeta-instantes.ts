// PROJEÇÃO, ferramenta de medição (não é teste, não grava nada: o JSON sai na tela, o resumo na saída de erro): para cada modo e instante lidos no navegador (ρ, θ, z da câmera contra a camada
// DESENHADA — os uniformes das pedras —, a data e a orientação), onde caem no quadro 1280×720 o centro de Saturno e
// UM bloco identificado (oitava, índice, imagem fixos, via lugarDaPedra na data do quadro).
// Uso, na raiz: node node_modules/vite-node/vite-node.mjs -c vitest.config.ts scripts/cinema/projeta-instantes.ts <instantes.json>
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { baseCorpoEquatorial } = await import('../../src/lib/atlas/orientacao');
const { IAU_ORIENTATIONS } = await import('../../src/lib/atlas/iauOrientation');
const { JD2_SOLAR_TDB } = await import('../../src/three/cinematic/filmes/solar/pinos');
const P = await import('../../src/three/world/corpos/pedrasDoAnel');

const entrada = process.argv[2];
if (!entrada) throw new Error('falta o caminho do JSON de instantes');
const b = baseCorpoEquatorial(IAU_ORIENTATIONS.saturn, JD2_SOLAR_TDB);
const BX = new THREE.Vector3(...b.nodoQ);
const BZ = new THREE.Vector3(...b.polo);
const BY = new THREE.Vector3().crossVectors(BZ, BX);
type Linha = Record<string, number | null>;

const modos = JSON.parse(readFileSync(entrada, 'utf8')) as Record<string, Record<string, Linha>>;
const proj = (v: THREE.Vector3, a: Linha) => {
  const f = new THREE.Vector3(a.fx!, a.fy!, a.fz!).normalize();
  const u = new THREE.Vector3(a.ux!, a.uy!, a.uz!).normalize();
  const r = new THREE.Vector3().crossVectors(f, u);
  const tg = Math.tan(THREE.MathUtils.degToRad(a.fov!) / 2);
  const x = v.dot(r) / v.dot(f) / (tg * 1280 / 720);
  const y = v.dot(u) / v.dot(f) / tg;
  return [Math.round(((x + 1) / 2) * 1280 * 10) / 10, Math.round(((1 - y) / 2) * 720 * 10) / 10, v.dot(f) > 0 ? 1 : 0];
};
// o bloco: oitava 3, na frente da câmera do 1º quadro do gelo (modo direto), o mais perto do eixo do olhar
const ref = modos['b-direto'].junta;
const camDe = (a: Linha) => {
  let theta = Math.atan2(a.eixoY!, a.eixoX!);
  if (theta < 0) theta += 2 * Math.PI;
  return { rhoKm: a.rho!, theta, zKm: a.z!, tS: (a.jd! - JD2_SOLAR_TDB) * 86400 };
};
const rel = (p: { rhoKm: number; sKm: number; zKm: number }, c: ReturnType<typeof camDe>) => {
  let dphi = p.sKm / P.R0_KM - c.theta;
  dphi -= 2 * Math.PI * Math.round(dphi / (2 * Math.PI));
  const rh = BX.clone().multiplyScalar(Math.cos(c.theta)).addScaledVector(BY, Math.sin(c.theta));
  const tg = BX.clone().multiplyScalar(-Math.sin(c.theta)).addScaledVector(BY, Math.cos(c.theta));
  return rh.multiplyScalar(p.rhoKm * Math.cos(dphi) - c.rhoKm).addScaledVector(tg, p.rhoKm * Math.sin(dphi)).addScaledVector(BZ, p.zKm - c.zKm);
};
const c0 = camDe(ref);
let melhor: { o: number; i: number; img: readonly [number, number]; off: number } | null = null;
for (let i = 0; i < P.PEDRAS_POR_TIER.cinema; i++) {
  for (const img of P.IMAGENS) {
    const p = P.lugarDaPedra(3, i, c0, c0.tS, img);
    const v = rel(p, c0);
    const d = v.length() * 1000;
    if (d < 4 || d > 25) continue;
    const [x, y, frente] = proj(v, ref);
    if (!frente || x < 0 || x > 1280 || y < 0 || y > 720) continue;
    const off = Math.hypot(x - 640, y - 360);
    if (!melhor || off < melhor.off) melhor = { o: 3, i, img, off };
  }
}
const res: Record<string, Record<string, unknown>> = {};
for (const [modo, linhas] of Object.entries(modos)) {
  res[modo] = {};
  for (const [rot, a] of Object.entries(linhas)) {
    const c = camDe(a);
    const sat = BX.clone().multiplyScalar(Math.cos(c.theta)).addScaledVector(BY, Math.sin(c.theta))
      .multiplyScalar(-c.rhoKm).addScaledVector(BZ, -c.zKm);
    const p = P.lugarDaPedra(melhor!.o, melhor!.i, c, c.tS, melhor!.img);
    const v = rel(p, c);
    res[modo][rot] = { t: a.t, tS: c.tS, rho: c.rhoKm, zM: c.zKm * 1000, saturno: proj(sat, a), bloco: proj(v, a), blocoM: v.length() * 1000 };
  }
}
console.log(JSON.stringify({ bloco: melhor, res }, null, 1));
console.error('[proj] bloco', JSON.stringify(melhor));
for (const rot of Object.keys(res['b-direto'])) {
  console.error('[proj]', rot, Object.entries(res).map(([m, r]) => {
    const q = r[rot] as { t: number; saturno: number[]; bloco: number[]; blocoM: number; zM: number };
    return `${m}: t ${q.t.toFixed(3)} z ${q.zM.toFixed(3)} sat ${q.saturno.slice(0, 2).join(',')} bloco ${q.bloco.slice(0, 2).join(',')} (${q.blocoM.toFixed(1)} m)`;
  }).join(' | '));
}
