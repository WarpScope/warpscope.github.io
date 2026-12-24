// A mesma data devolve sempre o mesmo lugar, venha antes ou depois de que
// data for, com a validade do cache vencida ou não. A chave antiga
// arredondava a data a 1e-5 dia (0,864 s): duas datas no mesmo balde
// recebiam o lugar da primeira que entrou, até a validade de 1 s de parede
// vencer — e então a mesma data mudava de lugar (pausado na descida para
// Saturno, a câmera saltava km).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MetaEfemerides } from './efemerides';
import { decodeEfemerides, MotorEfemerides } from './efemerides';

const DATA_DIR = fileURLToPath(new URL('../../../public/data/atlas/', import.meta.url));
const meta = JSON.parse(readFileSync(join(DATA_DIR, 'efemerides_meta.json'), 'utf8')) as MetaEfemerides;
const binNode = readFileSync(join(DATA_DIR, 'efemerides.bin'));
const tabelas = decodeEfemerides(
  binNode.buffer.slice(binNode.byteOffset, binNode.byteOffset + binNode.byteLength),
  meta
);

// Duas datas a 0,69 s uma da outra, no mesmo balde da chave antiga
// (Saturno anda ~6,7 km entre elas).
const A = 2461041.834196;
const B = 2461041.834204;
const DATAS = { A, B };
const exata = (jd: number) => new MotorEfemerides(tabelas).posicao('saturn', jd);

/** passos: data e quanto o relógio de parede anda (ms) ANTES de perguntar */
function conferir(passos: Array<[keyof typeof DATAS, number]>) {
  let agora = 1_000_000;
  const relogio = vi.spyOn(Date, 'now').mockImplementation(() => agora);
  const motor = new MotorEfemerides(tabelas);
  for (const [nome, espera] of passos) {
    agora += espera;
    expect(motor.posicao('saturn', DATAS[nome]), `${nome} após ${espera} ms`).toEqual(exata(DATAS[nome]));
  }
  relogio.mockRestore();
}

describe('MotorEfemerides: a mesma data, o mesmo lugar', () => {
  afterEach(() => vi.restoreAllMocks());

  it('as duas datas caem no mesmo balde antigo e são lugares diferentes', () => {
    expect(A.toFixed(5)).toBe(B.toFixed(5));
    expect(exata(A)).not.toEqual(exata(B));
  });

  it.each([
    ['A→B→A sem vencer', [['A', 0], ['B', 100], ['A', 100]]],
    ['B→A→B sem vencer', [['B', 0], ['A', 100], ['B', 100]]],
    ['A→B→A vencendo entre as chamadas', [['A', 0], ['B', 1500], ['A', 1500]]],
    ['B→A→B vencendo só no fim', [['B', 0], ['A', 300], ['B', 1200]]],
    ['A, espera > 1 s, A', [['A', 0], ['A', 1200]]],
    ['B, A, espera > 1 s, A', [['B', 0], ['A', 200], ['A', 1200]]],
  ] as Array<[string, Array<[keyof typeof DATAS, number]>]>)('%s', (_nome, passos) => {
    conferir(passos);
  });
});
