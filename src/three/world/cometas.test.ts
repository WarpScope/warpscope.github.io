// Serve: dono — o rótulo do cometa na cena traz o mesmo nome da barra, da ficha e da busca
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cometaPorId, nomeConhecido } from '../../lib/cometas';
import { CHAVE_DE_COMETA, posicaoDoCometaNaCena, projetarCometas } from './cometas';

const JD = 2451545;

function rotuloDe(id: string) {
  const alvo = new THREE.Vector3();
  expect(posicaoDoCometaNaCena(id, JD, alvo)).not.toBeNull();
  const camera = new THREE.PerspectiveCamera(50, 1.5, 1e-12, 1e3);
  camera.position.copy(alvo).add(new THREE.Vector3(0, 0, 1e-6));
  camera.lookAt(alvo);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return projetarCometas(camera, JD, id, false).find((l) => l.key === `${CHAVE_DE_COMETA}${id}`);
}

describe('rótulo do cometa na cena', () => {
  it('usa o nome conhecido: "1P/Halley" com número, o nome curto sem ele', () => {
    expect(rotuloDe('halley')?.name).toBe('1P/Halley');
    const hale = cometaPorId('hale-bopp');
    expect(hale && nomeConhecido(hale)).toBe(hale?.nome);
    expect(rotuloDe('hale-bopp')?.name).toBe(hale?.nome);
  });
});
