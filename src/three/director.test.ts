// Serve: chão — cada buraco achado por auditoria ou sabotagem no Director (desmonte esquecido, falha muda, porta ?calib= morta, fase digitada) continua fechado
// ============================================================
// O Director é DOM + WebGL de ponta a ponta e o runner da casa é `node`:
// aqui se lê a fonte, como em `App.test.ts` e na fiação de `terra.test.ts`.
// ============================================================
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { poeiraParaMotor } from './atlasConfig';
import type { StarsMeta } from './config';
import type { VolumeDePoeira } from './cartography/galacticAssets';
import { MaquinaDoTempo } from './director/maquinaDoTempo';
import {
  PARADA_DA_ABERTURA_MS,
  QUADROS_QUIETOS_DA_ABERTURA,
  QUADROS_TENTANDO_FONTE,
  aberturaAssentou,
  julgarAbertura,
  julgarProntidao,
} from './director/prontidao';
import { Nebula } from './world/nebula';
import { ClaraoDeAsas, ORCAMENTO_DO_CLARAO } from './world/clarao';
import { EXPO_M0, SIGMA_PX } from './luzDaCasa';
import {
  escreverLuzDaVisita,
  exposicaoDoQuadro,
  uniformsDaLuzDaVisita,
  LANTERNA_DE_LEITURA,
  PASSOS_DA_EXPOSICAO_REAL,
  S_DO_TERMINADOR,
} from '../lib/atlas/luzDaVisita';
import type { PoliticaDeLuz } from '../lib/atlas/luz';
import { lerPortaCam, lerPortaLuz } from './selo';
import { Sobrevoo } from './director/sobrevoo';
import { entradaPedida, portasDaEntrada } from './director/abertura';
import type { PoseDoLink } from './cinematic/atlasRig';
import { JD_DO_FILME_TDB, LUA_PC } from './cinematic/filmes/galactico/atos/volta';
import { filmeDe } from './cinematic/filme';
import { EPOCA_JD_TDB } from './world/planetas/retrato2026';

const FONTE = readFileSync(new URL('./director.ts', import.meta.url), 'utf8');

describe('a fiação de um posto do palco no Director (a da Lua)', () => {
  // MUDOU DE CASA em 22/08: estas quatro cravações moravam em
  // `world/corpos/lua.test.ts`, que lia o texto-fonte de `director.ts`,
  // `director/palco.ts` e `director/rotulos.ts` para cobrá-las. Refatorar
  // o Director quebrava o teste da LUA, que não tinha nada com isso. O
  // fato é o mesmo; o dono dele é este arquivo. Os TRAÇOS da Lua (sem
  // ponto, sem retrato, com rótulo) seguem por TEXTO — a razão está no
  // `it` abaixo.
  const CARREGAMENTO = readFileSync(
    new URL('./director/carregamento.ts', import.meta.url),
    'utf8'
  );

  it('a Lua é UM posto da lista única, com os quatro traços que a distinguem', () => {
    // Segue por TEXTO, e a razão está medida: `montarCorposDoPalco` é a
    // peça que declara os traços, mas importá-la arrasta `world/galaxy.ts`
    // → `geradorDaGalaxia.ts`, que lê `window.location.search` no topo do
    // módulo — e o runner da casa é `node`. Um teste de objeto aqui
    // custaria um `window` falso global no arquivo; o fato é de texto até
    // a peça ser alcançável sem o mundo junto.
    expect(CARREGAMENTO).toContain(
      "new LuaResolvida({ tier, maxTextureSize, base, sinal, prazo, ladrilhos: ladrilhosDaLua }), 'moon'"
    );
    // COM ponto fotométrico desde 30/08 (item 108 — a cessão dela é
    // escrita como a das irmãs), SEM retrato congelado (sem efeméride
    // ela não existe — e o fallback frio não pode segurar a captura por
    // isso) e COM rótulo próprio; o pino das 16:00 é o que a coda mira
    const tracos = CARREGAMENTO.slice(
      CARREGAMENTO.indexOf("'moon'"),
      CARREGAMENTO.indexOf('const rochosos')
    );
    // o pino é do FILME em cartaz desde o E1 da viagem solar, lido pelo
    // id do posto — e o galáctico pina a Lua em `LUA_PC`
    expect(CARREGAMENTO).toContain('return pinos().get(id) ?? null;');
    expect(filmeDe().pinos.get('moon')).toBe(LUA_PC);
    expect(tracos).toContain('temPonto: true');
    expect(tracos).toContain('temRetrato: false');
    expect(tracos).toContain('rotuloDeLua: true');
  });
});

// ============================================================
// AS PORTAS DE LEITURA do harness (`window.__director`). Elas existem
// para quem observa o app de fora perguntar "CHEGOU?" em vez de dormir e
// torcer — e um juiz que se desliga sozinho quando a peça que ele mede
// some é pior que nenhum.
// ============================================================
describe('as portas de leitura do harness', () => {
  /** roda o corpo REAL do getter, com o `this` que se quiser */
  const porta = (nome: string, alvo: object) => {
    const m = FONTE.match(new RegExp(`\\n  get ${nome}\\(\\)[^{]*\\{\\n([^}]*)\\n  \\}`));
    expect(m, `o getter ${nome} sumiu do director.ts`).not.toBeNull();
    return new Function(`return (function () {${m![1]}}).call(this);`).call(alvo);
  };

  it('zoomEmbalando sem punho de gestos é `undefined` — "não sei" não é "acabou"', () => {
    // `?? false` aqui desligaria o `atlas-smoke`, que espera por
    // `=== false`: o juiz veria "o gesto acabou" no primeiro instante
    expect(porta('zoomEmbalando', { gestos: null })).toBeUndefined();
    expect(porta('zoomEmbalando', { gestos: { embalandoZoom: true } })).toBe(true);
    expect(porta('zoomEmbalando', { gestos: { embalandoZoom: false } })).toBe(false);
    expect(FONTE).toContain('get zoomEmbalando(): boolean | undefined {');
  });
});

// ============================================================
// A POLÍTICA DE LUZ CHEGA AO QUADRO DO PALCO — e a porta `?calib=` MORREU.
//
// ESTE BLOCO NASCEU COM OUTRO DONO, e a história explica o que ele cobra
// hoje. Em 26/08 uma sabotagem mostrou que a fiação da porta `?calib=` do
// item 93 não tinha dente nenhum: trocar o default do Director — `?? 'padrao'`
// por `?? 'c1'` — fazia o app desenhar a candidata C1 para TODO visitante,
// e os 2.360 testes e o `tsc` passavam sem uma queixa.
//
// A porta foi julgada e MORREU: ele escolheu a C1, ela virou o padrão, e as
// duas chaves de chaveamento saíram do código. O que sobrou no lugar é um
// invariante mais forte, e é ele que este bloco executa agora:
//
//   assistido SEMPRE traduzido, real SEMPRE cru
//
// A chave que carrega isso é a `politica`, e a fiação dela é a MESMA que a
// da porta morta: a URL vira campo, o campo entra no quadro do palco, o
// quadro chega ao escritor dos uniformes. Este bloco executa as LINHAS
// REAIS do `director.ts` com um `this` de mentira, no precedente do
// `porta()` logo acima, e leva o que sai delas ao escritor REAL
// (`escreverLuzDaVisita`).
//
// E COBRA A MORTE DA PORTA, que é uma afirmação de pixel: `?calib=c1` na
// URL não pode mover um bit — se alguém ressuscitar a chave, o app volta a
// ter duas doses de brilho assistido e nenhuma foto diz qual está vendo.
//
// O SEGUNDO TRECHO — o quadro chegar ao uniforme de cada corpo — é
// cobrado nos quatro `world/corpos/*.test.ts`, que é onde a chave mora.
// ============================================================
describe('a política de luz chega ao quadro do palco, e `?calib=` morreu', () => {
  const LEITURA = FONTE.match(/\n( *this\.politicaDeLuz = .*;)\n/);
  const NO_QUADRO = FONTE.match(/\n( *q\.politica = .*;)\n/);

  /** roda as DUAS linhas reais do Director com a busca pedida e devolve o
   *  que o quadro do palco leva aos corpos */
  const politicaNoQuadro = (busca: string): PoliticaDeLuz | undefined => {
    const alvo = { debug: new URLSearchParams(busca), politicaDeLuz: 'assistida' };
    const q: { politica?: PoliticaDeLuz } = {};
    new Function(
      'lerPortaLuz',
      'q',
      `(function () {\n${LEITURA![1]}\n${NO_QUADRO![1]}\n}).call(this);`
    ).call(alvo, lerPortaLuz, q);
    return q.politica;
  };

  /** o uniforme que o corpo receberia com o que o quadro leva */
  const uniformeDoCorpo = (busca: string) => {
    const u = uniformsDaLuzDaVisita();
    escreverLuzDaVisita(u, politicaNoQuadro(busca)!, 0);
    return u;
  };

  it('a varredura acha o que procura — um padrão quebrado passaria calado', () => {
    // o cinto: sem as duas linhas casadas, os casos abaixo passariam por
    // não terem o que executar
    expect(LEITURA, 'o Director não lê mais `?luz=`').not.toBeNull();
    expect(NO_QUADRO, 'o quadro do palco não leva mais a política').not.toBeNull();
    expect(LEITURA![1]).toContain('lerPortaLuz');
  });

  it('SEM porta o quadro leva `assistida` — e o corpo recebe a C1', () => {
    for (const busca of ['', 'nobloom=1', 'luz=', 'luz=c4', 'luz=REAL']) {
      expect(politicaNoQuadro(busca), busca || '(vazia)').toBe('assistida');
      const u = uniformeDoCorpo(busca);
      expect(u.uLanternaLeitura!.value, busca || '(vazia)').toBe(LANTERNA_DE_LEITURA);
      // `uTerminadorS > 0` é o interruptor que ACENDE a tradução no chunk
      expect(u.uTerminadorS!.value, busca || '(vazia)').toBe(S_DO_TERMINADOR);
    }
  });

  it('COM `?luz=real` o quadro leva real — e os dois uniformes ZERAM', () => {
    expect(politicaNoQuadro('luz=real')).toBe('real');
    const u = uniformeDoCorpo('luz=real');
    expect(Object.is(u.uLanternaLeitura!.value, 0)).toBe(true);
    expect(Object.is(u.uTerminadorS!.value, 0)).toBe(true);
    // e chega inteira de qualquer posição na busca
    expect(politicaNoQuadro('nobloom=1&luz=real')).toBe('real');
  });

  it('A PORTA MORTA: `?calib=` não move um bit, nem sozinha nem colada', () => {
    expect(FONTE).not.toContain('calibracaoDaLuz');
    expect(FONTE).not.toContain('lerPortaCalibracao');
    const semPorta = uniformeDoCorpo('');
    for (const busca of ['calib=c1', 'calib=c2', 'calib=c3', 'calib=c1&nobloom=1']) {
      expect(politicaNoQuadro(busca), busca).toBe('assistida');
      expect(uniformeDoCorpo(busca), busca).toEqual(semPorta);
    }
  });
});

// ============================================================
// A CHAPA DO MODO REAL — a Q14 do dono, 26/08 (item 91)
//
// A QUEM SERVE: à decisão dele, verbatim — *"R1 — +3 passos fixos,
// sempre os mesmos, declarados no selo"*. Ele julgou a coluna R1 da folha
// `capturas/item93-calib-real.png`, que foi capturada com
// `?luz=real&exp=8.16`; o app embarcado tem de chegar à MESMA chapa sem a
// porta, e sem que a penumbra física do globo se mexa.
//
// POR QUE ELE EXECUTA A LINHA EM VEZ DE PINAR O NÚMERO. Um teste que
// afirmasse `exposicaoDoQuadro(1.02, 'real') === 8.16` seria verdade
// mesmo que o Director tivesse parado de CHAMAR a função — e foi
// exatamente esse gênero de furo que o item 103 pagou caro (o pino puro
// passava verde sobre uma porta emperrada). Aqui se arranca o bloco
// GUARDADO do `director.ts`, com o `if (!this.expOverride)` junto, e se
// roda com um `this` de mentira e um `engine` que só anota o que recebeu
// — o precedente é o bloco da política de luz acima.
//
// O QUE MORDE, e foi conferido desmontando cada peça à mão:
//  · tirar o `exposicaoDoQuadro(...)` de volta para `1.02 + 0.03 * fade`
//    → a razão real/assistida cai a 1 e três casos reprovam;
//  · trocar a composição por um `8.16` digitado → a vista externa
//    reprova (a rampa deixaria de compor);
//  · apagar a guarda `if (!this.expOverride)` → o caso do `?exp=`
//    reprova, porque o gesto do visitante deixaria de vencer.
// ============================================================
describe('a Q14 do dono — em `?luz=real` a LINHA do Director abre +3 passos', () => {
  /** o bloco INTEIRO da auto-exposição, guarda incluída */
  const AUTO = FONTE.match(/\n( *if \(!this\.expOverride\) \{\n[^}]*\n *\})\n/);

  /**
   * Roda o bloco real do `director.ts` com um `this` de mentira e devolve
   * o que o `engine` recebeu — `undefined` quando a guarda barrou a
   * escrita, que é o caso do `?exp=`.
   */
  const exposicaoDoTick = (
    politica: PoliticaDeLuz,
    galaxyFade: number,
    expOverride = false,
    luzDoRoteiro = 0
  ): number | undefined => {
    let visto: number | undefined;
    const alvo = {
      expOverride,
      politicaDeLuz: politica,
      luzDoRoteiro,
      engine: {
        setExposure: (v: number) => {
          visto = v;
        },
      },
    };
    new Function(
      'exposicaoDoQuadro',
      'galaxyFade',
      `(function () {\n${AUTO![1]}\n}).call(this);`
    ).call(alvo, exposicaoDoQuadro, galaxyFade);
    return visto;
  };

  it('a varredura acha o bloco — um padrão quebrado passaria calado', () => {
    expect(AUTO, 'o Director não tem mais a auto-exposição guardada').not.toBeNull();
    // o cinto do cinto: o bloco tem de CHAMAR a lei, não redigitá-la
    expect(AUTO![1]).toContain('exposicaoDoQuadro');
    expect(AUTO![1]).toContain('this.politicaDeLuz');
    expect(AUTO![1]).not.toContain('8.16');
  });

  it('em `assistida` a linha entrega a rampa de sempre — 1,02 dentro do disco', () => {
    expect(exposicaoDoTick('assistida', 0)).toBe(1.02);
    // e a vista externa continua sendo o outro assunto fotográfico
    expect(exposicaoDoTick('assistida', 1)).toBeCloseTo(1.05, 12);
  });

  it('em `real` a MESMA linha entrega ×8 — os +3 passos, medidos na razão', () => {
    for (const fade of [0, 0.5, 1]) {
      const real = exposicaoDoTick('real', fade)!;
      const assistida = exposicaoDoTick('assistida', fade)!;
      expect(real / assistida, `fade ${fade}`).toBe(2 ** PASSOS_DA_EXPOSICAO_REAL);
    }
    // e o número que sai na visita é o da foto que ele escolheu
    expect(exposicaoDoTick('real', 0)).toBeCloseTo(8.16, 12);
  });

  it('`?exp=` VENCE os dois: com o latch ligado a linha não escreve nada', () => {
    // é a precedência declarada no registro do selo — o gesto do
    // visitante vence a gradação do modo. Substitui, não multiplica: a
    // URL histórica `?luz=real&exp=8.16` continua dando 8,16 e não 65.
    expect(exposicaoDoTick('real', 0, true)).toBeUndefined();
    expect(exposicaoDoTick('assistida', 0, true)).toBeUndefined();
  });

  it('a luz do roteiro (F2b) abre a MESMA linha em passos: +1,5 a meio caminho', () => {
    expect(AUTO![1]).toContain('this.luzDoRoteiro');
    for (const fade of [0, 1]) {
      const assistida = exposicaoDoTick('assistida', fade)!;
      expect(Math.log2(exposicaoDoTick('assistida', fade, false, 0.5)! / assistida)).toBeCloseTo(
        1.5,
        12
      );
      expect(exposicaoDoTick('assistida', fade, false, 1)! / assistida).toBe(
        2 ** PASSOS_DA_EXPOSICAO_REAL
      );
      // quem já está em `real` não é movido pela curva
      expect(exposicaoDoTick('real', fade, false, 0.5)).toBe(exposicaoDoTick('real', fade));
    }
    // e o gesto do visitante continua vencendo
    expect(exposicaoDoTick('assistida', 0, true, 0.5)).toBeUndefined();
  });
});

// ============================================================
// A BETA 3D SÓ CALA O 2D COM O PINTOR VIVO (item 109, 30/08).
//
// `setRotulos3d(true)` liga a flag NA HORA, mas o pintor chega pela rede
// (import tardio de `world/rotulos3d`, chunk separado). O quadro levava
// `texto3d: this.rotulos3dLigado` cru: entre o clique e o chunk o Atlas
// ficava sem nome de corpo nenhum — e num 404 de deploy novo a promise
// rejeitava sem tratamento e os nomes sumiam PARA SEMPRE. Aqui se
// executa a LINHA REAL do quadro com um `this` de mentira, no precedente
// do bloco da política de luz acima.
// ============================================================
describe('a beta dos rótulos 3D (item 109): o 2D pinta até o 3D existir', () => {
  const GATE = FONTE.match(/\n *texto3d: (.*),\n/);

  /** a expressão real do quadro, avaliada com a flag e o pintor dados */
  const texto3dNoQuadro = (ligado: boolean, pintor: unknown): boolean =>
    new Function(`return (${GATE![1]});`).call({
      rotulos3dLigado: ligado,
      rotulos3d: pintor,
    });

  it('a varredura acha a linha — um padrão quebrado passaria calado', () => {
    expect(GATE, 'o quadro não entrega mais `texto3d`').not.toBeNull();
  });

  it('flag ligada SEM pintor: `texto3d` é falso e o 2D continua pintando', () => {
    // é a janela do import em voo E o estado permanente após uma falha
    // de carga — nos dois, apagar o texto 2D deixaria o corpo sem nome
    expect(texto3dNoQuadro(true, undefined)).toBe(false);
  });

  it('flag ligada COM pintor: o 3D assume o texto', () => {
    expect(texto3dNoQuadro(true, {})).toBe(true);
  });

  it('flag desligada: nunca — nem com o pintor vivo de uma ligada anterior', () => {
    expect(texto3dNoQuadro(false, {})).toBe(false);
  });
});

// ============================================================
// O RELÓGIO DO FILME É DO FILME (item 108, 30/08).
//
// O DEFEITO QUE ESTE BLOCO EXISTE PARA NÃO DEIXAR VOLTAR: o tick do
// filme escrevia `jdPedido = jdDoFilme(journeyT)` atrás de uma guarda
// `!this.debug.has('jd')`. A porta parecia do operador — mas o Atlas
// abre AO VIVO por desenho, então `naEpoca` é falso sempre e QUALQUER
// gesto que espelhe a URL (`urlComMomento` em `useEspelhoDaUrl.ts`)
// grava `&jd=` de hoje na barra de endereços. Um F5, um link
// compartilhado ou uma aba restaurada devolviam esse `?jd=` ao boot, a
// guarda calava o relógio do roteiro e a coda mirava uma Terra a 263
// milhões de km em vez de 34.868. Nenhuma porta de visitante tira o
// relógio do filme.
//
// A LINHA REAL É EXECUTADA com um `this` de mentira — o precedente do
// gate dos rótulos 3D e das portas do harness acima. Recolocar a
// condição antiga reprova aqui: a linha extraída deixaria de escrever.
// ============================================================
describe('o relógio do filme é do filme — a porta ?jd= não o cala (item 108)', () => {
  // a condição fica no grupo: qualquer guarda que alguém recoloque
  // entra aqui e vai ser EXECUTADA, não lida.
  // Recortado DO PRÓPRIO tick — a auditoria de 30/08 provou que uma
  // cópia morta do bloco noutro método enganava a varredura solta; a
  // unicidade da linha é cobrada no primeiro veredito abaixo.
  const DO_TICK = FONTE.slice(FONTE.indexOf('private tick('));
  const BLOCO = DO_TICK.match(
    /\n {4}(if \([^\n]*\) \{\n {6}this\.maquinaDoTempo\.jdPedido = this\.filme\.jdDoFilme\(this\.journeyT\);\n {4}\})/
  );

  /** roda o bloco REAL do tick com a fase, o t e as portas que se quiser */
  const tick = (phase: string, journeyT: number, portas: [string, string][]) => {
    const alvo = {
      phase,
      journeyT,
      debug: new Map(portas),
      filme: filmeDe(),
      maquinaDoTempo: { jdPedido: Number.NaN },
    };
    new Function(BLOCO![1]).call(alvo);
    return alvo.maquinaDoTempo.jdPedido;
  };

  it('a varredura acha o bloco — um padrão quebrado passaria calado', () => {
    expect(BLOCO, 'o tick não escreve mais `jdPedido = this.filme.jdDoFilme(journeyT)`').not.toBeNull();
    // e a linha viva é ÚNICA no arquivo: uma cópia morta em outro canto
    // reprovaria AQUI, em vez de se oferecer à varredura no lugar dela
    expect(FONTE.match(/jdPedido = this\.filme\.jdDoFilme\(this\.journeyT\);/g)).toHaveLength(1);
  });

  it('COM ?jd= na URL o filme SEGUE corrigindo o relógio — os dois trechos', () => {
    // a coda (t=231, o quadro do pouso sobre as Américas) e um ato
    // qualquer: os dois têm de sair na data do ROTEIRO, não na da porta
    expect(tick('journey', 231, [['jd', '2465000']])).toBe(JD_DO_FILME_TDB);
    expect(tick('journey', 40, [['jd', '2465000']])).toBe(EPOCA_JD_TDB);
  });

  it('...e sem a porta, idêntico — a porta nunca foi a variável', () => {
    expect(tick('journey', 231, [])).toBe(JD_DO_FILME_TDB);
    expect(tick('journey', 40, [])).toBe(EPOCA_JD_TDB);
  });

  it('fora do filme o bloco não escreve nada — o Atlas tem o relógio dele', () => {
    // o controle que prova que o bloco extraído é código de verdade, com
    // o gate de fase vivo: se ele escrevesse sempre, o Atlas perderia a
    // data do visitante no primeiro quadro
    expect(tick('atlas', 231, [['jd', '2465000']])).toBeNaN();
    expect(tick('intro', 40, [])).toBeNaN();
  });

  it('quem aperta "Ver o filme" com o relógio do Atlas andando termina na data do filme — a tela final não devolve o céu ao AO VIVO (item 228)', () => {
    // o caminho do dono no iPhone: o Atlas abre AO VIVO, "Ver o filme"
    // chama o `play()` REAL, a viagem corre até o fim com o bloco REAL
    // do tick, e a tela final fica 2 s parada com o relógio batendo —
    // na ordem do tick (o relógio no topo, a correção do filme depois)
    const PLAY = FONTE.match(/\n {2}play\(id\?: string\) \{\n([\s\S]*?)\n {2}\}\n/);
    expect(PLAY, 'o `play()` sumiu do Director').not.toBeNull();
    const ligarOs = {
      'AO VIVO': (m: MaquinaDoTempo) => m.alternarAoVivo(),
      '⏵': (m: MaquinaDoTempo) => m.andarNoTempo(1),
    };
    for (const [nome, ligar] of Object.entries(ligarOs)) {
      const maquina = new MaquinaDoTempo({
        onTempo: () => {},
        perturbar: () => {},
        aoChegarFonte: () => {},
        signal: () => new AbortController().signal,
        disposed: () => false,
      });
      // a fonte já chegou: nada aqui toca a rede
      maquina.faseDaEfemeride = 'viva';
      maquina.efemeride = {} as never;
      ligar(maquina);
      const legendas: unknown[][] = [];
      const alvo = {
        phase: 'atlas',
        journeyT: 0,
        events: { onCaption: (...a: unknown[]) => legendas.push(a) },
        debug: new Map(),
        rig: { reset: () => {} },
        filme: filmeDe(),
        setPhase(p: string) {
          this.phase = p;
        },
        maquinaDoTempo: maquina,
      };
      new Function('id', PLAY![1]).call(alvo, undefined);
      // e a tela larga a legenda que ficou da cena anterior
      expect(legendas, nome).toEqual([[-1, '', '']]);
      const quadro = (dt: number) => {
        maquina.andarORelogio(dt);
        new Function(BLOCO![1]).call(alvo);
      };
      alvo.journeyT = 231;
      quadro(1 / 30);
      expect(maquina.jdVivo, `${nome}: o pouso`).toBe(JD_DO_FILME_TDB);
      alvo.phase = 'end';
      for (let i = 0; i < 60; i++) quadro(1 / 30);
      expect(maquina.jdVivo, `${nome}: a tela final, 2 s depois`).toBe(JD_DO_FILME_TDB);
    }
  });
});

// ============================================================
// A TROCA DE FONTE EM VOO (`?poeira=teste` → "Gaia média"): enquanto o
// Gaia baixa, o volume SINTÉTICO não pode seguir na tela nem contar como
// pronto — e, passando por "de hoje" antes, não pode voltar a ser assado
// sob o pedido do Gaia.
//
// A BANCADA RODA O CÓDIGO REAL: os corpos de `forcarPoeira`,
// `aplicarPoeira`, `definirPoeira`, `tentarCarregarPoeira` e dos getters
// `fonteDesejada` e `captura` são arrancados do `director.ts` e rodados
// com um `this` de mentira em volta de uma `Nebula` DE VERDADE (a bancada
// sem GPU de `world/nebula.test.ts`) — o precedente é o fio `zoom` de
// `zoomDaRoda.test.ts`. De mentira só a rede (o download do Gaia fica em
// voo até o teste o resolver) e os termos da captura alheios à poeira,
// todos assentados.
//
// O QUE MORDE, conferido contra o código de antes: a Nebula seguia com a
// textura sintética durante o download e `captura.pronto` subia com ela;
// e pela rota "de hoje" o quadro seguinte assava o sintético com o modo
// ligado, com a URL já dizendo Gaia.
// ============================================================
describe('a troca de fonte da poeira em voo: a captura espera o volume novo', () => {
  /** o corpo de um membro do Director, da assinatura ao `  }` que o fecha */
  const corpoDe = (assinatura: string) => {
    const cabeca = `\n  ${assinatura} {\n`;
    const i = FONTE.indexOf(cabeca);
    expect(i, `\`${assinatura}\` sumiu do director.ts`).toBeGreaterThan(0);
    return FONTE.slice(i + cabeca.length, FONTE.indexOf('\n  }\n', i));
  };
  // as duas únicas sintaxes do corpo de `tentarCarregarPoeira` que o
  // `new Function` não lê: um genérico de TS e o `import.meta` do Vite
  const GENERICO = 'Promise.resolve<VolumeDePoeira | null>(';
  const BASE = 'import.meta.env.BASE_URL';
  const esperar = () => new Promise((r) => setTimeout(r, 0));

  /** um bloco de `lado`³ voxels — o sintético tem 2, o "Gaia" tem 3 */
  const bloco = (lado: number): VolumeDePoeira => ({
    descritor: {
      kind: 'volume',
      file: 'x.bin',
      dims: [lado, lado, lado],
      voxelPc: 20,
      originPc: [-20, -20, -20],
      scale: 1000,
      type: 'float16',
      byteLength: 2 * lado ** 3,
      sha256: '',
      innerRadiusPc: 0,
      outerRadiusPc: 40,
    },
    dados: new Uint16Array(lado ** 3),
  });

  interface Bancada {
    cartOn: boolean;
    cartResolvido: boolean;
    forcarPoeira(variante: string | null): void;
    aplicarPoeira(): void;
    tentarCarregarPoeira(): void;
    readonly captura: { pronto: boolean; poeira: boolean };
  }

  /** o boot de `?poeira=teste` (construtor + init) já assado na tela */
  async function bootComTeste() {
    const nebula = new Nebula(0.5);
    const mats = nebula as unknown as {
      material: THREE.ShaderMaterial;
      volumeMaterial: THREE.ShaderMaterial;
    };
    const uniforme = (nome: string): unknown => mats.material.uniforms[nome].value;
    // cada desenho anota o que o raymarch e o bake estavam lendo
    const desenhos: { tex: unknown; modo: unknown }[] = [];
    const renderer = {
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      render: () => {
        for (const m of [mats.material, mats.volumeMaterial]) {
          desenhos.push({ tex: m.uniforms.uPoeiraTex.value, modo: m.uniforms.uPoeiraModo.value });
        }
      },
    } as unknown as THREE.WebGLRenderer;
    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 100);
    camera.position.set(10, 20, 30);
    camera.updateMatrixWorld();
    const quadro = () => nebula.render(renderer, camera);

    let chegar: (v: VolumeDePoeira | null) => void = () => {};
    const livres = {
      THREE,
      poeiraParaMotor,
      julgarProntidao,
      QUADROS_TENTANDO_FONTE,
      BASE_URL: '/',
      sondarGl: () => ({ max3DTextureSize: 2048 }),
      carregarVolumeDePoeira: () =>
        new Promise<VolumeDePoeira | null>((r) => {
          chegar = r;
        }),
    };
    const metodo = (params: string, corpo: string) =>
      new Function(...Object.keys(livres), `return function (${params}) {\n${corpo}\n};`)(
        ...Object.values(livres)
      );
    const tentar = corpoDe('private tentarCarregarPoeira()');
    expect(tentar).toContain(GENERICO);
    expect(tentar).toContain(BASE);

    const alvo: Record<string, unknown> = {
      nebula,
      debug: new URLSearchParams('poeira=teste'),
      engine: { quality: 'cinema', preset: { poeira: 'hoje' } },
      poeiraForcada: null,
      poeiraTeste: true,
      poeiraModoPedido: 0,
      cartOn: false,
      cartResolvido: false,
      cartMode: 'blend',
      dustVolumeManifesto: bloco(3).descritor,
      abortController: new AbortController(),
      disposed: false,
      poeiraPedidoId: 0,
      poeiraFonteTentada: null,
      poeiraCarga: 'pendente',
      poeiraFonte: null,
      volumeSinteticoDePoeira: () => bloco(2),
      publicarPoeira: () => {},
      perturbar: () => {},
      publicarQualidade: () => {},
      // os termos da captura alheios à poeira, todos assentados
      phase: 'atlas',
      freezeJourney: true,
      roam: { animando: false },
      veuDoAtlas: { emCurso: false },
      maquinaDoTempo: { aoVivo: false, sentidoDoTempo: 0, faseDaEfemeride: 'pronta' },
      noPalco: [],
      atlas: { animando: false },
      trocaPedida: null,
      orbitas: null,
      palco: { ligado: false },
      quadrosTentandoFonte: 0,
      sun: { assentado: true },
      quadrosEstaveis: 99,
      tierDoMundo: 'cinema',
      noNebula: false,
      forcarPoeira: metodo('variante', corpoDe('forcarPoeira(variante: TipoDePoeira | null)')),
      aplicarPoeira: metodo('', corpoDe('private aplicarPoeira()')),
      definirPoeira: metodo(
        'config',
        corpoDe('definirPoeira(config: { modo: number; ganho: number; gama: number; lanes: number })')
      ),
      tentarCarregarPoeira: metodo('', tentar.replace(GENERICO, 'Promise.resolve(').replace(BASE, 'BASE_URL')),
    };
    Object.defineProperty(alvo, 'fonteDesejada', {
      get: metodo('', corpoDe("private get fonteDesejada(): 'gaia' | 'sintetica'")),
    });
    Object.defineProperty(alvo, 'captura', { get: metodo('', corpoDe('get captura()')) });
    const d = alvo as unknown as Bancada;

    // o construtor guarda o pedido (sem cartografia resolvida, nada
    // dispara); o `init` a resolve e tenta — o sintético chega na hora
    d.aplicarPoeira();
    d.cartOn = true;
    d.cartResolvido = true;
    d.tentarCarregarPoeira();
    await esperar();
    quadro();
    return { d, uniforme, desenhos, quadro, chegar: (v: VolumeDePoeira | null) => chegar(v) };
  }

  it('a bancada de partida é honesta: `?poeira=teste` assa o sintético e a captura solta', async () => {
    const b = await bootComTeste();
    expect((b.uniforme('uPoeiraTex') as THREE.Data3DTexture).image.width).toBe(2);
    expect(b.uniforme('uPoeiraModo')).toBe(1);
    expect(b.d.captura.pronto).toBe(true);
  });

  it('direto para "Gaia média": o sintético sai da tela NA HORA e a captura espera o Gaia chegar', async () => {
    const b = await bootComTeste();
    const sintetica = b.uniforme('uPoeiraTex');

    b.d.forcarPoeira('media');
    expect(b.uniforme('uPoeiraTex'), 'o volume sintético seguiu na tela').not.toBe(sintetica);
    expect(b.uniforme('uPoeiraModo')).toBe(0);
    for (let i = 0; i < 3; i++) b.quadro();
    expect(b.d.captura.poeira, 'a captura soltou com o download em voo').toBe(false);
    expect(b.d.captura.pronto).toBe(false);

    b.chegar(bloco(3));
    await esperar();
    b.quadro();
    expect((b.uniforme('uPoeiraTex') as THREE.Data3DTexture).image.width).toBe(3);
    expect(b.uniforme('uPoeiraModo')).toBe(1);
    expect(b.d.captura.pronto).toBe(true);
  });

  it('pela rota "de hoje": nenhum quadro assa o sintético sob o pedido do Gaia — e a falha do download também solta a captura', async () => {
    const b = await bootComTeste();
    const sintetica = b.uniforme('uPoeiraTex');
    b.d.forcarPoeira('hoje');
    b.quadro();

    b.desenhos.length = 0;
    b.d.forcarPoeira('media');
    b.quadro();
    expect(b.desenhos.length, 'o quadro não desenhou nada — a prova seria vazia').toBeGreaterThan(0);
    expect(b.desenhos.filter((x) => x.tex === sintetica && x.modo !== 0)).toEqual([]);
    expect(b.d.captura.pronto).toBe(false);

    // o veredito de falha é definitivo (sem retentativa): nada a esperar
    b.chegar(null);
    await esperar();
    b.quadro();
    expect(b.uniforme('uPoeiraModo')).toBe(0);
    expect(b.d.captura.pronto).toBe(true);
  });

  // a foto do juiz 2 quadros depois do pronto pegava o clarão a meio da
  // rampa de 300 ms (poeira-shaders, transição b, 22/11): o pronto espera
  // a rampa do orçamento E a da oclusão assentarem
  it('a captura espera a rampa do clarão: entrando e tapado por um corpo', async () => {
    const b = await bootComTeste();
    const clarao = new ClaraoDeAsas([]);
    (b.d as unknown as { clarao: ClaraoDeAsas }).clarao = clarao;
    const quadro = {
      camPos: new THREE.Vector3(0, 0, 0.001),
      screenH: 900,
      dtS: 1 / 60,
      solVisivel: true,
      solturaDoSol: 1,
      expoM0: EXPO_M0,
      sigmaPx: SIGMA_PX,
    };
    clarao.atualizar(quadro);
    const interna = clarao as unknown as {
      slots: { indice: number }[];
      registrarOclusao(vaga: number, oculto: boolean): void;
    };
    const k = interna.slots.findIndex((s) => s.indice === 0);
    expect(k, 'o Sol de casa não ganhou vaga — a prova seria vazia').toBeGreaterThanOrEqual(0);
    expect(b.d.captura.pronto, 'o pronto subiu com o clarão entrando').toBe(false);
    interna.registrarOclusao(k, false); // a primeira resposta da sonda (sem GPU nesta suíte)
    for (let i = 0; i < 30; i++) clarao.atualizar(quadro);
    expect(b.d.captura.pronto).toBe(true);

    interna.registrarOclusao(k, true);
    clarao.atualizar(quadro);
    expect(b.d.captura.pronto, 'o pronto subiu com o clarão apagando atrás do corpo').toBe(false);
    for (let i = 0; i < 30; i++) clarao.atualizar(quadro);
    expect(b.d.captura.pronto).toBe(true);
    clarao.dispose();
  });

  // o quadro em que o deslocado zerou e virou vaga DEPOIS de a fase 2
  // procurar uma: nenhuma rampa anda, e quem segura o pronto é só o
  // entrante esperando (`passoDoOrcamento` devolve `esperando`)
  it('a captura espera a troca do orçamento no quadro em que o deslocado zerou e nada anda', async () => {
    const b = await bootComTeste();
    // orçamento cheio a 1 pc: nomeadas em todas as vagas menos uma, e nessa a
    // visitada 0, a mais fraca; a visitada 1 entra com folga de sobra sobre
    // ela. O cadastro é 0 = Sol, as nomeadas e depois as visitadas
    const nomeadas = Array.from({ length: ORCAMENTO_DO_CLARAO - 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / ORCAMENTO_DO_CLARAO;
      return { n: `nomeada ${i}`, x: Math.cos(a), y: Math.sin(a), z: 0, m: 0, d: 1 };
    }) as StarsMeta['named'];
    const clarao = new ClaraoDeAsas(nomeadas);
    (b.d as unknown as { clarao: ClaraoDeAsas }).clarao = clarao;
    const interna = clarao as unknown as {
      slots: { indice: number; ganho: number; alvo: number }[];
      registrarOclusao(vaga: number, oculto: boolean): void;
    };
    const visitada = (vaga: number, mBase: number) => {
      return { vaga, pos: { x: 0, y: 0, z: vaga ? -1 : 1 }, mBase, cor: [1, 1, 1] as const, soltura: 1 };
    };
    const cheios = [visitada(0, 2)];
    const quadro = (visitadas: ReturnType<typeof visitada>[]) => ({
      camPos: new THREE.Vector3(0, 0, 0),
      screenH: 900,
      dtS: 1 / 60,
      solVisivel: false,
      solturaDoSol: 1,
      expoM0: EXPO_M0,
      sigmaPx: SIGMA_PX,
      visitadas,
    });
    clarao.atualizar(quadro(cheios));
    interna.slots.forEach((s, k) => s.indice >= 0 && interna.registrarOclusao(k, false));
    for (let i = 0; i < 30; i++) clarao.atualizar(quadro(cheios));
    expect(interna.slots.every((s) => s.indice >= 0), 'o orçamento não encheu — a prova seria vazia').toBe(true);
    expect(b.d.captura.pronto).toBe(true);

    const comEntrante = [...cheios, visitada(1, 0)];
    const iFraca = 1 + nomeadas.length;
    const iEntrante = iFraca + 1;
    let viuOQuadro = false;
    for (let i = 0; i < 40 && !viuOQuadro; i++) {
      clarao.atualizar(quadro(comEntrante));
      const fracaSaiu = !interna.slots.some((s) => s.indice === iFraca);
      const entranteDentro = interna.slots.some((s) => s.indice === iEntrante);
      if (!fracaSaiu || entranteDentro) continue;
      viuOQuadro = true;
      expect(interna.slots.every((s) => s.ganho === s.alvo), 'uma rampa ainda anda neste quadro').toBe(true);
      expect(b.d.captura.pronto, 'o pronto subiu com o entrante ainda sem vaga').toBe(false);
    }
    expect(viuOQuadro, 'nenhum quadro com o deslocado fora e o entrante sem vaga — a prova seria vazia').toBe(true);
    clarao.atualizar(quadro(comEntrante));
    const kEntrante = interna.slots.findIndex((s) => s.indice === iEntrante);
    expect(kEntrante, 'o entrante não ganhou a vaga').toBeGreaterThanOrEqual(0);
    interna.registrarOclusao(kEntrante, false);
    for (let i = 0; i < 30; i++) clarao.atualizar(quadro(comEntrante));
    expect(b.d.captura.pronto).toBe(true);
    clarao.dispose();
  });

  it('o selo recebe a bancada pelo estado VIVO: `teste` enquanto ela vale, a variante do menu depois que `forcarPoeira` a desarma', () => {
    const linha = corpoDe('get selo(): EstadoDaVista').match(/\n\s*poeira: (.+),\n/);
    expect(linha, 'o selo não recebe mais a poeira').not.toBeNull();
    const poeiraNoSelo = (estado: { poeiraTeste: boolean; poeiraForcada: string | null }) =>
      new Function(`return ${linha![1]};`).call(estado);
    expect(poeiraNoSelo({ poeiraTeste: true, poeiraForcada: null })).toBe('teste');
    expect(poeiraNoSelo({ poeiraTeste: false, poeiraForcada: 'media' })).toBe('media');
    // `?poeira=xyz`: nem bancada nem variante — nada a declarar
    expect(poeiraNoSelo({ poeiraTeste: false, poeiraForcada: null })).toBeNull();
  });
});

// arremates da rodada 2 (20/11): no Cinema/Alta com o gás antigo ou a
// nebulosa desligada o atlas de 19,2 MiB ficava reservado sem leitor;
// auditoria rodada 3, M10: também com a poeira pedida (a pirâmide montada
// o segurava) — sai quando ninguém o lê, e a volta paga a reserva
describe('o atlas da pirâmide sem leitor sai da GPU', () => {
  it('solta sem gás que leia a pirâmide (com ou sem a poeira pedida) e fora do computador sem ela', () => {
    const inicio = FONTE.indexOf('    const tierDeComputador = ');
    const fim = FONTE.indexOf('this.nebula.soltarAtlasOcioso();', inicio);
    expect(inicio).toBeGreaterThan(0);
    const regra = new Function(FONTE.slice(inicio, fim) + 'return true; } return false;');
    const solta = (quality: string, gasLeAPiramide: boolean, piramideDesejada: string | null) =>
      regra.call({ engine: { quality }, gasLeAPiramide, piramideDesejada }) as boolean;
    expect(solta('cinema', true, null)).toBe(false);
    expect(solta('alta', false, null)).toBe(true);
    expect(solta('cinema', false, null)).toBe(true);
    expect(solta('performance', true, null)).toBe(true);
    expect(solta('cinema', false, 'gaia')).toBe(true);
    expect(solta('performance', true, 'gaia')).toBe(false);
  });

  // M10: o tick solta a pirâmide sem leitor com `piramideTier = null`; a
  // última linha de `garantirPiramide` não pode remontá-la no quadro seguinte
  it('sem gás que leia, garantirPiramide não remonta a pirâmide solta; o gás que volta a remonta', () => {
    const linha = '    if (this.piramideCarregada && this.piramideTier !== this.engine.quality) this.montarPiramide();';
    expect(FONTE).toContain(linha);
    const cabeca = '\n  private montarPiramide() {\n';
    const i = FONTE.indexOf(cabeca);
    expect(i, '`montarPiramide` sumiu do director.ts').toBeGreaterThan(0);
    const montar = new Function(
      'orcamentoDaPiramide',
      'sondarGl',
      'mesmoOrcamento',
      FONTE.slice(i + cabeca.length, FONTE.indexOf('\n  }\n', i))
    );
    const garantirFim = new Function(linha);
    const montadas: unknown[] = [];
    const d = {
      gasLeAPiramide: false,
      piramideCarregada: {},
      piramideTier: null as string | null,
      engine: { quality: 'cinema' },
      nebula: { orcamentoDaPiramide: null, setPiramide: (e: unknown) => montadas.push(e) },
      montarPiramide() {
        montar.call(this, () => ({ vagas: 256 }), () => ({ max3DTextureSize: 2048 }), () => false);
      },
    };
    garantirFim.call(d);
    garantirFim.call(d);
    expect(montadas, 'a pirâmide sem leitor voltou à GPU').toEqual([]);
    expect(d.piramideTier).toBeNull();
    d.gasLeAPiramide = true;
    garantirFim.call(d);
    expect(montadas).toHaveLength(1);
    expect(d.piramideTier).toBe('cinema');
  });
});

describe('o relógio do filme a 1× é o do som (29/12): o quadro lento não o atrasa, e a voz não volta para repetir', () => {
  // Os métodos REAIS do director.ts num Director de mentira, quadro a quadro.
  const corpo = (assinatura: string) => {
    const i = FONTE.indexOf(`\n  ${assinatura} {\n`);
    expect(i, `\`${assinatura}\` sumiu do director.ts`).toBeGreaterThan(0);
    const ini = i + assinatura.length + 6;
    return FONTE.slice(ini, FONTE.indexOf('\n  }', ini));
  };
  const ANDA = new Function(corpo('private get filmeAnda(): boolean'));
  const PASSO = new Function('agora', 'dt', 'ENGASGO_MAXIMO_S', corpo('private passoDoFilme(agora: number, dt: number): number'));
  const ANDAR = new Function('dt', corpo('private andarOFilme(dt: number)'));
  const DO_SOM = new Function('performance', corpo('get instanteDoSom(): number'));
  const VISIBILIDADE = new Function('document', corpo('private readonly aoMudarVisibilidade = () =>'));
  const TETO = Number(FONTE.match(/const ENGASGO_MAXIMO_S = (\d+);/)![1]);

  const bancada = () => {
    const d = {
      phase: 'journey', freezeJourney: false, aberturaDoFilme: null as object | null,
      playbackRate: 1, filmeEm: null as number | null, journeyT: 0, engine: { quadroEm: 1000 },
      get filmeAnda() { return ANDA.call(d) as boolean; },
      passoDoFilme: (agora: number, dt: number) => PASSO.call(d, agora, dt, TETO) as number,
      /** um quadro que chega `ms` depois do anterior, com o passo grampeado do engine */
      quadro(ms: number) {
        d.engine.quadroEm += ms;
        ANDAR.call(d, Math.min(ms / 1000, 0.05));
      },
      doSom: (ms: number) => DO_SOM.call(d, { now: () => d.engine.quadroEm + ms }) as number,
    };
    d.quadro(16);
    d.journeyT = 0;
    return d;
  };

  it('a 12 quadros por segundo e com engasgos, dez segundos de relógio são dez segundos de filme', () => {
    const d = bancada();
    for (let i = 0; i < 100; i++) d.quadro(83);
    d.quadro(900);
    d.quadro(800);
    expect(d.journeyT).toBeCloseTo(10, 6);
    // no meio do quadro que demora, o som já se acerta pelo instante de agora
    expect(d.doSom(700)).toBeCloseTo(10.7, 6);
  });

  it('a abertura, a pausa, a aba escondida e o aparelho que dormiu não viram tempo de filme', () => {
    const d = bancada();
    d.aberturaDoFilme = {};
    d.quadro(3000);
    expect(d.doSom(400)).toBe(0);
    d.aberturaDoFilme = null;
    d.quadro(800);
    expect(d.journeyT).toBeCloseTo(0.05, 6);
    d.freezeJourney = true;
    d.quadro(4000);
    d.freezeJourney = false;
    d.quadro(700);
    expect(d.journeyT).toBeCloseTo(0.1, 6);
    VISIBILIDADE.call(d, { hidden: true });
    expect(d.doSom(3000)).toBeCloseTo(0.1, 6);
    VISIBILIDADE.call(d, { hidden: false });
    d.quadro(3000);
    expect(d.journeyT).toBeCloseTo(0.15, 6);
    d.quadro(60000);
    expect(d.journeyT).toBeCloseTo(0.2, 6);
  });

  it('a 2× e 4×, sem som, o passo é o de sempre', () => {
    const d = bancada();
    d.playbackRate = 2;
    d.quadro(83);
    expect(d.journeyT).toBeCloseTo(0.1, 6);
    expect(d.doSom(50)).toBeCloseTo(0.1, 6);
  });
});

describe('o salto da câmera chega ao palco: o seek e o corte declarado estalam a cessão por UM tick (E0 do ponto de luz)', () => {
  // O ponto branco sobre Júpiter aos 158 s do solar (06/10) era a cessão
  // animando 300 ms a partir do instante ANTERIOR ao seek. O tick é DOM +
  // WebGL: roda-se o `seek` REAL e as linhas REAIS do tick que tocam a
  // bandeira, na ordem em que estão nele — armar, publicar, consumir.
  const SEEK = FONTE.match(/\n {2}seek\(t: number\) \{\n([\s\S]*?)\n {2}\}\n/);
  const INICIO_DO_TICK = FONTE.indexOf('  private tick(rawTime: number, dt: number) {');
  const LINHAS = FONTE.slice(INICIO_DO_TICK, FONTE.indexOf('\n  }\n', INICIO_DO_TICK))
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => !l.startsWith('//') && l.includes('saltoDeCamera'));

  /** um Director de mentira com o `seek` e as linhas do tick de verdade */
  const bancada = () => {
    const alvo = { journeyT: 0, saltoDeCamera: false, rig: { duration: 321, reset() {} }, perturbar() {} };
    const q = { salto: false };
    const tick = (corte = false) => {
      new Function('q', 'r', LINHAS.join('\n')).call(alvo, q, { corte });
      return q.salto;
    };
    const seek = (t: number) => new Function('t', SEEK![1]).call(alvo, t);
    return { tick, seek };
  };

  it('a varredura acha o seek e as três linhas do tick, na ordem — um padrão quebrado passaria calado', () => {
    expect(SEEK, 'o `seek(t: number)` sumiu do director.ts').not.toBeNull();
    expect(LINHAS).toEqual([
      'if (r.corte) this.saltoDeCamera = true;',
      'q.salto = this.saltoDeCamera;',
      'this.saltoDeCamera = false;',
    ]);
  });

  it('seek ⇒ o quadro do palco do tick seguinte leva `salto`, e o seguinte a esse não', () => {
    const { tick, seek } = bancada();
    expect(tick()).toBe(false);
    seek(158);
    expect(tick()).toBe(true);
    expect(tick()).toBe(false);
  });

  it('corte declarado ⇒ o quadro do palco do MESMO tick leva `salto`, e o seguinte não', () => {
    const { tick } = bancada();
    expect(tick(true)).toBe(true);
    expect(tick()).toBe(false);
  });

  it('a troca de alvo que VIAJA não é salto para o clarão: a estrela tapada não pisca no globo de partida', () => {
    const CHAMADA = FONTE.slice(FONTE.indexOf('this.solNoQuadro.atualizarCorpoEClarao({'));
    const conta = CHAMADA.match(/\n\s+salto: (.+),\n/);
    expect(conta, 'o `salto` sumiu da chamada do clarão').not.toBeNull();
    const salto = (phase: string, animando: boolean) =>
      new Function(`return ${conta![1]};`).call({ quadroDoPalco: { salto: true }, phase, atlas: { animando } });
    expect(salto('atlas', true)).toBe(false);
    expect(salto('atlas', false)).toBe(true);
    // o filme que salta com a viagem do Atlas largada no meio continua saltando
    expect(salto('journey', true)).toBe(true);
  });
});

describe('o giro do aparelho na chegada pela Terra: recompõe enquanto ela é intocada, com ou sem animação (15/12)', () => {
  // Os métodos REAIS do director.ts, rodados num Director de mentira (como a
  // bancada do seek acima): o tick é DOM + WebGL, a decisão é só isto.
  const corpo = (assinatura: string) => {
    const i = FONTE.indexOf(`\n  ${assinatura} {\n`);
    expect(i, `\`${assinatura}\` sumiu do director.ts`).toBeGreaterThan(0);
    const ini = i + assinatura.length + 6;
    return FONTE.slice(ini, FONTE.indexOf('\n  }', ini)).replace(/const pose: PoseDoLink =/, 'const pose =');
  };
  const INICIAR = corpo('iniciarSobrevoo()');
  const REPOSAR = corpo('private reposarAEntrada()');
  const PASSAR = corpo('private passarAPose(nova: Readonly<Record<string, string>>)');
  const CHEGOU = corpo('private aoChegarAEfemeride()');
  const ANDAR = corpo('private andarORepouso(dt: number)');
  const GESTO = FONTE.match(/aoGestoNoSobrevoo = \(e: Event\) => \{\n([\s\S]*?)\n {2}\};/)![1];
  const AMBIENTE = ['window', 'entradaPedida', 'portasDaEntrada', 'lerPortaCam', 'THREE', 'REPOUSO_S', 'REPOUSO_GRAUS', 'REPOUSO_MAX_S'];

  const bancada = (reducedMotion: boolean) => {
    const janela = { location: { search: '?entrada=terra' }, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
    const ambiente = [janela, entradaPedida, portasDaEntrada, lerPortaCam, THREE, 1.6, 40, 3.6];
    const roda = (codigo: string, alvo: object, nomes: string[] = [], valores: unknown[] = []) =>
      new Function(...AMBIENTE, ...nomes, codigo).call(alvo, ...ambiente, ...valores);
    const emPe = lerPortaCam(portasDaEntrada(390 / 844, 'cinema').cam)!;
    const d: Record<string, unknown> & { atlas: { aplicada: PoseDoLink | null } & Record<string, unknown> } = {
      shotMode: false,
      phase: 'atlas',
      chegada: 'antes',
      reducedMotion,
      sobrevoo: new Sobrevoo(),
      repouso: null,
      engine: { camera: { aspect: 390 / 844 }, quality: 'cinema' },
      poseDaEntrada: portasDaEntrada(390 / 844, 'cinema', 844),
      atlas: {
        aplicada: null,
        poseDoLink: emPe,
        distanciaEmRaios: 1.064,
        herdarInclinacaoDaChegada() {},
        aplicarPoseDoLink(p: PoseDoLink) { this.aplicada = p; },
      },
      escada: { pinarEmRaios() {} },
      perturbar() {},
      soltarOuvintesDoSobrevoo() {},
    };
    d.aoGestoNoSobrevoo = (e: Event) => roda(GESTO, d, ['e'], [e]);
    d.passarAPose = (nova: Readonly<Record<string, string>>) => roda(PASSAR, d, ['nova'], [nova]);
    return {
      d,
      iniciar: () => roda(INICIAR, d),
      chegouAEfemeride: () => roda(CHEGOU, d),
      deitar: () => {
        (d.engine as { camera: { aspect: number } }).camera.aspect = 844 / 390;
        janela.innerHeight = 390;
        roda(REPOSAR, d);
      },
      quadro: () => roda(ANDAR, d, ['dt'], [1 / 60]),
      tocar: () => (d.aoGestoNoSobrevoo as (e: Event) => void)({ type: 'touchstart' } as Event),
    };
  };
  const deitada = () => lerPortaCam(portasDaEntrada(844 / 390, 'cinema', 390).cam)!;

  it('com movimento reduzido não há sobrevoo, e girar troca a pose direto, no primeiro quadro', () => {
    const b = bancada(true);
    b.iniciar();
    expect((b.d.sobrevoo as Sobrevoo).andando).toBe(false);
    b.deitar();
    b.quadro();
    expect(b.d.atlas.aplicada).toEqual(deitada());
    expect(b.d.repouso).toBeNull();
  });

  it('com o sobrevoo correndo, girar recompõe pela rampa suave', () => {
    const b = bancada(false);
    b.iniciar();
    expect((b.d.sobrevoo as Sobrevoo).andando).toBe(true);
    b.deitar();
    expect((b.d.repouso as { dur: number }).dur).toBeGreaterThan(0);
  });

  it('depois de um gesto do visitante, girar não recompõe nada', () => {
    for (const reduzido of [false, true]) {
      const b = bancada(reduzido);
      b.iniciar();
      b.tocar();
      b.deitar();
      expect(b.d.repouso, String(reduzido)).toBeNull();
    }
  });

  // a efeméride que chega depois de a capa sair (a rede caiu e a repetição a trouxe)
  const chamadas = (b: ReturnType<typeof bancada>) => {
    const conta = { reenquadrar: 0, recompor: 0, semMover: 0 };
    Object.assign(b.d.escada as object, {
      reenquadrarAposEfemeride: () => conta.reenquadrar++,
      recomporAlvo: () => conta.recompor++,
      recomporAlvoSemMover: () => conta.semMover++,
    });
    return conta;
  };

  it('efeméride tardia com a chegada intocada: o alvo segue a Terra e a vista passa à pose da chegada', () => {
    const b = bancada(false);
    const conta = chamadas(b);
    b.iniciar();
    // a vista andou (o sobrevoo, o retrato da época): não é mais a da chegada
    b.d.atlas.poseDoLink = deitada();
    b.chegouAEfemeride();
    expect(conta).toEqual({ reenquadrar: 0, recompor: 1, semMover: 0 });
    const r = b.d.repouso as { para: PoseDoLink; dPara: number };
    expect(r.para).toEqual(lerPortaCam(portasDaEntrada(390 / 844, 'cinema', 844).cam));
    expect(r.dPara).toBe(Number(portasDaEntrada(390 / 844, 'cinema', 844).d));
  });

  it('efeméride tardia com a chegada tocada: a câmera não se move — só o alvo, parado no mundo', () => {
    const b = bancada(false);
    const conta = chamadas(b);
    b.iniciar();
    b.tocar();
    b.chegouAEfemeride();
    expect(conta).toEqual({ reenquadrar: 0, recompor: 0, semMover: 1 });
    expect(b.d.repouso).toBeNull();
    expect(b.d.atlas.aplicada).toBeNull();
  });

  it('efeméride sob a capa (chegada ainda `antes`): o caminho de sempre, o degrau vivo se reaplica', () => {
    const b = bancada(false);
    const conta = chamadas(b);
    b.chegouAEfemeride();
    expect(conta).toEqual({ reenquadrar: 1, recompor: 0, semMover: 0 });
  });
});

describe('a capa segura a abertura do filme (19/12): as duas ordens dão no mesmo, o seek fica parado, a saída solta a que está pronta', () => {
  // Os métodos REAIS do director.ts num Director de mentira (como as bancadas
  // acima). A partida é o que o `play()` faz: marca a abertura e o
  // `setPhase('journey')` baixa a cortina — conferido no texto.
  const corpo = (assinatura: string) => {
    const i = FONTE.indexOf(`\n  ${assinatura} {\n`);
    expect(i, `\`${assinatura}\` sumiu do director.ts`).toBeGreaterThan(0);
    const ini = i + assinatura.length + 6;
    return FONTE.slice(ini, FONTE.indexOf('\n  }', ini));
  };
  const COBRIR = corpo('cobrirAbertura(coberta: boolean)');
  const BAIXAR = corpo('private baixarCortina()');
  const SUBIR = corpo('private subirCortina(fade: boolean)');
  const SEEK = corpo('seek(t: number)');
  const AVALIAR = corpo('private avaliarAbertura(dt: number, desenhado: boolean)');
  const PRONTA = corpo('get aberturaPronta(): boolean');

  const bancada = () => {
    const estilo = { transition: '', opacity: '' };
    const b = {
      engine: { renderer: { domElement: { style: estilo } } },
      aberturaDoFilme: null as { quietos: number; passos: number; paradaMs: number } | null,
      faltavamNaAbertura: 0,
      partes: [] as number[],
      esperas: [] as boolean[],
      events: {
        onAberturaPorVir: (espera: boolean) => { b.esperas.push(espera); },
        onParteDaAbertura: (parte: number) => { b.partes.push(parte); },
      },
      aberturaCoberta: false,
      sun: { assentado: true },
      quadroDoPalco: { screenHPx: 1080 },
      noPalco: [] as { friaNoGate: boolean; aCaminho: boolean; subindo: boolean; passos: number; faltam: number }[],
      journeyT: 0,
      saltoDeCamera: false,
      rig: { duration: 84, reset() {} },
      perturbar() {},
      estilo,
      cobrirAbertura(c: boolean) { new Function('coberta', COBRIR).call(b, c); },
      baixarCortina() { new Function(BAIXAR).call(b); },
      subirCortina(f: boolean) { new Function('fade', SUBIR).call(b, f); },
      seek(t: number) { new Function('t', SEEK).call(b, t); },
      avaliar(dt: number, desenhado = true) {
        new Function('dt', 'desenhado', 'julgarAbertura', AVALIAR).call(b, dt, desenhado, julgarAbertura);
      },
      get aberturaPronta(): boolean { return b.pronta; },
      get pronta(): boolean {
        return new Function('aberturaAssentou', PRONTA).call(b, aberturaAssentou) as boolean;
      },
      partir() {
        b.aberturaDoFilme = { quietos: 0, passos: 0, paradaMs: 0 };
        b.baixarCortina();
      },
    };
    return b;
  };

  it('com a Lua enchendo a tela a fila de imagens ocupada segura a cortina, até a saída da falha; com ela pequena, não', () => {
    const quadros = (diametroPx: number, temAVez: boolean, n: number) => {
      const b = Object.assign(bancada(), {
        lua: { corpo: { estadoVivo: { diametroPx } } }, vezDaImagem: { temAVez },
      });
      b.partir();
      for (let i = 0; i < n; i++) b.avaliar(1 / 60);
      return b.aberturaDoFilme === null;
    };
    expect(quadros(3000, true, 60 * PARADA_DA_ABERTURA_MS / 1000 - 1)).toBe(false);
    expect(quadros(3000, true, 60 * PARADA_DA_ABERTURA_MS / 1000 + 1)).toBe(true);
    expect(quadros(3000, false, QUADROS_QUIETOS_DA_ABERTURA)).toBe(true);
    expect(quadros(300, true, QUADROS_QUIETOS_DA_ABERTURA)).toBe(true);
  });

  it('a partida é a que a bancada imita', () => {
    expect(FONTE).toMatch(/this\.aberturaDoFilme = \{ quietos: 0, passos: 0, paradaMs: 0 \};\n {4}this\.setPhase\('journey'\);/);
    expect(FONTE).toContain("if (p === 'journey') this.baixarCortina();");
  });

  it('aviso antes ou depois do play: a abertura pendente, o relógio parado e o canvas à mostra', () => {
    const antes = bancada();
    antes.cobrirAbertura(true);
    antes.partir();
    const depois = bancada();
    depois.partir();
    expect(depois.estilo.opacity).toBe('0');
    depois.cobrirAbertura(true);
    for (const b of [antes, depois]) {
      expect(b.aberturaDoFilme).not.toBeNull();
      expect(b.estilo).toEqual({ transition: '', opacity: '' });
    }
  });

  it('coberta não abre nem por quietos nem pela rede parada, e o seek do link de retomada não a solta', () => {
    const b = bancada();
    b.cobrirAbertura(true);
    b.partir();
    b.seek(30);
    expect(b.journeyT).toBe(30);
    expect(b.pronta).toBe(false);
    for (let i = 0; i < QUADROS_QUIETOS_DA_ABERTURA; i++) b.avaliar(0.05);
    expect(b.pronta).toBe(true);
    b.avaliar(PARADA_DA_ABERTURA_MS / 1000);
    expect(b.aberturaDoFilme).not.toBeNull();
    // a fusão da capa começa: solta no mesmo instante, sem a fusão própria
    b.cobrirAbertura(false);
    expect(b.aberturaDoFilme).toBeNull();
    expect(b.estilo).toEqual({ transition: '', opacity: '' });
  });

  it('a espera mostra a parte do chão que já chegou, e só anda quando chega', () => {
    const b = bancada();
    b.partir();
    const lua = { friaNoGate: false, aCaminho: false, subindo: true, passos: 0, faltam: 0 };
    b.noPalco.push(lua);
    for (const faltam of [0, 80, 80, 60, 20]) {
      lua.faltam = faltam;
      b.avaliar(0.05);
    }
    expect(b.partes).toEqual([0, 0, 0, 0.25, 0.75]);
  });

  it('a capa que sai antes da cena não abre o filme (29/12): passa à cortina própria, que diz que espera, até a cena chegar', () => {
    const b = bancada();
    b.cobrirAbertura(true);
    b.partir();
    const terra = { friaNoGate: false, aCaminho: true, subindo: false, passos: 1, faltam: 0 };
    b.noPalco.push(terra);
    b.avaliar(0.05);
    b.cobrirAbertura(false);
    expect(b.aberturaDoFilme).not.toBeNull();
    expect(b.estilo.opacity).toBe('0');
    expect(b.esperas.at(-1)).toBe(true);
    // a Terra que desce devagar segura quanto for preciso: cada pedaço zera a conta
    for (let s = 0; s < 60; s++) {
      terra.passos++;
      b.avaliar(1);
    }
    expect(b.aberturaDoFilme).not.toBeNull();
    terra.aCaminho = false;
    for (let i = 0; i < QUADROS_QUIETOS_DA_ABERTURA; i++) b.avaliar(0.05);
    expect(b.aberturaDoFilme).toBeNull();
    expect(b.estilo.opacity).toBe('1');
    expect(b.esperas.at(-1)).toBe(false);
  });

  it('com a cena pronta, a abertura espera o começo do som enquanto ele chega; se ele para, o filme abre', () => {
    const som = { porVir: true, passos: 0 };
    const comSom = () => {
      const b = Object.assign(bancada(), { playbackRate: 1, somDaAbertura: () => som });
      b.partir();
      return b;
    };
    const b = comSom();
    for (let s = 0; s < 30; s++) {
      som.passos++;
      b.avaliar(1);
    }
    expect(b.aberturaDoFilme).not.toBeNull();
    som.porVir = false;
    for (let i = 0; i < QUADROS_QUIETOS_DA_ABERTURA; i++) b.avaliar(0.05);
    expect(b.aberturaDoFilme).toBeNull();

    som.porVir = true;
    const parado = comSom();
    parado.avaliar(0.05);
    parado.avaliar(PARADA_DA_ABERTURA_MS / 1000);
    expect(parado.aberturaDoFilme).toBeNull();
  });

  it('a rede parada conta tempo de motor desenhado, e só o que chega para quem a cena espera a zera', () => {
    const b = bancada();
    b.partir();
    for (let i = 0; i < 2 * QUADROS_QUIETOS_DA_ABERTURA; i++) b.avaliar(0.05, false);
    expect(b.pronta).toBe(false);
    expect(b.aberturaDoFilme).not.toBeNull();
    const lua = { friaNoGate: false, aCaminho: false, subindo: true, passos: 7, faltam: 0 };
    const foraDaTela = { friaNoGate: false, aCaminho: false, subindo: false, passos: 0, faltam: 0 };
    b.noPalco.push(lua, foraDaTela);
    b.avaliar(0.05);
    foraDaTela.passos++;
    b.avaliar(PARADA_DA_ABERTURA_MS / 1000 - 0.05);
    expect(b.aberturaDoFilme).not.toBeNull();
    b.avaliar(0.05);
    expect(b.aberturaDoFilme).toBeNull();
    expect(b.estilo.opacity).toBe('1');
  });
});
