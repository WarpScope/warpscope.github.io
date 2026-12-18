import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { SistemasPlanetarios } from './exoplanetas';

describe('SistemasPlanetarios', () => {
  it('o sistema pedido monta escondido antes de ser o ativo e só aparece ativo e aquecido', async () => {
    let ligado = false;
    const compile = vi.fn((objeto: THREE.Object3D) => {
      const materiais = new Set<THREE.Material>();
      objeto.traverse((o) => {
        if ((o as THREE.Mesh).material) materiais.add((o as THREE.Mesh).material as THREE.Material);
      });
      return materiais;
    });
    const quem = {
      initTexture: () => {},
      compile,
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      properties: { get: () => ({ currentProgram: { isReady: () => ligado } }) },
    } as unknown as ConstructorParameters<typeof SistemasPlanetarios>[0];
    const sistemas = new SistemasPlanetarios(quem);
    const anfitria = new THREE.Vector3(1, 0, 0);
    const camPos = new THREE.Vector3(0, 0, 0);
    const passo = () =>
      sistemas.update({
        jd: 2460000.5,
        camPos,
        focoSistema: null,
        posDe: (nome) => (nome === 'Proxima Centauri' ? anfitria : null),
        palco: { registrar: () => {}, remover: () => {} },
        pedida: (nome) => nome === 'Proxima Centauri',
      });

    // longe (1 pc) e pedido: montado e compilado, escondido, não ativo
    passo();
    expect(compile).toHaveBeenCalledTimes(1);
    expect(compile.mock.calls[0]![0].children.length).toBeGreaterThan(0);
    const [grupo] = sistemas.group.children;
    expect(grupo!.visible).toBe(false);
    expect(sistemas.ativo).toBeNull();

    // perto: é o escolhido, mas o driver ainda liga — continua escondido
    camPos.copy(anfitria);
    passo();
    expect(grupo!.visible).toBe(false);
    expect(sistemas.ativo).toBeNull();

    // o aquecimento resolve: aparece, e é o mesmo grupo (sem montar de novo)
    ligado = true;
    await new Promise((r) => setTimeout(r, 40));
    passo();
    expect(compile).toHaveBeenCalledTimes(1);
    expect(sistemas.group.children).toEqual([grupo]);
    expect(grupo!.visible).toBe(true);
    expect(sistemas.ativo?.sistema.estrela).toBe('Proxima Centauri');
  });
});
