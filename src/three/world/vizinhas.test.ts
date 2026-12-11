// Serve: chão — o trabalhador das vizinhas que lança não deixa o carregamento parado para sempre
// ============================================================
// O TRABALHADOR DAS VIZINHAS QUE LANÇA NÃO PRENDE O CARREGAMENTO
// (auditoria B, item 4): o erro volta como mensagem, e o sorteio segue
// pela mesma reserva na thread que o `onerror` usa.
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { gerarVizinhas } = vi.hoisted(() => ({ gerarVizinhas: vi.fn((escala: number) => [{ escala }]) }));
vi.mock('./geradorDasVizinhas', () => ({ gerarVizinhas }));

import { PerspectiveCamera } from 'three';
import { GalaxiasVizinhas, sortearVizinhas } from './vizinhas';

class WorkerFalso {
  static ultimo: WorkerFalso | null = null;
  terminado = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  static aoPostar: (() => void) | undefined;
  constructor() {
    WorkerFalso.ultimo = this;
  }
  postMessage() {
    const falha = this.onerror;
    WorkerFalso.aoPostar?.();
    if (WorkerFalso.aoPostar) falha?.();
    queueMicrotask(() => this.onmessage?.({ data: { erro: 'RangeError: sem memória' } }));
  }
  terminate() {
    this.terminado = true;
  }
}

const g = globalThis as Record<string, unknown>;
beforeEach(() => {
  g.Worker = WorkerFalso;
  WorkerFalso.aoPostar = undefined;
  gerarVizinhas.mockClear();
});
afterEach(() => {
  delete g.Worker;
  WorkerFalso.aoPostar = undefined;
});

describe('sortearVizinhas: o trabalhador que devolve erro', () => {
  it('é encerrado e o sorteio sai pela reserva na thread', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const vizinhas = await sortearVizinhas(2);
    expect(aviso).toHaveBeenCalledOnce();
    aviso.mockRestore();
    expect(WorkerFalso.ultimo!.terminado).toBe(true);
    expect(vizinhas).toEqual([{ escala: 2 }]);
    expect(gerarVizinhas).toHaveBeenCalledOnce();
  });

  it('aborta o trabalhador, limpa handlers e não inicia a reserva se o erro chega junto ao cancelamento', async () => {
    const controle = new AbortController();
    WorkerFalso.aoPostar = () => controle.abort();

    await expect(sortearVizinhas(2, controle.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(WorkerFalso.ultimo!.terminado).toBe(true);
    expect(WorkerFalso.ultimo!.onmessage).toBeNull();
    expect(WorkerFalso.ultimo!.onerror).toBeNull();
    expect(gerarVizinhas).not.toHaveBeenCalled();
  });
});

it('mantém o conjunto além do far e na borda, mas retira o que sai da câmera', () => {
  const cena = new GalaxiasVizinhas([{
    id: 'm31', centro: [0, 0, -100], n: 1, avPrimeiroPlano: 0,
    pontos: new Float32Array([-2, 0, 0, 1, 1, 1, 1, 1]),
  }]);
  const camera = new PerspectiveCamera(90, 1, 0.1, 10);
  const visivel = (x: number) => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    cena.update(camera, 1080, 1);
    return cena.group.children[0].visible;
  };
  expect(visivel(0)).toBe(true);
  expect(visivel(-101)).toBe(true);
  // a esfera passa do plano lateral por ~3,5 (> raio 2), mas dentro da margem do sprite
  expect(visivel(-105)).toBe(true);
  expect(visivel(-200)).toBe(false);
  expect(visivel(0)).toBe(true);
  cena.dispose();
});
