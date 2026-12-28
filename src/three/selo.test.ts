// Serve: lei — todo controle que muda a imagem vira desvio declarado no selo, e toda porta de URL lida no código tem entrada no registro
// ============================================================
// O SELO SÓ VALE SE NÃO PUDER ENVELHECER CALADO. São dois testes-tranca
// (D1) e o resto é comportamento:
//
//  1. COMPLETUDE — varre os arquivos que governam a imagem procurando
//     porta de URL lida por literal, e cobra entrada no registro para
//     cada uma. Porta nova sem entrada quebra aqui, e é por isso que a
//     gradação por contexto da F6 não tem como nascer calada.
//     A varredura é TEXTUAL (pega até menção em comentário): ela só
//     pode exigir declaração a mais, nunca a menos.
//
//  2. NENHUM CONTROLE DESMENTE O SELO — para CADA controle que a UI
//     oferece (as camadas dos dois hospedeiros, as curvas de tom, a
//     exposição, o tier), usar o controle tem de virar desvio declarado.
//     Um controle que muda a imagem sem mover o selo é exatamente a
//     mentira que o doador cometeu.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAMADAS, particulasDaGalaxiaEmTexto, poeiraEmTexto } from './atlasConfig';
import {
  ARQUIVOS_GOVERNADOS,
  CARTOGRAFIA_PROCEDURAL,
  ESCALA_REAL,
  FORA_DE_ESCALA,
  LUZ_ASSISTIDA,
  LUZ_REAL,
  PROCEDENCIA,
  REGISTRO,
  escalaDaVista,
  estadoDoSelo,
  legendaDaProcedencia,
  CARTOGRAFIA_DESLIGADA,
  tabelaDaImagem,
} from './selo';
import type { EstadoDaVista } from './selo';
import {
  COPY_EXPOSICAO_DO_REAL,
  COPY_LANTERNA_DE_LEITURA,
  COPY_LUZ_ASSISTIDA,
  declaracaoDaExposicao,
  lerPortaLuz,
  rotuloDaLuzAssistida,
} from './selo';
import {
  LANTERNA_DE_LEITURA,
  PASSOS_DA_EXPOSICAO_REAL,
  stopsDaVisita,
} from '../lib/atlas/luzDaVisita';
import { DRAMA_T1, doseDaDramaturgia } from './director/doseDoSol';
import { LIMIAR_SISTEMA_SOLAR_PC } from './escala';
import { AU_PARA_PC } from '../lib/atlas/frameGalactico';
import { TOM_PADRAO, TONE_MAPPINGS } from './core/engine';
import { definirIdioma, iniciarIdioma, t } from '../lib/idioma';
import type { ToneMapMode } from './core/engine';
import { LABORATORIO_PADRAO } from './world/laboratorioDaGalaxia';

/** o estado de uma vista limpa: nada tocado, nada na URL */
const LIMPA: EstadoDaVista = {
  // 144 UA — uma vista de DENTRO do sistema solar (o filme e o voo
  // livre passam por aí; a roda do Atlas para no teto de ~134 UA sob a
  // lente de 58°, item 86). O veredito ESCALA é o mesmo em toda a
  // faixa: bem abaixo de `LIMIAR_SISTEMA_SOLAR_PC`, e é isso que este
  // fixture mede. Nenhum número de enquadramento se repete aqui — eles
  // andam com o HUD e com `?ui=`.
  distanciaPc: 0.0007,
  portas: [],
  exposicaoManual: false,
  tom: TOM_PADRAO,
  lente: 'nenhuma',
  camadasEscondidas: [],
  tier: 'cinema',
  // gaveta Avançado intocada: nos cinco controles quem manda é o
  // preset (item 145, +145b, +149)
  amostras: null,
  nebulosa: null,
  escala: null,
  gas: null,
  terra: null,
  // o relevo medido (item 232): o realçado é desvio declarado
  realceDoRelevo: 1,
  particulas: null,
  // de dentro do sistema solar o WebGL desenha as partículas: a fração
  // pesa na imagem (o caso de fora tem os testes próprios, bloco 2)
  particulasNaTela: true,
  galaxia: null,
  laboratorio: LABORATORIO_PADRAO,
  poeira: null,
  // `real` na FIXTURE de propósito: é o estado sem assistência. O default
  // vivo do Atlas é `assistida` — e tem os próprios testes (bloco 2c),
  // porque ele É desvio declarado.
  luz: 'real',
  stopsDoGloboEmFoco: null,
  // dose PLENA na fixture, pelo mesmo motivo do `luz: 'real'`: é o
  // estado sem assistência nenhuma. O arranque do filme tem os seus
  // testes próprios (bloco da dose).
  doseDoSol: 1,
  // sem travessia de luz do roteiro (F2b), pelo mesmo motivo da dose
  luzDoRoteiro: 0,
  // (stopsDaPupila saiu da fixture no M2 — a pupila morreu inteira e o
  // estado da vista não tem mais adaptação por quadro a declarar.)
};

const com = (mudanca: Partial<EstadoDaVista>): EstadoDaVista => ({ ...LIMPA, ...mudanca });

/** tudo o que o selo declara de uma vista: a luz e o resto da imagem */
const declarados = (e: EstadoDaVista) => {
  const v = estadoDoSelo(e);
  return [...v.desvios, ...v.naImagem];
};

/**
 * A varredura: toda leitura de parâmetro de URL por literal nos
 * arquivos governados. Os receptores possíveis estão listados porque
 * são os que a casa usa (`debug`, `query`, `q`, `hide`, `params`,
 * `dbg`) mais a construção direta do URLSearchParams.
 */
const PADRAO_DE_PORTA =
  /(?:URLSearchParams\([^)]*\)|\b(?:debug|query|q|hide|dbg|params)\b)\s*\.\s*(?:has|get)\(\s*'([a-zA-Z0-9_]+)'\s*\)/g;

function portasLidas(): Map<string, string[]> {
  const achado = new Map<string, string[]>();
  for (const arquivo of ARQUIVOS_GOVERNADOS) {
    const fonte = readFileSync(new URL(`./../${arquivo}`, import.meta.url), 'utf8');
    for (const m of fonte.matchAll(PADRAO_DE_PORTA)) {
      const lista = achado.get(m[1]) ?? [];
      if (!lista.includes(arquivo)) lista.push(arquivo);
      achado.set(m[1], lista);
    }
  }
  return achado;
}

const CHAVES = new Set(REGISTRO.map((c) => c.chave));

describe('1. completude do registro', () => {
  it('a varredura acha portas de verdade — um padrão quebrado passaria calado', () => {
    const portas = portasLidas();
    // se este número despencar, é o REGEX que quebrou, não o código
    expect(portas.size).toBeGreaterThan(30);
    for (const obrigatoria of ['exp', 'tone', 'knee', 'nobloom', 'q', 'shot']) {
      expect(portas.has(obrigatoria), `a varredura perdeu ?${obrigatoria}=`).toBe(true);
    }
  });

  it('toda porta lida nos arquivos governados tem entrada no registro', () => {
    const semEntrada = [...portasLidas()]
      .filter(([chave]) => !CHAVES.has(chave))
      .map(([chave, onde]) => `?${chave}= (${onde.join(', ')})`);
    expect(semEntrada, 'porta sem entrada em selo.ts').toEqual([]);
  });

  it('toda camada oferecida na UI tem entrada no registro', () => {
    // UMA lista desde o item 61 (22/08): a gaveta desenha a tabela
    // inteira, e o painel de Ajustes deixou de desenhá-la. O
    // `CAMADAS_DO_ATLAS` que este laço juntava aqui era um RECORTE de
    // `CAMADAS` — varrer os dois sempre foi varrer o mesmo conjunto duas
    // vezes; agora nem a lista do recorte existe.
    for (const c of CAMADAS) {
      expect(CHAVES.has(c.flag), `camada ${c.flag} fora do registro`).toBe(true);
    }
  });

  it('a recíproca: as camadas do registro SÃO a tabela única, na ordem (item 33)', () => {
    // era a direção que faltava — quatro flags só-URL viveram no
    // registro sem linha em CAMADAS, com o selo escrevendo a flag crua
    // no rótulo e nenhuma caixa para religar. A derivação torna isto
    // estrutural; este pino impede a segunda lista de renascer.
    const doRegistro = REGISTRO.filter((c) =>
      c.rotulo.startsWith('camada desligada')
    );
    expect(doRegistro.map((c) => c.chave)).toEqual(CAMADAS.map((c) => c.flag));
    // e nenhuma delas ficou sem nome pt-BR: rótulo com a flag crua é o
    // sintoma exato do buraco fechado
    for (const c of doRegistro) {
      expect(c.rotulo, `rótulo cru em ${c.chave}`).not.toBe(
        `camada desligada: ${c.chave}`
      );
    }
  });

  it('não há entrada MORTA: toda chave do registro é citada em arquivo governado', () => {
    const fontes = ARQUIVOS_GOVERNADOS.map((a) =>
      readFileSync(new URL(`./../${a}`, import.meta.url), 'utf8')
    ).join('\n');
    for (const c of REGISTRO) {
      expect(fontes.includes(`'${c.chave}'`), `${c.chave} não é citada em lugar nenhum`).toBe(
        true
      );
    }
  });

  it('não há chave repetida — duas entradas para a mesma porta são dois vereditos', () => {
    expect(CHAVES.size).toBe(REGISTRO.length);
  });

  it('todo caminho de brilho tem rótulo em pt-BR e uma volta declarada', () => {
    for (const c of REGISTRO) {
      expect(c.rotulo.length).toBeGreaterThan(3);
      expect(['vivo', 'recarregar', 'nenhuma']).toContain(c.volta);
      // rótulo é copy de UI: nada de inglês
      expect(/\b(the|layer|off|on|hidden|brightness)\b/i.test(c.rotulo)).toBe(false);
    }
  });
});

describe('2. nenhum controle desmente o selo', () => {
  it('a vista limpa não tem nada a declarar — um selo que nunca diz real não serve', () => {
    expect(estadoDoSelo(LIMPA).escala).toBe('real');
    expect(declarados(LIMPA)).toEqual([]);
  });

  it('desligar QUALQUER camada da gaveta vira desvio declarado', () => {
    for (const c of CAMADAS) {
      const v = declarados(com({ camadasEscondidas: [c.flag] }));
      expect(v.map((d) => d.chave)).toContain(c.flag);
      // e o rótulo NOMEIA a camada — "algo está desligado" não serve
      expect(v[0].rotulo).toContain(c.nome);
    }
  });

  it('QUALQUER curva de tom fora do padrão vira desvio', () => {
    for (const tom of Object.keys(TONE_MAPPINGS) as ToneMapMode[]) {
      expect(declarados(com({ tom })).length, `tom ${tom}`).toBe(tom === TOM_PADRAO ? 0 : 1);
    }
  });

  it('a lente de cinema ligada vira desvio com linha própria', () => {
    expect(declarados(com({ lente: 'nenhuma' }))).toEqual([]);
    for (const lente of ['redonda', 'anamorfica'] as const) {
      expect(declarados(com({ lente })).map((c) => c.chave)).toEqual(['lente']);
    }
  });

  it('exposição à mão e tier abaixo de cinema viram desvio', () => {
    expect(declarados(com({ exposicaoManual: true }))).not.toEqual([]);
    expect(declarados(com({ tier: 'alta' }))).not.toEqual([]);
    expect(declarados(com({ tier: 'performance' }))).not.toEqual([]);
  });

  it('porta NÃO declarada na URL também vira desvio — o selo não promete o que não conhece', () => {
    expect(declarados(com({ portas: ['chromsat'] }))[0].rotulo).toContain('chromsat');
  });

  it('as portas declaradas como neutras NÃO movem o selo', () => {
    const neutras = [
      't', 'play', 'freeze', 'atlas', 'pos', 'look', 'shot', 'ajustes', 'loader', 'jd',
      'foco',
    ];
    expect(declarados(com({ portas: neutras }))).toEqual([]);
  });

  it('o TEMPO não é desvio — e a decisão está escrita no registro', () => {
    // A máquina do tempo MUDA a imagem e mesmo assim não se declara:
    // efeméride é dado medido, do mesmo tier do catálogo. Quem
    // quiser inverter esta decisão quebra aqui e vai ler o porquê em
    // `selo.ts` antes de inverter — que é o ponto de escrevê-la.
    const jd = REGISTRO.find((c) => c.chave === 'jd');
    expect(jd, '?jd= sem entrada no registro').toBeDefined();
    expect(jd!.eixo).toBe('nenhum');
    expect(jd!.desvia(com({ portas: ['jd'] }))).toBe(false);
    expect(declarados(com({ portas: ['jd'] }))).toEqual([]);
    // e o vocabulário: o tier "medido" já promete catálogo E efeméride
    expect(PROCEDENCIA.medido.oQue).toContain('efeméride');
  });

  it('as portas de luz movem o selo só por estarem na URL', () => {
    for (const chave of ['nobloom', 'knee', 'kneeamt', 'kneemode', 'fov', 'dom', 'forgetau']) {
      expect(declarados(com({ portas: [chave] })), chave).not.toEqual([]);
    }
  });

  // ============================================================
  // A PORTA DA LÍNGUA (item 130, lista do §19).
  //
  // `?lang=` é INSTRUMENTO DE CAPTURA: os juízes de imagem precisam
  // pedir uma língua sem tocar no storage do perfil. Ela não muda um
  // pixel de física, então NÃO se declara — mas também não pode ficar de
  // fora do registro, porque porta não declarada vira acusação e o juiz
  // de inglês fotografaria um selo acusando a própria régua.
  //
  // As DUAS pontas amarradas de propósito: o nome que `iniciarIdioma`
  // lê e a chave que o registro declara. Renomear um sem o outro
  // quebra aqui.
  // ============================================================
  it('`?lang=` é porta DECLARADA e NEUTRA — o juiz em inglês não vira desvio', () => {
    expect(iniciarIdioma('?lang=en')).toBe('en');
    definirIdioma('pt-BR');

    const entrada = REGISTRO.find((c) => c.chave === 'lang');
    expect(entrada, '?lang= sem entrada no registro do selo').toBeDefined();
    expect(entrada!.eixo).toBe('nenhum');
    expect(entrada!.desvia(com({ portas: ['lang'] }))).toBe(false);

    expect(declarados(com({ portas: ['lang'] }))).toEqual([]);
    // e não é o caso trivial de "nenhuma porta conta": a porta ao lado,
    // não declarada, continua acusando
    expect(declarados(com({ portas: ['lang', 'lingua'] })).map((d) => d.rotulo)).toEqual([
      'porta não declarada: ?lingua',
    ]);
  });

  // A CHEGADA PELA TERRA (`?entrada=terra`, `director/abertura.ts`) escolhe
  // lugar, pose e data — não é desvio por si. O ajuste que ela traz (a lente
  // de cinema, o céu sem camadas) se declara pelo ESTADO, e tem de seguir lá.
  it('`?entrada=` é porta DECLARADA e NEUTRA, e a lente que a chegada liga continua acusada', () => {
    expect(declarados(com({ portas: ['entrada'] }))).toEqual([]);
    expect(declarados(com({ portas: ['entrada', 'lingua'] })).map((d) => d.rotulo)).toEqual([
      'porta não declarada: ?lingua',
    ]);
    const comLente = declarados(com({ portas: ['entrada'], lente: 'redonda' }));
    expect(comLente.map((c) => c.chave)).toEqual(['lente']);
  });

  // ============================================================
  // A POEIRA PERTO DE CASA (pedido do dono, 27/09) — o sexto controle
  // da gaveta virou entrada VIVA, no molde do gás: a variante escolhida
  // à mão é desvio, e `null` (o preset, 'hoje') é a vista limpa.
  // ============================================================
  it('a variante de poeira escolhida à mão vira desvio, com o rótulo dizendo qual', () => {
    const linha = declarados(com({ poeira: 'forte' })).find((d) => d.chave === 'poeira');
    expect(linha, 'poeira sem entrada nos desvios').toBeDefined();
    expect(linha!.rotulo).toContain(poeiraEmTexto('forte'));
  });

  it('poeira em `null` é o preset ("hoje") — a vista limpa continua real', () => {
    expect(declarados(com({ poeira: null }))).toEqual([]);
  });

  it('?poeira=teste é bancada, fora do menu, e chega como o estado `teste` — desvio com NOME PRÓPRIO nas duas línguas', () => {
    const linha = () =>
      declarados(com({ poeira: 'teste', portas: ['poeira'] })).find((d) => d.chave === 'poeira');
    definirIdioma('pt-BR');
    expect(linha(), 'a bancada não moveu o selo').toBeDefined();
    // o defeito que isto pega: a variante VAZIA ("…escolhida à mão: ")
    expect(linha()!.rotulo).toBe(
      t('selo.desvio.poeiraCom', { variante: t('selo.desvio.poeiraTeste') })
    );
    expect(linha()!.rotulo).toContain('teste (volume sintético)');
    definirIdioma('en');
    expect(linha()!.rotulo).toContain('test (synthetic volume)');
    definirIdioma('pt-BR');
  });

  it('um `?poeira=` que o app ignora (`xyz`) não acusa desvio — a presença crua da porta não conta, o estado vivo manda', () => {
    // é o que o Director publica para `?poeira=xyz`: nem variante do
    // menu (`lerPortaPoeira` → null) nem a bancada
    expect(declarados(com({ poeira: null, portas: ['poeira'] }))).toEqual([]);
  });

  // ============================================================
  // AS PARTÍCULAS SÓ ACUSAM ONDE MUDAM A IMAGEM (01/12/2026): a fração
  // corta só o que o WebGL desenha; de fora, com a camada WebGPU levando
  // toda a luz, a troca não muda pixel nenhum e o selo não pode dizer
  // que mudou.
  // ============================================================
  it('partículas à mão onde a troca muda a imagem viram desvio, com o nível no rótulo', () => {
    const linha = declarados(com({ particulas: 'quarto', particulasNaTela: true })).find(
      (d) => d.chave === 'particulas'
    );
    expect(linha, 'partículas sem entrada nos desvios').toBeDefined();
    expect(linha!.rotulo).toContain(particulasDaGalaxiaEmTexto('quarto'));
  });

  it('partículas à mão onde a troca não muda a imagem (de fora, pela WebGPU) não acusam', () => {
    expect(declarados(com({ particulas: 'quarto', particulasNaTela: false }))).toEqual([]);
  });
});

// (o bloco 2b — a gradação por contexto — morreu no M1 da Lei da
// Estrela junto com `claraoDoAtlas`: o Atlas não modera mais o clarão, e
// a linha `grad` saiu do registro. A varredura invertida vigia o nome.)

describe('2c. a política de luz se declara (Onda 6, D2/D8; reescrita no item 91)', () => {
  it('`assistida` — o default do Atlas — é desvio declarado, vivo e desfazível', () => {
    const linha = estadoDoSelo(com({ luz: 'assistida' })).desvios.find((d) => d.chave === 'luz');
    expect(linha, 'a política assistida não moveu o selo').toBeDefined();
    expect(linha!.volta).toBe('vivo');
    // A COPY MUDOU NO ITEM 91, e mudou porque a antiga descrevia a lei do
    // PONTO ("faixa comprimida… a ordem de brilho é preservada") numa
    // política que só governa o GLOBO. Ali as duas metades mentiam: a
    // faixa não se comprime (cada mundo é exposto para si) e a ordem
    // ENTRE GLOBOS deixa de valer de propósito.
    expect(linha!.rotulo).toContain('exposto para a luz que ELE recebe');
    expect(linha!.rotulo).toContain('A ordem verdadeira de brilho continua no céu');
    expect(linha!.rotulo).not.toContain('faixa comprimida');
  });

  it('`real` não é desvio: a penumbra física verdadeira é a posição sem assistência', () => {
    expect(declarados(com({ luz: 'real' }))).toEqual([]);
  });

  /**
   * A Q14 DO DONO, 26/08 (item 91) — *"R1 — +3 passos fixos, sempre os
   * mesmos, declarados no selo"*. A obra abriu a chapa do modo real, e o
   * selo tinha uma frase que passou a mentir: em `?luz=real` ele dizia
   * *"nada foi ajustado nesta vista"* enquanto o quadro saía 8× mais
   * claro que a rampa. A lista curta é o defeito que o cabeçalho do
   * `selo.ts` promete não repetir.
   *
   * AS DUAS METADES, e as duas são cobradas aqui: a luz CONTINUA A REAL (a
   * fotometria não foi tocada — tempo de exposição não é fotometria
   * ajustada, e por isso não entra em `desvios`), e o selo DIZ o que a
   * chapa fez, com o número saindo da lei e não de um literal.
   */
  it('a Q14: em `real` o selo declara o tempo de exposição', () => {
    const v = estadoDoSelo(com({ luz: 'real' }));
    expect(v.desvios, 'a fotometria não foi tocada').toEqual([]);
    expect(v.exposicao).toContain(`+${PASSOS_DA_EXPOSICAO_REAL} passos`);
    expect(v.exposicao).toContain('tempo de exposição');
    // o preço que ele aceitou com a foto na mão, dito na frase — "acende",
    // não "satura": o instrumento mediu zero pixels saturados (achado do
    // auditor da Q14; dizer "satura" desmentia o JSON da prova)
    expect(v.exposicao).toContain('o céu ao fundo acende mais');
    // o número acompanha a lei: mudar o desenho muda a frase junto
    expect(COPY_EXPOSICAO_DO_REAL).toContain(`+${PASSOS_DA_EXPOSICAO_REAL}`);
  });

  it('em `assistida` não há chapa a declarar — quem fala ali é a linha `luz`', () => {
    expect(estadoDoSelo(com({ luz: 'assistida' })).exposicao).toBeNull();
    expect(declaracaoDaExposicao(com({ luz: 'assistida' }))).toBeNull();
  });

  /**
   * A COMPOSIÇÃO, lida do lado do selo: os +3 passos entram pelo caminho
   * AUTOMÁTICO da exposição, e `?exp=` (ou o slider) desliga esse caminho
   * inteiro. Declarar "+3 passos" com o latch ligado seria o selo
   * prometendo uma chapa que a tela não tem — e é exatamente o estado em
   * que a coluna R1 da folha foi capturada (`?luz=real&exp=8.16`).
   */
  it('com a exposição na MÃO o selo cala a chapa — e declara a mão', () => {
    const naMao = com({ luz: 'real', exposicaoManual: true });
    expect(estadoDoSelo(naMao).exposicao).toBeNull();
    // e quem fala ali é a linha do registro
    expect(estadoDoSelo(naMao).naImagem.map((d) => d.chave)).toEqual(['exp']);
  });

  /**
   * ITEM 93, PROVA 8 — a assistência NOVA também se declara. A lanterna
   * de leitura é uma segunda luz que a física não tem; ela acende só em
   * `assistida`, e é ali, e só ali, que o selo a nomeia.
   *
   * O NÚMERO NÃO É REDIGITADO: sai de `LANTERNA_DE_LEITURA`. Trocar o
   * desenho para 0,20 muda a frase junto — nunca deixa o selo com um
   * número velho na tela.
   */
  it('a lanterna de leitura é declarada em `assistida`, e só lá', () => {
    const ligada = estadoDoSelo(com({ luz: 'assistida' })).desvios.find(
      (d) => d.chave === 'luz'
    );
    expect(ligada!.rotulo).toContain(
      `Lanterna de leitura ${Math.round(LANTERNA_DE_LEITURA * 100)} %`
    );
    expect(ligada!.rotulo).toContain('lado noturno legível');
    // em `real` a linha inteira não existe: não há nada a declarar
    expect(
      estadoDoSelo(com({ luz: 'real' })).desvios.some((d) => d.chave === 'luz')
    ).toBe(false);
    // e a copy da lanterna acompanha o número da lei, não uma cópia dele
    expect(COPY_LANTERNA_DE_LEITURA).toContain(
      `${Math.round(LANTERNA_DE_LEITURA * 100)} %`
    );
  });

  it('com corpo em foco o rótulo diz o gasto EXATO do globo, não um "+N" genérico', () => {
    // O NÚMERO MUDOU DE SUJEITO NO ITEM 91. Era o ΔEV da `assistida`
    // sobre a `real` — que descrevia o ponto, e o ponto nunca passou por
    // esta política. Agora é `stopsDaVisita`: quanto o GLOBO está exposto
    // acima da luz física que o corpo recebe. Netuno sai de +6,4 (o
    // número velho, de outra coisa) para +9,8 (o que a malha gasta).
    // NO ITEM 93 o número ficou EXATO — 2·log2(d), sem o resíduo do
    // 1/d² que o torcia —, e por isso Mercúrio foi de −2,4 para −2,2.
    const stops = stopsDaVisita(29.884744842988464, 'assistida')!;
    const v = estadoDoSelo(com({ luz: 'assistida', stopsDoGloboEmFoco: stops }));
    const linha = v.desvios.find((d) => d.chave === 'luz')!;
    expect(linha.rotulo).toContain('Este globo: +9,8 passos de luz sobre a luz física.');
    // e o formatador puro é o mesmo caminho
    expect(rotuloDaLuzAssistida(stops)).toBe(linha.rotulo);
    // Saturno — o corpo da queixa do dono — declara os seus +6,5
    expect(
      rotuloDaLuzAssistida(stopsDaVisita(9.5185438390236552, 'assistida'))
    ).toContain('+6,5 passos de luz');
    // Mercúrio é NEGATIVO, com o sinal dele: a visita gasta para BAIXO
    expect(
      rotuloDaLuzAssistida(stopsDaVisita(0.4625482713261739, 'assistida'))
    ).toContain('-2,2 passos de luz');
    // sem corpo em foco (ou número envenenado): só a copy + a lanterna —
    // sem inventar número nenhum
    expect(rotuloDaLuzAssistida(null)).toContain(COPY_LUZ_ASSISTIDA);
    expect(rotuloDaLuzAssistida(null)).not.toContain('passos de luz');
    expect(rotuloDaLuzAssistida(Number.NaN)).toBe(rotuloDaLuzAssistida(null));
  });

  it('a dose do arranque é desvio DECLARADO, e some sozinha no fim da hélice', () => {
    // o filme mostra menos atividade do que a data pede: é assistência,
    // e o selo a nomeia em vez de calar
    const linha = declarados(com({ doseDoSol: doseDaDramaturgia(0) })).find(
      (d) => d.chave === 'dose-do-sol'
    )!;
    expect(linha.rotulo).toContain('mais limpo do que a data pede');
    // e não é desfazível por clique: é o roteiro, não o visitante
    expect(linha.volta).toBe('nenhuma');
    // no fim da janela a dose é 1 EXATO e o desvio some — sem resíduo
    expect(doseDaDramaturgia(DRAMA_T1)).toBe(1);
    expect(doseDaDramaturgia(200)).toBe(1);
    expect(doseDaDramaturgia(undefined)).toBe(1);
    expect(declarados(com({ doseDoSol: 1 }))).toEqual([]);
  });

  it('a luz do roteiro (F2b) em travessia é desvio DECLARADO; em `real` não há travessia', () => {
    const travessia = (luzDoRoteiro: number, luz: 'assistida' | 'real' = 'assistida') =>
      estadoDoSelo(com({ luz, luzDoRoteiro })).desvios.find((d) => d.chave === 'luz-do-roteiro');
    const linha = travessia(0.5)!;
    expect(linha.rotulo).toContain('transição pelo roteiro');
    // é do filme, não do visitante: clique nenhum a desfaz
    expect(linha.volta).toBe('nenhuma');
    // sem a curva não há o que declarar; e quem já está em `real` não é
    // movido por ela (`kDaLuz`), então a linha também cala
    expect(travessia(0)).toBeUndefined();
    expect(travessia(0.5, 'real')).toBeUndefined();
  });

  it('a lei da porta: só os dois literais passam (a lição do ?tone=constructor)', () => {
    expect(lerPortaLuz('real')).toBe('real');
    expect(lerPortaLuz('assistida')).toBe('assistida');
    expect(lerPortaLuz('constructor')).toBeNull();
    expect(lerPortaLuz('')).toBeNull();
    expect(lerPortaLuz(null)).toBeNull();
    expect(lerPortaLuz(undefined)).toBeNull();
    expect(lerPortaLuz('REAL')).toBeNull();
  });

  it('a suavização de bordas se declara pelo ESTADO VIVO, não por `?msaa=` (item 145)', () => {
    // A SABOTAGEM EXATA: devolver o `porta('msaa', …)` que estava aqui
    // até o item 145. O controle da gaveta Avançado troca o MSAA sem
    // recarregar, e um selo que só olhasse a URL calaria a escolha feita
    // no painel de quem abriu o app sem porta nenhuma.
    for (const amostras of [0, 4]) {
      expect(declarados(com({ amostras })).map((c) => c.chave)).toEqual(['msaa']);
    }
    // e o recíproco: a porta na URL com o estado JÁ de volta ao preset
    // não acusa nada (o mesmo contrato de `?luz=`)
    expect(declarados(com({ portas: ['msaa'], amostras: null }))).toEqual([]);
  });

  it('a nebulosa e a escala de resolução da gaveta também se declaram (item 145)', () => {
    // Mesmo contrato do MSAA acima, para os outros dois controles: os
    // dois mudam a IMAGEM (menos passos = menos luz integrada do gás;
    // menos pixels = outra cobertura por amostra), então um selo que os
    // calasse prometeria uma vista que a máquina não desenhou.
    // e o rótulo NOMEIA a escolha — "algo foi mexido" não serve
    const nebula = declarados(com({ nebulosa: 'baixa' })).find((c) => c.chave === 'nebula');
    expect(nebula?.rotulo).toContain('Baixa');
    const escala = declarados(com({ escala: 0.75 })).find((c) => c.chave === 'escala');
    expect(escala?.rotulo).toContain('75%');
    // recíproca: a porta na URL com o estado JÁ de volta ao preset não
    // acusa nada
    expect(declarados(com({ portas: ['nebula', 'escala'], nebulosa: null, escala: null }))).toEqual([]);
  });

  it('a porta `?luz=` na URL não é desvio por presença — o estado VIVO manda', () => {
    // `?luz=real` presente com o estado real: nada a declarar (é assim
    // que a volta pode ESCREVER a porta sem sujar o selo)
    expect(declarados(com({ portas: ['luz'], luz: 'real' }))).toEqual([]);
  });
});

/**
 * O INTERRUPTOR DA LUZ É DE DUAS VIAS (decisão 3 do dono, 25/08) E SÓ MEXE
 * NA LUZ (27/12). Quem executa o clique é `voltarAoBrilhoReal`
 * (`useEspelhoDaUrl.ts`): ele desfaz o que está em `desvios` com volta, e
 * devolve a assistida quando não há nada. Basta então que essa lista só
 * tenha a luz, em qualquer estado da vista. Quem clica de verdade, com
 * mouse, é a prova 20 de `scripts/visual/atlas-smoke.mjs`.
 */
describe('3. o que o selo troca é a luz, e nada mais', () => {
  const MEXIDA: Partial<EstadoDaVista> = {
    exposicaoManual: true,
    tom: 'agx',
    lente: 'redonda',
    camadasEscondidas: ['noplan', 'nocat'],
    portas: ['exp', 'nobloom', 'chromsat', 'ar', 'nuvens'],
    tier: 'performance',
    amostras: 4,
    nebulosa: 'baixa',
    escala: 0.5,
    gas: 'fino',
    terra: 'classica',
    particulas: 'metade',
    galaxia: 'classica',
    poeira: 'forte',
    laboratorio: { ...LABORATORIO_PADRAO, lod: 24 },
    nuvensComVolume: true,
    arTabelado: true,
    ladrilhos: true,
    relevoDosLadrilhos: true,
    nuvemFinaDosLadrilhos: true,
    realceDoRelevo: 2,
    doseDoSol: 0.2,
    luzDoRoteiro: 0.5,
  };
  const desfaz = (e: EstadoDaVista) =>
    estadoDoSelo(e).desvios.filter((d) => d.volta !== 'nenhuma').map((d) => [d.chave, d.volta]);

  it('com tudo mexido, a ida alcança só a luz, ao vivo, e a volta arma', () => {
    for (const resto of [{}, MEXIDA]) {
      expect(desfaz(com({ ...resto, luz: 'assistida' }))).toEqual([['luz', 'vivo']]);
      expect(desfaz(com({ ...resto, luz: 'real' }))).toEqual([]);
    }
  });

  it('trocar a luz não muda o que o selo conta do resto da imagem', () => {
    const chaves = (luz: EstadoDaVista['luz']) =>
      estadoDoSelo(com({ ...MEXIDA, luz })).naImagem.map((d) => d.chave);
    expect(chaves('real')).toEqual(chaves('assistida'));
    expect(chaves('real')).toEqual(expect.arrayContaining(['exp', 'lente', 'q', 'nuvens', 'chromsat']));
  });
});

describe('3b. a tabela "Nesta imagem"', () => {
  const NA_TERRA = 1.0001 * AU_PARA_PC;
  const linhas = (e: EstadoDaVista) =>
    Object.fromEntries(tabelaDaImagem(e).map(({ linha, itens }) => [linha, itens.join('; ')]));

  it('cada coisa cai na linha da procedência dela, e as camadas viram uma frase só', () => {
    const v = linhas(
      com({
        distanciaPc: NA_TERRA,
        luz: 'assistida',
        lente: 'redonda',
        nuvensComVolume: true,
        relevoDosLadrilhos: true,
        camadasEscondidas: ['noplan', 'nocat'],
      })
    );
    expect(v.medido).toContain('relevo do chão');
    expect(v.derivado).toContain('altura das nuvens');
    for (const frase of ['disco do Sol', 'reflexos da lente', 'lado da noite', 'detalhe fino das nuvens']) {
      expect(v.artistico).toContain(frase);
    }
    const nomes = CAMADAS.filter((c) => c.flag === 'noplan' || c.flag === 'nocat').map((c) => c.nome);
    expect(v.ajustado).toBe(`camadas desligadas: ${nomes.join(', ')}`);
  });

  it('longe da Terra ela não fala da Terra; os detalhes continuam falando', () => {
    const emSaturno = com({ distanciaPc: 9.5 * AU_PARA_PC, nuvensComVolume: true, arTabelado: true });
    expect(Object.values(linhas(emSaturno)).join(' ')).not.toMatch(/nuvens|cor do ar/);
    expect(estadoDoSelo(emSaturno).naImagem.map((d) => d.chave)).toEqual(['nuvens', 'ar']);
  });

  it('sem nada mexido não há linha de ajustado', () => {
    expect(tabelaDaImagem(LIMPA).map((l) => l.linha)).toEqual(['medido', 'derivado', 'artistico']);
  });
});

describe('4. o eixo ESCALA sai da geometria, não de porta', () => {
  it('uma vista de dentro do sistema, como a de abertura, é ESCALA REAL', () => {
    expect(escalaDaVista(0.0007)).toBe('real');
  });

  it('acima do limiar o eixo declara desvio porque não SABE garantir 1:1', () => {
    // e não porque o Sol-ator esteja em quadro: a 8 kpc (Sagittarius A✱,
    // alcançável pelo clique no rótulo dentro do Atlas) quem domina o
    // quadro não é o disco artístico do Sol. O eixo lê a distância a
    // CASA, e acima do limiar ele é conservador — ver `escalaDaVista`.
    expect(escalaDaVista(LIMIAR_SISTEMA_SOLAR_PC)).toBe('fora');
    expect(escalaDaVista(1)).toBe('fora');
    expect(escalaDaVista(8000)).toBe('fora');
  });

  it('a troca acontece NA fronteira do sistema solar, e uma vez só', () => {
    // desde o M1 o eixo lê a constante CONGELADA de escala.ts (a entrega
    // ponto→clarão que ele lia morreu com o SunStar): "real" é o domínio
    // em que tudo desenhado é 1:1, e a fronteira é a do sistema solar.
    let trocas = 0;
    let anterior = escalaDaVista(1e-6);
    expect(anterior).toBe('real');
    for (let i = 1; i <= 2000; i++) {
      const d = (i / 2000) * 0.1;
      const agora = escalaDaVista(d);
      if (agora !== anterior) {
        trocas++;
        expect(d).toBeGreaterThanOrEqual(LIMIAR_SISTEMA_SOLAR_PC);
        expect(d).toBeLessThan(LIMIAR_SISTEMA_SOLAR_PC + 0.1 / 2000 + 1e-12);
      }
      anterior = agora;
    }
    expect(trocas).toBe(1);
  });

  it('distância envenenada declara o desvio em vez de prometer', () => {
    expect(escalaDaVista(Number.NaN)).toBe('fora');
  });
});

describe('5. a copy do selo', () => {
  const legenda = (...a: Parameters<typeof legendaDaProcedencia>) => legendaDaProcedencia(...a).join(' · ');

  it('os quatro estados, com o nome que o filme também usa', () => {
    expect(ESCALA_REAL).toBe('Escala real');
    expect(FORA_DE_ESCALA).toBe('Fora de escala');
    expect(LUZ_REAL).toBe('Luz real');
    expect(LUZ_ASSISTIDA).toBe('Luz assistida');
  });

  it('os três tiers de procedência estão nomeados no vocabulário da legenda', () => {
    expect(Object.keys(PROCEDENCIA)).toEqual(['medido', 'derivado', 'artistico']);
    for (const t of Object.values(PROCEDENCIA)) {
      expect(t.rotulo.length).toBeGreaterThan(2);
      expect(t.oQue.length).toBeGreaterThan(10);
    }
  });

  it('o tier ARTÍSTICO declara os TRÊS artifícios que a cena desenha', () => {
    // ACHADO em 2026-08-13: a entrada dizia "o disco do Sol e o clarão"
    // — DOIS — e a cena desenhava TRÊS. O que faltava eram os spikes de
    // difração em cruz das estrelas, vivos em DOIS shaders
    // independentes: `shaders/starShaders.ts` (o bloco guardado por
    // `vSat > 0.001`) e a receita do filme, hoje em `world/clarao.ts` (o
    // `spikes` entra em `col` e no alfa). São artifício pelo critério mais duro que existe — a
    // cruz é o padrão que as hastes do secundário de um TELESCÓPIO
    // imprimem na luz, e não há telescópio nesta cena.
    //
    // A FRASE CRESCEU por isso, e este teste existe para ela não voltar
    // a encolher calada: artifício que entre na cena (ou saia dela) tem
    // de passar por aqui. O teste velho acima só cobrava `length > 10`,
    // que uma lista incompleta satisfaz sem esforço — foi por isso que
    // o buraco durou.
    const oQue = PROCEDENCIA.artistico.oQue;
    expect(oQue).toContain('disco do Sol');
    expect(oQue).toContain('clarão');
    expect(oQue).toContain('cruz de luz');

    // E CURTA, com o teto MEDIDO em vez de arbitrado. Esta linha é a
    // `.atlas-selo-legenda`, dentro da caixa `.atlas-selo` cuja ALTURA o
    // juiz de a11y mede (`scripts/visual/a11y.mjs`, `medirCobertura`)
    // contra o retângulo útil do enquadramento. Medido no navegador em
    // 2026-08-13, na janela 1200x900 do juiz (caixa de 21rem = 336 px,
    // fonte 0,46rem = 7,36 px, entrelinha 11,04 px): a legenda só passa
    // a ocupar TRÊS linhas quando ESTA frase chega a 86 caracteres. Com
    // os 53 de hoje ela continua em DUAS, e a base do selo fica em
    // 0,1769 — o MESMO número de antes da frase crescer, contra 0,24
    // declarados (e quem dominava a base era a barra antiga do tempo, com 0,1809).
    // Ou seja: esta redação não move um fio do juízo de a11y.
    expect(oQue.length).toBeLessThanOrEqual(85);
  });

  /**
   * A LEGENDA NÃO PODE JURAR MEDIDA QUANDO A MEDIDA NÃO CHEGOU.
   * ACHADO em 2026-08-21: bloqueando o `manifest.json` e os `.bin` da
   * cartografia, `loadGalacticAssets` engolia a falha num
   * `console.warn`, a cena virava 100% procedural (`__director.catalogos
   * = false`) e o rodapé do selo seguia imprimindo "medido: catálogo e
   * efeméride" — porque o componente enumerava `PROCEDENCIA` à mão, sem
   * olhar dado nenhum. Era o defeito do doador de volta, no único lugar
   * do selo que ainda não lia estado.
   */
  it('a legenda diz a verdade nos DOIS estados da cartografia', () => {
    const medida = legenda(true);
    const caida = legenda(false);

    // com os mapas na mão os três tiers são a legenda inteira
    for (const t of Object.values(PROCEDENCIA)) {
      expect(medida).toContain(`${t.rotulo}: ${t.oQue}`);
      expect(caida).toContain(`${t.rotulo}: ${t.oQue}`);
    }
    expect(medida).not.toContain('procedural');

    // sem eles, a frase extra — e só ela muda
    expect(caida).toBe(`${medida} · ${CARTOGRAFIA_PROCEDURAL}`);

    // E A FALHA NÃO SE CONFUNDE COM O PEDIDO (conferido no navegador em
    // 22/08): com `?cart=off` os mapas nem são baixados, e a cena é
    // procedural porque o visitante escolheu. As duas situações
    // imprimiam a MESMA linha — "os mapas não chegaram" acusava a rede
    // de uma decisão dele.
    const desligada = legenda(false, true);
    expect(desligada).toBe(`${medida} · ${CARTOGRAFIA_DESLIGADA}`);
    expect(desligada).not.toBe(caida);
    expect(CARTOGRAFIA_DESLIGADA).toContain('?cart=off');
    expect(CARTOGRAFIA_DESLIGADA).not.toContain('não chegaram');
    // com os mapas na mão a escolha não inventa linha nenhuma
    expect(legenda(true, true)).toBe(medida);
    expect(CARTOGRAFIA_PROCEDURAL).toContain('cartografia');
    expect(CARTOGRAFIA_PROCEDURAL).toContain('procedural');

    // O QUE CAI É A CARTOGRAFIA, e a redação não pode escorregar disso:
    // o catálogo HYG e as efemérides continuam chegando, e continuam
    // medidos. A legenda que dissesse "medido: nada" seria a mentira
    // contrária à que este teste existe para impedir.
    expect(caida).toContain(`${PROCEDENCIA.medido.rotulo}: ${PROCEDENCIA.medido.oQue}`);
  });

  /**
   * A QUARTA LINHA, quando pedida (Onda E2/E3/E4): o bloco de poeira do
   * Gaia perto do Sol usa o mesmo canal do selo, como parâmetro OPCIONAL
   * (`EstadoDaPoeira`) — sem ele o texto de hoje não perde nem ganha um
   * byte. Quem cruza o pedido, a carga e o que a Nebula de fato desenha
   * é o Director (`estadoDaPoeira`), noutra frente; aqui só a conta
   * pura, uma frase por `situacao` (e a de 'ativa' também por `fonte`).
   */
  it('a poeira do Gaia soma uma linha opcional, uma frase por situação, sem mover o texto de hoje', () => {
    const medida = legenda(true);

    // sem o parâmetro, byte a byte igual ao que já existia
    expect(legenda(true)).toBe(medida);
    expect(medida).not.toContain('poeira');

    expect(legenda(true, false, { situacao: 'ativa', fonte: 'gaia' })).toBe(
      `${medida} · ${t('selo.poeiraMedida')}`
    );
    expect(legenda(true, false, { situacao: 'ativa', fonte: 'sintetica' })).toBe(
      `${medida} · ${t('selo.poeiraSintetica')}`
    );
    // sem o Gaia pedido, nenhuma frase: o selo de todo visitante fica o
    // de hoje (decisão do dono, 28/09 — "só com o Gaia ligado")
    expect(legenda(true, false, { situacao: 'desligada', fonte: null })).toBe(medida);
    expect(legenda(true, false, { situacao: 'indisponivel', fonte: null })).toBe(
      `${medida} · ${t('selo.poeiraAusente')}`
    );
    // 'inativa' chega com fonte conhecida (o volume existe, só a
    // variante 'antigo' não o lê) — a frase não depende dela
    expect(legenda(true, false, { situacao: 'inativa', fonte: 'gaia' })).toBe(
      `${medida} · ${t('selo.poeiraInativa')}`
    );
    expect(legenda(true, false, { situacao: 'carregando', fonte: null })).toBe(
      `${medida} · ${t('selo.poeiraCarregando')}`
    );

    // convive com a cartografia caída, na ordem tiers · cartografia · poeira
    const caida = legenda(false);
    expect(
      legenda(false, false, { situacao: 'ativa', fonte: 'gaia' })
    ).toBe(`${caida} · ${t('selo.poeiraMedida')}`);

    // e fala inglês como o resto do selo — as frases novas também
    const ptMedida = t('selo.poeiraMedida');
    const ptSintetica = t('selo.poeiraSintetica');
    const ptInativa = t('selo.poeiraInativa');
    const ptCarregando = t('selo.poeiraCarregando');
    // a variante que não lê o bloco é dita pelo NOME DO MENU ("Original"),
    // nunca pela chave interna `antigo` — nas duas línguas
    expect(ptInativa).toContain(t('ajustes.gas.antigo'));
    expect(ptInativa).not.toContain('antigo');
    definirIdioma('en');
    expect(legenda(true, false, { situacao: 'ativa', fonte: 'gaia' })).toBe(
      `${legenda(true)} · ${t('selo.poeiraMedida')}`
    );
    expect(t('selo.poeiraMedida')).not.toBe(ptMedida);
    expect(t('selo.poeiraMedida')).toContain('Gaia');
    expect(t('selo.poeiraSintetica')).not.toBe(ptSintetica);
    expect(t('selo.poeiraSintetica')).toContain('poeira=teste');
    expect(t('selo.poeiraInativa')).not.toBe(ptInativa);
    expect(t('selo.poeiraInativa')).toContain(t('ajustes.gas.antigo'));
    expect(t('selo.poeiraInativa')).not.toContain('antigo');
    expect(t('selo.poeiraCarregando')).not.toBe(ptCarregando);
    definirIdioma('pt-BR');
  });

  it('o catálogo jovem adiado ganha uma linha enquanto está a caminho, e ela sai ao entrar', () => {
    const medida = legenda(true);
    const carregando = { situacao: 'carregando', fonte: null } as const;
    expect(legenda(true, false, undefined, true)).toBe(
      `${medida} · catálogo de estrelas jovens a caminho`
    );
    expect(legenda(true, false, carregando, true)).toBe(
      `${medida} · ${t('selo.catalogoJovemACaminho')} · ${t('selo.poeiraCarregando')}`
    );
    expect(legenda(true, false, undefined, false)).toBe(medida);
    definirIdioma('en');
    expect(legenda(true, false, undefined, true)).toBe(
      `${legenda(true)} · young-star catalog on its way`
    );
    definirIdioma('pt-BR');
  });
});

// ============================================================
// F3 — a porta de escala `?solreal=1` MORREU, e a acusação sobrou com
// um culpado só.
// ============================================================
describe('F3 — o Sol saiu da acusação de escala, sem porta nenhuma', () => {
  // o `com` da casa, e não um fixture novo: assim este bloco continua
  // correto quando `EstadoDaVista` ganhar campo. Foi como ele nasceu
  // ERRADO — faltavam `tier` e `stopsDoGloboEmFoco` —, e quem pegou foi o tsc.
  // 0,1 pc (a vista `soldisco`): é onde o eixo ESCALA declara desvio e a
  // acusação sai. ACHADO ao escrever isto na F1: a 1 UA o selo já diz
  // ESCALA REAL sozinho — `escalaDaVista` compara as duas rampas da
  // entrega, e lá dentro quem desenha o Sol é o ponto fotométrico. Ou
  // seja, o conservadorismo do eixo não alcança o interior do sistema.
  const vista = (portas: string[]) => com({ distanciaPc: 0.1, portas });

  it('a acusação sobrou com Sgr A✱ — o Sol pagou a dívida dele na F3', () => {
    const v = estadoDoSelo(vista([]));
    expect(v.escala).toBe('fora');
    expect(v.culpados).toEqual(['Sagittarius A✱ está 125.884× maior']);
    expect(v.culpados.join(' ')).not.toContain('Sol');
  });

  it('a menos de 24 RS de Sgr A✱ o selo diz ESCALA REAL — ali o Gargantua é 1:1', () => {
    expect(estadoDoSelo(com({ distanciaPc: 8150, distanciaAoCentroPc: 5e-6 })).escala).toBe('real');
    // entre 2,0 UA e 1,4 pc o disco ainda é maior que o real
    expect(estadoDoSelo(com({ distanciaPc: 8150, distanciaAoCentroPc: 1e-3 })).escala).toBe('fora');
    expect(estadoDoSelo(com({ distanciaPc: 8150, distanciaAoCentroPc: 10 })).escala).toBe('fora');
  });

  it('em escala real perto de Sgr A✱ o brilho do disco é declarado de autor; de longe, não', () => {
    const linha = (d: number, camadasEscondidas: string[] = []) =>
      declarados(com({ distanciaPc: 8150, distanciaAoCentroPc: d, camadasEscondidas })).find(
        (c) => c.chave === 'brilho-do-buraco'
      );
    expect(linha(5e-6)?.rotulo).toContain('brilho é artístico');
    expect(linha(5e-6)?.volta).toBe('nenhuma');
    expect(linha(1e-3)).toBeUndefined();
    expect(linha(5e-6, ['nobh'])).toBeUndefined();
  });

  it('`?solreal=1` virou porta DESCONHECIDA: quem a digitar hoje é avisado', () => {
    // ela foi porta declarada da F1 à F3. Agora não existe caminho no
    // código que a leia, e o selo tem de dizer isso em vez de fingir que
    // ela ainda faz alguma coisa — é o mesmo tratamento de qualquer
    // parâmetro inventado na barra de endereço.
    const v = declarados(vista(['solreal']));
    expect(v.some((c) => c.chave === 'solreal')).toBe(true);
    expect(v.some((c) => c.rotulo.includes('não declarada'))).toBe(true);
    // e o REGISTRO não a conhece mais
    expect(REGISTRO.some((c) => c.chave === 'solreal')).toBe(false);
  });

  it('e o eixo ESCALA continua saindo da GEOMETRIA, não de porta nenhuma', () => {
    // dentro do sistema solar o selo diz REAL; longe de casa, FORA —
    // e nenhuma URL move isso.
    expect(estadoDoSelo(com({ distanciaPc: 4.8481e-6, portas: [] })).escala).toBe('real');
    expect(estadoDoSelo(com({ distanciaPc: 0.5, portas: [] })).escala).toBe('fora');
  });
});
