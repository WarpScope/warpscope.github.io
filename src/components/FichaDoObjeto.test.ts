// Serve: chão — a ficha abre COMPACTA (não só a cheia) numa janela BAIXA
// da mesa, não só no celular — item B2, 09/09
// ============================================================
// O runner da casa é `node`, sem DOM (`vitest.config.ts`): um
// `<FichaDoObjeto>` não se monta aqui, e por isso o arquivo é `.test.ts`
// — a mesma régua de `components/Ajuda.test.ts`, que lê o FONTE em vez
// de renderizar. O que se pina aqui é só o GATE novo (B2): a compacta
// deixa de depender só de `celular` e passa a valer também numa janela
// baixa da mesa, pelo mesmo limiar que a paisagem baixa já usa em
// `06-responsivo.css` (480px).
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOMES_DOS_CORPOS } from '../three/atlasConfig';
import { ID_DO_PONTO_DO_ANEL, temVistaDosAneis } from '../three/world/pontoDoAnel';
import { lerPortaVer } from '../three/selo';
import { PT } from '../lib/idioma/pt';
import { EN } from '../lib/idioma/en';
import { SONDAS, sondaPorId } from '../lib/sondas';
import { cometaPorId, nomeConhecido } from '../lib/cometas';
import { SISTEMAS_PLANETARIOS, exoplanetaPorId } from '../lib/exoplanetas';
import { montarFichaDeCometa, montarFichaDeExoplaneta, montarFichaDeSonda } from '../lib/atlas/ficha';
import { passoDoRealce } from '../hooks/useRealce';
import { chaveDoAlvo } from '../lib/alvoEmFoco';

const FONTE = readFileSync(new URL('./FichaDoObjeto.tsx', import.meta.url), 'utf8');

describe('a ficha compacta também abre numa janela BAIXA da mesa (item B2, 09/09)', () => {
  it('detecta a janela baixa com o MESMO limiar da paisagem baixa (480px), por matchMedia com ouvinte', () => {
    // o mesmo padrão de `larguraEstreita`/`useCelular.ts`: leitura inicial
    // por matchMedia e um ouvinte de 'change' — nunca innerHeight solto,
    // que ficaria preso no tamanho do boot (o juiz de a11y redimensiona a
    // janela no meio da sessão).
    expect(FONTE).toContain("window.matchMedia?.('(max-height: 480px)').matches ?? false");
    expect(FONTE).toContain("window.matchMedia('(max-height: 480px)')");
    expect(FONTE).toContain("consulta.addEventListener('change', ouvir)");
  });

  it('a compacta e o atributo de estado dependem de celular OU janela baixa, não só de celular', () => {
    expect(FONTE).toContain('const compactavel = celular || janelaBaixa;');
    expect(FONTE).toContain('const compacta = compactavel && !fichaExpandida;');
    expect(FONTE).toContain(
      "data-ficha-estado={compactavel ? (fichaExpandida ? 'expandida' : 'compacta') : undefined}"
    );
    // o botão "Detalhes"/"Recolher" (`acoes`) segue o mesmo gate — antes
    // só nascia com `celular`, agora nasce sempre que a ficha é `compactavel`
    expect(FONTE).toMatch(/acoes=\{\s*compactavel \? \(/);
  });
});

// O CABEÇALHO DA COMPACTA NO CELULAR (12/11, crítica de visitante: o nome
// saía "Galáxi…" e o botão "De…"). O espaço do nome se mede no próprio
// cabeçalho (`@container`), em `rem` da raiz viva — que cresce com o `ui`
// —, e não por uma segunda largura de janela no JavaScript.
const CELULAR_CSS = readFileSync(new URL('../hud/09-celular.css', import.meta.url), 'utf8');

describe('o cabeçalho da compacta no celular mede o espaço do nome no próprio cabeçalho (12/11)', () => {
  it('não há mais régua de janela estreita na ficha', () => {
    expect(FONTE).not.toContain('max-width: 360px');
    expect(FONTE).not.toContain('data-ficha-largura');
    expect(CELULAR_CSS).not.toContain('data-ficha-largura');
  });

  it('as duas réguas de largura são de contêiner e em rem: sem eyebrow abaixo de 13,5rem, sem "?" abaixo de 12rem', () => {
    expect(CELULAR_CSS).toContain('container: cabecalho-da-ficha / inline-size;');
    const regras = [...CELULAR_CSS.matchAll(/@container cabecalho-da-ficha \(max-width: ([\d.]+)rem\) \{([\s\S]*?)\n {2}\}/g)];
    expect(regras.map((r) => [r[1], /hud-cabecalho-eyebrow \{\s*display: none/.test(r[2]), /hud-ajuda \{\s*display: none/.test(r[2])]))
      .toEqual([['13.5', true, false], ['12', false, true]]);
  });

  it('no celular o tipo e o nome quebram em vez de cortar, nos dois estados (13/11)', () => {
    const regra = CELULAR_CSS.match(
      /\.atlas-ficha :is\(\.hud-cabecalho-eyebrow, \.hud-cabecalho-titulo--nome, \.atlas-ficha-nome\),\s*\.atlas-ficha :is\(\.atlas-ficha-classe, \.atlas-ficha-nome\) > span \{([^}]*)\}/
    )?.[1];
    expect(regra).toContain('white-space: normal;');
    expect(regra).toContain('text-overflow: clip;');
  });
});

// O "APROXIMAR" TEM UMA REGRA SÓ (crítica de 13/11): em TRAPPIST-1 o botão
// continuava na ficha depois de usado, porque a ficha somava à regra da
// escada (`podeAproximar`, que já sabe da estrela com corpo e some no
// degrau de perto) uma segunda regra própria, "toda estrela visitável".
describe('o botão "Aproximar" segue só a escada', () => {
  it('a ficha não soma uma segunda regra à `podeAproximar`', () => {
    expect(FONTE).toContain('{podeAproximar && (');
    expect(FONTE).not.toContain('estrelaVisitavelPorNome(estrelaEmFoco)');
  });
});

// O ALVO DE UM LUGAR DO CÉU (M5, rodada 3): o `foco` de um lugar é o NOME
// TRADUZIDO, então trocar a língua fechava as seções e piscava o realce.
// SONDA, COMETA E EXOPLANETA (item 1.1, 01/12): o alvo era `null` para os
// três, então as seções abertas numa sonda passavam ao cometa seguinte (que
// abria com todas fechadas) e o pulso da troca não tocava.
// FASE 3.1 (01/12): a chave é a do alvo que a escada publica (`chaveDoAlvo`).
describe('a ficha guarda o alvo pelo id estável', () => {
  const alvoNoFonte = FONTE.replace(/\s+/g, ' ');

  it('o alvo de um lugar do céu é o id do lugar, não o nome traduzido', () => {
    expect(alvoNoFonte).toContain('const chave = alvo ? chaveDoAlvo(alvo) : null;');
    expect(alvoNoFonte).toContain('useRealce(chave)');
    expect(chaveDoAlvo({ classe: 'lugar', id: 'pleiades' })).toBe('lugar:pleiades');
  });

  it('sonda → 67P → exoplaneta: cada passo tem alvo próprio, as seções não passam e o pulso toca', () => {
    const sonda = sondaPorId('voyager-1')!;
    const cometa = cometaPorId('churyumov-gerasimenko')!;
    const sistema = SISTEMAS_PLANETARIOS[0];
    const planeta = sistema.planetas[0];
    const alvos = [
      chaveDoAlvo({ classe: 'sonda', id: sonda.id }),
      chaveDoAlvo({ classe: 'cometa', id: cometa.id }),
      chaveDoAlvo({ classe: 'exoplaneta', id: planeta.id }),
    ];
    // o mesmo id que a ficha montada já carrega: o prefixo não diverge
    expect([
      montarFichaDeSonda(sonda, null).id,
      montarFichaDeCometa(cometa, null, null).id,
      montarFichaDeExoplaneta(planeta, sistema, null).id,
    ]).toEqual(alvos);
    // as seções abertas valem só para o alvo que as abriu (`escolhidas`)
    const abertas = { corpo: alvos[0], secoes: ['sonda', 'missao'] };
    expect(alvos.map((alvo) => (abertas.corpo === alvo ? abertas.secoes : null))).toEqual([abertas.secoes, null, null]);
    // o pulso (`useRealce(alvo)`) conta uma troca a cada passo
    let passo = { valor: alvos[0] as unknown, calado: undefined as unknown, vezes: 0 };
    const vezes = alvos.slice(1).map((alvo) => (passo = passoDoRealce(passo, alvo, undefined)).vezes);
    expect(vezes).toEqual([1, 2]);
  });
});

// O NOME DO 67P (item 1.1, 01/12; fase 3.1b2): a barra dizia
// "Churyumov–Gerasimenko" e a ficha "67P/Churyumov–Gerasimenko". Desde a
// 3.1b2 o `App.tsx` acha o cometa pelo ALVO, e a escada já anuncia o nome
// da ficha: a barra recebe o mesmo texto que o resto, sem troca só dela.
describe('o 67P mostra o mesmo nome na barra e na ficha, e é achado pelo alvo', () => {
  const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');

  it('o cometa em foco sai do id, e a barra não recebe outro texto', () => {
    const emFoco = cometaPorId('churyumov-gerasimenko')!;
    expect(montarFichaDeCometa(emFoco, null, null).nome).toBe('67P/Churyumov–Gerasimenko');
    expect(nomeConhecido(emFoco)).toBe(montarFichaDeCometa(emFoco, null, null).nome);
    expect(APP).toContain("escada.alvo?.classe === 'cometa' ? (cometaPorId(escada.alvo.id) ?? null) : null");
    expect(APP).not.toContain('COMETAS.find(');
    expect(APP).not.toContain('nomeConhecido');
  });
});

// A SONDA E O EXOPLANETA (fase 3.1c): `App.tsx` e a barra os acham pelo
// ALVO, não pelo nome. A escada já anuncia `sonda.nome` / `planeta.nome`,
// o mesmo texto da ficha: nada muda na tela.
describe('a sonda e o exoplaneta em foco saem do alvo, com o nome da ficha', () => {
  const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const BARRA = readFileSync(new URL('./BarraOuAlcas.tsx', import.meta.url), 'utf8');

  it('o id acha cada sonda e cada exoplaneta, e a ficha tem o nome que a escada anuncia', () => {
    for (const sonda of SONDAS) {
      expect(montarFichaDeSonda(sondaPorId(sonda.id)!, null).nome, sonda.id).toBe(sonda.nome);
    }
    for (const sistema of SISTEMAS_PLANETARIOS) {
      for (const planeta of sistema.planetas) {
        const emFoco = exoplanetaPorId(planeta.id)!;
        expect(emFoco.sistema, planeta.id).toBe(sistema);
        expect(montarFichaDeExoplaneta(emFoco.planeta, emFoco.sistema, null).nome, planeta.id).toBe(planeta.nome);
      }
    }
    expect(APP).toContain("escada.alvo?.classe === 'sonda' ? (sondaPorId(escada.alvo.id) ?? null) : null");
    expect(APP).toContain("escada.alvo?.classe === 'exoplaneta' ? exoplanetaPorId(escada.alvo.id) : null");
    expect(APP).not.toContain('SONDAS.find(');
    expect(APP + BARRA).not.toContain('exoplanetaPorNome');
  });
});

// A ESTRELA (fase 3.1g): `App.tsx` a acha pelo ALVO, o id é o `n` do catálogo.
describe('a estrela em foco sai do alvo, não do texto do foco', () => {
  it('App.tsx acha a estrela pelo alvo e não compara mais com o foco', () => {
    const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(APP).toContain("escada.alvo?.classe === 'estrela'");
    expect(APP).toContain('nomeadas.find((s) => s.n === escada.alvo?.id)');
    expect(APP).not.toContain('s.n === foco');
  });
});

// O LUGAR (fase 3.1e): `App.tsx` e a barra o acham pelo ALVO, não pelo
// nome — a ficha e o "Grupo Local" da barra ficam os mesmos nas duas línguas.
describe('o lugar em foco sai do alvo, na ficha e na barra', () => {
  const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const BARRA = readFileSync(new URL('./BarraOuAlcas.tsx', import.meta.url), 'utf8');

  it('App e barra leem o id do lugar, e nenhum compara o nome anunciado', () => {
    expect(APP).toContain("escada.alvo?.classe === 'lugar'");
    expect(APP).not.toMatch(/l\.nome === foco|l\.nomeEn === foco/);
    expect(BARRA).toContain("escada.alvo?.classe === 'lugar' && foraDaViaLactea(escada.alvo.id)");
  });
});

// O BOTÃO "ANÉIS" (15/11; vista do corpo desde 16/11): o anel não é um
// lugar, é Saturno — o botão leva à vista dos anéis do corpo em foco, pelo
// mesmo caminho do `?ver=aneis`, e some dentro dela.
describe('os botões da escada que somem ao clicar deixam o foco na ficha', () => {
  it('"Aproximar", "Anéis" e "Sistema": sem isto o foco ia ao corpo da página e o Esc morria com a ficha aberta', () => {
    const escada = FONTE.slice(FONTE.indexOf('className="atlas-ficha-escada"'), FONTE.indexOf('A COMPACTA PARA AQUI'));
    const devolve = 'refDaFicha.current?.focus({ preventScroll: true });';
    for (const acao of ['onAproximar();', 'onAneis();', 'onSistema();']) {
      const depois = escada.slice(escada.indexOf(acao));
      expect(escada, acao).toContain(acao);
      expect(depois.indexOf(devolve), acao).toBeLessThan(depois.indexOf('</button>'));
      expect(depois.indexOf(devolve), acao).toBeGreaterThan(0);
    }
  });
});

describe('o botão "Anéis" leva à vista dos anéis do corpo em foco', () => {
  const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const BOOT = readFileSync(new URL('../hooks/useDirector.ts', import.meta.url), 'utf8');

  it('a ficha só o desenha com `onAneis`, e o App só o passa fora da vista dos anéis', () => {
    expect(FONTE).toContain('{onAneis && (');
    expect(APP).toContain(
      "const vistaDosAneis = temVistaDosAneis(corpoEmFoco) && escada.degrau !== 'aneis' ? corpoEmFoco : null;"
    );
    expect(APP).toContain(
      "onAneis={vistaDosAneis ? () => directorRef.current?.focarNoCorpo(vistaDosAneis, 'aneis') : null}"
    );
    // a ficha nos anéis é a do corpo: nenhuma ficha nem volta próprias
    expect(FONTE).not.toContain('voltarAoPlaneta');
    expect(APP).not.toContain("degrau === 'anel'");
  });

  it('dos corpos do Atlas, só Saturno tem a vista', () => {
    const comAnel = Object.keys(NOMES_DOS_CORPOS).filter((id) => temVistaDosAneis(id));
    expect(comAnel).toEqual(['saturn']);
    expect(temVistaDosAneis(null)).toBe(false);
  });

  it('os dois links abrem a vista: `?ver=aneis` e o atalho `?foco=aneis-de-saturno`', () => {
    expect(lerPortaVer('aneis')).toBe('aneis');
    expect(BOOT).toContain('const atalhoDosAneis = foco === ID_DO_PONTO_DO_ANEL;');
    expect(BOOT).toContain('atalhoDosAneis ? PLANETA_DO_PONTO_DO_ANEL : foco,');
    expect(BOOT).toContain("const ver = atalhoDosAneis ? 'aneis' : (lerPortaVer(query.get('ver')) ?? 'orbita');");
    expect(ID_DO_PONTO_DO_ANEL).toBe('aneis-de-saturno');
  });

  it('as frases existem nas duas línguas', () => {
    for (const chave of ['ficha.aneis', 'ficha.aneisAria', 'ficha.secao.aneis'] as const) {
      expect(PT[chave]).toBeTruthy();
      expect(EN[chave]).toBeTruthy();
    }
  });
});
