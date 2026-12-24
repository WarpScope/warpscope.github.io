import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AU_KM } from '../../lib/atlas/elementosOrbitais';
import { AU_PARA_PC } from '../../lib/atlas/frameGalactico';
import { IDS_DOS_PONTOS } from '../world/planetas/fotometria';
import { Planetas } from '../world/planetas/planetas';
import { SolNoQuadro } from './solNoQuadro';

const PC_POR_KM = AU_PARA_PC / AU_KM;
const RAIO_KM = 6378.137;

/** a câmera a 1 UA de Vênus e a Terra no meio, com o raio até Vênus a `alturaKm` do chão */
function cena(alturaKm: number, terraNaFrente = true) {
  const planetas = new Planetas({ expoM0: 6, sigmaPx: 1, beta: 300 });
  const i = IDS_DOS_PONTOS.indexOf('venus') * 3;
  const venus = new THREE.Vector3().fromArray(planetas.posicoes, i);
  const u = venus.clone().normalize();
  const lado = new THREE.Vector3(0, 0, 1).cross(u).normalize();
  const cam = venus.clone().addScaledVector(u, -AU_PARA_PC);
  const centroPc = cam
    .clone()
    .addScaledVector(u, (terraNaFrente ? 2300 : -2300) * PC_POR_KM)
    .addScaledVector(lado, (RAIO_KM + alturaKm) * PC_POR_KM);
  const sol = new SolNoQuadro({
    solRaioPc: 2e-8,
    sun: () => ({ group: { visible: true } }),
    planetas: () => planetas,
    terra: () => ({ centroPc, raioPc: RAIO_KM * PC_POR_KM }),
    jdTdb: () => 2461000,
  } as unknown as ConstructorParameters<typeof SolNoQuadro>[0]);
  (sol as unknown as { leiDoSol: object }).leiDoSol = { wPonto: 1, overrideFator: 1 };
  sol.cederPonto(planetas, cam);
  const ar = planetas.points.geometry.getAttribute('aAr');
  const k = i / 3;
  return { planetas, ar: [ar.getX(k), ar.getY(k), ar.getZ(k)] };
}

describe('o ar da Terra em todo ponto da camada', () => {
  it('Vênus rasando o limbo sai avermelhada, e clareia com a altura', () => {
    const baixo = cena(8);
    const alto = cena(40);
    expect(baixo.ar[0]).toBeGreaterThan(baixo.ar[1]);
    expect(baixo.ar[1]).toBeGreaterThan(baixo.ar[2]);
    expect(baixo.ar[2]).toBeGreaterThan(0);
    for (let c = 0; c < 3; c++) expect(alto.ar[c]).toBeGreaterThan(baixo.ar[c]);
    // o ar já está no ponto: a casca (7,5) não o apaga de novo
    expect(baixo.planetas.points.renderOrder).toBeGreaterThan(7.5);
  });

  it('sem ar no caminho o ponto não muda: raio alto, ou a Terra atrás da câmera', () => {
    for (const c of [cena(1000), cena(8, false)]) expect(c.ar).toEqual([1, 1, 1]);
    const { planetas } = cena(8);
    planetas.escreverArDaTerra(new Float64Array(IDS_DOS_PONTOS.length * 3).fill(1));
    expect(planetas.points.renderOrder).toBe(7);
  });
});

it('o Sol-ponto não se esconde atrás do próprio disco: publica o raio, como os nove', () => {
  const raio = cena(1000).planetas.points.geometry.getAttribute('aRaio');
  expect(raio.getX(IDS_DOS_PONTOS.indexOf('sun'))).toBeCloseTo(2e-8, 14);
});
