// ============================================================
// Painel de ajustes — o que é GOSTO vira controle, não constante.
//
// O QUE ELE É DESDE 22/08 (item 61): quinze controles de RENDERIZAÇÃO e
// de sessão — curva de tom, exposição, qualidade, tamanho do texto, o
// convite e o link. As CAMADAS saíram daqui. Palavras do dono: *"atlas -
// camadas e ajustes concorrem. vc nao acha que varios elementos que hj
// estao em ajustes na verdade deveriam ser camadas?"* — e o fato que a
// queixa media: 17 dos 32 controles deste painel ERAM as camadas, que
// tinham ao mesmo tempo uma gaveta própria com seis delas. Duas portas
// para a mesma tabela. A porta agora é a gaveta (`GavetaDeCamadas`), nos
// dois modos, e este painel ficou com o que é dele.
//
// REDESENHO (05/09) — veredito do dono: *"muito complexo, muitas
// explicações em letra pequena, pouco claro o que é a opção que está
// sendo alterada"*. Três mudanças:
//  1. LINHA, não parágrafo — cada controle é `.ajustes-item`: rótulo à
//     esquerda, controle à direita. Os títulos agrupam linhas de mesmo
//     propósito.
//  2. AS NOTAS VIRARAM DICA — o texto miúdo que explicava cada opção só
//     aparece sob um "?": no hover/foco (CSS) ou fixado por clique
//     (estado `dicaPresa`, só um por vez).
//  3. GRUPOS DE BOTÃO VIRARAM SEGMENTADO — mesma semântica
//     (`role="group"`, `aria-pressed`), moldura só. Nos cinco controles
//     da gaveta Avançado, o segmento que bate com o valor que o PRESET
//     resolve ganha `.efetivo` — visível SÓ quando "Preset" é a escolha
//     ativa, para o visitante ver o que a máquina está desenhando sem
//     abrir mão de "Preset" para descobrir.
//
// AO VIVO: tom, exposição e tamanho do texto — o tick lê a cada quadro,
// então a troca é imediata.
//
// A QUALIDADE também troca ao vivo desde 2026-08-20 (Ajustes C): a
// metade assada dela — população da galáxia, tier do Sol, alvo de
// textura dos corpos — nasce num mundo paralelo (worker + bake fatiado)
// e entra por troca de ponteiro num quadro só. NADA no painel recarrega.
//
// A URL continua sendo a fonte de verdade: quem escreve nela é o App, e o
// painel só reflete e edita. Assim qualquer configuração vira link, e a
// captura headless (?t=&shot=2) enxerga exatamente o que a tela mostra —
// que é o que mantém scripts/visual/rodada.mjs honesto.
//
// DESDE A F2 DA ONDA 5 o painel não guarda tom nem exposição: esse
// estado subiu para o App. Não foi arrumação — o selo declara desvio de
// brilho, e com o estado aqui dentro o selo dizendo "voltei ao real"
// deixava o slider mostrando o valor antigo. Um estado, um dono.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { gatilhoDoDialogo, useDialogFocus } from '../lib/dialogFocus';
import { IDIOMAS, decimalDoIdioma, definirIdioma, enderecoDaApresentacao, t } from '../lib/idioma';
import type { ChaveDeTexto } from '../lib/idioma';
import { useIdioma } from '../hooks/useIdioma';
import { useDicaPresa } from '../hooks/useDicaPresa';
import { Ajuda } from './Ajuda';
import { CabecalhoDoPainel } from './CabecalhoDoPainel';
import { Icone } from './Icone';
import { Sanfona } from './Sanfona';
import { Segmentado } from './Segmentado';
import { DEGRAUS_DA_UI, rotuloDaEscala } from '../lib/uiScale';
import {
  QUALIDADES,
  gasVolumetricoEmTexto,
  nivelDaNebulosaEmTexto,
  particulasDaGalaxiaEmTexto,
  galaxiaEmTexto,
  nomeDoControleDoLaboratorio,
  valorDoLaboratorioEmTexto,
  poeiraEmTexto,
  rotuloDaEscalaDeResolucao,
  rotuloDaQualidade,
  varianteDaTerraEmTexto,
} from '../three/atlasConfig';
import { PRESETS, ESCALAS_DE_RESOLUCAO, FATOR_DO_RELEVO_REALCADO } from '../three/core/engine';
import type {
  EscolhaDeQualidade,
  EstadoDaQualidade,
  GasVolumetrico,
  DesenhoDasEstrelas,
  ModoDaLente,
  NivelDaNebulosa,
  ParticulasDaGalaxia,
  CaminhoDaGalaxia,
  RelevoDaTerra,
  TipoDePoeira,
  ToneMapMode,
  VarianteDaTerra,
} from '../three/core/engine';
import { DESENHOS_DAS_ESTRELAS, FORCA_DA_LENTE, MODOS_DA_LENTE, SUJEIRA_DA_LENTE } from '../three/core/engine';
import { AMOSTRAS_POR_TIER } from '../three/core/post';
import {
  CONTROLES_DO_LABORATORIO,
  laboratorioMexido,
  motivoDoBloqueio,
  presoAoTeto,
  padraoDoControle,
} from '../three/world/laboratorioDaGalaxia';
import type { IdDoLaboratorio } from '../three/world/laboratorioDaGalaxia';

/**
 * As quatro curvas. O NOME é marca (ACES, AgX) e não se traduz; a NOTA
 * é frase, e sai do dicionário na língua de agora (item 130).
 */
const CATEGORIAS = ['imagem', 'interface', 'desempenho', 'sessao'] as const;

const TONS: { id: ToneMapMode; nome: string; nota: ChaveDeTexto }[] = [
  { id: 'aces', nome: 'ACES', nota: 'ajustes.tom.aces' },
  { id: 'agx', nome: 'AgX', nota: 'ajustes.tom.agx' },
  { id: 'neutral', nome: 'Neutral', nota: 'ajustes.tom.neutral' },
  { id: 'linear', nome: 'Linear', nota: 'ajustes.tom.linear' },
];

/**
 * OS QUATRO ESTADOS DA SUAVIZAÇÃO DE BORDAS (item 145) — o primeiro
 * controle da gaveta AVANÇADO. `null` é "do preset": a ausência de
 * escolha, e o padrão. Os números são as amostras do alvo, e o rótulo
 * deles é o próprio número (2×, 4×) — marca de hardware, não frase, e
 * por isso não passa pelo dicionário.
 *
 * O nome sai por FUNÇÃO e não por texto assado: `t` lê a língua viva, e
 * uma tabela de constantes nasceria na língua do primeiro import.
 */
const AMOSTRAS: { valor: number | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  { valor: 0, nome: () => t('ajustes.msaaDesligada') },
  { valor: 2, nome: () => '2×' },
  { valor: 4, nome: () => '4×' },
];

/**
 * OS QUATRO ESTADOS DA NEBULOSA e os quatro da ESCALA DE RESOLUÇÃO
 * (item 145) — o segundo e o terceiro controles da gaveta. Mesmo molde
 * do MSAA: `null` é "do preset", e os valores são as CHAVES que vão à
 * URL e ao selo. Os níveis da nebulosa não têm números aqui de
 * propósito: quem guarda passos e escala é a tabela única do engine
 * (`NEBULOSA_POR_NIVEL`), a mesma que os presets consultam.
 */
const NEBULOSAS: { valor: NivelDaNebulosa | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['baixa', 'media', 'alta'] as const).map((n) => ({
    valor: n,
    nome: () => nivelDaNebulosaEmTexto(n),
  })),
];

const ESCALAS: { valor: number | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...ESCALAS_DE_RESOLUCAO.map((f) => ({
    valor: f as number,
    nome: () => rotuloDaEscalaDeResolucao(f),
  })),
];

/**
 * OS QUATRO ESTADOS DO GÁS VOLUMÉTRICO (item 145b) — o quarto controle
 * da gaveta, no mesmo molde da nebulosa: `null` é "do preset", e os
 * valores são as chaves que vão à URL (`?gas=`) e ao selo.
 */
const GASES: { valor: GasVolumetrico | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['antigo', 'fino', 'macio'] as const).map((g) => ({
    valor: g,
    nome: () => gasVolumetricoEmTexto(g),
  })),
];

/**
 * OS TRÊS ESTADOS DA TERRA (rodada das nuvens, 07/10) — no mesmo molde
 * do gás: `null` é "do preset", e os valores são as chaves que vão à
 * URL (`?terra=`) e ao selo.
 */
const TERRAS: { valor: VarianteDaTerra | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['classica', 'profundidade'] as const).map((v) => ({
    valor: v,
    nome: () => varianteDaTerraEmTexto(v),
  })),
];

/**
 * OS DOIS ESTADOS DO RELEVO DA TERRA (item 232) — sem "Preset": `real` é o
 * padrão em todo tier, e o realçado é modo declarado. O número do rótulo
 * sai do fator da casa, nunca redigitado no dicionário.
 */
const RELEVOS: { valor: RelevoDaTerra; nome: () => string }[] = [
  { valor: 'real', nome: () => t('ajustes.relevo.real') },
  {
    valor: 'realcado',
    nome: () => t('ajustes.relevo.realcado', { fator: FATOR_DO_RELEVO_REALCADO }),
  },
];

/** OS DOIS ESTADOS DOS LADRILHOS DA TERRA — sem segmento "Preset": a fileira
 *  mostra o pedido (a escolha à mão ou a do preset; só cinema liga). */
const LADRILHOS: { valor: boolean; nome: () => string }[] = [
  { valor: false, nome: () => t('ajustes.ladrilhos.desligado') },
  { valor: true, nome: () => t('ajustes.ladrilhos.ligado') },
];

/** OS DOIS ESTADOS DO AR E DAS NUVENS DA TERRA — sem preset: desligado é o padrão. */
const ARES: { valor: boolean; nome: () => string }[] = [
  { valor: false, nome: () => t('ajustes.ar.padrao') },
  { valor: true, nome: () => t('ajustes.ar.completa') },
];
const NUVENS: { valor: boolean; nome: () => string }[] = [
  { valor: false, nome: () => t('ajustes.nuvens.planas') },
  { valor: true, nome: () => t('ajustes.nuvens.volume') },
];

/**
 * OS QUATRO ESTADOS DAS PARTÍCULAS DA GALÁXIA (item 149) — o quinto
 * controle da gaveta, no mesmo molde do gás: `null` é "do preset", e os
 * valores são as chaves que vão à URL (`?particulas=`) e ao selo.
 */
const PARTICULAS: { valor: ParticulasDaGalaxia | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['todas', 'metade', 'quarto'] as const).map((p) => ({
    valor: p,
    nome: () => particulasDaGalaxiaEmTexto(p),
  })),
];

/**
 * OS QUATRO ESTADOS DA GALÁXIA DE FORA (12/11/2026), no molde das
 * partículas: `null` é "do preset" — a cadeia WebGPU → WebGL → clássica —,
 * e os valores são as chaves que vão à URL (`?galaxia=`) e ao selo.
 */
const GALAXIAS: { valor: CaminhoDaGalaxia | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['webgpu', 'particulas', 'classica'] as const).map((c) => ({
    valor: c,
    nome: () => galaxiaEmTexto(c),
  })),
];

/**
 * OS QUATRO ESTADOS DA POEIRA PERTO DE CASA (pedido do dono, 27/09) — o
 * sexto controle da gaveta, no mesmo molde do gás: `null` é "do
 * preset", e os valores são as chaves que vão à URL (`?poeira=`) e ao
 * selo.
 */
const POEIRAS: { valor: TipoDePoeira | null; nome: () => string }[] = [
  { valor: null, nome: () => t('ajustes.preset') },
  ...(['hoje', 'suave', 'media', 'forte'] as const).map((p) => ({
    valor: p,
    nome: () => poeiraEmTexto(p),
  })),
];

/**
 * UMA LINHA DO PAINEL — rótulo à esquerda (com o "?" de ajuda quando há
 * dica), controle à direita. É o átomo do redesenho: o que era um
 * `<h3>` mais um `<p className="ajustes-nota">` mais a fileira de
 * botões vira UM elemento, e a explicação só aparece quando pedida.
 *
 * A DICA mostra no hover/foco do "?" (CSS, `@media (hover: hover)` +
 * `:focus-visible` em `.hud-ajuda`, 08-ajustes.css) e FIXA no clique —
 * só uma por vez, e é por isso
 * que o estado mora no painel, não na linha: fixar a de baixo tem de
 * apagar a de cima. O botão em si é `components/Ajuda.tsx` (06/09) —
 * a gaveta de Camadas usa o mesmo átomo.
 */
function LinhaDeAjuste({
  id,
  rotulo,
  dica,
  dicaPresa,
  onAlternarDica,
  children,
}: {
  id: string;
  rotulo: string;
  dica?: ReactNode;
  dicaPresa: string | null;
  onAlternarDica: (id: string) => void;
  children: ReactNode;
}) {
  const presa = dicaPresa === id;
  return (
    <div className="ajustes-item">
      <span className="ajustes-rotulo-caixa">
        <span className="ajustes-rotulo">{rotulo}</span>
        {dica != null && (
          <Ajuda
            id={id}
            rotulo={rotulo}
            texto={dica}
            presa={presa}
            onAlternar={() => onAlternarDica(id)}
          />
        )}
      </span>
      <div className="ajustes-controle">{children}</div>
    </div>
  );
}

export function Ajustes({
  aberto,
  ativo,
  onFechar,
  qualidade,
  onQualidade,
  onAmostras,
  onNebulosa,
  onEscala,
  onGas,
  onTerra,
  onRelevo,
  onLadrilhos,
  onNuvensComVolume,
  onArTabelado,
  onParticulas,
  onGalaxia,
  onLaboratorio,
  onZerarLaboratorio,
  onPoeira,
  tom,
  onTom,
  lente,
  onLente,
  desenhoDasEstrelas,
  onDesenhoDasEstrelas,
  forcaDaLente,
  onForcaDaLente,
  sujeiraDaLente,
  onSujeiraDaLente,
  exposicao,
  onExposicao,
  escalaUi,
  onEscalaUi,
  rotulos3d,
  onRotulos3d,
  toqueNovo,
  onToqueNovo,
  grao,
  onGrao,
  urlParaCopiar,
  onReverConvite,
  onCreditos,
  celular = false,
}: {
  aberto: boolean;
  /** o FECHAMENTO LÓGICO (`gaveta === 'ajustes'`), para o foco — distinto
   *  de `aberto` (presença): ver `GavetaDeCamadas` (E2, PLANO-MOTION-UI.md
   *  §12.5 C1.2) */
  ativo: boolean;
  onFechar: () => void;
  /** o estado inteiro (escolha, tier vivo, medição) — Ajustes D */
  qualidade: EstadoDaQualidade;
  onQualidade: (q: EscolhaDeQualidade) => void;
  /** a suavização de bordas escolhida à mão (item 145); `null` = do preset */
  onAmostras: (amostras: number | null) => void;
  /** o nível da nebulosa escolhido à mão (item 145); `null` = do preset */
  onNebulosa: (nivel: NivelDaNebulosa | null) => void;
  /** a escala de resolução escolhida à mão (item 145); `null` = do preset */
  onEscala: (fator: number | null) => void;
  /** o gás volumétrico escolhido à mão (item 145b); `null` = do preset */
  onGas: (variante: GasVolumetrico | null) => void;
  /** a variante da Terra escolhida à mão (rodada das nuvens, 07/10); `null` = do preset */
  onTerra: (variante: VarianteDaTerra | null) => void;
  /** o relevo da Terra (item 232): real ou o realçado declarado */
  onRelevo: (relevo: RelevoDaTerra) => void;
  /** os ladrilhos da Terra baixados da rede, ligados ou não */
  onLadrilhos: (ativo: boolean) => void;
  /** a nuvem com volume da Terra, ligada ou não */
  onNuvensComVolume: (ativo: boolean) => void;
  /** o ar tabelado da Terra, ligado ou não */
  onArTabelado: (ativo: boolean) => void;
  /** a fração de partículas da galáxia escolhida à mão (item 149); `null` = do preset */
  onParticulas: (nivel: ParticulasDaGalaxia | null) => void;
  /** a galáxia de fora escolhida à mão (12/11/2026); `null` = a cadeia do preset */
  onGalaxia: (caminho: CaminhoDaGalaxia | null) => void;
  /** um controle do laboratório da galáxia (13/11/2026); `null` = padrão */
  onLaboratorio: (id: IdDoLaboratorio, valor: number | null) => void;
  /** "Voltar ao padrão": todos os controles do laboratório de uma vez */
  onZerarLaboratorio: () => void;
  /** a poeira perto de casa escolhida à mão (pedido do dono, 27/09); `null` = do preset */
  onPoeira: (variante: TipoDePoeira | null) => void;
  tom: ToneMapMode;
  onTom: (t: ToneMapMode) => void;
  /** a lente de cinema ESCOLHIDA (`?lente=`) — só muda os reflexos, nunca o
   *  céu; `null` = a do tier vivo (`PRESETS[tier].lente`) */
  lente: ModoDaLente | null;
  onLente: (m: ModoDaLente) => void;
  /** o desenho da luz das estrelas fortes (`?estrelas=`) */
  desenhoDasEstrelas: DesenhoDasEstrelas;
  onDesenhoDasEstrelas: (d: DesenhoDasEstrelas) => void;
  /** a força da lente (`?forcadalente=`), em % — 100 é ×1 da receita, o padrão é 45 */
  forcaDaLente: number;
  onForcaDaLente: (v: number) => void;
  /** a sujeira da lente (`?sujeiradalente=`), em % da sujeira da receita — o padrão é 15, 0 a desliga */
  sujeiraDaLente: number;
  onSujeiraDaLente: (v: number) => void;
  exposicao: number;
  onExposicao: (v: number) => void;
  /** fator do tamanho do texto do HUD (`?ui=`) — 1 é o de sempre */
  escalaUi: number;
  onEscalaUi: (v: number) => void;
  /** a BETA dos rótulos 3D (item 109) — só muda o desenho dos nomes */
  rotulos3d: boolean;
  onRotulos3d: (v: boolean) => void;
  toqueNovo: boolean;
  onToqueNovo: (v: boolean) => void;
  /** o granulado de filme sobre a imagem (`?grao=0` o desliga) */
  grao: boolean;
  onGrao: (v: boolean) => void;
  /** a URL de agora COM o instante da viagem (App.urlComMomento) */
  urlParaCopiar: () => string;
  /**
   * Reabre o convite dos três gestos (F5). Ausente fora do voo livre —
   * uma seção que reabrisse, no meio do filme, um convite que ensina a
   * voar seria um botão que não faz nada.
   */
  onReverConvite?: () => void;
  /** abre a gaveta dos Créditos — `true` pelo "♥ Apoiar", já no apoio */
  onCreditos: (apoio: boolean) => void;
  /** alça de arrasto no cabeçalho (`CabecalhoDoPainel`) — só na folha do celular */
  celular?: boolean;
}) {
  const [categoria, setCategoria] = useState<(typeof CATEGORIAS)[number]>('imagem');
  const [copiado, setCopiado] = useState(false);
  // O ANEL DE CONFIRMAÇÃO (reaudito C3d) — conta só sucessos REAIS do
  // clipboard; a falha (abaixo) nunca incrementa, então nunca acende — é
  // a mentira que o reaudito proíbe. `key={sucessosDeCopia}` remonta só o
  // `<span>` decorativo a cada sucesso (`.realce-anel`, 01-base.css), sem
  // tocar o botão em si.
  const [sucessosDeCopia, setSucessosDeCopia] = useState(0);
  // "AVANÇADO" RECOLHÍVEL (Lote 7) — fechado por padrão, sem persistir;
  // mesma anatomia do título de seção da ficha (`FichaDoObjeto.tsx`).
  const [avancadoAberto, setAvancadoAberto] = useState(false);
  // O LABORATÓRIO DA GALÁXIA, recolhido dentro do Avançado (13/11/2026):
  // quem abre o painel pela primeira vez não dá com onze fileiras de botões
  const [laboratorioAberto, setLaboratorioAberto] = useState(false);
  // A FALHA DO CLIPBOARD (§9) — `null` é "sem falha"; enquanto houver uma
  // URL aqui, o campo somente-leitura fica visível logo abaixo dos botões.
  const [urlSemCopia, setUrlSemCopia] = useState<string | null>(null);
  // O PEDIDO DE FOCO do campo — sobe a CADA falha, mesmo com a MESMA URL. O
  // clique limpa `urlSemCopia` e a falha a repõe no mesmo lote do React (é
  // síncrona quando não há `navigator.clipboard`), e `url → null → url`
  // resolve para o valor de antes: um efeito que dependesse só da URL não
  // rodaria na segunda falha, e o foco ficaria no botão. Por isso nunca zera.
  const [falhasDeCopia, setFalhasDeCopia] = useState(0);
  const campoSemCopiaRef = useRef<HTMLInputElement>(null);
  const { presa: dicaPresa, alternar: alternarDica, limpar: limparDica, aoTeclarEsc } = useDicaPresa();
  const idioma = useIdioma();

  // O painel NÃO aplica ?tone=/?exp= na montagem: efeito de filho roda antes
  // do efeito do pai, então o Director ainda não existe aqui. Quem aplica é o
  // App, junto de ?q= e ?pos=, depois do init.
  //
  // O Esc que ficava num listener de `window` aqui virou parte do módulo
  // único (D7): o mesmo hook que prende o foco, devolve ao gatilho e
  // declara `aria-modal` — as três coisas que este painel não tinha.
  const dialogo = useDialogFocus('ajustes', ativo, onFechar);

  // O PRESET VIVO — o que MSAA/nebulosa/gás/partículas resolvem quando o
  // visitante não escolheu nada na gaveta. `qualidade.tier` é o tier
  // QUE ESTÁ RODANDO (em Auto ele muda sem clique), então o "efetivo" que
  // a linha mostra é sempre o do quadro de agora, nunca o de um tier que
  // só existe no seletor.
  const presetVivo = PRESETS[qualidade.tier];
  const amostrasEfetivas = AMOSTRAS_POR_TIER[qualidade.tier];
  // A LENTE QUE A TELA TEM: a escolhida, senão a do tier vivo (em Auto ela
  // acompanha a troca de tier). A fileira marca essa — não há "Preset"
  // entre as quatro, e `.efetivo` sobre o segmento já selecionado só
  // empilharia o pontilhado no filete.
  const lenteAtual = lente ?? presetVivo.lente;

  // A CADA FALHA, o campo recebe foco com a URL selecionada — quem não
  // conseguiu copiar automaticamente já sai com o texto pronto para Ctrl+C
  // (§9), na primeira falha e nas seguintes (`falhasDeCopia`).
  useEffect(() => {
    if (falhasDeCopia > 0) {
      campoSemCopiaRef.current?.focus();
      campoSemCopiaRef.current?.select();
    }
  }, [falhasDeCopia]);

  // COPIAR LINK (§9) — `urlParaCopiar` não muda; sucesso mostra "Copiado ✓"
  // por 1,5 s (o rótulo do botão não muda mais), falha (promessa rejeitada
  // ou sem `navigator.clipboard`) guarda a URL para o campo de leitura. Um
  // novo clique sempre limpa a falha antes de tentar de novo.
  function aoClicarCopiarLink() {
    setUrlSemCopia(null);
    const url = urlParaCopiar();
    const falha = () => {
      setUrlSemCopia(url);
      setFalhasDeCopia((n) => n + 1);
    };
    if (!navigator.clipboard?.writeText) {
      falha();
      return;
    }
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopiado(true);
        setSucessosDeCopia((n) => n + 1);
        setTimeout(() => setCopiado(false), 1500);
      })
      .catch(falha);
  }

  if (!aberto) return null;

  return (
    <div
      className="hud-cartao hud-dialogo ajustes"
      aria-label={t('ajustes.aria')}
      {...dialogo}
      onClick={() => {
        // CLIQUE EM QUALQUER LUGAR DO PAINEL desfixa a dica presa — o "?"
        // que a fixou já parou o próprio clique (`stopPropagation`), então
        // só chega aqui quem clicou fora dela.
        if (dicaPresa) limparDica();
      }}
      // ESC COM DICA PRESA desfixa e NÃO fecha o diálogo (`aoTeclarEsc`,
      // `hooks/useDicaPresa.ts` — o mesmo handler dos outros quatro
      // painéis, Lote 2a).
      onKeyDownCapture={aoTeclarEsc}
    >
      <CabecalhoDoPainel
        titulo={t('ajustes.titulo')}
        onFechar={onFechar}
        rotuloFechar={t('ajustes.fechar')}
        celular={celular}
      >
        <div className="ajustes-navegacao" role="group" aria-label={t('ajustes.categorias')}>
          {CATEGORIAS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={categoria === id}
              aria-controls={`ajustes-painel-${id}`}
              onClick={() => {
                setCategoria(id);
                dialogo.ref.current?.scrollTo(0, 0);
              }}
            >
              <span>{t(`ajustes.grupo.${id}`)}</span>
            </button>
          ))}
        </div>
      </CabecalhoDoPainel>

      <section
        id="ajustes-painel-imagem"
        aria-label={t('ajustes.grupo.imagem')}
        hidden={categoria !== 'imagem'}
      >
        {/* EXPOSIÇÃO não tem "?": nunca teve nota própria (a frase que
            existia era só o valor, não uma explicação), e o redesenho não
            inventa texto novo — o valor mora ao lado do controle. */}
        <LinhaDeAjuste
          id="exposicao"
          rotulo={t('ajustes.exposicao')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <input
            type="range"
            min="0.4"
            max="2.2"
            step="0.02"
            value={exposicao}
            aria-label={t('ajustes.exposicao')}
            onChange={(e) => onExposicao(Number(e.target.value))}
          />
          <span className="ajustes-valor">{decimalDoIdioma(exposicao.toFixed(2))}</span>
        </LinhaDeAjuste>

        <LinhaDeAjuste
          id="lente"
          rotulo={t('ajustes.lente')}
          dica={t('ajustes.lenteNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.lente')}
            valor={lenteAtual}
            opcoes={MODOS_DA_LENTE.map((modo) => ({ valor: modo, nome: t(`ajustes.lente.${modo}`) }))}
            onEscolher={onLente}
            // quatro lentes com nome comprido ("Anamórfica", "Hollywood") não cabem numa
            // fileira no celular: lá viram a grade 2×2 de botões iguais (09-celular.css)
            classeExtra="ajustes-seg--lente"
          />
        </LinhaDeAjuste>
        {/* A FORÇA DA LENTE (o dono, 09/10: "os estilos mais uma barra de força") e
            a SUJEIRA (08/12): com "Nenhuma" não há reflexo a fortalecer, e o painel não
            tem controle desabilitado em lugar nenhum — então as linhas somem, e os
            valores ficam guardados */}
        {lenteAtual !== 'nenhuma' && (
          <>
            <LinhaDeAjuste
              id="forcaDaLente"
              rotulo={t('ajustes.forcaDaLente')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <input
                type="range"
                min={FORCA_DA_LENTE.minima}
                max={FORCA_DA_LENTE.maxima}
                step={FORCA_DA_LENTE.passo}
                value={forcaDaLente}
                aria-label={t('ajustes.forcaDaLente')}
                onChange={(e) => onForcaDaLente(Number(e.target.value))}
              />
              <span className="ajustes-valor">{forcaDaLente}%</span>
            </LinhaDeAjuste>
            <LinhaDeAjuste
              id="sujeiraDaLente"
              rotulo={t('ajustes.sujeiraDaLente')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <input
                type="range"
                min={SUJEIRA_DA_LENTE.minima}
                max={SUJEIRA_DA_LENTE.maxima}
                step={SUJEIRA_DA_LENTE.passo}
                value={sujeiraDaLente}
                aria-label={t('ajustes.sujeiraDaLente')}
                onChange={(e) => onSujeiraDaLente(Number(e.target.value))}
              />
              <span className="ajustes-valor">{sujeiraDaLente}%</span>
            </LinhaDeAjuste>
          </>
        )}

        <LinhaDeAjuste
          id="estrelas"
          rotulo={t('ajustes.estrelas')}
          dica={t('ajustes.estrelasNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.estrelas')}
            valor={desenhoDasEstrelas}
            opcoes={DESENHOS_DAS_ESTRELAS.map((d) => ({ valor: d, nome: t(`ajustes.estrelas.${d}`) }))}
            onEscolher={onDesenhoDasEstrelas}
            // a grade 2×2 da lente no celular, pelo mesmo motivo
            classeExtra="ajustes-seg--lente"
          />
        </LinhaDeAjuste>

        <LinhaDeAjuste
          id="grao"
          rotulo={t('ajustes.grao')}
          dica={t('ajustes.graoNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.grao')}
            valor={grao}
            opcoes={[
              { valor: true, nome: t('ajustes.grao.ligado') },
              { valor: false, nome: t('ajustes.grao.desligado') },
            ]}
            onEscolher={onGrao}
          />
        </LinhaDeAjuste>
      </section>

      <section
        id="ajustes-painel-interface"
        aria-label={t('ajustes.grupo.interface')}
        hidden={categoria !== 'interface'}
      >
        {/* O SELETOR DE IDIOMA (item 130, F1). Mora AQUI e não na barra
            nem na URL: a barra é o lugar do que se usa a toda hora, e a
            URL desta casa é espelho da vista, não painel — knob de URL
            foi recusado pelo dono. Troca a língua AO VIVO, sem recarregar.
            O nome de cada língua vem NA PRÓPRIA LÍNGUA ("Português",
            "English"): quem não lê a língua de agora precisa reconhecer a
            dele na lista, e "Portuguese" não ajuda quem procura o
            português. */}
        <LinhaDeAjuste
          id="idioma"
          rotulo={t('ajustes.idioma')}
          dica={t('ajustes.idiomaNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.idioma')}
            valor={idioma}
            opcoes={IDIOMAS.map((lingua) => ({
              valor: lingua.id,
              nome: lingua.nome,
              lang: lingua.id,
            }))}
            onEscolher={definirIdioma}
          />
        </LinhaDeAjuste>

        <LinhaDeAjuste
          id="texto"
          rotulo={t('ajustes.texto', { degrau: rotuloDaEscala(escalaUi) })}
          dica={t('ajustes.textoNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.texto', { degrau: rotuloDaEscala(escalaUi) })}
            valor={escalaUi}
            opcoes={DEGRAUS_DA_UI.map((f) => ({ valor: f, nome: rotuloDaEscala(f) }))}
            onEscolher={onEscalaUi}
          />
        </LinhaDeAjuste>

        <LinhaDeAjuste
          id="rotulos3d"
          rotulo={t('ajustes.rotulos3d')}
          dica={t('ajustes.rotulos3dNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.rotulos3d')}
            valor={rotulos3d}
            opcoes={[
              { valor: false, nome: t('ajustes.desligados') },
              { valor: true, nome: t('ajustes.ligados') },
            ]}
            onEscolher={onRotulos3d}
          />
        </LinhaDeAjuste>

        <LinhaDeAjuste
          id="toque"
          rotulo={t('ajustes.toque')}
          dica={t('ajustes.toqueNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.toque')}
            valor={toqueNovo}
            opcoes={[
              { valor: true, nome: t('ajustes.toqueNovo') },
              { valor: false, nome: t('ajustes.toqueAnterior') },
            ]}
            onEscolher={onToqueNovo}
          />
        </LinhaDeAjuste>
      </section>

      <section
        id="ajustes-painel-desempenho"
        aria-label={t('ajustes.grupo.desempenho')}
        hidden={categoria !== 'desempenho'}
      >
        <LinhaDeAjuste
          id="qualidade"
          rotulo={t('ajustes.qualidade')}
          dica={t('ajustes.qualidadeNota')}
          dicaPresa={dicaPresa}
          onAlternarDica={alternarDica}
        >
          <Segmentado
            aria={t('ajustes.qualidade')}
            valor={qualidade.escolha}
            opcoes={QUALIDADES.map((q) => ({ valor: q.id, nome: q.nome }))}
            onEscolher={onQualidade}
            // A GRADE 2×2 COM TEXTO GRANDE (auditoria celular, 13/09) — só
            // a Qualidade tem quatro opções e nome de sobra ("Performance")
            // para estourar a folha do celular; a classe é o gancho que
            // `08-ajustes.css` lê (`.ajustes-seg--qualidade`).
            classeExtra="ajustes-seg--qualidade"
          />
        </LinhaDeAjuste>
        {/* A MEDIÇÃO, DITA (Ajustes D). A frase é a mesma do título do
            seletor da barra — uma função só (`rotuloDaQualidade`), senão
            os dois hospedeiros contariam a mesma coisa de dois jeitos.
            Ela é `aria-live` porque muda SOZINHA: quem está com o painel
            aberto quando o quadro engasga tem de ouvir a sugestão sem
            precisar reabrir nada. */}
        {/* CLASSE MANTIDA (`ajustes-medida`): `scripts/visual/atlas-smoke.mjs`
            lê este seletor para tirar a leitura de q/s da captura — trocar o
            nome quebraria um consumidor fora deste arquivo, calado. */}
        <p className="ajustes-medida" role="status" aria-live="polite">
          {rotuloDaQualidade(qualidade)}
        </p>

        <h4 className="ajustes-titulo-secao">
          <button
            type="button"
            aria-expanded={avancadoAberto}
            aria-controls="ajustes-avancado"
            onClick={() => setAvancadoAberto((v) => !v)}
          >
            <span>{t('ajustes.avancado')}</span>
            <span className="atlas-ficha-seta" aria-hidden="true">
              <Icone nome="chevronDireita" tamanho={16} />
            </span>
          </button>
        </h4>

        <Sanfona id="ajustes-avancado" aberta={avancadoAberto}>
          <section className="ajustes-grupo" aria-labelledby="ajustes-grupo-renderizacao">
            <h5 className="ajustes-grupo-titulo" id="ajustes-grupo-renderizacao">
              {t('ajustes.grupo.renderizacao')}
            </h5>
            <LinhaDeAjuste
              id="tom"
              rotulo={t('ajustes.tom')}
              dica={
                <>
                  <p>{t('ajustes.tomNota')}</p>
                  <ul className="ajustes-dica-lista">
                    {TONS.map((curva) => (
                      <li key={curva.id}>
                        <strong>{curva.nome}</strong> — {t(curva.nota)}
                      </li>
                    ))}
                  </ul>
                </>
              }
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.tom')}
                valor={tom}
                opcoes={TONS.map((curva) => ({ valor: curva.id, nome: curva.nome }))}
                onEscolher={onTom}
              />
            </LinhaDeAjuste>

            <LinhaDeAjuste
              id="msaa"
              rotulo={t('ajustes.msaa')}
              dica={t('ajustes.msaaNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.msaa')}
                valor={qualidade.amostras}
                opcoes={AMOSTRAS.map((a) => ({
                  valor: a.valor,
                  nome: a.nome(),
                  efetivo:
                    qualidade.amostras === null &&
                    a.valor !== null &&
                    a.valor === amostrasEfetivas,
                }))}
                onEscolher={onAmostras}
              />
            </LinhaDeAjuste>

            {/* ESCALA DE RESOLUÇÃO não ganha `.efetivo`: o teto do preset é
                `min(dpr do monitor, pixelRatio do preset)` — depende do
                MONITOR, não é uma fração fixa entre as três da lista, e
                fingir uma marcaria o segmento errado em metade das telas. */}
            <LinhaDeAjuste
              id="escala"
              rotulo={t('ajustes.escalaDeResolucao')}
              dica={t('ajustes.escalaDeResolucaoNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.escalaDeResolucao')}
                valor={qualidade.escala}
                opcoes={ESCALAS.map((e) => ({ valor: e.valor, nome: e.nome() }))}
                onEscolher={onEscala}
              />
            </LinhaDeAjuste>
          </section>

          <section className="ajustes-grupo" aria-labelledby="ajustes-grupo-terra">
            <h5 className="ajustes-grupo-titulo" id="ajustes-grupo-terra">
              {t('ajustes.grupo.terra')}
            </h5>
            <LinhaDeAjuste
              id="terra"
              rotulo={t('ajustes.terraControle')}
              dica={t('ajustes.terraNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.terraControle')}
                valor={qualidade.terra}
                opcoes={TERRAS.map((v) => ({
                  valor: v.valor,
                  nome: v.nome(),
                  efetivo:
                    qualidade.terra === null && v.valor !== null && v.valor === presetVivo.terra,
                }))}
                onEscolher={onTerra}
              />
            </LinhaDeAjuste>

            {/* O RELEVO DA TERRA (item 232) — colado na Terra, porque só a
                variante com profundidade o desenha (na clássica ele não muda
                nada, e a dica diz). Os dois botões em colunas IGUAIS
                (`ajustes-seg--par`): "Real" é curto e "Realçado 3×" não. */}
            <LinhaDeAjuste
              id="relevo"
              rotulo={t('ajustes.relevoControle')}
              dica={t('ajustes.relevoNota', { fator: FATOR_DO_RELEVO_REALCADO })}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.relevoControle')}
                valor={qualidade.relevo}
                opcoes={RELEVOS.map((r) => ({ valor: r.valor, nome: r.nome() }))}
                onEscolher={onRelevo}
                classeExtra="ajustes-seg--par"
              />
            </LinhaDeAjuste>

            {/* OS LADRILHOS DA TERRA — colados no relevo pelo mesmo motivo:
                só a Terra com profundidade os usa, e a dica diz. */}
            <LinhaDeAjuste
              id="ladrilhos"
              rotulo={t('ajustes.ladrilhosControle')}
              dica={t('ajustes.ladrilhosNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.ladrilhosControle')}
                valor={qualidade.ladrilhos}
                opcoes={LADRILHOS.map((l) => ({ valor: l.valor, nome: l.nome() }))}
                onEscolher={onLadrilhos}
                classeExtra="ajustes-seg--par"
              />
            </LinhaDeAjuste>

            {/* O AR E AS NUVENS DA TERRA — colados nos ladrilhos pelo mesmo
                motivo: só a Terra com profundidade os desenha, e a dica diz. */}
            <LinhaDeAjuste
              id="arDaTerra"
              rotulo={t('ajustes.arControle')}
              dica={t('ajustes.arNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.arControle')}
                valor={qualidade.arTabelado}
                opcoes={ARES.map((a) => ({ valor: a.valor, nome: a.nome() }))}
                onEscolher={onArTabelado}
                classeExtra="ajustes-seg--par"
              />
            </LinhaDeAjuste>

            <LinhaDeAjuste
              id="nuvensDaTerra"
              rotulo={t('ajustes.nuvensControle')}
              dica={t('ajustes.nuvensNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.nuvensControle')}
                valor={qualidade.nuvensComVolume}
                opcoes={NUVENS.map((n) => ({ valor: n.valor, nome: n.nome() }))}
                onEscolher={onNuvensComVolume}
                classeExtra="ajustes-seg--par"
              />
            </LinhaDeAjuste>
          </section>

          <section className="ajustes-grupo" aria-labelledby="ajustes-grupo-galaxia">
            <h5 className="ajustes-grupo-titulo" id="ajustes-grupo-galaxia">
              {t('ajustes.grupo.galaxia')}
            </h5>
            <LinhaDeAjuste
              id="nebulosa"
              rotulo={t('ajustes.nebulosaControle')}
              dica={t('ajustes.nebulosaNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.nebulosaControle')}
                valor={qualidade.nebulosa}
                opcoes={NEBULOSAS.map((n) => ({
                  valor: n.valor,
                  nome: n.nome(),
                  efetivo:
                    qualidade.nebulosa === null &&
                    n.valor !== null &&
                    n.valor === presetVivo.nebulosa,
                }))}
                onEscolher={onNebulosa}
              />
            </LinhaDeAjuste>

            <LinhaDeAjuste
              id="gas"
              rotulo={t('ajustes.gasControle')}
              dica={t('ajustes.gasNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.gasControle')}
                valor={qualidade.gas}
                opcoes={GASES.map((g) => ({
                  valor: g.valor,
                  nome: g.nome(),
                  efetivo:
                    qualidade.gas === null && g.valor !== null && g.valor === presetVivo.gas,
                }))}
                onEscolher={onGas}
              />
            </LinhaDeAjuste>

            <LinhaDeAjuste
              id="poeira"
              rotulo={t('ajustes.poeira')}
              dica={t('ajustes.poeiraNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.poeira')}
                valor={qualidade.poeira}
                opcoes={POEIRAS.map((p) => ({
                  valor: p.valor,
                  nome: p.nome(),
                  efetivo:
                    qualidade.poeira === null && p.valor !== null && p.valor === presetVivo.poeira,
                }))}
                onEscolher={onPoeira}
              />
            </LinhaDeAjuste>

            <LinhaDeAjuste
              id="particulas"
              rotulo={t('ajustes.particulasControle')}
              dica={t('ajustes.particulasNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.particulasControle')}
                valor={qualidade.particulas}
                opcoes={PARTICULAS.map((p) => ({
                  valor: p.valor,
                  nome: p.nome(),
                  efetivo:
                    qualidade.particulas === null &&
                    p.valor !== null &&
                    p.valor === presetVivo.particulas,
                }))}
                onEscolher={onParticulas}
              />
            </LinhaDeAjuste>

            {/* A GALÁXIA (12/11/2026): o `.efetivo` marca quem ESTÁ desenhando —
                a cadeia pode ter caído para o degrau de baixo, com o preset OU
                com a escolha à mão (18/11/2026: o WebGPU marcado com o WebGL
                desenhando era a queda calada) —, e a frase de baixo diz por quê */}
            <LinhaDeAjuste
              id="galaxia"
              rotulo={t('ajustes.galaxiaControle')}
              dica={t('ajustes.galaxiaNota')}
              dicaPresa={dicaPresa}
              onAlternarDica={alternarDica}
            >
              <Segmentado
                aria={t('ajustes.galaxiaControle')}
                valor={qualidade.galaxia}
                opcoes={GALAXIAS.map((g) => ({
                  valor: g.valor,
                  nome: g.nome(),
                  efetivo: g.valor === qualidade.galaxiaViva && qualidade.galaxia !== qualidade.galaxiaViva,
                }))}
                onEscolher={onGalaxia}
              />
            </LinhaDeAjuste>
            <p className="ajustes-lab-motivo" role="status" aria-live="polite">
              {qualidade.galaxiaQueda && t(`ajustes.galaxiaQueda.${qualidade.galaxiaQueda}`)}
            </p>

            {/* O LABORATÓRIO DA GALÁXIA (13/11/2026) — os botões do protótipo
                WebGPU e os do WebGL, colado na Galáxia porque é dela que ele
                depende: o que não vale no caminho que DESENHA fica à vista e
                desligado, com o motivo dito uma vez por grupo. Mesma anatomia do
                Avançado (título recolhível, fechado por padrão). */}
            <h5 className="ajustes-titulo-secao">
              <button
                type="button"
                aria-expanded={laboratorioAberto}
                aria-controls="ajustes-laboratorio"
                onClick={() => setLaboratorioAberto((v) => !v)}
              >
                <span>{t('ajustes.lab.titulo')}</span>
                <span className="atlas-ficha-seta" aria-hidden="true">
                  <Icone nome="chevronDireita" tamanho={16} />
                </span>
              </button>
            </h5>
            <Sanfona id="ajustes-laboratorio" aberta={laboratorioAberto}>
              {(['webgpu', 'webgl'] as const).map((motor) => {
                const controles = CONTROLES_DO_LABORATORIO.filter((c) => c.motor === motor);
                const motivo = motivoDoBloqueio(controles[0].id, qualidade.galaxiaViva);
                // os presos ao teto: o caminho vale, mas com o teto do tier eles não mudam a imagem
                const preso = (id: IdDoLaboratorio) =>
                  motivo === null && presoAoTeto(id, qualidade.laboratorio, qualidade.tier);
                return (
                  <div className="ajustes-lab-grupo" key={motor}>
                    <p className="ajustes-lab-grupo-titulo">{t(`ajustes.lab.grupo.${motor}`)}</p>
                    {motivo && <p className="ajustes-lab-motivo">{t(`ajustes.lab.bloqueio.${motivo}`)}</p>}
                    {controles.some((c) => preso(c.id)) && (
                      <p className="ajustes-lab-motivo">{t('ajustes.lab.bloqueio.teto')}</p>
                    )}
                    {controles.map((c) => {
                      const valor = qualidade.laboratorio[c.id];
                      const padrao = padraoDoControle(c.id, qualidade.tier);
                      const nome = nomeDoControleDoLaboratorio(c.id);
                      return (
                        <LinhaDeAjuste
                          key={c.id}
                          id={`lab-${c.id}`}
                          rotulo={nome}
                          dica={t(`ajustes.lab.${c.id}Nota` as ChaveDeTexto)}
                          dicaPresa={dicaPresa}
                          onAlternarDica={alternarDica}
                        >
                          {c.aplica === 'reassar' && qualidade.galaxiaReassando && (
                            <span className="ajustes-lab-aplicando" role="status">
                              {t('ajustes.lab.aplicando')}
                            </span>
                          )}
                          <Segmentado
                            aria={nome}
                            valor={valor}
                            desabilitado={motivo !== null || preso(c.id)}
                            opcoes={[
                              {
                                valor: null,
                                nome: t('ajustes.preset'),
                              },
                              ...c.valores.map((v) => ({
                                valor: v as number | null,
                                nome: valorDoLaboratorioEmTexto(c.id, v),
                                efetivo: valor === null && v === padrao,
                              })),
                            ]}
                            onEscolher={(v) => onLaboratorio(c.id, v)}
                          />
                        </LinhaDeAjuste>
                      );
                    })}
                  </div>
                );
              })}
              <div className="ajustes-acoes">
                <button
                  type="button"
                  className="ajustes-copiar"
                  disabled={!laboratorioMexido(qualidade.laboratorio)}
                  onClick={onZerarLaboratorio}
                >
                  <span>{t('ajustes.lab.voltar')}</span>
                </button>
              </div>
            </Sanfona>
          </section>
        </Sanfona>
      </section>

      <section
        id="ajustes-painel-sessao"
        aria-label={t('ajustes.grupo.sessao')}
        hidden={categoria !== 'sessao'}
      >
        {/* OS DOIS BOTÕES DE AÇÃO (Lote 7) — largura cheia, empilhados, sem
            rótulo; "rever o convite" só existe no voo livre (`onReverConvite`
            ausente fora dele) e conserva o "?" com a nota do convite. */}
        <div className="ajustes-acoes">
          {onReverConvite && (
            <div className="ajustes-item ajustes-acao">
              <button type="button" className="ajustes-copiar" onClick={onReverConvite}>
                {/* `<span>` (C2 do plano de motion): a pressão da casa
                    afunda o filho (`> *`), e texto solto não tinha caixa
                    própria para comprimir. */}
                <span>{t('ajustes.reverConvite')}</span>
              </button>
              <Ajuda
                id="convite"
                rotulo={t('ajustes.convite')}
                texto={t('ajustes.conviteNota')}
                presa={dicaPresa === 'convite'}
                onAlternar={() => alternarDica('convite')}
              />
            </div>
          )}
          <button type="button" className="ajustes-copiar" onClick={aoClicarCopiarLink}>
            <span>{t('ajustes.copiarLink')}</span>
            {sucessosDeCopia > 0 && (
              <span className="realce-anel" aria-hidden="true" key={sucessosDeCopia} />
            )}
          </button>
          {/* O caminho de volta à página de apresentação: quem entrou por um
              link direto nunca passou por ela. Aba nova, para não perder o voo. */}
          <a className="ajustes-copiar" href={enderecoDaApresentacao(idioma)} target="_blank" rel="noopener">
            <span>{t('ajustes.sobre')}</span>
          </a>
          {/* Os Créditos trocam este painel pela folha deles (uma gaveta só
              por vez). "Créditos" é o gatilho declarado; "♥ Apoiar" abre a
              mesma folha já no apoio, e por isso não declara um segundo. */}
          <button
            type="button"
            className="ajustes-copiar"
            onClick={() => onCreditos(false)}
            {...gatilhoDoDialogo('creditos', false)}
          >
            <span>{t('ajustes.creditos')}</span>
          </button>
          <button type="button" className="ajustes-copiar" aria-haspopup="dialog" onClick={() => onCreditos(true)}>
            <span>{t('ajustes.apoiar')}</span>
          </button>
        </div>
        {/* ESTADO SEMPRE PRESENTE (§9) — vazio fora do sucesso, só para o
            leitor de tela anunciar a troca quando "Copiado ✓" aparece. */}
        <p className="ajustes-copiar-estado" role="status" aria-live="polite">
          {copiado ? t('ajustes.copiado') : ''}
        </p>
        {urlSemCopia != null && (
          <>
            <div className="ajustes-aviso-falha" role="alert">
              <Icone nome="alerta" tamanho={16} />
              <span>{t('ajustes.copiaFalhou')}</span>
            </div>
            <input
              ref={campoSemCopiaRef}
              className="ajustes-campo-leitura"
              type="text"
              readOnly
              value={urlSemCopia}
              aria-label={t('ajustes.copiarLink')}
              onFocus={(e) => e.currentTarget.select()}
            />
          </>
        )}
      </section>
    </div>
  );
}
