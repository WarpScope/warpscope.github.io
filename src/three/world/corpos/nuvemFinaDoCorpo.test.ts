import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { LADO_DO_LADRILHO_FINO } from '../../shaders/terra/nuvensShaders';
import {
  cantoDaCasa, janelaDaNuvemFina, ladrilhosDaJanela, nivelDaNuvemFina, NuvemFinaDoCorpo, uniformsDaNuvemFina,
} from './nuvemFinaDoCorpo';

it('a conta da janela: origem, casa, volta em ±180°, linha presa nos polos e troca de nível', () => {
  // nível 6 (80×40): a câmera na coluna 3,44 e na linha 18,68
  const j = janelaDaNuvemFina(0.043, 0.533, 6);
  expect([j.colunas, j.linhas, j.coluna0, j.linha0]).toEqual([80, 40, 79, 15]);
  const ladrilhos = ladrilhosDaJanela(j);
  expect(ladrilhos).toHaveLength(64);
  expect(ladrilhos[0]).toEqual({ nivel: 6, linha: 18, coluna: 3 });
  expect(new Set(ladrilhos.map((l) => l.coluna))).toEqual(new Set([79, 0, 1, 2, 3, 4, 5, 6]));
  // cada ladrilho numa casa só, e a coluna 79 na casa 7 (o toro fecha em ±180°)
  expect(new Set(ladrilhos.map((l) => `${cantoDaCasa(l).x},${cantoDaCasa(l).y}`)).size).toBe(64);
  expect(cantoDaCasa({ nivel: 6, linha: 18, coluna: 79 })).toEqual({ x: 7 * LADO_DO_LADRILHO_FINO, y: 2 * LADO_DO_LADRILHO_FINO });
  // a leste de +180°: a origem dá a volta para o fim
  expect(janelaDaNuvemFina(0.999, 0.5, 6).coluna0).toBe(76);
  // nos polos a linha fica presa dentro da grade
  expect(janelaDaNuvemFina(0.3, 0.99, 6).linha0).toBe(0);
  expect(janelaDaNuvemFina(0.3, 0.01, 6).linha0).toBe(32);
  expect(janelaDaNuvemFina(0.3, 0.01, 5).linha0).toBe(12);
  // nível pela altura, com 10% de histerese para largar o nível em que está
  expect(nivelDaNuvemFina(408, null)).toBe(6);
  expect(nivelDaNuvemFina(1600, null)).toBe(5);
  expect(nivelDaNuvemFina(1600, 6)).toBe(6);
  expect(nivelDaNuvemFina(1700, 6)).toBe(5);
  expect(nivelDaNuvemFina(4200, 5)).toBe(5);
  expect(nivelDaNuvemFina(4200, null)).toBeNull();
  expect(nivelDaNuvemFina(4500, 5)).toBeNull();
});

it('ladrilho ausente do índice dentro do recorte vira zero sem rede; fora do recorte não existe', async () => {
  // recorte das linhas 15 a 20: as linhas 21 e 22 da janela ficam fora dele
  const indice = {
    contrato: { ladoPx: LADO_DO_LADRILHO_FINO, bordaPx: 2 },
    cobertura: { 6: { linhas: [15, 20], colunas: [[78, 79], [0, 7]] } },
    niveis: { 6: ['6/18/3'] },
  };
  const buscar = vi.fn(async (url: string) => ({
    ok: true, url, json: async () => indice, blob: async () => new Blob(),
  }) as unknown as Response);
  const subidas: { x: number; y: number; bytes: Uint8Array }[] = [];
  const quemSobe = {
    initTexture: () => {}, capabilities: { maxTextureSize: 16384 },
    copyTextureToTexture: (fonte: THREE.DataTexture, _: THREE.Texture, __: null, destino: THREE.Vector2) => {
      subidas.push({ x: destino.x, y: destino.y, bytes: fonte.image.data as Uint8Array });
    },
  } as unknown as THREE.WebGLRenderer;
  const uniforms = uniformsDaNuvemFina();
  const nuvem = new NuvemFinaDoCorpo({
    pasta: '/pacote', uniforms, quemSobe, buscar,
    decodificar: async () => new Uint8Array(LADO_DO_LADRILHO_FINO ** 2).fill(200), agora: () => 0,
  });
  const lat = Math.PI * 0.033, lon = 2 * Math.PI * 0.043;
  const camera = new THREE.Vector3(-Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(1.064);
  for (let i = 0; i < 30; i++) {
    nuvem.atualizar(camera);
    await new Promise((fim) => setTimeout(fim, 0));
  }
  // só o índice e o único ladrilho com arquivo foram à rede
  expect(buscar.mock.calls.map(([url]) => url)).toEqual(['/pacote/indice.json', '/pacote/6/18/3.webp']);
  // as linhas 15 a 20 da janela (6 × 8 = 48 casas) subiram; as 21 e 22, fora do recorte, não
  expect(subidas).toHaveLength(48);
  const ausente = subidas.find((s) => s.x === cantoDaCasa({ nivel: 6, linha: 17, coluna: 2 }).x &&
    s.y === cantoDaCasa({ nivel: 6, linha: 17, coluna: 2 }).y)!;
  expect(ausente.bytes.every((b) => b === 0)).toBe(true);
  expect(subidas.filter((s) => s.bytes.some((b) => b === 200))).toHaveLength(1);
  expect(subidas.some((s) => s.y === cantoDaCasa({ nivel: 6, linha: 21, coluna: 0 }).y)).toBe(false);
  // validade: a casa da linha 21 segue em 0 (lê o mapa)
  const validade = uniforms.uValidadeDaNuvemFina.value.image.data as Uint8Array;
  expect(validade[(21 % 8) * 8 + 0]).toBe(0);
  nuvem.descartar();
});
