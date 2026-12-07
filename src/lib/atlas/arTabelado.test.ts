// Serve: lei — o ar tabelado tem o branco no Sol fora do ar, cobre o visível inteiro e carrega a fonte de Bruneton intacta com a licença
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DEFINICOES_GLSL, PREFIXO_DA_FONTE } from '../../three/shaders/terra/bruneton/definicoesGlsl';
import { FUNCOES_GLSL } from '../../three/shaders/terra/bruneton/funcoesGlsl';
import {
  TAMANHOS_DA_FONTE,
  chaveDoAr,
  chaveDoPacote,
  desempacotarAr,
  empacotarAr,
  fatoresDoBranco,
  fnv1a64,
  pedidoDoArDaTerra,
  respostaAoSol,
  trios,
  type TabelasEmMeia,
} from './arTabelado';

const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');

describe('arTabelado — o ar de Bruneton (2017) da Terra', () => {
  it('o Sol fora do ar dá (1,1,1) depois do branco, pela mesma soma das passadas', () => {
    const { passadas } = pedidoDoArDaTerra();
    const w = respostaAoSol(passadas);
    const f = fatoresDoBranco(passadas);
    for (let k = 0; k < 3; k++) {
      expect(w[k]).toBeGreaterThan(0);
      expect(w[k] * f.irradiancia[k]).toBeCloseTo(1, 12);
      expect(w[k] * f.espalhamento[k]).toBeCloseTo(Math.PI, 12);
    }
  });

  it('os 15 comprimentos de onda vêm em 5 trios que cobrem 360–830 nm em fatias iguais', () => {
    const { lambdas, dLambda } = trios(15);
    const todos = lambdas.flat();
    expect(lambdas).toHaveLength(5);
    expect(todos[0] - dLambda / 2).toBeCloseTo(360, 9);
    expect(todos[14] + dLambda / 2).toBeCloseTo(830, 9);
    for (let i = 1; i < 15; i++) expect(todos[i] - todos[i - 1]).toBeCloseTo(dLambda, 9);
  });

  it('o GLSL vendorizado tem o aviso e difere da fonte (commit 34f14e745cff) só na função de fase e na transmitância guardada como τ', () => {
    for (const txt of [DEFINICOES_GLSL, FUNCOES_GLSL]) {
      expect(txt.startsWith(PREFIXO_DA_FONTE)).toBe(true);
      expect(txt).toContain('34f14e745cff948f4ca3157d1b62a445ffa7286f');
      expect(txt).toContain('Copyright (c) 2017 Eric Bruneton');
      expect(txt).toContain('Redistribution and use in source and binary forms');
    }
    expect(sha(DEFINICOES_GLSL.slice(PREFIXO_DA_FONTE.length))).toBe('fb7579bc25f7b22b19aaa479c2a009eb70875216062a58b329d1ca2f01b8794b');
    const fun = FUNCOES_GLSL.slice(PREFIXO_DA_FONTE.length);
    const ini = fun.indexOf('InverseSolidAngle MiePhaseFunction(');
    const fim = fun.indexOf('\n}', ini) + 2;
    // a troca da transmitância: tirados os ramos PROFUNDIDADE_OPTICA_NA_TABELA, o texto volta ao da fonte
    const antes = fun.slice(0, ini);
    expect(antes.split('#ifdef PROFUNDIDADE_OPTICA_NA_TABELA\n')).toHaveLength(3);
    const antesSemTroca = antes.replace(/#ifdef PROFUNDIDADE_OPTICA_NA_TABELA\n[\s\S]*?#else\n/g, '').replace(/#endif\n/g, '');
    expect(sha(antesSemTroca)).toBe('b8928c1d14e281b8118da039c6429d69453a9a8b616d6b694bbd6528dfd8dbd3');
    expect(sha(antes)).toBe('5e5a0701b494e904964731c0e516686daafe9d648c0454370880d0e641abb84c');
    expect(sha(fun.slice(fim))).toBe('3839041d5dcad938abb265dd83fb5e93585dfabb64998b80cb6cd7bae82d2387');
    // a troca: o ramo #else é o texto da fonte; o ramo FASE_HG é Henyey–Greenstein
    const mie = fun.slice(ini, fim);
    expect(mie).toContain('#ifdef FASE_HG\n  InverseSolidAngle k = 1.0 / (4.0 * PI * sr) * (1.0 - g * g);');
    const semTroca = mie.replace(/#ifdef FASE_HG\n[\s\S]*?#else\n/, '').replace('#endif\n', '');
    expect(sha(semTroca)).toBe('e512efe0557c93019cc68cc76ac17bce6cd9eff3683bb6dc2951a533f34ffb0f');
  });
});

describe('o pacote das tabelas prontas (Etapa 2)', () => {
  const T = TAMANHOS_DA_FONTE;
  const tabela = (n: number, semente: number) => Uint16Array.from({ length: n }, (_, i) => (i * 2654435761 + semente) & 0xffff);
  const t: TabelasEmMeia = {
    transmitancia: tabela(4 * T.TW * T.TH, 1),
    irradiancia: tabela(4 * T.IW * T.IH, 2),
    espalhamento: tabela(4 * T.NU * T.MU_S * T.MU * T.R, 3),
    minimo: [Math.fround(1.5e-7), Math.fround(2.25e-6), 0, Math.fround(-3.5e-9)],
  };
  const chave = '0123456789abcdef';
  const bin = empacotarAr(t, T, chave);

  it('empacotar → desempacotar devolve as três tabelas byte a byte, os quatro mínimos e a chave', () => {
    const volta = desempacotarAr(bin.slice().buffer, T);
    for (const k of ['transmitancia', 'irradiancia', 'espalhamento'] as const) {
      expect(Buffer.from(volta[k].buffer, volta[k].byteOffset, volta[k].byteLength).equals(Buffer.from(t[k].buffer))).toBe(true);
    }
    expect(volta.minimo).toEqual(t.minimo);
    expect(chaveDoPacote(bin.slice().buffer)).toBe(chave);
    expect(bin.length).toBe(56 + 8527872);
  });

  it('pacote truncado, de marca errada ou de dimensão errada é recusado (e a página HTML do servidor também)', () => {
    expect(() => desempacotarAr(bin.slice(0, bin.length - 2).buffer, T)).toThrow(/esperado/);
    const marca = bin.slice();
    marca[0] = 0x3c;
    expect(() => desempacotarAr(marca.buffer, T)).toThrow(/marca/);
    const dim = bin.slice();
    new DataView(dim.buffer).setUint32(4, T.TW + 1, true);
    expect(() => desempacotarAr(dim.buffer, T)).toThrow(/dimensões/);
    expect(() => desempacotarAr(new TextEncoder().encode('<!doctype html>').buffer, T)).toThrow(/esperado/);
  });

  it('a chave é FNV-1a de 64 bits, estável, e muda com um número do pedido ou com o texto de um shader', () => {
    expect(fnv1a64(new Uint8Array())).toBe('cbf29ce484222325');
    expect(fnv1a64(new TextEncoder().encode('a'))).toBe('af63dc4c8601ec8c');
    const p = pedidoDoArDaTerra();
    const f = fatoresDoBranco(p.passadas);
    const k = chaveDoAr(p, f, 'void main() {}');
    expect(chaveDoAr(pedidoDoArDaTerra(), fatoresDoBranco(p.passadas), 'void main() {}')).toBe(k);
    expect(k).toMatch(/^[0-9a-f]{16}$/);
    expect(chaveDoAr({ ...p, gDaNevoa: 0.71 }, f, 'void main() {}')).not.toBe(k);
    expect(chaveDoAr(p, f, 'void main() { }')).not.toBe(k);
  });
});
