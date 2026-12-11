// Serve: chão — a gaveta desenha a tabela única; número de camadas sai dela, não daqui
// ============================================================
// O CONFIG ÚNICO existe para não haver duas listas de camadas. Estes
// testes cobram exatamente isso: que a gaveta desenhe a tabela da casa
// INTEIRA (nunca uma segunda lista), que as três famílias a repartam sem
// sobra, que o painel de Ajustes não a desenhe mais — a concorrência que
// o dono nomeou em 22/08 — e que nenhuma flag oferecida na UI seja flag
// que o Director não conhece: oferecer um controle que não controla nada
// é a forma mais barata de a UI mentir.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CAMADAS,
  CAMADAS_POR_FAMILIA,
  FAMILIAS_DE_CAMADAS,
  CORPOS_DO_SISTEMA,
  LUAS_DO_SISTEMA,
  ANOES_DO_SISTEMA,
  ASTEROIDES_DO_SISTEMA,
  HELIO_SEM_PONTO,
  NOMES_DOS_CORPOS,
  nomeDoCorpo,
  QUALIDADES,
  poeiraEmTexto,
  poeiraParaMotor,
  rotuloDaQualidade,
  tituloDeCorpo,
} from './atlasConfig';
import {
  ESCALAS_DE_RESOLUCAO,
  NEBULOSA_POR_NIVEL,
  PRESETS,
  TIER_DE_PRODUTO,
  lerPortaEscala,
  lerPortaNebulosa,
  lerPortaPoeira,
  lerPortaQualidade,
  tierMedido,
} from './core/engine';
import { HUD_POR_FASE } from './fases';
import { definirIdioma, t } from '../lib/idioma';
import { LABORATORIO_PADRAO } from './world/laboratorioDaGalaxia';

const DIRECTOR = readFileSync(new URL('./director.ts', import.meta.url), 'utf8');
const GALAXY = readFileSync(new URL('./world/galaxy.ts', import.meta.url), 'utf8');
// o leitor por quadro do `nosun` mudou de casa no corte 8 da onda da
// arquitetura: o gate do Sol vive no módulo, não na fachada
const SOL_NO_QUADRO = readFileSync(
  new URL('./director/solNoQuadro.ts', import.meta.url),
  'utf8'
);
// quem escreve a troca de qualidade — a última opção do painel que
// recarregava a página, viva desde os Ajustes C
const ESPELHO = readFileSync(
  new URL('../hooks/useEspelhoDaUrl.ts', import.meta.url),
  'utf8'
);
// os DOIS hospedeiros do seletor de qualidade (Ajustes D) e o medidor
// O QUE O APP DESENHA são DOIS arquivos desde 23/08: a barra de
// controles e a fileira de alças saíram do `App.tsx` para
// `components/BarraOuAlcas.tsx` (§11 do AGENTS), e as duas continuam
// sendo o mesmo assunto para quem lê daqui. Ler só um deles faria estas
// provas passarem a acusar a MUDANÇA DE ENDEREÇO em vez do defeito.
const APP =
  readFileSync(new URL('../App.tsx', import.meta.url), 'utf8') +
  readFileSync(new URL('../components/BarraOuAlcas.tsx', import.meta.url), 'utf8');
const AJUSTES = readFileSync(
  new URL('../components/Ajustes.tsx', import.meta.url),
  'utf8'
);
// o hospedeiro ÚNICO das camadas desde o item 61 (22/08)
const GAVETA = readFileSync(
  new URL('../components/HudDoAtlas.tsx', import.meta.url),
  'utf8'
);
const ENGINE = readFileSync(new URL('./core/engine.ts', import.meta.url), 'utf8');
const PREFERENCIAS = readFileSync(
  new URL('../lib/preferencias.ts', import.meta.url),
  'utf8'
);
// os quatro corpos do palco: o tier deles é lido na HORA de alocar. A
// carga (e com ela a leitura do tier) mudou de casa em 22/08 — era uma
// cópia por corpo, virou `carregarCanaisDoCorpo` em texturas.ts —, então
// o que se lê aqui é o pipeline único MAIS os quatro consumidores dele.
const TEXTURAS = readFileSync(
  new URL('./world/corpos/texturas.ts', import.meta.url),
  'utf8'
);
const CORPOS = (['terra', 'lua', 'rochoso', 'gigante'] as const).map(
  (nome) =>
    [
      nome,
      readFileSync(new URL(`./world/corpos/${nome}.ts`, import.meta.url), 'utf8'),
    ] as const
);

describe('a tabela de camadas da casa', () => {
  it('não repete flag — duas linhas com a mesma flag seriam dois donos', () => {
    const flags = CAMADAS.map((c) => c.flag);
    expect(new Set(flags).size).toBe(flags.length);
  });

  it('toda flag oferecida é flag que ALGUÉM lê por quadro', () => {
    for (const c of CAMADAS) {
      const lida =
        DIRECTOR.includes(`this.hide.has('${c.flag}')`) ||
        DIRECTOR.includes(`this.debug.has('${c.flag}')`) ||
        // as três da galáxia são lidas LÁ: o boot semeia por `Galaxy.dbg`
        // e a troca viva entra pelo setter que o Director roteia
        GALAXY.includes(`'${c.flag}'`) ||
        // o gate do Sol lê pelo fio do módulo (corte 8): `fios.escondido`
        // é o `hide.has` da fachada entregue por função
        SOL_NO_QUADRO.includes(`escondido('${c.flag}')`);
      expect(lida, `${c.flag} não é lida por ninguém`).toBe(true);
    }
  });

  it('TODAS trocam ao vivo — nenhuma opção do painel recarrega a página', () => {
    // A régua do dono: nenhuma opção do painel de Ajustes recarrega. As
    // três da galáxia (nodisc/nogdust/noglow) recarregavam por um
    // comentário podre — `bakeDiscLayers` roda inteiro de qualquer
    // jeito. Quem marcar uma camada como `viva: false` quebra aqui e
    // vai ter de provar que o mundo precisa MESMO ser reconstruído.
    // a conta SAI da tabela; o 19 que morava aqui era o pino que o item
    // 99 nomeia — "17 camadas" mudava a cada obra. Quem acresce uma
    // linha acresce na tabela, e a gaveta (atlas-smoke / a11y) deriva.
    expect(CAMADAS.filter((c) => !c.viva)).toEqual([]);
  });

  it('a QUALIDADE também não recarrega — o pedido vai ao Director, não ao browser', () => {
    // A última opção do painel que recarregava. Até 2026-08-20 este
    // caminho era `window.location.assign(url)`: gravava `?q=` e trocava
    // de documento, devolvendo o espectador à tela de título. A letra C
    // dos Ajustes o trocou por um pedido ao Director + o espelho da URL.
    const inicio = ESPELHO.indexOf('const changeQuality = ');
    expect(inicio).toBeGreaterThan(0);
    const corpo = ESPELHO.slice(inicio, ESPELHO.indexOf('\n  };', inicio));
    expect(corpo).toContain('setQuality(escolha)');
    expect(corpo).toContain('window.history.replaceState');
    expect(corpo).not.toContain('location.assign');
  });
});

describe('a troca de tier ao vivo (Ajustes C)', () => {
  it('o pedido de qualidade manda assar um mundo NOVO, não muda só o instrumento', () => {
    const inicio = DIRECTOR.indexOf('  setQuality(escolha: EscolhaDeQualidade) {');
    expect(inicio).toBeGreaterThan(0);
    const corpo = DIRECTOR.slice(inicio, DIRECTOR.indexOf('\n  }', inicio));
    // o instrumento na hora…
    expect(corpo).toContain('this.engine.applyQuality(q)');
    // …e a alocação em segundo plano
    expect(corpo).toContain('this.reassarMundo(q)');
  });

  it('o SWAP é atômico: nenhum `await` entre a troca dos ponteiros e o fim', () => {
    // O contrato inteiro do double-buffer mora nesta ausência. Um único
    // `await` aqui dentro cede a thread ao rAF, e o quadro que ele
    // deixasse passar desenharia meio mundo velho e meio mundo novo —
    // a galáxia nova com o Sol velho, ou o palco novo com o mapa velho.
    const inicio = DIRECTOR.indexOf('// ---- SWAP ATÔMICO');
    const fim = DIRECTOR.indexOf('// ---- fim do swap');
    expect(inicio).toBeGreaterThan(0);
    expect(fim).toBeGreaterThan(inicio);
    expect(DIRECTOR.slice(inicio, fim)).not.toContain('await');
  });

  it('o mundo velho é DESMONTADO inteiro — galáxia, os dois mapas e o Sol', () => {
    const inicio = DIRECTOR.indexOf('// ---- fim do swap');
    const corpo = DIRECTOR.slice(inicio, DIRECTOR.indexOf('\n  }', inicio));
    // as QUATRO peças que a troca realoca. O palco NÃO entra de
    // propósito: os corpos leem o tier na hora de pedir textura, e
    // refazê-los tirava o globo da tela por ~2 s (ver o bloco do swap).
    for (const peca of ['galaxy', 'dustMap', 'structureMap', 'sun']) {
      expect(corpo, `${peca} sobreviveu à troca`).toContain(`passo('${peca}'`);
    }
  });

  it('o corpo do palco lê o tier na HORA de alocar, não no construtor', () => {
    // A regra do NORTE ao pé da letra ("knob que decide alocação lê-se
    // ANTES de quem aloca"): a textura é preguiçosa, então o número que
    // decide o alvo de pixels só faz sentido no instante do pedido.
    // A leitura mora no pipeline único desde 22/08 — uma linha, não
    // quatro cópias —, e cada corpo tem de passar por ela.
    expect(TEXTURAS, 'o tier congelou de novo no construtor').toContain(
      'tier: () => QualityLevel;'
    );
    // A leitura mora em `pedir()` desde 31/08 e desce PRONTA ao
    // carregador (uma leitura por lote, não duas). Quem mede o
    // comportamento é `texturas.test.ts` — trocar o seletor e cobrar a
    // variante nova; este pino só cobra que a leitura não volte ao
    // construtor.
    expect(TEXTURAS, 'o alvo de pixels não lê o tier de agora').toContain(
      'const tier = rede.tier();'
    );
    // e desde o item 59 o ESTADO da textura mora lá junto com a carga:
    // o corpo declara o pedido e lê `pronta`/`carregando`, mas quem
    // guarda o quarteto ('fria'…'falhou'), as recargas e os texels
    // residentes é a casa única — quem voltasse a montar o seu próprio
    // estado sairia do double-buffer da troca de tier sem avisar.
    for (const [nome, fonte] of CORPOS) {
      expect(fonte, `${nome}: pede textura por fora do pipeline único`).toContain(
        'new TexturasDoCorpo({'
      );
      expect(fonte, `${nome}: voltou a guardar estado de textura em casa`).not.toContain(
        'EstadoDasTexturas'
      );
    }
  });

});

// ============================================================
// AJUSTES D — O AUTO É O 4º ESTADO, E A FRONTEIRA É POLÍTICA.
//
// A régua do dono, ao pé da letra: *detecção nunca decide; medição
// sugere; o visitante escolhe*. O que se cobra aqui é a fronteira, não
// a estética: nada troca de tier sem escolha, o boot sem `?q=` é uma
// CONSTANTE (nem storage, nem palpite sobre o aparelho), e a sugestão
// da medição é só uma frase enquanto o Auto não for escolhido.
// ============================================================
describe('os quatro estados do seletor (Ajustes D)', () => {
  it('a tabela é a única lista — os dois hospedeiros a leem, ninguém a redigita', () => {
    expect(QUALIDADES.map((q) => q.id)).toEqual([
      'cinema',
      'alta',
      'performance',
      'auto',
    ]);
    // o painel e a barra desenham a MESMA tabela; `<option>` digitado à
    // mão é a segunda lista nascendo (foi assim que ela viveu até aqui)
    expect(AJUSTES).toContain('QUALIDADES.map(');
    expect(APP).toContain('QUALIDADES.map(');
    expect(APP).not.toContain('<option value="cinema">');
    // e cada estado tem nome pt-BR e glifo — o seletor da barra é glifo
    for (const q of QUALIDADES) {
      expect(q.nome.length, `${q.id} sem nome`).toBeGreaterThan(3);
      expect(q.simbolo.length, `${q.id} sem símbolo`).toBe(1);
    }
  });

  it('sem `?q=` o tier é uma CONSTANTE — nem storage, nem detecção', () => {
    // A LÁPIDE, cobrada por ausência (a varredura invertida da casa): as
    // três decisões que o boot tomava pelo visitante morreram na letra D.
    expect(TIER_DE_PRODUTO).toBe('cinema');
    expect(ENGINE).not.toContain('defaultQualityForDevice(');
    expect(ENGINE).not.toContain('lerPreferencias(');
    expect(ENGINE).not.toContain('rendererSoftware');
    // e o storage não guarda mais o veredito medido em lugar nenhum
    expect(PREFERENCIAS).not.toContain('tierQueRodou?');
  });

  it('o storage não guarda campo que ninguém lê (a lápide da Wikipedia)', () => {
    // `wikipediaLigada` viveu no envelope sem UM chamador — o painel que
    // docs/PENDENCIAS.md (item 212) promete nunca nasceu. Campo assim promete uma opção
    // que não existe e faz o saneamento fingir que protege algo. Quando
    // o painel nascer, o campo nasce com ele; até lá, ausência cobrada.
    // O `?` é do CAMPO opcional, como na lápide do tierQueRodou acima:
    // é o que separa o campo vivo da lápide que o nomeia.
    expect(PREFERENCIAS).not.toContain('wikipediaLigada?');
    expect(PREFERENCIAS).not.toContain('p.wikipediaLigada');
  });

  it('a porta `?q=` aceita os quatro literais e nada mais (a lição do ?tone=constructor)', () => {
    for (const q of QUALIDADES) expect(lerPortaQualidade(q.id)).toBe(q.id);
    expect(lerPortaQualidade('constructor')).toBeNull();
    expect(lerPortaQualidade('AUTO')).toBeNull();
    expect(lerPortaQualidade('')).toBeNull();
    expect(lerPortaQualidade(null)).toBeNull();
    expect(lerPortaQualidade(undefined)).toBeNull();
  });

  it('o engine MEDE e avisa; ele não troca de tier sozinho', () => {
    // A fronteira inteira mora nesta ausência. O auto-quality chamava
    // `applyQuality` de dentro do laço — e chamava só a metade viva,
    // deixando a alocação no tier de antes. Quem aplica agora é o
    // Director, que sabe assar um mundo, e só sob a política `auto`.
    const laco = ENGINE.slice(ENGINE.indexOf('  start() {'), ENGINE.indexOf('  dispose() {'));
    expect(laco).not.toContain('this.applyQuality(');
    expect(laco).toContain('this.medicaoFns.forEach(');
    const aoMedir = DIRECTOR.slice(
      DIRECTOR.indexOf('private aoMedirOQuadro('),
      DIRECTOR.indexOf('private publicarQualidade(')
    );
    expect(aoMedir).toContain("this.troca.auto");
  });

  it('a MEDIDA recomeça a cada troca de tier — média do tier que saiu não vale', () => {
    const aplicar = ENGINE.slice(
      ENGINE.indexOf('applyQuality(q: QualityLevel'),
      ENGINE.indexOf('get medicao()')
    );
    expect(aplicar).toContain('this.medicaoAtual = null;');
    expect(aplicar).toContain('this.medidor.zerar();');
  });

  it('o que a medição INDICA: os limiares de sempre, agora como sugestão', () => {
    // cinema engasgado pede alta; alta engasgada pede performance; o
    // degrau de baixo não tem para onde cair
    expect(tierMedido('cinema', 30, false)).toBe('alta');
    expect(tierMedido('alta', 30, false)).toBe('performance');
    expect(tierMedido('performance', 5, false)).toBe('performance');
    // acima do limiar e longe do teto: nada a sugerir (= o de agora)
    expect(tierMedido('cinema', 60, false)).toBe('cinema');
    expect(tierMedido('alta', 40, false)).toBe('alta');
    // no teto do monitor a medida pede o degrau de cima, um por vez
    expect(tierMedido('performance', 60, true)).toBe('alta');
    expect(tierMedido('alta', 60, true)).toBe('cinema');
    expect(tierMedido('cinema', 60, true)).toBe('cinema');
    // e o teto NÃO resgata quem está abaixo do limiar (a queda manda)
    expect(tierMedido('cinema', 20, true)).toBe('alta');
  });

  it('a URL espelha a ESCOLHA, não o tier vivo — senão o Auto não caberia num link', () => {
    const inicio = ESPELHO.indexOf('const changeQuality = ');
    const corpo = ESPELHO.slice(inicio, ESPELHO.indexOf('\n  };', inicio));
    expect(corpo).toContain("url.searchParams.set('q', escolha)");
    expect(corpo).not.toContain("set('q', quality.tier)");
  });

  it('a frase da medição é UMA — o painel e o título do seletor contam igual', () => {
    expect(AJUSTES).toContain('rotuloDaQualidade(qualidade)');
    expect(APP).toContain('title={rotuloDaQualidade(quality)}');
    // …e o NOME ACESSÍVEL do seletor fica parado: nome que muda a cada
    // janela de medida desorienta quem ouve a tela. O que anda é estado,
    // e estado se anuncia pela região `aria-live` do painel.
    // (o literal virou chave de tabela no item 130; o que a guarda mede
    // é o mesmo: o nome acessível NÃO carrega a medição)
    expect(APP).toContain("aria-label={t('barra.qualidadeAria')}");
    for (const lingua of ['pt-BR', 'en'] as const) {
      definirIdioma(lingua);
      const nomeAcessivel = t('barra.qualidadeAria');
      expect(nomeAcessivel.length).toBeGreaterThan(3);
      expect(nomeAcessivel, lingua).not.toMatch(/\d/);
    }
    definirIdioma('pt-BR');
    // os SETE controles da gaveta Avançado em `null` de piso — a
    // gaveta intocada (item 145, +145b, +149, +poeira 27/09, +terra 07/10)
    type Estado = Parameters<typeof rotuloDaQualidade>[0];
    type Gaveta =
      | 'amostras'
      | 'nebulosa'
      | 'escala'
      | 'gas'
      | 'terra'
      | 'relevo'
      | 'ladrilhos'
      | 'nuvensComVolume'
      | 'arTabelado'
      | 'particulas'
      | 'poeira'
      | 'galaxia'
      | 'galaxiaViva'
      | 'galaxiaQueda'
      | 'laboratorio'
      | 'galaxiaReassando';
    const estado = (m: Omit<Estado, Gaveta> & Partial<Pick<Estado, Gaveta>>) =>
      rotuloDaQualidade({
        amostras: null,
        nebulosa: null,
        escala: null,
        gas: null,
        terra: null,
        relevo: 'real',
        ladrilhos: false,
        nuvensComVolume: false,
        arTabelado: false,
        particulas: null,
        poeira: null,
        galaxia: null,
        galaxiaViva: 'webgpu',
        galaxiaQueda: null,
        laboratorio: LABORATORIO_PADRAO,
        galaxiaReassando: false,
        ...m,
      });
    // manual, medida boa: nada a sugerir — o painel não inventa alarme
    expect(
      estado({ escolha: 'cinema', tier: 'cinema', medicao: { fps: 59.6, sugestao: 'cinema' } })
    ).toBe('Qualidade Cinema, e o quadro anda a 60 quadros/s.');
    // manual, medida ruim: SUGERE e nada mais — o tier não se mexeu
    expect(
      estado({ escolha: 'cinema', tier: 'cinema', medicao: { fps: 28.2, sugestao: 'alta' } })
    ).toBe('Qualidade Cinema, a 28 quadros/s — Alta deve andar melhor.');
    // auto: diz onde a medição pousou, que é a pergunta que sobra
    expect(
      estado({ escolha: 'auto', tier: 'alta', medicao: { fps: 51, sugestao: 'alta' } })
    ).toBe('Auto: a medição pôs a qualidade em Alta, a 51 quadros/s.');
    // sem medida ainda: diz "medindo" em vez de fingir um número
    expect(estado({ escolha: 'auto', tier: 'cinema', medicao: null })).toContain('medindo');
    expect(estado({ escolha: 'alta', tier: 'alta', medicao: null })).toContain('medindo');
    // E A GAVETA AVANÇADO (item 145): mexeu num controle, o nome do
    // preset deixa de descrever o que a máquina desenha e ganha a marca
    // — nas QUATRO frases, porque quem muda é o nome do tier, não a
    // frase. A sabotagem: devolver `nomeDaQualidade(e.tier)` cru.
    expect(
      estado({
        escolha: 'cinema',
        tier: 'cinema',
        medicao: { fps: 59.6, sugestao: 'cinema' },
        amostras: 0,
      })
    ).toBe('Qualidade Cinema (Personalizado), e o quadro anda a 60 quadros/s.');
    expect(estado({ escolha: 'auto', tier: 'alta', medicao: null, amostras: 4 })).toContain(
      'Alta (Personalizado)'
    );
    // e a marca é de QUALQUER um dos sete, não só do MSAA: um controle
    // novo na gaveta que esquecesse de entrar em `foraDoPreset` deixaria
    // o painel dizendo "Cinema" sobre uma cena que não é mais a do preset
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, nebulosa: 'baixa' }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, escala: 0.5 }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, gas: 'fino' }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, terra: 'classica' }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, particulas: 'metade' }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, poeira: 'forte' }))
      .toContain('Cinema (Personalizado)');
    expect(estado({ escolha: 'cinema', tier: 'cinema', medicao: null, galaxia: 'classica' }))
      .toContain('Cinema (Personalizado)');
  });

  it('a gaveta Avançado NÃO redigita os números do preset (item 145)', () => {
    // A TABELA ÚNICA: os três níveis da nebulosa são exatamente os pares
    // que os presets aplicam. Até aqui os passos moravam no preset e a
    // escala era um ternário solto no Director — um controle de painel
    // que redigitasse qualquer um dos dois divergiria do preset na
    // primeira vez que alguém mexesse num deles.
    //
    // A SABOTAGEM: trocar `baixa.escala` para 0,5 (ou `alta.passos` para
    // 44) e este teste reprova, porque é o preset que se cobra aqui.
    expect(NEBULOSA_POR_NIVEL.baixa).toEqual({ passos: 30, escala: 0.35 });
    expect(NEBULOSA_POR_NIVEL.media).toEqual({ passos: 44, escala: 0.5 });
    expect(NEBULOSA_POR_NIVEL.alta).toEqual({ passos: 56, escala: 0.5 });
    // e quem aplica o nível é UMA função no Director, para os dois
    // ingredientes nunca saírem separados
    const aplicar = DIRECTOR.slice(
      DIRECTOR.indexOf('private aplicarNebulosa()'),
      DIRECTOR.indexOf('forcarNebulosa(')
    );
    expect(aplicar).toContain('this.nebula.setScale(nivel.escala);');
    expect(aplicar).toContain('this.nebula.setSteps(nivel.passos);');
    // nenhum outro ponto do Director escreve passos ou escala da
    // nebulosa por fora dela (era assim que o ternário 0.35/0.5 vivia)
    expect(DIRECTOR.match(/this\.nebula\.setScale\(/g)?.length).toBe(1);
    expect(DIRECTOR.match(/this\.nebula\.setSteps\(/g)?.length).toBe(1);

    // as três portas de URL da gaveta só aceitam o que a gaveta oferece
    for (const n of ['baixa', 'media', 'alta'] as const) {
      expect(lerPortaNebulosa(n)).toBe(n);
    }
    expect(lerPortaNebulosa('constructor')).toBeNull();
    expect(lerPortaNebulosa('ALTA')).toBeNull();
    expect(lerPortaNebulosa(null)).toBeNull();
    for (const f of ESCALAS_DE_RESOLUCAO) expect(lerPortaEscala(String(f))).toBe(f);
    expect(lerPortaEscala('0.9')).toBeNull();
    expect(lerPortaEscala('2')).toBeNull();
    expect(lerPortaEscala('')).toBeNull();
    expect(lerPortaEscala(null)).toBeNull();
  });

  it('o modo foto congela o MOSTRADOR da medição, e não a medição (item 66)', () => {
    // O número entra na nota ~50 quadros depois do boot (a janela do
    // medidor conta `dt` grampeado em 0,05 s) — ou seja, DEPOIS dos 10
    // quadros estáveis que a prontidão pede. Duas fotos da mesma URL
    // caíam uma de cada lado dessa troca: medido em 22/08, `91a7de848027`
    // no `pronto` e `d58cb662df01` no quadro 60. Sob `?shot=` o
    // mostrador não recebe número nenhum, como o relógio visual já não
    // recebe tempo.
    const publicar = DIRECTOR.slice(
      DIRECTOR.indexOf('private publicarQualidade()'),
      DIRECTOR.indexOf('private vestirGalaxia')
    );
    expect(publicar).toContain('medicao: this.shotMode ? null : this.engine.medicao,');
    // e a régua continua correndo: quem ouve a medição não olha o shot
    const aoMedir = DIRECTOR.slice(
      DIRECTOR.indexOf('private aoMedirOQuadro('),
      DIRECTOR.indexOf('private publicarQualidade(')
    );
    expect(aoMedir).not.toContain('shotMode');
  });
});

describe('a poeira perto de casa — o sexto controle da gaveta (pedido do dono, 27/09)', () => {
  it('a URL aceita as quatro palavras do menu e os apelidos legados — o resto cai no preset', () => {
    for (const v of ['hoje', 'suave', 'media', 'forte'] as const) {
      expect(lerPortaPoeira(v)).toBe(v);
    }
    // os apelidos da era de bancada (E2/E3): 0 desligava, 1 e 2 ligavam
    // a mesma técnica — a diferença nunca esteve no número da poeira
    expect(lerPortaPoeira('0')).toBe('hoje');
    expect(lerPortaPoeira('1')).toBe('media');
    expect(lerPortaPoeira('2')).toBe('media');
    // `teste` é bancada e NÃO é opção do menu — não vira variante
    expect(lerPortaPoeira('teste')).toBeNull();
    expect(lerPortaPoeira('lixo')).toBeNull();
    expect(lerPortaPoeira('')).toBeNull();
    expect(lerPortaPoeira(null)).toBeNull();
    expect(lerPortaPoeira(undefined)).toBeNull();
  });

  it('o mapeamento para o motor é a tabela do dono: hoje desliga, as outras três levam a textura e só mudam o ganho', () => {
    expect(poeiraParaMotor('hoje')).toEqual({ modo: 0, ganho: 0, gama: 1, lanes: 0 });
    expect(poeiraParaMotor('suave')).toEqual({ modo: 1, ganho: 15, gama: 1, lanes: 1 });
    expect(poeiraParaMotor('media')).toEqual({ modo: 1, ganho: 46.9, gama: 1, lanes: 1 });
    expect(poeiraParaMotor('forte')).toEqual({ modo: 1, ganho: 94, gama: 1, lanes: 1 });
  });

  it('os três presets começam em "hoje" — o objetivo desta rodada é comparar, não escolher padrão', () => {
    expect(PRESETS.cinema.poeira).toBe('hoje');
    expect(PRESETS.alta.poeira).toBe('hoje');
    expect(PRESETS.performance.poeira).toBe('hoje');
  });

  it('o rótulo de cada variante sai do dicionário, nas duas línguas, sem repetir a chave crua', () => {
    for (const lingua of ['pt-BR', 'en'] as const) {
      definirIdioma(lingua);
      for (const v of ['hoje', 'suave', 'media', 'forte'] as const) {
        expect(poeiraEmTexto(v).length, `${lingua}/${v}`).toBeGreaterThan(0);
        expect(poeiraEmTexto(v), `${lingua}/${v}`).not.toBe(v);
      }
    }
    definirIdioma('pt-BR');
  });
});

describe('a gaveta de camadas — a ÚNICA porta (item 61)', () => {
  it('as 19 se repartem nas TRÊS famílias, sem sobra e sem repetição', () => {
    const naGaveta = CAMADAS_POR_FAMILIA.flatMap((g) => g.camadas);
    // sem sobra: a gaveta desenha a tabela inteira. Uma camada sem
    // família cairia fora do laço e viraria um controle que ninguém
    // alcança — o defeito que as quatro só-URL tiveram até o item 33.
    expect(naGaveta.map((c) => c.flag).sort()).toEqual(
      CAMADAS.map((c) => c.flag).sort()
    );
    expect(naGaveta).toHaveLength(25);
    expect(CAMADAS_POR_FAMILIA.map((g) => g.familia)).toEqual(FAMILIAS_DE_CAMADAS);
    // a TERCEIRA das estrelas é `nonomes` (item 82); no sistema solar,
    // `noorbitas` (item 77) e `noicones` (item 89 — o ícone separado do
    // texto) levam a família a SEIS, `nosondas` (pilar 4) a SETE, e as
    // duas dos cometas (`nocometas`, `nocaudas`) a NOVE; nas estrelas,
    // `noexoplanetas` (12/11) é a QUARTA; na galáxia, as órbitas das
    // estrelas S (`noorbitass`, 13/11) são a DÉCIMA SEGUNDA
    expect(CAMADAS_POR_FAMILIA.map((g) => g.camadas.length)).toEqual([12, 4, 9]);
  });

  it('a família diz o que a flag desliga — as escalas da casa, não a ordem da linha', () => {
    const de = (flag: string) => CAMADAS.find((c) => c.flag === flag)?.familia;
    // as onze da galáxia, inclusive o buraco negro do centro e a poeira
    // interestelar vista de perto (`world/dust.ts`)
    for (const galactica of [
      'nogal', 'nodisc', 'nogdust', 'noglow', 'nocart', 'noco',
      'noforge', 'nonebula', 'nowrap', 'nodust', 'nobh', 'noorbitass',
    ]) {
      expect(de(galactica), galactica).toBe('Galáxia');
    }
    expect(de('nocat')).toBe('Estrelas');
    expect(de('noclarao')).toBe('Estrelas');
    // os NOMES entram pela família de onde veio a queixa: a abertura
    // desenhava cinco nomes de corpo e dezessete de estrela (item 82)
    expect(de('nonomes')).toBe('Estrelas');
    for (const local of ['nosun', 'nomarker', 'noplan', 'noicones', 'nocorpos', 'noorbitas', 'nosondas', 'nocometas', 'nocaudas']) {
      expect(de(local), local).toBe('Sistema solar');
    }
  });

  it('é RECORTE da tabela da casa, não uma segunda lista', () => {
    for (const g of CAMADAS_POR_FAMILIA) {
      for (const c of g.camadas) expect(CAMADAS).toContain(c);
    }
  });

  it('toda camada da gaveta troca AO VIVO', () => {
    // uma gaveta que recarrega a página tiraria o visitante do modo —
    // e o Atlas é um lugar onde se está, não uma tela de configuração
    for (const g of CAMADAS_POR_FAMILIA) {
      for (const c of g.camadas) expect(c.viva).toBe(true);
    }
  });

  it('cada uma tem rótulo em pt-BR, e o ícone é ornamento de oito delas', () => {
    for (const c of CAMADAS) expect(c.nome.length).toBeGreaterThan(2);
    // o glifo deixou de decidir QUEM entra na gaveta (era o recorte D6)
    // e voltou a ser o que o nome dele diz. Nove o têm (o ◎ dos ícones
    // entrou no item 89); as outras onze ficam com a coluna vazia, que
    // é o que alinha os nomes.
    const comIcone = CAMADAS.filter((c) => c.icone);
    expect(comIcone.map((c) => c.flag)).toEqual([
      'nobh',
      // 13/11: o arco ◜ das órbitas das estrelas S
      'noorbitass',
      'nocat',
      // item 82: o ⌶ dos nomes na tela
      'nonomes',
      // era 'nohero' até o M2 — a chave passou a desligar a camada do
      // clarão de asas, e o nome acompanhou o que ela desliga
      'noclarao',
      // 12/11: o ◎ das órbitas dos exoplanetas
      'noexoplanetas',
      'nomarker',
      'noplan',
      // item 89: o ◎ dos ícones dos corpos
      'noicones',
      'nocorpos',
      // item 77: o arco ◜ das linhas de órbita
      'noorbitas',
      // pilar 4: a seta ↗ das trajetórias das sondas
      'nosondas',
      // pilar 4: a órbita ⊙ e as caudas ☄ dos cometas
      'nocometas',
      'nocaudas',
    ]);
    for (const c of comIcone) expect(c.icone).toHaveLength(1);
  });

  it('a gaveta é a única porta: o painel de Ajustes não desenha mais camadas', () => {
    // A concorrência que o dono nomeou em 22/08 — *"camadas e ajustes
    // concorrem"* — era ESTA: 17 dos 32 controles do painel eram as
    // camadas, e a gaveta mostrava seis das mesmas. Duas superfícies
    // sobre a mesma tabela. Cobrado por ausência, que é como a casa
    // vigia porta que morreu — e sobre o que o arquivo LÊ, não sobre a
    // prosa dele (o cabeçalho conta a história e cita a tabela pelo nome).
    const doConfig = AJUSTES.match(
      /import \{([^}]*)\} from '\.\.\/three\/atlasConfig';/
    )?.[1];
    expect(doConfig, 'Ajustes.tsx nem importa mais o config único').toBeTruthy();
    expect(doConfig).not.toContain('CAMADAS');
    expect(AJUSTES).not.toContain('ajustes-check');
    expect(AJUSTES).not.toContain('escondidas');
    // …e o hospedeiro novo desenha a tabela agrupada
    expect(GAVETA).toContain('CAMADAS_POR_FAMILIA.map(');
  });

  it('a gaveta existe nas DUAS fases com barra de controles', () => {
    // uma porta que só existisse no Atlas deixaria o filme sem camadas —
    // e era o painel de Ajustes que as servia lá até 22/08
    for (const fase of ['journey', 'free', 'atlas'] as const) {
      expect(HUD_POR_FASE[fase].controles, fase).toBe(true);
      expect(HUD_POR_FASE[fase].gaveta, fase).toBe(true);
    }
    // e não nasce onde não há barra que a abra
    for (const fase of ['loading', 'intro', 'end'] as const) {
      expect(HUD_POR_FASE[fase].gaveta, fase).toBe(false);
    }
  });
});

// ============================================================
// F2b (emenda P-E10b): UMA fonte de nome pt-BR. A tabela
// `NOMES_DOS_CORPOS` é espelho declarado do `i18n.pt` de
// `public/data/atlas/corpos.json` com o case tratado — e este teste é o
// que impede as duas fontes de divergirem em silêncio: todo corpo
// buscável tem nome IGUAL ao título-caso do JSON real.
// ============================================================
describe('a fonte única de nomes pt-BR (F2b, P-E10b)', () => {
  interface CorposJson {
    corpos: { id: string; name: { pt?: string; en?: string } }[];
  }
  const json = JSON.parse(
    readFileSync(
      new URL('../../public/data/atlas/corpos.json', import.meta.url),
      'utf8'
    )
  ) as CorposJson;
  const ptPorId = new Map(json.corpos.map((c) => [c.id, c.name.pt]));
  const enPorId = new Map(json.corpos.map((c) => [c.id, c.name.en]));

  it('o título-caso trata o pt-BR de verdade — LUA→Lua, TITÃ→Titã, MERCÚRIO→Mercúrio', () => {
    expect(tituloDeCorpo('LUA')).toBe('Lua');
    expect(tituloDeCorpo('TITÃ')).toBe('Titã');
    expect(tituloDeCorpo('MERCÚRIO')).toBe('Mercúrio');
    expect(tituloDeCorpo('JÚPITER')).toBe('Júpiter');
  });

  it('TODA entrada da tabela converge com o corpos.json (case tratado)', () => {
    for (const [id, entrada] of Object.entries(NOMES_DOS_CORPOS)) {
      const pt = ptPorId.get(id);
      expect(pt, `corpos.json sem i18n.pt para '${id}'`).toBeTruthy();
      expect(entrada.nome, `nome divergente para '${id}'`).toBe(tituloDeCorpo(pt!));
    }
  });

  // ============================================================
  // O ESPELHO DO INGLÊS (item 130/F2, lista do §19). O `nome` pt-BR já
  // tinha guarda contra o `name.pt` do JSON desde a F2b; o `nomeEn`
  // nasceu na F2 SEM guarda nenhuma — e ele é a grafia da IAU que o
  // rótulo 3D, o foco do HUD, a busca e a ficha publicam em inglês.
  // Uma entrada esquecida cairia no pt de piso e ninguém veria.
  // ============================================================
  it('TODO `nomeEn` da tabela é o `name.en` do corpos.json, sem exceção', () => {
    const divergentes: string[] = [];
    for (const [id, entrada] of Object.entries(NOMES_DOS_CORPOS)) {
      const en = enPorId.get(id);
      if (!en) {
        divergentes.push(`${id}: corpos.json sem i18n.en`);
        continue;
      }
      if (entrada.nomeEn !== tituloDeCorpo(en)) {
        divergentes.push(`${id}: tabela '${entrada.nomeEn}' × json '${tituloDeCorpo(en)}'`);
      }
    }
    expect(divergentes).toEqual([]);
  });

  it('o `nomeEn` NÃO é cópia do pt onde a IAU escreve diferente', () => {
    // o modo de falha barato: alguém preenche `nomeEn` com o pt para o
    // teste acima passar. Estes quatro têm grafia própria na IAU, e é
    // justamente por eles que a F2 existiu.
    expect(NOMES_DOS_CORPOS.iapetus!.nomeEn).toBe('Iapetus');
    expect(NOMES_DOS_CORPOS.enceladus!.nomeEn).toBe('Enceladus');
    expect(NOMES_DOS_CORPOS.tethys!.nomeEn).toBe('Tethys');
    expect(NOMES_DOS_CORPOS.charon!.nomeEn).toBe('Charon');
    for (const id of ['iapetus', 'enceladus', 'tethys', 'charon', 'mercury', 'moon']) {
      expect(NOMES_DOS_CORPOS[id]!.nomeEn, id).not.toBe(NOMES_DOS_CORPOS[id]!.nome);
    }
  });

  it('quem PUBLICA o nome segue a língua viva, e volta ao pt sem recarregar', () => {
    // é a ponte que importa: a tabela pode estar certa e o leitor
    // continuar publicando o pt em inglês
    expect(nomeDoCorpo('iapetus')).toBe('Jápeto');
    definirIdioma('en');
    expect(nomeDoCorpo('iapetus')).toBe('Iapetus');
    expect(nomeDoCorpo('moon')).toBe('Moon');
    // corpo que não é desta casa continua sendo `null` nas duas línguas
    expect(nomeDoCorpo('vulcano')).toBeNull();
    definirIdioma('pt-BR');
    expect(nomeDoCorpo('iapetus')).toBe('Jápeto');
  });

  it('completude: todo corpo BUSCÁVEL (os dez + as luas) tem nome e classe', () => {
    for (const c of [
      ...CORPOS_DO_SISTEMA,
      ...LUAS_DO_SISTEMA,
      ...ANOES_DO_SISTEMA,
      ...ASTEROIDES_DO_SISTEMA,
    ]) {
      expect(c.nome, `'${c.id}' sem nome`).toBeTruthy();
      expect(c.classe, `'${c.id}' sem classe`).toBeTruthy();
      expect(NOMES_DOS_CORPOS[c.id], `'${c.id}' fora da fonte única`).toBeTruthy();
    }
  });

  it('toda lua declara o pai — é dele que a nota mede e que o degrau enquadra', () => {
    // F5: as 17 texturadas entram pelo mesmo contrato das marcianas
    // S3 do item 134: as nove luas de Saturno (pan, daphnis, atlas,
    // prometheus, pandora, janus, epimetheus, hyperion, phoebe) somam 21→30.
    expect(LUAS_DO_SISTEMA).toHaveLength(30);
    expect(LUAS_DO_SISTEMA[0]).toMatchObject({ id: 'moon', nome: 'Lua', classe: 'lua', pai: 'earth' });
    expect(LUAS_DO_SISTEMA[1]).toMatchObject({ id: 'phobos', nome: 'Fobos', classe: 'lua', pai: 'mars' });
    expect(LUAS_DO_SISTEMA[2]).toMatchObject({ id: 'deimos', nome: 'Deimos', classe: 'lua', pai: 'mars' });
    expect(LUAS_DO_SISTEMA.find((l) => l.id === 'titan')).toMatchObject({
      nome: 'Titã',
      classe: 'lua',
      pai: 'saturn',
    });
    expect(LUAS_DO_SISTEMA.find((l) => l.id === 'europa')).toMatchObject({
      nome: 'Europa',
      classe: 'lua',
      pai: 'jupiter',
    });
    expect(LUAS_DO_SISTEMA.some((l) => l.id === 'vanth')).toBe(false);
    expect(LUAS_DO_SISTEMA.some((l) => l.id === 'weywot')).toBe(false);
    // e lua NÃO entra na lista indexada ao vértice da camada de pontos
    expect(CORPOS_DO_SISTEMA.some((c) => c.id === 'moon')).toBe(false);
    expect(CORPOS_DO_SISTEMA.some((c) => c.id === 'phobos')).toBe(false);
    expect(CORPOS_DO_SISTEMA.some((c) => c.id === 'titan')).toBe(false);
    expect(LUAS_DO_SISTEMA.find((l) => l.id === 'charon')).toMatchObject({
      nome: 'Caronte',
      pai: 'pluto',
    });
  });

  it('os anões da F6 são buscáveis e não são lua nem vértice', () => {
    expect(ANOES_DO_SISTEMA.map((a) => a.id)).toEqual([
      'ceres',
      'haumea',
      'makemake',
      'eris',
      'quaoar',
    ]);
    for (const a of ANOES_DO_SISTEMA) {
      expect(a.classe).toBe('planeta anão');
      expect(CORPOS_DO_SISTEMA.some((c) => c.id === a.id)).toBe(false);
      expect(LUAS_DO_SISTEMA.some((l) => l.id === a.id)).toBe(false);
    }
  });

  it('os asteroides da F7 são buscáveis pelo nome pt-BR e não são lua nem vértice', () => {
    expect(ASTEROIDES_DO_SISTEMA.map((a) => a.id)).toEqual([
      'vesta',
      'pallas',
      'hygiea',
    ]);
    expect(ASTEROIDES_DO_SISTEMA.map((a) => a.nome)).toEqual([
      'Vesta',
      'Palas',
      'Hígia',
    ]);
    for (const a of ASTEROIDES_DO_SISTEMA) {
      expect(a.classe).toBe('asteroide');
      expect(CORPOS_DO_SISTEMA.some((c) => c.id === a.id)).toBe(false);
      expect(LUAS_DO_SISTEMA.some((l) => l.id === a.id)).toBe(false);
      expect(ANOES_DO_SISTEMA.some((n) => n.id === a.id)).toBe(false);
    }
  });

  it('cada lua tem contrato completo de Atlas, com exceções de eclipse e material declaradas', async () => {
    const [
      { BODY_AXES, IAU_ORIENTATIONS },
      { PARES_DE_ECLIPSE },
      { REGISTRO_ORBITAL },
      { CORPOS_COM_ORBITA },
      { ROCHOSOS },
      { IDS_ESCULPIDOS },
    ] = await Promise.all([
      import('../lib/atlas/iauOrientation'),
      import('../lib/atlas/eclipse'),
      import('../lib/atlas/registroOrbital'),
      import('./world/orbitas'),
      import('./world/corpos/rochoso'),
      import('./world/corpos/esculpido'),
    ]);
    const manifesto = JSON.parse(
      readFileSync(new URL('../../public/data/atlas/texturas.json', import.meta.url), 'utf8')
    ) as { entradas: { corpo: string; canal: string }[] };
    const semEclipse = ['hyperion', 'phoebe'];
    const esculpidas = ['phoebe'];
    const rochosos = new Set(ROCHOSOS.map(({ id }) => id));

    // Hyperion e Phoebe não têm par de eclipse no cone atual; Phoebe é
    // a única lua cuja superfície ainda vem da malha esculpida, sem mapa.
    expect(semEclipse.filter((id) => PARES_DE_ECLIPSE[id])).toEqual([]);
    expect(IDS_ESCULPIDOS.filter((id) => LUAS_DO_SISTEMA.some((lua) => lua.id === id))).toEqual(esculpidas);
    expect([...rochosos].filter((id) => LUAS_DO_SISTEMA.some((lua) => lua.id === id && id !== 'moon')))
      .toHaveLength(LUAS_DO_SISTEMA.length - 1);

    for (const lua of LUAS_DO_SISTEMA) {
      const { id, pai } = lua;
      const orientacao = IAU_ORIENTATIONS[id];
      expect(orientacao, `${id} sem orientação IAU`).toBeTruthy();
      expect(
        [orientacao?.poleRaDeg, orientacao?.poleDecDeg, orientacao?.primeMeridianDeg, orientacao?.spinRateDegPerDay]
          .every(Number.isFinite),
        `${id} com orientação incompleta`
      ).toBe(true);
      expect(BODY_AXES[id], `${id} sem eixos físicos`).toHaveLength(3);
      expect(BODY_AXES[id]?.every((eixo) => Number.isFinite(eixo) && eixo > 0), `${id} com eixo inválido`).toBe(true);

      expect(REGISTRO_ORBITAL[id]?.centro, `${id} sem órbita no pai declarado`).toBe(pai);
      expect(CORPOS_COM_ORBITA.filter((orbita) => orbita.id === id), `${id} com linha orbital duplicada`).toHaveLength(1);
      expect(CORPOS_COM_ORBITA.find((orbita) => orbita.id === id)?.centro, `${id} sem linha orbital no pai`).toBe(pai);

      if (semEclipse.includes(id)) {
        expect(PARES_DE_ECLIPSE[id], `${id} é exceção sem eclipse`).toBeUndefined();
      } else {
        expect(PARES_DE_ECLIPSE[id], `${id} sem par de eclipse`).toBe(pai);
      }

      const temMapa = manifesto.entradas.some((entrada) => entrada.corpo === id && entrada.canal === 'map');
      if (esculpidas.includes(id)) {
        expect(rochosos.has(id), `${id} fora do caminho de corpo rochoso`).toBe(true);
        expect(temMapa, `${id} esculpida não deve exigir mapa`).toBe(false);
      } else {
        expect(temMapa, `${id} sem material de mapa`).toBe(true);
        if (id !== 'moon') expect(rochosos.has(id), `${id} fora do caminho rochoso`).toBe(true);
      }
    }
  });

  it('cada planeta, anão e asteroide tem contrato completo de Atlas, com exceções declaradas', async () => {
    const [
      { BODY_AXES, IAU_ORIENTATIONS },
      { REGISTRO_ORBITAL },
      { CORPOS_COM_ORBITA },
      { ROCHOSOS },
      { GIGANTES },
      { GM_CORPOS },
    ] = await Promise.all([
      import('../lib/atlas/iauOrientation'),
      import('../lib/atlas/registroOrbital'),
      import('./world/orbitas'),
      import('./world/corpos/rochoso'),
      import('./world/corpos/gigante'),
      import('../lib/atlas/massas'),
    ]);
    const manifesto = JSON.parse(
      readFileSync(new URL('../../public/data/atlas/texturas.json', import.meta.url), 'utf8')
    ) as { entradas: { corpo: string; canal: string }[] };
    const fichas = new Map(
      (json.corpos as { id: string; editorial?: { pt?: unknown; en?: unknown } }[]).map((c) => [c.id, c])
    );
    const rochosos = new Set(ROCHOSOS.map(({ id }) => id));
    const gigantes = new Set(GIGANTES.map(({ id }) => id));
    // Estado de hoje, não conclusão científica: o kernel de massas não tem
    // Makemake (massas.ts, SEM_GM_NO_KERNEL); a Terra nasce pelo TerraResolvida
    // próprio (director/carregamento.ts), fora de ROCHOSOS e GIGANTES.
    const semGm = ['makemake'];
    const corpoProprio = ['earth'];
    const retrato = CORPOS_DO_SISTEMA.filter(({ id }) => id !== 'sun');
    expect(semGm.filter((id) => GM_CORPOS[id] !== undefined)).toEqual([]);
    expect(corpoProprio.filter((id) => rochosos.has(id) || gigantes.has(id))).toEqual([]);

    const comum = (id: string) => {
      const orientacao = IAU_ORIENTATIONS[id];
      expect(orientacao, `${id} sem orientação — IAU_ORIENTATIONS em src/lib/atlas/iauOrientation.ts`).toBeTruthy();
      expect(
        [orientacao?.poleRaDeg, orientacao?.poleDecDeg, orientacao?.primeMeridianDeg, orientacao?.spinRateDegPerDay]
          .every(Number.isFinite),
        `${id} com orientação incompleta — IAU_ORIENTATIONS em src/lib/atlas/iauOrientation.ts`
      ).toBe(true);
      expect(REGISTRO_ORBITAL[id]?.centro, `${id} sem órbita heliocêntrica — REGISTRO_ORBITAL em src/lib/atlas/registroOrbital.ts`)
        .toBe('sun');
      const ficha = fichas.get(id);
      expect(ficha?.editorial?.pt && ficha.editorial.en, `${id} sem ficha editorial pt/en — public/data/atlas/corpos.json`)
        .toBeTruthy();
      if (semGm.includes(id)) {
        expect(GM_CORPOS[id], `${id} é exceção sem GM`).toBeUndefined();
      } else {
        expect(Number.isFinite(GM_CORPOS[id]), `${id} sem massa — GM_CORPOS em src/lib/atlas/massas.ts`).toBe(true);
      }
    };
    const globo = (id: string) => {
      expect(BODY_AXES[id], `${id} sem eixos físicos — BODY_AXES em src/lib/atlas/iauOrientation.ts`).toHaveLength(3);
      expect(
        BODY_AXES[id]?.every((eixo) => Number.isFinite(eixo) && eixo > 0),
        `${id} com eixo inválido — BODY_AXES em src/lib/atlas/iauOrientation.ts`
      ).toBe(true);
      expect(
        manifesto.entradas.some((entrada) => entrada.corpo === id && entrada.canal === 'map'),
        `${id} sem material de mapa — public/data/atlas/texturas.json`
      ).toBe(true);
    };

    // o Sol é classe de um só: sem eixos, linha, mapa nem corpo 3D desta casa
    comum('sun');

    for (const { id } of retrato) {
      comum(id);
      globo(id);
      expect(
        CORPOS_COM_ORBITA.filter((orbita) => orbita.id === id && orbita.centro === 'sun'),
        `${id} sem linha orbital única no Sol — CORPOS_COM_ORBITA em src/three/world/orbitas.ts`
      ).toHaveLength(1);
      const caminhos = [rochosos.has(id), gigantes.has(id), corpoProprio.includes(id)].filter(Boolean).length;
      expect(
        caminhos,
        `${id} precisa de um só corpo 3D — ROCHOSOS em src/three/world/corpos/rochoso.ts ou GIGANTES em gigante.ts`
      ).toBe(1);
    }

    for (const { id } of HELIO_SEM_PONTO) {
      comum(id);
      globo(id);
      expect(rochosos.has(id), `${id} sem corpo 3D — ROCHOSOS em src/three/world/corpos/rochoso.ts`).toBe(true);
    }
  });
});
