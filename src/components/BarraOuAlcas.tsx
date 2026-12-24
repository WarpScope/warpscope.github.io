// ============================================================
// A BARRA DE CONTROLES × A FILEIRA DE ALÇAS — onde as portas do HUD
// nascem, decidido UMA vez.
//
// AS DUAS SÃO O MESMO ASSUNTO, e é por isso que moram juntas: o Atlas em
// telefone (item 62) tira as portas da barra e as põe numa fileira no pé,
// com as MESMAS peças e o mesmo `data-abre-dialogo`. Desenhar as duas
// cópias e esconder uma daria dois gatilhos com o mesmo nome no
// documento, que é o que o contrato do `dialogFocus` proíbe e o que o
// juiz de a11y varre — então a escolha é de TypeScript, e é `alcas`.
//
// MORAVA NO `App.tsx` (§11 do AGENTS: um arquivo, um assunto), onde a
// guarda `&& !alcas` estava escrita quatro vezes no meio do JSX e a
// decisão não tinha nome. A semântica é a mesma, linha a linha: o que
// mudou de lugar não mudou de conteúdo.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, UIEvent } from 'react';
import { QUALIDADES, nomeDoCorpo, rotuloDaQualidade } from '../three/atlasConfig';
import type { EscolhaDeQualidade } from '../three/core/engine';
import type { EstadoDaEscada, EstadoDaQualidade } from '../three/director';
import type { HudDaFase } from '../three/fases';
import type { EstadoDoTempo } from '../three/tempoDoAtlas';
import type { Gaveta } from '../hooks/useGavetas';
import { gatilhoDoDialogo } from '../lib/dialogFocus';
import { enderecoDaApresentacao, t } from '../lib/idioma';
import { useIdioma } from '../hooks/useIdioma';
import { useRealce } from '../hooks/useRealce';
import { usePresenca } from '../hooks/usePresenca';
import { REGISTRO_ORBITAL } from '../lib/atlas/registroOrbital';
import { chaveDoAlvo, corpoDoAlvo } from '../lib/alvoEmFoco';
import { exoplanetaPorId } from '../lib/exoplanetas';
import { foraDaViaLactea } from '../lib/lugaresDoFilme';
import { FILMES_EM_CARTAZ, filmeDe } from '../three/cinematic/filme';
import { BotaoDaGaveta, BotaoDoTempo } from './HudDoAtlas';
import { BotaoDaBusca } from './PaletaDeBusca';
import { BotaoDaFicha } from './FichaDoObjeto';
import { duracaoPorExtenso } from './encerramento';
import { Icone } from './Icone';
import type { NomeDoIcone } from './Icone';

/**
 * Os ícones acompanham o nome dos filmes no menu.
 */
const ICONE_DO_FILME: Readonly<Record<string, NomeDoIcone>> = {
  galactico: 'galaxia',
  solar: 'sol',
};

export interface BarraOuAlcasProps {
  /** as peças que a FASE hospeda */
  hud: HudDaFase;
  /**
   * O ATLAS EM TELEFONE: as portas descem para a fileira do pé. A largura
   * é `LARGURA_DO_CELULAR_PX`, lida por `matchMedia` (`useCelular`); a
   * fase é o Atlas porque no filme e no voo livre a barra já respondeu à
   * mesma pergunta de outro jeito ("somem sozinhos", item 61).
   */
  alcas: boolean;
  /** o texto grande (`ehTextoGrande`/`uiScale.ts`) — a linha de contexto
   *  do celular mostra só o nome atual, o mesmo tratamento do `estreito`
   *  de abaixo de 360 px (auditoria celular, 13/09). */
  textoGrande: boolean;
  /** o esmaecimento do chrome do filme (item 61) — classe, não estado */
  chromeSumido: string;
  maisAberto: boolean;
  onMaisAberto: (aberto: boolean) => void;
  gaveta: Gaveta | null;
  alternarGaveta: (qual: Gaveta) => void;
  /** há alvo em foco? sem ele não há ficha para abrir */
  ofereceFicha: boolean;
  /**
   * HÁ FILME GUARDADO ATRÁS DO PORTAL? (item 61, 23/08) É o que decide
   * se o Atlas oferece "↩ Voltar ao filme". Sem filme atrás o botão
   * devolvia a TELA DE TÍTULO — o Atlas confessando ser o modo
   * secundário —, e quem entrou pela porta da abertura via uma saída que
   * não voltava para lugar nenhum.
   */
  temFilmeGuardado: boolean;
  /** o relógio parado no instante da foto da chegada pela Terra (a alça diz a data, não "Pausado") */
  instanteDaFoto?: boolean;
  /**
   * A ESCADA (Lote 4, item 2) — de onde a LINHA DE CONTEXTO deriva:
   * "Via Láctea › Sistema Solar › Terra › Lua". Só existe de verdade no
   * Atlas (`hud.saidasDoAtlas`), mas o tipo vem sempre; o `nome` do alvo
   * em foco também mora nela, `null` fora dele.
   */
  escada: EstadoDaEscada;
  tempo: EstadoDoTempo | null;
  inJourney: boolean;
  paused: boolean;
  rate: number;
  quality: EstadoDaQualidade;
  /** com id toca esse filme do começo; sem id, o que está em cartaz */
  play: (id?: string) => void;
  /** o id do filme em cartaz — no "Mais" a entrada dele fica apagada (já está tocando) */
  filmeEmCartaz: string;
  entrarNoAtlas: () => void;
  partirDoAtlas: () => void;
  togglePause: () => void;
  ciclarVelocidade: () => void;
  /** ausente no filme sem som: os botões não nascem */
  som?: { voz: boolean; musica: boolean; alternar: (qual: 'voz' | 'musica') => void };
  /** o filme parado que ainda não andou nesta visita: o botão diz Iniciar, não Retomar */
  porPartir: boolean;
  /** ausente quando o filme em cartaz não tem galáxia a revelar (`revealTime` nulo): o botão não nasce */
  revealGalaxy?: () => void;
  freeRoam: () => void;
  changeQuality: (escolha: EscolhaDeQualidade) => void;
  /** "Sistema Solar" da linha de contexto — o MESMO `focarNoSistema` do
   *  botão Sistema da ficha (item 2). */
  focarNoSistema: () => void;
  /** o corpo-pai da linha de contexto — a MESMA seleção que a busca usa
   *  para um corpo (`escolherAlvo`, dentro do Atlas: `focarNoCorpo`). */
  focarNoCorpo: (id: string) => void;
  /** "Via Láctea" da linha de contexto — o MESMO destino do cartão da
   *  Via Láctea na busca (`escolherAlvo` com o lugar `via-lactea`). */
  visitarViaLactea: () => void;
}

/**
 * A LINHA DE CONTEXTO (Lote 4, item 2/§3.2) — "Via Láctea › Sistema Solar
 * › Terra › Lua", derivada da escada, NUNCA digitada à mão: o degrau, o
 * corpo do alvo e o corpo-PAI (`REGISTRO_ORBITAL[id].centro`, o mesmo dado que
 * `ficha.ts` já lê para a linha "Distância — {pai}") decidem os
 * trechos. "Via Láctea", "Sistema Solar" e o corpo-pai são BOTÕES — os
 * trechos com ação existente (a Via Láctea leva à vista de fora que a
 * busca já oferece); o alvo atual é texto, como o plano manda: um
 * breadcrumb não é um menu, é uma leitura de onde se está, com atalhos
 * para voltar.
 */
/** um trecho do breadcrumb — texto puro, ou botão quando há ação real */
interface TrechoDoContexto {
  chave: string;
  texto: string;
  aoClicar?: () => void;
  atual?: boolean;
}

/**
 * OS TRECHOS, na ordem da leitura — nunca o JSX direto, porque o modo
 * ESTREITO (abaixo de 360 px, item 6: "só o último trecho") precisa do
 * ÚLTIMO sem desenhar os outros, e recortar um array pronto é mais
 * simples e mais seguro que esconder nós por CSS (que ainda os deixaria
 * no DOM, tabuláveis).
 */
function trechosDoContexto(
  escada: EstadoDaEscada,
  foco: string | null,
  focarNoSistema: () => void,
  focarNoCorpo: (id: string) => void,
  comViaLactea: boolean,
  visitarViaLactea?: () => void
): TrechoDoContexto[] {
  const viaLactea: TrechoDoContexto[] = comViaLactea
    ? [{ chave: 'via-lactea', texto: t('contexto.viaLactea'), aoClicar: visitarViaLactea }]
    : [];
  // A ESTRELA FICA FORA DA ESCADA DE CORPOS (escada.ts, `EstadoDaEscada`):
  // "Via Láctea › Sirius", sem o degrau "Sistema Solar" no meio — o alvo
  // não é do sistema.
  if (escada.degrau === 'estrela') {
    // UMA GALÁXIA VIZINHA mora no Grupo Local, não na Via Láctea (as
    // Nuvens de Magalhães também: satélites, mas fora dela)
    if (foco && escada.alvo?.classe === 'lugar' && foraDaViaLactea(escada.alvo.id)) {
      const grupoLocal: TrechoDoContexto[] = comViaLactea
        ? [{ chave: 'grupo-local', texto: t('contexto.grupoLocal') }]
        : [];
      return [...grupoLocal, { chave: 'alvo', texto: foco, atual: true }];
    }
    return foco ? [...viaLactea, { chave: 'alvo', texto: foco, atual: true }] : viaLactea;
  }
  // UM EXOPLANETA (12/11): "Via Láctea › TRAPPIST-1 › TRAPPIST-1 e" — o
  // sistema dele, nunca o Solar
  if (escada.degrau === 'exoplaneta') {
    const sistema = escada.alvo?.classe === 'exoplaneta' ? exoplanetaPorId(escada.alvo.id)?.sistema : null;
    return [
      ...viaLactea,
      ...(sistema ? [{ chave: 'sistema', texto: sistema.nome }] : []),
      ...(foco ? [{ chave: 'alvo', texto: foco, atual: true }] : []),
    ];
  }
  const sistemaSolar: TrechoDoContexto = {
    chave: 'sistema-solar',
    texto: t('contexto.sistemaSolar'),
    aoClicar: focarNoSistema,
  };
  // O CORPO-PAI só entra quando o centro da órbita NÃO é o Sol (uma lua):
  // um planeta é "Sistema Solar › Marte", nunca "Sistema Solar › Sol ›
  // Marte" — repetir o Sol no meio não ajudaria ninguém a se achar.
  const corpoId = corpoDoAlvo(escada.alvo);
  const pai = corpoId ? REGISTRO_ORBITAL[corpoId]?.centro : null;
  const nomeDoPai = pai && pai !== 'sun' ? nomeDoCorpo(pai) : null;
  const trechos = [...viaLactea, sistemaSolar];
  if (nomeDoPai && pai) {
    trechos.push({ chave: 'pai', texto: nomeDoPai, aoClicar: () => focarNoCorpo(pai) });
  }
  if (foco) trechos.push({ chave: 'alvo', texto: foco, atual: true });
  return trechos;
}

function ContextoDoAlvo({
  escada,
  foco,
  focarNoSistema,
  focarNoCorpo,
  estreito = false,
  textoGrande = false,
  alcas = false,
  comViaLactea = true,
  visitarViaLactea,
  abrirFicha,
}: {
  escada: EstadoDaEscada;
  foco: string | null;
  focarNoSistema: () => void;
  focarNoCorpo: (id: string) => void;
  /** ≤ 360 px (item 6/§3.3): só o último trecho, nunca os outros no DOM */
  estreito?: boolean;
  /** texto grande (auditoria celular, 13/09): o MESMO corte do `estreito`
   *  acima — com o texto grande a barra de uma linha do celular também
   *  não sobra espaço para os degraus-pai por extenso. */
  textoGrande?: boolean;
  /** o CELULAR (auditoria celular, 13/09, terceira passada): a barra é
   *  ~30% mais estreita que a mesa e os botões tomam quase tudo dela — a
   *  trilha mora só na mesa; aqui sobem "Sistema" (a ficha) e a Busca. */
  alcas?: boolean;
  /**
   * ≤ 760 px (achado das capturas do Lote 4, 07/09): "Via Láctea" some
   * da linha DE PROPÓSITO no telefone, antes de qualquer corte por
   * largura — era ela quem cortava "Via Láctea › Sistema Solar › ..." no
   * MEIO DA PALAVRA ("Via Láctea › S") na barra de uma linha do celular.
   * Falso só no Atlas de mesa, onde a linha tem duas linhas de sobra.
   */
  comViaLactea?: boolean;
  /** o clique em "Via Láctea"; só a mesa passa (no telefone o trecho some) */
  visitarViaLactea?: () => void;
  /**
   * O ÚLTIMO TRECHO TAMBÉM ABRE A FICHA (Lote 4½, palavra do dono no
   * portão: "clicar no último trecho da linha de contexto... também
   * abre a ficha"). Só existe quando a régua existe — é o segundo
   * caminho até a mesma gaveta, nunca um terceiro estado; `undefined`
   * mantém o trecho como texto puro, o comportamento de sempre.
   */
  abrirFicha?: () => void;
}) {
  // A CONFIRMAÇÃO DO ALVO (C3b, reaudit) — a MESMA chave que
  // `FichaDoObjeto.tsx` realça (`chaveDoAlvo`, publicada pela escada): os
  // dois `useRealce` são estados React separados, mas disparam no mesmo
  // commit, então a migalha de pão e a ficha acendem juntas sem precisar
  // compartilhar estado nenhum. A chave não muda com a língua: "Terra"
  // virar "Earth" não é o visitante confirmando alvo (item 12.3, 20/11)
  const vezesFoco = useRealce(escada.alvo ? chaveDoAlvo(escada.alvo) : null);
  const todos = trechosDoContexto(
    escada,
    foco,
    focarNoSistema,
    focarNoCorpo,
    comViaLactea,
    visitarViaLactea
  );
  const trechos = alcas || estreito || textoGrande ? todos.slice(-1) : todos;
  return (
    <p className="atlas-contexto">
      {trechos.map((trecho, i) => (
        <span key={trecho.chave} style={{ display: 'contents' }}>
          {i > 0 && (
            <span className="atlas-contexto-sep" aria-hidden="true">
              ›
            </span>
          )}
          {trecho.aoClicar ? (
            <button type="button" className="atlas-contexto-botao" onClick={trecho.aoClicar}>
              {/* `<span>` (C2): a pressão afunda o filho, não o botão
                  zerado da migalha de pão. */}
              <span>{trecho.texto}</span>
            </button>
          ) : trecho.atual && abrirFicha ? (
            <button
              type="button"
              className="atlas-contexto-alvo"
              aria-current="location"
              aria-label={t('ficha.aria', { nome: trecho.texto })}
              onClick={abrirFicha}
            >
              {/* `<span>` (C2): a pressão afunda o filho, não o botão —
                  e é ele que leva o `key`/`.realce-texto` da confirmação
                  (C3b), nunca o botão (perderia foco/estado). */}
              <span key={vezesFoco} className={vezesFoco > 0 ? 'realce-texto' : undefined}>
                {trecho.texto}
              </span>
            </button>
          ) : (
            <span aria-current={trecho.atual ? 'location' : undefined}>{trecho.texto}</span>
          )}
        </span>
      ))}
    </p>
  );
}

export function BarraOuAlcas({
  hud,
  alcas,
  textoGrande,
  chromeSumido,
  maisAberto,
  onMaisAberto,
  gaveta,
  alternarGaveta,
  ofereceFicha,
  temFilmeGuardado,
  instanteDaFoto = false,
  escada,
  tempo,
  inJourney,
  paused,
  rate,
  quality,
  play,
  filmeEmCartaz,
  entrarNoAtlas,
  partirDoAtlas,
  togglePause,
  ciclarVelocidade,
  som,
  porPartir,
  revealGalaxy,
  freeRoam,
  changeQuality,
  focarNoSistema,
  focarNoCorpo,
  visitarViaLactea,
}: BarraOuAlcasProps) {
  const idioma = useIdioma();
  /** o nome do alvo em foco, publicado pela escada (null = sem alvo) */
  const foco = escada.nome;
  /**
   * A RÉGUA (Lote 4½, PLAN-UI.md) — o Atlas de mesa: as quatro
   * ferramentas saem da barra e viram abas verticais na borda direita.
   * É o MESMO sinal que já decidia `marcaEContexto` (linhas abaixo),
   * agora com nome, porque passa a decidir também onde as portas
   * (Buscar, Camadas, Ficha, Ajustes) desenham.
   */
  const regua = hud.saidasDoAtlas && !alcas;
  /**
   * A LARGURA ESTREITA (item 6/§3.3, "≤ 360 px: só o último trecho"; e,
   * com texto grande, "Filmes" só ícone — topo, saída B, 21/11),
   * lida por `matchMedia` COM OUVINTE — o mesmo padrão de `useCelular.ts`
   * e de `FichaDoObjeto.tsx` (`data-ficha-largura`), e NÃO um segundo
   * `@media` em `09-celular.css`: a casa tem uma regra testada
   * (`uiScale.test.ts`, "TODA quebra de largura do HUD é
   * LARGURA_DO_CELULAR_PX") que reprovaria um segundo número de largura
   * escrito em CSS.
   */
  const [larguraEstreita, setLarguraEstreita] = useState(
    () => window.matchMedia?.('(max-width: 360px)').matches ?? false
  );
  useEffect(() => {
    const consulta = window.matchMedia('(max-width: 360px)');
    const ouvir = () => setLarguraEstreita(consulta.matches);
    ouvir();
    consulta.addEventListener('change', ouvir);
    return () => consulta.removeEventListener('change', ouvir);
  }, []);
  // A presença conserva a saída suave e devolve o foco ao gatilho.
  const {
    montada: maisMontada,
    abrindo: maisAbrindo,
    saindo: maisSaindo,
    ref: maisRef,
  } = usePresenca<HTMLDivElement>(maisAberto);
  /**
   * O CARTÃO DE TRANSPORTE (C5, U09) — o ícone de pausar/retomar assenta
   * uma vez por troca (o MESMO `assentaIcone` que já assenta o ícone da
   * régua/alças ao abrir, nunca um giro no Play) e a taxa confirma pelo
   * MESMO `.realce-texto` que a máquina do tempo já usa para a taxa
   * (C3f, `HudDoAtlas.tsx`) — a mesma receita, sem uma segunda versão.
   */
  const vezesPausa = useRealce(paused);
  const vezesRate = useRealce(rate);
  /**
   * O ⚙ AJUSTES é o único gatilho que não tem componente próprio, e ele
   * nasce aqui para caber nos DOIS lugares sem ser escrito duas vezes: na
   * barra (mesa, filme e voo livre) ou na fileira de alças (Atlas em
   * telefone). Ícone + rótulo (Lote 4, item 2), no mesmo molde que as
   * outras portas (Busca, Camadas, Ficha) já ganharam no Lote 2b.
   */
  const botaoDeAjustes = (
    <button
      className="hud-btn small"
      onClick={() => alternarGaveta('ajustes')}
      aria-label={t('barra.ajustesAria')}
      {...gatilhoDoDialogo('ajustes', gaveta === 'ajustes')}
    >
      <Icone nome="ajustes" tamanho={16} />
      {/* `<span>` no rótulo (C2 do plano de motion, aqui e nos botões
          abaixo): a pressão da casa afunda o filho (`> *`), e texto
          solto ao lado do ícone não tinha caixa própria para comprimir. */}
      <span>{t('barra.ajustes')}</span>
    </button>
  );

  /**
   * O SELETOR DE QUALIDADE, ESTILIZADO COMO CHIP (item 2), escrito UMA vez
   * — desde o E1 ele mora em DOIS lugares (o grupo "sistema" do Atlas de
   * mesa/voo livre, e atrás do "Mais" do filme), daí a extração. Quatro
   * estados desde os Ajustes D (o Auto é o quarto). Os rótulos saem da
   * tabela única (`QUALIDADES`, atlasConfig), NUNCA digitados aqui: o
   * painel oferece a mesma lista e as duas discordariam no primeiro
   * estado novo. O CHEVRON já é o mesmo `<select>` nativo de sempre —
   * `.controls-bar select.hud-btn` (03-controles.css) já o desenha por
   * `background-image`; o chip é a MESMA peça, só o resto da barra
   * cresceu ao redor dela.
   *
   * O RÓTULO DO AUTO NÃO CARREGA O TIER VIVO, e é orçamento de largura,
   * não descuido: um `<select>` nativo se dimensiona pela opção MAIS
   * LARGA, então "⟳ Auto · performance" alargaria a barra de controles em
   * toda tela — inclusive nas estreitas que o juiz de a11y mede com o
   * texto em 140%. O tier em que o Auto pousou é dito onde há espaço para
   * dizê-lo: no `title` (abaixo) e na nota do painel.
   *
   * O `aria-label` FICA PARADO enquanto o `title` anda: nome acessível
   * que muda a cada janela de medida desorienta quem ouve a tela — o que
   * muda é ESTADO, e estado se anuncia pela região `aria-live` do painel,
   * não renomeando o controle.
   *
   * O CHIP CONFIRMA A ESCOLHA (C5, U19) — um `.realce-anel` quando É O
   * VISITANTE quem troca `quality.escolha`, nunca quando só o tier
   * automático muda por trás dela: `useRealce` compara `escolha`, e a
   * medição de desempenho nunca escreve nela. O envelope
   * (`.chip-qualidade-envelope`, 03-controles.css) é quem ganha
   * `position: relative` — o `<select>` nativo não pode hospedar o
   * `<span>` decorativo e nunca remonta.
   */
  const vezesQualidade = useRealce(quality.escolha);
  const opcoesDeQualidade = QUALIDADES.map((q) => (
    <option key={q.id} value={q.id}>
      {q.simbolo} {q.nome}
    </option>
  ));
  const seletorDeQualidade = (
    <span className="chip-qualidade-envelope">
      <select
        className="hud-btn small"
        aria-label={t('barra.qualidadeAria')}
        title={rotuloDaQualidade(quality)}
        value={quality.escolha}
        onChange={(e) => changeQuality(e.target.value as EscolhaDeQualidade)}
      >
        {opcoesDeQualidade}
      </select>
      {vezesQualidade > 0 && (
        <span className="realce-anel" aria-hidden="true" key={vezesQualidade} />
      )}
    </span>
  );

  const botoesDosFilmes = FILMES_EM_CARTAZ.map((id) => {
    const filme = filmeDe(id);
    const nome = t(filme.titulo);
    const tocando = inJourney && id === filmeEmCartaz;
    const rotulo = t(tocando ? 'barra.filmeTocandoAria' : 'barra.filmeAria', { nome });
    return (
      <button
        key={id}
        className="hud-btn small"
        onClick={() => {
          onMaisAberto(false);
          play(id);
        }}
        disabled={tocando}
        aria-label={rotulo}
        aria-describedby={`filme-mais-nota-${id}`}
        title={tocando ? rotulo : undefined}
      >
        <Icone nome={ICONE_DO_FILME[id] ?? 'play'} tamanho={16} />
        <span>{nome}</span>
        {/* a duração e a nota que o Início já mostra (Hud.tsx), da mesma fonte */}
        <span className="filme-mais-nota" id={`filme-mais-nota-${id}`}>
          {duracaoPorExtenso(filme.journey.duration)} · {t(filme.nota)}
        </span>
        {tocando && <span className="filme-mais-atual">{t('barra.filmeTocando')}</span>}
      </button>
    );
  });

  const fecharMenuComEscape = (e: KeyboardEvent) => {
    if (maisAberto && e.key === 'Escape' && !gaveta) {
      e.stopPropagation();
      onMaisAberto(false);
    }
  };
  const gatilhoDosFilmes = (
    <button
      className="hud-btn small filme-mais-gatilho"
      onClick={() => {
        if (!maisAberto && !inJourney && gaveta) alternarGaveta(gaveta);
        onMaisAberto(!maisAberto);
      }}
      onKeyDown={fecharMenuComEscape}
      // no celular a palavra some com texto grande em tela estreita
      // (09-celular.css); o nome mora no rótulo, como o de Voo livre
      data-com-palavra={larguraEstreita && textoGrande ? undefined : ''}
      aria-label={alcas ? t('barra.maisFilmes') : undefined}
      title={alcas ? t('barra.maisFilmes') : undefined}
      aria-expanded={maisAberto}
      aria-controls="barra-mais-ferramentas"
    >
      {!inJourney && <Icone nome="play" tamanho={16} />}
      <span>{t(inJourney ? 'barra.mais' : 'barra.maisFilmes')}</span>
      {inJourney && <Icone nome="chevronBaixo" tamanho={16} />}
    </button>
  );

  /**
   * AS PORTAS COMPARTILHADAS, escritas UMA vez. A busca, as camadas, a
   * ficha e o ⚙ Ajustes são as MESMAS peças nos dois arranjos — antes as
   * três primeiras estavam escritas duas vezes, e a guarda `!alcas`
   * repetida quatro vezes no meio do JSX era o que segurava a promessa de
   * "num lugar só". Agora quem escolhe o lugar é a estrutura: ou elas
   * entram na barra, ou entram na fileira.
   *
   * A ⏱ TEMPO é a única que não tem os dois lugares: na mesa a máquina do
   * tempo é permanente no rodapé, e só no telefone ela vira alça.
   */
  const portaDaBusca = hud.busca && (
    <BotaoDaBusca
      aberta={gaveta === 'busca'}
      onAlternar={() => alternarGaveta('busca')}
    />
  );
  const portaDasCamadas = hud.gaveta && (
    <BotaoDaGaveta
      aberta={gaveta === 'camadas'}
      onAlternar={() => alternarGaveta('camadas')}
    />
  );
  const portaDaFicha = ofereceFicha && foco ? (
    <BotaoDaFicha
      aberta={gaveta === 'ficha'}
      nome={foco}
      onAlternar={() => alternarGaveta('ficha')}
    />
  ) : (
    // SEM ALVO a ficha ainda tem lugar fixo: a aba apagada da régua
    // (Lote 4½) e, desde o Lote 9 (pedido do dono: "no celular, a alça
    // Ficha fica esmaecida sem alvo, como na mesa"), a quinta alça do
    // telefone, apagada — a fileira deixa de mudar de tamanho ao
    // escolher um alvo. Na barra do filme/voo livre `regua` e `alcas`
    // são falsos e o resultado é o de sempre — nada (não há seleção lá).
    (regua || alcas) && <BotaoDaFicha nome={null} />
  );

  // A MARCA + A LINHA DE CONTEXTO (Lote 4, item 2/§3.2) — só no Atlas de
  // mesa (`hud.saidasDoAtlas` é o mesmo sinal que já distingue o modo na
  // barra, duas linhas acima) e nunca nas alças, que têm o próprio topo
  // de uma linha (item 6). É FILHA DIRETA de `.hud-root`, como todo
  // overlay da casa — `.bare-mode` a apaga no `?shot=2` do mesmo jeito.
  const marcaEContexto = hud.saidasDoAtlas && !alcas && (
    <div className={`atlas-topo-esquerda${chromeSumido}`}>
      {/* A MARCA LEVA À PÁGINA DE APRESENTAÇÃO (09/12, pedido do dono) —
          aba nova, para não perder o voo. */}
      <a
        className="atlas-marca"
        href={enderecoDaApresentacao(idioma)}
        target="_blank"
        rel="noopener"
        title={t('marca.sobre')}
      >
        {t('marca.nome')}
      </a>
      <ContextoDoAlvo
        escada={escada}
        foco={foco}
        focarNoSistema={focarNoSistema}
        focarNoCorpo={focarNoCorpo}
        visitarViaLactea={visitarViaLactea}
        // O ÚLTIMO TRECHO (o alvo) também abre a ficha (Lote 4½) — só
        // quando a régua existe (`regua`, abaixo) e há alvo elegível;
        // NUNCA fecha, só abre — clicar de novo no nome não esconde a
        // ficha, é a aba quem faz isso.
        abrirFicha={
          regua && ofereceFicha && foco
            ? () => {
                if (gaveta !== 'ficha') alternarGaveta('ficha');
              }
            : undefined
        }
      />
    </div>
  );

  // A CÓPIA MUDA de um botão para o véu do topo (abaixo): mesmas classes e
  // mesmo miolo (ícone + rótulo), então mesma caixa, sem ser botão
  const copiaMuda = (icone: NomeDoIcone, rotulo: string) => (
    <span className="hud-btn small hud-btn--discreto">
      <Icone nome={icone} tamanho={16} />
      <span>{rotulo}</span>
    </span>
  );
  // No celular a barra do filme pode rolar de lado; o véu acompanha.
  const veuDoTopo = useRef<HTMLDivElement>(null);
  const acompanharRolagem = (e: UIEvent<HTMLDivElement>) => {
    if (veuDoTopo.current) veuDoTopo.current.scrollLeft = e.currentTarget.scrollLeft;
  };

  return (
    <>
  {marcaEContexto}
  {/* A BARRA — e é ELA que some sozinha no filme correndo (item 61):
      `hud-sumido` esmaece por opacidade e desliga o ponteiro dela e
      dos filhos, sem tirar a caixa do fluxo. A altura desta barra é
      o `--barra-fim` que o efeito acima MEDE e o retângulo que os
      rótulos contornam; tirá-la do fluxo daria um pulo na geometria
      do HUD no meio da viagem. */}
  {hud.controles && (
    <div
      className={`controls-bar${chromeSumido}`}
      onScroll={hud.botoesDaViagem ? acompanharRolagem : undefined}
    >
      {/* NO CELULAR (item 6) o contexto mora NA PRÓPRIA barra, sem marca
          — a linha inteira é a única do topo, 44 px. Nunca mostra "Via
          Láctea" (`comViaLactea={false}`, achado do Lote 4: era ela quem
          cortava a linha no meio da palavra a 390 px). `≤ 360 px` mostra
          só o último trecho (`larguraEstreita`, acima). */}
      {alcas && hud.saidasDoAtlas && (
        <ContextoDoAlvo
          escada={escada}
          foco={foco}
          focarNoSistema={focarNoSistema}
          focarNoCorpo={focarNoCorpo}
          estreito={larguraEstreita}
          textoGrande={textoGrande}
          alcas={alcas}
          comViaLactea={false}
        />
      )}
      {/* O VOO LIVRE TEM VOLTA (item 2) — ↻ Reviver e ↗ Atlas juntos no
          MESMO grupo: `hud.botaoReviver` só é verdadeiro na fase 'free'
          (fases.ts), o mesmo sinal que já isolava o Reviver sozinho aqui,
          então os dois nascem e somem juntos sem flag nova. O Atlas
          chama o MESMO `entrarNoAtlas` da porta da abertura e do "Entrar
          no Atlas" do pausar-e-olhar — um só código para os três. */}
      {hud.botaoReviver && (
        <div className="atlas-barra-grupo">
          <button className="hud-btn small" onClick={() => play()}>
            <span>{t('barra.reviver')}</span>
          </button>
          <button
            className="hud-btn small"
            onClick={entrarNoAtlas}
            aria-label={t('barra.atlasAria')}
          >
            <Icone nome="bussola" tamanho={16} />
            <span>{t('barra.atlas')}</span>
          </button>
        </div>
      )}
      {/* No Atlas, as trocas de modo ficam na barra acima das ferramentas. */}
      {(hud.saidasDoAtlas || hud.botaoPartir) && (
        <div
          className="atlas-barra-grupo"
          // Voo e Retomar ficam compactos no celular; Filmes só onde a palavra não cabe.
          data-so-icones={alcas ? '' : undefined}
        >
          {hud.saidasDoAtlas && (
            <>
              <button
                className="hud-btn small"
                onClick={freeRoam}
                aria-label={t('barra.explorarAria')}
                title={alcas ? t('barra.explorarAtlas') : undefined}
              >
                <Icone nome="explorar" tamanho={16} />
                <span>{t('barra.explorarAtlas')}</span>
              </button>
            </>
          )}
          {/* ...e a SAÍDA: o MESMO `partirDoAtlas` volta ao filme guardado
              ou, sem filme, à tela de título — um botão, dois rótulos */}
          {hud.botaoPartir && (
            <button
              className="hud-btn small"
              onClick={partirDoAtlas}
              aria-label={t(temFilmeGuardado ? 'barra.voltarAoFilme' : 'barra.voltarAoInicioAria')}
              title={
                alcas ? t(temFilmeGuardado ? 'barra.voltarAoFilme' : 'barra.voltarAoInicioAria') : undefined
              }
            >
              {/* sem filme é a tela de escolha: a galáxia, não a seta que
                  também é a do "Voltar ao presente" (fatia 4) */}
              <Icone nome={temFilmeGuardado ? 'retomar' : 'galaxia'} tamanho={16} />
              <span>{t(temFilmeGuardado ? 'barra.voltarAoFilme' : 'barra.voltarAoInicio')}</span>
            </button>
          )}
          {hud.saidasDoAtlas && gatilhoDosFilmes}
        </div>
      )}
      {/* GRUPO "FERRAMENTAS" (item 2) — ⌕ Buscar · ⧉ Camadas · Ficha. AS
          PORTAS ESTÃO AQUI, NA RÉGUA (Lote 4½, Atlas de mesa) OU NA
          FILEIRA DE ALÇAS (celular), nunca em duas ao mesmo tempo (item
          62): elas carregam o `data-abre-dialogo`, e duas cópias seriam
          dois gatilhos com o mesmo nome no documento. Este grupo só
          sobra para o voo livre de mesa — no Atlas de mesa `regua` é
          verdadeiro e as portas moram na régua; no filme (Lote 8) as
          Camadas mudaram de grupo (veja `hud.botoesDaViagem` abaixo). */}
      {!alcas && !regua && !hud.botoesDaViagem && (
        <div className="atlas-barra-grupo">
          {portaDaBusca}
          {portaDasCamadas}
          {portaDaFicha}
        </div>
      )}
      {hud.botoesDaViagem && (
        <div className="atlas-barra-grupo">
          {inJourney && paused && (
            <button
              className="hud-btn small hud-btn--discreto"
              onClick={entrarNoAtlas}
              aria-label={t('barra.entrarNoAtlas')}
              title={t('barra.entrarNoAtlas')}
            >
              <Icone nome="bussola" tamanho={16} />
              <span>{t('barra.atlas')}</span>
            </button>
          )}
          <button className="hud-btn small hud-btn--discreto" onClick={freeRoam}>
            <Icone nome="explorar" tamanho={16} />
            <span>{t('barra.explorar')}</span>
          </button>
          {gatilhoDosFilmes}
        </div>
      )}
      {/* GRUPO "SISTEMA" (item 2) — o chip de qualidade e ⚙ Ajustes; NO
          FILME os dois moram atrás de "Mais" (E1, grupo acima), então
          este grupo passa a ser só do Atlas de mesa e do voo livre. */}
      {!hud.botoesDaViagem && (
        <div className="atlas-barra-grupo">
          {seletorDeQualidade}
          {!alcas && !regua && botaoDeAjustes}
        </div>
      )}
    </div>
  )}

  {/* O painel fica fora da barra rolável para escapar da máscara do celular. */}
  {hud.controles && (hud.botoesDaViagem || hud.saidasDoAtlas) && maisMontada && (
    <div
      id="barra-mais-ferramentas"
      ref={maisRef}
      className={`filme-mais${maisAbrindo ? ' abrindo' : ''}${maisSaindo ? ' saindo' : ''}${chromeSumido}`}
      inert={maisSaindo}
      hidden={hud.botoesDaViagem && gaveta !== null}
      onKeyDown={fecharMenuComEscape}
    >
      <div className="filme-mais-grupo" role="group" aria-labelledby="filme-mais-filmes">
        <h2 id="filme-mais-filmes">{t('barra.maisFilmes')}</h2>
        {botoesDosFilmes}
      </div>
      {hud.botoesDaViagem && (
        <div className="filme-mais-grupo" role="group" aria-labelledby="filme-mais-opcoes">
          <h2 id="filme-mais-opcoes">{t('barra.maisFerramentas')}</h2>
          {portaDasCamadas}
          {botaoDeAjustes}
          <div className="filme-mais-qualidade">
            <span aria-hidden="true">{t('barra.qualidadeAria')}</span>
            {seletorDeQualidade}
          </div>
        </div>
      )}
    </div>
  )}

  {/* A barra irmã escurece a cena sob os rótulos do topo do filme. */}
  {hud.controles && hud.botoesDaViagem && (
    <div
      ref={veuDoTopo}
      className={`controls-bar veu-sombra${chromeSumido}`}
      aria-hidden="true"
      inert
    >
      <div className="atlas-barra-grupo">
        {inJourney && paused && copiaMuda('bussola', t('barra.atlas'))}
        {copiaMuda('explorar', t('barra.explorar'))}
        <span className="hud-btn small filme-mais-gatilho">
          <span>{t('barra.mais')}</span>
          <Icone nome="chevronBaixo" tamanho={16} />
        </span>
      </div>
    </div>
  )}

  {/* O CARTÃO DE TRANSPORTE (Lote 8, maquete M7) — Pausar/Retomar,
      velocidade e Ir à galáxia. IRMÃO da barra, não filho (achado
      do celular, 09/09): a barra do filme é uma fileira que rola de lado
      desde 08/09 (`overflow-x: auto` + `mask-image`,
      06-responsivo.css/09-celular.css), e um filho `position: fixed`
      continua RECORTADO pelo `overflow` do pai mesmo fora do fluxo — o
      cartão ficava dentro do viewport, mas invisível, sempre que o filme
      pausava no celular. Filho DIRETO de `.hud-root`, como todo overlay
      da casa (`.bare-mode` o apaga em `?shot=2` do mesmo jeito), ele
      escapa do recorte. `chromeSumido` entra aqui direto — antes vinha
      HERDADO do pai (`.controls-bar.hud-sumido`), e a herança de opacidade
      não atravessa quem deixou de ser filho —, o mesmo padrão de
      `.atlas-topo-esquerda`, acima. */}
  {hud.controles && hud.botoesDaViagem && (
    <div className={`filme-transporte${porPartir ? ' por-partir' : ''}${chromeSumido}`}>
      <button
        className="hud-btn small"
        onClick={togglePause}
        aria-label={t(porPartir ? 'barra.iniciarAria' : paused ? 'barra.retomarAria' : 'barra.pausarAria')}
      >
        <Icone
          nome={paused ? 'play' : 'pausa'}
          tamanho={16}
          key={vezesPausa}
          className={vezesPausa > 0 ? 'filme-transporte-icone-assenta' : undefined}
        />
        <span>{t(porPartir ? 'barra.iniciar' : paused ? 'barra.retomar' : 'barra.pausar')}</span>
      </button>
      <button
        className="hud-btn small"
        onClick={ciclarVelocidade}
        aria-label={t('barra.velocidadeAria')}
        title={t('barra.velocidadeDica')}
      >
        <Icone nome="velocidade" tamanho={16} />
        <span key={vezesRate} className={vezesRate > 0 ? 'realce-texto' : undefined}>
          {rate}×
        </span>
      </button>
      {som && (
        <>
          <button
            className="hud-btn small"
            onClick={() => som.alternar('voz')}
            aria-pressed={som.voz}
            aria-label={t('barra.vozGuia')}
            title={t('barra.vozGuiaDica')}
          >
            <Icone nome={som.voz ? 'voz' : 'vozMuda'} tamanho={16} />
            {/* curto: o cartão tem de caber nos 24rem que a legenda deixa livres (02-filme.css) */}
            <span>{t('barra.voz')}</span>
          </button>
          <button
            className="hud-btn small"
            onClick={() => som.alternar('musica')}
            aria-pressed={som.musica}
            aria-label={t('barra.musica')}
            title={t('barra.musicaDica')}
          >
            <Icone nome={som.musica ? 'musica' : 'musicaMuda'} tamanho={16} />
            <span>{t('barra.musica')}</span>
          </button>
        </>
      )}
      {revealGalaxy && (
        <button
          className="hud-btn small reveal-btn"
          onClick={revealGalaxy}
          aria-label={t('barra.verAGalaxia')}
        >
          <Icone nome="galaxia" tamanho={16} />
          {/* a forma curta é a do cartão estreito do celular (09-celular.css);
              o nome acessível é sempre o inteiro */}
          <span className="filme-transporte-longo">{t('barra.verAGalaxia')}</span>
          <span className="filme-transporte-curto">{t('busca.filtro.galaxia')}</span>
        </button>
      )}
    </div>
  )}

  {/* A RÉGUA DE ABAS (Lote 4½, PLAN-UI.md) — as MESMAS portas do grupo
      "ferramentas" de cima, presas na borda direita abaixo da barra,
      filha DIRETA de .hud-root como todo overlay da casa (`.bare-mode`
      a apaga em ?shot=2 do mesmo jeito). Só existe no Atlas de mesa
      (`regua`); a aba Ficha nunca mostra o nome do alvo — a linha de
      contexto acima já mostra — e fica desabilitada sem seleção
      (`portaDaFicha` decide isso sozinho). `com-painel` veste a régua
      quando alguma gaveta está aberta, para o painel encostar nela sem
      costura (04-atlas.css). */}
  {regua && (
    <div
      className={`atlas-regua${gaveta ? ' com-painel' : ''}`}
      role="group"
      aria-label={t('barra.reguaAria')}
    >
      {portaDaBusca}
      {portaDasCamadas}
      {portaDaFicha}
      <span className="atlas-regua-filete" aria-hidden="true" />
      {botaoDeAjustes}
    </div>
  )}

  {/* A FILEIRA DE ALÇAS (item 62) — filha DIRETA de .hud-root, como
      todo overlay da casa: é a regra do `.bare-mode`
      (`> *:not(.scene-canvas)`) que a apaga no `?shot=2`, e ela só
      alcança filhos diretos.
      A ORDEM é a do mockup: buscar, camadas, tempo, ajustes — e a
      ficha como QUINTA, sempre presente e apagada sem seleção (Lote 9,
      pedido do dono). Uma linha que nunca quebra
      (fatia 9): quebrar em duas mudaria a base declarada e moveria a
      câmera no meio da sessão. */}
  {alcas && (
    <div className="atlas-alcas" role="group" aria-label={t('barra.alcasAria')}>
      {portaDaBusca}
      {portaDasCamadas}
      {hud.tempo && tempo && (
        <BotaoDoTempo
          aberta={gaveta === 'tempo'}
          onAlternar={() => alternarGaveta('tempo')}
          tempo={tempo}
          instanteDaFoto={instanteDaFoto}
        />
      )}
      {botaoDeAjustes}
      {portaDaFicha}
    </div>
  )}
    </>
  );
}
