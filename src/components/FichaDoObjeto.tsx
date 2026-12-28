// ============================================================
// A FICHA DO OBJETO — o painel que o dono procurava (item 74).
//
// PALAVRAS DELE, 22/08: *"o 'em quadro' no projeto atlas orbital havia um
// elemento grande do HUD cheio de informacoes incriveis sobre os objetos
// selecionados. onde isso foi parar?"*. A resposta medida foi: nunca veio.
// O painel era o `Sidebar.tsx` do doador, 778 linhas, e a fusão trouxe a
// MECÂNICA do Atlas e deixou o CONTEÚDO para trás.
//
// ESTE ARQUIVO SÓ DESENHA. Toda a montagem — que linha existe, que unidade
// ela usa, de onde o número veio — mora em `lib/atlas/ficha.ts`, sem three e
// sem React. É a fronteira que o `docs/NORTE.md` nomeia como o
// anti-padrão do doador, onde vis-viva, parser de sobrescrito e layout
// dividiam o mesmo corpo.
//
// ELA É A QUARTA `.hud-dialogo`. Ajustes, Camadas e Busca já se penduram na
// barra medida, encostados à direita, com o mesmo teto; a ficha entra na
// mesma régua e só declara a largura dela. Nasce em `useDialogFocus`, o que
// faz o juiz de a11y julgar as quatro promessas do diálogo (o foco entra,
// fica preso, Esc fecha, volta ao gatilho) sem uma linha a mais.
//
// O CABEÇALHO É O "EM QUADRO": o nome do alvo, a CLASSE dele ao lado e os
// dois gestos da escada, no topo fixo da ficha. Sem seleção não há ficha, e
// sem ficha nada ocupa aquele canto.
//
// O DADO CHEGA NA PRIMEIRA ABERTURA, nunca no boot: são dois arquivos, o
// `corpos.json` (61 KB, o pt-BR e a órbita) e o `texturas.json` (110 KB, que o
// mundo já baixou ao entrar no Atlas e o navegador serve do cache). Quem
// nunca abre a ficha não paga um byte. A memoização é a mesma de
// `buscarManifestUmaVez` — uma promessa por URL, guardada no módulo.
//
// E O "AGORA" RELÊ NO `onTempo`, nunca no laço de quadro (anti-padrão 3 do
// `docs/NORTE.md`): o `jd` chega por prop, na cadência do mostrador da máquina
// do tempo — a mesma do relógio do rodapé, então a ficha e o relógio nunca
// contam instantes diferentes. Desde o relógio de 20/11 essa cadência é o
// SEGUNDO enquanto o relógio anda ao vivo (era o minuto desde 24/08, e 4 Hz
// antes — ver `mesmoMostrador`); na viagem em degrau rápido, até 4 por
// segundo, porque ali o que o relógio escreve muda a cada conferência.
// ============================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useDialogFocus, gatilhoDoDialogo } from '../lib/dialogFocus';
import { t } from '../lib/idioma';
import { useIdioma } from '../hooks/useIdioma';
import { useDicaPresa } from '../hooks/useDicaPresa';
import { useRealce } from '../hooks/useRealce';
import { Ajuda } from './Ajuda';
import { Glossario } from './Glossario';
import { CabecalhoDoPainel } from './CabecalhoDoPainel';
import { Icone } from './Icone';
import { Sanfona } from './Sanfona';
import type { CorpoNoJson, CorposDoAtlas, FonteDaFicha, IdDeSecao, LinhaDaFicha } from '../lib/atlas/ficha';
import {
  montarFicha,
  montarFichaDeCometa,
  montarFichaDeEstrela,
  montarFichaDeExoplaneta,
  montarFichaDeLugar,
  montarFichaDeSonda,
} from '../lib/atlas/ficha';
import { estrelaVisitavelPorNome } from '../lib/atlas/estrelasVisitaveis';
import type { Sonda } from '../lib/sondas';
import type { Cometa } from '../lib/cometas';
import type { Exoplaneta, SistemaPlanetario } from '../lib/exoplanetas';
import type { LugarDoCeu } from '../lib/lugaresDoFilme';
import type { NamedStar } from '../three/config';
import type { ManifestDeTexturas } from '../three/world/corpos/texturas';
import { PROCEDENCIA } from '../three/selo';
import { chaveDoAlvo, corpoDoAlvo, type AlvoEmFoco } from '../lib/alvoEmFoco';

/** Acima disso uma frase não cabe nos 60% da coluna de valor sem virar
 *  uma palavra por linha — a linha empilha inteira (`.larga`, 04-atlas.css)
 *  em vez de espremer. O número é medido, não gosto: "317,83× Terra" tem
 *  14 caracteres e cabe; "definição" ou uma frase de contexto passam
 *  fácil dos 24. */
const LIMIAR_DA_LINHA_LARGA = 24;

/** As três seções que só existem depois que `corpos.json`/`texturas.json`
 *  chegam (Agora/Físico/Órbita/Céu nascem com o resto e nunca assentam
 *  — C3b do reaudit, `docs/PLANO-MOTION-UI.md` §12). */
const SECOES_DO_ASSENTAMENTO = new Set<IdDeSecao>(['contexto', 'curiosidades', 'imagem']);

/**
 * OS DOIS ARQUIVOS DA FICHA, cada um com a sua promessa única. Módulo e não
 * estado: duas fichas abertas em sequência (ou o StrictMode montando duas
 * vezes em dev) pedem o mesmo arquivo, e o segundo pedido tem de encontrar o
 * primeiro em voo. Falha NÃO fica grudada: a promessa é limpa, e a próxima
 * abertura tenta de novo — o precedente é o `RECARGAS_ATE_DESISTIR` das
 * texturas, onde um 404 transitório matava o globo a sessão inteira.
 *
 * O SEGUNDO ARQUIVO É O MANIFESTO DE TEXTURAS (item 74, parte B), e ele é
 * quase de graça: o mundo já o baixou ao entrar no Atlas, pela mesma URL, e
 * o navegador o serve do cache. São 110 KB, e a alternativa — copiar a
 * `origem` de cada corpo para dentro do `corpos.json` — seria a mesma
 * procedência escrita em dois artefatos.
 */
const emVoo = new Map<string, Promise<unknown>>();

function buscarUmaVez<T>(caminho: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}${caminho}`;
  const anterior = emVoo.get(url) as Promise<T> | undefined;
  if (anterior) return anterior;
  const nova = fetch(url)
    .then((resposta) => {
      if (!resposta.ok) throw new Error(`${caminho} indisponível (${resposta.status})`);
      return resposta.json() as Promise<T>;
    })
    .catch((erro: Error) => {
      emVoo.delete(url);
      throw erro;
    });
  emVoo.set(url, nova);
  return nova;
}

export function FichaDoObjeto({
  aberta,
  ativa,
  onFechar,
  alvo,
  estrelaEmFoco,
  estrela,
  lugar = null,
  sonda = null,
  cometa = null,
  exoplaneta = null,
  jd,
  camaraUa,
  fonte,
  podeAproximar,
  noSistema,
  onAproximar,
  onSistema,
  onAneis = null,
  relevoDaCor,
  onRelevoDaCor,
  realceDoRelevo,
  ladrilhosEmUso,
  relevoDosLadrilhos,
  nuvemFinaDosLadrilhos,
  celular = false,
  fichaExpandida = false,
  onAlternarFichaExpandida,
}: {
  aberta: boolean;
  /** o FECHAMENTO LÓGICO (`gaveta === 'ficha'`), para o foco — distinto
   *  de `aberta` (presença): ver `GavetaDeCamadas` (E2, PLANO-MOTION-UI.md
   *  §12.5 C1.2) */
  ativa: boolean;
  onFechar: () => void;
  /** o ALVO em foco (classe + id) — a escada é a única escritora dele */
  alvo: AlvoEmFoco | null;
  /** o NOME da estrela em foco, quando o foco é estelar */
  estrelaEmFoco: string | null;
  /** a LINHA do catálogo daquele nome — `null` para o centro galáctico,
   *  que é foco e não é estrela nomeada (a ficha dele fica só no cabeçalho) */
  estrela: NamedStar | null;
  /** o LUGAR do céu em foco (céu profundo, 12/11) — a linha da tabela,
   *  com a ficha própria (`montarFichaDeLugar`); `null` fora dele */
  lugar?: LugarDoCeu | null;
  /** a SONDA em foco (pilar 4, 12/11) — `montarFichaDeSonda`, viva no
   *  instante mostrado; `null` fora dela */
  sonda?: Sonda | null;
  /** o COMETA em foco (pilar 4, 12/11) — `montarFichaDeCometa`, viva no
   *  instante mostrado; `null` fora dele */
  cometa?: Cometa | null;
  /** o EXOPLANETA em foco (12/11) e o sistema dele — `montarFichaDeExoplaneta` */
  exoplaneta?: { planeta: Exoplaneta; sistema: SistemaPlanetario } | null;
  /** o instante MOSTRADO pela máquina do tempo */
  jd: number | null;
  /** onde a CÂMERA está, em eclíptica heliocêntrica UA — `null` fora do
   *  Atlas, e aí a linha do "daqui" some */
  camaraUa: readonly [number, number, number] | null;
  /** a efeméride viva; `null` até ela chegar pela rede */
  fonte: FonteDaFicha | null;
  /** o corpo em foco tem degrau abaixo (mesh resolvido)? */
  podeAproximar: boolean;
  /** já estamos no enquadramento de abertura? (o botão some) */
  noSistema: boolean;
  onAproximar: () => void;
  onSistema: () => void;
  /** a vista dos anéis do corpo em foco (16/11) — `null` onde ele não tem e
   *  dentro dela */
  onAneis?: (() => void) | null;
  /** o interruptor do relevo fingido da cor (rochoso com foto e sem mapa
   *  de relevo); `null` onde ele não existe — e o botão nem aparece */
  relevoDaCor: boolean | null;
  onRelevoDaCor: (ligado: boolean) => void;
  /** o fator das alturas que a tela desenha neste corpo (item 232) — 1 é
   *  o relevo medido; o realçado da Terra a ficha confessa */
  realceDoRelevo: number;
  /** os ladrilhos que a tela usa na Terra (e se o chão já sobe em 3D):
   *  a ficha dela credita as fontes baixadas */
  ladrilhosEmUso: boolean;
  relevoDosLadrilhos: boolean;
  nuvemFinaDosLadrilhos: boolean;
  /** alça de arrasto no cabeçalho (`CabecalhoDoPainel`) — só na folha do celular */
  celular?: boolean;
  /** compacta (`false`) ou expandida (`true`) — no celular sempre, e na
   *  mesa também numa janela BAIXA (B2, 09/09; `janelaBaixa` abaixo);
   *  fora das duas a mesa ignora as duas props (Lote 5, PLAN-UI.md §7) */
  fichaExpandida?: boolean;
  /** o toque em "Detalhes"/"Recolher" — `useGavetas().alternarFichaExpandida` */
  onAlternarFichaExpandida?: () => void;
  /** o texto grande (`ehTextoGrande`/`uiScale.ts`) — a ficha não o lê
   *  mais desde 12/11 (o cabeçalho da compacta mede o próprio espaço por
   *  `@container`, 09-celular.css); falta tirar a passagem em `App.tsx`. */
  textoGrande: boolean;
}) {
  // NÃO MODAL PARA O TECLADO (dialogFocus.ts): a ficha é o painel da
  // SELEÇÃO, e o mouse já pode escolher outro corpo com ela aberta
  // (a exceção em `director/gestos.ts`) — sem `modal: false` o Tab
  // ficaria preso e o `aria-modal` mentiria um bloqueio que o clique
  // nunca respeitou.
  // No toque o foco entra na CAIXA, como na busca: no botão de detalhes ele
  // acendia o anel azul sem ninguém ter usado o teclado.
  const dialogo = useDialogFocus('ficha', ativa, onFechar, {
    modal: false,
    focoInicial: celular || window.matchMedia?.('(pointer: coarse)').matches ? 'caixa' : 'primeiro',
  });
  const idioma = useIdioma();
  // A DICA PRESA (redesenho, 06/09) — o mesmo padrão de Ajustes e das
  // gavetas: fixar uma "?" apaga a de cima, clique fora do diálogo
  // desfixa, e Esc desfixa ANTES de fechar a ficha.
  const { presa: dicaPresa, alternar: alternarDica, limpar: limparDica, aoTeclarEsc } = useDicaPresa();
  const [corpos, setCorpos] = useState<Map<string, CorpoNoJson> | null>(null);
  const [texturas, setTexturas] = useState<ManifestDeTexturas | null>(null);
  // AS DUAS FALHAS VISÍVEIS (Lote 5, PLAN-UI.md §9) — um booleano por
  // arquivo, e não um só: `corpos.json` alimenta contexto/curiosidades/
  // parte da órbita, `texturas.json` alimenta a imagem, e podem falhar
  // em momentos diferentes (o segundo é quase de graça, o cache do
  // navegador; o primeiro é rede de verdade). "Tentar de novo" zera SÓ o
  // booleano dele: a condição do efeito abaixo (`!corpos && !erroCorpos`)
  // volta a valer, e `buscarUmaVez` já apaga a entrada de `emVoo` no
  // próprio catch — o fetch novo é automático, não precisa de contador.
  const [erroCorpos, setErroCorpos] = useState(false);
  const [erroTexturas, setErroTexturas] = useState(false);
  /**
   * QUE SEÇÕES ESTÃO ABERTAS — e de QUE corpo, no mesmo estado.
   *
   * Duas armadilhas moram aqui, e o formato as fecha as duas:
   *
   * 1. `null` é o estado de NASCENÇA (a primeira seção aberta, as outras
   *    fechadas). Guardar a lista explícita desde o começo faria quem FECHA
   *    a primeira seção vê-la reabrir sozinha, porque "lista vazia" e
   *    "ainda não mexi" seriam a mesma coisa.
   * 2. O `corpo` viaja JUNTO em vez de um efeito zerar a lista quando o
   *    foco troca. Efeito que chama `setState` no corpo dele é render em
   *    cascata (e o lint da casa o proíbe, com razão): trocar de alvo
   *    desenharia uma vez com as seções do alvo ANTERIOR e só então
   *    corrigiria. Comparando aqui, o primeiro desenho já é o certo.
   */
  const [abertas, setAbertas] = useState<{
    corpo: string | null;
    secoes: readonly IdDeSecao[];
  } | null>(null);
  const [introducaoExpandida, setIntroducaoExpandida] = useState<string | null>(null);
  const corpoId = corpoDoAlvo(alvo);
  // a CHAVE do alvo (`classe:id`), a mesma de toda a casa: as seções e o
  // pulso de um alvo não passam ao outro, e o nome traduzido não conta
  const chave = alvo ? chaveDoAlvo(alvo) : null;
  const escolhidas = abertas && abertas.corpo === chave ? abertas.secoes : null;
  // A CONFIRMAÇÃO DA ESCOLHA (C3b, reaudit) — o ID ESTÁVEL do alvo, nunca
  // o nome/classe traduzidos: trocar de idioma muda o TEXTO sem trocar de
  // alvo, e não é escolha nenhuma para realçar. O MESMO número vai para o
  // nome e para a classe (acendem juntos); `BarraOuAlcas.tsx` realça o
  // `foco` que o Director publica no mesmo instante, para a migalha de
  // pão confirmar no mesmo quadro sem compartilhar estado React nenhum.
  const vezesAlvo = useRealce(chave);

  // A CARGA COMEÇA NA PRIMEIRA ABERTURA. `aberta` na lista de dependências
  // e não `corpoId`: trocar de corpo com a ficha fechada não pede rede.
  useEffect(() => {
    if (!aberta) return;
    let vivo = true;
    // SEM OS JSONs A FICHA CONTINUA ÚTIL: raio, gravidade, escape, distância
    // e velocidade não dependem deles. O que falta é a órbita, a prosa e a
    // procedência da imagem — e cada uma some sozinha, sem linha a explicar.
    if (!corpos && !erroCorpos) {
      buscarUmaVez<CorposDoAtlas>('data/atlas/corpos.json')
        .then((doc) => {
          if (vivo) setCorpos(new Map(doc.corpos.map((c) => [c.id, c])));
        })
        .catch(() => {
          if (vivo) setErroCorpos(true);
        });
    }
    if (!texturas && !erroTexturas) {
      buscarUmaVez<ManifestDeTexturas>('data/atlas/texturas.json')
        .then((doc) => {
          if (vivo) setTexturas(doc);
        })
        .catch(() => {
          if (vivo) setErroTexturas(true);
        });
    }
    return () => {
      vivo = false;
    };
  }, [aberta, corpos, erroCorpos, texturas, erroTexturas]);

  // O ASSENTAMENTO DOS DADOS (C3b, reaudit) — o esqueleto cobre só o que
  // depende dos dois arquivos (introdução + `SECOES_DO_ASSENTAMENTO`); a
  // conta é a MESMA do esqueleto lá embaixo. O `ref` guarda o valor do
  // quadro anterior para achar a BORDA DE SUBIDA (false→true) — o único
  // instante em que os dois arquivos ACABARAM de chegar. Sem o `ref`,
  // trocar de alvo já carregado (`semEsqueleto` continua `true` o tempo
  // todo) não teria borda nenhuma, e é exatamente esse o ponto: só a
  // PRIMEIRA chegada assenta, nunca uma troca de alvo.
  const semEsqueleto =
    !corpoId || (Boolean(corpos || erroCorpos) && Boolean(texturas || erroTexturas));
  const semEsqueletoAntes = useRef(semEsqueleto);
  const dadosAcabaramDeChegar = semEsqueleto && !semEsqueletoAntes.current;
  semEsqueletoAntes.current = semEsqueleto;

  const ficha = useMemo(
    () =>
      corpoId
        ? montarFicha({
            id: corpoId,
            jd,
            fonte,
            editorial: corpos?.get(corpoId) ?? null,
            texturas,
            camaraUa,
            realceDoRelevo,
            ladrilhosEmUso,
            relevoDosLadrilhos,
            nuvemFinaDosLadrilhos,
          })
        : sonda
          ? montarFichaDeSonda(sonda, jd)
          : cometa
          ? montarFichaDeCometa(cometa, jd, fonte)
          : exoplaneta
          ? montarFichaDeExoplaneta(exoplaneta.planeta, exoplaneta.sistema, estrelaVisitavelPorNome(exoplaneta.sistema.estrela))
          : lugar
          ? montarFichaDeLugar(lugar)
          : estrelaEmFoco
            ? montarFichaDeEstrela(estrelaEmFoco, estrela)
            : null,
    // `idioma` entra na lista porque a ficha é TEXTO: rótulos, títulos
    // de seção e a palavra da classe saem do dicionário, e sem ele o
    // memo devolveria a ficha da língua anterior (item 130). O lint não
    // vê a dependência porque ela chega pelo dicionário, não pelo nome.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [corpoId, estrelaEmFoco, estrela, lugar, sonda, cometa, exoplaneta, jd, fonte, corpos, texturas, camaraUa, realceDoRelevo, ladrilhosEmUso, relevoDosLadrilhos, nuvemFinaDosLadrilhos, idioma]
  );

  // A primeira descrição aparece uma única vez, acima das seções de dados.
  const contexto = ficha?.secoes.find((s) => s.id === 'contexto');
  const secaoDaIntroducao = contexto ?? ficha?.secoes.find((s) => s.id === 'curiosidades');
  const introducao = secaoDaIntroducao?.linhas[0];

  /**
   * A LINHA DA COMPACTA (fix, 09/09) — "rótulo · valor" sob o nome, a
   * única coisa que a compacta (§7, 8,5rem) mostra além do cabeçalho e
   * da escada. PREFERE a seção "agora" (`lib/atlas/ficha.ts`): quando
   * ela existe é sempre a PRIMEIRA seção montada, e a primeira linha
   * dela é sempre a distância ao pai (Sol, ou Terra para a Lua) — a
   * mesma pergunta que "prefira a distância" pede, sem procurar texto
   * por rótulo (que mudaria de língua). SEM "agora" (a ficha de
   * ESTRELA, que não tem essa seção, ou um corpo cuja efeméride ainda
   * não respondeu), cai na primeira linha da primeira seção que
   * houver. Sem seção nenhuma, `null` — a compacta não desenha
   * esqueleto, então sem dado não sai linha nenhuma.
   */
  const resumoCompacto = useMemo(() => {
    const secao = ficha?.secoes.find((s) => s.id === 'agora') ?? ficha?.secoes[0];
    return secao?.linhas[0] ?? null;
  }, [ficha]);

  /**
   * O FOCO SEGUE O TOQUE (Lote 5, PLAN-UI.md §7): ao expandir, para
   * "Recolher"; ao recolher, para "Detalhes". SÓ quando a troca acontece
   * com a ficha JÁ aberta — a guarda `prev.aberta` é o que distingue
   * "acabou de expandir" de "acabou de abrir compacta" (que também muda
   * `fichaExpandida` de `true`, se sobrou de uma sessão anterior, para
   * `false` — e aí quem manda é `useDialogFocus`, não este efeito).
   */
  const detalhesRef = useRef<HTMLButtonElement>(null);
  const recolherRef = useRef<HTMLButtonElement>(null);
  const transicaoAnterior = useRef({ aberta, fichaExpandida });
  useEffect(() => {
    const anterior = transicaoAnterior.current;
    transicaoAnterior.current = { aberta, fichaExpandida };
    if (!celular || !aberta || !anterior.aberta || anterior.fichaExpandida === fichaExpandida) {
      return;
    }
    (fichaExpandida ? recolherRef : detalhesRef).current?.focus();
  }, [celular, aberta, fichaExpandida]);

  /**
   * RECOLHER VOLTA A ROLAGEM AO TOPO (13/11, crítica de visitante): a
   * compacta é `overflow: hidden`, que ainda é um rolo, e a rolagem da
   * expandida sobrevivia presa no máximo da compacta (8 px a 390 px,
   * Halley) — o cabeçalho `sticky` ficava parado e a linha "rótulo ·
   * valor" subia 8 px por baixo do nome, cortada ao meio. Antes da
   * pintura, para a compacta nascer igual à de quem nunca expandiu.
   */
  const { ref: refDaFicha } = dialogo;
  useLayoutEffect(() => {
    if (!fichaExpandida && refDaFicha.current) refDaFicha.current.scrollTop = 0;
  }, [fichaExpandida, refDaFicha]);

  /**
   * A JANELA BAIXA (B2, 09/09) — mesmo limiar que a paisagem baixa já usa
   * (`06-responsivo.css`, "`@media (max-height: 480px) and (orientation:
   * landscape)`"): abaixo dela a ficha CHEIA da mesa (coluna à direita,
   * largura própria) domina a tela — medido a 844×390. SEM a cláusula de
   * orientação aqui: ela só entra em jogo onde `celular` já é falso
   * (largura > 760 px), e uma janela mais larga que alta com esta altura
   * já É paisagem, por definição — repeti-la não mudaria nada.
   * `matchMedia` COM OUVINTE, o mesmo padrão de `useCelular.ts`: o juiz de a11y redimensiona a janela no meio da
   * sessão, e uma leitura sem ouvinte ficaria presa no tamanho do boot.
   */
  const [janelaBaixa, setJanelaBaixa] = useState(
    () => window.matchMedia?.('(max-height: 480px)').matches ?? false
  );
  useEffect(() => {
    const consulta = window.matchMedia('(max-height: 480px)');
    const ouvir = () => setJanelaBaixa(consulta.matches);
    ouvir();
    consulta.addEventListener('change', ouvir);
    return () => consulta.removeEventListener('change', ouvir);
  }, []);

  /**
   * A FILEIRA DE BOTÕES NÃO QUEBRA (gosto do dono; 15/11, com o terceiro
   * botão "Anéis"): medida aqui, porque só o navegador sabe se o rótulo
   * de cada língua cabe. Sem o atributo, a fileira é a de sempre; com
   * ele, cada degrau do CSS (`04-atlas.css`) aperta mais um pouco, só
   * enquanto a fileira ainda transborda. Antes da pintura.
   */
  const escadaRef = useRef<HTMLDivElement>(null);
  const temFicha = ficha !== null;
  const temAneis = onAneis !== null;
  useLayoutEffect(() => {
    const fileira = escadaRef.current;
    if (!fileira) return;
    const ajustar = () => {
      fileira.removeAttribute('data-apertada');
      for (let degrau = 1; degrau <= 3 && fileira.scrollWidth > fileira.clientWidth; degrau++) {
        fileira.dataset.apertada = String(degrau);
      }
    };
    ajustar();
    const observador = new ResizeObserver(ajustar);
    // a fileira e cada botão: o texto que cresce (`ui`) muda o botão, não a fileira
    for (const no of [fileira, ...fileira.children]) observador.observe(no);
    return () => observador.disconnect();
    // o que muda a fileira: os botões que existem e a língua — nunca o
    // `jd` ou a câmera, que remontam a ficha sem tocá-la
  }, [aberta, temFicha, podeAproximar, noSistema, temAneis, idioma, celular, fichaExpandida]);

  if (!aberta || !ficha) return null;
  const secoes = ficha.secoes
    .map((secao) => secao === secaoDaIntroducao ? { ...secao, linhas: secao.linhas.slice(1) } : secao)
    .filter((secao) => secao.linhas.length > 0);
  const primeira = secoes[0]?.id;
  const introducaoAberta = introducaoExpandida === ficha.id;
  // A COMPACTA (Lote 5, §7 + B2, 09/09): existe no celular OU numa
  // janela BAIXA da mesa (`compactavel`) — as duas são "onde a ficha
  // cheia não cabe sem cobrir o quadro". Fora delas a mesa sempre mostra
  // o conteúdo cheio (introdução, seções, esqueleto, erro).
  const compactavel = celular || janelaBaixa;
  const compacta = compactavel && !fichaExpandida;

  return (
    <div
      className="hud-cartao hud-dialogo atlas-ficha"
      // O ESTADO NO PRÓPRIO NÓ (Lote 5, PLAN-UI.md §7 + B2, 09/09) — no
      // celular sempre, e na mesa também numa janela BAIXA
      // (`compactavel`); fora dos dois a mesa não tem o atributo. No
      // celular é ele que `09-celular.css` lê para trocar altura fixa
      // por teto rolável (`--ficha-compacta-altura`, só ali — a mesa
      // nunca lê essa variável); na mesa a altura já é a do conteúdo,
      // sem regra a mais. Os juízes podem ler o atributo para saber qual
      // dos dois está na tela.
      data-ficha-estado={compactavel ? (fichaExpandida ? 'expandida' : 'compacta') : undefined}
      aria-label={t('ficha.aria', { nome: ficha.nome })}
      {...dialogo}
      onClick={() => {
        // CLIQUE EM QUALQUER LUGAR DA FICHA desfixa a dica presa — o "?"
        // que a fixou já parou o próprio clique (`stopPropagation`), então
        // só chega aqui quem clicou fora dela (doutrina de `Ajustes.tsx`).
        if (dicaPresa) limparDica();
      }}
      // ESC COM DICA PRESA desfixa e NÃO fecha o diálogo (`aoTeclarEsc`,
      // `hooks/useDicaPresa.ts`).
      onKeyDownCapture={aoTeclarEsc}
    >
      {/* O CABEÇALHO ÚNICO (Lote 2b, PLAN-UI.md §3.5): a classe ("Planeta")
          é o EYEBROW — 11 px caixa alta, acima do nome — e é ela que leva
          o "?" (o mesmo de sempre, explicando os selos de procedência e o
          "×Terra" das linhas). O nome vem no `titulo`, e o `role="status"`
          continua nele: trocar de alvo é notícia para quem ouve a tela, e
          os botões (fora do título) não são relidos a cada troca. As duas
          classes (`atlas-ficha-nome`/`atlas-ficha-classe`) SOBREVIVEM ao
          componente novo: `busca-smoke.mjs` e `a11y.mjs` leem o texto por
          elas — por isso o `key`/`realce-texto` da confirmação (C3b,
          reaudit) mora num `<span>` FILHO, nunca nestes dois: o `role=
          "status"`/`aria-live` do nome precisa do elemento ESTÁVEL, e o
          texto lido por `textContent` não muda com o filho a mais. */}
      <CabecalhoDoPainel
        eyebrow={
          <span className="atlas-ficha-classe">
            <span key={vezesAlvo} className={vezesAlvo > 0 ? 'realce-texto' : undefined}>
              {ficha.classe}
            </span>
          </span>
        }
        titulo={
          <span className="atlas-ficha-nome" role="status" aria-live="polite">
            <span key={vezesAlvo} className={vezesAlvo > 0 ? 'realce-texto' : undefined}>
              {ficha.nome}
            </span>
          </span>
        }
        ajuda={
          <Ajuda
            id="ficha"
            rotulo={ficha.nome}
            texto={t('ficha.ajuda')}
            presa={dicaPresa === 'ficha'}
            onAlternar={() => alternarDica('ficha')}
          />
        }
        // "DETALHES"/"RECOLHER" (Lote 5, §7 + B2, 09/09) — existe onde a
        // ficha é `compactavel` (celular OU janela baixa da mesa); a
        // prop `acoes` já é o lugar do `CabecalhoDoPainel` para botões
        // extras entre o "?" e o fechar, então nem esse componente
        // precisa mudar. O `ref` é o alvo do foco ao trocar de estado
        // SÓ no celular (o efeito lá em cima: na mesa o clique do mouse
        // já deixa o foco no próprio botão, sem gesto de arrasto que
        // precise repô-lo); na compacta do celular o botão é só o
        // chevron (09-celular.css — na mesa o botão sempre mostra o
        // texto), e o `aria-label` diz a ação inteira.
        acoes={
          compactavel ? (
            <button
              type="button"
              ref={fichaExpandida ? recolherRef : detalhesRef}
              className="atlas-ficha-detalhes"
              aria-expanded={fichaExpandida}
              aria-label={t(fichaExpandida ? 'ficha.recolherAria' : 'ficha.detalhesAria')}
              onClick={() => onAlternarFichaExpandida?.()}
            >
              <span className="atlas-ficha-detalhes-texto">
                {t(fichaExpandida ? 'ficha.recolher' : 'ficha.detalhes')}
              </span>
              <Icone nome={fichaExpandida ? 'chevronBaixo' : 'chevronCima'} tamanho={16} />
            </button>
          ) : undefined
        }
        onFechar={onFechar}
        rotuloFechar={t('ficha.fechar')}
        celular={celular}
      />

      {/* A LINHA DA COMPACTA (fix, 09/09) — "rótulo · valor" sob o
          nome, só nela: a expandida e a mesa já mostram o mesmo dado
          dentro da seção "Agora". Sem esqueleto quando falta: `null`
          simplesmente não desenha nada (comentário do `useMemo`). */}
      {compacta && resumoCompacto && (
        <p className="atlas-ficha-resumo">
          {comMaiuscula(resumoCompacto.rotulo)} · <strong>{resumoCompacto.valor}</strong>
        </p>
      )}

      {/* OS DOIS GESTOS DA ESCADA são AÇÕES, não alternância — nenhum
          dos dois fica "ligado" depois do clique. Até aqui vestiam a
          classe do segmentado (`.ajustes-seg`, redesenho de 06/09), a
          MESMA de um grupo de ESCOLHA como Ajustes — o par tinha a
          fantasia errada. Agora são `.hud-btn small`, o botão de ação
          de sempre (o mesmo de "⌕ Buscar"/"⧉ Camadas" na barra); o
          `Segmentado` (`components/Segmentado.tsx`) não muda. */}
      <div className="atlas-ficha-escada" ref={escadaRef}>
        {podeAproximar && (
          <button
            type="button"
            className="hud-btn small atlas-ficha-visitar"
            onClick={() => {
              onAproximar();
              // o botão some ao chegar de perto: o foco fica na ficha (como no "Anéis")
              refDaFicha.current?.focus({ preventScroll: true });
            }}
            aria-label={t('ficha.aproximarAria', { nome: ficha.nome })}
          >
            <Icone nome="aproximar" tamanho={16} />
            {/* `<span>` (C2): a pressão afunda o filho, não o botão. */}
            <span>{t('ficha.aproximar')}</span>
          </button>
        )}
        {onAneis && (
          <button
            type="button"
            className="hud-btn small hud-btn--discreto"
            onClick={() => {
              onAneis();
              // o botão some na vista dos anéis: o foco fica na ficha, e o Esc a
              // fecha e depois sobe a escada (sem isto ia ao corpo da página,
              // e com a ficha aberta o Esc não fazia nada)
              refDaFicha.current?.focus({ preventScroll: true });
            }}
            aria-label={t('ficha.aneisAria', { nome: ficha.nome })}
          >
            <Icone nome="anel" tamanho={16} />
            <span>{t('ficha.aneis')}</span>
          </button>
        )}
        {!noSistema && (
          <button
            type="button"
            className="hud-btn small hud-btn--discreto"
            onClick={() => {
              onSistema();
              // o botão some na vista do sistema: o foco fica na ficha (como no "Anéis")
              refDaFicha.current?.focus({ preventScroll: true });
            }}
            aria-label={t('ficha.sistemaAria')}
          >
            <Icone nome="sistema" tamanho={16} />
            <span>{t('ficha.sistema')}</span>
          </button>
        )}
      </div>

      {/* A COMPACTA PARA AQUI (Lote 5, §7): alça, nome, Detalhes/✕ (no
          cabeçalho acima) e a escada (acima) — nada de introdução,
          seções, esqueleto ou erro, que não têm onde caber em 8,5rem e
          não são o que a compacta promete mostrar. */}
      {!compacta && (
        <>
          {introducao && (
            <div
              className={
                'atlas-ficha-intro-bloco' +
                (dadosAcabaramDeChegar ? ' atlas-ficha-assenta' : '')
              }
            >
              <dl className="atlas-ficha-intro" id="ficha-introducao">
                <dt>
                  <Glossario texto={comMaiuscula(introducao.rotulo)} />
                </dt>
                <dd>
                  <p className={introducaoAberta ? undefined : 'atlas-ficha-intro-recorte'}>
                    {/* recolhido, o recorte de 3 linhas esconderia termos que
                        o Tab ainda alcançaria — os termos só existem aberto */}
                    {introducaoAberta ? <Glossario texto={introducao.valor} /> : introducao.valor}
                  </p>
                  {introducaoAberta && <ProcedenciaDaLinha linha={introducao} />}
                </dd>
              </dl>
              <button
                type="button"
                className="atlas-ficha-lermais"
                aria-expanded={introducaoAberta}
                aria-controls="ficha-introducao"
                onClick={() => setIntroducaoExpandida(introducaoAberta ? null : ficha.id)}
              >
                {t(introducaoAberta ? 'ficha.lerMenos' : 'ficha.lerMais')}
                <span className="atlas-ficha-seta" aria-hidden="true">
                  <Icone nome="chevronDireita" tamanho={14} />
                </span>
              </button>
            </div>
          )}

          {/* A FICHA VAZIA (Lote 0/5) — o centro galáctico é foco e não é
              estrela do catálogo (`ficha.ts`, `montarFichaDeEstrela`):
              zero seções, e a linha diz isso em vez de um esqueleto que
              nunca teria o que preencher. SÓ para foco estelar sem
              catálogo — um corpo real (`corpoId`) com zero seções é
              coisa da REDE ainda em voo (esqueleto abaixo), não vazio. */}
          {!corpoId && ficha.secoes.length === 0 && (
            <p className="atlas-ficha-vazia">{t('ficha.vazia')}</p>
          )}

          {/* O ESQUELETO (§9) — enquanto `corpos.json`/`texturas.json`
              ainda estão em voo (e não erraram): três linhas, sem
              nenhuma animação em loop (a régua do §2 item 6 proíbe). */}
          {corpoId && ((!corpos && !erroCorpos) || (!texturas && !erroTexturas)) && (
            <div className="atlas-ficha-esqueleto" aria-busy="true">
              <span className="atlas-ficha-esqueleto-linha" />
              <span className="atlas-ficha-esqueleto-linha" />
              <span className="atlas-ficha-esqueleto-linha" />
            </div>
          )}

          {/* AS DUAS FALHAS (§9) — "Tentar de novo" só zera o booleano
              dela; o efeito de carga (lá em cima) refaz o `fetch`
              sozinho. O que já carregou (o resto da ficha) fica. */}
          {corpoId && erroCorpos && (
            <p className="atlas-ficha-erro">
              {t('ficha.erroDados')}
              <button type="button" onClick={() => setErroCorpos(false)}>
                {t('ficha.tentarDeNovo')}
              </button>
            </p>
          )}
          {corpoId && corpoId !== 'sun' && erroTexturas && (
            <p className="atlas-ficha-erro">
              {t('ficha.erroTextura')}
              <button type="button" onClick={() => setErroTexturas(false)}>
                {t('ficha.tentarDeNovo')}
              </button>
            </p>
          )}

          {secoes.map((secao) => {
            const estaAberta =
              escolhidas === null ? secao.id === primeira : escolhidas.includes(secao.id);
            return (
              <section
                key={secao.id}
                id={`ficha-secao-${secao.id}`}
                className={
                  'atlas-ficha-secao' +
                  (dadosAcabaramDeChegar && SECOES_DO_ASSENTAMENTO.has(secao.id)
                    ? ' atlas-ficha-assenta'
                    : '')
                }
              >
                <h3 className="atlas-ficha-titulo">
                  <button
                    type="button"
                    aria-expanded={estaAberta}
                    aria-controls={`ficha-${secao.id}`}
                    onClick={() => {
                      const base = escolhidas ?? (primeira ? [primeira] : []);
                      setAbertas({
                        corpo: chave,
                        secoes: base.includes(secao.id)
                          ? base.filter((s) => s !== secao.id)
                          : [...base, secao.id],
                      });
                    }}
                  >
                    <span>{secao.titulo}</span>
                    {/* A SETA NÃO TROCA MAIS DE DESENHO (C3c, reaudit): o
                        MESMO `chevronDireita` gira 0→90° por CSS
                        (`.atlas-ficha-seta`, 04-atlas.css), lido do
                        `aria-expanded` do próprio botão. */}
                    <span className="atlas-ficha-seta" aria-hidden="true">
                      <Icone nome="chevronDireita" tamanho={16} />
                    </span>
                  </button>
                </h3>
                <Sanfona id={`ficha-${secao.id}`} aberta={estaAberta}>
                  <dl className="atlas-ficha-linhas">
                    {secao.linhas.map((l, i) => {
                      const prosa = secao.id === 'contexto' || secao.id === 'curiosidades';
                      const larga = prosa || l.valor.length > LIMIAR_DA_LINHA_LARGA;
                      const destaque = secao.id === primeira && i === 0 && !larga;
                      return (
                        <div
                          className={
                            'atlas-ficha-linha' +
                            (destaque ? ' atlas-ficha-linha-destaque' : '') +
                            (larga ? ' larga' : '') +
                            (prosa ? ' atlas-ficha-prosa' : '')
                          }
                          key={`${l.rotulo}-${i}`}
                        >
                          <dt>
                            <Glossario texto={comMaiuscula(l.rotulo)} />
                          </dt>
                          <dd>
                            <span className="atlas-ficha-valor-linha">
                              <span className="atlas-ficha-valor">
                                {larga ? <Glossario texto={l.valor} /> : l.valor}
                              </span>
                              {l.badge && (
                                <span className="atlas-ficha-badge">{l.badge}</span>
                              )}
                            </span>
                            <ProcedenciaDaLinha linha={l} />
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  {/* O RELEVO INVENTADO mora AQUI (Lote 5, PLAN-UI.md §3.5:
                      "vai para a seção 'A imagem'") — é a MESMA linha de
                      sempre (rótulo + "?" à esquerda, `.hud-interruptor` à
                      direita, no molde de `.ajustes-item`), só que agora
                      dentro da seção que fala da foto, e não mais solta
                      acima de todas as seções. Fecha e reabre com ela. */}
                  {secao.id === 'imagem' && relevoDaCor !== null && (
                    <label className="ajustes-item">
                      <span className="ajustes-rotulo-caixa">
                        <span className="ajustes-rotulo">{t('ficha.relevoDaCor')}</span>
                        <Ajuda
                          id="relevo"
                          rotulo={t('ficha.relevoDaCor')}
                          texto={t('ficha.relevoDaCorAria', { nome: ficha.nome })}
                          presa={dicaPresa === 'relevo'}
                          onAlternar={() => alternarDica('relevo')}
                        />
                      </span>
                      <span className="ajustes-controle">
                        <input
                          type="checkbox"
                          className="hud-interruptor"
                          checked={relevoDaCor}
                          aria-label={t('ficha.relevoDaCorAria', { nome: ficha.nome })}
                          onChange={() => onRelevoDaCor(!relevoDaCor)}
                        />
                      </span>
                    </label>
                  )}
                </Sanfona>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}

/** O dicionário guarda o rótulo da linha em minúsculas ("distância — Sol"),
 *  e na ficha ele começa por maiúscula. Por aqui, e não por
 *  `::first-letter`: o termo do glossário é um `<button>`, e a regra de fora
 *  não alcança a letra dentro dele ("magnitude aparente"). */
function comMaiuscula(rotulo: string): string {
  return rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
}

function ProcedenciaDaLinha({ linha }: { linha: LinhaDaFicha }) {
  if (!linha.procedencia) return null;
  return (
    <span className="atlas-ficha-proc">
      {linha.partes
        ? linha.partes.map((parte, i) => (
          <span key={parte.procedencia}>
            {i > 0 && ' · '}
            <span className={`atlas-ficha-parte ${parte.procedencia}`}>{parte.texto}</span>
          </span>
        ))
        : PROCEDENCIA[linha.procedencia].rotulo}
      {linha.fonte ? ` · ${linha.fonte}` : ''}
    </span>
  );
}

/**
 * O botão que abre a ficha — irmão do "⧉ Camadas" e do "⌕ Buscar", na
 * régua de abas (Atlas de mesa) ou na fileira de alças (celular). O
 * RÓTULO NÃO É MAIS O NOME DO ALVO (Lote 4½: a linha de contexto já diz
 * o nome; o botão dizia duas coisas de uma vez) — é sempre "Ficha", e o
 * nome vai só no `aria-label`.
 *
 * `nome: null` (só existe na régua) é a aba SEM seleção: continua no
 * documento, com o mesmo ícone e rótulo, mas desabilitada e SEM
 * `data-abre-dialogo`/`aria-haspopup`/`aria-expanded` — o juiz de a11y
 * varre `[data-abre-dialogo]` e não pode achar um gatilho morto.
 */
export function BotaoDaFicha({
  aberta,
  nome,
  onAlternar,
}: {
  aberta?: boolean;
  /** o nome do corpo em foco — vai no `aria-label`; `null` = sem seleção */
  nome: string | null;
  onAlternar?: () => void;
}) {
  useIdioma();
  if (nome === null) {
    return (
      <button
        className="hud-btn small"
        disabled
        aria-disabled="true"
        aria-label={t('ficha.abaSemAlvo')}
      >
        <Icone nome="info" tamanho={16} />
        <span className="atlas-alca-rotulo">{t('ficha.aba')}</span>
      </button>
    );
  }
  return (
    <button
      className="hud-btn small"
      onClick={onAlternar}
      aria-label={t('ficha.aria', { nome })}
      {...gatilhoDoDialogo('ficha', Boolean(aberta))}
    >
      <Icone nome="info" tamanho={16} />
      {/* O RÓTULO EM SEU PRÓPRIO `<span>` (Lote 4, item 7) — a quinta
          alça do celular trunca com `ellipsis` (o nome completo fica no
          `aria-label` acima); um nó de texto solto não tem caixa própria
          para o CSS recortar. Na mesa nada muda: `.hud-btn` não declara
          nada para este seletor. */}
      <span className="atlas-alca-rotulo">{t('ficha.aba')}</span>
    </button>
  );
}
