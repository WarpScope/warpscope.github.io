// ============================================================
// App — canvas WebGL + HUD cinematográfico sobre a simulação.
// ============================================================
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import type { EstadoDaBussola } from './three/cinematic/atlasRig';
import { FILME_PADRAO, filmeDe } from './three/cinematic/filme';
import { Director, LOAD_STAGES } from './three/director';
import type {
  EstadoDaEscada,
  EstadoDaQualidade,
  LoadStage,
  Phase,
} from './three/director';
import type { NamedStar } from './three/config';
import { cartografiaMedida } from './three/cartography/galacticAssets';
import type { EstadoDaPoeira } from './three/selo';
import { HUD_POR_FASE, arrastoFazAlgo } from './three/fases';
import { PRESETS, TIER_DE_PRODUTO, enderecoDoRecomeco } from './three/core/engine';
import { LABORATORIO_PADRAO } from './three/world/laboratorioDaGalaxia';
import { temVistaDosAneis } from './three/world/pontoDoAnel';
import { LabelCanvas } from './components/LabelCanvas';
import { sondarGl } from './lib/glProbe';
import { t } from './lib/idioma';
import { useIdioma } from './hooks/useIdioma';
import { useSomDoFilme } from './hooks/useSomDoFilme';
import { TitleVeil, Caption, ProgressBar } from './components/Hud';
import { AvisoDoSom } from './components/AvisoDoSom';
import { DicaDoVooNoToque, VelocidadeDoVoo } from './components/VelocidadeDoVoo';
import { TelaDeCarga } from './components/telaDeCarga/TelaDeCarga';
import { BarraOuAlcas } from './components/BarraOuAlcas';
import {
  Bussola,
  GavetaDeCamadas,
  GavetaDoTempo,
  Selo,
  Relogio,
} from './components/HudDoAtlas';
import type { AcoesDoRelogio } from './components/HudDoAtlas';
import type { EstadoDoTempo } from './three/tempoDoAtlas';
import type { CameraDaFicha } from './lib/atlas/ficha';
import { PaletaDeBusca } from './components/PaletaDeBusca';
import { FichaDoObjeto } from './components/FichaDoObjeto';
import { construirIndice } from './lib/buscaEstrelas';
import { chaveDoAlvo, corpoDoAlvo } from './lib/alvoEmFoco';
import { chegadaDaEntrada } from './lib/destinosDaBusca';
import { ENTRADA_NA_TERRA, entradaPedida, lerChegada, partidaTocaOFilme, solDaChegada } from './three/director/abertura';
import {
  Convite,
} from './components/Spotlight';
import {
  conviteDoAtlasSome,
  PASSOS_DO_CONVITE_DO_ATLAS,
  PASSOS_DO_CONVITE_DO_ATLAS_TOQUE,
  type GestosDoAtlas,
} from './components/passosDoConvite';
import { Ajustes } from './components/Ajustes';
import { Creditos } from './components/Creditos';
import { Protecao } from './components/Protecao';
import { gravarPreferencia, lerPreferencias } from './lib/preferencias';
import { LUGARES_DO_FILME } from './lib/lugaresDoFilme';
import { sondaPorId } from './lib/sondas';
import { cometaPorId } from './lib/cometas';
import { exoplanetaPorId } from './lib/exoplanetas';
import { useDirector, escolherAlvo, sairParaOVoo, voltarAoLugar, LUGARES_DA_BUSCA } from './hooks/useDirector';
import { useAtalhos } from './hooks/useAtalhos';
import { useChromeDoFilme } from './hooks/useChromeDoFilme';
import { useEspelhoDaUrl } from './hooks/useEspelhoDaUrl';
import { useHistorico } from './hooks/useHistorico';
import { useGavetas, semMovimento } from './hooks/useGavetas';
import type { Gaveta } from './hooks/useGavetas';
import { useCelular } from './hooks/useCelular';
import { useRealce } from './hooks/useRealce';
import { ehTextoGrande, escalaDaUi } from './lib/uiScale';
// C6 (docs/PLANO-MOTION-UI.md §7/§12.5) — só a função pura de leitura
// do deslocamento inicial, a duração e o relógio que assenta com as
// gavetas; o resto do módulo mora inteiro em three/core/contornoDaUi.ts.
import { DURACAO_DO_HALO_MS, deslocamentoInicialDoTransform } from './three/core/contornoDaUi';
import { relogio } from './hooks/movimentoDaGaveta';
// O HUD em 9 fatias contíguas — a ORDEM destes imports é a cascata do
// antigo hud.css e não pode se reordenar (empates de especificidade,
// @media e .shot-mode dependem dela).
import './hud/01-base.css';
import './hud/02-filme.css';
import './hud/03-controles.css';
import './hud/04-atlas.css';
import './hud/05-loading.css';
import './hud/06-responsivo.css';
import './hud/07-foto.css';
import './hud/08-ajustes.css';
import './hud/dica.css';
import './hud/09-celular.css';

/** quanto o convite do Atlas fica na tela sem gesto nenhum */
const CONVITE_DO_ATLAS_MS = 30_000;
/** quanto a linha dos gestos da chegada pela Terra fica sem gesto nenhum */
const DICA_DA_CHEGADA_MS = 8_000;
/** quanto a pista do próximo passo (Buscar · Filmes) fica depois do primeiro gesto */
const PISTA_DA_CHEGADA_MS = 6_000;

/**
 * O QUE OS RÓTULOS CONTORNAM — a lista de peças de HUD cujo retângulo o
 * App MEDE e entrega ao `LabelCanvas`.
 *
 * Os diálogos entraram em 2026-08-14; o HUD FIXO entrou em 2026-08-20
 * (item 56), e o que faltava era exatamente isto: uma lista de um item
 * só. O canvas dos rótulos desviava dos `[data-dialogo]` e de mais nada,
 * e cedia o resto do quadro a DUAS FRAÇÕES de tela escritas à mão (a
 * faixa de baixo e o canto dos controles, em `LabelCanvas`). Numa tela
 * de mesa a fração cobre o HUD e ninguém vê; a 375 px o rodapé do Atlas
 * ocupa um terço da altura — começa em ~0,61 da tela, a fração só corta
 * a partir de 0,76 — e o encontro é certo: "E IND · 11,9 anos-luz"
 * escrito atravessado na data do céu.
 *
 * SÃO AS PEÇAS QUE MUDAM DE TAMANHO OU DE ARRANJO, que é onde fração de
 * tela sempre erra:
 *  - `.controls-bar > *` — os CONTROLES, e não a caixa deles. A barra
 *    tem `flex-wrap` com `justify-content: flex-end`, então quando ela
 *    quebra em duas linhas a última fica encostada à direita e a caixa
 *    passa a declarar um vão vazio à esquerda que ninguém ocupa: medido
 *    em 800×600, reservar a CAIXA apagava "ALDHANAB · B8III · 183
 *    anos-luz" a 290 px do botão mais próximo. Reservar o que tem tinta
 *    não apaga nada por engano.
 *  - `.atlas-rodape` empilha três blocos numa coluna só abaixo de 761 px;
 *  - `.atlas-selo` é `fixed` no canto de mesa e volta ao FLUXO na tela
 *    estreita — os dois arranjos com a mesma lei, e de quebra o rótulo
 *    para de nascer atrás do selo também na tela de mesa; desde o item
 *    61 ele é UMA linha fechada, e a gaveta que sobe dele reserva o
 *    próprio retângulo enquanto está aberta;
 *  - `.filme-rodape` cresce com a legenda do beat e com a dica do
 *    pausar-e-olhar.
 * A linha de rumo, a distância do Sol e a barra de progresso ficam de
 * FORA porque são réguas de uma linha coladas na borda de baixo, dentro
 * da margem que o `LabelCanvas` já guarda em qualquer arranjo.
 */
const AREAS_RESERVADAS = [
  // O CONTRATO É O DO `dialogFocus` (D7), o mesmo que o juiz de a11y
  // varre: todo diálogo da casa se declara com `data-dialogo`, então um
  // diálogo novo passa a afastar os rótulos no dia em que nascer.
  ':scope > [data-dialogo]',
  // AS TARJAS (item 73, 22/08). Elas são tinta PRETA OPACA por cima do
  // canvas dos rótulos (`z-index: 30` contra 25), então um nome escrito
  // ali não existe para quem olha — e desde que o rótulo ganhou cinco
  // lugares por âncora ele passou a alcançá-las: medido, um traço
  // saindo de uma âncora a 150 px do topo com o nome escondido debaixo
  // da tarja. Quando a tarja está recolhida (`height: 0`) o retângulo
  // não tem altura e não reserva nada.
  '.letterbox',
  '.controls-bar > *',
  // O CARTÃO DE TRANSPORTE DO FILME saiu de dentro da barra (09/09: no
  // celular a barra rola de lado com esmaecimento nas bordas, e o cartão,
  // pintado como parte dela, sumia) — como irmão, precisa da própria
  // linha para seguir afastando os rótulos.
  '.filme-transporte',
  '.filme-mais',
  // A FICHA DO OBJETO não precisa de linha própria (item 74): ela é um
  // diálogo de verdade, então o `[data-dialogo]` lá em cima já a alcança —
  // que é exatamente o que aquele seletor promete ("diálogo novo passa a
  // afastar os rótulos no dia em que nascer").
  // A MARCA + A LINHA DE CONTEXTO voltaram no Lote 4 (07/09, item 2),
  // agora como `.atlas-topo-esquerda` — um `fixed` PRÓPRIO fora de
  // `.controls-bar` (04-atlas.css), então o seletor da barra acima não a
  // alcança sozinho. Sem esta linha os nomes de estrela nasciam por cima
  // da marca "WarpScope" e do breadcrumb, no canto oposto da barra.
  '.atlas-topo-esquerda',
  // A RÉGUA DE ABAS (Lote 4½): outro `fixed` PRÓPRIO fora de
  // `.controls-bar`, pelas mesmas duas razões da marca + contexto
  // acima — o seletor da barra não a alcança sozinha, e sem esta linha
  // os nomes de estrela nasciam por baixo das abas na borda direita.
  '.atlas-regua',
  '.atlas-rodape',
  '.atlas-selo',
  // A FILEIRA DE ALÇAS (item 62): só existe no Atlas em telefone, e ali
  // ela é a peça mais baixa do HUD — um rótulo escrito atrás dela é um
  // nome que ninguém lê. Fora do telefone o seletor não casa com nada e
  // não reserva nada.
  '.atlas-alcas',
  // A GAVETA DO SELO (item 61, 22/08) entra por conta própria: ela é
  // `absolute` e SOBE da linha fechada, então o retângulo dela não está
  // dentro do `.atlas-selo` acima. Enquanto está aberta é um cartão
  // opaco sobre a cena, e um nome escrito por baixo dele não existe para
  // quem olha — a mesma razão das tarjas. Fechada, o seletor não casa
  // com nada e não reserva nada.
  '.atlas-selo-detalhe',
  // O PAINEL DO RELÓGIO (A3, rodada 3) pela mesma razão: `.relogio-extras`
  // é `absolute` e SOBE do rodapé, com a velocidade aberta ou o cartão
  // "Voltar ao presente". Fechado e ao vivo tem altura 0 e não reserva.
  // O escopo do rodapé é de propósito: na folha do telefone o relógio se
  // move por animação e já mora dentro do `[data-dialogo]` reservado.
  '.atlas-rodape .relogio-extras',
  // A BÚSSOLA (item 102): botão redondo preso na borda direita, à meia
  // altura — bem no meio da faixa em que os rótulos de estrela vivem.
  // Apagada ela tem `visibility: hidden` e retângulo de largura cheia,
  // então reservaria espaço à toa; o `.acesa` é o que a faz reservar
  // só quando está lá para ser vista.
  '.atlas-bussola.acesa',
  '.filme-rodape',
].join(', ');

/**
 * A CAIXA DE REPOUSO DE UM NÓ — como `getBoundingClientRect`, mas SEM o
 * transform que o movimento das gavetas escreve durante a entrada, a
 * saída ou o arrasto (`useGavetas.ts`/`movimentoDaGaveta.ts`, C1 do
 * plano de motion: a superfície virou uma animação WAAPI, e o
 * transform dela muda a CADA quadro). `offsetLeft`/`offsetTop` são
 * medidas de LAYOUT — um transform nunca as muda, só o que a tela
 * pinta — e somá-las até a RAIZ DO HUD dá a mesma origem que
 * `getBoundingClientRect` daria em repouso, porque `.hud-root` fica
 * exatamente na origem da janela (`position: fixed; inset: 0`,
 * `01-base.css`).
 * `null` quando o nó não é descendente de `raiz` (ou está
 * `display: none`, sem `offsetParent`) — a mesma guarda de "caixa
 * vazia não reserva nada" que o filtro em `medir` já aplicava.
 */
const caixaDeRepouso = (no: HTMLElement, raiz: HTMLElement): DOMRect | null => {
  let esquerda = 0;
  let topo = 0;
  let atual: HTMLElement | null = no;
  while (atual && atual !== raiz) {
    esquerda += atual.offsetLeft;
    topo += atual.offsetTop;
    atual = atual.offsetParent as HTMLElement | null;
  }
  if (!atual) return null;
  return new DOMRect(esquerda, topo, no.offsetWidth, no.offsetHeight);
};

/**
 * A TELA É DE TOQUE? — `pointer: coarse`, lido num lugar só. Ele é
 * CAPACIDADE e não largura: quem decide GEOMETRIA é
 * `LARGURA_DO_CELULAR_PX` (o `useCelular`), e a casa reservou o `coarse`
 * para CONTEÚDO — quais gestos a dica nomeia e se o convite abre. Fora
 * do componente porque não tem estado e é chamado de dois lugares.
 */
const telaDeToque = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

/**
 * O TETO DA FOLHA COMPACTA (PLAN-UI.md §3.5/§6, item 225) — 10rem
 * (160 px em `ui = 1`, o mesmo `--ficha-compacta-altura` de
 * `09-celular.css`; eram 8,5rem até a primeira leva do relatório de UI,
 * 09/09, quando a compacta ganhou a linha "rótulo · valor" e os dois
 * botões deixaram de caber — os dois números mudam SEMPRE juntos). A folha COMPACTA em si ainda não existe: hoje há uma
 * folha SÓ, que cresce com a seção aberta até `--teto-dialogo-tela`
 * (48svh). Até o Lote 5 chegar, é este teto que limita a RESERVA DA
 * CÂMERA no celular — sem ele, abrir uma seção dentro da ficha
 * empurraria o alvo para cima a cada clique, e a régua do item 8 do
 * PLAN-UI ("selecionar um alvo não… provoca salto de câmera") proíbe
 * isso. `16` é o `font-size` de fábrica do navegador — a raiz declara
 * `calc(100% * var(--ui))` (`uiScale.ts`), então `rem` em px é sempre
 * `16 × escalaDaUi()` enquanto o visitante não usa o zoom do próprio
 * navegador por cima.
 */
const TETO_DA_FOLHA_COMPACTA_REM = 10;

export default function App() {
  // A LÍNGUA COMO DEPENDÊNCIA DE RENDER (item 130): as dicas de gesto e
  // o rótulo do canvas moram neste componente, e sem esta assinatura a
  // troca no painel de Ajustes deixaria as duas na língua anterior.
  useIdioma();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelCanvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const directorRef = useRef<Director | null>(null);
  /** o pintor dos nomes das estrelas — o HUD lhe diz onde NÃO desenhar */
  const labelsRef = useRef<LabelCanvas | null>(null);
  /** C6 — a última `montada` vista, só para o halo de contorno saber se
   *  a gaveta atual nasceu DO NADA (ver o efeito perto de `useGavetas`). */
  const montadaAnteriorRef = useRef<Gaveta | null>(null);

  const [phase, setPhase] = useState<Phase>('loading');
  const [caption, setCaption] = useState<{ idx: number; text: string; sub?: string }>({
    idx: -1,
    text: '',
  });
  const [ticks, setTicks] = useState<{ t: number; text: string; plano: number }[]>([]);
  /** o filme em cartaz — o que o `play()` sem id toca; muda com a escolha da
   *  capa, do "Mais" e do Atlas, e é o que o HUD relê quando ele troca */
  const [filme, setFilme] = useState(FILME_PADRAO);
  const [dest, setDest] = useState('');
  const [sol, setSol] = useState('');
  /** o indicador de fotografia do filme ("LENTE 34° · SOL 412 UA",
   *  item 100); vazio = escondido */
  const lenteRef = useRef<HTMLDivElement>(null);
  /** a luz do roteiro está no ar (k > 0)? — chega só na virada, e é o
   *  que monta o selo dentro do filme */
  const [luzDoRoteiroNoAr, setLuzDoRoteiroNoAr] = useState(false);
  // o filme espera a primeira cena chegar, com a cortina própria baixada
  const [aberturaPorVir, setAberturaPorVir] = useState(false);
  /**
   * ONDE A CÂMERA ESTÁ E EM QUE INSTANTE (`CameraDaFicha`) — só no Atlas, a
   * 4 Hz e só quando ela ou o relógio anda (item 74, parte B). A ficha do objeto a usa
   * para dizer quanto do disco está iluminado visto DAQUI, ao lado do
   * "visto da Terra". `null` fora do Atlas, e aí a linha some.
   */
  const [camera, setCamera] = useState<CameraDaFicha | null>(null);
  // A semente é o padrão de produto e nada mais: quem publica a verdade
  // é o Director, no fim do construtor (`publicarQualidade`).
  const [quality, setQuality] = useState<EstadoDaQualidade>({
    escolha: TIER_DE_PRODUTO,
    tier: TIER_DE_PRODUTO,
    medicao: null,
    // sem escolha nos três controles da gaveta Avançado: quem manda é o
    // preset (item 145)
    amostras: null,
    nebulosa: null,
    escala: null,
    gas: null,
    terra: null,
    // o relevo da Terra não é do preset: o medido é o padrão (item 232)
    relevo: 'real',
    // os ladrilhos não têm "do preset" no menu: a semente é o que o preset pede
    ladrilhos: PRESETS[TIER_DE_PRODUTO].ladrilhos,
    // a nuvem com volume e o ar tabelado: idem aos ladrilhos
    nuvensComVolume: PRESETS[TIER_DE_PRODUTO].nuvensComVolume,
    arTabelado: PRESETS[TIER_DE_PRODUTO].arTabelado,
    particulas: null,
    poeira: null,
    // a cadeia do preset até o Director publicar quem de fato desenha
    galaxia: null,
    galaxiaViva: PRESETS[TIER_DE_PRODUTO].galaxia,
    galaxiaQueda: null,
    laboratorio: LABORATORIO_PADRAO,
    galaxiaReassando: false,
    lenteDaEntrada: null,
  });
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  // Sonda de GL na PRIMEIRA renderização (Onda 1d/1e): o construtor do
  // Engine cria o WebGLRenderer sincronamente e o three LANÇA quando não
  // há contexto — uma exceção síncrona que o .catch() do init() nunca
  // pegava. Sondar antes deixa o véu mostrar a falha com retry em vez de
  // tela preta muda. A sonda é memoizada: o Engine reusa este veredito.
  // ...e o véu DIZ QUAL DOS DOIS é o problema (auditoria 2026-08-12): a
  // sonda aceitava WebGL1 como suportado e o navegador que só tem o 1
  // caía no catch da criação do renderer, com a mensagem em inglês do
  // three. "Sem WebGL utilizável" manda quem TEM WebGL procurar no lugar
  // errado — a Viagem exige o 2 (three 0.185 não fala mais o 1).
  const [loadError, setLoadError] = useState(() => {
    const gl = sondarGl();
    if (gl.webgl2) return '';
    return t(gl.suportado ? 'hud.semWebgl2' : 'hud.semWebgl');
  });
  /** a falha foi a placa desistindo (contexto WebGL perdido): o retry desce um degrau */
  const [contextoPerdido, setContextoPerdido] = useState(false);
  const [pularOpcional, setPularOpcional] = useState<(() => void) | null>(null);
  const [loadStage, setLoadStage] = useState<LoadStage>(LOAD_STAGES[0]);
  /**
   * A TELA DE CARGA: `no-ar` do boot até perto do fim do desfecho (a
   * abertura fica escondida atrás dela e o motor parado), `aquecendo` no
   * último segundo do desfecho e na espera dele pintar (o motor volta a
   * desenhar, por baixo da cena; a abertura segue escondida), `saindo`
   * na fusão em que a cena apaga e a abertura entra junto, `fora`
   * desmontada. Quem anda os passos é ela (`aoSair`), porque é ela quem
   * sabe onde está o desfecho que está desenhando (`TelaDeCarga.tsx`).
   */
  const [carga, setCarga] = useState<'no-ar' | 'aquecendo' | 'saindo' | 'fora'>('no-ar');
  /**
   * `?cart=off` — a cartografia procedural POR ESCOLHA. Lida uma vez,
   * como o tier do boot: é porta de alocação e não troca ao vivo. Quem a
   * consome é só o selo, para não chamar de falha da rede o que o
   * visitante pediu (conferido no navegador em 22/08: os mapas
   * bloqueados e o `?cart=off` imprimiam a MESMA frase).
   */
  const [cartografiaDesligada] = useState(
    () => new URLSearchParams(window.location.search).get('cart') === 'off'
  );
  /**
   * A PROCEDÊNCIA REAL da poeira medida do Gaia perto do Sol (revisão
   * independente, 27/09) — publicada pelo Director (`estadoDaPoeira`,
   * mesmo mecanismo de `onQuality`), não lida da URL aqui: o pedido, a
   * carga e o que a Nebula de fato desenha só o Director sabe cruzar.
   * Só o selo a consome (`Selo`, via `legendaDaProcedencia`).
   */
  const [estadoDaPoeira, setEstadoDaPoeira] = useState<EstadoDaPoeira>({
    situacao: 'desligada',
    fonte: null,
  });
  /** o catálogo de estrelas jovens adiado (a entrada na Terra) ainda a caminho — publicado pelo Director */
  const [catalogoJovemACaminho, setCatalogoJovemACaminho] = useState(false);
  /**
   * AS 1.726 NOMEADAS, publicadas pelo Director quando o `init` termina
   * — a paleta da busca monta o índice sobre elas (F3). Estado e não
   * leitura direta: o índice é `useMemo` e precisa de um render para
   * nascer, e este é o render.
   */
  const [nomeadas, setNomeadas] = useState<readonly NamedStar[]>([]);
  /**
   * O CONVITE DE BOAS-VINDAS, e ele agora é DOIS (item 73, 22/08): o do
   * voo livre e o do Atlas, cada um com os seus gestos e a sua chave de
   * storage. Um estado só, com o `onde` dentro, porque os dois nunca
   * podem estar na tela ao mesmo tempo — o visitante está numa fase de
   * cada vez, e dois overlays sobre o mesmo furo seriam dois véus.
   */
  const [convite, setConvite] = useState<{ onde: 'voo' | 'atlas'; passo: number } | null>(
    null
  );
  /** os Créditos abertos pelo "♥ Apoiar" (já no apoio) ou pelo "Créditos" (do topo) */
  const [creditosNoApoio, setCreditosNoApoio] = useState(false);
  /** o ponteiro está capturado AGORA? (F5 — o opt-in do voo livre) */
  const [capturado, setCapturado] = useState(false);
  /** o navegador negou a captura vezes demais e ela parou de se oferecer */
  const [capturaNegada, setCapturaNegada] = useState(false);
  /** o DEGRAU da escada (F2b/D7) — decide os botões do cabeçalho da ficha
   *  e o `?ver=corpo` do link; traz o NOME do que está em quadro (`nome`,
   *  null no enquadramento de abertura) */
  /** o eco do interruptor da ficha — o VALOR mora no corpo (Director);
   *  isto só existe para a ficha rerenderizar ao clicar */
  const [, setRelevoDaCor] = useState(false);
  const [escada, setEscada] = useState<EstadoDaEscada>({
    degrau: 'sistema',
    podeAproximar: false,
    alvo: null,
    nome: null,
  });
  /**
   * O MOSTRADOR DA MÁQUINA DO TEMPO (F4). Estado e não leitura direta
   * como a do selo: o relógio do céu anda sozinho, e é a chegada deste
   * evento — no máximo 4 por segundo, uma por segundo ao vivo, nunca por
   * quadro — que faz o HUD redesenhar.
   */
  const [tempo, setTempo] = useState<EstadoDoTempo | null>(null);
  /** os gestos do relógio do Atlas (20/11) — a semântica mora na máquina */
  const acoesDoRelogio: AcoesDoRelogio = {
    onTocar: () => directorRef.current?.tocarOuPausar(),
    onDegrau: (n) => directorRef.current?.escolherDegrau(n),
    onSentido: (s) => directorRef.current?.escolherSentido(s),
    onPresente: () => directorRef.current?.voltarAoPresente(),
    onEpoca: () => directorRef.current?.voltarAEpoca(),
  };
  /**
   * O VISITANTE JÁ ARRASTOU dentro do Atlas (item 73)? Uma vez só por
   * sessão, e só para APAGAR a dica dos gestos: quem girou aprendeu o
   * gesto e não precisa mais da linha, e a linha ocupa altura de rodapé
   * que é distância de câmera. Não volta a acender ao sair e entrar de
   * novo — a lição é do visitante, não da fase.
   */
  const [girouNoAtlas, setGirouNoAtlas] = useState(false);

  /**
   * A BÚSSOLA DO ATLAS ESTÁ ACESA? (item 102) — o horizonte ficou torto
   * o bastante para valer o botão de endireitar. Quem decide é o rig,
   * com histerese, e o fio só entrega a VIRADA: o desvio anda a cada
   * quadro do arrasto, e um `setState` por quadro redesenharia o HUD
   * inteiro a 60 Hz.
   */
  const [bussola, setBussola] = useState<EstadoDaBussola>('apagada');

  /**
   * A JANELA É DE CELULAR? (item 62) — `LARGURA_DO_CELULAR_PX`, lida por
   * `matchMedia` com ouvinte. Vem antes das gavetas porque elas precisam
   * dela: no telefone a folha DESCE antes de sumir, e na mesa não há o
   * que descer.
   */
  const celular = useCelular();
  const [maisAberto, setMaisAberto] = useState(false);
  const [faseAnteriorDoMenu, setFaseAnteriorDoMenu] = useState(phase);
  if (phase !== faseAnteriorDoMenu) {
    setFaseAnteriorDoMenu(phase);
    setMaisAberto(false);
  }

  /**
   * A CHEGADA PELA TERRA (`?entrada=terra`, abertura.ts) é QUIETA na
   * primeira estada no Atlas: ficha fechada, sem o convite grande, só a
   * linha dos gestos. `espera` até o Atlas abrir, `atlas` enquanto se está
   * nele; sair do Atlas encerra (a volta pelo "Início" é uma visita comum).
   */
  const [chegadaQuieta, setChegadaQuieta] = useState<'espera' | 'atlas' | null>(() =>
    entradaPedida(window.location.search) ? 'espera' : null
  );
  if (chegadaQuieta === 'espera' && phase === 'atlas') setChegadaQuieta('atlas');
  else if (chegadaQuieta === 'atlas' && phase !== 'atlas') setChegadaQuieta(null);

  // AS CINCO GAVETAS (Ajustes, Camadas, Busca, Ficha, Tempo) — uma aberta por
  // vez, e o mecanismo inteiro mora em `useGavetas`: o enum, os dois gatilhos,
  // a regra "há seleção ⇒ há ficha" (por onde a escada as abre) e a saída de
  // 260 ms da folha do telefone. `montada` é a que está DESENHADA — a aberta,
  // ou a que está descendo.
  const {
    gaveta,
    montada,
    alternarGaveta,
    fecharGaveta,
    fecharGavetaImovel,
    fecharTodas,
    fichaExpandida,
    alternarFichaExpandida,
  } = useGavetas(escada, phase, celular, chegadaQuieta !== null);
  // A LINHA DA CHEGADA: primeiro os gestos; o primeiro arrasto troca a
  // frase, UMA vez, pela pista do próximo passo (Buscar · Filmes), que
  // apaga sozinha. Abrir uma gaveta ou o menu Filmes encerra tudo — quem
  // já achou os painéis não precisa da pista. Apaga por opacidade, sem
  // sair do rodapé, que é altura de câmera; `pistaApagada` guarda a frase
  // da pista enquanto ela esmaece.
  const [dicaDaChegada, setDicaDaChegada] = useState<
    'gestos' | 'apagada' | 'pista' | 'pistaApagada' | 'fim'
  >('gestos');
  if (chegadaQuieta === 'atlas' && (gaveta !== null || maisAberto)) {
    if (dicaDaChegada === 'pista') setDicaDaChegada('pistaApagada');
    else if (dicaDaChegada === 'gestos' || dicaDaChegada === 'apagada') setDicaDaChegada('fim');
  } else if (chegadaQuieta === 'atlas' && girouNoAtlas && (dicaDaChegada === 'gestos' || dicaDaChegada === 'apagada')) {
    setDicaDaChegada('pista');
  }
  // o tempo dela conta da CAPA FORA: o Atlas abre por baixo da capa
  useEffect(() => {
    if (chegadaQuieta !== 'atlas' || carga !== 'fora') return;
    const id = window.setTimeout(
      () => setDicaDaChegada((d) => (d === 'gestos' ? 'apagada' : d)),
      DICA_DA_CHEGADA_MS
    );
    return () => window.clearTimeout(id);
  }, [chegadaQuieta, carga]);
  useEffect(() => {
    if (dicaDaChegada !== 'pista') return;
    const id = window.setTimeout(() => setDicaDaChegada('pistaApagada'), PISTA_DA_CHEGADA_MS);
    return () => window.clearTimeout(id);
  }, [dicaDaChegada]);
  // o sobrevoo da chegada começa com a capa se dissolvendo: o 1º quadro visto já anda
  // — menos para quem já mexeu nesta câmera e recarregou (`d`, `urlDoLugar`)
  useEffect(() => {
    if (chegadaQuieta !== 'atlas' || carga !== 'saindo') return;
    if (!new URLSearchParams(window.location.search).has('d')) directorRef.current?.iniciarSobrevoo();
  }, [chegadaQuieta, carga]);
  // o relógio parado no instante da foto da chegada não é pausa: o rótulo é outro
  const instanteDaFoto =
    chegadaQuieta === 'atlas' &&
    !!tempo &&
    !tempo.aoVivo &&
    tempo.sentido === 0 &&
    Math.abs(tempo.jd - ENTRADA_NA_TERRA.jd) < 1e-5;
  if (phase === 'atlas' && gaveta && maisAberto) setMaisAberto(false);

  // C6 (docs/PLANO-MOTION-UI.md §7/§12.5) — o halo de contorno está
  // ADOTADO e liga por padrão; `?contorno=css` força o lado A, o
  // reflexo CSS (`01-base.css`), que continua rodando igual nos dois
  // casos. Lida uma vez, como as outras portas de URL do boot
  // (`cartografiaDesligada` acima).
  const [haloDeContorno] = useState(
    () => new URLSearchParams(window.location.search).get('contorno') !== 'css'
  );
  /**
   * C6 — O GATILHO: só quando a gaveta nasce DO NADA, `montada` vindo
   * de `null`. Uma TROCA entre painéis ou uma REABERTURA no meio de uma
   * saída nunca zeram `montada` no caminho (`gavetaQueSai`/
   * `tipoDeEntrada`, `useGavetas.ts` — quem sai continua "montada" até
   * desmontar), então a mesma comparação já as exclui.
   * `useLayoutEffect`, e não `useEffect`, PELA MESMA razão do efeito de
   * entrada dentro de `useGavetas.ts`: este hook é chamado DEPOIS de
   * `useGavetas` no corpo do componente, e o React roda os efeitos de
   * camada na ORDEM em que foram declarados — então quando este roda, o
   * `ir()` que inicia a animação de entrada já rodou no MESMO commit, e
   * `no.getAnimations()` já a vê.
   */
  useLayoutEffect(() => {
    const root = rootRef.current;
    const anterior = montadaAnteriorRef.current;
    montadaAnteriorRef.current = montada;
    if (!haloDeContorno) return;
    // A TROCA APAGA O HALO da gaveta anterior: o nó dela sai da página,
    // mas a animação de entrada que o halo acompanha continua correndo
    // fora dela — sem esta linha ele brilharia em volta da ferramenta
    // que já foi, e a remedição de `medir` o poria em volta da nova.
    if (anterior !== null && anterior !== montada) directorRef.current?.apagarContorno();
    if (!root || semMovimento()) return;
    // mesa e celular, e só uma gaveta nascendo do nada (nunca troca/reabertura)
    if (anterior !== null || montada === null) return;
    const no = root.querySelector<HTMLElement>(`[data-dialogo="${montada}"]`);
    const retangulo = no ? caixaDeRepouso(no, root) : null;
    const animacao = no?.getAnimations()[0];
    const effect = animacao?.effect;
    const keyframes = effect instanceof KeyframeEffect ? effect.getKeyframes() : [];
    const transformBruto = keyframes[0]?.transform;
    const director = directorRef.current;
    if (!retangulo || !animacao || typeof transformBruto !== 'string' || !director) return;
    director.acenderContorno({
      retangulo,
      animacao,
      deslocamentoInicial: deslocamentoInicialDoTransform(transformBruto),
      relogio: relogio(DURACAO_DO_HALO_MS),
    });
  }, [montada, haloDeContorno]);
  // C6 — FECHAR APAGA O HALO: a saída mantém `montada` até desmontar, mas a
  // intenção já é outra (§7, regra 3) — o halo não brilha em volta de um
  // painel que está indo embora.
  useEffect(() => {
    if (haloDeContorno && gaveta === null) directorRef.current?.apagarContorno();
  }, [haloDeContorno, gaveta]);

  // O BOOT do Director e os atalhos do teclado moram em hooks próprios
  // (onda da arquitetura, corte 6) — os fios são os mesmos de sempre.
  useDirector({
    canvasRef,
    labelCanvasRef,
    rootRef,
    progressRef,
    directorRef,
    labelsRef,
    setPhase,
    setCaption,
    setLuzDoRoteiro: setLuzDoRoteiroNoAr,
    setAberturaPorVir,
    setTicks,
    setFilme,
    setDest,
    setSol,
    lenteRef,
    setCamera,
    setQuality,
    mostrarOpcional: (pular) => setPularOpcional(() => pular),
    setLoadStage,
    setLoadError,
    contextoPerdido: () => setContextoPerdido(true),
    setNomeadas,
    setEstadoDaPoeira,
    setCatalogoJovemACaminho,
    setTempo,
    setEscada,
    girou: () => setGirouNoAtlas(true),
    orientacao: setBussola,
    fecharGavetas: fecharTodas,
  });

  // ?loader=<id> fixa uma etapa da tela de carregamento e a mantém no ar
  // depois que o init termina — com &shot=1 (que congela transições e o
  // relógio visual) a captura de cada etapa é determinística.
  // FERRAMENTA DE CAPTURA, e só isso (auditoria item 4): sem ?shot= a
  // porta é IGNORADA — solta numa URL de visita ela deixaria o véu preto
  // por cima da cena para sempre, sem botão nenhum para tirá-lo.
  const [loaderFixo] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    if (!q.has('shot')) return null;
    return LOAD_STAGES.find((s) => s.id === q.get('loader')) ?? null;
  });
  // prefers-reduced-motion: composição estática, crossfade simples — e a
  // preferência vale também se MUDAR com o app aberto (§4/§5 do plano de
  // motion): o ouvinte é o mesmo de `useCelular`, para a tela de carga
  // parar na hora em vez de seguir a leitura da montagem (medido 12/09:
  // o véu continuava animando depois de o sistema ligar "reduzir").
  const [movimentoReduzido, setMovimentoReduzido] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  );
  useEffect(() => {
    const preferencia = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preferencia) return undefined;
    const aoMudar = () => setMovimentoReduzido(preferencia.matches);
    preferencia.addEventListener('change', aoMudar);
    return () => preferencia.removeEventListener('change', aoMudar);
  }, []);



  /**
   * ONDE O HUD JÁ ESTÁ OCUPADO — medido, não estimado. Um efeito só,
   * porque as duas perguntas que ele responde são a mesma: "até onde
   * vai a barra de controles" e "que retângulo os diálogos abertos
   * cobrem". Ambas eram respondidas por números escritos à mão, e
   * ambas estavam erradas (2026-08-14):
   *
   *  1. A BARRA E OS PAINÉIS ESTAVAM EM RÉGUAS DIFERENTES. A barra
   *     desce com a altura da janela (`top: 8.5vh`) e os três painéis
   *     paravam sempre no mesmo ponto (`top: 6.4rem`): acima de ~881 px
   *     de altura os dois se cruzavam, e a barra — que está por cima —
   *     engolia o clique no "✕" de fechar. Num monitor 1440p a faixa
   *     comida chegava a quatro dezenas de pixels. Agora o topo dos
   *     painéis SAI da barra (`--barra-fim`), e não de um `rem`
   *     escolhido numa janela que já não é a de ninguém.
   *  2. OS NOMES DAS ESTRELAS eram escritos por cima dos painéis. O
   *     canvas dos rótulos cedia espaço a duas frações de tela fixas e
   *     a mais nada; os painéis nascem no meio da direita, fora delas.
   *     Em 2026-08-20 o item 56 mostrou a MESMA falta um degrau acima:
   *     o HUD fixo também não existia para o canvas. A lista de quem se
   *     contorna é `AREAS_RESERVADAS`, acima.
   *
   * MEDIR, e não declarar uma fração: a barra QUEBRA EM DUAS LINHAS
   * dentro do Atlas (`flex-wrap`, teto de 60vw), a paleta de busca
   * cresce a cada tecla e o rodapé do Atlas troca de arranjo a 761 px.
   * Nenhum número escrito à mão acompanha isso — e foi tentar acompanhar
   * à mão que criou os dois defeitos.
   *
   * MEDE-SE RARO, e nunca por quadro (M4): as peças de HUD mudam de
   * tamanho em resize, em troca de arranjo e em troca de texto, e são
   * esses três momentos que chamam `medir`. O canvas dos rótulos só lê a
   * lista já pronta.
   *
   * O ResizeObserver cobre o que muda de TAMANHO (a barra quebrando, a
   * lista da busca crescendo, o selo ganhando linha, o texto do HUD
   * mudando de escala); o `resize` da janela cobre o que muda de LUGAR
   * sem mudar de tamanho (o `8.5vh` da barra desce quando a janela
   * cresce). As dependências são só a presença das peças — quem entra e
   * quem sai da tela.
   */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const medir = () => {
      const barra = root.querySelector('.controls-bar');
      // sem barra na tela (título, intro), o painel volta ao topo de
      // sempre pelo valor de reserva do `var()` no CSS
      if (barra) {
        const fim = barra.getBoundingClientRect().bottom;
        root.style.setProperty('--barra-fim', `${Math.round(fim)}px`);
      } else root.style.removeProperty('--barra-fim');
      labelsRef.current?.reservar(
        [...root.querySelectorAll(AREAS_RESERVADAS)]
          // O DIÁLOGO MEDE PELA CAIXA DE REPOUSO (M2/C1 do plano de
          // motion): é o único da lista que se DESLOCA por `transform`
          // (a superfície das gavetas, `useGavetas.ts`) — os outros
          // ficam de pé, e `getBoundingClientRect` já basta para eles.
          .map((e) =>
            e.matches('[data-dialogo]')
              ? caixaDeRepouso(e as HTMLElement, root)
              : e.getBoundingClientRect()
          )
          // CAIXA VAZIA NÃO RESERVA NADA. Em `?shot=2` o HUD inteiro é
          // `display: none` e cada peça devolveria 0×0 na quina de cima
          // à esquerda — um punhado de retângulos degenerados apagando
          // os rótulos que nascessem ali.
          .filter((b): b is DOMRect => b !== null && b.width > 0 && b.height > 0)
          .map((b) => ({ left: b.left, right: b.right, top: b.top, bottom: b.bottom }))
      );
      // C6 — o halo aceso segue a caixa de repouso do painel quando ELA
      // muda (texto, idioma, o dado que chega à ficha), por esta mesma
      // medição rara; a troca de gaveta já o apagou, e o resize da janela
      // o encerra pelo relógio (`relogio`, movimentoDaGaveta.ts).
      const painelDoContorno =
        haloDeContorno && montada ? root.querySelector<HTMLElement>(`[data-dialogo="${montada}"]`) : null;
      const retContorno = painelDoContorno ? caixaDeRepouso(painelDoContorno, root) : null;
      if (retContorno) directorRef.current?.atualizarContorno(retContorno);
      // A RESERVA DA FICHA NA CÂMERA (Lote 3, PLAN-UI.md §6, item 225):
      // a ÚNICA gaveta que entra no retângulo útil do Atlas, porque ela
      // é o painel DO ALVO — nasce com a seleção. Na MESA cobre a
      // DIREITA: só a LARGURA do painel (`rect.width`), NÃO MAIS
      // `window.innerWidth - rect.left` (Lote 4½) — a régua de abas já
      // é reserva PERMANENTE e declarada em `retanguloDoAtlas.ts`
      // (`REGUA_LARGURA_PX`), e o painel encosta nela sem gap
      // (`--regua-largura`, 04-atlas.css); somar o afastamento até a
      // borda da JANELA contaria a régua DUAS vezes — a permanente e a
      // que já mora dentro da distância até `rect.left`. A largura
      // sozinha é exatamente o que o painel soma ALÉM da régua.
      // No CELULAR cobre a BASE — a altura da folha,
      // limitada ao TETO da folha compacta (constante acima): sem o
      // teto, abrir uma seção dentro da ficha cresce a folha até 48svh
      // e recuaria a câmera a cada clique. Sem seleção, ou em
      // `.bare-mode` (`?shot=2`, onde a ficha existe no DOM mas o CSS a
      // apaga) o retângulo medido é 0×0 — a MESMA guarda que já protege
      // os rótulos, duas linhas acima — e a reserva volta a zero.
      // SEGUE `montada`, NÃO `gaveta` (E7 do reaudito, C1 do plano de
      // motion): `gaveta` vira outra coisa no INSTANTE em que a ficha
      // começa a sair, mas `montada` (`useGavetas.ts`) continua sendo
      // 'ficha' enquanto o nó ainda está desenhado, saindo — soltar a
      // reserva ali recuaria a câmera de volta bem no meio da saída. A
      // troca para OUTRA gaveta já atualiza a composição no mesmo
      // commit (não há saída entre trocas), sem esperar a ficha velha.
      const painelDaFicha =
        montada === 'ficha' ? root.querySelector<HTMLElement>('[data-dialogo="ficha"]') : null;
      // A MESMA caixa de repouso dos rótulos: a ficha nasce FORA da tela
      // (a entrada a desliza até o lugar), e o retângulo visual lido
      // agora seria o de onde ela parte — sem o `animationend` que antes
      // remedia no fim, a câmera ficaria sem reservar o lugar dela.
      const retFicha = painelDaFicha ? caixaDeRepouso(painelDaFicha, root) : null;
      if (retFicha && retFicha.width > 0 && retFicha.height > 0) {
        if (celular) {
          const tetoPx = TETO_DA_FOLHA_COMPACTA_REM * 16 * escalaDaUi();
          // DEITADO a ficha fica ao lado (09-celular.css): tapa a largura, não a base
          const aoLado = retFicha.left > window.innerWidth / 3;
          directorRef.current?.reservarParaAFicha({
            basePx: aoLado ? 0 : Math.min(retFicha.height, tetoPx),
            direitaPx: aoLado ? window.innerWidth - retFicha.left : 0,
          });
        } else {
          directorRef.current?.reservarParaAFicha({
            basePx: 0,
            direitaPx: retFicha.width,
          });
        }
      } else {
        directorRef.current?.reservarParaAFicha(null);
      }
    };
    medir();
    const observador = new ResizeObserver(medir);
    for (const e of root.querySelectorAll(AREAS_RESERVADAS)) observador.observe(e);
    // A BARRA ENTRA NA OBSERVAÇÃO POR FORA da lista, porque ela é a única
    // peça que se MEDE sem se RESERVAR: quem reserva são os controles
    // dentro dela, e um controle não muda de tamanho quando a barra
    // quebra em duas linhas — só de lugar, que o ResizeObserver não vê.
    // É a caixa que enxerga a quebra, e é dela que sai o `--barra-fim`.
    const barra = root.querySelector('.controls-bar');
    if (barra) observador.observe(barra);
    // A ficha e o menu de filmes podem montar depois deste efeito. A lista
    // é reobservada quando um filho direto entra ou sai, sem vigiar a subárvore.
    // Duas peças da lista mudam FORA disso e são vigiadas uma a uma: a gaveta
    // do selo nasce DENTRO do `.atlas-selo`, e a bússola só troca de classe
    // (`.acesa`) — as duas mudam por gesto, nunca por quadro.
    const vigiarAninhadas = () => {
      for (const selo of root.querySelectorAll('.atlas-selo')) {
        mudancasDoHud.observe(selo, { childList: true });
      }
      for (const bussola of root.querySelectorAll('.atlas-bussola')) {
        mudancasDoHud.observe(bussola, { attributes: true, attributeFilter: ['class'] });
      }
    };
    const mudancasDoHud = new MutationObserver((mudancas) => {
      for (const mudanca of mudancas) {
        for (const no of mudanca.removedNodes) {
          if (no instanceof Element) observador.unobserve(no);
        }
      }
      for (const e of root.querySelectorAll(AREAS_RESERVADAS)) observador.observe(e);
      vigiarAninhadas();
      medir();
    });
    mudancasDoHud.observe(root, { childList: true });
    vigiarAninhadas();
    // NENHUM `animationend` PARA REMEDIR (C1 do plano de motion): a
    // caixa que `medir` lê para o `[data-dialogo]` já é a de REPOUSO
    // (`caixaDeRepouso`, acima), a mesma do primeiro quadro ao último —
    // a entrada/saída virou uma animação WAAPI que só desloca por
    // `transform`, e layout nenhum "assenta" no fim dela para justificar
    // uma segunda medição.
    window.addEventListener('resize', medir);
    return () => {
      observador.disconnect();
      mudancasDoHud.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [phase, montada, celular, haloDeContorno]);

  // estado da camada de carregamento; `done` é o que dispara o desfecho.
  // O erro ganha do ?loader= fixo: uma captura de QA com asset quebrado
  // tem de MOSTRAR a falha, não a etapa congelada por cima dela.
  const loaderState: 'loading' | 'done' | 'error' = loadError
    ? 'error'
    : loaderFixo || phase === 'loading'
      ? 'loading'
      : 'done';

  // O rótulo do botão de pausa é o SEGUNDO dono do estado de pausa (o
  // outro é o `freezeJourney` do Director, que desde 21/08 escreve o
  // `rig.paused` por dentro — a pausa lá é um campo só). Ele se
  // ressincroniza a cada entrada em 'journey' — é o que faz "Partir"
  // devolver a viagem PAUSADA como estava, sem o portal precisar
  // conhecer o React, e o que conserta o `?t=` congelado que mostrava
  // "⏸ Pausar" com a viagem parada.
  useEffect(() => {
    if (phase === 'journey') setPaused(directorRef.current?.pausado ?? false);
  }, [phase]);

  /**
   * O BOTÃO DA CAPTURA VOLTA A SE OFERECER COM O MODO: o backoff é do
   * MODO, não da sessão (`EstadoDaCaptura.desistiu`), e sem esta linha o
   * rótulo do rig e o do React discordariam — o rig esquecia as negativas
   * ao sair, o React continuava mostrando o botão morto.
   *
   * A TRAVESSIA TAMBÉM FECHA A BUSCA E AS CAMADAS, e esse efeito mora
   * INTEIRO em `useGavetas` desde 23/08 — a fase é um parâmetro dele.
   */
  useEffect(() => {
    setCapturaNegada(directorRef.current?.capturaDePonteiro.desistiu ?? false);
  }, [phase]);

  // ---- captura de ponteiro: o HUD só OFERECE (F5) ---------------------
  // As quatro defesas moram no rig (`cameraRig.ts`); daqui sai o pedido e
  // vem o estado que o rótulo do botão mostra. O `pointerlockchange` é o
  // mesmo evento que o rig escuta — ele se registra primeiro (o Director
  // nasce no efeito acima), então quando esta linha lê `desistiu` a conta
  // do backoff já subiu.
  useEffect(() => {
    const aoTrocar = () => setCapturado(document.pointerLockElement !== null);
    const aoErrar = () =>
      setCapturaNegada(directorRef.current?.capturaDePonteiro.desistiu ?? false);
    document.addEventListener('pointerlockchange', aoTrocar);
    document.addEventListener('pointerlockerror', aoErrar);
    return () => {
      document.removeEventListener('pointerlockchange', aoTrocar);
      document.removeEventListener('pointerlockerror', aoErrar);
    };
  }, []);

  // ---- o convite, na PRIMEIRA entrada no voo livre (F5) ---------------
  // `conviteVisto` é marca de primeira visita, não gosto: ele mora no
  // storage (que é onde a casa guarda alocação e onboarding) e não na
  // URL.
  useEffect(() => {
    if (phase !== 'free' && phase !== 'atlas') return;
    const onde = phase === 'free' ? 'voo' : 'atlas';
    const chave = onde === 'voo' ? 'conviteVisto' : 'conviteAtlasVisto';
    if (lerPreferencias()[chave]) return;
    // O GATE DE TELA DE TOQUE ESTREITA PARA O VOO LIVRE (item 62, etapa
    // 2). Ele valia para os dois, e a razão escrita no lado do Atlas era
    // "o gesto do meio é a RODA, que não existe em tela de toque" —
    // verdade até 2026-08-23, e falsa desde que a PINÇA existe. Agora o
    // Atlas em toque tem os quatro gestos, e ensiná-los é o contrário de
    // mentir. No VOO LIVRE o cartão segue só do mouse: ele ensina WASD, e
    // no toque a própria dica (`DicaDoVooNoToque`) ensina os gestos dos
    // dedos e fica na tela até o visitante pilotar — o cartão a repetiria.
    if (onde === 'voo' && telaDeToque()) return;
    // a chegada pela Terra não abre o cartão grande nem o marca visto: ele
    // aparece na próxima entrada no Atlas, a de uma visita comum
    if (onde === 'atlas' && chegadaQuieta !== null) return;
    setConvite({ onde, passo: 0 });
  }, [phase, chegadaQuieta]);

  // O CONVITE DO ATLAS SOME SOZINHO (primeiro minuto, 12/11/2026): no
  // primeiro gesto que ele ensina — girar, escolher um astro, abrir a
  // Busca — ou depois de meio minuto na tela. Some e fica visto: quem
  // já agiu aprendeu, e quem leu e não agiu não precisa dele de novo.
  // GESTO é o que acontece DEPOIS que o cartão apareceu: o retrato do
  // instante em que ele surge vale como "antes" (`conviteDoAtlasSome`),
  // e o tempo conta a partir dali, não a cada mudança.
  const gestosAgora: GestosDoAtlas = {
    girou: girouNoAtlas,
    alvo: escada.alvo ? chaveDoAlvo(escada.alvo) : null,
    busca: gaveta === 'busca',
  };
  const gestosDoInicio = useRef<{ de: object; antes: GestosDoAtlas } | null>(null);
  if (convite?.onde !== 'atlas') gestosDoInicio.current = null;
  else if (gestosDoInicio.current?.de !== convite) {
    gestosDoInicio.current = { de: convite, antes: gestosAgora };
  }
  const conviteSome =
    gestosDoInicio.current !== null &&
    conviteDoAtlasSome(gestosDoInicio.current.antes, gestosAgora);
  const sumirConviteDoAtlas = () => {
    gravarPreferencia('conviteAtlasVisto', true);
    setConvite(null);
  };
  useEffect(() => {
    if (convite?.onde !== 'atlas') return;
    const id = window.setTimeout(sumirConviteDoAtlas, CONVITE_DO_ATLAS_MS);
    return () => window.clearTimeout(id);
  }, [convite]);
  useEffect(() => {
    if (conviteSome) sumirConviteDoAtlas();
  }, [conviteSome]);

  const fecharConvite = () => {
    if (convite) {
      gravarPreferencia(
        convite.onde === 'voo' ? 'conviteVisto' : 'conviteAtlasVisto',
        true
      );
    }
    setConvite(null);
  };

  // pausa via botão ou tecla Espaço — um filme de 4 min precisa disso
  const togglePause = () => {
    setPaused(directorRef.current?.togglePause() ?? false);
  };

  /** sem id toca o filme em cartaz; com id, o escolhido — e o HUD relê dele
   *  o que leu no boot (as marcas da barra) e espelha a escolha no endereço */
  const play = (id?: string) => {
    setPaused(false);
    setRate(1);
    const d = directorRef.current;
    if (!d) return;
    d.play(id);
    // aqui, dentro do toque: na fase do filme já seria tarde para o iPhone
    if (filmeDe(d.filmeEscolhido).seloNosControles) som.liberar();
    setFilme(d.filmeEscolhido);
    setTicks(d.progressTicks);
    espelharFilme();
  };
  const scrub = (fraction: number) => directorRef.current?.seekFraction(fraction);
  const freeRoam = () => {
    if (directorRef.current) sairParaOVoo(directorRef.current, instanteDaFoto);
  };
  const revealGalaxy = () => {
    setPaused(false);
    const d = directorRef.current;
    if (!d) return;
    d.play();
    // filme sem galáxia a revelar (`revealTime` nulo) toca do começo
    const revelacao = d.revealTime;
    if (revelacao !== null) d.seek(revelacao);
  };


  const entrarNoAtlas = () => directorRef.current?.entrarNoAtlas();
  const partirDoAtlas = () => directorRef.current?.partirDoAtlas();

  // depois do `alternarGaveta` porque passa a busca ao atalho de teclado
  // ("/" e Ctrl+K, item 8) — a ordem dos hooks não muda entre renders
  useAtalhos(directorRef, setPaused, () => alternarGaveta('busca'), () => setMaisAberto(false));

  /**
   * A ESCOLHA DA PALETA. O verbo é da FASE, não do botão: o Director
   * manda o mesmo alvo pelos dois caminhos que já existiam — no Atlas
   * ele ENQUADRA de onde está, no voo livre VOA até lá — e a paleta não
   * precisa saber qual dos dois aconteceu.
   *
   * O QUE A PALETA PRECISA SABER é o TIPO do alvo, e por isso ele vem
   * etiquetado do índice: enquadrar a órbita de um corpo do sistema e
   * visitar uma estrela são dois destinos com duas leis (`focarNoCorpo`
   * contra `visitarEstrela`), e adivinhar qual é pelo formato do objeto
   * seria a inferência que a etiqueta existe para não precisar.
   */






  // A paleta existe no Atlas e no voo livre; o espelho da URL só lê o
  // índice no Atlas. A entrada no filme não precisa reconstruí-lo.
  // O aviso da efeméride muda quando chegam as distâncias das luas.
  const indice = useMemo(
    () =>
      phase === 'atlas' || phase === 'free'
        ? construirIndice(nomeadas, directorRef.current?.corpos ?? [], LUGARES_DA_BUSCA)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nomeadas, phase, tempo?.aviso]
  );

  /**
   * A ESTRELA EM FOCO, inteira — a LINHA do catálogo (item 74, parte B),
   * achada pelo ALVO (fase 3.1g), não pelo nome; o id é o `n` do catálogo.
   *
   * `null` para o centro galáctico (Sagittarius A✱), que é foco e não é
   * estrela do catálogo: a ficha dele fica com o cabeçalho e o "⌂ Sistema",
   * sem uma linha inventada.
   */
  const estrelaEmFoco = useMemo(
    () =>
      escada.alvo?.classe === 'estrela'
        ? (nomeadas.find((s) => s.n === escada.alvo?.id) ?? null)
        : null,
    [escada.alvo, nomeadas]
  );

  /**
   * O LUGAR DO CÉU EM FOCO (céu profundo, 12/11) — achado pelo ALVO (fase
   * 3.1e), não pelo nome. Só os lugares com ficha própria (`fatos`).
   */
  const lugarEmFoco = useMemo(
    () =>
      escada.alvo?.classe === 'lugar'
        ? (LUGARES_DO_FILME.find((l) => l.fatos !== undefined && l.id === escada.alvo?.id) ?? null)
        : null,
    [escada.alvo]
  );

  /** A SONDA EM FOCO (pilar 4, 12/11) — achada pelo ALVO (fase 3.1c), não pelo nome */
  const sondaEmFoco = useMemo(
    () => (escada.alvo?.classe === 'sonda' ? (sondaPorId(escada.alvo.id) ?? null) : null),
    [escada.alvo]
  );

  /** O COMETA EM FOCO (pilar 4, 12/11) — achado pelo ALVO (fase 3.1b2), não pelo nome */
  const cometaEmFoco = useMemo(
    () => (escada.alvo?.classe === 'cometa' ? (cometaPorId(escada.alvo.id) ?? null) : null),
    [escada.alvo]
  );

  /** O EXOPLANETA EM FOCO (12/11) — achado pelo ALVO (fase 3.1c), não pelo nome */
  const exoplanetaEmFoco = useMemo(
    () => (escada.alvo?.classe === 'exoplaneta' ? exoplanetaPorId(escada.alvo.id) : null),
    [escada.alvo]
  );

  // A URL COMO ESPELHO (corte 6): o gosto nasce dela e volta para ela
  // pelos handlers do hook — a semântica de sempre, noutro endereço.
  const {
    tom,
    // (`lente` aqui é a LENTE DE CINEMA do painel; o `lente` do indicador
    // de fotografia do filme, lá em cima, é outra coisa)
    lente: modoDaLente,
    desenhoDasEstrelas,
    forcaDaLente,
    sujeiraDaLente,
    exposicao,
    escondidas,
    escalaUi,
    urlParaCopiar,
    urlDoLugar,
    urlDoRecomeco,
    changeQuality,
    trocarAmostras,
    trocarNebulosa,
    trocarEscala,
    trocarGas,
    trocarTerra,
    trocarRelevo,
    trocarLadrilhos,
    trocarNuvensComVolume,
    trocarArTabelado,
    trocarParticulas,
    trocarGalaxia,
    trocarLaboratorio,
    zerarLaboratorio,
    trocarPoeira,
    trocarTom,
    trocarLente,
    trocarDesenhoDasEstrelas,
    trocarForcaDaLente,
    trocarSujeiraDaLente,
    trocarExposicao,
    voltarAoBrilhoReal,
    alternarLuzDoFilme,
    trocarEscalaUi,
    rotulos3d,
    trocarRotulos3d,
    toqueNovo,
    grao,
    trocarGrao,
    trocarToqueNovo,
    alternarCamada,
    espelharFilme,
  } = useEspelhoDaUrl({ directorRef, phase, alvo: escada.alvo, indice, quality });

  // O VOLTAR DO NAVEGADOR (`useHistorico`): a capa, cada filme, o voo livre e
  // cada alvo do Atlas num degrau são um lugar. A tela final é do filme dela
  useHistorico({
    chave:
      phase === 'loading'
        ? null
        : phase === 'atlas'
          ? `atlas|${escada.alvo ? chaveDoAlvo(escada.alvo) : ''}|${escada.degrau}`
          : phase === 'journey' || phase === 'end'
            ? `filme|${filme}`
            : phase,
    urlDoLugar,
    voltarPara: (search) => {
      const d = directorRef.current;
      if (!d) return;
      fecharTodas();
      setMaisAberto(false);
      voltarAoLugar(d, search);
      setPaused(d.pausado);
      if (d.fase === 'journey') setRate(1); // o `play` recomeça em 1×
      setFilme(d.filmeEscolhido);
      setTicks(d.progressTicks);
    },
  });

  // O "TENTAR NOVAMENTE" DEPOIS DA PLACA DESISTIR (19/11) recomeça um
  // degrau abaixo, no mesmo filme e instante; o endereço é o espelho da
  // troca de qualidade (`replaceState`) e quem recarrega é o clique
  const recomecar = () => {
    const momento = urlDoRecomeco();
    // no degrau mais baixo (`performance`) não há tier abaixo, mas o
    // MOMENTO ainda vai ao endereço (auditoria rodada 2, item 4.3) — só
    // quando a placa desistiu: uma exceção em quadro naquele instante
    // voltaria ao mesmo instante e cairia de novo, em laço. O tier vai
    // fixo, como no degrau abaixo: `?q=auto` nasceria em cinema
    let url = enderecoDoRecomeco(contextoPerdido, quality.tier, momento);
    if (!url && contextoPerdido) {
      url = momento;
      url.searchParams.set('q', quality.tier);
    }
    if (url) window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    window.location.reload();
  };

  // O TEXTO GRANDE (auditoria celular, 13/09) — UMA leitura só do limiar
  // (`ehTextoGrande`/`uiScale.ts`): a ficha e a barra do Atlas no celular
  // pedem o mesmo tratamento da largura ESTREITA quando só o TEXTO cresce.
  const textoGrande = ehTextoGrande(escalaUi);

  const inJourney = phase === 'journey';
  /**
   * O CHROME DO FILME SOME SOZINHO (item 61, 22/08). Resposta do dono
   * aos mockups, em duas palavras: *"2) somem sozinhos"*. Com o filme
   * CORRENDO e nenhum gesto por 3 s, a barra de controles e a barra de
   * capítulos esmaecem; o primeiro movimento de ponteiro, toque, roda ou
   * tecla as traz de volta. Pausado, com Mais ou uma gaveta aberta, os
   * controles ficam à vista.
   *
   * O QUE SOME É O CHROME, e só ele. A legenda do beat e a dica do
   * pausar-e-olhar (`.filme-rodape`) são CONTEÚDO — é o que o visitante
   * está lendo —, e a linha de rumo é o instrumento do destino. Um filme
   * que apagasse a própria legenda por inatividade estaria escondendo a
   * obra, não o controle remoto.
   */
  // o filme que traz o selo junto dos controles (o `luz`); por id, porque
  // `filmeDe` avisa no console a cada id desconhecido
  const seloNosControles = useMemo(() => filmeDe(filme).seloNosControles === true, [filme]);
  // a voz-guia e a música foram feitas para o `luz`, o mesmo filme do selo nos controles
  const som = useSomDoFilme(directorRef, inJourney && seloNosControles);
  // o `luz` abre parado pelo link: até andar pela primeira vez, o botão diz
  // Iniciar. Lido do Director: o `paused` só o acompanha um render depois
  const [jaPartiu, setJaPartiu] = useState(false);
  useEffect(() => {
    if (inJourney && directorRef.current?.pausado === false) setJaPartiu(true);
  }, [inJourney, paused]);
  const porPartir = seloNosControles && paused && !jaPartiu;
  // o toque que revela só revela: só no `luz` nesta rodada (revisão de
  // 20/12); os outros filmes ficam com o toque de sempre
  const chromeVisivel = useChromeDoFilme(inJourney && !paused && !maisAberto && !montada, seloNosControles);
  const chromeSumido = chromeVisivel ? '' : ' hud-sumido';
  // As peças que só decidem PRESENÇA por fase saem do mapa único
  // (`fases.ts`); as condições compostas continuam aqui, sobre ele.
  const hud = HUD_POR_FASE[phase];
  /**
   * A FICHA É A ÚNICA LEITORA DA CÂMERA, e o Director precisa saber
   * disso (ver `emitCamera`, em `director/rotulos.ts`). Com ela
   * fechada, a posição subia por `setState` 4
   * vezes por segundo durante todo arrasto no Atlas e re-renderizava o
   * HUD inteiro por um painel que ninguém abriu. O `useEffect` vem
   * DEPOIS do `useDirector` (que já pôs o Director no ref, síncrono),
   * então o pedido nunca cai no vazio — inclusive no boot com a ficha
   * já aberta por `?foco=`.
   */
  const fichaAberta = gaveta === 'ficha' && hud.ficha;
  // o que os painéis mostram: a `Protecao` de um que falhou tenta de novo quando isto muda
  const mostrando = `${montada}|${escada.alvo ? chaveDoAlvo(escada.alvo) : ''}`;
  useEffect(() => {
    directorRef.current?.lerCamera(fichaAberta);
  }, [fichaAberta]);

  /**
   * AS ALÇAS DO CELULAR (item 62) — a resposta do dono à terceira
   * pergunta dos mockups: *"3) vira alça"*.
   *
   * Elas existem no ATLAS e em telefone, e em mais lugar nenhum: no
   * filme e no voo livre a barra de controles já respondeu à mesma
   * pergunta de outro jeito ("2) somem sozinhos", item 61), e uma
   * segunda resposta seria ruído. A largura é `LARGURA_DO_CELULAR_PX`,
   * lida por `matchMedia` com ouvinte (`useCelular`).
   *
   * O QUE ELAS SÃO: as MESMAS peças da barra, com o mesmo
   * `data-abre-dialogo`, em outro lugar da tela. Por isso a decisão é de
   * TypeScript e não de CSS — desenhar as duas cópias e esconder uma
   * daria dois gatilhos com o mesmo nome no documento, que é o que o
   * contrato do `dialogFocus` proíbe e o que o juiz varre.
   */
  const alcas = celular && phase === 'atlas';

  /**
   * A FICHA SÓ SE OFERECE QUANDO HÁ SELEÇÃO — a mesma regra na barra e na
   * fileira, escrita uma vez: sem alvo em foco não há ficha para abrir, e
   * botão que não faz nada é pior que botão nenhum.
   */
  const corpoEmFoco = corpoDoAlvo(escada.alvo);
  const ofereceFicha = Boolean(hud.ficha && escada.nome && (corpoEmFoco || escada.degrau === 'estrela' || escada.degrau === 'sonda' || escada.degrau === 'cometa' || escada.degrau === 'exoplaneta'));
  /** o corpo em foco que oferece a vista dos anéis (o botão "Anéis" da
   *  ficha) — dentro dela o botão some, como o "Aproximar" no corpo */
  const vistaDosAneis = temVistaDosAneis(corpoEmFoco) && escada.degrau !== 'aneis' ? corpoEmFoco : null;

  /**
   * U11 (C5, PLANO-MOTION-UI.md §12.5) — a linha de rumo só confirma a
   * troca SEMÂNTICA de destino, nunca o tique da distância viva: `dest`
   * chega pronta de `rotulos.ts` como "→ SATURNO · 1,2 UA", com a nota
   * de distância (depois do "·") trocando sozinha a cada ~0,25 s. É só
   * o pedaço ANTES dela — o nome do alvo, ou o vazio — que alimenta o
   * `useRealce`; assim o realce não pisca a cada amostra de distância,
   * só quando o alvo muda de verdade.
   */
  const destSemantico = dest.split(' · ')[0];
  const realceDest = useRealce(destSemantico);
  /**
   * U12 — o mesmo mecanismo sobre o booleano REAL do `pointerlockchange`
   * (`capturado`, acima): ele só muda quando o navegador confirma ou
   * derruba a captura, então qualquer troca aqui é a captura acontecendo
   * de verdade. O anel só acende quando `capturado` vira `true`
   * (guarda no JSX); negada e perdida continuam mostrando o texto na
   * hora, sem decoração nenhuma.
   */
  const realceCapturado = useRealce(capturado);

  // ?shot=1 — modo foto: sem transições, capturas determinísticas
  // ?shot=2 — só a cena: sem HUD, para medir o quadro contra a referência
  const shotParam = new URLSearchParams(window.location.search).get('shot');
  const shotMode = shotParam !== null;
  const bareMode = shotParam === '2';
  // a abertura não entra enquanto a tela de carga a cobre (em ?shot=2 ela
  // nem monta, e não cobre nada)
  const cargaCobre = (carga === 'no-ar' || carga === 'aquecendo') && !bareMode;

  // A ANTESSALA DO index.html SAI NO PRIMEIRO COMMIT, o mesmo em que a tela
  // de carga monta (os efeitos de layout dos filhos rodam antes, no mesmo
  // quadro): nem quadro com as duas, nem quadro sem nenhuma. Com a falha à
  // mostra ela fica — uma folha do app que não veio deixaria o app sem estilo
  // por baixo, e a escolha é do visitante.
  useLayoutEffect(() => {
    const antessala = document.getElementById('antessala');
    if (antessala?.hasAttribute('data-falhou')) return;
    antessala?.remove();
    document.documentElement.classList.remove('antessala-ligada');
  }, []);

  /**
   * O MOTOR ESPERA O DESFECHO DA TELA DE CARGA. O Director liga o motor
   * na fase 'intro', e o desfecho da cena (2,8 s) roda por cima dele com
   * a tela inteira coberta: os dois disputando a GPU derrubavam a cena
   * de 60 para ~42 quadros/s justo no nascer do Sol, e a thread principal
   * para ~24 (medido em 07/10, `capturas/carregamento/app/fluidez/`).
   * Parado enquanto ela cobre, o desfecho fica a 60; o motor volta no
   * último segundo dele (`aquecendo`), por baixo da cena, para já estar
   * pintando o Sol quando a cena se dissolver nele (`TelaDeCarga`). Na
   * foto não há desfecho; na falha ele não volta (quem decide é o caminho
   * da falha). No commit, antes de o motor pintar o 1º quadro da fase
   * nova — e antes da contagem da tela de carga, que é efeito passivo.
   */
  //
  // NA CHEGADA PELA TERRA o laço não para: anda SEM DESENHAR
  // (`suspenderDesenho`), e o palco já pede, decodifica e sobe as texturas
  // da vista enquanto o desfecho toca — a GPU fica com a cena, que só
  // divide a placa com as subidas, uma por quadro. No `aquecendo` volta a
  // desenhar pelo MESMO religamento (parar + start) das outras portas.
  //
  // NA PARTIDA QUE TOCA O FILME (`?play=1`, `?t=`) também (19/12): o palco
  // pede e sobe a primeira tomada sob a capa, e a capa espera por ela
  // (`aberturaPronta`) — com o motor parado a cortina do filme abria no 1º
  // quadro religado, com a tomada ainda subindo.
  const motorEspera = carga === 'no-ar' && !bareMode;
  const motorEsperando = useRef(false);
  const preparaSobACapa = chegadaQuieta !== null;
  // o endereço como chegou, lido sem `chegadaDaVisita`: ela limpa o endereço, e isso é do boot
  const [partidaToca] = useState(() =>
    partidaTocaOFilme(window.location.search, lerChegada(window.location.search).search)
  );
  const suspendeSobACapa = preparaSobACapa || partidaToca;
  useLayoutEffect(() => {
    const d = directorRef.current;
    const motor = d?.engine;
    if (!d || !motor) return;
    if (!motorEsperando.current) {
      if (loaderState === 'done' && motorEspera && !shotMode) {
        motorEsperando.current = true;
        if (suspendeSobACapa) d.suspenderDesenho(true);
        else motor.parar();
      }
    } else if (!motorEspera && loaderState !== 'error') {
      motorEsperando.current = false;
      d.suspenderDesenho(false);
      motor.parar();
      motor.start();
    }
  }, [loaderState, motorEspera, shotMode, suspendeSobACapa]);

  // A CAPA SEGURA A ABERTURA DO FILME (19/12): enquanto ela cobre, o filme
  // não parte; na fusão dela ele parte no mesmo instante. Efeito passivo de
  // propósito: o da montagem roda depois do boot do Director (`useDirector`,
  // acima) e antes do `play()` e do `seek` do fim da carga.
  useEffect(() => {
    directorRef.current?.cobrirAbertura(cargaCobre);
  }, [cargaCobre]);

  /**
   * A GPU DO MOTOR JÁ TERMINOU OS PRIMEIROS QUADROS? Uma cerca na fila
   * dela, posta na primeira pergunta, sinaliza quando tudo o que veio
   * antes acabou. A thread principal não vê isso sozinha: o 1º quadro do
   * motor leva 0,4–1 s NA GPU com ela livre (medido em 07/10), e a tela
   * de carga espera esta resposta antes de se dissolver no Sol.
   */
  const cercaDoMotor = useRef<WebGLSync | null>(null);
  const motorPronto = useCallback(() => {
    const gl = directorRef.current?.engine.renderer.getContext() as WebGL2RenderingContext | undefined;
    if (!gl || gl.isContextLost()) return true;
    if (!cercaDoMotor.current) {
      cercaDoMotor.current = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      return cercaDoMotor.current === null;
    }
    if (gl.getSyncParameter(cercaDoMotor.current, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
    gl.deleteSync(cercaDoMotor.current);
    cercaDoMotor.current = null;
    return true;
  }, []);
  /** a chegada pela Terra só se revela com a Terra inteira (a capa tem teto para isso) */
  const terraInteira = useCallback(() => directorRef.current?.terraInteira ?? true, []);
  /** a partida que toca o filme só se revela com a primeira tomada pronta */
  const aberturaPronta = useCallback(() => directorRef.current?.aberturaPronta ?? true, []);
  /** o teto da capa na chegada pela Terra só a solta com a Terra já desenhada */
  const terraMostravel = useCallback(() => directorRef.current?.terraMostravel ?? true, []);
  const terraSemFolga = useCallback((restanteMs: number) => directorRef.current?.terraSemFolga(restanteMs) ?? false, []);
  /** onde o Sol e o limbo da chegada aparecem, para a capa terminar o clarão ali */
  const chegadaDaCapa = useCallback(() => {
    const motor = directorRef.current?.engine;
    return motor ? solDaChegada(motor.camera.aspect, motor.quality) : null;
  }, []);
  // Se a tela de carga sai pelo teto de tempo antes do sinal, ninguém
  // pergunta de novo: a cerca é apagada aqui, na saída e na desmontagem.
  const soltarCerca = useCallback(() => {
    if (!cercaDoMotor.current) return;
    const gl = directorRef.current?.engine.renderer.getContext() as WebGL2RenderingContext | undefined;
    if (gl && !gl.isContextLost()) gl.deleteSync(cercaDoMotor.current);
    cercaDoMotor.current = null;
  }, []);
  useEffect(() => {
    if (carga === 'fora') soltarCerca();
  }, [carga, soltarCerca]);
  useEffect(() => soltarCerca, [soltarCerca]);

  /**
   * O SELO, UMA PEÇA PARA DUAS CASAS: o rodapé do Atlas (sempre) e o
   * filme (só com a luz do roteiro no ar, `luzDoRoteiroNoAr`, ou, no
   * filme que pede `seloNosControles`, como interruptor da luz junto dos
   * controles). As fases se excluem, então nunca há dois na tela.
   */
  const selo = (d: Director, luzDoFilme?: ComponentProps<typeof Selo>['luzDoFilme']) => (
    <Selo
      vista={d.selo}
      // os mapas da galáxia chegaram nesta sessão? sem isto a
      // legenda jurava "medido" sobre uma cena 100% procedural
      cartografiaMedida={cartografiaMedida()}
      // …e se não chegaram, foi escolha dele? A frase da falha
      // acusava a rede de uma decisão do visitante.
      cartografiaDesligada={cartografiaDesligada}
      // a procedência real da poeira medida perto de casa (E2/E3/E4)
      // — publicada pelo Director, ver `estadoDaPoeira` acima.
      poeira={estadoDaPoeira}
      catalogoJovemACaminho={catalogoJovemACaminho}
      onEscalaReal={() => directorRef.current?.focarNoSistema()}
      onBrilhoReal={voltarAoBrilhoReal}
      luzDoFilme={luzDoFilme}
    />
  );

  return (
    <div
      ref={rootRef}
      data-fase={phase}
      data-filme={filme}
      className={`hud-root${shotMode ? ' shot-mode' : ''}${
        bareMode ? ' bare-mode' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        // `.arrastavel` é SÓ o cursor (agarrar / agarrando, em hud.css):
        // a fase em que arrastar move a câmera passa a dizer isso ao
        // ponteiro, em vez de deixar a seta de sempre prometendo nada.
        // A classe `scene-canvas` continua a primeira e intacta — é ela
        // que o `.bare-mode > *:not(.scene-canvas)` poupa em ?shot=2 e a
        // que o `voo-smoke` procura.
        className={`scene-canvas${arrastoFazAlgo(phase, paused) ? ' arrastavel' : ''}`}
        aria-label={t('cena.aria')}
        onPointerDown={(e) => {
          if (e.button === 0 && maisAberto && !montada) setMaisAberto(false);
        }}
      />
      <canvas ref={labelCanvasRef} className="label-canvas" aria-hidden="true" />

      {/* vinheta de warp reativa */}
      <div className="warp-vignette" />

      {/* letterbox */}
      <div className={`letterbox top ${hud.letterbox ? 'on' : ''}`} />
      <div className={`letterbox bottom ${hud.letterbox ? 'on' : ''}`} />

      {/* O RODAPÉ DO FILME: a legenda do beat e a dica de gestos, numa
          COLUNA só — o mesmo conserto que o Atlas já tinha feito no seu
          próprio rodapé, pelo mesmo motivo. Eram duas peças
          `position: fixed` no MESMO ponto (`left: 6vw; bottom: 11vh`),
          e por isso a dica do pausar-e-olhar era escrita EM CIMA da
          legenda: pausar é justamente o que se faz durante a viagem,
          que é quando a legenda está no ar.
          Numa coluna ancorada embaixo quem empilha é o fluxo: a dica
          continua exatamente onde estava (ela é a última) e a legenda
          sobe o tanto que a dica ocupa — só quando há dica. Sozinha, a
          legenda fica no pixel de sempre. */}
      {(hud.legenda || hud.dicaDeVoo) && (
        <div className="filme-rodape">
          {inJourney && seloNosControles && (
            <AvisoDoSom voz={som.voz} musica={som.musica} parado={paused} acelerado={rate !== 1} espera={aberturaPorVir || porPartir} />
          )}
          {inJourney && (
            <div role="status">
              {aberturaPorVir && <p className="free-hint filme-espera">{t('etapa.shaders')}</p>}
            </div>
          )}
          {hud.legenda && (
            <Caption
              caption={caption.text}
              sub={caption.sub}
              showKey={caption.idx}
              falada={som.voz}
            />
          )}

        {/* Dica do modo livre. Os `data-spot` são os alvos que o convite
            aponta (F5): os três gestos que ele ensina são os três pedaços
            desta linha, que fica na tela depois que o convite sai. */}
        {hud.dicaDeVoo &&
          (telaDeToque() ? (
            <DicaDoVooNoToque director={directorRef} />
          ) : (
            <div className="free-hint">
              <span data-spot="olhar">{t('dica.mouse.olhar')}</span> ·{' '}
              <span data-spot="voar">{t('dica.mouse.voar')}</span> ·{' '}
              {t('dica.mouse.rolarEVelocidade')}
              <br />
              <span data-spot="visitar">{t('dica.mouse.visitar')}</span>
              <br />
              {/* O OPT-IN DA CAPTURA: quem decide é o visitante, e a dica
                  é onde a decisão mora — é a linha que ele já está lendo
                  para saber como voar. O `onMouseDown` não deixa o botão
                  roubar o foco: com o foco nele, a guarda de alvo de
                  formulário do rig engoliria o WASD. */}
              <button
                type="button"
                className="free-hint-captura"
                disabled={capturado || capturaNegada}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => directorRef.current?.capturaDePonteiro.pedir()}
              >
                {t(
                  capturaNegada
                    ? 'dica.captura.negada'
                    : capturado
                      ? 'dica.captura.capturado'
                      : 'dica.captura.pedir'
                )}
                {/* U12 — o anel confirma só quando a captura LIGA de
                    verdade (nunca ao negar/perder); `.realce-anel` é da
                    casa (01-base.css), o botão ganhou `position: relative`
                    em 03-controles.css para ancorá-lo. */}
                {capturado && realceCapturado > 0 && (
                  <span className="realce-anel" aria-hidden="true" key={realceCapturado} />
                )}
              </button>
              <VelocidadeDoVoo director={directorRef} />
            </div>
          ))}

        {/* dica do pausar-e-olhar — no toque sem a tecla de espaço (o
            botão Retomar logo abaixo já é o gesto), com o mesmo "olhar"
            da dica do voo livre */}
        {inJourney && paused && (
          <div className="free-hint veu-legivel">
            <span className="veu-sombra" aria-hidden="true">
              {t(telaDeToque() ? 'dica.toque.olhar' : porPartir ? 'dica.porPartir' : 'dica.pausado')}
            </span>
            <span>{t(telaDeToque() ? 'dica.toque.olhar' : porPartir ? 'dica.porPartir' : 'dica.pausado')}</span>
          </div>
        )}
        </div>
      )}

      {/* linha de rumo: para onde estamos indo, com distância viva.
          U11 — só o SPAN interno leva a chave do realce (nunca a
          `.dest-line`): a distância continua viva a cada render, sem
          remontar nada; só o trecho semântico troca de key. */}
      {hud.rumo && dest && (
        <div className="dest-line veu-legivel">
          <span className="veu-sombra" aria-hidden="true">
            {dest}
          </span>
          <span key={realceDest} className={realceDest > 0 ? 'realce-texto' : undefined}>
            {dest}
          </span>
        </div>
      )}

      {/* distância viva do Sol — a prova do afastamento (voo livre) */}
      {hud.sol && sol && <div className="sol-line">{sol}</div>}

      {/* o indicador de fotografia (item 100): a LENTE denuncia o zoom,
          a distância denuncia o dolly — juntos desfazem a dúvida das
          Três Marias. Só no filme; ocupa a vaga do sol-line, que lá
          nunca desenha */}
      <div ref={lenteRef} className="lente-line veu-legivel" hidden>
        <span className="veu-sombra" aria-hidden="true" />
        <span />
      </div>

      {/* O SELO NO FILME (F4 da viagem solar, 06/10): o beat de luz
          honesta mexe no brilho por cima da escolha do visitante, e o
          selo é quem declara isso. Monta SÓ enquanto a curva `camera.luz`
          está acima de 0 — o Director avisa na virada (`onLuzDoRoteiro`),
          pelo mesmo latch da legenda; fora dela o filme fica como era.
          O lugar é o canto de baixo à direita, acima da linha de rumo
          (02-filme.css), não o rodapé do Atlas.
          O filme que pede `seloNosControles` (o `luz`) o traz o filme
          inteiro como interruptor da luz, e ele some e volta com os
          controles (`chromeVisivel`), sem depender do beat. */}
      {inJourney &&
        directorRef.current &&
        (seloNosControles
          ? selo(directorRef.current, { sumido: !chromeVisivel, aoAlternar: alternarLuzDoFilme })
          : luzDoRoteiroNoAr && selo(directorRef.current))}

      {/* progresso (arrastável — scrub). Fica de pé na tela final também:
          seekFraction já sabe retomar a partir da fase 'end', e sem a barra
          o único caminho de volta era "Reviver", que reinicia do zero */}
      {hud.progresso && (
        <ProgressBar
          progressRef={progressRef}
          ticks={ticks}
          onScrub={scrub}
          onSkipChapter={(dir) => directorRef.current?.skipChapter(dir)}
          capituloAtual={caption.idx}
          chromeVisivel={chromeVisivel}
        />
      )}

      {/* O RODAPÉ DO ATLAS: a máquina do tempo (F4), a dica do modo e o
          selo, numa COLUNA só. Eram duas peças `position: fixed`
          penduradas em dois `vh` escolhidos à mão, e a folga entre elas
          era de 6 px — o primeiro degrau de `?ui=` punha uma por cima da
          outra (F6). Numa coluna quem empilha é o fluxo, e a folga passa
          a ser a mesma em qualquer tamanho de texto.

          O SELO ENTROU NA COLUNA em 2026-08-20 (item 9), e a mudança é
          de PARENTESCO, não de lugar: em tela de mesa ele continua
          `position: fixed` no canto de baixo à direita, fora do fluxo,
          exatamente onde sempre esteve — pai nenhum move filho fixo. O
          que o parentesco compra é a tela estreita: lá o CSS o devolve
          ao fluxo (`position: static`) e os três blocos EMPILHAM, cada
          um com a largura inteira, em vez de disputarem duas colunas de
          ~45vw em que tudo quebra em três e quatro linhas.
          Empilhar sem parentesco exigiria que um dos dois soubesse a
          altura do outro — e altura de HUD não se escreve à mão (foi
          essa lição que criou o `--barra-fim`).
          Ele segue apagado no `?shot=2`: a regra do `.bare-mode` alcança
          filhos DIRETOS, e some com este rodapé inteiro. */}
      {phase === 'atlas' && (
        <div className="atlas-rodape">
          {/* NO TELEFONE ELA VIRA ALÇA (item 62) e é desenhada dentro da
              gaveta `tempo`, com a MESMA peça — quem a esconde AQUI é a
              fatia 9, pelo rodapé, e não este `if`: a caixa continua no
              fluxo enquanto a fase a hospeda, e é a fatia que decide a
              tela. */}
          {hud.tempo && tempo && (
            <Relogio tempo={tempo} acoes={acoesDoRelogio} instanteDaFoto={instanteDaFoto} />
          )}
          {/* A DICA DOS GESTOS SAIU DO ATLAS (item A1.3, relatório de UI de
              09/09) — o convite do primeiro acesso (`Convite`, mais
              abaixo) já ensina os quatro gestos, e a linha permanente
              (`.free-hint`, que ainda mora no voo livre — 03-controles.css
              — e cujo desaparecimento aqui apagou os quatro `data-spot`
              que o convite deste modo mirava) parou de ser necessária no
              regime. Os quatro passos do Atlas (`passosDoConvite.ts`)
              passaram a `alvo: null`, que o `Spotlight` já tolera (sem
              furo, só o véu e o cartão soltos). O `girouNoAtlas` continua
              vivo: girar DEPOIS que o convite apareceu o fecha
              (`conviteDoAtlasSome`), só deixou de apagar uma dica que não
              existe mais. */}
          {/* ...e VOLTA SÓ NA CHEGADA PELA TERRA, no lugar do convite: uma
              linha, montada desde o primeiro quadro e apagada por opacidade
              (`.free-hint.apagada`) para a câmera não pular */}
          {chegadaQuieta === 'atlas' && (
            <div
              className={`free-hint${dicaDaChegada === 'gestos' || dicaDaChegada === 'pista' ? '' : ' apagada'}`}
            >
              {t(
                dicaDaChegada.startsWith('pista')
                  ? 'convite.atlas.chegadaPista'
                  : telaDeToque()
                    ? 'convite.atlas.chegadaToque'
                    : 'convite.atlas.chegada'
              )}
            </div>
          )}

          {/* O SELO. Lê o estado da vista do Director a cada render — e o
              render acontece quando o foco muda, que é quando a vista
              muda (dentro de um enquadramento a câmera não anda
              sozinha). É o ÚLTIMO da coluna porque é o que cede: na tela
              estreita ele fica no pé da coluna — onde a tarja de baixo
              estava antes de sair do telefone —, como no canto de mesa,
              e a leitura desce controle → gesto → selo. */}
          {hud.selo && directorRef.current && selo(directorRef.current)}
        </div>
      )}

      {/* A BÚSSOLA (item 102) — o botão de zerar a orientação, filha
          DIRETA de .hud-root como todo overlay da casa (a regra do
          `.bare-mode` só alcança filhos diretos, e é ela que a apaga no
          `?shot=2` junto com o resto do HUD).

          FORA DO RODAPÉ DE PROPÓSITO: o rodapé é altura de CÂMERA — o
          retângulo útil o desconta —, e uma peça que entra e sai do
          fluxo mudaria o enquadramento no meio da sessão. Presa na
          borda direita à meia altura ela não desconta nada.

          MONTADA SEMPRE QUE A FASE A HOSPEDA, acesa ou não: a transição
          de opacidade precisa dos dois estados no DOM, e é o mesmo
          padrão da dica dos gestos, que apaga sem sair do lugar. Quem a
          torna inerte para o teclado quando apagada é o componente. */}
      {phase === 'atlas' && (
        <Bussola
          estado={bussola}
          onEndireitar={() => directorRef.current?.endireitarOrientacao()}
        />
      )}

      {/* A BARRA DE CONTROLES OU A FILEIRA DE ALÇAS — as duas moram em
          `BarraOuAlcas` porque são o MESMO assunto: onde as portas do HUD
          nascem. As duas são filhas DIRETAS de .hud-root (o fragmento não
          cria nó), como todo overlay da casa — é a regra do `.bare-mode`
          (`> *:not(.scene-canvas)`) que as apaga no `?shot=2`, e ela só
          alcança filhos diretos. */}
      <BarraOuAlcas
        hud={hud}
        alcas={alcas}
        chromeSumido={chromeSumido}
        maisAberto={maisAberto}
        onMaisAberto={setMaisAberto}
        gaveta={gaveta}
        alternarGaveta={alternarGaveta}
        ofereceFicha={ofereceFicha}
        // o filme guardado é LIDO do director na hora, sem canal novo: ele
        // só muda quando a FASE muda (é o portal que o escreve), e a fase já
        // re-renderiza o HUD inteiro. É o mesmo padrão da ficha, que lê
        // `efemerideViva` daqui.
        temFilmeGuardado={
          phase === 'atlas' && (directorRef.current?.momentoGuardado ?? null) !== null
        }
        instanteDaFoto={instanteDaFoto}
        escada={escada}
        tempo={tempo}
        inJourney={inJourney}
        paused={paused}
        rate={rate}
        quality={quality}
        play={play}
        filmeEmCartaz={filme}
        entrarNoAtlas={entrarNoAtlas}
        partirDoAtlas={partirDoAtlas}
        togglePause={togglePause}
        som={seloNosControles ? som : undefined}
        porPartir={porPartir}
        ciclarVelocidade={() => setRate(directorRef.current?.cyclePlaybackRate() ?? 1)}
        // filme sem galáxia a revelar (a viagem solar): o botão não nasce
        revealGalaxy={directorRef.current?.revealTime === null ? undefined : revealGalaxy}
        freeRoam={freeRoam}
        changeQuality={changeQuality}
        // A LINHA DE CONTEXTO (Lote 4, item 2) usa os MESMOS dois
        // caminhos que já existiam: `focarNoSistema` é o do botão
        // Sistema da ficha; `focarNoCorpo` é o mesmo verbo que
        // `escolherAlvo` chama para um corpo dentro do Atlas (a busca).
        focarNoSistema={() => directorRef.current?.focarNoSistema()}
        focarNoCorpo={(id) => directorRef.current?.focarNoCorpo(id, 'orbita')}
        // "Via Láctea": o MESMO destino do cartão dela na busca
        visitarViaLactea={() => {
          const lugar = LUGARES_DA_BUSCA.find((l) => l.id === 'via-lactea');
          if (lugar) escolherAlvo({ tipo: 'lugar', lugar }, directorRef.current);
        }}
        textoGrande={textoGrande}
      />

      {/* A GAVETA DE CAMADAS, e ela é a ÚNICA porta das camadas desde o
          item 61 (22/08) — em TODA fase que tem barra de controles
          (filme, voo livre e Atlas), com a mesma peça, o mesmo estado e a
          mesma URL. Filha DIRETA de .hud-root, como o
          painel de Ajustes e o véu: é assim que o ?shot=2 a esconde
          junto com o resto do HUD (a regra do .bare-mode só alcança
          filhos diretos). */}
      <Protecao mostrando={mostrando}>
        <GavetaDeCamadas
          aberta={montada === 'camadas' && hud.gaveta}
          ativa={gaveta === 'camadas' && hud.gaveta}
          onFechar={() => fecharGaveta('camadas')}
          escondidas={escondidas}
          onCamada={alternarCamada}
          galaxiaViva={quality.galaxiaViva}
          celular={celular}
        />
      </Protecao>

      {/* A MÁQUINA DO TEMPO ATRÁS DA ALÇA (item 62) — o MESMO
          `Relogio` do rodapé, só que numa gaveta, e só no telefone.
          Filha DIRETA de .hud-root como as outras. */}
      <Protecao mostrando={mostrando}>
        {alcas && hud.tempo && tempo && (
          <GavetaDoTempo
            aberta={montada === 'tempo'}
            ativa={gaveta === 'tempo'}
            onFechar={() => fecharGaveta('tempo')}
            tempo={tempo}
            acoes={acoesDoRelogio}
            celular={celular}
            instanteDaFoto={instanteDaFoto}
          />
        )}
      </Protecao>

      {/* A FICHA DO OBJETO (item 74) — a quarta gaveta, e a herdeira da
          antiga linha "em quadro". Filha DIRETA de .hud-root como as
          outras: é a regra do `.bare-mode` (`> *:not(.scene-canvas)`) que a
          apaga no `?shot=2`, e ela só alcança filhos diretos. */}
      <Protecao mostrando={mostrando}>
        <FichaDoObjeto
          aberta={montada === 'ficha' && hud.ficha}
          ativa={gaveta === 'ficha' && hud.ficha}
          onFechar={() => fecharGaveta('ficha')}
          alvo={escada.alvo}
          estrelaEmFoco={escada.degrau === 'estrela' ? escada.nome : null}
          estrela={estrelaEmFoco}
          lugar={lugarEmFoco}
          sonda={sondaEmFoco}
          cometa={cometaEmFoco}
          exoplaneta={exoplanetaEmFoco}
          jd={tempo?.jd ?? null}
          camara={camera}
          fonte={directorRef.current?.efemerideViva ?? null}
          podeAproximar={escada.podeAproximar}
          noSistema={escada.degrau === 'sistema'}
          onAproximar={() => directorRef.current?.aproximarDoCorpo()}
          onSistema={() => directorRef.current?.focarNoSistema()}
          // a vista dos anéis, pelo MESMO caminho do `?ver=aneis`
          onAneis={vistaDosAneis ? () => directorRef.current?.focarNoCorpo(vistaDosAneis, 'aneis') : null}
          relevoDaCor={directorRef.current?.relevoDaCor(corpoEmFoco) ?? null}
          // o fator do relevo QUE A TELA DESENHA neste corpo (item 232): a
          // ficha confessa o realçado; relido a cada troca de qualidade
          realceDoRelevo={directorRef.current?.realceDoRelevo(corpoEmFoco) ?? 1}
          // os ladrilhos que a tela usa na Terra: a ficha dela credita as fontes
          ladrilhosEmUso={corpoEmFoco === 'earth' && (directorRef.current?.ladrilhosDaTerra.emUso ?? false)}
          relevoDosLadrilhos={corpoEmFoco === 'earth' && (directorRef.current?.ladrilhosDaTerra.alturas ?? false)}
          nuvemFinaDosLadrilhos={corpoEmFoco === 'earth' && (directorRef.current?.ladrilhosDaTerra.nuvemFina ?? false)}
          onRelevoDaCor={(ligado) => {
            if (!corpoEmFoco) return;
            directorRef.current?.definirRelevoDaCor(corpoEmFoco, ligado);
            // o valor mora no corpo; o estado só força a ficha a reler
            setRelevoDaCor(ligado);
          }}
          celular={celular}
          fichaExpandida={fichaExpandida}
          onAlternarFichaExpandida={alternarFichaExpandida}
          textoGrande={textoGrande}
        />
      </Protecao>

      {/* A PALETA DE BUSCA (F3) — filha DIRETA de .hud-root, como todo
          overlay da casa. Fechar DESMONTA (precedente do Convite): é o
          que faz a consulta anterior não sobrar para a próxima abertura.
          O verbo vem da fase para as ESTRELAS: no Atlas a escolha
          enquadra, no voo livre ela voa. Um corpo do sistema sempre
          enquadra — de fora do Atlas, entrando nele (item 129). */}
      <Protecao mostrando={mostrando}>
        {montada === 'busca' && hud.busca && indice && (
          <PaletaDeBusca
            aberta={gaveta === 'busca'}
            onFechar={() => fecharGaveta('busca')}
            indice={indice}
            verbo={phase === 'atlas' ? 'enquadrar' : 'visitar'}
            onEscolher={(entrada) => {
              // a chegada é do DESTINO, não do caminho: cartão e linha digitada
              // leem a mesma tabela (`chegadaDaEntrada`); `0` é o degrau do
              // corpo SEM pino
              const raios = chegadaDaEntrada(entrada);
              escolherAlvo(entrada, directorRef.current, raios !== undefined ? 'corpo' : 'orbita', raios);
            }}
            celular={celular}
          />
        )}
      </Protecao>

      <Protecao mostrando={mostrando}>
        <Ajustes
          aberto={montada === 'ajustes'}
          ativo={gaveta === 'ajustes'}
          onFechar={() => fecharGaveta('ajustes')}
          qualidade={quality}
          onQualidade={changeQuality}
          onAmostras={trocarAmostras}
          onNebulosa={trocarNebulosa}
          onEscala={trocarEscala}
          onGas={trocarGas}
          onTerra={trocarTerra}
          onRelevo={trocarRelevo}
          onLadrilhos={trocarLadrilhos}
          onNuvensComVolume={trocarNuvensComVolume}
          onArTabelado={trocarArTabelado}
          onParticulas={trocarParticulas}
          onGalaxia={trocarGalaxia}
          onLaboratorio={trocarLaboratorio}
          onZerarLaboratorio={zerarLaboratorio}
          onPoeira={trocarPoeira}
          tom={tom}
          onTom={trocarTom}
          lente={modoDaLente}
          onLente={trocarLente}
          desenhoDasEstrelas={desenhoDasEstrelas}
          onDesenhoDasEstrelas={trocarDesenhoDasEstrelas}
          forcaDaLente={forcaDaLente}
          onForcaDaLente={trocarForcaDaLente}
          sujeiraDaLente={sujeiraDaLente}
          onSujeiraDaLente={trocarSujeiraDaLente}
          exposicao={exposicao}
          onExposicao={trocarExposicao}
          escalaUi={escalaUi}
          onEscalaUi={trocarEscalaUi}
          rotulos3d={rotulos3d}
          onRotulos3d={trocarRotulos3d}
          toqueNovo={toqueNovo}
          onToqueNovo={trocarToqueNovo}
          grao={grao}
          onGrao={trocarGrao}
          urlParaCopiar={() => urlParaCopiar().toString()}
          onReverConvite={
            hud.dicaDeVoo || phase === 'atlas'
              ? () => {
                  // SEM A SAÍDA DESENHADA (reaudito C3d): o tour aparece na
                  // hora, e esperar o painel recuar debaixo da régua o
                  // deixaria visível por baixo do tour (`fecharGavetaImovel`,
                  // `useGavetas.ts`).
                  fecharGavetaImovel('ajustes');
                  setConvite({ onde: phase === 'atlas' ? 'atlas' : 'voo', passo: 0 });
                }
              : undefined
          }
          onCreditos={(apoio) => {
            setCreditosNoApoio(apoio);
            alternarGaveta('creditos');
          }}
          celular={celular}
        />
      </Protecao>

      {/* OS CRÉDITOS — a sexta gaveta, aberta de Ajustes › Sessão (troca o
          painel pela folha deles, no mesmo lugar). */}
      <Protecao mostrando={mostrando}>
        <Creditos
          aberto={montada === 'creditos'}
          ativo={gaveta === 'creditos'}
          onFechar={() => fecharGaveta('creditos')}
          apoio={creditosNoApoio}
          celular={celular}
        />
      </Protecao>

      {/* O CONVITE — filho DIRETO de .hud-root como todo overlay da casa
          (a regra do .bare-mode só alcança filhos diretos). Cada fase
          tem o SEU: os três gestos do voo livre apontam a dica de voo,
          um por vez; as três linhas do Atlas vêm juntas, sem véu. */}
      {convite?.onde === 'voo' && hud.dicaDeVoo && (
        <Convite
          passo={convite.passo}
          onPasso={(n) => setConvite({ onde: 'voo', passo: n })}
          onFechar={fecharConvite}
        />
      )}
      {convite?.onde === 'atlas' && phase === 'atlas' && (
        <Convite
          passo={convite.passo}
          passos={
            telaDeToque() ? PASSOS_DO_CONVITE_DO_ATLAS_TOQUE : PASSOS_DO_CONVITE_DO_ATLAS
          }
          juntos
          onPasso={(n) => setConvite({ onde: 'atlas', passo: n })}
          onFechar={fecharConvite}
        />
      )}

      {/* tela de título / fim — montada desde o primeiro frame; no boot
          ela só aparece quando o desfecho da tela de carga acaba e o motor
          já pinta o Sol, e entra POR CIMA, na mesma fusão em que o quadro
          final da carga se dissolve no Sol */}
      <TitleVeil
        visible={hud.veuDeTitulo && !cargaCobre}
        mode={phase === 'end' ? 'end' : 'intro'}
        onPlay={play}
        onExplore={freeRoam}
        onAtlas={entrarNoAtlas}
        filmeEmCartaz={filme}
      />

      {/* VÉU DO ATLAS — a entrada e a saída não são travessia física: o
          véu fecha, a câmera é reposta e o véu abre. A opacidade vem por
          custom property do Director (`--veu-atlas`), que é quem sabe
          quando a troca aconteceu; sob reduced-motion ela nunca sai de 0
          e a troca é instantânea. Fade, não pulso. */}
      <div className="atlas-veu" aria-hidden="true" />

      {/* a tela de carregamento do rodízio (por cima de tudo até o fim
          do desfecho). Em ?shot=2 ela nem monta: esconder por CSS deixaria
          a cena disputando a GPU com a captura que a medição depende */}
      {/* a camada volta A MONTAR quando a falha chega depois do boot: ela
          desmonta no fim da saída, e sem o segundo termo o contexto
          perdido e a exceção em quadro não tinham onde aparecer (medido
          em 21/08: tela congelada, HUD inteiro no ar, nada dito). `emVoo`
          muda a copy e tira a cena — a viagem começou. */}
      {(carga !== 'fora' || loaderState === 'error') && !bareMode && (
        <TelaDeCarga
          etapa={loaderFixo ?? loadStage}
          estado={loaderState}
          foto={shotMode}
          reduzido={movimentoReduzido}
          erro={loadError}
          maisLeve={enderecoDoRecomeco(contextoPerdido, quality.tier, new URL(window.location.href)) !== null}
          emVoo={phase !== 'loading'}
          pularOpcional={pularOpcional}
          onRetry={recomecar}
          aoSair={setCarga}
          motorPronto={motorPronto}
          cenaInteira={preparaSobACapa ? terraInteira : partidaToca ? aberturaPronta : undefined}
          cenaMostravel={preparaSobACapa ? terraMostravel : undefined}
          cenaSemFolga={preparaSobACapa ? terraSemFolga : undefined}
          desfechoInteiroNaVolta={preparaSobACapa}
          chegada={preparaSobACapa ? chegadaDaCapa : undefined}
        />
      )}
    </div>
  );
}
