// Serve: chão — os literais de SOL_PARAMS e as cirurgias no texto do Sol vendorizado não divergem do que eram antes
// ============================================================
// Oráculo de `StellarParams` (Onda 3, fase 2).
//
// O que este arquivo guarda é UMA afirmação: a parametrização não mudou
// a instância 1. Cada campo de `SOL_PARAMS` é conferido contra o literal
// que estava solto dentro de `novoSol.ts` antes do `git mv` — os valores
// abaixo foram lidos do arquivo no commit 87d9b9b, não copiados da nova
// tabela (copiar da tabela testaria a tabela contra si mesma).
//
// O gate de verdade desta fase é o md5 do `ab-identidade`; isto aqui é o
// alarme BARATO, o que quebra em 200 ms em vez de 45 min de GPU — e o que
// diz POR QUE quebrou.
//
// Não instancia a classe: o construtor pede WebGLRenderer, câmera e
// `window.location.search`. O que se testa é o CONTRATO de parâmetros,
// que é puro.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SOL_PARAMS } from '../director/estrelasNoQuadro';
import * as THREE from 'three';
import { RAIO_ARTISTICO_DO_SOL_PC, RAIO_DO_SOL_NA_CENA, RAIO_SOL_PC } from '../escala';
import { EPOCA_JD_TDB } from './planetas/retrato2026';
import {
  RADIANCIA_DA_FOTOSFERA,
  blackbodyLinear,
  comprimir,
  radianciaDeTela,
  radianciaVisivelDeCorpoNegro,
} from '../luzDaCasa';
import {
  SOL_ROT_PERIOD_DAYS,
  StellarBody,
  anguloDoGiro,
  cirurgiaDaCoroaOcultavel,
  cirurgiaDasFitas,
  cirurgiaDaNormalDasEspiculas,
  cirurgiaDasParticulas,
  cirurgiaDaEstrela,
  cirurgiasDaFotosfera,
  eixosDasCelulasQuentes,
  forjaDe,
  glslDoAssadoDaForja,
  cirurgiaDaForma,
  cirurgiaDaFotosfera,
  cirurgiaDaMatiz,
  coroaOcultavel,
  epsilonDeSegmentoGlsl,
  formaDeRoche,
  gravidadeDaMalha,
  literalGlsl,
  pesoDoFiltro,
  rocheDe,
  rotSpeedFromPeriod,
  taxaDeErupcoesPelaAtividade,
  forcaDoVeu,
  pesoDaAsaLonga,
  tierDaEstrela,
  tomDoVeu,
  COR_DO_HIDROGENIO,
  RAIO_DA_FRENTE_DO_GAS,
  corDeLinhas,
} from './stellarBody';
import { uvMeshVertex } from './sol/common.js';
import { estrelaVisitavelPorNome } from '../../lib/atlas/estrelasVisitaveis';
import { pesoDaLisa, type RegiaoNaSuperficie } from './forjaDaEstrela';
import { gasDaEstrela } from './ventoDaEstrela';
import { K_MIN_RAIOS } from '../cinematic/atlasRig';

describe('SOL_PARAMS — a instância 1 reproduz os literais de antes', () => {
  it('raio: é o FÍSICO, pela fonte única do cadastro (F3)', () => {
    // até 2026-08-13 esta linha cobrava `WORLD.sunRadius` = 0,011 pc, o
    // raio artístico. A F3 trocou o raio de vez; o que o teste guarda é
    // que ele continua vindo de UM símbolo — e que esse símbolo é o
    // MESMO que o cadastro de escala divide por `RAIO_SOL_PC` para
    // acusar quem infla. Digitar 2,2567e-8 aqui deixaria o cadastro
    // cego para uma futura inflação.
    expect(SOL_PARAMS.radiusPc).toBe(RAIO_DO_SOL_NA_CENA);
    expect(SOL_PARAMS.radiusPc).toBe(RAIO_SOL_PC);
    expect(SOL_PARAMS.radiusPc / 0.011).toBeCloseTo(2.0515e-6, 10);
    // e a escala do group acompanha: raio / 2,2 (DONOR_RADIUS)
    expect(SOL_PARAMS.radiusPc / 2.2).toBe(RAIO_SOL_PC / 2.2);
  });

  it('rotação: o período devolve EXATAMENTE o 0,042 do doador', () => {
    // não `toBeCloseTo` — a igualdade tem de ser de bit. Um ULP aqui
    // seria regressão de md5 assim que o relógio voltasse a andar.
    expect(rotSpeedFromPeriod(SOL_PARAMS.rotPeriodDays)).toBe(0.042);
    expect(SOL_PARAMS.rotPeriodDays).toBe(SOL_ROT_PERIOD_DAYS);
    expect(SOL_ROT_PERIOD_DAYS).toBe(25.38);
  });

  it('rotação: a âncora é a RELAÇÃO — meio período gira o dobro', () => {
    expect(rotSpeedFromPeriod(SOL_ROT_PERIOD_DAYS / 2)).toBeCloseTo(0.084, 12);
    expect(rotSpeedFromPeriod(SOL_ROT_PERIOD_DAYS * 4)).toBeCloseTo(0.0105, 12);
  });

  it('o giro com relógio de cena é a DATA: mesmo instante, mesma face, venha de onde vier', () => {
    const P = SOL_ROT_PERIOD_DAYS;
    const jd = EPOCA_JD_TDB + 9.3;
    // o ângulo anterior e o tempo de tela não entram: duas sessões que
    // chegam ao mesmo instante do filme por caminhos diferentes batem
    const a = anguloDoGiro(0, 0.042, 0.016, jd, P);
    expect(anguloDoGiro(5.7, 0.042, 0.1, jd, P)).toBe(a);
    // ω·(JD − JD0)·86400 com ω = 2π/(P·86400), reduzido a uma volta
    expect(a).toBeCloseTo((2 * Math.PI * 9.3) / P, 8);
    expect(anguloDoGiro(0, 0.042, 0, jd + P, P)).toBeCloseTo(a, 9);
    // na época da casa (a data da abertura do galáctico) é o de nascença
    expect(anguloDoGiro(1.2, 0.042, 0.016, EPOCA_JD_TDB, P)).toBe(0);
    // sem relógio (Atlas, voo livre) é o de sempre, bit a bit: soma o passo de tela
    expect(anguloDoGiro(1.25, 0.042, 0.016, null, P)).toBe(1.25 + 0.042 * 0.016);
    expect(anguloDoGiro(1.25, 0.042, 0.016, NaN, P)).toBe(1.25 + 0.042 * 0.016);
    // período inválido não gira
    expect(anguloDoGiro(0.5, 0, 0.016, jd, 0)).toBe(0.5);
  });

  it('rotação: período inválido não gira (0), nunca NaN', () => {
    expect(rotSpeedFromPeriod(0)).toBe(0);
    expect(rotSpeedFromPeriod(-1)).toBe(0);
    expect(rotSpeedFromPeriod(NaN)).toBe(0);
    expect(rotSpeedFromPeriod(Infinity)).toBe(0);
  });

  it('inclinação, semente e prefixo dos knobs batem os literais antigos', () => {
    expect(SOL_PARAMS.tiltRad).toBe(0.1265); // ~7,25°
    expect(SOL_PARAMS.seed).toBe(20260803);
    expect(SOL_PARAMS.knobPrefix).toBe('sol');
  });

  it('corpo fora de quadro NÃO envelhece (item 16)', () => {
    // O ORÁCULO É A ORDEM, e ela não tem como ser provada sem GPU: o
    // `update` real precisa de um renderer. Então se cobra a ORDEM NO
    // FONTE, no precedente do teste que lê `stopsDoGloboEmFoco` em selo.test.
    // Até 21/08 o relógio rápido era somado ANTES do retorno de
    // invisibilidade, e o Sol reaparecia com um salto de tudo o que
    // "viveu" enquanto ninguém o via.
    const fonte = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    const corpoDoUpdate = fonte.slice(fonte.indexOf('  update(time: number'));
    const retorno = corpoDoUpdate.indexOf('if (!this.group.visible) return;');
    const relogio = corpoDoUpdate.indexOf('ctx.elapsed += delta;');
    expect(retorno).toBeGreaterThan(0);
    expect(relogio).toBeGreaterThan(retorno);
    // e ele é somado UMA vez só — duas somas seriam a volta do defeito
    expect(corpoDoUpdate.split('ctx.elapsed += delta;').length - 1).toBe(1);
  });

  it('a instância não conhece mais o roteiro: a dramaturgia saiu do corpo', () => {
    // O ORÁCULO ANTIGO cobrava aqui quatro números — as fases 0,02/0,50 e
    // a janela 5/29 s — e a aritmética `(1 + 0,02 − 0,35)·1800 = 1206`,
    // que era a semente do acumulador de fase. Ele foi REESCRITO, não
    // contornado: os quatro campos morreram do `StellarParams` no item 5
    // (21/08), porque um corpo estelar não tem por que saber em que
    // segundo do filme ele está. A dose que os substituiu tem oráculo
    // próprio (`director/doseDoSol.test.ts`) e a fase tem o dela
    // (`estrela/cicloDeAtividade.test.ts`).
    const campos = Object.keys(SOL_PARAMS);
    expect(campos).not.toContain('cyclePhaseMin');
    expect(campos).not.toContain('cyclePhaseMax');
    expect(campos).not.toContain('dramaT0');
    expect(campos).not.toContain('dramaT1');
  });

  it('os 3 streams derivados da semente-mãe continuam nos mesmos XOR', () => {
    expect(SOL_PARAMS.seed ^ 0x59075eed).toBe(20260803 ^ 0x59075eed);
    expect(SOL_PARAMS.seed ^ 0x5eedc0de).toBe(20260803 ^ 0x5eedc0de);
    expect(SOL_PARAMS.seed ^ 0x00c0e5ed).toBe(20260803 ^ 0x00c0e5ed);
  });

  it('os 14 knobs são a tabela do doador, valor por valor', () => {
    expect(SOL_PARAMS.knobs).toEqual({
      spots: 1, cycle: 1, lapse: 0, speed: 1, pmode: 0,
      plageglow: 0.35, halo: 0.55, ray: 0.9, cact: 0.5,
      // cme 1,4 e não os 0,9 do doador: recalibrado contra o nosso ACES
      loops: 0.55, fprom: 0.55, cvol: 0.5, cme: 1.4, edu: 0,
    });
  });

  it('activityLevel = 1 é NEUTRO por multiplicação, bit a bit', () => {
    // o construtor faz `kn.spots *= activityLevel` ANTES do override de
    // URL; com 1 o produto é o mesmo bit, e é por isso que a promoção
    // não move um pixel
    expect(SOL_PARAMS.activityLevel).toBe(1);
    expect(SOL_PARAMS.knobs.spots * SOL_PARAMS.activityLevel).toBe(1);
    expect(SOL_PARAMS.knobs.cycle * SOL_PARAMS.activityLevel).toBe(1);
    // e o parâmetro é VIVO: metade da atividade, metade dos dois knobs
    expect(SOL_PARAMS.knobs.spots * 0.5).toBe(0.5);
  });

  it('teffK é lido pela lei e pela gravidade; dinamo é o PORTÃO DA ATMOSFERA MAGNÉTICA (12/11)', () => {
    expect(SOL_PARAMS.teffK).toBe(5772);
    expect(SOL_PARAMS.dinamo).toBe(true);
    const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    // o estado da lei, o avermelhamento do limbo, a régua de Planck e a
    // borda do contínuo, a média da gravidade (`operarAFotosfera`) e a regra
    // da Forja (`forjaDe`), o peso e o polo da ponta do pico, o tom do véu e
    // o fator tonal da casca pela rampa da lisa (`criarABordaDifusa`)
    expect(src.match(/p\.teffK/g)).toHaveLength(10);
    // sem envelope convectivo não há dínamo: o construtor (`semDinamo`) e
    // o tier da estrela (`tierDaEstrela`) leem o campo
    expect(src).toContain('this.semDinamo = !params.dinamo;');
  });
});

describe('o que NÃO foi promovido está declarado, não escondido', () => {
  const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');

  it('o 2.2 do doador segue duplicado em sol/sun.js — e o texto diz isso', () => {
    // D5: os 14 vendorizados ficam intocados, então o raio interno do
    // doador continua sendo DOIS literais que precisam concordar à mão.
    // Se alguém "consertar" um dos lados sem o outro, quebra em silêncio;
    // este teste garante ao menos que o aviso continua no lugar.
    const sunJs = readFileSync(new URL('./sol/sun.js', import.meta.url), 'utf8');
    expect(sunJs).toContain('var SUN_RADIUS = 2.2;');
    expect(src).toContain('const DONOR_RADIUS = 2.2;');
    expect(src).toContain('sol/sun.js:13');
  });

  it('a paleta H-alfa e a captura de câmera do CME estão nomeadas', () => {
    expect(src).toContain('PALETA H-alfa');
    expect(src).toContain('sol/cme.js:10');
  });
});

// ============================================================
// AS DUAS PONTES DE ESCALA PARA O GLSL (F1 da onda do Sol real).
//
// Este bloco é o TESTE-AGULHA das duas quebras SILENCIOSAS — as que não
// dão erro de compilação, não escrevem no console e só se manifestam
// como ausência na tela. Sem ele, trocar o raio do Sol apaga a coroa e a
// ejeção de massa e ninguém fica sabendo.
//
// A varredura textual dos dois arquivos vendorizados existe pelo mesmo
// motivo do resto da casa: se alguém "limpar" o `||` lá dentro e voltar
// ao `.toFixed(6)` cru, isto reprova ANTES de a GPU calar.
// ============================================================
describe('F1 — as pontes de escala para o texto do shader', () => {
  const RAIO_SOL_FISICO_PC = 2.2566840209436597e-8;

  describe('literalGlsl', () => {
    it('AGULHA: o raio físico NÃO pode virar "0.000000"', () => {
      // a quebra, escrita: é isto que o caminho herdado faz
      expect((RAIO_SOL_FISICO_PC).toFixed(6)).toBe('0.000000');
      // e é isto que a ponte impede
      const literal = literalGlsl(RAIO_SOL_FISICO_PC);
      expect(literal).not.toBe('0.000000');
      expect(Number(literal)).toBeGreaterThan(0);
    });

    it('AGULHA: o literal volta ao MESMO float32 — senão o raio mente', () => {
      expect(Math.fround(Number(literalGlsl(RAIO_SOL_FISICO_PC)))).toBe(
        Math.fround(RAIO_SOL_FISICO_PC)
      );
    });

    it('o literal é float de GLSL válido (ponto decimal E expoente)', () => {
      expect(literalGlsl(RAIO_SOL_FISICO_PC)).toMatch(/^\d\.\d+e[-+]?\d+$/);
    });

    it('o raio ARTÍSTICO devolvia a string de sempre, byte a byte', () => {
      // foi por causa desta linha que a porta da F1 pôde entrar sem
      // custar um pixel: com o raio de então, a forma fixa de 6 casas
      // voltava ao mesmo float32. O caso fica como registro — o raio
      // saiu de cena, a regra do formatador não.
      expect(literalGlsl(RAIO_ARTISTICO_DO_SOL_PC)).toBe(RAIO_ARTISTICO_DO_SOL_PC.toFixed(6));
      expect(literalGlsl(RAIO_ARTISTICO_DO_SOL_PC)).toBe('0.011000');
    });

    it('nem infinito, nem NaN, nem zero no denominador do cme', () => {
      // `1.0/SUN_R` (cme.js) com SUN_R = 0 é o segundo estrago
      expect(1 / Number(literalGlsl(RAIO_SOL_FISICO_PC))).toBeLessThan(Infinity);
    });
  });

  describe('epsilonDeSegmentoGlsl', () => {
    it('O RAMO LITERAL MORREU NA F3, como o comentário dele prometia', () => {
      // "quando a F3 tirar o raio artístico de cena, este ramo morre
      // junto com ele" — e morreu. Sobra a lei proporcional, e ela
      // devolve para o raio artístico um texto que vale o MESMO float32
      // que o `1e-4` de sempre: a lei generalizou o caso, não o trocou.
      const fonte = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
      expect(fonte).not.toContain("return '1e-4';");
      expect(Math.fround(Number(epsilonDeSegmentoGlsl(RAIO_ARTISTICO_DO_SOL_PC)))).toBe(
        Math.fround(1e-4)
      );
    });

    it('AGULHA: no raio físico o limiar cai proporcional, não fica em 1e-4', () => {
      // a travessia do volume de coroa no raio real mede ~1,3e-7 pc;
      // com o limiar herdado (1e-4) TODO raio desiste antes do 1º passo
      const eps = Number(epsilonDeSegmentoGlsl(RAIO_SOL_FISICO_PC));
      const travessiaPc = RAIO_SOL_FISICO_PC * 2 * 2.9; // ~2,9 R de CVOL_ROUT
      expect(1e-4).toBeGreaterThan(travessiaPc); // a quebra, escrita
      expect(eps).toBeLessThan(travessiaPc); // e a ponte
      expect(eps).toBeGreaterThan(0);
    });

    it('a proporção com o raio é a herdada, não um número novo', () => {
      // EM FLOAT32, que é onde o literal vai viver. O texto carrega 9
      // casas decimais e não volta em double bit a bit (erra por ~6e-13,
      // mil vezes abaixo de um ULP de float32 nessa faixa) — cobrar
      // igualdade de double aqui seria exigir uma precisão que a GPU nem
      // tem, e reprovaria a ponte certa. A primeira versão deste teste
      // cobrava double e reprovou; o defeito era da régua, não da ponte.
      const eps = Number(epsilonDeSegmentoGlsl(RAIO_SOL_FISICO_PC));
      expect(Math.fround(eps / RAIO_SOL_FISICO_PC)).toBe(
        Math.fround(1e-4 / RAIO_ARTISTICO_DO_SOL_PC)
      );
    });
  });

  describe('os dois arquivos vendorizados consomem as pontes', () => {
    const ler = (f: string) =>
      readFileSync(new URL(`./sol/${f}`, import.meta.url), 'utf8');

    for (const arquivo of ['coronaVolume.js', 'cme.js']) {
      it(`${arquivo} lê ctx.SUN_R_GLSL antes do toFixed herdado`, () => {
        expect(ler(arquivo)).toContain('ctx.SUN_R_GLSL ||');
      });

      it(`${arquivo} lê ctx.SEG_EPS_GLSL no guarda de segmento`, () => {
        expect(ler(arquivo)).toContain("ctx.SEG_EPS_GLSL || '1e-4'");
      });

      it(`${arquivo} NÃO tem mais o 1e-4 absoluto solto no guarda`, () => {
        // a regressão exata que se quer impedir: alguém "limpa" o `||`
        expect(ler(arquivo)).not.toContain('if (t1 <= t0 + 1e-4)');
      });
    }
  });
});

// ============================================================
// F2 — A CIRURGIA DA FOTOSFERA (onda da luz).
//
// A malha emite ~1 e o ponto deposita ~2,7e10 para a mesma superfície.
// A F2 põe a malha na unidade da casa reescrevendo o texto do fragment
// do vendorizado NO PONTO DE USO — sem abrir `sol/sun.js`, que este
// arquivo pina linha por linha logo acima.
//
// Uma cirurgia de texto tem UM modo de falhar que não dá erro: a âncora
// muda de forma no vendorizado e a operação vira no-op silencioso (ou,
// pior, acha meio texto e escreve GLSL inválido). Por isso os testes
// abaixo leem o arquivo REAL: o alarme toca no `npm test`, em 200 ms,
// e não numa captura de GPU meia hora depois.
// ============================================================
describe('F2 — a fotosfera na unidade, por cirurgia de texto', () => {
  const sunJs = readFileSync(new URL('./sol/sun.js', import.meta.url), 'utf8');
  const ALVO = 'gl_FragColor = vec4(color * uWorldFade, 1.0);';
  /** o fator REAL da instância 1, pela PONTE DE UNIDADES — a mesma escrita
   *  que `stellarBody.ts` usa no material e que o invariante da troca cobra
   *  em `luzDaCasa.test.ts`. Se a lei tiver duas escritas, é aqui que se vê. */
  const FATOR = radianciaDeTela(RADIANCIA_DA_FOTOSFERA, RAIO_SOL_PC);

  /** um fragment de mentira com a MESMA última linha do de verdade */
  const fragmentFalso = ['vec3 color = vec3(1.0);', `  ${ALVO}`, '}'].join('\n');

  it('AGULHA: a âncora existe no vendorizado REAL, e uma só vez', () => {
    // se `sol/sun.js` reescrever esta linha, a F2 perde o ponto de
    // entrada — e é AQUI que se descobre, não na tela
    expect(sunJs).toContain(ALVO);
    expect(sunJs.match(/gl_FragColor = vec4\(color \* uWorldFade, 1\.0\);/g)).toHaveLength(1);
    // e o alvo é o mesmo texto que a cirurgia procura (o arquivo de
    // produção não expõe a constante; a igualdade se prova por uso)
    expect(() => cirurgiaDaFotosfera(sunJs, FATOR, 300)).not.toThrow();
  });

  it('a cirurgia injeta a curva, o fator e o FILTRO — cada um UMA vez', () => {
    const novo = cirurgiaDaFotosfera(fragmentFalso, FATOR, 300);
    // o fator entra como EXPOENTE do filtro: g = 1 devolve o fator
    // inteiro (radiância verdadeira), g = 0 devolve 1 (a paleta autorada)
    expect(novo).toContain(`comprimir3(color * pow(${literalGlsl(FATOR)}, uFiltroSolar)`);
    expect(novo).toContain('* uWorldFade, 1.0);');
    // e o uniform é DECLARADO junto, uma vez só — sem a declaração o
    // fragment nem compila, e com duas também não
    expect(novo.match(/uniform float uFiltroSolar;/g)).toHaveLength(1);
    // a definição da curva vem do endereço único (`shaders/common.ts`) e
    // entra uma vez só: duas definições de `asinh3` não compilam
    expect(novo.match(/vec3 asinh3\(vec3 v\)/g)).toHaveLength(1);
    expect(novo.match(/vec3 comprimir3\(vec3 x, float b\)/g)).toHaveLength(1);
    // e a linha antiga não sobrou junto com a nova
    expect(novo).not.toContain(ALVO);
  });

  it('as duas pontas do filtro, no espelho em CPU: verdadeira ↔ autorada', () => {
    // g = 1: o expoente devolve o fator INTEIRO — é a F2 crua, bit a bit
    expect(Math.pow(FATOR, 1)).toBe(FATOR);
    // g = 0: `pow(x, 0)` é 1 EXATO, e a emissão volta a ser a cor da
    // paleta H-alfa (o override declarado da Lei §E3). O que sobra da
    // cirurgia é `comprimir3(color, β)` — e nessa faixa a curva é
    // identidade a menos de um centésimo de milésimo: a superfície
    // autorada volta INTACTA, não "parecida"
    expect(Math.pow(FATOR, 0)).toBe(1);
    for (const cor of [0.5, 1, 1.7, 2.4]) {
      expect(comprimir(cor * Math.pow(FATOR, 0), 300)).toBeCloseTo(cor, 4);
      expect(Math.abs(1 - comprimir(cor, 300) / cor)).toBeLessThan(1e-4);
    }
    // e o MEIO da rampa é o meio em STOPS (raiz do fator), não o meio
    // aritmético — é toda a diferença entre `pow` e um `mix` linear:
    // o `mix` no meio ainda estaria a menos de uma magnitude do topo
    expect(Math.pow(FATOR, 0.5)).toBeCloseTo(Math.sqrt(FATOR), 0);
    expect(2.5 * Math.log10(FATOR / Math.pow(FATOR, 0.5))).toBeCloseTo(13.0, 1);
    expect(2.5 * Math.log10(FATOR / (1 + 0.5 * (FATOR - 1)))).toBeLessThan(1);
  });

  it('o fator é ~2,7e10 e vira literal float VÁLIDO de GLSL', () => {
    // o número não se digita em lugar nenhum: sai da mesma função que
    // `escala.ts` usa para declarar a dívida em `fatorDeBrilho`
    expect(FATOR).toBeGreaterThan(2e10);
    expect(FATOR).toBeLessThan(4e10);
    // ponto decimal (com ou sem expoente) — um inteiro cru seria `int`
    // em GLSL e a multiplicação por `vec3` nem compilaria
    expect(literalGlsl(FATOR)).toMatch(/^\d+\.\d+(e[-+]?\d+)?$/);
    expect(Math.fround(Number(literalGlsl(FATOR)))).toBe(Math.fround(FATOR));
  });

  it('ÂNCORA AUSENTE LANÇA — nunca no-op silencioso', () => {
    expect(() => cirurgiaDaFotosfera('void main() { }', FATOR, 300)).toThrow(
      /cirurgiaDaFotosfera/
    );
    // e a mensagem diz ONDE procurar, que é o que separa um erro de um susto
    expect(() => cirurgiaDaFotosfera('void main() { }', FATOR, 300)).toThrow(/sol\/sun\.js/);
  });

  it('DUAS VEZES REPROVA — aplicar o fator ao quadrado tem de doer', () => {
    // depois da cirurgia a âncora não existe mais, então a segunda
    // passada cai no mesmo erro alto. É a resposta certa: engolir a
    // segunda chamada em silêncio elevaria a emissão ao quadrado
    const uma = cirurgiaDaFotosfera(fragmentFalso, FATOR, 300);
    expect(() => cirurgiaDaFotosfera(uma, FATOR, 300)).toThrow(/cirurgiaDaFotosfera/);
  });

  it('LEI SEM PORTA (M1): a cirurgia roda com a curva, e SÓ a curva a guarda', () => {
    const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    // a porta `?bfoto=` morreu no M1 (regra iv do §4 da LEI-DA-ESTRELA):
    // nenhum ramo de runtime devolve a paleta crua — o lado A vive nas
    // capturas versionadas. O que FICA é a trava do half-float: com
    // `?bemis=0` a curva é identidade, e identidade sobre 2,7e10 é o
    // buffer saturado — o quadro branco que a onda existe para consertar.
    expect(src).not.toMatch(/lerPortaFotosfera/);
    expect(src).toContain('if (BETA_DA_EMISSAO > 0) {');
    // a cirurgia é CHAMADA uma vez só no arquivo (a outra ocorrência do
    // nome é a definição), e a chamada é a que escreve no material
    expect(src.match(/= cirurgiaDaFotosfera\(/g)).toHaveLength(1);
    expect(src).toContain('mat.fragmentShader = cirurgiaDaFotosfera(');
    // e o β é o DOS PONTOS, importado, não uma segunda leitura da URL
    expect(src).toContain("import { BETA_DA_EMISSAO } from '../shaders/starShaders';");
    expect(src).not.toMatch(/get\(\s*'bemis'\s*\)/);
    // o uniform do filtro nasce DENTRO do mesmo ramo da curva, no objeto
    // de uniforms do material (o que `sun.js` deu ao ShaderMaterial)
    expect(src).toContain('ctx.sunUniforms.uFiltroSolar = { value: 1 };');
    expect(src).toContain('this.filtroSolarLigado = true;');
  });
});

// ============================================================
// F2 — O FILTRO SOLAR DECLARADO (a segunda metade da onda).
//
// O construtor de `StellarBody` pede WebGLRenderer e 14 subsistemas de
// GPU; `escreverFiltroSolar`, não — ele só mexe em três campos de
// estado. Então o teste chama o MÉTODO REAL sobre um `this` de mentira
// com esses três campos. Não é um clone da lógica (que provaria a si
// mesmo): é a função de produção, com o mesmo corpo que roda 60×/s.
// ============================================================
describe('F2 — o filtro solar: clamp, cache e no-op de porta fechada', () => {
  /** o mínimo de `this` que o método toca */
  const fingir = (ligado: boolean) => ({
    filtroSolarLigado: ligado,
    filtroSolarAnterior: 1,
    ctx: { sunUniforms: { uFiltroSolar: { value: 1 } } },
  });
  type Falso = ReturnType<typeof fingir>;
  const escrever = (alvo: Falso, g: number) =>
    (StellarBody.prototype.escreverFiltroSolar as (this: unknown, g: number) => void).call(alvo, g);

  it('escreve o g no uniform, e CLAMPA nas duas pontas', () => {
    const s = fingir(true);
    escrever(s, 0.25);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0.25);
    escrever(s, -7);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0);
    escrever(s, 42);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(1);
    // e as pontas são EXATAS: 0 é `pow(fator, 0) = 1`, a paleta autorada
    // intacta, e 1 é o fator inteiro. Um 0,999 na ponta deixaria a
    // superfície 1,06× brilhante "quase" no lugar certo
    escrever(s, 0);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0);
  });

  it('CACHEIA: valor repetido não volta a escrever no uniform', () => {
    // o precedente é o `uGain` de `planetas.ts` — o g fica parado em 1 na
    // viagem inteira e só acorda no fim da aproximação
    const s = fingir(true);
    escrever(s, 0.4);
    s.ctx.sunUniforms.uFiltroSolar = { value: 999 }; // sentinela
    escrever(s, 0.4);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(999);
    escrever(s, 0.4000001);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0.4000001);
  });

  it('PORTA FECHADA é no-op SILENCIOSO — o director chama sempre', () => {
    // sem `?bfoto=1` a cirurgia não rodou e o uniform não existe no
    // material; lançar aqui transformaria o caso de PRODUÇÃO em erro por
    // quadro. A prova é dupla: nada muda e nada estoura, mesmo sem o
    // uniform no objeto
    const s = fingir(false);
    expect(() => escrever(s, 0)).not.toThrow();
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(1);
    const semUniforme = { ...fingir(false), ctx: { sunUniforms: {} } };
    expect(() => escrever(semUniforme as unknown as Falso, 0.3)).not.toThrow();
  });

  it('valor ENVENENADO não é escrito — NaN pintaria o disco de lixo', () => {
    const s = fingir(true);
    escrever(s, 0.6);
    escrever(s, Number.NaN);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0.6);
    escrever(s, Number.POSITIVE_INFINITY);
    expect(s.ctx.sunUniforms.uFiltroSolar.value).toBe(0.6);
  });
});

// ============================================================
// F4 — A COROA ATRÁS DE UM CORPO (o anel laranja pintado sobre a Terra
// no último plano do filme solar). Mesma regra da F2: a cirurgia é de
// texto sobre o vendorizado, e a agulha lê os arquivos REAIS.
// ============================================================
describe('F4 — a coroa testa profundidade contra os globos, na frente do próprio Sol', () => {
  /** a escrita de posição dos dois raymarches, linha do array do vendorizado */
  const ESCRITA_DO_RAYMARCH = "'  gl_Position = projectionMatrix * viewMatrix * w;',";
  const vertexDoRaymarch = [
    'varying vec3 vWorld;',
    'void main(){',
    '  vec4 w = modelMatrix * vec4(position, 1.0);',
    '  vWorld = w.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * w;',
    '}',
  ].join('\n');

  it('AGULHA: os três planos têm UMA escrita de gl_Position no vertex, e a cirurgia a acha', () => {
    // o plano de raias usa o vertex comum; volume e CME, o do raymarch
    expect(() => cirurgiaDaCoroaOcultavel(uvMeshVertex, RAIO_SOL_PC)).not.toThrow();
    for (const arquivo of ['./sol/coronaVolume.js', './sol/cme.js']) {
      const js = readFileSync(new URL(arquivo, import.meta.url), 'utf8');
      expect(js.split(ESCRITA_DO_RAYMARCH)).toHaveLength(2);
    }
    expect(() => cirurgiaDaCoroaOcultavel(vertexDoRaymarch, RAIO_SOL_PC)).not.toThrow();
  });

  it('só o z muda: a escrita original fica, x/y/w e varyings não são tocados', () => {
    const novo = cirurgiaDaCoroaOcultavel(vertexDoRaymarch, RAIO_SOL_PC);
    expect(novo.match(/gl_Position = projectionMatrix \* viewMatrix \* w;/g)).toHaveLength(1);
    expect(novo).toContain('vWorld = w.xyz;');
    // uma escrita de z por convenção de profundidade: só uma das duas compila
    const [invertida, comum] = novo.split('#else');
    expect(invertida).toContain('#ifdef USE_REVERSED_DEPTH_BUFFER');
    expect(invertida.match(/gl_Position\.z = /g)).toHaveLength(1);
    expect(comum.match(/gl_Position\.z = /g)).toHaveLength(1);
    expect(novo).not.toMatch(/gl_Position\.(x|y|w|xy|xyz|xyw)\s*=/);
    // a metade do caminho, o plano tangente com folga de 5 % do raio (de
    // perto) e o teto de quatro degraus antes do fundo — o da sonda do clarão
    expect(novo).toContain('min(0.5 * zCoroaCentro, zCoroaCentro - ' + literalGlsl(RAIO_SOL_PC * 1.05) + ')');
    expect(novo).toContain('min(zCoroaDepois, 1.0 - 4.8e-7)');
    const clarao = readFileSync(new URL('./clarao.ts', import.meta.url), 'utf8');
    expect(clarao).toContain('gl_Position.w * (1.0 - 4.8e-7)');
    // nunca puxa para trás nem desfaz o recorte de near/far
    expect(novo).toContain('clamp(zCoroaDepois, -1.0, zCoroaAntes)');
    expect(novo).toContain('zCoroaAntes >= -1.0 && zCoroaAntes <= 1.0');
  });

  it('âncora ausente, repetida ou cirurgia dupla LANÇA — nunca no-op silencioso', () => {
    expect(() => cirurgiaDaCoroaOcultavel('void main(){ }', RAIO_SOL_PC)).toThrow(/cirurgiaDaCoroaOcultavel/);
    const duas = 'void main(){\n  gl_Position = vec4(0.0);\n  gl_Position = vec4(1.0);\n}';
    expect(() => cirurgiaDaCoroaOcultavel(duas, RAIO_SOL_PC)).toThrow(/cirurgiaDaCoroaOcultavel/);
    const uma = cirurgiaDaCoroaOcultavel(uvMeshVertex, RAIO_SOL_PC);
    expect(() => cirurgiaDaCoroaOcultavel(uma, RAIO_SOL_PC)).toThrow(/cirurgiaDaCoroaOcultavel/);
  });

  it('o plano passa a testar profundidade e fica na fila transparente, na ordem do vendorizado', () => {
    // o plano de raias como `sol/coronaRays.js` o cria
    const material = new THREE.ShaderMaterial({
      vertexShader: uvMeshVertex,
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    const plano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    plano.renderOrder = -1;
    coroaOcultavel(material, RAIO_SOL_PC);
    expect(material.depthTest).toBe(true);
    // o empate passa (o Sol longe empata com o fundo no depth de 24 bits)
    expect(material.depthFunc).toBe(THREE.LessEqualDepth);
    // e o resto como veio: aditivo, transparente (desenha DEPOIS da fila
    // opaca, com o depth dos globos já escrito), sem escrever depth
    expect(material.depthWrite).toBe(false);
    expect(material.transparent).toBe(true);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(plano.renderOrder).toBe(-1);
    expect(material.vertexShader).toContain('zCoroaFrente');
    plano.geometry.dispose();
    material.dispose();
  });

  it('o construtor opera os TRÊS planos, depois de criá-los, com o raio da instância', () => {
    const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    const laco = 'for (const plano of [ctx.coronaRays, ctx.coronaVol, ctx.cmeMesh]) {';
    expect(src.split(laco)).toHaveLength(2);
    expect(src.indexOf(laco)).toBeGreaterThan(src.indexOf('createCME(ctx);'));
    expect(src).toContain('if (plano) coroaOcultavel(plano.material as THREE.ShaderMaterial, params.radiusPc);');
    // a ordem na fila transparente segue a do vendorizado: raias e volume
    // primeiro (−1), a ejeção depois (−0,75)
    const ordem = (arquivo: string, malha: string, valor: string) =>
      readFileSync(new URL(arquivo, import.meta.url), 'utf8').includes(`${malha}.renderOrder = ${valor};`);
    expect(ordem('./sol/coronaRays.js', 'coronaRays', '-1')).toBe(true);
    expect(ordem('./sol/coronaVolume.js', 'coronaVol', '-1')).toBe(true);
    expect(ordem('./sol/cme.js', 'cmeMesh', '-0.75')).toBe(true);
  });
});

describe('as fitas dos laços na régua do doador (o piso de w de 0,01 pegava sempre)', () => {
  const CLIP_B = '  vec4 clipB = projectionMatrix * modelViewMatrix * vec4(position + aTan, 1.0);';
  const fita = ['void main(){', '  vec4 clipA = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', CLIP_B,
    '  float wA = max(clipA.w, 0.01);', '}'].join('\n');

  it('AGULHA: as duas fitas do vendorizado têm a âncora, e o clip das duas pontas vai a 1/escala antes do piso', () => {
    const js = readFileSync(new URL('./sol/loops.js', import.meta.url), 'utf8');
    expect(js.split(`'${CLIP_B}',`)).toHaveLength(3);
    const escala = RAIO_SOL_PC / 2.2;
    const novo = cirurgiaDasFitas(fita, escala);
    const k = literalGlsl(1 / escala);
    expect(Math.fround(Number(k))).toBe(Math.fround(1 / escala));
    expect(novo.indexOf(`clipA *= fitasNaReguaDoDoador; clipB *= fitasNaReguaDoDoador;`)).toBeGreaterThan(novo.indexOf(CLIP_B));
    expect(novo.indexOf('fitasNaReguaDoDoador')).toBeLessThan(novo.indexOf('max(clipA.w, 0.01)'));
    expect(novo).toContain(`float fitasNaReguaDoDoador = ${k};`);
    expect(() => cirurgiaDasFitas(novo, escala)).toThrow(/cirurgiaDasFitas/);
    expect(() => cirurgiaDasFitas('void main(){ }', escala)).toThrow(/cirurgiaDasFitas/);
  });

  it('o construtor opera as duas fitas, depois de criá-las, com a escala da instância', () => {
    const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    const laco = 'for (const o of ctx.loopGroup.children) {';
    expect(src.split(laco)).toHaveLength(2);
    expect(src.indexOf(laco)).toBeGreaterThan(src.indexOf('createLoops(ctx);'));
    expect(src).toContain('m.vertexShader = cirurgiaDasFitas(m.vertexShader, this.scale);');
  });
});

describe('a normal da casca das espículas numa estrela achatada', () => {
  it('a âncora do vendorizado existe uma vez, e o y da normal sai ÷ k² (a inversa-transposta da escala no +Y)', () => {
    const js = readFileSync(new URL('./sol/spicules.js', import.meta.url), 'utf8');
    const novo = cirurgiaDaNormalDasEspiculas(js, 0.5);
    expect(novo).toContain('vNormalW = normalize(mat3(modelMatrix) * (normal * vec3(1.0, 4.000000, 1.0)));');
    expect(novo).not.toContain('vNormalW = normalize(mat3(modelMatrix) * normal);');
    expect(() => cirurgiaDaNormalDasEspiculas(novo, 0.5)).toThrow(/cirurgiaDaNormalDasEspiculas/);
  });
});

describe('o rastro das partículas da ejeção na régua do doador (o piso de w de 1e-4 pegava sempre)', () => {
  const C1 = '  vec4 c1 = projectionMatrix * mv2;';
  const PISO = '  vec2 sd = c1.xy/max(abs(c1.w), 1e-4) - gl_Position.xy/max(abs(gl_Position.w), 1e-4);';

  it('AGULHA: o vendorizado tem a âncora uma vez, e as duas pontas vão a 1/escala antes do piso', () => {
    const js = readFileSync(new URL('./sol/cme.js', import.meta.url), 'utf8');
    expect(js.split(`'${C1}',`)).toHaveLength(2);
    const vert = ['void main(){', '  gl_Position = projectionMatrix * mv;', C1, PISO, '}'].join('\n');
    const escala = RAIO_SOL_PC / 2.2;
    const novo = cirurgiaDasParticulas(vert, escala);
    const k = literalGlsl(1 / escala);
    expect(novo).toContain(`float particulasNaReguaDoDoador = ${k};`);
    const conta = novo.indexOf('gl_Position *= particulasNaReguaDoDoador; c1 *= particulasNaReguaDoDoador;');
    expect(conta).toBeGreaterThan(novo.indexOf(C1));
    expect(conta).toBeLessThan(novo.indexOf(PISO));
    expect(() => cirurgiaDasParticulas(novo, escala)).toThrow(/cirurgiaDasParticulas/);
    expect(() => cirurgiaDasParticulas('void main(){ }', escala)).toThrow(/cirurgiaDasParticulas/);
  });

  it('o construtor opera o material das partículas uma vez, com a escala da instância', () => {
    const src = readFileSync(new URL('./stellarBody.ts', import.meta.url), 'utf8');
    expect(src.split('cirurgiaDasParticulas(particulas.vertexShader, this.scale)')).toHaveLength(2);
    expect(src.indexOf('const particulas = ctx.cmePts?.ptsMat')).toBeGreaterThan(src.indexOf('createCME(ctx);'));
  });
});

describe('um motor, qualquer estrela — os parâmetros novos são neutros no Sol', () => {
  const sunJs = readFileSync(new URL('./sol/sun.js', import.meta.url), 'utf8');
  const tier = { fbm: 5, seg: 128, simW: 768, simH: 384, simStep: 1 / 26, prom: 7, chromo: 2048, granFreq: 34, lic7: true, loops: 16, larc: 9, lseg: 44, cstep: 36, cmestep: 24, cmen: 2048 };

  it('o tier do Sol é o MESMO objeto; sem dínamo, o retrato mínimo; laços pela atividade com teto', () => {
    expect(tierDaEstrela(tier, SOL_PARAMS)).toBe(tier);
    const a = tierDaEstrela(tier, { ...SOL_PARAMS, dinamo: false, activityLevel: 0 });
    expect([a.chromo, a.simW, a.simH, a.loops]).toEqual([256, 192, 96, 16]);
    expect(tierDaEstrela(tier, { ...SOL_PARAMS, activityLevel: 2.06 }).loops).toBe(32);
    expect(taxaDeErupcoesPelaAtividade(1)).toBe(1);
    // o regime saturado (nivel ~8) não vira tempestade contínua: teto 6×
    expect(taxaDeErupcoesPelaAtividade(8.2)).toBe(6);
    expect(taxaDeErupcoesPelaAtividade(2.06)).toBeCloseTo(4.24, 2);
    // o véu: zero exato sem excesso, e nenhuma estrela passa do teto
    expect(forcaDoVeu(0)).toBe(0);
    expect(forcaDoVeu(0.99)).toBeLessThan(0.5);
  });

  it('o peso do filtro do Sol: exatamente 1 no Sol e abaixo dele, 0 nas quentes', () => {
    expect(pesoDoFiltro(5772)).toBe(1);
    expect(pesoDoFiltro(3054)).toBe(1);
    expect(pesoDoFiltro(9845)).toBe(0);
  });

  it('Vega: forma de Roche e escurecimento gravitacional (Monnier 2012) nas duas pontas', () => {
    const a = estrelaVisitavelPorNome('Vega')!.achatamento!;
    const polo = rocheDe(0, a);
    expect(polo.teffK).toBeCloseTo(10070, 6);
    expect(polo.raio).toBeCloseTo(a.raioPolarRsol.v / a.raioEquatorialRsol.v, 12);
    const eq = rocheDe(Math.PI / 2, a);
    expect(eq.teffK).toBeCloseTo(8910, 6);
    expect(eq.raio).toBeCloseTo(1, 12);
  });

  it('a forma de Roche por vértice (Vega): polo e equador nos raios medidos, a normal ⟂ à superfície', () => {
    const a = estrelaVisitavelPorNome('Vega')!.achatamento!;
    const eq = formaDeRoche(1, 0, 0, a);
    expect(eq.raio).toBeCloseTo(1, 12);
    expect(eq.normal[0]).toBeCloseTo(1, 12);
    // o polo exato da malha (ρ = 0): a normal radial, sem NaN
    const polo = formaDeRoche(0, 1, 0, a);
    expect(polo.raio).toBeCloseTo(2.418 / 2.726, 12);
    expect(polo.normal).toEqual([0, 1, 0]);
    // nas latitudes médias, a normal é unitária e perpendicular ao meridiano
    for (const th of [0.3, 0.8, 1.2, 2.4]) {
      const ponto = (t: number) => {
        const r = formaDeRoche(Math.sin(t) * 0.6, Math.cos(t), Math.sin(t) * 0.8, a).raio;
        return [r * Math.sin(t) * 0.6, r * Math.cos(t), r * Math.sin(t) * 0.8];
      };
      const [p1, p0] = [ponto(th + 1e-6), ponto(th - 1e-6)];
      const tg = p1.map((v, k) => v - p0[k]!);
      const n = formaDeRoche(Math.sin(th) * 0.6, Math.cos(th), Math.sin(th) * 0.8, a).normal;
      expect(Math.hypot(...n)).toBeCloseTo(1, 10);
      expect(Math.abs(n[0] * tg[0]! + n[1] * tg[1]! + n[2] * tg[2]!) / Math.hypot(...tg)).toBeLessThan(1e-6);
    }
  });

  it('a gravidade por vértice de uma estrela achatada é idêntica à conta vértice a vértice', () => {
    const unit = (T: number) => {
      const [r, g, b] = blackbodyLinear(T).map((x) => Math.max(x, 1e-4));
      const y = r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
      return [r! / y, g! / y, b! / y];
    };
    for (const nome of ['Altair', 'Achernar']) {
      const a = estrelaVisitavelPorNome(nome)!.achatamento!;
      const pos = new THREE.SphereGeometry(1, 24, 24).getAttribute('position') as THREE.BufferAttribute;
      const Tm = 7000;
      const cm = unit(Tm);
      const rm = radianciaVisivelDeCorpoNegro(Tm);
      const esperado = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const f = formaDeRoche(pos.getX(i), pos.getY(i), pos.getZ(i), a);
        const c = unit(f.teffK);
        const b = radianciaVisivelDeCorpoNegro(f.teffK) / rm;
        for (let k = 0; k < 3; k++) esperado[i * 3 + k] = (c[k]! / cm[k]!) * b;
      }
      expect(gravidadeDaMalha(pos, a, Tm).fator).toEqual(esperado);
    }
  });

  it('as âncoras da fotosfera existem UMA vez no vendorizado real; sem pedido, nada muda', () => {
    expect(cirurgiaDaEstrela(sunJs, {})).toBe(sunJs);
    const f = cirurgiaDaEstrela(sunJs, { contraste: 0.1, bordaU: 0.5, semDinamo: true, gravidade: true });
    expect(f).toContain('float limbU = 0.500000;');
    expect(f).toContain('float plage = 0.0 * st.b');
    expect(f).toContain('color *= vGravidade;');
    expect(() => cirurgiaDaForma(sunJs)).not.toThrow();
    // avermelhamento 1: nada muda
    expect(cirurgiaDaEstrela(sunJs, { avermelhamento: 1 })).toBe(sunJs);
    expect(cirurgiaDaEstrela(sunJs, { avermelhamento: 0 })).toContain('color.b *= 1.0 - edge*0.50*0.000000;');
    // a borda do contínuo só com peso; sem dínamo e com contraste, a granulação viva
    const c = cirurgiaDaEstrela(sunJs, { continuo: 1, teffK: 9845, semDinamo: true, contraste: 0.27 });
    expect(c).toContain('pow((mu + 0.6666667)/1.6666667, 0.25)');
    expect(c).toContain('granulacaoViva(sp * uGranFreq, t, mu)');
    expect(cirurgiaDaEstrela(sunJs, { semDinamo: true, contraste: 0 })).not.toContain('granulacaoViva');
  });

  it('a ponta do pico: a fotosfera de uma quente a leva, a de peso 0 sai a de antes', () => {
    const quente = { ...SOL_PARAMS, teffK: 9845, dinamo: false, contrasteRelativoAoSol: 0 };
    const sem = cirurgiasDaFotosfera(sunJs, '', quente, null)!.fragment;
    const com = cirurgiasDaFotosfera(sunJs, '', { ...quente, pesoDoPico: 1, stopsDoPico: 0.4 }, null)!.fragment;
    expect(sem).not.toContain('quenteDoPico');
    expect(cirurgiasDaFotosfera(sunJs, '', { ...quente, pesoDoPico: 0 }, null)!.fragment).toBe(sem);
    expect(com.match(/color \*= 1\.0 \+ 3\.500000 \* quenteDoPico;/g)).toHaveLength(1);
    // o branco nunca passa da mistura inteira (mix fora de [0, 1] extrapola a cor)
    expect(com).toContain('min(1.0, 1.500000 * quenteDoPico)');
    // com a rede de convecção da Forja para ler (Fomalhaut), a ponta não entra
    const fomalhaut = { ...SOL_PARAMS, teffK: 8590, dinamo: false, logG: 4.3, pesoDoPico: 0.42, stopsDoPico: 0.1 };
    expect(cirurgiasDaFotosfera(sunJs, '', fomalhaut, forjaDe(fomalhaut))!.fragment).not.toContain('quenteDoPico');
    // e entra por rampa, junto com a saída da rede: a 9.200 K (ainda com a Forja) quase inteira,
    // sem salto para a lisa de 9.400 K (peso 1)
    const quase = { ...SOL_PARAMS, teffK: 9200, dinamo: false, logG: 4.3, pesoDoPico: 0.98, stopsDoPico: 0.3 };
    const comRede = cirurgiasDaFotosfera(sunJs, '', quase, forjaDe(quase))!.fragment;
    expect(forjaDe(quase)).not.toBeNull();
    expect(pesoDaLisa(9200)).toBeGreaterThan(0.85);
    expect(pesoDaLisa(9200)).toBeLessThan(1);
    expect(comRede).toContain(`color *= 1.0 + ${literalGlsl(3.5 * pesoDaLisa(9200))} * quenteDoPico;`);
  });

  it('a asa longa e o tom do véu: só nas quentes; o tom é contínuo na Teff e tem teto', () => {
    const casca = (extra: Partial<typeof SOL_PARAMS>) => {
      const alvo = {
        params: { ...SOL_PARAMS, teffK: 12730, veu: 0.9, ...extra },
        raioDaBordaDifusa: 1,
        forja: null,
        brilhoDaVisita: { value: 1 },
        group: new THREE.Group(),
      };
      const v = { value: 1 };
      const ctx = { sunUniforms: { uTransmitancia: v, uWorldFade: v, uTime: v }, NOISE_GLSL: '', corFria: v, corQuente: v, paleta: v };
      (StellarBody.prototype as unknown as { criarABordaDifusa(c: unknown): void }).criarABordaDifusa.call(alvo, ctx);
      return ((alvo.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).fragmentShader;
    };
    const fria = casca({});
    expect(fria).not.toContain('veu +=');
    expect(fria).toContain('+ borda * veu) * uWorldFade');
    const quente = casca({ pesoDoPico: 1, stopsDoPico: 0.9 });
    expect(quente.match(/veu \+= /g)).toHaveLength(1);
    expect(quente).toContain(`borda * veu * vec3(${tomDoVeu(12730, 1).map((x) => literalGlsl(x)).join(', ')})`);
    // a asa: proporcional aos stops, zero sem eles
    expect(pesoDaAsaLonga(0)).toBe(0);
    expect(pesoDaAsaLonga(2)).toBeCloseTo(2 * pesoDaAsaLonga(1), 12);
    // o tom: luminância 1, Rayleigh inteiro até 12.800 K, contínuo, e o azul/vermelho
    // não sobe com a Teff e para no piso
    const az = (T: number, q = 1) => tomDoVeu(T, q)[2] / tomDoVeu(T, q)[0];
    for (const T of [9000, 12730, 14000, 20000]) {
      const t = tomDoVeu(T, 1);
      expect(0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]).toBeCloseTo(1, 12);
    }
    expect(az(12800)).toBeCloseTo(1.957 / 0.661, 9);
    // sem degrau nos 8.000 K: o tom cresce com o peso do pico, de nenhum (1, 1, 1) ao inteiro
    expect(tomDoVeu(8000, 0)).toEqual([1, 1, 1]);
    expect(az(8590, 0.42)).toBeGreaterThan(1);
    expect(az(8590, 0.42)).toBeLessThan(az(8590, 1));
    for (let q = 0; q < 1; q += 0.01) expect(az(9000, q + 0.01) - az(9000, q)).toBeLessThan(0.04);
    for (let T = 9000; T < 30000; T += 50) {
      expect(az(T + 50)).toBeLessThanOrEqual(az(T) + 1e-12);
      expect(Math.abs(az(T + 50) - az(T))).toBeLessThan(0.05);
    }
    expect(az(15500)).toBeCloseTo(az(40000), 12);
    expect(az(40000)).toBeGreaterThan(1);
  });

  it('o gás: halo liso sem braços em Rigel, braços só com giro medido; a cor do hidrogênio, dentro do gamut sem corte', () => {
    // um vento de desenho como o de Rigel (sem giro medido: sem `enrolamento`)
    const vento = { fracao: 0.3, normal: 1, pico: 1, fim: 1.8 };
    const casca = (gas: object) => {
      const alvo = {
        params: { ...SOL_PARAMS, teffK: 12100, veu: 0.9, pesoDoPico: 1, stopsDoPico: 0.9, gas },
        raioDaBordaDifusa: 1,
        forja: null,
        brilhoDaVisita: { value: 1 },
        group: new THREE.Group(),
        luzDoDisco: { value: 0 },
        pisoDoGas: { value: 0 },
        asaDoGas: { value: 1 },
      };
      const v = { value: 1 };
      const ctx = { sunUniforms: { uTransmitancia: v, uWorldFade: v, uTime: v }, NOISE_GLSL: '', corFria: v, corQuente: v, paleta: v };
      (StellarBody.prototype as unknown as { criarABordaDifusa(c: unknown): void }).criarABordaDifusa.call(alvo, ctx);
      return ((alvo.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).fragmentShader;
    };
    const liso = casca({ vento });
    expect(liso).not.toContain('atan(');
    expect(liso).toContain('rosaDoGas(');
    expect(liso).not.toMatch(/uTime \*/);
    expect(casca({ vento: { ...vento, enrolamento: 0.2 } })).toContain('atan(');
    // a cor: luminância 1, vermelho acima do azul acima do verde, nenhum canal negativo
    const [r, g, b] = COR_DO_HIDROGENIO;
    expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeCloseTo(1, 3);
    expect(r).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(0);
    // Hα sozinha sai fora do gamut (verde negativo) e entra pelo cinza de mesma luminância: o verde vai a 0, não é cortado
    const ha = corDeLinhas([1], [[0.20493, 0.07633, 0]]);
    expect(Math.min(...ha)).toBeCloseTo(0, 12);
    expect(0.2126 * ha[0] + 0.7152 * ha[1] + 0.0722 * ha[2]).toBeCloseTo(1, 3);
    expect(ha[2]).toBeGreaterThan(0);
  });

  it('o gás não mexe em quem não o tem, nem estica os fiapos; a malha da frente fica fora do alcance da câmera', () => {
    const malhas = (extra: object, forja: object | null) => {
      const alvo = {
        params: { ...SOL_PARAMS, teffK: 8500, veu: 0.9, ...extra },
        raioDaBordaDifusa: 1.3,
        forja,
        brilhoDaVisita: { value: 1 },
        group: new THREE.Group(),
        luzDoDisco: { value: 0 },
        pisoDoGas: { value: 0 },
        asaDoGas: { value: 1 },
        criarOGasDaFrente: (StellarBody.prototype as unknown as { criarOGasDaFrente: unknown }).criarOGasDaFrente,
      };
      const v = { value: 1 };
      const ctx = { sunUniforms: { uTransmitancia: v, uWorldFade: v, uTime: v }, NOISE_GLSL: '', corFria: v, corQuente: v, paleta: v, sunInvRot: new THREE.Matrix3() };
      (StellarBody.prototype as unknown as { criarABordaDifusa(c: unknown): void }).criarABordaDifusa.call(alvo, ctx);
      return alvo.group.children as THREE.Mesh[];
    };
    const frag = (m: THREE.Mesh) => (m.material as THREE.ShaderMaterial).fragmentShader;
    // sem gás: uma malha só, e nada do gás no texto
    for (const forja of [null, {}]) {
      const sem = malhas({}, forja);
      expect(sem).toHaveLength(1);
      for (const k of ['rosaDoGas', 'erfDoGas', 'uLuzDoDisco', 'uPisoDoGas', 'gas +=']) expect(frag(sem[0])).not.toContain(k);
      expect(frag(sem[0])).toBe(frag(malhas({ gas: undefined }, forja)[0]));
    }
    // os fiapos da Forja (só nas frias) somem na mesma altura com ou sem vento: o vento não estica a atmosfera
    const vento = { fracao: 0.2, normal: 1, pico: 1, fim: 1.8 };
    const queda = (m: THREE.Mesh) => frag(m).match(/smoothstep\(0\.5, 1\.0, alt \/ ([^)]+)\)/)![1];
    expect(queda(malhas({ gas: { vento } }, {})[0])).toBe(queda(malhas({}, {})[0]));
    expect(queda(malhas({ gas: { vento } }, {})[0])).not.toBe(literalGlsl(vento.fim - 1));
    // o disco (Achernar): a casca e a malha da frente, de frente, rente à estrela, e a câmera nunca chega a ela
    const gas = gasDaEstrela(estrelaVisitavelPorNome('Achernar')!)!;
    const com = malhas({ teffK: 15539, gas }, null);
    expect(com).toHaveLength(2);
    // a emissão (ρ²) do disco na escala H/√2
    expect(frag(com[0])).toContain(`${literalGlsl(gas.disco!.h0 * Math.SQRT1_2)} * rc * sqrt(rc)`);
    expect((com[1].material as THREE.ShaderMaterial).side).toBe(THREE.FrontSide);
    expect((com[1].geometry as THREE.SphereGeometry).parameters.radius).toBeCloseTo(2.2 * RAIO_DA_FRENTE_DO_GAS, 9);
    expect(RAIO_DA_FRENTE_DO_GAS).toBeGreaterThan(1);
    expect(RAIO_DA_FRENTE_DO_GAS).toBeLessThan(K_MIN_RAIOS);
  });

  it('a matiz escreve na saída GLSL3 quando ela existe (as partículas da CME)', () => {
    const g3 = 'out vec4 fragColor;\nvoid main(){\n  fragColor = vec4(1.0);\n}';
    expect(cirurgiaDaMatiz(g3)).toContain('fragColor.rgb *= uMatizDaCamada;');
    expect(cirurgiaDaMatiz('void main(){\n  gl_FragColor = vec4(1.0);\n}')).toContain('gl_FragColor.rgb *= uMatizDaCamada;');
  });
});

// ============================================================
// A REGIÃO NA SUPERFÍCIE PELA DATA (`naEstrela`, `escreverRegiao`): os
// métodos reais sobre um corpo sem construtor (o construtor pede GPU), com
// os campos que eles tocam.
// ============================================================
describe('os eixos das células quentes em volta da linha de visada', () => {
  it('a maior no lugar, as outras duas de frente simétricas: com a maior a 54,7°, a Terra olha o meio de uma face', () => {
    const e = [0, 0, 1] as const;
    const g0 = [0, Math.sqrt(2 / 3), Math.sqrt(1 / 3)] as const;
    const x = eixosDasCelulasQuentes(g0, e)!;
    const g1 = new THREE.Vector3(...x.g1);
    // de cada par, a de frente (z > 0)
    const g2b = new THREE.Vector3(...x.g0).cross(g1);
    const g2 = g2b.z > 0 ? g2b : g2b.negate();
    expect(g1.length()).toBeCloseTo(1, 12);
    expect(g1.dot(new THREE.Vector3(...x.g0))).toBeCloseTo(0, 12);
    // as três de frente a 54,7° da linha de visada (uma de cada par)
    for (const g of [new THREE.Vector3(...x.g0), g1, g2]) expect(Math.abs(g.z)).toBeCloseTo(1 / Math.sqrt(3), 9);
    // as duas de baixo, uma de cada lado
    expect(g1.z).toBeGreaterThan(0);
    expect(Math.sign(g1.x)).toBe(-Math.sign(g2.x));
    // sem lugar útil, nada
    expect(eixosDasCelulasQuentes([0, 0, 2], e)).toBeUndefined();
    expect(eixosDasCelulasQuentes([NaN, 0, 1], e)).toBeUndefined();
  });

  it('o assado leva os eixos (o x trocado); sem eles, o texto de sempre', () => {
    const r = forjaDe({ ...SOL_PARAMS, teffK: 3600, dinamo: false, logG: -0.33, radiusPc: 764 * RAIO_DO_SOL_NA_CENA })!;
    const sem = glslDoAssadoDaForja(r);
    expect(sem).toContain('vec3 g0 = normalize(vec3(0.62, 0.35, -0.70));\n  vec3 g1 = normalize(cross(g0, vec3(0.0, 1.0, 0.0)));');
    const com = glslDoAssadoDaForja(r, undefined, { g0: [0.6, 0.8, 0], g1: [0, 0, 1] });
    expect(com).toContain('vec3 g0 = normalize(vec3(-0.600000, 0.800000, 0.000000));\n  vec3 g1 = normalize(vec3(0.000000, 0.000000, 1.000000));');
  });
});

describe('a região pela data: o céu de uma época vira lugar na estrela, e nada não finito chega ao shader', () => {
  const P = 100;
  const fingir = (comEscurecimento = true) => {
    const corpo = Object.create(StellarBody.prototype) as Record<string, unknown>;
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial());
    mesh.rotation.z = 0.3; // a inclinação, como a do Sol
    Object.assign(corpo, {
      params: { rotPeriodDays: P, tiltRad: 0.3, ...(comEscurecimento ? { escurecimento: { epocas: [] } } : {}) },
      forja: {},
      regiaoPedida: null,
      ctx: { sunMesh: mesh },
      qEixo: null,
      regiao: {
        uRegiao: { value: new THREE.Vector4(0, 0, 0, 1e-3) },
        uRegiaoBorda: { value: new THREE.Vector3(0, 1, 1) },
        uRegiaoRazao: { value: new THREE.Vector3(1, 1, 1) },
      },
      qRegiaoA: new THREE.Quaternion(),
      qRegiaoB: new THREE.Quaternion(),
      qRegiaoGiro: new THREE.Quaternion(),
      eRegiao: new THREE.Euler(),
      vRegiao: new THREE.Vector3(),
    });
    const fingido = corpo as unknown as Pick<StellarBody, 'naEstrela'> & {
      aplicarRegiao(): void;
      ctx: { sunMesh: THREE.Mesh };
      regiao: { uRegiao: { value: THREE.Vector4 }; uRegiaoBorda: { value: THREE.Vector3 }; uRegiaoRazao: { value: THREE.Vector3 } };
    };
    // o director escreve, o quadro aplica (`update` → `aplicarRegiao`)
    const escrever = (r: RegiaoNaSuperficie | null, jd: number) => {
      StellarBody.prototype.escreverRegiao.call(fingido as unknown as StellarBody, r, jd);
      fingido.aplicarRegiao();
    };
    return Object.assign(fingido, { escreverRegiao: escrever });
  };
  const regiao = (centro: readonly [number, number, number]) =>
    ({ centro, raio: 0.8, miolo: 0.6, penumbra: [1, 1], razoes: { miolo: 0.9, penumbra: 1 }, transmissao: 0.1 }) as const;
  // onde o centro escrito cai no céu com a malha como está
  const noCeu = (s: ReturnType<typeof fingir>) => {
    const u = s.regiao.uRegiao.value;
    s.ctx.sunMesh.updateMatrixWorld(true);
    return new THREE.Vector3(u.x, u.y, u.z).applyQuaternion(s.ctx.sunMesh.getWorldQuaternion(new THREE.Quaternion()));
  };
  const ceu = new THREE.Vector3(0.3, -0.5, 0.8).normalize();
  const jd0 = 2458844.64375;

  it('sem escurecimento no registro, nada muda', () => {
    const s = fingir(false);
    s.escreverRegiao(regiao([1, 0, 0]), jd0);
    expect(s.regiao.uRegiao.value.toArray()).toEqual([0, 0, 0, 1e-3]);
  });

  it('na data da época, a região cai no lugar medido do céu, gire a malha como girar pelo tempo de tela', () => {
    for (const giroDaTela of [0, 1.1, -2.7]) {
      const s = fingir();
      s.ctx.sunMesh.rotation.y = giroDaTela;
      s.escreverRegiao(regiao(s.naEstrela([ceu.x, ceu.y, ceu.z], jd0)), jd0);
      expect(noCeu(s).distanceTo(ceu)).toBeLessThan(1e-9);
      expect(s.regiao.uRegiao.value.w).toBe(0.8);
      expect(s.regiao.uRegiaoBorda.value.toArray()).toEqual([0.6, 1, 1]);
      expect(s.regiao.uRegiaoRazao.value.toArray()).toEqual([0.9, 1, 0.1]);
    }
  });

  it('depois da época ela gira com a estrela: um quarto do período, um quarto de volta pelo giro da malha', () => {
    const s = fingir();
    const c = s.naEstrela([ceu.x, ceu.y, ceu.z], jd0);
    s.escreverRegiao(regiao(c), jd0 + P / 4);
    s.ctx.sunMesh.updateMatrixWorld(true);
    // a malha gira em y DEPOIS da inclinação (Euler XYZ: o giro é em torno do +y da cena)
    const esperado = ceu.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    expect(noCeu(s).distanceTo(esperado)).toBeLessThan(1e-9);
  });

  it('valor não finito ou fora da faixa (o relógio fora do ar) não chega ao shader: sem região', () => {
    for (const r of [
      null,
      { ...regiao([NaN, 0, 1]) },
      { ...regiao([0, 0, 1]), raio: 0 },
      { ...regiao([0, 0, 1]), miolo: 1 },
      { ...regiao([0, 0, 1]), razoes: { miolo: 0, penumbra: 1 } },
      { ...regiao([0, 0, 1]), raio: Infinity },
      { ...regiao([0, 0, 1]), transmissao: NaN },
      { ...regiao([0, 0, 1]), transmissao: -0.1 },
    ]) {
      const s = fingir();
      s.escreverRegiao(regiao([1, 0, 0]), jd0);
      s.escreverRegiao(r, jd0);
      expect(s.regiao.uRegiao.value.toArray()).toEqual([0, 0, 0, 1e-3]);
      expect(s.regiao.uRegiaoRazao.value.toArray()).toEqual([1, 1, 1]);
    }
  });
});

describe('o dispose do corpo estelar leva o que mora fora do group', () => {
  // sem WebGL o construtor não roda: o dispose recebe um corpo à mão com
  // as peças que antes ficavam sem dono a cada visita e troca de qualidade
  it('os materiais das cenas de quad, o mapa da coroa externa e os objetos crus das ejeções', () => {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial());
    const mapa = new THREE.Texture();
    const coroa = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa }));
    const group = new THREE.Group();
    group.add(coroa);
    const cmePts = { dispose: vi.fn() };
    const descartados = vi.fn();
    for (const x of [quad.geometry, quad.material, mapa]) x.addEventListener('dispose', descartados);
    const corpo = { ctx: { coronaOuter: coroa, cmePts }, group, quadsDasCenas: [quad] };
    StellarBody.prototype.dispose.call(corpo as unknown as StellarBody);
    expect(descartados).toHaveBeenCalledTimes(3);
    expect(cmePts.dispose).toHaveBeenCalledOnce();
    expect(corpo.quadsDasCenas).toHaveLength(0);
  });
});

describe('o assentado do Sol não pisca com o bake de 8 Hz ciclando', () => {
  // sem WebGL o construtor não roda: o `update` de verdade gira num corpo
  // à mão, sem dínamo (o retorno antes da atmosfera) e sem o `prime` — num
  // corpo de verdade o `prime` já publica no construtor
  const DT = 1 / 64; // binário exato: as duas corridas somam o mesmo relógio
  const fingir = () => {
    const u = <T,>(value: T) => ({ value });
    const conjunto = () => ({ s: { texture: new THREE.Texture() }, c: { texture: new THREE.Texture() } });
    const ctx = {
      sunUniforms: {
        uCamDist: u(0), uWorldFade: u(1), uTime: u(0), uMaxK: u(0), uBakeMix: u(1),
        uChromoTex: u(null), uChromoFar: u(null), uChromoTexP: u(null), uChromoFarP: u(null),
      },
      renderer: { toneMapping: THREE.NoToneMapping },
      paleta: u(new THREE.Vector3()), corFria: u(new THREE.Vector3()), corQuente: u(new THREE.Vector3()),
      corDoLimbo: u(new THREE.Vector3()), paletaDaCoroa: u(new THREE.Vector3()),
      sunMesh: new THREE.Mesh(), sunInvRot: new THREE.Matrix3(),
      TP: { simStep: 1 / 60 }, gran: { stepSimulation: () => {} },
      chromo: { bakeChromoSlice: () => {}, snapshotBakeInputs: () => {} },
      act: { updateActiveRegions: () => {} },
      // o estado de nascença de `chromo.js`
      bakeSets: [conjunto(), conjunto(), conjunto()],
      bakeStep: -1, bakeTime: 0, bakeCur: 0, bakePrev: 0, bakeWrite: 1, bakeSwapT: 0, bakeCycleDt: 0.25,
      elapsed: 0, tempoDoCiclo: 0, solarMaxK: 0, CVOL_STEPS: 0,
    };
    const corpo = Object.create(StellarBody.prototype) as Record<string, unknown>;
    Object.assign(corpo, {
      ctx, group: new THREE.Group(), scale: 1, params: { rotPeriodDays: SOL_ROT_PERIOD_DAYS },
      lastTime: -1, simAccum: 0, chromoAccum: 0, camRel: new THREE.Vector3(), camDirN: new THREE.Vector3(),
      sunRotM4: new THREE.Matrix4(), semDinamo: true, outraCor: false, pesoDaLei: 1, pesoDasCamadas: u(1),
      qEixo: null, rotSpeed: 0, giro: 0, jdDaCena: null, reassar: null, cicloAssado: 0, retratoPublicado: false,
    });
    const camera = new THREE.PerspectiveCamera(42);
    camera.position.set(0, 0, 50);
    const sol = corpo as unknown as Pick<StellarBody, 'update' | 'assentado'> & { group: THREE.Group; ctx: typeof ctx };
    let quadro = 0;
    const passo = () => {
      sol.update(quadro++ * DT, camera);
      const c = sol.ctx;
      return {
        assentado: sol.assentado,
        // o que a tela lê e o que o bake escreve
        estado: [c.bakeStep, c.bakeCur, c.bakePrev, c.bakeWrite, c.sunUniforms.uBakeMix.value, c.elapsed],
      };
    };
    return { sol, passo };
  };

  it('falso antes da 1ª publicação; depois, verdadeiro em TODOS os quadros, com o bake quase sempre a meio', () => {
    const { sol, passo } = fingir();
    let publicacoes = 0;
    let quadrosComBakeAMeio = 0;
    let antes = 0;
    for (let i = 0; i < 200; i++) {
      const cur = sol.ctx.bakeCur;
      const { assentado } = passo();
      const c = sol.ctx;
      // o bake escreve no terceiro conjunto, que a tela nunca lê
      expect(c.bakeWrite === c.bakeCur || c.bakeWrite === c.bakePrev).toBe(false);
      if (c.bakeCur !== cur) publicacoes++;
      if (publicacoes === 0) {
        expect(assentado).toBe(false);
        antes++;
        continue;
      }
      if (c.bakeStep >= 0) quadrosComBakeAMeio++;
      expect(assentado).toBe(true);
    }
    expect(antes).toBeGreaterThan(8);
    expect(publicacoes).toBeGreaterThan(15);
    // o ciclo seguinte começa logo depois da publicação: 7 quadros de cada 8
    expect(quadrosComBakeAMeio).toBeGreaterThan(150);
  });

  it('o Sol que sai do quadro no meio do ciclo e volta: o bake congela e retoma igual, e o assentado não cai', () => {
    const semSair = fingir();
    const saiEVolta = fingir();
    // regime: três publicações e o 4º ciclo pela metade
    for (const s of [semSair, saiEVolta]) {
      let publicacoes = 0;
      while (publicacoes < 3 || s.sol.ctx.bakeStep !== 4) {
        const cur = s.sol.ctx.bakeCur;
        s.passo();
        if (s.sol.ctx.bakeCur !== cur) publicacoes++;
      }
    }
    const congelado = saiEVolta.passo().estado;
    const trajeto = [semSair.passo().estado];
    expect(trajeto[0]).toEqual(congelado);
    saiEVolta.sol.group.visible = false;
    for (let i = 0; i < 40; i++) {
      const q = saiEVolta.passo();
      expect(q.assentado).toBe(true);
      expect(q.estado).toEqual(congelado);
    }
    saiEVolta.sol.group.visible = true;
    // de volta, os próximos 24 quadros (três publicações) refazem quadro a
    // quadro o caminho de quem nunca saiu: passo, conjuntos, mix e relógio
    for (let i = 0; i < 24; i++) {
      const a = semSair.passo();
      const b = saiEVolta.passo();
      trajeto.push(a.estado);
      expect(b.estado).toEqual(a.estado);
      expect(b.assentado).toBe(true);
    }
    // a 1ª publicação depois da volta cai com o mix cheio, como sem sair
    const pub = trajeto.findIndex((e, i) => i > 0 && e[0] === -1);
    expect(pub).toBeGreaterThan(0);
    expect(trajeto[pub - 1][4]).toBe(1);
  });
});
