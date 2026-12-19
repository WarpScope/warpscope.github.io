// Serve: chão — a faixa de guarda do campo e a porta ?nobloom continuam com o tamanho e o alcance que a auditoria mediu depois do buraco
// ============================================================
// AS DUAS GUARDAS DO PÓS — a faixa de guarda do campo (item 70) e a porta
// `?nobloom` (item 72).
//
// POR QUE ELE EXISTE, e a data é 25/08: as duas peças entraram na main SEM
// guarda nenhuma. A auditoria da etapa mediu o buraco com as reversões
// exatas — pôr `MARGEM_DO_CAMPO` de volta em 0, e devolver o segundo passe
// ao mundo dos vivos sob `?nobloom=1` — e as duas sabotagens passavam
// 2.254 de 2.254 testes. Conserto sem guarda é conserto que volta.
//
// A VARREDURA DE TEXTO é o idioma da casa para o que não roda sem GPU (o
// molde é `luzDaCasa.test.ts`): `Post` só se instancia com um
// `WebGLRenderer`, e um teste que precisa de GPU não é teste que roda no
// gate. O que se cobra aqui é o CONTRATO escrito no arquivo — que é
// exatamente o que as reversões da auditoria apagam.
// ============================================================
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { AMOSTRAS_DO_ALVO, AMOSTRAS_POR_TIER, MARGEM_DO_CAMPO, Post, criarSomaComRecorte } from './post';
import { PasseDaLente } from '../lente/passeDaLente';

const dustShaders = readFileSync(new URL('../shaders/dustShaders.ts', import.meta.url), 'utf8');

describe('a faixa de guarda do cobertor do campo (item 70)', () => {
  it('é MAIOR QUE ZERO — em zero o céu volta a apagar num passo de câmera', () => {
    // A REVERSÃO EXATA DA AUDITORIA. Medido na família `fov` do MB1, quadro
    // 1128×1080: com margem 0 o resíduo do passo 5 é 3,80 degraus contra o
    // teto de 0,34 + 2,00, e a luz do quadro cai 27,0% num passo só. Com
    // 128 o resíduo é 0,44 e a queda é 2,1%.
    expect(MARGEM_DO_CAMPO).toBeGreaterThan(0);
  });

  it('é MÚLTIPLO DE 32 — a pirâmide tem cinco mips e o mais grosso vive a 1/32', () => {
    // Não é gosto: margem fora do múltiplo desalinha a grade de texels de
    // algum nível contra a grade do quadro, e o INTERIOR — que este
    // conserto não quer mexer — passaria a se reamostrar sozinho.
    expect(MARGEM_DO_CAMPO % 32).toBe(0);
  });

  it('vale 128, que é o joelho medido da varredura', () => {
    // 0 → 3,80 · 32 → 2,14 · 64 → 2,84 · 96 → 0,85 · 128 → 0,51 · 192 →
    // 0,57 · 256 → 0,53 (pior resíduo da família `fov`, teto 2,34). De 96
    // para cima a curva assenta e 192/256 não compram nada; o preço é área
    // do passe mais caro do quadro, então o joelho é o número.
    expect(MARGEM_DO_CAMPO).toBe(128);
  });
});

describe('a soma com recorte (a armadilha do premultiplied)', () => {
  // AQUI NÃO SE VARRE TEXTO, e a razão é uma auditoria: a guarda anterior
  // era `expect(post).toMatch(/premultipliedAlpha: true/)`, e a sabotagem
  // `premultipliedAlpha: false // outrora premultipliedAlpha: true` PASSAVA
  // — a palavra seguia no arquivo, dentro de um comentário. Material do
  // three é objeto de CPU pura: dá para fabricar o MESMO que o passe usa e
  // perguntar a ele.
  const soma = criarSomaComRecorte();

  it('é PREMULTIPLICADA — sem isso o céu sai 28% mais escuro', () => {
    // A REVERSÃO EXATA: sem a flag o aditivo do three vira
    // `blendFunc(SRC_ALPHA, ONE)` e a cor entra MULTIPLICADA pelo alpha do
    // composite, que quase nunca vale 1. Medido na vista `fov-0` do MB1:
    // luz média do quadro 10,17 contra 14,10 bytes. E o MB1 APLAUDIA — um
    // cobertor mais fraco também tem menos pedestal para perder na borda —,
    // que é a lição mais cara desta etapa: **céu mais escuro parece
    // melhoria para um juiz de estabilidade**. Esta é a guarda.
    expect(soma.premultipliedAlpha).toBe(true);
  });

  it('e o resto do blend é o do `blendMaterial` que ela substituiu', () => {
    // a flag sozinha não diz nada: `premultipliedAlpha` só muda o
    // `blendFunc` de um material ADITIVO e TRANSPARENTE. Trocar o blending
    // apagaria a soma inteira com a flag intacta.
    expect(soma.blending).toBe(THREE.AdditiveBlending);
    expect(soma.transparent).toBe(true);
    expect(soma.depthTest).toBe(false);
    expect(soma.depthWrite).toBe(false);
  });
});

describe('o MSAA do alvo da cena (item 120, F1 · L6; resolvido uma vez desde o 144)', () => {
  it('são QUATRO amostras — o número da referência e o teto da placa', () => {
    // O literal deles (`{samples: 4}`, offset 261 634 do bundle) é também
    // o `MAX_SAMPLES` medido no ANGLE/Metal do M1: pedir 8 seria pedir 4
    // com outro nome.
    expect(AMOSTRAS_DO_ALVO).toBe(4);
  });

  it('a escada de tiers decide, e `performance` leva DUAS amostras', () => {
    // DUAS REVERSÕES DE UMA VEZ, e as duas foram fotografadas antes de o
    // número ser escolhido:
    //   · quatro em TODO tier — a tentadora. O preço está medido nesta
    //     máquina, +51% a +54% de tempo de quadro em dpr 2, e
    //     `performance` é justamente o tier de quem pediu para pagar
    //     menos (por `?q=` ou por auto-degradação abaixo de 34 fps).
    //   · ZERO em `performance` — o que esta obra entregou primeiro. Ali
    //     a fita vira UM pixel de dispositivo duro (FWHM 1,121 px) e o
    //     zoom mostra a escada que o item 83 nasceu para matar. Duas
    //     amostras devolvem FWHM 1,793 por +3,5 ms/quadro.
    expect(AMOSTRAS_POR_TIER.cinema).toBe(AMOSTRAS_DO_ALVO);
    expect(AMOSTRAS_POR_TIER.alta).toBe(AMOSTRAS_DO_ALVO);
    expect(AMOSTRAS_POR_TIER.performance).toBe(2);
    // e ela é MENOR que a dos outros dois: um `performance` que pagasse o
    // mesmo que o `cinema` não seria mais o tier barato
    expect(AMOSTRAS_POR_TIER.performance).toBeLessThan(AMOSTRAS_DO_ALVO);
    // ...e MAIOR que zero: sem amostra nenhuma volta a escada
    expect(AMOSTRAS_POR_TIER.performance).toBeGreaterThan(0);
  });
});

describe('o halo de contorno fundido no FILM_SHADER (C6)', () => {
  it('haloDaUi não usa pow() — base negativa em GLSL é comportamento indefinido (a mesma armadilha do NaN)', () => {
    const inicio = dustShaders.indexOf('vec3 haloDaUi(');
    const fim = dustShaders.indexOf('void main()', inicio);
    const corpo = dustShaders.slice(inicio, fim);
    expect(corpo).not.toMatch(/pow\(/);
  });
});

describe('o aquecimento do arranque leva a lente de cinema', () => {
  it('os quatro materiais de tela do reflexo entram em `warmupMaterials`, com e sem o knee', () => {
    const passeDaLente = new PasseDaLente(new THREE.PerspectiveCamera(50, 16 / 9));
    const ler = Object.getOwnPropertyDescriptor(Post.prototype, 'warmupMaterials')!.get!;
    const knee = { material: new THREE.ShaderMaterial() };
    expect(passeDaLente.materiaisDeTela).toHaveLength(4);
    expect(ler.call({ kneeOn: false, knee, passeDaLente })).toEqual(passeDaLente.materiaisDeTela);
    expect(ler.call({ kneeOn: true, knee, passeDaLente })).toEqual([knee.material, ...passeDaLente.materiaisDeTela]);
    passeDaLente.dispose();
  });
});
