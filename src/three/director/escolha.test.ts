// Serve: chão — o clique acha o rótulo pelo texto desenhado, não só pela âncora; sem isso "Júpiter" clicado na ponta do nome não escolhe nada
// O CLIQUE ACHA O RÓTULO PELO TEXTO DESENHADO, não só pela âncora (07/09).
// Medido no juiz de a11y: a ponta de "Júpiter" ficava a 77 px da âncora
// numa tela de 1200 (fora do raio de 6%) e o clique ali não escolhia nada.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Escolha } from './escolha';
import { discoNoPonto, type OclusorDeRotulo, type StarLabel } from '../world/labels';

const TELA = { largura: 1200, altura: 800 };
const rotulo = (
  key: string,
  x: number,
  y: number,
  caixa?: { left: number; right: number; top: number; bottom: number },
  desenhado = true
): StarLabel =>
  ({
    key,
    name: key,
    x: x / TELA.largura,
    y: y / TELA.altura,
    opacity: 1,
    desenhado,
    caixaDaDisputa: caixa && { ...caixa, folga: 2 },
  }) as unknown as StarLabel;

const montar = (alvos: StarLabel[]) =>
  new Escolha({
    escada: {} as never,
    rotulos: { alvos } as never,
    fios: { fase: () => 'atlas', meta: () => undefined, tela: () => TELA },
  });

const jupiter = () =>
  rotulo('corpo:jupiter', 519, 158, { left: 530, right: 632, top: 141, bottom: 167 });

describe('o clique acha o rótulo pelo TEXTO desenhado', () => {
  it('a ponta de um nome longo escolhe o corpo dele, mesmo longe da âncora', () => {
    expect(montar([jupiter()]).chaveApontada(596 / 1200, 146 / 800)).toBe('corpo:jupiter');
  });

  it('perto da âncora continua valendo, sem caixa nenhuma', () => {
    expect(montar([rotulo('corpo:mars', 519, 158)]).chaveApontada(530 / 1200, 165 / 800)).toBe(
      'corpo:mars'
    );
  });

  it('fora da caixa e longe da âncora, nada', () => {
    expect(montar([jupiter()]).chaveApontada(900 / 1200, 600 / 800)).toBeNull();
  });

  it('rótulo NÃO desenhado não vale nem pela caixa', () => {
    const cortado = rotulo('corpo:saturn', 519, 158, { left: 530, right: 632, top: 141, bottom: 167 }, false);
    expect(montar([cortado]).chaveApontada(596 / 1200, 146 / 800)).toBeNull();
  });
});

// O DISCO VALE O NOME (30/12/2026): câmera na origem olhando −z, 90° de campo,
// então 1 de distância = 400 px por unidade na tela de 800 de altura
describe('o clique acha o astro pelo DISCO, com ou sem nome escrito', () => {
  const camera = new THREE.PerspectiveCamera(90, TELA.largura / TELA.altura, 0.01, 1000);
  camera.updateMatrixWorld();
  /** um corpo com o centro em (px, py) e `raioPx` de raio, a `d` de distância */
  const corpo = (chave: string | undefined, px: number, py: number, raioPx: number, d = 10): OclusorDeRotulo => ({
    x: ((px - 600) / 400) * d,
    y: ((400 - py) / 400) * d,
    z: -d,
    raio: (raioPx / 400) * d,
    chave,
  });
  const comDiscos = (alvos: StarLabel[], corpos: OclusorDeRotulo[], chaveEmFoco: string | null = null) => {
    const escolha = new Escolha({
      escada: { chaveEmFoco } as never,
      rotulos: { alvos } as never,
      fios: {
        fase: () => 'atlas',
        meta: () => undefined,
        tela: () => TELA,
        discoNoPonto: (x, y) => discoNoPonto(camera, corpos, x, y, TELA.largura, TELA.altura),
      },
    });
    return (px: number, py: number) => escolha.chaveApontada(px / 1200, py / 800);
  };

  it('no disco sem nome escolhe o corpo; fora dele, nada', () => {
    const em = comDiscos([], [corpo('corpo:saturn', 600, 400, 90)]);
    expect(em(670, 400)).toBe('corpo:saturn');
    expect(em(740, 400)).toBeNull();
  });

  it('o disco pequeno tem folga para o dedo, e o ponto sem disco não é alvo', () => {
    expect(comDiscos([], [corpo('corpo:io', 600, 400, 4)])(612, 400)).toBe('corpo:io');
    expect(comDiscos([], [corpo('corpo:io', 600, 400, 1)])(601, 400)).toBeNull();
  });

  it('com dois discos no ponto vale o da frente', () => {
    const lua = corpo('corpo:io', 620, 400, 12, 5);
    const pai = corpo('corpo:jupiter', 600, 400, 120, 10);
    expect(comDiscos([], [lua, pai])(622, 400)).toBe('corpo:io');
    expect(comDiscos([], [pai, lua])(560, 400)).toBe('corpo:jupiter');
    // a mesma lua atrás do planeta não se clica através dele
    expect(comDiscos([], [corpo('corpo:io', 620, 400, 12, 20), pai])(622, 400)).toBe('corpo:jupiter');
  });

  it('o texto do nome e a marca da lua ganham do disco; o nome só vizinho, não', () => {
    const disco = [corpo('corpo:jupiter', 519, 158, 80)];
    const texto = rotulo('corpo:io', 500, 200, { left: 530, right: 580, top: 141, bottom: 167 });
    expect(comDiscos([texto], disco)(550, 150)).toBe('corpo:io');
    expect(comDiscos([texto], disco)(505, 196)).toBe('corpo:io');
    expect(comDiscos([texto], disco)(519, 158)).toBe('corpo:jupiter');
  });

  it('o corpo em foco que enche o quadro não é alvo; de longe, é', () => {
    expect(comDiscos([], [corpo('corpo:mars', 600, 400, 300)], 'corpo:mars')(600, 400)).toBeNull();
    expect(comDiscos([], [corpo('corpo:mars', 600, 400, 300)], 'corpo:venus')(600, 400)).toBe('corpo:mars');
    expect(comDiscos([], [corpo('corpo:mars', 600, 400, 30)], 'corpo:mars')(600, 400)).toBe('corpo:mars');
  });
});
