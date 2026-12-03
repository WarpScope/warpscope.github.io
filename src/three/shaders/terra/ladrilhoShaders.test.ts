import { expect, it } from 'vitest';
import { TERRA_PROFUNDIDADE_FRAG, TERRA_VERT } from './superficieShaders';
import { LADRILHO_FRAG, LADRILHO_VERT } from './ladrilhoShaders';

it('altera apenas o UV da leitura de cor da superfície funda', () => {
  expect(TERRA_PROFUNDIDADE_FRAG.split('varying vec2 vUv;')).toHaveLength(2);
  expect(TERRA_PROFUNDIDADE_FRAG.split('texture2D(uMapaDia, vUv).rgb')).toHaveLength(2);
  expect(LADRILHO_FRAG).toContain('varying vec2 vUvDaCor;');
  expect(LADRILHO_FRAG).toContain('texture2D(uMapaDia, vUvDaCor).rgb');
  expect(LADRILHO_FRAG
    .replace('\nvarying vec2 vUvDaCor;', '')
    .replace('texture2D(uMapaDia, vUvDaCor).rgb', 'texture2D(uMapaDia, vUv).rgb')
  ).toBe(TERRA_PROFUNDIDADE_FRAG);
});

it('o vértice mantém os varyings da superfície e acrescenta o UV da cor', () => {
  const varyings = /varying \w+ \w+;/g;
  expect(LADRILHO_VERT.match(varyings)).toEqual([
    ...TERRA_VERT.match(varyings)!,
    'varying vec2 vUvDaCor;',
  ]);
});
