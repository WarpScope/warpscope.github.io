// Serve: dono — o rótulo do cometa na cena traz o mesmo nome da barra, da ficha e da busca, e a linha da órbita passa por ele
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COMETAS, cometaPorId, conjuntoVigente, estadoDoCometa, nomeConhecido } from '../../lib/cometas';
import { CHAVE_DE_COMETA, OrbitasDosCometas, amostrarOrbita, posicaoDoCometaNaCena, projetarCometas } from './cometas';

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

describe('a linha da órbita do cometa', () => {
  /** os vértices da linha desenhada, contados do cometa, e onde ela está */
  function linhaDe(id: string, jd: number) {
    const camada = new OrbitasDosCometas();
    camada.foco = id;
    camada.update(jd);
    const linha = camada.group.children[0] as THREE.Mesh;
    const dado = (linha.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.array;
    return { posicao: linha.position, dado: Array.from(dado) };
  }

  it('passa exatamente pelo cometa, em qualquer data, e segue uma linha só', () => {
    const p = new THREE.Vector3();
    for (const { id } of COMETAS) {
      for (const jd of [2446470.96, JD, 2461405.5, 2461405.5 + 1e-5]) {
        const c = conjuntoVigente(id, jd);
        if (!c || !posicaoDoCometaNaCena(id, jd, p)) continue;
        const { posicao, dado } = linhaDe(id, jd);
        expect(posicao.distanceTo(p), id).toBe(0);
        expect(dado.every(Number.isFinite), id).toBe(true);
        // a hipérbole acaba a 60 UA: além dali o cometa já saiu da linha
        const naPonta = c[2] >= 1 && Math.hypot(...estadoDoCometa(id, jd)!.slice(0, 3)) > 60;
        const vertice = (i: number) => dado.slice(i * 3, i * 3 + 3);
        const noCometa = Array.from({ length: dado.length / 3 }, (_, i) => vertice(i).every((v) => v === 0));
        expect(noCometa.filter(Boolean).length, `${id} em ${jd}`).toBe(naPonta ? 0 : 2);
        for (let s = 1; s < dado.length / 6; s++) expect(vertice(s * 2)).toEqual(vertice(s * 2 - 1));
      }
    }
  });

  it('longe do cometa é a mesma cônica de antes', () => {
    const c = conjuntoVigente('halley', JD)!;
    const pts = amostrarOrbita(c);
    const { posicao, dado } = linhaDe('halley', JD);
    const tamanho = new THREE.Vector3().fromArray(pts, 0).length();
    let fora = 0;
    for (let i = 0; i < pts.length / 3 - 1; i++) {
      const antes = new THREE.Vector3().fromArray(pts, i * 3);
      const agora = new THREE.Vector3().fromArray(dado, i * 6).add(posicao);
      if (antes.distanceTo(agora) > 1e-6 * tamanho) fora++;
    }
    expect(fora).toBeLessThanOrEqual(1);
  });
});
