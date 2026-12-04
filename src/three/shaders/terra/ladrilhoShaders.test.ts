import { expect, it } from 'vitest';
import { TERRA_PROFUNDIDADE_FRAG, TERRA_VERT } from './superficieShaders';
import { LADRILHO_FRAG, LADRILHO_VERT, TROCAS_DO_LADRILHO } from './ladrilhoShaders';

it('cada troca do ladrilho tem âncora única na superfície funda, e desfeitas devolvem o texto de hoje', () => {
  for (const [ancora, troca] of TROCAS_DO_LADRILHO) {
    expect(TERRA_PROFUNDIDADE_FRAG.split(ancora), ancora).toHaveLength(2);
    expect(LADRILHO_FRAG).toContain(troca);
  }
  const desfeito = [...TROCAS_DO_LADRILHO].reverse()
    .reduce((texto, [ancora, troca]) => texto.replace(troca, ancora), LADRILHO_FRAG);
  expect(desfeito).toBe(TERRA_PROFUNDIDADE_FRAG);
});

it('acrescenta o detalhe, a fusão e a noite do ladrilho na superfície funda', () => {
  expect(LADRILHO_FRAG).toContain('albedo = clamp(albedo * mix(1.0, detalhe, uPesoDaCor), 0.0, 1.0);');
  // Assentada (peso 1) a noite lê só o ladrilho, como antes da fusão; a mistura só existe no meio.
  expect(LADRILHO_FRAG).toContain(
    'else if (uPesoDaNoite >= 1.0) noite = texture2D(uMapaNoiteDoLadrilho, vUvDaNoite).rgb;',
  );
});

it('o ar, o Sol que chega e a sombra das nuvens partem do chão levantado, e a normal sai da mesma altura', () => {
  for (const noRaioUm of [
    'transmitanciaDoSol(0.0,',
    'arAtePonto(uCamLocal * ESTICA, vLocal, 1.0,',
    'vec3 p = normSeguro(local);',
    'r * r - 1.0',
    '(r - 1.0) * RAIO_DO_AR_KM',
  ]) expect(LADRILHO_FRAG).not.toContain(noRaioUm);
  // o raio da casca nunca fica abaixo do chão: o radicando de sombraDasNuvens não chega a negativo
  expect(LADRILHO_FRAG).toContain('vec3 p = normSeguro(local) * (1.0 + clamp(vAlturaKm, 0.0, 8.85) / RAIO_DO_AR_KM);');
  expect(LADRILHO_FRAG).toContain('nRelevo = normSeguro(mix(nRelevo, nDaAltura, uPesoDaAltura));');
});

it('o vértice mantém os varyings da superfície, acrescenta os do ladrilho e levanta o chão em escala real', () => {
  const varyings = /varying \w+ \w+;/g;
  expect(LADRILHO_VERT.match(varyings)).toEqual([
    ...TERRA_VERT.match(varyings)!,
    'varying vec2 vUvDaCor;',
    'varying vec2 vUvDaNoite;',
    'varying vec2 vUvDaAltura;',
    'varying float vAlturaKm;',
  ]);
  expect(LADRILHO_VERT).toContain('vUvDaNoite = uv * uJanelaDaNoite.zw + uJanelaDaNoite.xy;');
  expect(LADRILHO_VERT).toContain('vLocal = direcao * (1.0 + vAlturaKm / 6378.137 - aSaia * 0.0016);');
  expect(LADRILHO_VERT).toContain('return (rg.r * 256.0 + rg.g - 1000.0) / 1000.0;');
});
