// ============================================================
// O SELO DE HONESTIDADE — o REGISTRO ÚNICO dos caminhos que mexem no
// que a tela mostra, e a conta pura que decide o que o selo diz
// (Onda 5, decisão D1).
//
// POR QUE UM REGISTRO, e não uma lista dentro do componente: o defeito
// que o doador cometeu foi enumerar à mão, no componente, os casos em
// que a imagem estava alterada — a lista envelhecia calada a cada porta
// nova, e o selo passava a mentir com a melhor das intenções. Aqui a
// lista é DADO, tem teste de COMPLETUDE (`selo.test.ts`) varrendo os
// arquivos que governam a imagem, e uma porta nova nesses arquivos sem
// entrada aqui QUEBRA O TESTE. É assim que a gradação por contexto da
// F6 é obrigada a se declarar antes de nascer.
//
// E o que o registro não conhece também está coberto, do lado de fora:
// qualquer parâmetro presente na URL que não tenha entrada aqui conta
// como desvio ("não sei o que essa porta faz, então não prometo real").
// Isso alcança as varreduras de calibração espalhadas pelos shaders e
// pelo mundo (?chromsat=, ?samples=, ?warpamp=, ?corewall=…), que não
// são portas de produto e não têm por que entrar na tabela.
//
// OS DOIS EIXOS são diferentes por natureza:
//  - BRILHO deriva DESTE registro (é o que D1 pede);
//  - ESCALA deriva da GEOMETRIA, não de porta nenhuma: quem decide é o
//    mesmo par de rampas que a cena usa para trocar o disco artístico do
//    Sol pelo ponto fotométrico (`lodStellar`). Não há porta de URL que
//    altere a escala hoje, e inventar uma entrada vazia para simetria
//    seria config morta.
//
// Módulo PURO: sem window, sem three, sem React.
// ============================================================
import { ENTREGA_DO_BURACO_PC, LIMIAR_SISTEMA_SOLAR_PC, acusacaoDaEscala } from './escala';
import {
  CAMADAS,
  gasVolumetricoEmTexto,
  varianteDaTerraEmTexto,
  nivelDaNebulosaEmTexto,
  particulasDaGalaxiaEmTexto,
  galaxiaEmTexto,
  nomeDoControleDoLaboratorio,
  valorDoLaboratorioEmTexto,
  poeiraEmTexto,
  rotuloDaEscalaDeResolucao,
} from './atlasConfig';
import { decimalDoIdioma, t } from '../lib/idioma';
import { PT } from '../lib/idioma/pt';
import type {
  GasVolumetrico,
  ModoDaLente,
  VarianteDaTerra,
  NivelDaNebulosa,
  ParticulasDaGalaxia,
  CaminhoDaGalaxia,
  QualityLevel,
  TipoDePoeira,
  ToneMapMode,
} from './core/engine';
import { TOM_PADRAO } from './core/engine';
import { CONTROLES_DO_LABORATORIO } from './world/laboratorioDaGalaxia';
import type { Laboratorio } from './world/laboratorioDaGalaxia';
import type { PoseDoLink } from './cinematic/atlasRig';
import type { PoliticaDeLuz } from '../lib/atlas/luz';
import { LANTERNA_DE_LEITURA, PASSOS_DA_EXPOSICAO_REAL } from '../lib/atlas/luzDaVisita';

// ---- a copy herdada (D1). Três pares são verbatim do i18n do doador;
// "BRILHO ASSISTIDO" é MELHORIA declarada: o doador escreve só
// "ASSISTIDO", e a casa iguala o padrão do eixo irmão (Estado da
// Onda 5, conflito 6). ------------------------------------------------
// AS PALAVRAS DO VEREDITO — o valor em pt-BR, tirado do dicionário
// (item 130) para não haver duas redações da mesma palavra. A TELA não
// lê daqui: o HUD chama `t('selo.escalaReal')` e companhia, e troca de
// língua ao vivo. Estes quatro continuam sendo a régua em pt-BR que as
// guardas comparam.
export const ESCALA_REAL = PT['selo.escalaReal'];
export const FORA_DE_ESCALA = PT['selo.foraDeEscala'];
export const BRILHO_REAL = PT['selo.brilhoReal'];
export const BRILHO_ASSISTIDO = PT['selo.brilhoAssistido'];

/** A tese do selo, em pt-BR — herdada do doador e traduzida. */
export const TESE_DO_SELO = PT['selo.tese'];

/**
 * OS TRÊS TIERS DE RÓTULO (D1) — a procedência de cada coisa que a cena
 * desenha, no vocabulário que a legenda usa. Não é enfeite: é o
 * vocabulário que os consumidores da Onda 7 (raios, espectros, massas)
 * já vão nascer obrigados a usar, em vez de apresentar modelo como
 * medida.
 */
export type Procedencia = 'medido' | 'derivado' | 'artistico';

export const PROCEDENCIA: Record<Procedencia, { rotulo: string; oQue: string }> = {
  medido: {
    get rotulo() { return t('selo.tier.medido'); },
    get oQue() { return t('selo.tier.medidoOQue'); },
  },
  // A GALÁXIA ENTROU AQUI em 12/11/2026, quando a de partículas virou
  // padrão: cada ponto é sorteado de um modelo guiado pela literatura —
  // nada pintado. A clássica (lâminas) só existe escolhida à mão, e aí o
  // registro declara a escolha (`galaxia`).
  derivado: {
    get rotulo() { return t('selo.tier.derivado'); },
    get oQue() { return t('selo.tier.derivadoOQue'); },
  },
  /**
   * O TERCEIRO ARTIFÍCIO, que entrou em 2026-08-13. Esta entrada
   * declarava DOIS — "o disco do Sol e o clarão" — e a cena desenhava
   * TRÊS: faltavam os spikes de difração em cruz das estrelas, vivos em
   * dois shaders independentes (`shaders/starShaders.ts`, no bloco
   * guardado por `vSat > 0.001`, e a receita do filme, hoje em
   * `world/clarao.ts`, onde o `spikes` entra em `col` e no alfa).
   *
   * E eles são artifício pelo critério mais duro que existe: a cruz não
   * é propriedade nenhuma da estrela. É o padrão que as HASTES do
   * espelho secundário de um telescópio imprimem na luz que passa por
   * elas — não há telescópio nesta cena, e a estrela real é um ponto. O
   * selo que enumera o que é inventado e esquece o inventado mais
   * VISÍVEL do quadro mente pela lista curta, que é exatamente o defeito
   * que o cabeçalho deste arquivo promete não repetir ("a lista
   * envelhecia calada").
   *
   * A COPY É CURTA DE PROPÓSITO, e o motivo é medido: esta linha é a
   * `.atlas-selo-legenda`, dentro da caixa `.atlas-selo` cuja altura o
   * juiz de a11y MEDE (`scripts/visual/a11y.mjs`, `medirCobertura`)
   * contra o retângulo útil do enquadramento e contra o piso doutrinário
   * de "o HUD deixa mais da metade da altura livre". Cada linha a mais
   * na legenda cresce a caixa e come quadro. "cruz de luz" e não
   * "spikes de difração" pela mesma razão de todo o resto do selo: quem
   * lê isto na tela é o visitante, não o shader.
   */
  artistico: {
    get rotulo() { return t('selo.tier.artistico'); },
    get oQue() { return t('selo.tier.artisticoOQue'); },
  },
};

/**
 * O QUARTO SEGMENTO DA LEGENDA, e ele só aparece quando é verdade: a
 * CARTOGRAFIA caiu. Frase curta pelo mesmo motivo medido do tier
 * artístico — esta linha é a `.atlas-selo-legenda`, e a caixa que a
 * contém desconta o retângulo útil do enquadramento.
 *
 * A REDAÇÃO é precisa de propósito: o que cai são os MAPAS DA GALÁXIA
 * (`cartography/galacticAssets.ts`). O catálogo HYG e as efemérides
 * continuam chegando e continuam medidos — dizer "medido: nada" seria a
 * mentira contrária.
 */
export const CARTOGRAFIA_PROCEDURAL = PT['selo.cartografiaProcedural'];

/**
 * A MESMA CARTOGRAFIA, PEDIDA. Com `?cart=off` os mapas nem são
 * baixados: a cena é procedural porque o visitante escolheu, e dizer
 * "os mapas não chegaram" acusa a rede de uma decisão dele — a frase
 * soa falha onde não houve nenhuma. Conferido no navegador em 22/08: as
 * duas situações imprimiam a MESMA linha.
 */
export const CARTOGRAFIA_DESLIGADA = PT['selo.cartografiaDesligada'];

/**
 * O ESTADO DA POEIRA MEDIDA perto do Sol (E2/E3/E4, revisão
 * independente, 27/09) — a PROCEDÊNCIA (`situacao`) e a FONTE do
 * bloco. Único produtor: o getter `Director.estadoDaPoeira`, que cruza
 * o PEDIDO (`?poeira=`), a carga desta instância (pendente/carregando/
 * chegou/falhou) e o que a `Nebula` de fato desenha (modo efetivo,
 * `poeiraAssentada`) — antes disto o selo decidia por URL pedida + uma
 * flag global, e o renderizador decidia por variante + bloco + modo, e
 * as duas contas divergiam (`?poeira=teste` "media" o Gaia com cubos
 * inventados; o Cinema no `fino`, antes desta rodada, diria "medida"
 * com a poeira efetivamente desligada).
 *
 *  - `desligada`: a poeira não foi pedida.
 *  - `carregando`: pedida, o bloco (ou o volume sintético) ainda está
 *    chegando.
 *  - `indisponivel`: pedida, a carga encerrou sem volume (falha, sem
 *    descritor no manifesto, ou o teto de textura do aparelho recusou).
 *  - `inativa`: o volume chegou, mas a variante do gás ATIVA não o lê
 *    (`antigo` nunca lê poeira — modo efetivo 0).
 *  - `ativa`: o modo efetivo é ≥ 1 e a `Nebula` já assentou o bloco.
 *
 * `fonte` é `'gaia'` (o bloco real, Edenhofer 2024) ou `'sintetica'`
 * (`?poeira=teste`) só quando um volume chegou a existir (`ativa`/
 * `inativa`); `null` nos outros três estados.
 */
export interface EstadoDaPoeira {
  situacao: 'desligada' | 'carregando' | 'indisponivel' | 'inativa' | 'ativa';
  fonte: 'gaia' | 'sintetica' | null;
}

/**
 * A LEGENDA DA PROCEDÊNCIA, montada aqui e não no JSX do componente —
 * pelo mesmo motivo do registro de caminhos: o `Selo` enumerava os três
 * tiers à mão e imprimia "medido: catálogo e efeméride" sem olhar dado
 * nenhum. Provado em 2026-08-21 bloqueando o manifesto e os `.bin` da
 * cartografia: `loadGalacticAssets` engolia a falha num `console.warn`,
 * o mundo virava 100% procedural e o selo seguia jurando medida.
 *
 * `cartografiaMedida` é o estado REAL da carga
 * (`cartografiaMedida()` de `cartography/galacticAssets.ts`), não uma
 * constante. `porEscolha` separa a falha do pedido: os dois dão a mesma
 * cena procedural e NÃO são a mesma notícia.
 *
 * `catalogoJovemACaminho`: o catálogo de estrelas jovens que a entrada na
 * Terra adiou ainda não entrou no mundo na tela (`Director`,
 * `onCatalogoJovem`); sem ele, a legenda de sempre.
 *
 * `poeira` é opcional e por fora dos três tiers: sem ele, ou com a
 * poeira `desligada` (ninguém pediu o Gaia — decisão do dono, 28/09: a
 * frase só aparece com o Gaia ligado), o texto de hoje sai byte a byte
 * igual. Com o Gaia pedido, acrescenta uma quarta linha sobre o bloco de
 * poeira perto do Sol — uma frase por `situacao`, e a de `ativa` também
 * depende da `fonte` (o bloco real ou o volume sintético de
 * `?poeira=teste`).
 */
export function legendaDaProcedencia(
  cartografiaMedida: boolean,
  porEscolha = false,
  poeira?: EstadoDaPoeira,
  catalogoJovemACaminho = false
): string {
  const tiers = Object.values(PROCEDENCIA)
    .map((t) => `${t.rotulo}: ${t.oQue}`)
    .join(' · ');
  let legenda = cartografiaMedida
    ? tiers
    : `${tiers} · ${
        porEscolha ? t('selo.cartografiaDesligada') : t('selo.cartografiaProcedural')
      }`;
  // o catálogo de estrelas jovens que a entrada na Terra adiou: a linha sai sozinha quando ele entra
  if (catalogoJovemACaminho) legenda += ` · ${t('selo.catalogoJovemACaminho')}`;
  if (poeira?.situacao === 'ativa') {
    legenda += ` · ${t(poeira.fonte === 'sintetica' ? 'selo.poeiraSintetica' : 'selo.poeiraMedida')}`;
  } else if (poeira?.situacao === 'indisponivel') legenda += ` · ${t('selo.poeiraAusente')}`;
  else if (poeira?.situacao === 'inativa') legenda += ` · ${t('selo.poeiraInativa')}`;
  else if (poeira?.situacao === 'carregando') legenda += ` · ${t('selo.poeiraCarregando')}`;
  return legenda;
}

/**
 * A COPY da política de luz `assistida`. A explicação leiga primeiro, o
 * número como complemento — a forma herdada do fidelityBadge pt-BR do
 * doador fica; o TEXTO mudou no item 91, e mudou porque o antigo
 * descrevia outra coisa.
 *
 * ELE DIZIA: *"faixa comprimida para mundos distantes continuarem
 * visíveis. A ordem de brilho é preservada."* Era a copy da lei do
 * PONTO, e o ponto (MH18) nunca passou por esta política. Quem
 * `assistida` governa é o GLOBO visitado, e ali a frase mentia duas
 * vezes: não é a faixa que se comprime (cada mundo é exposto para si), e
 * a ordem de brilho ENTRE GLOBOS deixa de valer de propósito — Saturno
 * visitado fica tão claro quanto a Terra visitada, que é a decisão 1 do
 * dono. A ordem verdadeira continua inteira onde ela se lê: no ponto de
 * cada corpo no céu.
 */
export const COPY_LUZ_ASSISTIDA = PT['selo.luzAssistida'];

/**
 * A LANTERNA DE LEITURA, declarada em copy leiga (item 93).
 *
 * Ela é a SEGUNDA luz da receita do NASA Eyes: uma lâmpada fraca presa à
 * câmera, que acende o lado escuro voltado para quem olha. É assistência
 * — a noite de um mundo sem ar é PRETA —, e assistência se declara. O
 * número sai de `LANTERNA_DE_LEITURA`, nunca redigitado aqui: se o
 * desenho mudar de 15 % para outra coisa, a frase muda junto.
 *
 * Só aparece com a lanterna LIGADA, e ela só liga em `assistida`. Em
 * `?luz=real` a linha do selo nem existe — não há desvio nenhum a
 * declarar, que é a decisão 2 do dono valendo também para a copy.
 */
export const COPY_LANTERNA_DE_LEITURA = copyDaLanterna('pt-BR');

/**
 * O TEMPO DE EXPOSIÇÃO DO MODO REAL, declarado na linha BRILHO — a Q14
 * do dono, 26/08 (item 91). Palavras dele: *"R1 — +3 passos fixos,
 * sempre os mesmos, declarados no selo"*.
 *
 * POR QUE ISTO NÃO DERRUBA O EIXO PARA "ASSISTIDO", e a distinção é a
 * própria tese do selo: o eixo BRILHO responde *"o que se vê é a
 * fotometria da casa ou uma fotometria ajustada?"*. Aqui a fotometria não
 * foi tocada — `ganhoDoGlobo(d, 'real')` continua sendo E(d) bit a bit e
 * a penumbra física do globo é a que sempre foi. O que mudou foi o TEMPO
 * DE EXPOSIÇÃO da chapa, que é o gesto mais honesto que uma câmera tem, e
 * que toda foto astronômica declara. Chamar isso de fotometria ajustada
 * seria a mentira contrária — e apagaria o único estado em que o selo
 * pode dizer BRILHO REAL.
 *
 * MAS CALAR SERIA PIOR. Sem esta linha o selo diria, em `?luz=real`,
 * *"nada foi ajustado nesta vista"* enquanto o quadro sai 8× mais claro
 * que a rampa — a lista curta que o cabeçalho deste arquivo promete não
 * repetir. Então o eixo continua REAL e a linha DIZ o que a chapa fez.
 *
 * O NÚMERO SAI DE {@link PASSOS_DA_EXPOSICAO_REAL}, nunca redigitado: se
 * o desenho mudar de +3 para outra coisa, a frase muda junto. E o preço
 * fica na frase porque ele o escolheu sabendo — o campo estelar ACENDE
 * mais (o instrumento mediu zero pixels saturados dos dois lados; dizer
 * "satura" aqui desmentiria o próprio JSON da prova — achado do auditor).
 */
export const COPY_EXPOSICAO_DO_REAL = copyDaExposicaoDoReal('pt-BR');

/**
 * AS DUAS COPIES COM NÚMERO, na língua de agora (item 130). O `pt` força
 * a tabela pt-BR e é o que dá os dois `COPY_*` acima — a régua que as
 * guardas comparam; sem ele a frase sai na língua do visitante. O NÚMERO
 * continua saindo da lei (`LANTERNA_DE_LEITURA`, `PASSOS_DA_EXPOSICAO_REAL`)
 * e nunca é redigitado na tabela: o `{porcento}` e o `{passos}` do
 * dicionário são buracos, não valores.
 */
function copyDaLanterna(lingua?: 'pt-BR'): string {
  const porcento = Math.round(LANTERNA_DE_LEITURA * 100);
  return lingua === 'pt-BR'
    ? PT['selo.lanterna'].replace('{porcento}', String(porcento))
    : t('selo.lanterna', { porcento });
}

function copyDaExposicaoDoReal(lingua?: 'pt-BR'): string {
  return lingua === 'pt-BR'
    ? PT['selo.exposicaoDoReal'].replace('{passos}', String(PASSOS_DA_EXPOSICAO_REAL))
    : t('selo.exposicaoDoReal', { passos: PASSOS_DA_EXPOSICAO_REAL });
}

/**
 * O rótulo VIVO da linha `?luz=`: a copy leiga + o gasto do GLOBO em
 * foco em "passos de luz" (não "stops" cru — copy leiga). Sem corpo em
 * foco (ou número envenenado) o rótulo fica só com a copy: o selo nunca
 * inventa um número que não mediu.
 *
 * O NÚMERO É POR CORPO E É O EXATO, não um "+N passos" genérico: Saturno
 * declara +6,5, Netuno +9,8, Éris +12,8, Mercúrio −2,4 (a visita também
 * gasta para BAIXO, domando quem está perto demais do Sol). É o preço
 * da fotografia, dito na cara — mentir o EV do globo seria pior do que
 * não ter consertado.
 */
export function rotuloDaLuzAssistida(stops: number | null): string {
  const base = `${t('selo.luzAssistida')} ${copyDaLanterna()}`;
  if (stops === null || !Number.isFinite(stops)) return base;
  const passos = `${stops >= 0 ? '+' : ''}${decimalDoIdioma(stops.toFixed(1))}`;
  return `${base} ${t('selo.esteGlobo', { passos })}`;
}

/**
 * A LEI da porta `?luz=` (D8), no contrato de `lerPortaTom`/`lerPortaJd`:
 * devolve a política pedida ou `null` para "nada de válido" — quem chama
 * conhece o padrão (o Director cai em `assistida`, o default do Atlas).
 * Comparação por literal, nunca `in`: a lição do `?tone=constructor`.
 */
export function lerPortaLuz(bruto: string | null | undefined): PoliticaDeLuz | null {
  return bruto === 'real' || bruto === 'assistida' ? bruto : null;
}

// (A copy e o rótulo vivo da pupila morreram no M2 com a pupila inteira
// — `core/pupila.ts` era lápide com data de enterro (LEI §7.3) e foi
// enterrada. A compressão fixa não tem linha própria: ela é a lei, e as
// portas de bancada dela — `?bemis=` — continuam declaradas abaixo.)

/**
 * O DEGRAU DE ENQUADRAMENTO da escada (Onda 6 F2b, D7). `orbita` é o
 * default e a semântica ATUAL de `?foco=` (as baselines não mudam de
 * significado — emenda P-E2); `corpo` desce ao corpo com raio físico;
 * `aneis` (16/11/2026) é o mesmo corpo visto de dentro da camada dos anéis
 * dele (`world/pontoDoAnel.ts`) — o anel não é um lugar, é o planeta.
 */
export type VerDaEscada = 'orbita' | 'corpo' | 'aneis';

/**
 * A LEI da porta `?ver=` (D7/D8), no mesmo contrato de `lerPortaLuz`:
 * devolve o degrau pedido ou `null` para "nada de válido" — quem chama
 * conhece o padrão (`orbita`). Comparação por literal, nunca `in`
 * (a lição do `?tone=constructor`).
 */
export function lerPortaVer(bruto: string | null | undefined): VerDaEscada | null {
  return bruto === 'corpo' || bruto === 'orbita' || bruto === 'aneis' ? bruto : null;
}

/** os números de uma porta separada por vírgulas; `null` se faltar ou sobrar um, ou se um não for número */
function numerosDaPorta(bruto: string, quantos: number): number[] | null {
  const partes = bruto.split(',');
  if (partes.length !== quantos || partes.some((p) => p.trim() === '')) return null;
  const v = partes.map(Number);
  return v.every(Number.isFinite) ? v : null;
}

/**
 * A LEI da porta `?cam=` (08/12) — `gx,gy,gz,gw,incl,k`, a pose do
 * visitante em volta do alvo (`PoseDoLink`): o giro unitário, a
 * inclinação em [0, π] e a lente em (0, 1]. Devolve a pose ou `null`
 * para "nada de válido" (quem chama avisa, como no `?d=`).
 */
export function lerPortaCam(bruto: string | null | undefined): PoseDoLink | null {
  if (!bruto) return null;
  const v = numerosDaPorta(bruto, 6);
  if (!v) return null;
  const [gx, gy, gz, gw, incl, k] = v;
  const norma = Math.hypot(gx, gy, gz, gw);
  if (Math.abs(norma - 1) > 1e-3 || !(incl >= 0 && incl <= Math.PI) || !(k > 0 && k <= 1)) return null;
  return { giro: [gx / norma, gy / norma, gz / norma, gw / norma], incl, k };
}

/** o texto da porta `?cam=`, 7 algarismos significativos (a régua do `?d=` com mais três) */
export function formatarPortaCam(p: PoseDoLink): string {
  return [...p.giro, p.incl, p.k].map((x) => String(Number(x.toPrecision(7)))).join(',');
}

/**
 * A LEI da porta `?anel=` (08/12) — a longitude do ponto da vista dos
 * anéis, em graus, no instante do `?jd=` (só vale com `?ver=aneis`).
 */
export function lerPortaAnel(bruto: string | null | undefined): number | null {
  if (!bruto) return null;
  const v = numerosDaPorta(bruto, 1);
  return v ? v[0] : null;
}

/** o texto da porta `?anel=`: graus em [0, 360), 7 casas — o metro, a 1,5 km do ponto */
export function formatarPortaAnel(graus: number): string {
  return String(Number((((graus % 360) + 360) % 360).toFixed(7)));
}

/** O que o selo precisa saber da vista para se decidir. */
export interface EstadoDaVista {
  /** distância da câmera a casa, em pc — o eixo ESCALA sai daqui */
  distanciaPc: number;
  /**
   * distância da câmera a Sagittarius A✱, em pc — ausente = longe. Desde
   * 12/11/2026 o buraco de perto é desenhado em escala real, e a
   * vizinhança dele é o segundo lugar onde o tamanho de tudo é 1:1.
   */
  distanciaAoCentroPc?: number;
  /** as chaves presentes na URL AGORA (a URL é a fonte de verdade) */
  portas: readonly string[];
  /** exposição escolhida à mão (painel, ?exp= ou link) */
  exposicaoManual: boolean;
  /** curva de tom viva */
  tom: ToneMapMode;
  /** lente de cinema viva (Ajustes · Lente) — efeito da câmera, não do céu */
  lente: ModoDaLente;
  /** flags das camadas escondidas agora */
  camadasEscondidas: readonly string[];
  /** tier VIVO — no Auto ele anda sem clique, e isso conta (D1) */
  tier: QualityLevel;
  /**
   * O MSAA ESCOLHIDO À MÃO (item 145) — `null` = o do preset, e aí não
   * há nada a declarar. É estado VIVO do `Post`, não a porta `?msaa=`:
   * o controle da gaveta Avançado o troca sem recarregar, e o selo tem
   * de declarar a escolha, não o endereço.
   */
  amostras: number | null;
  /**
   * O NÍVEL DA NEBULOSA escolhido à mão (item 145) — `null` = o do
   * preset, e aí não há nada a declarar. Mesmo contrato do `amostras`:
   * estado vivo do Director, não a porta `?nebula=`.
   */
  nebulosa: NivelDaNebulosa | null;
  /**
   * A ESCALA DE RESOLUÇÃO escolhida à mão (item 145), em fração do DPR
   * da tela — `null` = o teto do preset. Estado vivo do Engine.
   */
  escala: number | null;
  /**
   * O GÁS VOLUMÉTRICO escolhido à mão (item 145b) — `null` = a variante
   * do preset. Mesmo contrato do `nebulosa`: estado vivo do Director,
   * não a porta `?gas=`.
   */
  gas: GasVolumetrico | null;
  /**
   * A VARIANTE DA TERRA escolhida à mão (rodada das nuvens, 07/10) —
   * `null` = a do preset. Mesmo contrato do `gas`: estado vivo do
   * Director, não a porta `?terra=`.
   */
  terra: VarianteDaTerra | null;
  /** A nuvem com volume EM USO (Ajustes, espelho `?nuvens=`; o cinema a liga sozinho): só na variante profundidade. */
  nuvensComVolume?: boolean;
  /** O ar tabelado EM USO (Ajustes, espelho `?ar=`; o cinema o liga sozinho): só na variante profundidade. */
  arTabelado?: boolean;
  /** O ar tabelado foi PEDIDO mas a montagem falhou: a tela desenha o ar padrão. */
  arTabeladoFalhou?: boolean;
  /** Os ladrilhos baixados EM USO na Terra (Ajustes, espelho `?ladrilhos=`; o cinema os liga sozinho): nunca na `classica`. */
  ladrilhos?: boolean;
  /** Os ladrilhos em uso E o índice das alturas chegou: o chão deles levantado pela altura medida. */
  relevoDosLadrilhos?: boolean;
  /** Os ladrilhos em uso E o pacote da nuvem fina está sendo desenhado. */
  nuvemFinaDosLadrilhos?: boolean;
  /**
   * O FATOR DAS ALTURAS que a tela desenha na Terra (item 232) — 1 é o
   * relevo medido; o realçado declarado (`?relevo=realcado`, Ajustes) o
   * multiplica. É o que SE VÊ, não o que foi pedido: na `classica` o
   * realce não existe e o Director publica 1 (`realceDoRelevo`).
   */
  realceDoRelevo: number;
  /**
   * A FRAÇÃO DE PARTÍCULAS DA GALÁXIA escolhida à mão (item 149) —
   * `null` = a do preset. Mesmo contrato do `gas`: estado vivo do
   * Director, não a porta `?particulas=`.
   */
  particulas: ParticulasDaGalaxia | null;
  /**
   * A FRAÇÃO DE PARTÍCULAS PESA NA IMAGEM QUE ESTÁ NA TELA (01/12/2026) —
   * `Galaxy.particulasNaTela`, o que a tela desenha (como `realceDoRelevo`).
   * Ela só corta o que o WebGL desenha: de fora, com a lei de longe toda
   * na camada WebGPU, a troca não muda pixel nenhum, e o selo acusava
   * ali uma imagem que não tinha mudado.
   */
  particulasNaTela: boolean;
  /**
   * A GALÁXIA DE FORA escolhida à mão (12/11/2026) — `null` = a cadeia do
   * preset (WebGPU → partículas → clássica). Estado vivo do Director.
   */
  galaxia: CaminhoDaGalaxia | null;
  /**
   * O LABORATÓRIO DA GALÁXIA (Ajustes, 13/11/2026) — cada controle `null`
   * no padrão. Estado vivo do Director, não as portas da URL.
   */
  laboratorio: Laboratorio;
  /**
   * A POEIRA PERTO DE CASA escolhida à mão (pedido do dono, 27/09) —
   * `null` = a variante do preset. Mesmo contrato do `particulas`:
   * estado vivo do Director, não a porta `?poeira=`. `'teste'` é a
   * bancada de `?poeira=teste` (o volume sintético), que não é palavra
   * do menu mas vence a variante enquanto ninguém tocar no controle —
   * o Director a publica enquanto ela vale, e só ele sabe quando ela
   * desarma (`forcarPoeira`).
   */
  poeira: TipoDePoeira | 'teste' | null;
  /**
   * A POLÍTICA DE LUZ dos corpos resolvidos (Onda 6, D2/D8) — o estado
   * VIVO do Director, não a porta: `?luz=` só o semeia no boot, e o
   * clique na linha BRILHO o troca ao vivo.
   */
  luz: PoliticaDeLuz;
  /**
   * OS PASSOS DE LUZ que o GLOBO em foco está exposto acima (ou abaixo)
   * da luz física que aquele corpo recebe — `stopsDaVisita` do dUA vivo
   * dele. `null` quando nenhum corpo está em foco, e aí o rótulo fica
   * sem número.
   *
   * ERA o ΔEV de `deslocamentoEVAssistida`, e aquilo descrevia a lei do
   * PONTO — que nunca consumiu `ganhoFundido`. O selo declarava um gasto
   * que o globo não fazia. Item 91: o número agora é o da malha.
   */
  stopsDoGloboEmFoco: number | null;
  /**
   * A DOSE DE OCUPAÇÃO DO SOL (item 5, 21/08): quanta da atividade que a
   * DATA pede o quadro está mostrando. 1 = toda — o valor fora do filme,
   * e o único em que não há nada a declarar. O arranque do filme mostra
   * um Sol mais limpo do que o calendário autoriza, e isso é assistência:
   * entra no eixo BRILHO como qualquer outra.
   *
   * Ela mora aqui, e não numa porta de URL, porque não é gesto do
   * visitante — é a dramaturgia. Quem a calcula é `director/doseDoSol.ts`.
   */
  doseDoSol: number;
  /**
   * A LUZ DO ROTEIRO (F2b, a viagem solar): a curva `camera.luz` do plano
   * — quanto da luz `real` o filme está pondo no quadro por cima da
   * escolha do visitante (`kDaLuz`, `luzDaVisita.ts`). 0 fora do filme e
   * nos planos sem a curva. Mesmo contrato da `doseDoSol`: é dramaturgia,
   * não gesto do visitante.
   */
  luzDoRoteiro: number;
  // (stopsDaPupila morreu no M2 com a pupila: não há mais adaptação por
  // quadro a declarar — a compressão fixa é a lei, igual em todo quadro.)
}

/** Dá para desfazer com um clique? */
export type Volta =
  /** o tick lê a cada quadro: desfazer é imediato */
  | 'vivo'
  /** lida no boot (construtor/init): desfazer exige recarregar */
  | 'recarregar'
  /** não é gesto do visitante: clique nenhum desfaz */
  | 'nenhuma';

export interface CaminhoDoSelo {
  /** a chave da porta de URL, ou a flag da camada */
  chave: string;
  eixo: 'brilho' | 'nenhum';
  /** o que o selo mostra quando este caminho está ativo */
  rotulo: string;
  volta: Volta;
  desvia: (e: EstadoDaVista) => boolean;
  /**
   * Rótulo que depende do ESTADO da vista (o "+N passos de luz" da
   * linha `?luz=`). `estadoDoSelo` o resolve na saída — o HUD continua
   * lendo `rotulo` e não sabe que ele é vivo.
   */
  rotuloVivo?: (e: EstadoDaVista) => string;
}

/**
 * OS ARQUIVOS QUE GOVERNAM A IMAGEM — o alcance da varredura de
 * completude. Porta de URL nova em qualquer um deles sem entrada no
 * registro quebra `selo.test.ts`. A F6 entra por `atlasConfig.ts` (a
 * gradação por contexto mora no config único — D6) e por `core/post.ts`
 * (o bloom como estado), que já estão aqui: ela não tem por onde nascer
 * calada.
 */
export const ARQUIVOS_GOVERNADOS = [
  'App.tsx',
  // corte 6 da onda da arquitetura: o boot e o espelho da URL saíram do
  // App para hooks próprios — as portas foram JUNTO, e a varredura segue
  'hooks/useDirector.ts',
  'hooks/useEspelhoDaUrl.ts',
  'three/director.ts',
  // a chegada (`?entrada=`, `?recomeco=`) é lida aqui, fora do director
  'three/director/abertura.ts',
  'three/core/engine.ts',
  'three/core/post.ts',
  'three/atlasConfig.ts',
  'three/selo.ts',
  // a máquina do tempo governa a imagem (ela move os dez corpos e
  // reescreve a magnitude deles): porta nova ali tem de se declarar
  'three/tempoDoAtlas.ts',
  // o laboratório da galáxia (13/11/2026): a tabela dos controles É a
  // lista das portas deles (`lerLaboratorio`)
  'three/world/laboratorioDaGalaxia.ts',
  'components/Ajustes.tsx',
  'components/HudDoAtlas.tsx',
] as const;

const nomeDaCamada = (flag: string) =>
  CAMADAS.find((c) => c.flag === flag)?.nome ?? flag;

/** porta de URL que altera a imagem: presente ⇒ desvio */
const porta = (
  chave: string,
  rotulo: string,
  volta: Volta = 'recarregar'
): CaminhoDoSelo => ({
  chave,
  eixo: 'brilho',
  rotulo,
  volta,
  desvia: (e) => e.portas.includes(chave),
});

/** porta que NÃO altera a imagem — declarada como tal, não esquecida */
const neutra = (chave: string, rotulo: string): CaminhoDoSelo => ({
  chave,
  eixo: 'nenhum',
  rotulo,
  volta: 'nenhuma',
  desvia: () => false,
});

/*
 * LÁPIDE DA PORTA DE ESCALA. `PORTA_SOL_REAL` (`?solreal=1`) viveu aqui
 * da F1 à F3 da onda do Sol real, e era o primeiro caminho da casa que
 * MUDAVA A IMAGEM sem ser desvio de brilho: ela construía o Sol com o
 * raio FÍSICO em vez do artístico, sem tocar uma linha de fotometria
 * (`eixo: 'nenhum'`, `desvia: () => false`). O que ela realmente movia
 * era o eixo ESCALA — com a porta ligada, o Sol saía da lista de
 * culpados do cadastro, porque naquela vista ele não devia nada.
 * A F3 tornou o raio físico o PADRÃO. O Sol saiu da lista de culpados de
 * vez, e uma porta que só pode estar ligada não é porta: morreu com o
 * caminho que ela abria. O que ela ensinou fica no cadastro
 * (`escala.ts`, `culpadosDaEscala` continua recebendo o raio da cena
 * como parâmetro em vez de um `1` digitado).
 */

/** camada desligada: o que ela emitia deixou de entrar na conta da luz */
const camada = (flag: string, volta: Volta = 'vivo'): CaminhoDoSelo => ({
  chave: flag,
  eixo: 'brilho',
  get rotulo() { return t('selo.desvio.camada', { nome: nomeDaCamada(flag) }); },
  volta,
  desvia: (e) => e.camadasEscondidas.includes(flag),
});

/**
 * O REGISTRO. Cada linha é um caminho pelo qual a imagem pode deixar de
 * ser o que a fotometria da casa produz sozinha.
 *
 * PARA A F6, DECLARADO AQUI PARA NÃO SE PERDER (D1): a gradação por
 * contexto entra como MAIS UMA LINHA deste registro — com rótulo
 * próprio, para o selo poder nomeá-la, e `volta: 'vivo'`, para o clique
 * na linha BRILHO poder desligá-la. E a precedência é esta, na ordem:
 * o GESTO DO VISITANTE vence a gradação do modo. Quem mexeu na exposição
 * ou chegou com `?exp=` fica com o que pediu; a gradação só preenche
 * onde o visitante não pôs a mão — que é exatamente o que a linha `exp`
 * abaixo já modela ao olhar o latch VIVO em vez da porta.
 */
export const REGISTRO: readonly CaminhoDoSelo[] = [
  // (a linha de escala saiu na F3 junto com a porta `?solreal=1` — ver
  // a lápide acima; o eixo ESCALA continua saindo da GEOMETRIA, que é
  // de onde ele sempre deveria ter saído.)
  // --- gosto do visitante, ao vivo ---------------------------------
  // (A GRADAÇÃO POR CONTEXTO (F6) morava aqui e morreu no M1 da Lei da
  // Estrela: o clarão do Sol passou a sair da repartição única e o
  // curativo de moderá-lo no Atlas ficou sem doença — item 4 das
  // pendências. A linha, a porta `?grad=` e o campo `gradacao` do
  // estado saíram juntos.)
  {
    chave: 'exp',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.exp'); },
    volta: 'vivo',
    // o estado VIVO manda, não a porta: o latch do Director é o que a
    // auto-exposição consulta, e é ele que o selo desfaz
    desvia: (e) => e.exposicaoManual,
  },
  {
    chave: 'tone',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.tone'); },
    volta: 'vivo',
    desvia: (e) => e.tom !== TOM_PADRAO,
  },
  {
    chave: 'lente',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.lente'); },
    volta: 'vivo',
    desvia: (e) => e.lente !== 'nenhuma',
  },
  // `?forcadalente=` — a força da lente (09/10) não é desvio por si: com a
  // lente ligada a linha `lente` acima já declara o reflexo, e com `nenhuma`
  // ela não desenha nada. O clique em BRILHO desliga a lente e a força fica.
  neutra('forcadalente', 'força da lente de cinema (só vale com a lente ligada)'),
  // `?sujeiradalente=` — a sujeira da lente (08/12), pelo mesmo motivo da força
  neutra('sujeiradalente', 'sujeira da lente de cinema (só vale com a lente ligada)'),
  // `?estrelaslente=` — as estrelas seguindo a lente (09/10), lida em
  // `shaders/estrelasDaLente.ts`: pelo mesmo motivo da força, não é desvio
  // por si. Com a lente ligada a linha `lente` já declara; com `nenhuma` a
  // estrela tem a cruz de hoje com ou sem a porta.
  neutra('estrelaslente', 'estrelas seguindo a lente de cinema (só vale com a lente ligada)'),
  /**
   * A DOSE DO SOL NO ARRANQUE (item 5). A linha que faz da dramaturgia
   * uma ASSISTÊNCIA DECLARADA em vez de um segundo universo: o filme não
   * inventa uma fase de ciclo que a data não tem — ele mostra MENOS da
   * atividade que a data tem, e diz isso.
   *
   * `volta: 'nenhuma'` porque não há clique que a desfaça: ela é do
   * roteiro, não do visitante. Como toda linha assim, o selo continua
   * dizendo ASSISTIDO e explica por quê, em vez de fingir que o clique
   * resolveu. Ela some sozinha no fim da hélice, quando a dose vira 1.
   */
  {
    chave: 'dose-do-sol',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.doseDoSol'); },
    volta: 'nenhuma',
    desvia: (e) => e.doseDoSol < 1,
  },
  /**
   * A LUZ DO ROTEIRO (F2b, decisão 4 do dono: *"a exposição desliza da
   * assistida para a real e volta"*). Enquanto a curva `camera.luz` do
   * plano anda, o globo e a chapa estão ENTRE as duas leis — nem a foto
   * da visita, nem a luz física —, e o selo diz que quem os pôs ali foi o
   * roteiro. Mesma forma da dose do Sol: `volta: 'nenhuma'`, porque é do
   * filme e não do visitante. Quem já está em `real` não tem travessia:
   * a curva não o move (`kDaLuz`), e a linha fica calada.
   */
  {
    chave: 'luz-do-roteiro',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.luzDoRoteiro'); },
    volta: 'nenhuma',
    desvia: (e) => e.luz === 'assistida' && e.luzDoRoteiro > 0,
  },
  /**
   * O BRILHO DO GARGANTUA DE PERTO (12/11/2026). Onde o selo diz ESCALA
   * REAL perto de Sgr A✱ (`escalaDaVista`) o disco tem o tamanho verdadeiro,
   * mas a luz dele é de autor: o gás real do buraco é ralo e quase não
   * brilha. De longe quem fala é a linha de culpados do eixo ESCALA; aqui,
   * esta. `volta: 'nenhuma'`: é o desenho do objeto, não gesto do
   * visitante — só some com a camada do buraco desligada.
   */
  {
    chave: 'brilho-do-buraco',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.brilhoDoBuraco'); },
    volta: 'nenhuma',
    desvia: (e) =>
      (e.distanciaAoCentroPc ?? Infinity) < ENTREGA_DO_BURACO_PC && !e.camadasEscondidas.includes('nobh'),
  },
  /**
   * A POLÍTICA DE LUZ dos corpos resolvidos (Onda 6, D2/D8; reescrita no
   * item 91) — a linha da lei de luz, no eixo BRILHO existente (registro
   * único, NUNCA eixo novo). `assistida` é o DEFAULT do Atlas: o globo
   * visitado é exposto para a luz que ELE recebe, e não com o ajuste da
   * Terra (`luzDaVisita.ts`). É DESVIO declarado e não café grátis — em
   * Saturno a foto custa +6,5 passos de luz sobre o físico.
   *
   * O rótulo é VIVO: a copy leiga + o gasto EXATO do corpo em foco
   * (`stopsDaVisita`). O número de antes (`deslocamentoEVAssistida`)
   * descrevia a lei do PONTO e não o que a malha fazia — ver o
   * `rotuloDaLuzAssistida` acima.
   *
   * `volta: 'vivo'`, E A PORTA É DE DUAS VIAS desde 25/08 (decisão 3 do
   * dono): o clique escreve `real` no Director e o PRÓXIMO estado
   * visível já sai com a penumbra física; quando não sobra mais nada a
   * desfazer, o MESMO clique devolve a assistência. Nem recarga, nem
   * URL editada à mão — e a URL espelha o gesto nos dois sentidos
   * (`useEspelhoDaUrl.ts`).
   *
   * A POLÍTICA VALE EM TODA FASE, e esta linha já disse o contrário.
   * Ela afirmava que fora do Atlas o estado era neutro POR CONSTRUÇÃO,
   * "não há superfície resolvida no filme para o escalar multiplicar".
   * Deixou de ser verdade na coda "a volta para casa" (19/08), que
   * RESOLVE Terra e Lua no fim do filme (`palcoQuente`, a partir de
   * `REVEAL_T`): o material dos corpos chama `ganhoDoGlobo(rUA,
   * politica)` sem perguntar em que modo a cena está, e o default é
   * `assistida` nas duas.
   *
   * O DESVIO NA CODA É MINÚSCULO, e é por estar na ÂNCORA: a distância
   * da Terra É ~`ANCORA_UA`, então `−log2(E(d))` fica em ~0,0 passos.
   * Pequeno não é neutro, e é o motivo de o selo declarar ASSISTIDO na
   * coda como declara no Atlas. (Número da lei; sem imagem que o ateste.)
   */
  {
    chave: 'luz',
    eixo: 'brilho',
    get rotulo() { return t('selo.luzAssistida'); },
    volta: 'vivo',
    desvia: (e) => e.luz === 'assistida',
    rotuloVivo: (e) => rotuloDaLuzAssistida(e.stopsDoGloboEmFoco),
  },
  // (A linha da pupila morreu no M2 com a pupila inteira — não há mais
  // adaptação por quadro para o selo declarar. O caminho dela no
  // registro se acha por `git log -S rotuloDaPupila`.)
  {
    chave: 'q',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.amostragem'); },
    // NÃO é gesto que se desfaz com um clique — e a razão mudou de dono
    // nos Ajustes D sem mudar de conclusão. Antes o tier podia ter sido
    // rebaixado SOZINHO (o auto-quality, D1) e o selo declarava o que o
    // visitante não pediu. Agora abaixo de cinema é sempre escolha dele
    // — um tier no seletor, ou o Auto delegando à medição —, e forçar
    // cinema por trás dessa escolha seria o clique da linha BRILHO
    // desfazendo o que o visitante quis. O selo declara e não promete.
    volta: 'nenhuma',
    desvia: (e) => e.tier !== 'cinema',
  },
  // --- portas de URL que mexem na luz ------------------------------
  porta('fov', 'lente forçada por ?fov='),
  /*
   * A SUAVIZAÇÃO DE BORDAS ESCOLHIDA À MÃO. Mexe na imagem duas vezes:
   * suaviza toda beira e muda a cobertura area-correta da galáxia
   * (−1,23% de face medido no selo da F1 da onda 125) — logo é desvio,
   * não bancada neutra.
   *
   * DEIXOU DE SER SÓ PORTA no item 145: o número agora tem controle na
   * gaveta Avançado do painel, e o desvio se lê no ESTADO VIVO
   * (`e.amostras`) em vez da presença de `?msaa=` na URL. `?msaa=` segue
   * semeando esse estado no boot e sendo o espelho dele, e por isso a
   * chave não muda — o clique do selo continua sabendo o que apagar.
   * `volta: 'vivo'` porque a troca não recarrega mais nada.
   */
  {
    chave: 'msaa',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.msaa'); },
    volta: 'vivo',
    desvia: (e) => e.amostras !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.msaaCom', {
        amostras: e.amostras === 0 ? t('ajustes.msaaDesligada') : `${e.amostras}×`,
      }),
  },
  /*
   * OS OUTROS DOIS CONTROLES DA GAVETA AVANÇADO (item 145), no mesmo
   * molde do MSAA: estado VIVO, `volta: 'vivo'`, e a porta de URL como
   * espelho — quem troca na gaveta não recarrega nada, e o selo tem de
   * declarar a escolha, não o endereço.
   *
   * OS DOIS MEXEM NA IMAGEM, e não só no custo. Os passos do raymarch
   * são a integral do gás: menos passos entregam MENOS luz acumulada da
   * nebulosa, não a mesma imagem mais barata. A escala de resolução
   * muda a área que cada amostra cobre — a mesma razão pela qual o tier
   * abaixo de cinema já era desvio.
   */
  {
    chave: 'nebula',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.nebula'); },
    volta: 'vivo',
    desvia: (e) => e.nebulosa !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.nebulaCom', {
        nivel: e.nebulosa === null ? '' : nivelDaNebulosaEmTexto(e.nebulosa),
      }),
  },
  {
    chave: 'escala',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.escalaDeResolucao'); },
    volta: 'vivo',
    desvia: (e) => e.escala !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.escalaDeResolucaoCom', {
        fator: e.escala === null ? '' : rotuloDaEscalaDeResolucao(e.escala),
      }),
  },
  /**
   * O QUARTO CONTROLE DA GAVETA AVANÇADO (item 145b, PLAN.md A1b), no
   * mesmo molde dos três de cima: estado VIVO, `volta: 'vivo'`, porta de
   * URL como espelho. Mexe na imagem de verdade — as três variantes não
   * são a mesma nuvem mais barata: `antigo` e `fino` recalculam n2/lanes
   * por amostra em vez de ler o volume assado.
   */
  {
    chave: 'gas',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.gas'); },
    volta: 'vivo',
    desvia: (e) => e.gas !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.gasCom', {
        variante: e.gas === null ? '' : gasVolumetricoEmTexto(e.gas),
      }),
  },
  /**
   * A TERRA ESCOLHIDA À MÃO (rodada das nuvens, 07/10), no mesmo molde
   * do gás: estado VIVO, `volta: 'vivo'`, porta de URL como espelho. Mexe
   * na imagem de verdade — nuvens com sombra no chão, relevo pela luz e o
   * 8k em cinema, contra o globo de sempre.
   */
  {
    chave: 'terra',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terra'); },
    volta: 'vivo',
    desvia: (e) => e.terra !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.terraCom', {
        variante: e.terra === null ? '' : varianteDaTerraEmTexto(e.terra),
      }),
  },
  /** A NUVEM COM VOLUME (Ajustes · Nuvens da Terra): estado VIVO, só na Terra funda; o cinema a liga sozinho, e desfazer a desliga. */
  {
    chave: 'nuvens',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraNuvensVolume'); },
    volta: 'vivo',
    desvia: (e) => e.nuvensComVolume === true,
  },
  /** O AR TABELADO (Bruneton 2017, Ajustes · Atmosfera da Terra): estado VIVO, só na Terra funda; o cinema o liga sozinho, e desfazer o desliga. */
  {
    chave: 'ar',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraArTabelado'); },
    volta: 'vivo',
    desvia: (e) => e.arTabelado === true,
  },
  {
    chave: 'arFalhou',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraArTabeladoFalhou'); },
    volta: 'vivo',
    desvia: (e) => e.arTabeladoFalhou === true,
  },
  /**
   * OS LADRILHOS DA TERRA (Ajustes · Terra de perto): estado VIVO — o que a
   * tela usa, não a porta —, e desfazer qualquer das duas linhas desliga a
   * opção, que no menu é uma só (`voltarAoBrilhoReal`).
   */
  {
    chave: 'ladrilhos',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraLadrilhos'); },
    volta: 'vivo',
    desvia: (e) => e.ladrilhos === true,
  },
  {
    chave: 'alturas',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraRelevoMedido'); },
    volta: 'vivo',
    desvia: (e) => e.relevoDosLadrilhos === true,
  },
  {
    chave: 'nuvensFinas',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.terraNuvemFina'); },
    volta: 'vivo',
    desvia: (e) => e.nuvemFinaDosLadrilhos === true,
  },
  /**
   * O RELEVO DA TERRA REALÇADO (item 232, decisão do dono 08/10): modo
   * DECLARADO, como a luz assistida — as alturas da Terra desenhadas k×
   * maiores que as medidas. Estado VIVO (o fator que a tela desenha),
   * `volta: 'vivo'`, porta de URL como espelho; a ficha da Terra diz o
   * mesmo na seção da imagem.
   */
  {
    chave: 'relevo',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.relevo'); },
    volta: 'vivo',
    desvia: (e) => e.realceDoRelevo !== 1,
    rotuloVivo: (e) => t('selo.desvio.relevoCom', { fator: decimalDoIdioma(String(e.realceDoRelevo)) }),
  },
  /**
   * O QUINTO CONTROLE DA GAVETA AVANÇADO (item 149), no mesmo molde dos
   * quatro de cima: estado VIVO, `volta: 'vivo'`, porta de URL como
   * espelho. Mexe na imagem ONDE O WebGL DESENHA AS PARTÍCULAS — menos
   * pontos, mesmo fluxo integrado (a compensação mora em `Galaxy.update`),
   * granulação diferente. De fora, com a lei de longe toda na camada
   * WebGPU, não muda pixel nenhum, e ali a linha cala (`particulasNaTela`).
   */
  {
    chave: 'particulas',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.particulas'); },
    volta: 'vivo',
    desvia: (e) => e.particulas !== null && e.particulasNaTela,
    rotuloVivo: (e) =>
      t('selo.desvio.particulasCom', {
        nivel: e.particulas === null ? '' : particulasDaGalaxiaEmTexto(e.particulas),
      }),
  },
  /**
   * A GALÁXIA ESCOLHIDA À MÃO (12/11/2026), no molde das partículas:
   * estado VIVO, `volta: 'vivo'`, a porta `?galaxia=` como espelho. A
   * clássica desenha lâminas pintadas; as outras duas trocam o número de
   * partículas da mesma galáxia — as três mudam a imagem.
   */
  {
    chave: 'galaxia',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.galaxia'); },
    volta: 'vivo',
    desvia: (e) => e.galaxia !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.galaxiaCom', { caminho: e.galaxia === null ? '' : galaxiaEmTexto(e.galaxia) }),
  },
  /**
   * O LABORATÓRIO DA GALÁXIA (Ajustes, 13/11/2026), uma linha por controle
   * — a chave é a porta de URL dele. Fora do padrão a galáxia deixa de ser
   * a do modelo medido desenhado pela régua da casa e vira uma imagem
   * acertada à mão; mesmo molde da `galaxia`: estado VIVO, `volta: 'vivo'`.
   */
  ...CONTROLES_DO_LABORATORIO.map(
    (c): CaminhoDoSelo => ({
      chave: c.id,
      eixo: 'brilho',
      get rotulo() { return t('selo.desvio.laboratorio'); },
      volta: 'vivo',
      desvia: (e) => e.laboratorio[c.id] !== null,
      rotuloVivo: (e) => {
        const v = e.laboratorio[c.id];
        return t('selo.desvio.laboratorioCom', {
          controle: nomeDoControleDoLaboratorio(c.id),
          valor: v === null ? '' : valorDoLaboratorioEmTexto(c.id, v, true),
        });
      },
    })
  ),
  /**
   * O SEXTO CONTROLE DA GAVETA AVANÇADO (pedido do dono, 27/09), no
   * mesmo molde dos cinco de cima: estado VIVO, `volta: 'vivo'`, porta
   * de URL como espelho. Ela troca o CONTEÚDO da poeira perto do Sol —
   * do modelo procedural de sempre ('hoje') para o bloco medido pelo
   * Gaia em três brilhos —, não só o custo de desenhá-la; era `porta()`
   * até aqui (bancada da E2/E3), e virou entrada viva junto com o
   * controle da gaveta.
   *
   * `?poeira=teste` (a bancada, fora do menu — `lerPortaPoeira` não a
   * reconhece) chega como o estado `'teste'`, com nome próprio: ela
   * troca o bloco real por um volume SINTÉTICO, e isso é desvio por si.
   * A presença crua da porta NÃO conta mais (era a segunda cláusula do
   * `desvia`): ela acusava um `?poeira=xyz` que o app ignora, e deixava
   * a bancada com a variante vazia no rótulo. O estado vivo manda, como
   * nos outros cinco controles.
   */
  {
    chave: 'poeira',
    eixo: 'brilho',
    get rotulo() { return t('selo.desvio.poeira'); },
    volta: 'vivo',
    desvia: (e) => e.poeira !== null,
    rotuloVivo: (e) =>
      t('selo.desvio.poeiraCom', {
        variante:
          e.poeira === null
            ? ''
            : e.poeira === 'teste'
              ? t('selo.desvio.poeiraTeste')
              : poeiraEmTexto(e.poeira),
      }),
  },
  porta('nobloom', 'bloom desligado'),
  porta('knee', 'joelho asinh forçado'),
  porta('kneemode', 'modo do joelho trocado'),
  porta('kneeamt', 'amount do joelho forçado'),
  // AS PORTAS DA ONDA DA LUZ. O pacote virou PADRÃO em 15/08 — a
  // compressão na emissão, o ombro dentro do bloom e a fotosfera na
  // unidade da casa são o que o visitante vê sem digitar nada. As portas
  // que restam são CAMINHO DE VOLTA e bancada, no idioma de
  // ?corpos/?nocorpos: o mesmo binário dos dois lados. (?bcede e ?bfoto
  // morreram no M1 da Lei da Estrela — regra iv do §4: a cessão do
  // Sol-ponto e o filtro solar saem da repartição única, e o lado A
  // vive nas capturas versionadas, nunca num ramo de runtime.)
  //
  // E ELAS CONTINUAM SENDO DESVIO QUANDO PRESENTES, que é o ponto: quem
  // tem uma delas na URL não está vendo o padrão da casa — esteja ele
  // pedindo o lado A ou um valor de bancada —, e o selo declara isso sem
  // precisar saber qual dos dois.
  porta('bemis', 'compressão na emissão do ponto alterada por URL'),
  porta('solquadro', 'janela do filtro solar alterada por URL (hoje: régua de px de antes; a,b: outra fração do quadro)'),
  // (?bbloom e ?bombro morreram no M2 — regra iv do §4: o bloom passou a
  // ser governado pela lei (ombro fixo + pirâmide derivada da asa), e o
  // lado A vive nas capturas versionadas. ?dom/?nodom morreram com a
  // política de dominância — não há mais cessão para forçar.)
  porta('forgetau', 'extinção por coluna das forjas ligada'),
  porta('cart', 'modo de cartografia trocado'),
  porta('discoff', 'cartografia do disco desligada'),
  // A POEIRA MEDIDA DO GAIA (E2 do PLAN.md): os três botões de
  // aparência continuam de bancada — só o modo (`poeira`, acima) virou
  // ajuste de verdade, entrada viva junto do controle da gaveta.
  porta('poeiragain', 'ganho da poeira medida forçado'),
  porta('poeiragama', 'gama da poeira medida forçada'),
  porta('poeiralanes', 'lanes sobre a poeira medida forçadas'),
  // ?poeiraniveis=teste (E3c): a pirâmide de níveis SINTÉTICA da bancada
  // no lugar da medida — letras em posições conhecidas, para provar
  // orientação e troca de nível; ?poeiraniveis=0: a pirâmide ignorada, o
  // Gaia só no bloco de 20 pc (o lado A das fotos). As duas trocam o
  // conteúdo, então é desvio.
  porta('poeiraniveis', 'pirâmide de níveis trocada (sintética de teste, ou desligada)'),
  // ?fps=1 desenha o contador de quadros/s (contadorDeFps.ts) por cima
  // da cena — bancada de diagnóstico, mas visível em qualquer captura.
  porta('fps', 'contador de fps na tela'),
  // (?plan morreu no M4 — regra iv do §4 da Lei: a camada dos dez
  // corpos é o padrão desde 2026-08-11 e a porta de "forçar ligado"
  // não tinha mais lado A para proteger. `?noplan` fica, e é camada,
  // não porta: ele já se declara pela tabela única abaixo.)
  // ?corpos força o palco dos corpos resolvidos (Onda 6, F0) — par de
  // ?nocorpos, no mesmo idioma: o MESMO binário dos dois lados
  porta('corpos', 'camada de corpos forçada'),
  // ?estrelaslugar=0 desliga o piloto "toda estrela é um lugar" (12/11):
  // as estrelas visitáveis voltam a ser só ponto — a bancada do "antes"
  porta('estrelaslugar', 'corpo das estrelas visitáveis desligado'),
  // --- camadas: TODAS derivadas da tabela única ---------------------
  // Redigitá-las aqui foi o buraco do item 33: quatro flags só-URL
  // (nosun/nodust/noco/noforge) viviam no registro sem linha em
  // `CAMADAS` — o selo escrevia a flag crua no rótulo e quem chegava
  // com `?nosun=1` não tinha caixa em painel nenhum para religar.
  // Derivando, camada nova nasce nos três hospedeiros (painel, espelho
  // da URL e selo) com uma linha só — e a `volta` acompanha o contrato
  // `viva` da própria tabela.
  ...CAMADAS.map((c) => camada(c.flag, c.viva ? 'vivo' : 'recarregar')),
  // --- portas que NÃO mexem na luz, declaradas ----------------------
  /**
   * `?jd=` — O INSTANTE DO CÉU (F4/D2), e a decisão fica POR ESCRITO
   * porque ela não é óbvia: mover o tempo MUDA A IMAGEM (os planetas
   * saem do lugar e trocam de brilho) e mesmo assim NÃO é desvio de
   * BRILHO.
   *
   * O eixo BRILHO responde "o que se vê é a fotometria da casa ou uma
   * fotometria ajustada?". Um planeta em 12 de março de 2031 está no
   * lugar em que a efeméride diz que ele está, com a magnitude que a
   * mesma lei de sempre calcula para o `r` daquele dia — é DADO
   * MEDIDO, do mesmo tier do catálogo (o registro dos tiers já diz
   * "medido: catálogo e efeméride"). Chamar isso de desvio seria dizer
   * que o céu só é honesto em 1º de janeiro de 2026, o que é a
   * mentira contrária.
   *
   * Nem por isso o tempo é mudo sobre si: a máquina tem badge PRÓPRIO
   * — a janela 1950–2050 da tabela e o "sem efeméride: congelado no
   * retrato" (`tempoDoAtlas.ts`). Essa é a honestidade que o assunto
   * pede, e ela vive onde o assunto está, não pendurada num eixo que
   * fala de outra coisa.
   *
   * Na mesma família de `?t=` e `?pos=`: dizem QUANDO e DE ONDE se
   * olha, nunca com quanta luz.
   */
  neutra('jd', 'instante do céu (efeméride, não ajuste)'),
  /**
   * `?ui=` — O TAMANHO DO TEXTO DO HUD (F6), e a decisão também fica
   * por escrito porque ela também não é óbvia: mudar o `?ui=` MOVE A
   * CÂMERA dentro do Atlas (o HUD cresce, o retângulo útil encolhe e o
   * enquadramento recua para o alvo não ficar por baixo do selo) — e
   * mesmo assim NÃO é desvio de BRILHO.
   *
   * O eixo BRILHO responde "o que se vê é a fotometria da casa ou uma
   * fotometria ajustada?". Recuar a câmera não mexe em fotometria
   * nenhuma: é da mesma família de `?pos=` e `?look=`, que dizem DE
   * ONDE se olha e nunca com quanta luz. E o eixo ESCALA sai da
   * geometria (as rampas do `lodStellar`), que a distância nova
   * alimenta como alimentaria qualquer outra posição de câmera — se o
   * recuo tirar a vista do domínio profundo, o selo já diz FORA DE
   * ESCALA sozinho, sem precisar de linha aqui.
   *
   * O que ele muda é o HUD, e o HUD não é a cena.
   */
  neutra('ui', 'tamanho do texto do HUD'),
  /**
   * `?contorno=css` — o C6 do plano de motion, adotado: um halo de
   * interface em volta do painel que abre, desenhado depois da
   * composição científica e desligado em captura. Muda o HUD, não a cena.
   */
  neutra('contorno', 'halo de interface na borda do painel'),
  /**
   * `?foco=` — O ALVO EM QUADRO (F3/D4), e a decisão é a mesma família
   * de `?pos=`: ela diz PARA ONDE se olha, nunca com quanta luz.
   *
   * O que a porta faz é escolher o enquadramento de abertura do Atlas —
   * a câmera vai parar noutro lugar, apontada para outra estrela. Nada
   * nesse caminho toca brilho, escala ou fotometria: o alvo é
   * enquadrado pela MESMA lei de aproximação do clique num rótulo
   * (`visitarEstrela` → `irAte`), sem tabela de raios nova e sem passar
   * perto da exposição.
   *
   * E o eixo ESCALA não precisa dela para dizer a verdade: ele sai da
   * GEOMETRIA (a distância da câmera a casa), então enquadrar uma
   * estrela longe já move o selo para FORA DE ESCALA por conta própria
   * — como move o clique num nome, que não tem porta nenhuma. Declarar
   * `?foco=` como desvio seria contar a mesma coisa duas vezes, uma
   * delas errada.
   */
  neutra('foco', 'alvo em quadro (enquadramento, não ajuste)'),
  /**
   * `?ver=` — O DEGRAU DA ESCADA (F2b/D7): `orbita` (default, a
   * semântica de sempre do `?foco=`) ou `corpo` (o alvo enquadrado com
   * o raio FÍSICO dele) ou `aneis` (o corpo visto de dentro dos anéis
   * dele). Mesma família de `?foco=`/`?pos=`: diz DE ONDE
   * se olha, nunca com quanta luz — a fotometria dos dois degraus é a
   * mesma lei, e o eixo ESCALA continua saindo da geometria sozinho.
   */
  neutra('ver', 'degrau do enquadramento (corpo, órbita ou anéis)'),
  /**
   * `?d=` — A DISTÂNCIA AO ALVO, em RAIOS DELE (item 73, 22/08). A
   * grandeza que a roda escreve, e a que faltava para o link contar a
   * vista inteira: o degrau (`?ver=`) sabia dizer "no corpo" e não sabia
   * dizer "a 2,4 raios dele".
   *
   * POR QUE EM RAIOS DO ALVO e não em UA: raio do alvo é escala-livre,
   * é o que se lê ("1,8 raios de Saturno") e sobrevive à troca de alvo.
   * E não como fator sobre o enquadramento porque AQUELE número anda com
   * `?ui=` e com o tamanho da janela — o link mostraria outra coisa
   * noutra tela.
   *
   * Mesma família de `?foco=`/`?ver=`/`?pos=`: diz DE ONDE se olha,
   * nunca com quanta luz. O eixo ESCALA continua saindo da GEOMETRIA
   * sozinho — chegar a 2 raios do Sol move o selo por conta própria,
   * como move o clique num nome, que não tem porta nenhuma.
   */
  neutra('d', 'distância ao alvo, em raios dele'),
  /**
   * `?cam=` e `?anel=` (08/12) — DE QUE LADO se olha o alvo (o giro, a
   * inclinação e a lente do visitante) e em que ponto do anel A mora a
   * vista dos anéis. Fecham a regra do link: ele reproduz o que o
   * visitante vê. Mesma família de `?d=`: geometria, nunca luz.
   */
  neutra('cam', 'lado de onde se olha o alvo (giro, inclinação, lente)'),
  neutra('anel', 'longitude do ponto da vista dos anéis, em graus'),
  // `?terrenoDaLua=` diz de que pasta do site vem o mesmo terreno, não o que se desenha
  neutra('terrenoDaLua', 'endereço dos dados da Lua'),
  neutra('t', 'instante da viagem'),
  neutra('filme', 'qual filme toca (escolha, não ajuste de imagem)'),
  neutra('play', 'retomar a viagem andando'),
  neutra('freeze', 'congelar o relógio da viagem'),
  neutra('atlas', 'abrir no modo Atlas'),
  neutra('pos', 'posição da câmera'),
  neutra('look', 'mira da câmera'),
  // `?entrada=terra` (`director/abertura.ts`) escolhe o lugar, a pose e a data
  // da chegada, como `foco`/`ver`/`d`/`cam`/`jd`. O ajuste de imagem que ela
  // traz já se declara pelo ESTADO, sem precisar da URL: a lente de cinema
  // pela linha `lente`, o céu limpo pelas linhas de camada.
  neutra('entrada', 'chegada por um lugar (pose e data da abertura)'),
  // `?recomeco=1`, escrita pelo "Tentar novamente" junto com `pos`/`look`:
  // só marca que o lugar veio de um recomeço
  neutra('recomeco', 'lugar de um recomeço (Tentar novamente)'),
  neutra('shot', 'modo foto (congela o tempo visual, não a luz)'),
  neutra('loader', 'fixar uma etapa do carregamento'),
  // A PORTA DE CAPTURA DA LÍNGUA (item 130). Ela é NEUTRA e é declarada
  // aqui pela razão de sempre: porta não declarada vira acusação
  // ("porta não declarada: ?lang") no selo, e o capturador que pede uma
  // língua não pode sujar o veredito de honestidade da vista. Não é
  // painel do visitante — quem troca a língua é o seletor do painel de
  // Ajustes, ao vivo; esta porta existe para o juiz de imagem pedir uma
  // língua sem tocar no storage do perfil.
  neutra('lang', 'língua da captura (instrumento, não ajuste de imagem)'),
  neutra('ajustes', 'abrir o painel de ajustes'),
  // `?profundidade=comum` (PLAN-PROFUNDIDADE.md, `core/profundidade.ts`):
  // volta do padrão (a profundidade invertida, desde 21/11/2026) ao buffer
  // de sempre. Muda QUEM TAPA QUEM perto de uma superfície, nunca a luz de
  // ninguém — fora desse caso a imagem é a mesma, ponto a ponto. Não entra
  // na linha BRILHO.
  neutra('profundidade', 'profundidade comum, a reserva (quem tapa quem, não a luz)'),
  neutra('dbgfade', 'depuração: política de dominância'),
  neutra('dbgstar', 'depuração: projeção de Betelgeuse'),
  neutra('dbgplan', 'depuração: régua dos planetas'),
  neutra('dbgorbitas', 'depuração: fade das linhas de órbita'),
  neutra('galstat', 'depuração: contagem no frustum'),
];

const PORTAS_CONHECIDAS = new Set(REGISTRO.map((c) => c.chave));

/** Porta que ninguém declarou: o selo não tem como prometer nada dela. */
function desconhecida(chave: string): CaminhoDoSelo {
  return {
    chave,
    eixo: 'brilho',
    rotulo: `porta não declarada: ?${chave}`,
    volta: 'recarregar',
    desvia: () => true,
  };
}

export interface VereditoDoSelo {
  escala: 'real' | 'fora';
  brilho: 'real' | 'assistido';
  /** os caminhos ATIVOS agora, na ordem do registro */
  desvios: CaminhoDoSelo[];
  /**
   * QUEM está inflado e QUANTO — uma frase por corpo em dívida, tirada
   * do cadastro (`escala.ts`), do pior fator para o melhor. Até aqui o
   * eixo ESCALA dizia "FORA DE ESCALA" e calava; um selo que acusa sem
   * dizer o quê não é honestidade, é aviso legal.
   *
   * VAZIO quando a escala é real: o selo não acusa quem não deve. E
   * vazio, não uma frase de consolo — quem lê o veredito decide o que
   * mostrar quando não há nada a declarar.
   */
  culpados: readonly string[];
  /**
   * O TEMPO DE EXPOSIÇÃO A DECLARAR na linha BRILHO, ou `null` quando não
   * há nada a dizer sobre a chapa. Hoje só o modo `real` põe frase aqui
   * ({@link declaracaoDaExposicao}) — e ela NÃO é desvio: o eixo continua
   * REAL, e é por isso que ela viaja num campo próprio em vez de entrar
   * na lista de `desvios`.
   */
  exposicao: string | null;
}

/**
 * O EIXO ESCALA — e ele lê a DISTÂNCIA A CASA, não o que domina o
 * quadro. "Real" é o domínio do sistema solar (`LIMIAR_SISTEMA_SOLAR_PC`,
 * a constante CONGELADA de `escala.ts`): ali tudo que se desenha é 1:1 —
 * corpos com raio físico e pontos fotométricos. Além dele o selo declara
 * desvio porque NÃO SABE GARANTIR 1:1 (a razão concreta é Sagittarius
 * A✱, cujo Gargantua é desenhado até 125.884× inflado de longe). É
 * conservadorismo declarado — o selo, na dúvida, declara o desvio em vez
 * de prometer o que não sabe — e `VereditoDoSelo.culpados` diz QUEM está
 * inflado e QUANTO, lendo o cadastro.
 *
 * ATÉ O M1 a régua era o par `deepPointGain`/`sunStarGain` da entrega
 * ponto→clarão (fronteira em 0,035 pc, o MEIO da janela morta). A
 * entrega morreu com o `SunStar`; a fronteira passou a ser a constante
 * de escala com âncora escrita (0,05 pc), que é o que ela sempre quis
 * dizer. Quando a dívida do Sgr A✱ de longe for paga, a acusação nasce
 * vazia e este eixo poderá deixar de ser conservador.
 *
 * Distância envenenada (NaN) devolve 'fora', pelo mesmo motivo
 * (NaN < limiar é falso por construção).
 */
export function escalaDaVista(
  distanciaPc: number,
  distanciaAoCentroPc: number = Infinity
): 'real' | 'fora' {
  // O SEGUNDO DOMÍNIO 1:1 (12/11/2026): a menos de 24 RS reais de Sgr A✱
  // (2,0 UA, a vista de perto) o disco é desenhado no tamanho verdadeiro do buraco, e as
  // partículas da galáxia são instrumento declarado — a mesma situação de
  // casa. O brilho do disco é de autor e fica no cadastro (`escala.ts`).
  return distanciaPc < LIMIAR_SISTEMA_SOLAR_PC || distanciaAoCentroPc < ENTREGA_DO_BURACO_PC
    ? 'real'
    : 'fora';
}

/**
 * O QUE O CLIQUE NA LINHA BRILHO FAZ, escrito como conta pura — o
 * oráculo da linha. O HUD faz os gestos (limpar o latch da exposição,
 * devolver o tom, religar as camadas, tirar as portas da URL, trocar a
 * política no Director) e o teste cobra que o resultado deles seja mesmo
 * este estado.
 *
 * A PORTA É DE DUAS VIAS desde 25/08 (decisão 3 do dono, item 91), e a
 * regra cabe numa frase: **enquanto sobrar algo a desfazer, o clique
 * desfaz; quando não sobra mais nada, o clique devolve a assistência.**
 *
 * Antes disto só havia IDA. Chegando em BRILHO REAL a linha ficava
 * desabilitada e a única volta era editar `?luz=` na URL e recarregar —
 * uma porta de mão única num selo que se propõe a ser o controle da
 * vista. Chamava-se `aoClicarEmBrilho`, e o nome já não descrevia metade
 * do que ela faz.
 *
 * O que não é desfazível (`volta: 'nenhuma'` — o tier, a dose do
 * arranque) fica: o selo continua dizendo ASSISTIDO e diz por quê, em
 * vez de fingir que o clique resolveu. E é por isso que a segunda via só
 * arma com a luz JÁ em `real`: nesse estado o clique não tem o que
 * desfazer e a assistência da luz é a única coisa que ele pode devolver.
 *
 * O ITEM 103 CONSERTOU A SEGUNDA VIA, e o defeito era ler "não sobra
 * mais nada" como VEREDITO VAZIO em vez de NADA A DESFAZER. A porta
 * nasceu em 25/08 armando a volta com `desvios.length === 0` — a linha
 * lendo BRILHO REAL. Só que um desvio de `volta: 'nenhuma'` NUNCA sai da
 * lista: com o tier abaixo de cinema (ou no arranque do filme, pela dose
 * do Sol) o veredito jamais esvazia. O primeiro clique escrevia `real`,
 * a lista continuava com o indesfazível, a segunda via não armava — e
 * como também não sobrava nada a desfazer, o HUD DESABILITAVA a linha.
 * A luz ficava presa em `real` para sempre: a porta de mão única que a
 * decisão 3 do dono existiu para acabar. Palavras dele em 26/08: *"nao
 * consigo voltar ao modo anterior nem vice versa"*.
 *
 * A GUARDA CERTA é a própria frase da lei, literal: **o que arma a volta
 * é não haver mais NADA A DESFAZER** — `chaves` vazio —, e não o
 * veredito estar limpo. O indesfazível fica de fora da conta porque
 * clique nenhum o alcança; contá-lo era deixar o tier trancar a luz.
 * E `chaves` vazio JÁ IMPLICA `luz === 'real'` (a `assistida` é sempre
 * desvio, e de `volta: 'vivo'`), então a segunda condição continua sem
 * precisar existir. O medo que justificava a guarda antiga — oferecer
 * assistência numa linha que diz ASSISTIDO — quem responde é a COPY: ela
 * nomeia o que restou (a amostragem) e diz o que o clique faz.
 */
/**
 * OS CONTROLES ESCOLHIDOS À MÃO que o clique na linha BRILHO devolve ao
 * preset — chave do selo → campo da vista que volta a `null`. A lista é
 * UMA SÓ: o oráculo abaixo a percorre, e o clique de verdade
 * (`voltarAoBrilhoReal`, em `useEspelhoDaUrl.ts`) despacha por uma tabela
 * tipada com estas mesmas chaves — controle novo que entre num lado e
 * falte no outro não compila. O laboratório já tem a lista dele
 * (`CONTROLES_DO_LABORATORIO`), usada igual pelos dois.
 */
export const FORCADOS_QUE_O_CLIQUE_SOLTA = {
  msaa: 'amostras',
  nebula: 'nebulosa',
  escala: 'escala',
  gas: 'gas',
  terra: 'terra',
  particulas: 'particulas',
  galaxia: 'galaxia',
  poeira: 'poeira',
} as const satisfies Record<string, keyof EstadoDaVista>;

export type ChaveForcada = keyof typeof FORCADOS_QUE_O_CLIQUE_SOLTA;

export function aoClicarEmBrilho(e: EstadoDaVista): EstadoDaVista {
  const chaves = new Set(
    estadoDoSelo(e)
      .desvios.filter((c) => c.volta !== 'nenhuma')
      .map((c) => c.chave)
  );
  if (chaves.size === 0) return { ...e, luz: 'assistida' };
  const soltos = Object.fromEntries(
    Object.entries(FORCADOS_QUE_O_CLIQUE_SOLTA)
      .filter(([chave]) => chaves.has(chave))
      .map(([, campo]) => [campo, null])
  ) as Partial<EstadoDaVista>;
  return {
    ...e,
    ...soltos,
    laboratorio: Object.fromEntries(
      CONTROLES_DO_LABORATORIO.map((c) => [c.id, chaves.has(c.id) ? null : e.laboratorio[c.id]])
    ) as Laboratorio,
    portas: e.portas.filter((p) => !chaves.has(p)),
    exposicaoManual: chaves.has('exp') ? false : e.exposicaoManual,
    tom: chaves.has('tone') ? TOM_PADRAO : e.tom,
    lente: chaves.has('lente') ? 'nenhuma' : e.lente,
    realceDoRelevo: chaves.has('relevo') ? 1 : e.realceDoRelevo,
    nuvensComVolume: e.nuvensComVolume && !chaves.has('nuvens'),
    arTabelado: e.arTabelado && !chaves.has('ar'),
    arTabeladoFalhou: e.arTabeladoFalhou && !chaves.has('arFalhou'),
    ladrilhos: e.ladrilhos && !chaves.has('ladrilhos'),
    relevoDosLadrilhos: e.relevoDosLadrilhos && !chaves.has('alturas'),
    nuvemFinaDosLadrilhos: e.nuvemFinaDosLadrilhos && !chaves.has('nuvensFinas'),
    camadasEscondidas: e.camadasEscondidas.filter((f) => !chaves.has(f)),
    luz: chaves.has('luz') ? 'real' : e.luz,
  };
}

/**
 * O QUE A CHAPA FEZ, em uma frase — ou `null` quando não há nada a
 * declarar. É a linha que a Q14 do dono manda o selo dizer no modo real.
 *
 * AS DUAS CONDIÇÕES SÃO A LEI DA COMPOSIÇÃO, lida do outro lado. Os +3
 * passos entram pelo caminho AUTOMÁTICO da exposição (`exposicaoDoQuadro`
 * dentro do `if (!expOverride)` do Director), então:
 *
 *  - `luz === 'real'` — é o modo que os pede;
 *  - **e a exposição NÃO pode estar na mão do visitante.** Com `?exp=` ou
 *    com o slider fora do padrão o latch desliga o caminho automático
 *    INTEIRO, fator incluído: o quadro sai com o número que ele digitou e
 *    mais nada. Declarar "+3 passos" ali seria o selo prometendo uma
 *    chapa que a tela não tem — e é justamente o caso da coluna R1 da
 *    folha, que chegou nesse estado por `?exp=8.16`. Nesse estado quem
 *    fala é a linha `exp` do registro ("exposição escolhida à mão"), que
 *    já é desvio e já derruba o eixo para ASSISTIDO.
 */
export function declaracaoDaExposicao(e: EstadoDaVista): string | null {
  return e.luz === 'real' && !e.exposicaoManual ? copyDaExposicaoDoReal() : null;
}

/** O veredito completo, puro. */
export function estadoDoSelo(e: EstadoDaVista): VereditoDoSelo {
  const desvios = REGISTRO.filter((c) => c.eixo === 'brilho' && c.desvia(e)).map(
    // rótulo vivo resolvido AQUI, uma vez — o HUD lê `rotulo` e pronto
    (c) => (c.rotuloVivo ? { ...c, rotulo: c.rotuloVivo(e) } : c)
  );
  for (const chave of e.portas) {
    if (!PORTAS_CONHECIDAS.has(chave)) desvios.push(desconhecida(chave));
  }
  const escala = escalaDaVista(e.distanciaPc, e.distanciaAoCentroPc);
  // O RAIO DO SOL saía das PRÓPRIAS PORTAS até a F3, porque `?solreal=1`
  // podia trocá-lo por vista. Agora ele é um só e o cadastro fala
  // sozinho pelo padrão — `acusacaoDaEscala()` sem argumento. O que
  // sobra na acusação é Sagittarius A✱; o Sol pagou.
  return {
    escala,
    brilho: desvios.length === 0 ? 'real' : 'assistido',
    desvios,
    // a acusação só sai com o desvio: acusar numa vista honesta seria o
    // erro simétrico ao de calar numa vista mentirosa
    culpados: escala === 'fora' ? acusacaoDaEscala() : [],
    exposicao: declaracaoDaExposicao(e),
  };
}
