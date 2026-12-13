// ============================================================
// As FASES do Director — e o inventário PINADO de quem decide por
// fase. Antes da Onda 5 este conhecimento estava espalhado por 28
// cadeias `if` em dois arquivos (director.ts e App.tsx), e a fase
// nova entrava em cada uma por leitura atenta. Aqui ficam o tipo, os
// dois mapas `satisfies Record<Phase, …>` que substituem as cadeias
// que eram só "esta peça monta nesta fase?", e a LISTA dos pontos que
// continuam sendo `if` por terem lógica própria — com o comportamento
// de cada um em 'atlas' declarado, não inferido.
// ============================================================

/**
 * 'atlas' é a fase do modo Atlas navegável (Onda 5): o mesmo Director,
 * outro escritor de câmera, outro HUD. Ela NÃO é uma variação de
 * 'free' — o voo livre é pilotagem em 1ª pessoa, o Atlas é
 * enquadramento privilegiado sobre um alvo.
 */
export type Phase = 'loading' | 'intro' | 'journey' | 'end' | 'free' | 'atlas';

/**
 * QUEM ESCREVE A CÂMERA em cada fase. Até a Onda 5 isto vivia em três
 * lugares que ligavam/desligavam o `enabled` do FreeRoam à mão
 * (`play()`, `enterFreeRoam()`, `placeCamera()`); com a terceira via
 * (o AtlasRig) seriam seis. Agora a posse é do `setPhase`, e este mapa
 * é a única resposta para "quem manda na câmera agora".
 *
 * 'nenhum' não é ausência de câmera: é a câmera PARADA onde o último
 * escritor a deixou — é o que 'end' sempre fez (a viagem congela no
 * último quadro do roteiro) e o que 'loading' faz antes do início.
 */
export type EscritorDeCamera = 'nenhum' | 'viagem' | 'voo' | 'atlas';

export const ESCRITOR_DE_CAMERA = {
  loading: 'nenhum',
  // a intro roda o rig do roteiro em t=0 (deriva lenta contemplativa)
  intro: 'viagem',
  journey: 'viagem',
  end: 'nenhum',
  free: 'voo',
  atlas: 'atlas',
} satisfies Record<Phase, EscritorDeCamera>;

/**
 * ARRASTAR O CANVAS FAZ ALGUMA COISA nesta fase? É a pergunta que o
 * CURSOR responde: até 2026-08-13 o ponteiro sobre a cena era a seta de
 * sempre em TODAS as fases, e nada — nem o cursor, nem uma dica — dizia
 * que dava para arrastar. Quem não tentou, não descobriu.
 *
 * Não é estado novo: são os MESMOS três donos do gesto já escritos no
 * `Director`, lidos de onde eles moram. O voo livre sai do mapa
 * `ESCRITOR_DE_CAMERA` acima (é o `roam.enabled`, `director.ts:915`), o
 * Atlas é a fase inteira (a guarda do `onPausePointerDown`), e a viagem
 * só cede o ponteiro quando está CONGELADA (`pauseLookActive`) — daí o
 * segundo parâmetro. Fora desses três, arrastar não move um pixel, e
 * prometer "agarrar" ali seria mentira: com o filme correndo quem manda
 * na câmera é o roteiro, e o cursor de agarrar convidaria para um gesto
 * que não responde.
 *
 * Mora aqui, e não no `HUD_POR_FASE`, porque não é uma PEÇA do HUD que
 * monta — é uma propriedade da cena; e é função, não campo do mapa,
 * porque depende de `pausada`, que um mapa por fase não sabe.
 */
export function arrastoFazAlgo(fase: Phase, pausada: boolean): boolean {
  if (ESCRITOR_DE_CAMERA[fase] === 'voo') return true;
  if (fase === 'atlas') return true;
  return fase === 'journey' && pausada;
}

/**
 * AS LINHAS DE ÓRBITA DESENHAM nesta fase? — A ÚNICA REGRA POR MODO QUE
 * DECIDE SE UMA CAMADA DESENHA, e ela existe porque ELE a autorizou,
 * nominalmente, uma vez. (A outra regra por fase viva é de outra
 * espécie: a dose de atividade do CORPO do Sol na dramaturgia do filme —
 * assistência declarada no selo, itens 5/86 — que não apaga camada
 * nenhuma.)
 *
 * DE QUE LEI ISTO É EXCEÇÃO. O item 61 (22/08) matou as regras por modo
 * com as palavras dele: *"o modo atlas na minha visao deveria ser o modo
 * único, a viagem na verdade para mim é só uma ferramenta do modo
 * atlas"*. Desde então o desenho do mundo NÃO depende do modo, e as
 * regras que dependiam morreram com lápide — o `claraoDoAtlas` e o
 * `PISO_DO_CLARAO` de `atlasConfig.ts`, o `setGradacao` do bloom em
 * `core/post.ts` —, todas vigiadas por `simbolosProibidos.test.ts` para
 * que não ressuscitem.
 *
 * A AUTORIZAÇÃO. É a decisão 3 do item 77, e são palavras dele de 25/08,
 * depois de VER as linhas dentro do filme (a foto é
 * `capturas/item77-filme-volta-para-casa.png`): *"tirar do filme (aceito
 * recriar a separação entre modos só aí)"*. O parêntese É a permissão, e
 * o "só aí" é o tamanho dela.
 *
 * O ESCOPO É ESTE MAPA E MAIS NADA: a camada `noorbitas`, e só ela.
 * Ninguém o estende para brilho, lente, nomes, bloom ou qualquer outra
 * camada — quem tentar está inventando permissão que ele não deu. E a
 * estreiteza não é promessa de comentário: `fases.test.ts` varre a
 * árvore e reprova qualquer consumidor deste mapa que não seja a camada
 * das órbitas.
 *
 * A GAVETA CONTINUA MANDANDO onde sempre mandou. Este mapa não substitui
 * o `noorbitas`: multiplica-se com ele, dentro de `Orbitas.update`. No
 * Atlas e no voo livre a camada é o que a gaveta disser; no filme ela
 * está fora, com a gaveta aberta ou fechada.
 */
export const LINHAS_DE_ORBITA_POR_FASE = {
  // não há cena montada: nada a desenhar. Declarado em vez de herdado de
  // um `undefined` — é o que o `satisfies` cobra de uma fase nova.
  loading: false,
  // AS TRÊS DO FILME, e são um produto só: a intro é a deriva do roteiro
  // sob a tela de título, 'journey' é o filme correndo e 'end' é ele
  // congelado no último quadro. É deste produto que as linhas saem.
  intro: false,
  journey: false,
  end: false,
  // o voo livre é pilotagem, não filme — ganhou as linhas junto com o
  // Atlas no item 77 e fica com elas
  free: true,
  atlas: true,
} satisfies Record<Phase, boolean>;

/**
 * QUE PEÇAS DO HUD MONTAM em cada fase. Substitui as cadeias do
 * App.tsx que eram só presença — as que têm lógica extra (a dica do
 * pausar-e-olhar depende de `paused`, a linha de rumo depende de haver
 * destino) continuam como condição composta lá, sobre estes campos.
 */
export interface HudDaFase {
  /** tarjas pretas de cinema (top/bottom) */
  letterbox: boolean;
  /** legenda do beat */
  legenda: boolean;
  /** linha de rumo "→ DESTINO · distância viva" */
  rumo: boolean;
  /** distância viva do Sol ("SOL · 40,2 UA") — o instrumento do
   *  afastamento que o dono pediu (item 44: "infelizmente nao tem
   *  medida de distancia para provar isso"). Só no voo livre: o filme
   *  guarda a dramaturgia, o Atlas tem o próprio enquadramento. */
  sol: boolean;
  /** o indicador de fotografia ("LENTE 34° · SOL 412 UA", item 100) —
   *  só no FILME, onde o roteiro varre a lente e nasce a dúvida "é a
   *  câmera andando ou o zoom fechando?" (as Três Marias). No voo
   *  livre e no Atlas a lente é o pino fixo da casa. */
  lente: boolean;
  /** barra de capítulos do FILME (slider de scrub) */
  progresso: boolean;
  /** barra de controles — é ela que hospeda o ⚙ Ajustes */
  controles: boolean;
  /**
   * A FICHA DO OBJETO (item 74) — o painel do corpo selecionado. O "em
   * quadro" é o CABEÇALHO dela: nome, classe e os dois gestos da escada.
   *
   * Só no Atlas, e o motivo é de dramaturgia. Na coda do filme a Terra e a
   * Lua estão em quadro por ROTEIRO, não por seleção: quem responde "o que
   * é isso?" ali é a legenda do beat, e a porta para o resto é o "Entrar no
   * Atlas" do pausar-e-olhar — que já leva o `jd` do filme junto.
   */
  ficha: boolean;
  /**
   * gaveta de camadas — as da casa em três famílias, config único.
   * Em TODA fase que tem barra de controles desde o item 61 (22/08): ela
   * é a única porta das camadas, e uma porta que só existisse no Atlas
   * deixaria o filme sem elas. Mesma peça, mesmo estado, mesma URL.
   */
  gaveta: boolean;
  /** selo de honestidade: ESCALA e BRILHO, e as duas são controles */
  selo: boolean;
  /** máquina do tempo: instante do céu, sentido, taxa, AO VIVO (F4/D2) */
  tempo: boolean;
  /**
   * paleta de busca sobre as 1.726 nomeadas (F3/D4). Nas DUAS fases em
   * que existe alvo para escolher, e o verbo muda com a fase: no Atlas
   * a escolha ENQUADRA, no voo livre ela VOA. No filme não monta — lá
   * quem manda na câmera é o roteiro, e uma busca sem destino possível
   * seria um controle que não faz nada.
   */
  busca: boolean;
  /** ⏸ Pausar · velocidade · Ir à galáxia · Voo livre */
  botoesDaViagem: boolean;
  /** ↻ Reviver */
  botaoReviver: boolean;
  /**
   * ↩ Voltar ao filme — a saída do Atlas para a viagem GUARDADA. Só
   * monta quando há filme atrás (`momentoGuardado !== null`): sem ele o
   * botão devolvia a TELA DE TÍTULO, que era o Atlas confessando ser o
   * modo secundário.
   */
  botaoPartir: boolean;
  /**
   * ▶ Ver o filme · ↗ Voo livre — as duas FERRAMENTAS do Atlas (item 61,
   * 23/08). Palavras do dono em 22/08: *"o modo atlas na minha visão
   * deveria ser o modo único, a viagem na verdade para mim é só uma
   * ferramenta do modo atlas"*. Até aqui a barra do Atlas só tinha a
   * saída; agora a viagem e o voo livre são coisas que se PEDEM de
   * dentro dele, e o Atlas deixa de ser um lugar de onde só se sai.
   */
  saidasDoAtlas: boolean;
  /** dica de teclas do voo livre */
  dicaDeVoo: boolean;
  /** tela de título / tela final */
  veuDeTitulo: boolean;
}

export const HUD_POR_FASE = {
  loading: {
    sol: false,
    lente: false,
    letterbox: false,
    legenda: false,
    rumo: false,
    progresso: false,
    controles: false,
    ficha: false,
    gaveta: false,
    selo: false,
    tempo: false,
    busca: false,
    botoesDaViagem: false,
    botaoReviver: false,
    botaoPartir: false,
    saidasDoAtlas: false,
    dicaDeVoo: false,
    veuDeTitulo: false,
  },
  intro: {
    sol: false,
    lente: false,
    // SEM TARJA (12/12): a tela de escolha deixou o topo do véu
    // transparente (dd26cb08) e a tarja de cima virou uma faixa preta
    // cortando o Sol na mesa; a de baixo sumia sob o degradê. A tarja é
    // do filme — entra nos 2,2 s de sempre quando ele começa.
    letterbox: false,
    legenda: false,
    rumo: false,
    progresso: false,
    controles: false,
    ficha: false,
    gaveta: false,
    selo: false,
    tempo: false,
    busca: false,
    botoesDaViagem: false,
    botaoReviver: false,
    botaoPartir: false,
    saidasDoAtlas: false,
    dicaDeVoo: false,
    veuDeTitulo: true,
  },
  journey: {
    sol: false,
    lente: true,
    letterbox: true,
    legenda: true,
    rumo: true,
    progresso: true,
    controles: true,
    ficha: false,
    gaveta: true,
    selo: false,
    tempo: false,
    busca: false,
    botoesDaViagem: true,
    botaoReviver: false,
    botaoPartir: false,
    saidasDoAtlas: false,
    dicaDeVoo: false,
    veuDeTitulo: false,
  },
  end: {
    sol: false,
    lente: false,
    letterbox: true,
    legenda: false,
    rumo: false,
    progresso: true,
    controles: false,
    ficha: false,
    gaveta: false,
    selo: false,
    tempo: false,
    busca: false,
    botoesDaViagem: false,
    botaoReviver: false,
    botaoPartir: false,
    saidasDoAtlas: false,
    dicaDeVoo: false,
    veuDeTitulo: true,
  },
  free: {
    sol: true,
    lente: false,
    letterbox: true,
    legenda: false,
    rumo: false,
    progresso: false,
    controles: true,
    ficha: false,
    gaveta: true,
    selo: false,
    tempo: false,
    busca: true,
    botoesDaViagem: false,
    botaoReviver: true,
    botaoPartir: false,
    saidasDoAtlas: false,
    dicaDeVoo: true,
    veuDeTitulo: false,
  },
  // O HUD do Atlas nasce MÍNIMO de propósito: barra de controles (que
  // é a porta dos Ajustes — sem ela a F5/F6 chegariam sem acesso) e a
  // saída. A ficha do objeto, a gaveta de camadas e o selo de honestidade
  // são da F2; a máquina do tempo é da F4; a barra de progresso NUNCA
  // entra (é o slider de capítulos do filme, e daria scrub do filme
  // dentro do Atlas — e o tempo do Atlas é OUTRO tempo: o do céu).
  atlas: {
    sol: false,
    lente: false,
    // SEM TARJA (Lote 4, PLAN-UI.md §0, 07/09): "tarjas de cinema saem do
    // Atlas; ficam no filme" — decisão do dono de 07/09. A tarja é a
    // moldura da NARRATIVA (jornada, abertura, encerramento); o Atlas é
    // instrumento, não cena dirigida. `LETTERBOX_FRACAO` sai do ramo de
    // mesa de `retanguloUtilDoAtlas` (o Atlas nunca teve tarja no
    // telefone, desde 24/08) — as duas metades andam juntas, como sempre
    // nesta casa: pintar sem descontar (ou o contrário) recuaria a câmera
    // por uma faixa que já não existe. As duas `<div className="letterbox">`
    // continuam no DOM (fatia 2, `App.tsx`) — `height: 0` sem a classe
    // `.on`, a mesma transição de 2,2 s que já existia: se a tarja estava
    // animando na travessia do filme para o Atlas, ela termina de
    // recolher já dentro dele, em vez de sumir num corte seco.
    letterbox: false,
    legenda: false,
    rumo: false,
    progresso: false,
    controles: true,
    ficha: true,
    gaveta: true,
    selo: true,
    tempo: true,
    busca: true,
    botoesDaViagem: false,
    botaoReviver: false,
    botaoPartir: true,
    saidasDoAtlas: true,
    dicaDeVoo: false,
    veuDeTitulo: false,
  },
} satisfies Record<Phase, HudDaFase>;

/**
 * OS 28 PONTOS QUE DECIDEM POR FASE, medidos no código em 2026-08-11
 * (15 no `director.ts`, 13 no `App.tsx`), com o comportamento de cada
 * um em 'atlas' DECLARADO. Os marcados [mapa] deixaram de ser cadeia
 * `if` e passaram a ler `HUD_POR_FASE`/`ESCRITOR_DE_CAMERA` acima.
 *
 * director.ts
 *  1. `captura.andando` — viagem correndo .............. não vale no Atlas;
 *     em troca o Atlas tem termo PRÓPRIO (véu de entrada/saída em curso).
 *  2. `captura.andando` — câmera do voo livre .......... não vale no Atlas.
 *  3. `captura.pronto` — `fase !== 'loading'` .......... 'atlas' É fase
 *     capturável: o gate da F1 exige captura em 'atlas' por `via=sinal`.
 *  4. `togglePause` — só em 'journey' .................. no-op no Atlas
 *     (a viagem não corre lá; o estado dela fica guardado no portal).
 *  5. `pauseLookActive` — 'journey' + congelada ........ falso no Atlas;
 *     o ponteiro no Atlas é do AtlasRig (mesmos listeners, outro dono).
 *  6. `tryVisit` — só em 'free' ........................ passa a valer em
 *     'atlas': o clique num nome FOCA pelo AtlasRig (fundação da F3).
 *  7. `seekFraction` — retoma a partir de 'end' ........ inalcançável no
 *     Atlas (a barra de progresso não monta lá).
 *  8. `skipChapter` — só em 'journey' .................. no-op no Atlas.
 *  9. `tick` — ramo da viagem .......................... não.
 * 10. `tick` — ramo do voo livre ....................... não.
 * 11. `tick` — ramo da intro ........................... não; o Atlas
 *     ganha ramo próprio, que escreve a câmera pelo AtlasRig.
 * 12. `tick` — ambiente local (nebulosa/faixa) por posição ............ não;
 *     desde 24/09 `env` é sempre a posição da câmera, em toda fase — a
 *     mesma conta que o Atlas e o voo livre sempre usaram. Existiu uma
 *     trava aqui (`leftDisk`, 23/08–24/09) que desligava o ambiente uma
 *     vez a câmera fora do disco; o dono viu a galáxia de dentro (gás,
 *     faixa e nuvens) sumir na volta para casa no fim do filme e ela foi
 *     removida.
 * 13. `tick` — rótulos em 'journey' ou 'free' .......... ganha 'atlas'.
 * 14. `tick` — ramo editorial de rótulos da viagem ..... não; o Atlas usa
 *     o ramo do voo livre (7 rótulos, sem filtro de centro).
 * 15. `tick` — limpar rótulos fora de 'journey' ........ não limpa em
 *     'atlas' (ele está no ramo 13).
 *
 * App.tsx
 * 16. `loaderState` — 'loading' ....................... 'atlas' é 'done'.
 * 17. `urlComMomento` — 'journey' ou 'end' ............ o Atlas carrega
 *     `atlas=1` (e o `t=` do momento guardado, quando existe).
 * 18. `inJourney` .................................... falso.
 * 19. `showVeil` — 'intro' ou 'end' (+ modo do véu) ... falso. [mapa]
 * 20. letterbox — `fase !== 'loading'` ............... ligado. [mapa]
 * 21. `Caption` ...................................... não monta. [mapa]
 * 22. linha de rumo .................................. não monta. [mapa]
 * 23. `ProgressBar` .................................. não monta. [mapa]
 * 24. dica do voo livre .............................. não monta. [mapa]
 * 25. dica do pausar-e-olhar ......................... não monta.
 * 26. barra de controles ............................. MONTA — é a porta
 *     dos Ajustes na fase nova. [mapa]
 * 27. botão ↻ Reviver ................................ não monta. [mapa]
 * 28. botões da viagem ............................... não; em lugar
 *     deles, as DUAS ferramentas (`saidasDoAtlas`: ▶ Ver o filme e
 *     ↗ Voo livre) e o ↩ Voltar ao filme, que só monta com filme
 *     guardado (item 61, 23/08). [mapa]
 *
 * world/orbitas.ts
 * 29. as LINHAS DE ÓRBITA desenham? ................... DESENHAM no
 *     Atlas — é a única decisão desta lista que toca a CENA e não o HUD,
 *     e a única regra por modo que apaga uma camada. Ela é exceção autorizada
 *     por ele (item 77, decisão 3, 25/08); a doutrina inteira está no
 *     `LINHAS_DE_ORBITA_POR_FASE`, acima. [mapa]
 */
