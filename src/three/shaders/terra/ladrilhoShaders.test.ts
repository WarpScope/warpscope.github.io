import { expect, it } from 'vitest';
import { TERRA_PROFUNDIDADE_FRAG, TERRA_VERT } from './superficieShaders';
import { LADRILHO_FRAG, LADRILHO_VERT } from './ladrilhoShaders';

it('acrescenta o detalhe e troca a leitura da noite na superfície funda', () => {
  const varying = 'varying vec2 vUv;';
  const albedo = 'vec3 albedo = texture2D(uMapaDia, vUv).rgb;';
  const noite = 'texture2D(uMapaNoite, vUv).rgb';
  const noiteDoLadrilho = 'texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb';
  const declaracoes = `
varying vec2 vUvDaCor;
varying vec2 vUvDaNoite;
uniform sampler2D uMapaLadrilho;
uniform sampler2D uMapaNoiteDoLadrilho;
uniform float uPassoDoGloboNoLadrilho;`;
  const detalhe = `
  if (uPassoDoGloboNoLadrilho > 0.0) {
    vec2 gxDaCor = dFdx(vUvDaCor);
    vec2 gyDaCor = dFdy(vUvDaCor);
    vec2 pegadaX = vec2(max(uPassoDoGloboNoLadrilho, abs(gxDaCor.x) + abs(gyDaCor.x)), 0.0);
    vec2 pegadaY = vec2(0.0, max(uPassoDoGloboNoLadrilho, abs(gxDaCor.y) + abs(gyDaCor.y)));
    vec3 fino = texture2D(uMapaLadrilho, vUvDaCor).rgb;
    vec3 grosso = textureGrad(uMapaLadrilho, vUvDaCor, pegadaX, pegadaY).rgb;
    // Só a luminância (pesos do sRGB linear): a razão por canal ampliava o ruído de cor do JPEG.
    const vec3 PESOS_LUMA = vec3(0.2126, 0.7152, 0.0722);
    float detalhe = clamp((dot(fino, PESOS_LUMA) + 0.02) / (dot(grosso, PESOS_LUMA) + 0.02), 0.4, 2.2);
    albedo = clamp(albedo * detalhe, 0.0, 1.0);
  }`;
  expect(TERRA_PROFUNDIDADE_FRAG.split(varying)).toHaveLength(2);
  expect(TERRA_PROFUNDIDADE_FRAG.split(albedo)).toHaveLength(2);
  expect(TERRA_PROFUNDIDADE_FRAG.split(noite)).toHaveLength(2);
  expect(LADRILHO_FRAG).toContain(`${varying}${declaracoes}`);
  expect(LADRILHO_FRAG).toContain(`${albedo}${detalhe}`);
  expect(LADRILHO_FRAG).toContain(noiteDoLadrilho);
  expect(
    LADRILHO_FRAG
      .replace(declaracoes, '')
      .replace(detalhe, '')
      .replace(noiteDoLadrilho, noite),
  ).toBe(TERRA_PROFUNDIDADE_FRAG);
});

it('o vértice mantém os varyings da superfície e acrescenta os UVs da cor e da noite', () => {
  const varyings = /varying \w+ \w+;/g;
  expect(LADRILHO_VERT.match(varyings)).toEqual([
    ...TERRA_VERT.match(varyings)!,
    'varying vec2 vUvDaCor;',
    'varying vec2 vUvDaNoite;',
  ]);
  expect(LADRILHO_VERT).toContain('uniform vec4 uJanelaDaNoite;');
  expect(LADRILHO_VERT).toContain('vUvDaNoite = uv * uJanelaDaNoite.zw + uJanelaDaNoite.xy;');
});
