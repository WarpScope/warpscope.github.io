// ============================================================
// Engine — renderer WebGL2 HDR, cena, câmera, loop e a MEDIÇÃO do
// quadro (quantos quadros por segundo, e que tier isso indica).
//
// O QUE ELE NÃO FAZ MAIS, desde a letra D dos Ajustes: trocar de tier
// por conta própria. O antigo auto-quality media e APLICAVA — e
// aplicava só a metade viva (pixel ratio, passos do raymarch), deixando
// a alocação no tier de antes. Agora ele mede e AVISA (`onMedicao`);
// quem aplica é o Director, pela via viva que a letra C abriu, e só
// quando o visitante escolheu Auto.
// ============================================================
import type { Laboratorio } from '../world/laboratorioDaGalaxia';
import * as THREE from 'three';
import { LIMIAR_SISTEMA_SOLAR_PC } from '../escala';
import { prepararAInvertida } from './profundidade';

export type QualityLevel = 'cinema' | 'alta' | 'performance';

export type ToneMapMode = 'aces' | 'agx' | 'neutral' | 'linear';

/** A lente de cinema do pós-processo (Ajustes · Lente). `nenhuma` é a imagem de sempre. */
export type ModoDaLente = 'nenhuma' | 'redonda' | 'anamorfica' | 'hollywood';

export const MODOS_DA_LENTE: readonly ModoDaLente[] = ['nenhuma', 'redonda', 'anamorfica', 'hollywood'];

/** O desenho da luz das estrelas fortes (Ajustes · Estrelas): a cruz do filme ou a
 *  mancha de um instrumento, calculada pela abertura dele (`world/difracao.ts`). */
export type DesenhoDasEstrelas = 'cruz' | 'webb' | 'hubble' | 'olho';

export const DESENHOS_DAS_ESTRELAS: readonly DesenhoDasEstrelas[] = ['cruz', 'webb', 'hubble', 'olho'];

export const DESENHO_PADRAO_DAS_ESTRELAS: DesenhoDasEstrelas = 'webb';

export const TONE_MAPPINGS: Record<ToneMapMode, THREE.ToneMapping> = {
  aces: THREE.ACESFilmicToneMapping,
  agx: THREE.AgXToneMapping,
  neutral: THREE.NeutralToneMapping,
  linear: THREE.LinearToneMapping,
};

/**
 * A CURVA DO APP (R1 da régua única; o dono, 09/10: *"Adotar o tom novo"*):
 * o Neutral da Khronos guarda a cor dos altos que o ACES dessatura.
 * `?tone=aces` é o caminho de volta — a imagem de antes, bit a bit.
 */
export const TOM_PADRAO: ToneMapMode = 'neutral';

/**
 * A EXPOSIÇÃO QUE O RENDERER RECEBE para a curva viva. O app fala uma
 * língua só, a do ACES — o 1,02 da casa, o 1,05 da vista externa, os 8,16
 * da luz real e o `?exp=` (um link antigo dá o mesmo brilho) — e a troca
 * de curva passa só por aqui. ACES, AgX e Linear recebem o número como
 * está. O Neutral recebe o e' que põe o cinza médio da cena (0,18) no MESMO
 * nível de tela que o ACES lhe dá: o ACES do three multiplica por e/0,6
 * dentro da curva e o Neutral não, e o fator não é constante (×1,4076 a
 * 1,02; ×0,629 nos 8,16 da luz real, onde o ombro do ACES já comprime).
 * Forma fechada: o `RRTAndODTFit` do three no cinza (as matrizes do ACES
 * somam 1 por linha) e o Neutral invertido por trecho — pé, reta, ombro.
 */
export function exposicaoNoRenderer(tom: ToneMapMode, exposicao: number): number {
  if (tom !== 'neutral') return exposicao;
  const v = (0.18 * exposicao) / 0.6;
  const tela = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  // abaixo de e ≈ 0,0117 o ACES já põe o cinza no preto; acima de e ≈ 85, no branco
  const y = Math.min(Math.max(tela, 0), 0.9999);
  const x = y < 0.04 ? 0.4 * Math.sqrt(y) : y < 0.76 ? y + 0.04 : 0.0576 / (1 - y) + 0.56;
  return x / 0.18;
}

/**
 * A CALIBRAÇÃO DE ARTE POR CURVA (R1b): o que foi ajustado a olho sobre o
 * ACES (níveis do Sol, cor da galáxia, ganhos da lente...) guarda o valor de
 * antes quando a curva viva é o ACES — `?tone=aces` e a opção de Ajustes
 * continuam a imagem aprovada, bit a bit — e as outras curvas recebem o
 * valor recalibrado. Lido na hora de escrever o uniform, com a curva do
 * próprio renderer.
 */
export function porCurva<T>(toneMapping: THREE.ToneMapping, noAces: T, nasOutras: T): T {
  return toneMapping === THREE.ACESFilmicToneMapping ? noAces : nasOutras;
}

/**
 * O inverso do mapa acima: qual curva está viva no renderer. Existe
 * para o selo de honestidade poder LER o estado do instrumento em vez
 * de guardar uma segunda cópia dele — o dia em que as duas divergissem,
 * o selo estaria declarando o que não é.
 */
export function modoDoToneMapping(tm: THREE.ToneMapping): ToneMapMode {
  return (
    (Object.keys(TONE_MAPPINGS) as ToneMapMode[]).find((k) => TONE_MAPPINGS[k] === tm) ??
    'aces'
  );
}

/**
 * AS DUAS PORTAS DE GOSTO, lidas num lugar só — `?tone=` e `?exp=`.
 *
 * Elas existiam DUAS vezes no `App.tsx`: com guarda no caminho que fala
 * com o engine (`tone in TONE_MAPPINGS`, `Number.isFinite && > 0`) e SEM
 * guarda no inicializador do estado React, que é quem pinta o HUD. Com
 * `?exp=abc` o painel mostrava "Exposição · NaN" e um slider com
 * `value={NaN}`; com `?tone=foo` os quatro rádios ficavam desmarcados —
 * a tela mentindo sobre o que o instrumento aplica. Achado de auditoria
 * externa; o conserto é a lei UMA SÓ, aqui, no módulo que é dono das
 * duas (`setToneMapping`/`setExposure` moram logo abaixo).
 *
 * Devolvem `null` para "não pediram nada de válido" — quem chama é que
 * conhece o padrão, e é o mesmo contrato de `lerPortaJd`.
 */
export function lerPortaTom(bruto: string | null | undefined): ToneMapMode | null {
  // `Object.keys` e NÃO o `in` que a guarda antiga usava: `in` anda na
  // cadeia de protótipos, então `?tone=constructor` passava e o engine
  // recebia a função `Object` como curva de tonemapping. Achado ao
  // escrever o teste desta porta — o relatório não tinha visto.
  return (Object.keys(TONE_MAPPINGS) as ToneMapMode[]).find((m) => m === bruto) ?? null;
}

/**
 * A porta `?lente=`, no mesmo contrato de `lerPortaGas`: os quatro modos
 * passam (`nenhuma` desliga a lente); ausente ou qualquer outra coisa é
 * `null` — e aí quem manda é a lente do tier (`PRESETS[tier].lente`). O
 * painel e o Director nunca recebem um modo que a lente não conhece.
 */
export function lerPortaLente(bruto: string | null | undefined): ModoDaLente | null {
  return MODOS_DA_LENTE.find((m) => m === bruto) ?? null;
}

/** A porta `?estrelas=`: os quatro desenhos passam; ausente ou qualquer outra coisa é o padrão. */
export function lerPortaEstrelas(bruto: string | null | undefined): DesenhoDasEstrelas {
  return DESENHOS_DAS_ESTRELAS.find((d) => d === bruto) ?? DESENHO_PADRAO_DAS_ESTRELAS;
}

/** Uma barra de % dos Ajustes da lente: o padrão, a faixa e o passo. */
export interface FaixaDaBarra {
  readonly padrao: number;
  readonly minima: number;
  readonly maxima: number;
  readonly passo: number;
}

/**
 * A FORÇA DA LENTE DE CINEMA (Ajustes · Lente; o dono, 09/10: "os estilos
 * mais uma barra de força"), em % inteiro: 100 é ×1 da receita, o padrão é
 * 45 (o dono, 08/12: mais limpo, "documentário IMAX/BBC"), a barra vai de 10
 * a 200 em passos de 5. Um número só — o passe da lente o aplica ao reflexo
 * inteiro do estilo escolhido (`multiplicadorDaForca`).
 */
export const FORCA_DA_LENTE: FaixaDaBarra = { padrao: 45, minima: 10, maxima: 200, passo: 5 };

/**
 * A SUJEIRA DA LENTE (Ajustes · Lente; o dono, 08/12), em %: 100 é a
 * sujeira da receita, 0 a desliga (o passe nem desenha a luz dela). Ela anda
 * por cima da força: a sujeira na tela é receita × força × esta fração.
 */
export const SUJEIRA_DA_LENTE: FaixaDaBarra = { padrao: 15, minima: 0, maxima: 100, passo: 5 };

/**
 * A porta de uma barra (`?forcadalente=`, `?sujeiradalente=`): % no passo
 * da barra, preso à faixa; ausente, vazia ou lixo é o padrão dela.
 */
export function lerPortaDaBarra(faixa: FaixaDaBarra, bruto: string | null | undefined): number {
  const v = bruto == null || bruto.trim() === '' ? NaN : Number(bruto);
  if (!Number.isFinite(v)) return faixa.padrao;
  const { minima, maxima, passo } = faixa;
  return Math.min(maxima, Math.max(minima, Math.round(v / passo) * passo));
}

/** O espelho da porta de uma barra: escrito só fora do padrão, como `?lente=` só enquanto a lente é forçada. */
export function escreverPortaDaBarra(faixa: FaixaDaBarra, valor: number): string | null {
  return valor === faixa.padrao ? null : String(valor);
}

/**
 * Exposição em multiplicador do tempo de exposição. Só positivo finito
 * passa: 0 apagaria a tela e negativo não tem significado físico. Sem
 * teto de propósito — quem escreve `?exp=8` está estourando o quadro a
 * pedido, e a captura tem de poder.
 */
export function lerPortaExposicao(bruto: string | null | undefined): number | null {
  const v = Number(bruto);
  return Number.isFinite(v) && v > 0 ? v : null;
}

/**
 * OS TRÊS NÍVEIS DA NEBULOSA (item 145) — o segundo controle da gaveta
 * Avançado. Não são níveis NOVOS: são exatamente os três pares que os
 * presets sempre aplicaram, agora com nome. Até aqui os passos moravam
 * no preset e a escala do raymarch era um ternário solto no Director
 * (`quality === 'performance' ? 0.35 : 0.5`) — duas metades do mesmo
 * ajuste em dois arquivos, e um controle de painel teria de redigitar
 * as duas. A tabela é a fonte ÚNICA: o preset aponta um nível, o painel
 * escolhe um nível, e os números vivem só aqui.
 */
export type NivelDaNebulosa = 'baixa' | 'media' | 'alta';

/** passos do raymarch e escala do alvo de meia resolução, por nível */
export const NEBULOSA_POR_NIVEL: Record<
  NivelDaNebulosa,
  { passos: number; escala: number }
> = {
  baixa: { passos: 30, escala: 0.35 },
  media: { passos: 44, escala: 0.5 },
  alta: { passos: 56, escala: 0.5 },
};

/**
 * A lei da porta `?nebula=`, no contrato de `lerPortaTom`: comparação
 * por literal (a lição do `?tone=constructor`), `null` para "não
 * pediram nada de válido" — e aí quem manda é o preset.
 */
export function lerPortaNebulosa(
  bruto: string | null | undefined
): NivelDaNebulosa | null {
  return (Object.keys(NEBULOSA_POR_NIVEL) as NivelDaNebulosa[]).find((n) => n === bruto)
    ?? null;
}

/**
 * O GÁS VOLUMÉTRICO (item 145b, PLAN.md A1b) — o quarto controle da
 * gaveta Avançado. Três formas de assar/ler a mesma densidade do gás
 * (`nebulaFrag`/`nebulaBakeFrag` em `shaders/nebulaShaders.ts`):
 * `antigo` (tudo por amostra, sem volume assado), `fino` (assa os termos
 * suaves e mantém as duas frequências mais finas ao vivo) e `macio`
 * (assa tudo). Eram as portas de bancada `?nebvol=0`/`?nebfino=1` da
 * rodada de aprovação — agora é configuração de verdade, no mesmo
 * molde da nebulosa: o preset aponta uma variante, a gaveta escolhe
 * uma variante, e quem aplica ao vivo é `Nebula.setVariante` (item 3
 * do design).
 */
export type GasVolumetrico = 'antigo' | 'fino' | 'macio';

const GASES_VOLUMETRICOS: readonly GasVolumetrico[] = ['antigo', 'fino', 'macio'];

/**
 * A lei da porta `?gas=`, no mesmo contrato de `lerPortaNebulosa`:
 * comparação por literal, `null` para "não pediram nada de válido" — e
 * aí quem manda é o preset.
 */
export function lerPortaGas(bruto: string | null | undefined): GasVolumetrico | null {
  return GASES_VOLUMETRICOS.find((v) => v === bruto) ?? null;
}

/**
 * AS PARTÍCULAS DA GALÁXIA (item 149) — o quinto controle da gaveta
 * Avançado. É uma fração AO VIVO do que já foi carregado (o buffer de
 * 4,02 M pontos em cinema): `Galaxy.setFracaoDeParticulas` desenha só
 * um prefixo (`drawRange`) e compensa o fluxo (`uFade ÷ fração`), sem
 * recarregar nada. NÃO é `populationScale` (`director/carregamento.ts`)
 * — aquele decide quanto se GERA no carregamento; este decide quanto do
 * já gerado se DESENHA agora.
 */
export type ParticulasDaGalaxia = 'todas' | 'metade' | 'quarto';

/** a fração de cada nível — a única tabela que traduz nome em número. */
export const FRACAO_DE_PARTICULAS: Record<ParticulasDaGalaxia, number> = {
  todas: 1,
  metade: 0.5,
  quarto: 0.25,
};

const NIVEIS_DE_PARTICULAS: readonly ParticulasDaGalaxia[] = ['todas', 'metade', 'quarto'];

/** a lei da porta `?particulas=`, no mesmo contrato de `lerPortaGas`. */
export function lerPortaParticulas(
  bruto: string | null | undefined
): ParticulasDaGalaxia | null {
  return NIVEIS_DE_PARTICULAS.find((v) => v === bruto) ?? null;
}

/**
 * COMO A GALÁXIA DE FORA É DESENHADA (12/11/2026: a nova virou padrão).
 * `webgpu` — as partículas pelo motor WebGPU (dezenas de milhões);
 * `particulas` — as mesmas partículas pelo WebGL (a reserva de quem não
 * tem WebGPU); `classica` — as sete lâminas pintadas mais as partículas
 * de antes, byte a byte. O preset aponta o primeiro degrau; quando um
 * degrau falha o desenho cai sozinho para o seguinte (`Galaxy`,
 * `montarCarga`). A escolha à mão (`?galaxia=`, Ajustes) existe para
 * comparar.
 */
export type CaminhoDaGalaxia = 'webgpu' | 'particulas' | 'classica';

export const CAMINHOS_DA_GALAXIA: readonly CaminhoDaGalaxia[] = ['webgpu', 'particulas', 'classica'];

/**
 * POR QUE A GALÁXIA QUE DESENHA NÃO É A PEDIDA (18/11/2026), na palavra
 * que o painel traduz: o WebGPU ainda subindo ou atrasado (placa
 * ocupada), as quedas da camada (`camadaWebgpu.ts`) e `outro` para o
 * degrau das partículas que não montaram.
 */
export type QuedaDaGalaxia = 'subindo' | 'atrasado' | 'semWebgpu' | 'ponte' | 'perdido' | 'erro' | 'outro';

/** a lei da porta `?galaxia=`, no mesmo contrato de `lerPortaGas`. */
export function lerPortaGalaxia(bruto: string | null | undefined): CaminhoDaGalaxia | null {
  return CAMINHOS_DA_GALAXIA.find((v) => v === bruto) ?? null;
}

/**
 * A POEIRA PERTO DE CASA (pedido do dono, 27/09) — o sexto controle da
 * gaveta Avançado. `hoje` é o modelo procedural de sempre (poeira
 * desligada no Director); as outras três trocam para o bloco medido
 * pelo Gaia (Edenhofer 2024), em três brilhos — o mapeamento de cada
 * uma para `{modo, ganho, gama, lanes}` (o que `Director.definirPoeira`
 * espera) mora em `poeiraParaMotor` (atlasConfig.ts), a tabela única.
 */
export type TipoDePoeira = 'hoje' | 'suave' | 'media' | 'forte';

const TIPOS_DE_POEIRA: readonly TipoDePoeira[] = ['hoje', 'suave', 'media', 'forte'];

/**
 * OS APELIDOS LEGADOS de `?poeira=` (E2/E3, antes de virar opção do
 * menu): `0` ligava nada, `1` e `2` ligavam a mesma técnica (a
 * diferença entre "assada" e "direta" nunca esteve no número — segue a
 * variante do GÁS, `Nebula.modoEsperado`). Um link antigo continua
 * pousando no mesmo lugar.
 */
const APELIDOS_DE_POEIRA: Record<string, TipoDePoeira> = {
  '0': 'hoje',
  '1': 'media',
  '2': 'media',
};

/**
 * A lei da porta `?poeira=`, no mesmo contrato de `lerPortaGas` — mais
 * os apelidos acima. `teste` NÃO é opção do menu (é bancada, lida direto
 * pelo Director): esta função devolve `null` para ela, de propósito.
 * `Object.hasOwn` no lugar do acesso cru (item 5, revisão independente
 * v2, 27/09): `APELIDOS_DE_POEIRA[bruto]` sobe a cadeia de protótipos —
 * `?poeira=constructor` devolvia a função `Object`, encaminhada como se
 * fosse uma variante (STARTUP FAILURE; mesmo achado de `lerPortaTom`,
 * acima).
 */
export function lerPortaPoeira(bruto: string | null | undefined): TipoDePoeira | null {
  if (bruto == null) return null;
  return (
    TIPOS_DE_POEIRA.find((v) => v === bruto) ??
    (Object.hasOwn(APELIDOS_DE_POEIRA, bruto) ? APELIDOS_DE_POEIRA[bruto] : null)
  );
}

/**
 * A TERRA DE PERTO (rodada das nuvens, 07/10) — duas formas de desenhar
 * as nuvens da Terra: `classica` é a de sempre (a casca translúcida, sem
 * sombra), `profundidade` dá às nuvens sombra no chão, relevo pela luz,
 * caminho inclinado no limbo e o 8k em cinema (`terraShaders.ts`). Mesmo
 * molde do gás: o preset aponta uma variante, a porta `?terra=` sobrepõe,
 * e quem aplica ao vivo é `TerraResolvida.definirVariante`.
 */
export type VarianteDaTerra = 'classica' | 'profundidade';

const VARIANTES_DA_TERRA: readonly VarianteDaTerra[] = ['classica', 'profundidade'];

/** a lei da porta `?terra=`, no mesmo contrato de `lerPortaGas`. */
export function lerPortaTerra(bruto: string | null | undefined): VarianteDaTerra | null {
  return VARIANTES_DA_TERRA.find((v) => v === bruto) ?? null;
}

/**
 * A porta `?nuvens=` da nuvem com volume da Terra funda: `volume` liga,
 * `planas` desliga, ausente ou lixo é `null` (vale o preset), no contrato
 * de `lerPortaLadrilhos`.
 */
export function lerPortaNuvens(bruto: string | null | undefined): boolean | null {
  return bruto === 'volume' ? true : bruto === 'planas' ? false : null;
}

/**
 * A porta `?ar=` (AR 6, P2b) do ar de Bruneton tabelado, só na Terra funda:
 * `tabela` liga, `padrao` desliga, ausente ou lixo é `null` (vale o preset).
 */
export function lerPortaAr(bruto: string | null | undefined): boolean | null {
  return bruto === 'tabela' ? true : bruto === 'padrao' ? false : null;
}

/**
 * A porta `?ladrilhos=` dos ladrilhos da Terra funda: `1` liga, `0` desliga,
 * ausente ou lixo é `null` (vale o preset), no contrato de `lerPortaTerra`.
 */
export function lerPortaLadrilhos(bruto: string | null | undefined): boolean | null {
  return bruto === '1' ? true : bruto === '0' ? false : null;
}

/**
 * A ESCOLHA À MÃO de uma opção ligada/desligada do preset (os ladrilhos, a
 * nuvem com volume, o ar tabelado) a partir do valor pedido no menu: igual
 * ao preset vivo é `null` (volta a seguir o preset, e a chave sai da URL),
 * para que a recarga reproduza o que a tela mostra.
 */
export function escolhaAMao(ativo: boolean, doPreset: boolean): boolean | null {
  return ativo === doPreset ? null : ativo;
}

/**
 * A porta de bancada `?alturas=/caminho`: a pasta dos ladrilhos de altura da
 * Terra (com o `indice.json`), enquanto a casa da pirâmide não é decidida;
 * a MESMA regra lê a pasta da nuvem fina (`?nuvensFinas=`).
 * Só caminho do próprio site (começa com uma barra só); o resto é `null`.
 * Não é `?relevo=`, que já é o real × realçado.
 */
export function lerPortaAlturas(bruto: string | null | undefined): string | null {
  return bruto && /^\/(?!\/)[\w\-./]*$/.test(bruto) ? bruto.replace(/\/+$/, '') : null;
}

/**
 * O RELEVO DA TERRA (item 232, decisão do dono 08/10) — `real` desenha as
 * alturas medidas; `realcado` as multiplica por {@link FATOR_DO_RELEVO_REALCADO}
 * na luz das encostas e na sombra das montanhas, só na Terra e só na
 * variante `profundidade`. É MODO DECLARADO, como a luz assistida: a ficha
 * da Terra e o selo dizem que está ligado. Não é do preset — `real` é o
 * padrão em todo tier, e a porta `?relevo=` (ou a gaveta) o troca ao vivo.
 */
export type RelevoDaTerra = 'real' | 'realcado';

/** o fator do realçado — o número que o shader, a ficha e o selo leem */
export const FATOR_DO_RELEVO_REALCADO = 3;

const RELEVOS_DA_TERRA: readonly RelevoDaTerra[] = ['real', 'realcado'];

/** a lei da porta `?relevo=`, no contrato de `lerPortaLente`: o inválido cai no `real` */
export function lerPortaRelevo(bruto: string | null | undefined): RelevoDaTerra {
  return RELEVOS_DA_TERRA.find((v) => v === bruto) ?? 'real';
}

/** o fator das alturas desenhadas: 1 no `real` */
export function fatorDoRelevo(relevo: RelevoDaTerra): number {
  return relevo === 'realcado' ? FATOR_DO_RELEVO_REALCADO : 1;
}

/**
 * OS TRÊS DEGRAUS DA ESCALA DE RESOLUÇÃO (item 145) — o terceiro
 * controle da gaveta Avançado, em fração da densidade NATIVA da tela.
 * 100% é o `devicePixelRatio` do monitor (2,0 num Retina), 50% é metade
 * dele — um quarto dos pixels, que é a alavanca mais grossa do quadro.
 *
 * É FRAÇÃO DA TELA e não o teto do preset de propósito: "50%" tem o
 * mesmo significado em qualquer monitor, enquanto `pixelRatio: 1.0`
 * significa nitidez cheia num monitor comum e metade num Retina.
 */
export const ESCALAS_DE_RESOLUCAO = [0.5, 0.75, 1] as const;

/** a lei da porta `?escala=`: um dos três degraus, ou `null` */
export function lerPortaEscala(bruto: string | null | undefined): number | null {
  const v = Number(bruto);
  return ESCALAS_DE_RESOLUCAO.find((f) => f === v) ?? null;
}

/**
 * a lei da porta `?profundidade=`: desde 21/11/2026 a profundidade
 * invertida do three é o PADRÃO (`core/profundidade.ts`,
 * PLAN-PROFUNDIDADE.md, palavra do dono: "Sim, vire o padrão"); só a
 * palavra `comum` volta ao buffer de sempre, que fica como reserva até
 * provar-se inútil. Qualquer outra coisa (`invertida` dos links antigos,
 * ausente, lixo) é o padrão.
 */
export function lerPortaProfundidade(bruto: string | null | undefined): boolean {
  return bruto !== 'comum';
}

export interface QualityPreset {
  pixelRatio: number;
  nebulosa: NivelDaNebulosa;
  grain: number;
  /** a variante do gás volumétrico do preset (item 145b) — `null` não
   *  existe aqui: todo preset aponta uma, e a gaveta é quem sobrepõe com
   *  `null` (o do preset). */
  gas: GasVolumetrico;
  /** a fração de partículas da galáxia do preset (item 149) — mesma
   *  regra do gás: todo preset aponta uma, `null` é só da gaveta. */
  particulas: ParticulasDaGalaxia;
  /** a poeira perto de casa do preset (pedido do dono, 27/09) — mesma
   *  regra do gás: todo preset aponta uma, `null` é só da gaveta. Os
   *  três apontam `hoje` por ora — o objetivo desta rodada é comparar,
   *  não escolher um padrão por tier. */
  poeira: TipoDePoeira;
  /** a variante da Terra de perto (rodada das nuvens, 07/10) — mesma
   *  regra do gás: todo preset aponta uma, `null` é só da porta. */
  terra: VarianteDaTerra;
  /** os ladrilhos da Terra baixados da rede (Ajustes · Terra de perto) —
   *  `null` é só da porta `?ladrilhos=` e do menu. Só desenham na Terra
   *  `profundidade`. */
  ladrilhos: boolean;
  /** a nuvem com volume e o ar tabelado da Terra (Ajustes · Nuvens e
   *  Atmosfera da Terra) — mesma regra dos ladrilhos: `null` é só da porta
   *  (`?nuvens=`, `?ar=`) e do menu. Só desenham na Terra `profundidade`. */
  nuvensComVolume: boolean;
  arTabelado: boolean;
  /** a lente de cinema do visitante neste tier (Atlas e voo livre; no filme
   *  manda a da cena) — mesma regra do gás: todo preset aponta uma, `null`
   *  é só da porta `?lente=` e da fileira de Ajustes. */
  lente: ModoDaLente;
  /** o primeiro degrau da cadeia da galáxia neste tier (12/11/2026) —
   *  mesma regra do gás: `null` é só da porta `?galaxia=` e de Ajustes */
  galaxia: CaminhoDaGalaxia;
}

// grain agora é DISPLAY-space (film pass pós-tonemap): 0.055 era
// calibrado para o espaço linear onde o ACES o esmagava — em display
// vira granulado de vídeo; cinema real fica em ~1% de swing.
//
// GÁS (item 145b): cinema aponta `fino` (mais nitidez, é o tier caro);
// alta e performance apontam `macio` (mais barato — os dois tiers que já
// abrem mão de passos/escala do raymarch). Decisão do dono (05/09,
// PLAN.md) — as três variantes ficam como opção de detalhe gráfico, e
// esta é a distribuição inicial; a gaveta Avançado sobrepõe à mão.
//
// PARTÍCULAS (item 149): cinema e performance apontam `todas` — cinema
// porque é o tier caro, e performance porque ele já cortou a alocação na
// origem (`populationScale` 0,28 — 28% do que cinema gera); cortar de
// novo ao vivo empobreceria a mesma galáxia duas vezes. Alta é o meio de
// campo e aponta `metade`. Medido em tela real, t=150 dentro do disco,
// 2560×1266: 72 ms com todas as partículas, 14 ms escondendo-as
// (`?nopts=1`) — a fração é a alavanca nova.
// TERRA (rodada das nuvens, 07/10): cinema e alta apontam `profundidade`,
// performance fica na `classica` — distribuição PROVISÓRIA, até a
// medição de quadro e o olho do dono decidirem.
// LADRILHOS (06/12): só cinema os liga sozinho — são baixados da rede; alta
// e performance abrem sem eles, e a escolha à mão sempre vence.
// NUVENS COM VOLUME E AR TABELADO (decisão do dono, 08/12): no mesmo molde
// dos ladrilhos — só cinema os liga sozinho, e a escolha à mão sempre vence.
// LENTE (lente padrão por tier, 13/10): cinema e alta abrem na `hollywood`;
// performance abre sem lente (`nenhuma`), a imagem de sempre. `?lente=` e
// a fileira de Ajustes sempre vencem.
// GALÁXIA (12/11/2026, a nova virou padrão): cinema e alta tentam o motor
// WebGPU; performance (o telefone) vai às partículas no WebGL com teto
// próprio — WebGPU em telefone não está provado. Medido em `PLAN-GALAXIA.md` (hoje só no git: `git show 49df9c52:PLAN-GALAXIA.md`).
// EXPORTADO (redesenho do painel de Ajustes): o painel precisa mostrar
// qual valor da gaveta o preset RESOLVE, para marcar o segmento efetivo
// quando o controle está em "do preset" — sem isso ele lê `null` e não
// tem como dizer "média" quando o preset é `alta`.
export const PRESETS: Record<QualityLevel, QualityPreset> = {
  cinema: {
    pixelRatio: 2.0,
    nebulosa: 'alta',
    grain: 0.012,
    gas: 'fino',
    particulas: 'todas',
    poeira: 'hoje',
    terra: 'profundidade',
    ladrilhos: true,
    nuvensComVolume: true,
    arTabelado: true,
    lente: 'hollywood',
    galaxia: 'webgpu',
  },
  alta: {
    pixelRatio: 1.5,
    nebulosa: 'media',
    grain: 0.01,
    gas: 'macio',
    particulas: 'metade',
    poeira: 'hoje',
    terra: 'profundidade',
    ladrilhos: false,
    nuvensComVolume: false,
    arTabelado: false,
    lente: 'hollywood',
    galaxia: 'webgpu',
  },
  performance: {
    pixelRatio: 1.0,
    nebulosa: 'baixa',
    grain: 0.008,
    gas: 'macio',
    particulas: 'todas',
    poeira: 'hoje',
    terra: 'classica',
    ladrilhos: false,
    nuvensComVolume: false,
    arTabelado: false,
    lente: 'nenhuma',
    galaxia: 'particulas',
  },
};

/**
 * O TIER SEM `?q=` — uma constante, e a constante é CINEMA (Ajustes D
 * do NORTE, a régua do dono: *detecção nunca decide; medição sugere; o
 * visitante escolhe*).
 *
 * LÁPIDE DE `defaultQualityForDevice` E DE `tierQueRodou`. Até 20/08 o
 * tier inicial saía de três palpites em cascata — a URL, depois o
 * veredito MEDIDO na visita passada (storage), depois a detecção por
 * touch/tela, e um rebaixamento extra quando o renderer se nomeava
 * software. Os três decidiam ALOCAÇÃO (4,02 M partículas em cinema, o
 * tier do Sol) pelas costas do visitante, e o pior deles era o
 * storage: um `alta` medido ontem sobrepunha o clique em Cinema de
 * hoje. Nenhum deles sobrevive à letra D — o que o aparelho aguenta
 * deixou de ser palpite de boot e virou MEDIÇÃO viva, que SUGERE (o
 * painel diz) e só APLICA no Auto. Desde 31/12/2026 o Auto é o de quem
 * chega sem `?q=` (escolha dele): o mundo nasce aqui, em cinema, e só desce
 * onde o aparelho não aguenta (`autoAplica`).
 */
export const TIER_DE_PRODUTO: QualityLevel = 'cinema';

/**
 * A ESCOLHA do seletor — os três tiers mais o `auto`, que NÃO é tier:
 * é a política de quem aceita a sugestão da medição. O mundo é sempre
 * um dos três; `auto` só diz quem escolhe qual.
 */
export type EscolhaDeQualidade = QualityLevel | 'auto';

/**
 * A LEI DA PORTA `?q=`, num lugar só — o precedente é `lerPortaTom`, e
 * a lição é a mesma do `?tone=constructor`: comparação por literal,
 * nunca `in` nem `includes` sobre coisa herdada. `null` = "não pediram
 * nada de válido", e quem chama conhece o padrão (`TIER_DE_PRODUTO`).
 */
export function lerPortaQualidade(
  bruto: string | null | undefined
): EscolhaDeQualidade | null {
  return (['cinema', 'alta', 'performance', 'auto'] as const).find((v) => v === bruto)
    ?? null;
}

/** quanto tempo de quadro entra em cada amostra da medição */
const JANELA_DA_MEDIDA_S = 2.5;

/** o passo que o INTEGRADOR aceita — depois de um engasgo a animação
 *  anda `GRAMPO_DO_PASSO_S` e não salta o buraco inteiro. Exportado
 *  porque é a régua de quem mede o filme em QUADROS e não em parede
 *  (o Director o republica em `grampoDoPasso`, para o harness). */
export const GRAMPO_DO_PASSO_S = 0.05;

/**
 * O MEDIDOR DE QUADROS — puro, para ser julgado sem GPU.
 *
 * SÃO DUAS GRANDEZAS, e confundi-las era o item 68. O integrador quer o
 * passo DOMADO (`GRAMPO_DO_PASSO_S`, senão a animação salta o engasgo);
 * o medidor quer o RELÓGIO DE PAREDE. Enquanto a janela somava o `dt`
 * grampeado, `quadros ÷ tempo` tinha um CHÃO de 1 ÷ 0,05 = 20 q/s que
 * nenhuma máquina lenta atravessava: medidos nesta bancada 60 quadros
 * em 4,00 s reais — 15,0 q/s — e o painel dizia 20,3.
 *
 * O que a correção NÃO mexe: as decisões do Auto. Acima de 20 q/s
 * nenhum quadro grampeia e os dois tempos são o MESMO número; abaixo,
 * os limiares de `QUEDA` (42 e 34) já estavam ambos acima do chão, e
 * uma medida mais baixa cai do mesmo lado deles. Quem mentia era o
 * MOSTRADOR — e mentiria também qualquer limiar futuro abaixo de 20.
 */
export class MedidorDeQuadros {
  private quadros = 0;
  private janelaS = 0;

  zerar() {
    this.quadros = 0;
    this.janelaS = 0;
  }

  /**
   * Um quadro. Devolve a amostra quando a janela fecha (e recomeça),
   * ou `null` enquanto ela ainda está enchendo.
   *
   * @param dtRealS o tempo REAL desde o quadro anterior — nunca o do tick
   */
  amostrar(
    dtRealS: number,
    janelaS = JANELA_DA_MEDIDA_S
  ): { fps: number; janelaS: number } | null {
    this.quadros++;
    this.janelaS += dtRealS;
    if (this.janelaS <= janelaS) return null;
    const amostra = { fps: this.quadros / this.janelaS, janelaS: this.janelaS };
    this.zerar();
    return amostra;
  }
}

/**
 * O QUE A MEDIÇÃO INDICA, puro. Abaixo do limiar do tier que está
 * rodando, a medida pede o degrau de baixo; no teto do monitor (e com a
 * espera cumprida), o de cima. Fora disso, o de agora — e "o de agora"
 * é o que faz o painel ficar calado quando não há nada a sugerir.
 *
 * OS LIMIARES SÃO OS DE SEMPRE (42 e 34): eram o gatilho do antigo
 * auto-quality, que aplicava sozinho. A letra D não os re-dosou — mudou
 * QUEM os obedece.
 */
const QUEDA: Record<QualityLevel, { abaixoDe: number; para: QualityLevel }> = {
  cinema: { abaixoDe: 42, para: 'alta' },
  alta: { abaixoDe: 34, para: 'performance' },
  // o degrau mais baixo não tem para onde cair
  performance: { abaixoDe: 0, para: 'performance' },
};
const SUBIDA: Record<QualityLevel, QualityLevel> = {
  performance: 'alta',
  alta: 'cinema',
  cinema: 'cinema',
};

export function tierMedido(
  atual: QualityLevel,
  quadrosPorSegundo: number,
  noTetoDoMonitor: boolean
): QualityLevel {
  if (quadrosPorSegundo < QUEDA[atual].abaixoDe) return QUEDA[atual].para;
  return noTetoDoMonitor ? SUBIDA[atual] : atual;
}

/**
 * O RECOMEÇO MAIS LEVE (19/11): a placa desistiu (contexto perdido) e o
 * "Tentar novamente" recomeça UM degrau abaixo do tier em uso, pela mesma
 * porta `?q=` do seletor — o `momento` é o `urlComMomento`, que já traz
 * filme e instante, e `play=1` só se o filme estava tocando (pausado, ele
 * volta pausado). O tier gravado é o de baixo mesmo vindo do
 * Auto: `?q=auto` nasce em cinema e cairia de novo. `null` = recarregar
 * igual (outra falha, ou já no degrau mais baixo).
 */
export function enderecoDoRecomeco(
  contextoPerdido: boolean,
  emUso: QualityLevel,
  momento: URL
): URL | null {
  const abaixo = QUEDA[emUso].para;
  if (!contextoPerdido || abaixo === emUso) return null;
  const url = new URL(momento);
  url.searchParams.set('q', abaixo);
  return url;
}

/** do mais barato ao mais caro — só o `applyQuality` precisa da ordem */
const ORDEM_DOS_TIERS: readonly QualityLevel[] = ['performance', 'alta', 'cinema'];
/** depois de CAIR, 15 s antes de a medição poder pedir para subir */
const ESPERA_APOS_QUEDA_S = 15;
/** depois de SUBIR, 10 s antes do próximo degrau */
const ESPERA_APOS_SUBIDA_S = 10;

/**
 * QUANDO O AUTO DESCE SOZINHO (31/12/2026, ele passou o Auto a ser o de quem
 * chega sem escolher): só onde o aparelho não aguenta — abaixo de 28 quadros/s
 * por quatro janelas seguidas (10 s). Os 42 e 34 de `QUEDA` seguem sendo a
 * SUGESTÃO do painel. 28 e não 30: o modo de economia do iPhone e do Chrome
 * prende o quadro em 30, e baixar a qualidade não o solta. As quatro janelas
 * deixam passar o engasgo de quem ainda está carregando.
 */
const NAO_AGUENTA_ABAIXO_DE = 28;
const JANELAS_PARA_DESCER = 4;

/** quantas janelas seguidas o aparelho não aguentou, contando esta */
export function janelasSemFolego(antes: number, quadrosPorSegundo: number): number {
  return quadrosPorSegundo < NAO_AGUENTA_ABAIXO_DE ? antes + 1 : 0;
}

/** o Auto aplica a sugestão desta medida? Subir, sempre; descer, só sem fôlego */
export function autoAplica(atual: QualityLevel, m: MedicaoDoQuadro): boolean {
  if (m.sugestao === atual) return false;
  const sobe = ORDEM_DOS_TIERS.indexOf(m.sugestao) > ORDEM_DOS_TIERS.indexOf(atual);
  return sobe || m.semFolego >= JANELAS_PARA_DESCER;
}

/**
 * A TRAVA DE VAI-E-VOLTA — pura, para ser julgada sem GPU. Uma queda pedida
 * pela MEDIÇÃO arma a trava, e com ela armada a medição não pede mais subida:
 * o visitante vê no máximo uma descida por degrau, nunca a imagem indo e
 * vindo. Quem a desarma é uma subida, que com a trava armada só pode ter
 * vindo do VISITANTE. Descer na mão não arma: é quem experimenta o painel.
 */
export class TravaDoVaivem {
  /** com a trava armada a medição não pede mais subida */
  travada = false;

  /** anota uma troca JÁ decidida */
  anotar(de: QualityLevel, para: QualityLevel, daMedicao: boolean) {
    const passo = ORDEM_DOS_TIERS.indexOf(para) - ORDEM_DOS_TIERS.indexOf(de);
    if (passo > 0) this.travada = false;
    else if (passo < 0 && daMedicao) this.travada = true;
  }
}

/** O que a última janela de medida viu, e o que ela indica. */
export interface MedicaoDoQuadro {
  /** média de quadros por segundo na janela */
  fps: number;
  /** o tier que ESTA medida indica — igual ao vivo quer dizer "nada a sugerir" */
  sugestao: QualityLevel;
  /** janelas seguidas em que o aparelho não aguentou (`janelasSemFolego`) */
  semFolego: number;
}

/**
 * O QUE O HUD PRECISA SABER DA QUALIDADE (Ajustes D). São três coisas
 * distintas e nenhuma deriva das outras: o que o visitante ESCOLHEU (um
 * tier ou `auto`), o tier que está VIVO (em Auto ele muda sem clique
 * nenhum), e o que a MEDIÇÃO indica agora (`null` = ainda medindo).
 * Quem publica é o Director — ele é o dono da política.
 */
export interface EstadoDaQualidade {
  escolha: EscolhaDeQualidade;
  tier: QualityLevel;
  medicao: MedicaoDoQuadro | null;
  /**
   * O MSAA ESCOLHIDO À MÃO na gaveta Avançado (item 145) — `null` = o do
   * preset. Ele viaja JUNTO da qualidade porque é o mesmo assunto na
   * tela: o painel desenha os dois um embaixo do outro, e é este campo
   * que faz `rotuloDaQualidade` dizer "Personalizado" em vez de fingir
   * que o preset ainda descreve o que a máquina está desenhando. Quem o
   * publica é o Director, lendo o Post — não há segunda cópia.
   */
  amostras: number | null;
  /**
   * A NEBULOSA escolhida à mão na mesma gaveta (item 145) — `null` = o
   * nível do preset. Quem a publica é o Director, que é onde o override
   * mora: é ele que aplica passos e escala do raymarch.
   */
  nebulosa: NivelDaNebulosa | null;
  /**
   * A ESCALA DE RESOLUÇÃO escolhida à mão (item 145) — fração do
   * `devicePixelRatio`, `null` = o teto do preset. O override mora no
   * Engine (`forcarEscala`), que é o dono da nitidez.
   */
  escala: number | null;
  /**
   * O GÁS VOLUMÉTRICO escolhido à mão (item 145b) — `null` = a variante
   * do preset. Quem o publica é o Director, que é onde o override mora
   * (`forcarGas`/`aplicarGas`, no mesmo molde de `forcarNebulosa`): é ele
   * que troca o material da `Nebula` ao vivo.
   */
  gas: GasVolumetrico | null;
  /**
   * A VARIANTE DA TERRA escolhida à mão (rodada das nuvens, 07/10) —
   * `null` = a variante do preset. Quem a publica é o Director, que é
   * onde o override mora (`forcarTerra`/`aplicarTerra`, no mesmo molde de
   * `forcarGas`): é ele que troca o material da Terra ao vivo.
   */
  terra: VarianteDaTerra | null;
  /**
   * O RELEVO DA TERRA escolhido na gaveta (item 232) — sem preset: `real`
   * é o padrão. Quem o publica é o Director (`definirRelevo`), que o
   * entrega à Terra ao vivo.
   */
  relevo: RelevoDaTerra;
  /**
   * OS LADRILHOS DA TERRA pedidos — a escolha à mão (`definirLadrilhos`) ou,
   * sem ela, a do preset (só cinema liga). O menu de dois estados mostra
   * este valor; o que a tela usa de fato, só na variante com profundidade,
   * o selo lê da Terra.
   */
  ladrilhos: boolean;
  /**
   * A NUVEM COM VOLUME E O AR TABELADO DA TERRA pedidos (`definirNuvensComVolume`,
   * `definirArTabelado`) — a escolha à mão ou, sem ela, a do preset (só
   * cinema liga); o que a tela usa de fato, só na variante com
   * profundidade, o selo lê da Terra.
   */
  nuvensComVolume: boolean;
  arTabelado: boolean;
  /**
   * A FRAÇÃO DE PARTÍCULAS DA GALÁXIA escolhida à mão (item 149) —
   * `null` = a do preset. Quem a publica é o Director, que é onde o
   * override mora (`forcarParticulas`/`aplicarParticulas`): é ele que
   * troca o `drawRange` da `Galaxy` ao vivo.
   */
  particulas: ParticulasDaGalaxia | null;
  /**
   * A POEIRA PERTO DE CASA escolhida à mão (pedido do dono, 27/09) —
   * `null` = a do preset ('hoje', por ora). Quem a publica é o
   * Director, que é onde o override mora (`forcarPoeira`/
   * `aplicarPoeira`, no mesmo molde de `forcarGas`): é ele que troca a
   * configuração viva de `definirPoeira`.
   */
  poeira: TipoDePoeira | null;
  /** a galáxia escolhida à mão (`null` = a cadeia do preset) */
  galaxia: CaminhoDaGalaxia | null;
  /** a galáxia que ESTÁ desenhando agora — depois das quedas da cadeia */
  galaxiaViva: CaminhoDaGalaxia;
  /** por que ela não é a pedida (`null` quando é) */
  galaxiaQueda: QuedaDaGalaxia | null;
  /** o laboratório da galáxia (13/11/2026): cada controle, `null` = padrão */
  laboratorio: Laboratorio;
  /** um mundo novo está sendo sorteado (galáxia ou sorteios trocados): o painel diz "aplicando…" */
  galaxiaReassando: boolean;
  /**
   * a lente que a entrada na Terra (`?entrada=terra`) pôs e que segue em cena
   * (`null`: a do visitante ou a do tier) — o painel a marca enquanto o
   * visitante não escolhe outra
   */
  lenteDaEntrada: ModoDaLente | null;
}

/**
 * Guarda mínima do near no domínio profundo: 1e-8 pc = 2,06e-3 UA ≈
 * 308 mil km (0,8× a distância Terra–Lua). Não é janela nem
 * calibração — é o anteparo contra `near = 0`, que a projeção não
 * suporta (a câmera pode parar na origem exata, onde o Sol está).
 * ONDE ELE MANDA, dito por extenso: a proporção `d·0,004` só fica
 * abaixo dele com a câmera a menos de 2,5e-6 pc = 0,52 UA do Sol —
 * dentro da órbita de Vênus. Acima disso quem governa é a proporção,
 * e é ela que abre o sistema solar.
 */
export const DEEP_NEAR_MIN_PC = 1e-8;

/**
 * NEAR PLANE, PIECEWISE PELO LIMIAR DO DOMÍNIO PROFUNDO (decisão D5 da
 * Onda 4). Puro e exportado para o oráculo: o gate desta fase é a
 * IGUALDADE BIT A BIT acima do limiar, e ela se prova sem GPU.
 *
 * ACIMA de `LIMIAR_SISTEMA_SOLAR_PC` a fórmula é a de sempre, verbatim, com os
 * três literais intocados — inclusive o piso de 0,001 pc (= 206,3 UA),
 * que é o que faz as 15 vistas antigas e o filme inteiro (piso
 * 0,0631506 pc) saírem sem um pixel de diferença:
 *   near cap 40 pc (era 500): no free-roam profundo o near de
 *   centenas de pc comia o campo estelar envolvente. far mínimo
 *   60 kpc: com 9 kpc, metade distante da faixa era clipada mesmo
 *   em casa. Quase tudo é aditivo sem depthWrite — a precisão de
 *   depth não é o gargalo aqui.
 *
 * ABAIXO do limiar o piso SAI: a 150 UA da câmera o near de 206 UA
 * clipava o sistema solar inteiro — era o obstáculo mais duro do
 * domínio de escala aninhado, e some com esta linha. Sobra a mesma
 * proporcionalidade de sempre (0,4% da distância), agora até o fim.
 *
 * O DEGRAU NA FRONTEIRA é declarado, não acidental: em 0,05 pc o near
 * cai de 0,001 para 0,0002 pc de uma vez (o piso deixa de valer).
 * Ninguém vê — e desde a Onda 6 a razão é CONTA, não premissa: a
 * antiga ("não há geometria entre 41 e 206 UA") morreu quando o palco
 * local pôs corpos resolvidos no domínio profundo. A conta: quem cruza
 * a fronteira está a 0,05 pc = 10.313 UA da âncora mais próxima, e
 * todo corpo do retrato orbita a ≤ 40 UA do Sol (Plutão, o mais
 * distante, a 35,4) — o corpo mais próximo possível fica a ≥ 10.273 UA
 * da câmera, 49 vezes além da faixa de 41–206 UA que o degrau
 * toca; o disco artístico do Sol (2.269 UA de raio) fica a ≥ 8.044 UA.
 * Pinada em `engine.test.ts`. O que o degrau custa é uma reconstrução
 * de matriz de projeção ao cruzar o limiar — a mesma que o guarda de
 * 5% do `updateClip` já dosa.
 *
 * O PALCO LOCAL (Onda 6, F0 — D1): com um corpo RESOLVIDO em quadro o
 * near passa a acompanhar a superfície mais próxima, com a MESMA
 * proporção de sempre (0,4% da distância) — o regime é o termo
 * proporcional, nunca o piso. O piso deixa de ser o do Sol
 * (`DEEP_NEAR_MIN_PC` = 308 mil km, absurdo ao lado de Fobos) e deriva
 * do RAIO do corpo: UM MILÉSIMO dele. Era METADE (a mesma ordem do
 * anteparo da origem, 0,44 raio solar) até o item 135 (02/09): metade
 * do raio só empata com a proporção a 125 raios da superfície, então
 * de 125 raios para dentro o "piso" era o REGIME — 30 mil km em
 * Saturno, e o anel, que se estende a 2,3 raios e passa rente à câmera,
 * saía cortado por uma linha reta ("como se batesse na lente", palavras
 * do dono). Um milésimo empata a 0,25 raio: dali para dentro a câmera
 * já está mais perto da superfície que a própria curvatura do corpo, e
 * o anteparo (60 km em Saturno, 6 km na Terra, 11 m em Fobos) só existe
 * contra `d_superfície ≤ 0` (câmera tocando ou dentro do corpo) — é
 * anteparo, nunca calibração. `dSuperficiePc`/`raioPc` NaN ou ausentes =
 * sem corpo em quadro, e o par (near, far) é BIT-IDÊNTICO ao vigente:
 * NaN reprova toda comparação e o ramo novo nem executa (pino de
 * neutralidade em `engine.test.ts` — é ele que sustenta o 18/18 da F0).
 */
/** o anteparo do near com corpo em quadro, em RAIOS do corpo (item 135) */
export const PISO_DO_NEAR_EM_RAIOS = 1e-3;

export function nearPlanePc(
  distFromSun: number,
  dSuperficiePc = Number.NaN,
  raioPc = Number.NaN
): number {
  const semCorpo =
    distFromSun >= LIMIAR_SISTEMA_SOLAR_PC
      ? THREE.MathUtils.clamp(distFromSun * 0.004, 0.001, 40)
      : Math.max(distFromSun * 0.004, DEEP_NEAR_MIN_PC);
  if (!(Number.isFinite(dSuperficiePc) && Number.isFinite(raioPc) && raioPc > 0)) {
    return semCorpo;
  }
  return Math.min(semCorpo, Math.max(dSuperficiePc * 0.004, raioPc * PISO_DO_NEAR_EM_RAIOS));
}

/**
 * FAR PLANE — inalterado pela Onda 4, e é de propósito: o que muda no
 * domínio profundo é o quão PERTO se enxerga, não o quão longe. Fica
 * como função só para o oráculo poder julgar o PAR (near, far) que o
 * `updateClip` entrega, que é o que o gate promete.
 *
 * ALÉM DE 200 kpc (as galáxias vizinhas, 12/11/2026) o teto de 400 kpc
 * cortaria a Via Láctea vista de Andrômeda (761 kpc): o far passa a ser o
 * DOBRO da distância. Até 200 kpc o `max` devolve o par de sempre, bit a
 * bit (2·d ≤ 400 kpc ≤ o grampo). Quem mora além do far (as vizinhas
 * vistas daqui) é puxado para dentro dele pelo próprio desenho.
 */
export function farPlanePc(distFromSun: number): number {
  return Math.max(THREE.MathUtils.clamp(distFromSun * 12, 60000, 400000), distFromSun * 2);
}

/**
 * A MEDIDA DO RESIZE É VÁLIDA? (item 225) — 0×0 ACONTECE (o DOM que a
 * mede ainda sem layout, um iframe recolhido, uma janela minimizada), e
 * 0/0 no aspecto é NaN: a matriz de projeção NaN apaga a cena inteira,
 * deixando só o DOM por trás. `resize()` ignora a medida quando ela não
 * é válida — o aspecto anterior fica de pé até a próxima medida boa.
 */
export function medidaDeResizeValida(w: number, h: number): boolean {
  return w > 0 && h > 0;
}

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  quality: QualityLevel = 'cinema';

  private timer = new THREE.Timer();
  private raf = 0;
  /** o carimbo do quadro que corre, na régua de `performance.now()` */
  quadroEm = 0;
  private tickFns = new Set<(t: number, dt: number) => void>();
  private resizeFns = new Set<(w: number, h: number) => void>();
  private qualityFns = new Set<(quality: QualityLevel) => void>();
  private medidor = new MedidorDeQuadros();
  private medicaoFns = new Set<(m: MedicaoDoQuadro) => void>();
  private contextoPerdidoFns = new Set<() => void>();
  /**
   * A ÚLTIMA MEDIDA, ou `null` para "ainda medindo" — e ela volta a
   * `null` a cada troca de tier: a média do tier que saiu não diz nada
   * sobre o que entrou.
   */
  private medicaoAtual: MedicaoDoQuadro | null = null;
  /** a curva viva e a exposição pedida, na língua do ACES (ver `exposicaoNoRenderer`):
   *  o 1,02 da casa até o Director falar */
  private tom: ToneMapMode = TOM_PADRAO;
  private exposicaoPedida = 1.02;
  /** teto de refresh observado (proxy do monitor) — sob vsync a 60 Hz
   *  "avg > 72" nunca acontece; os limiares de subida são relativos */
  private peakAvg = 0;
  private upgradeCooldown = 0;
  private semFolego = 0;
  /** a trava anti-vai-e-volta do Auto (ver `TravaDoVaivem`) */
  private travaDoVaivem = new TravaDoVaivem();
  /** a media query armada no DPR vivo — trocar de monitor a dispara */
  private vigiaDeDpr: MediaQueryList | null = null;
  /**
   * A ESCALA DE RESOLUÇÃO ESCOLHIDA À MÃO (item 145) — `null` = quem
   * manda é o teto do preset. Nasce de `?escala=` (a URL vence no boot)
   * e passa a ser o controle vivo da gaveta Avançado, por `forcarEscala`.
   */
  private escalaForcada: number | null = lerPortaEscala(
    new URLSearchParams(window.location.search).get('escala')
  );

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      // AA NÃO SE LIGA AQUI, e não é escolha: esta flag governa só o
      // framebuffer do CANVAS, que neste app recebe um quad de tela cheia
      // e nada mais — a cena 3D é rasterizada no alvo do `EffectComposer`
      // (`core/post.ts`, `AMOSTRAS_DO_ALVO`), e é lá que o MSAA mora
      // desde 31/08. Ligá-la aqui é INERTE, e foi medido assim.
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      // O BUFFER DE PROFUNDIDADE DA TELA era memória paga e inútil
      // (item 21): TUDO renderiza dentro do composer (que tem os RTs
      // e o depth PRÓPRIOS) e o que chega ao canvas é o blit de um
      // quad — um fullscreen quad não testa profundidade. Medido na
      // época: ~22,9 MB de VRAM devolvidos numa tela retina.
      depth: false,
      // A PROFUNDIDADE INVERTIDA, padrão (`?profundidade=comum` volta ao
      // buffer de sempre). Onde a placa não tem
      // `EXT_clip_control` o three avisa no console e fica no buffer de
      // sempre: quem pergunta depois lê `capabilities.reversedDepthBuffer`,
      // nunca a URL.
      reversedDepthBuffer: lerPortaProfundidade(
        new URLSearchParams(window.location.search).get('profundidade')
      ),
    });
    this.setToneMapping(TOM_PADRAO);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.autoClear = true;

    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.001, 9000);
    prepararAInvertida(this.renderer, this.camera);
    this.camera.position.set(0.03, 0.015, 0.07);
    this.timer.connect(document);

    // ?q= tem de valer ANTES do init: o tier do Sol congela no construtor do
    // Director e a população da galáxia é decidida durante o init. Aplicado
    // só depois (App.tsx), performance ficava com as 2,7 M partículas e o Sol
    // em high — exatamente onde a economia é necessária.
    //
    // A PRECEDÊNCIA ENCOLHEU PARA DUAS LINHAS (Ajustes D): a URL, e o
    // tier de produto. `?q=auto` é POLÍTICA, não tier — o mundo nasce em
    // cinema como qualquer outro boot e quem o move depois é a medição,
    // pela via viva do `Director.setQuality`. Nada de storage, nada de
    // detecção: ver a lápide em `TIER_DE_PRODUTO`.
    const escolha = lerPortaQualidade(
      new URLSearchParams(window.location.search).get('q')
    );
    this.applyQuality(escolha && escolha !== 'auto' ? escolha : TIER_DE_PRODUTO, false);
    this.resize();
    window.addEventListener('resize', this.resize);
    canvas.addEventListener('webglcontextlost', this.aoPerderContexto);
    this.armarVigiaDeDpr();
  }

  /**
   * A PLACA DESISTIU. Sem este listener o sintoma medido era o pior de
   * todos: o canvas congela na última imagem, o HUD inteiro continua no
   * ar respondendo a clique, o console fica MUDO e nada na tela diz que
   * acabou — a sessão parece viva e não é.
   *
   * `preventDefault` porque é ele que tira o evento das mãos do browser;
   * e o laço para na hora, senão são 60 draws por segundo num contexto
   * que não existe mais.
   *
   * NÃO SE TENTA RESTAURAR, e isso é decisão medida, não preguiça: o que
   * se perde com o contexto não são só os objetos que o three refaz
   * sozinho — são os dois mapas assados na GPU, as lâminas do disco, o
   * `prime` do Sol e os alvos do pós. Refazê-los é a cadeia inteira do
   * boot (segundos de forno), e uma restauração pela metade devolveria
   * uma galáxia sem disco fingindo que está tudo bem. Recarregar é
   * honesto e é o que o véu pede.
   */
  private aoPerderContexto = (e: Event) => {
    e.preventDefault();
    this.parar();
    this.contextoPerdidoFns.forEach((f) => f());
  };

  /** avisa que o contexto WebGL morreu — quem escuta é o véu de erro */
  onContextoPerdido(fn: () => void) {
    this.contextoPerdidoFns.add(fn);
  }

  /**
   * PARA O LAÇO e nada mais — a cena, o renderer e os recursos ficam de
   * pé. Existe porque há duas mortes diferentes: a do `dispose()`, que
   * desmonta tudo, e a da falha em quadro (contexto perdido, exceção no
   * tick), em que o que se quer é só deixar de desenhar enquanto o véu
   * de erro conta o que aconteceu. Idempotente: `cancelAnimationFrame`
   * de um id já cancelado é no-op.
   */
  parar() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  get preset(): QualityPreset {
    return PRESETS[this.quality];
  }

  /**
   * Curva de tom. É GOSTO, não física: cada operador decide o que fazer com
   * o que passa de 1, e isso muda croma e faixa dinâmica. O ACES comprime e
   * dessatura os altos — bom para pele, discutível para uma galáxia, onde a
   * cor dos altos é justamente o dado. AgX preserva mais croma e escurece;
   * Neutral fica no meio; Linear não faz nada e estoura, mas serve para ver
   * o que a cena realmente produz antes de qualquer curva.
   *
   * Não precisa de traverse: a cena SÓ é renderizada dentro do composer, e
   * com render target amarrado o three compila os materiais com NoToneMapping
   * (o operador é do OutputPass, que recompila o próprio shader sozinho).
   * O traverse que havia aqui recompilava a cena inteira sem efeito visual —
   * é o hitch de compilação que o warm-up do director existe para evitar.
   */
  setToneMapping(mode: ToneMapMode) {
    this.tom = mode;
    this.renderer.toneMapping = TONE_MAPPINGS[mode];
    this.renderer.toneMappingExposure = exposicaoNoRenderer(mode, this.exposicaoPedida);
  }

  /** `v` na língua do ACES; o renderer recebe o casado da curva viva (`exposicaoNoRenderer`) */
  setExposure(v: number) {
    this.exposicaoPedida = v;
    this.renderer.toneMappingExposure = exposicaoNoRenderer(this.tom, v);
  }

  /**
   * Planos de corte dinâmicos — a cena vai de 0,01 pc a ~25.000 pc;
   * sem isso o depth buffer colapsaria num extremo ou no outro.
   * Desde a Onda 6 o `min()` aceita a superfície resolvida mais
   * próxima (o Director a lê do palco local): NaN/ausente = o par de
   * sempre, bit a bit — ver `nearPlanePc`.
   */
  updateClip(distFromSun: number, dSuperficiePc = Number.NaN, raioCorpoPc = Number.NaN) {
    const near = nearPlanePc(distFromSun, dSuperficiePc, raioCorpoPc);
    const far = farPlanePc(distFromSun);
    if (
      Math.abs(near - this.camera.near) / near > 0.05 ||
      Math.abs(far - this.camera.far) / far > 0.05
    ) {
      this.camera.near = near;
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * TROCA O INSTRUMENTO. A metade assada do tier é do Director
   * (`setQuality` → `reassarMundo`); daqui sai o pixel ratio, os passos
   * do raymarch e o grão.
   *
   * E RECOMEÇA A MEDIDA, que é a outra metade do contrato da letra D: a
   * média do tier que saiu não diz nada sobre o que entrou, então a
   * sugestão volta a "medindo" e a espera anti-vaivém é rearmada — 15 s
   * depois de uma QUEDA (não subir de volta em cima do mesmo engasgo) e
   * 10 s depois de uma SUBIDA. Os dois números são os do auto-quality
   * que morreu aqui; o que mudou é quem obedece a eles.
   *
   * E A TROCA É ANOTADA na `TravaDoVaivem`, que é o que impede o Auto de
   * balançar para sempre num aparelho parado na fronteira do limiar. A
   * espera sozinha nunca conseguiu: ela segura a subida e a queda vem na
   * janela seguinte. Quem PEDIU a troca (`daMedicao`) é o Director que diz: o
   * engine adivinhava pela sugestão, e a Alta escolhida na mão, com Alta também
   * sugerida, passava por queda da medição e prendia o Auto embaixo.
   */
  applyQuality(q: QualityLevel, daMedicao: boolean) {
    const antes = this.quality;
    this.quality = q;
    this.travaDoVaivem.anotar(antes, q, daMedicao);
    this.upgradeCooldown = ORDEM_DOS_TIERS.indexOf(q) < ORDEM_DOS_TIERS.indexOf(antes)
      ? ESPERA_APOS_QUEDA_S
      : ESPERA_APOS_SUBIDA_S;
    this.medicaoAtual = null;
    this.recomecarMedida();
    this.aplicarNitidez();
    this.qualityFns.forEach((fn) => fn(q));
  }

  /** o que a medição viu por último, ou `null` enquanto ela mede */
  get medicao(): MedicaoDoQuadro | null {
    return this.medicaoAtual;
  }

  /**
   * QUEM OUVE A MEDIÇÃO. O engine MEDE e avisa; ele não troca de tier
   * sozinho — essa fronteira é a letra D inteira. Quem decide o que
   * fazer com a sugestão é o Director, que é quem sabe assar um mundo.
   */
  onMedicao(fn: (m: MedicaoDoQuadro) => void) {
    this.medicaoFns.add(fn);
  }

  /**
   * A NITIDEZ DO QUADRO (item 6): o pixel ratio é o MENOR entre o teto
   * do tier e o DPR do monitor ATUAL — relido a cada aplicação, nunca
   * guardado. Chamada pelo `applyQuality` e pelo vigia de DPR: arrastar
   * a janela para outro monitor (ou mudar o zoom) reafia a cena sem
   * recarregar, como os rótulos já faziam. O resto do pipeline não
   * precisa saber: quem depende de resolução lê `getPixelRatio()` por
   * quadro — a invariância de resolução da casa.
   */
  private aplicarNitidez() {
    const dpr = window.devicePixelRatio || 1;
    // A ESCALA À MÃO (item 145) é FRAÇÃO DA TELA, não teto: 100% é o
    // DPR inteiro do monitor, então em Retina ela SOBE a nitidez acima
    // do que `performance` permite. Por isso não há `Math.min` neste
    // ramo — o visitante que pediu 100% pediu a tela toda.
    const pr =
      this.escalaForcada === null
        ? Math.min(dpr, this.preset.pixelRatio)
        : dpr * this.escalaForcada;
    this.renderer.setPixelRatio(pr);
    this.resize();
  }

  /** a escala de resolução escolhida à mão; `null` = a do preset */
  get escala(): number | null {
    return this.escalaForcada;
  }

  /**
   * A ESCALA DE RESOLUÇÃO, TROCADA AO VIVO (item 145) — o controle mais
   * grosso da gaveta Avançado: 50% desenha um quarto dos pixels.
   *
   * A reaplicação passa pelo MESMO `aplicarNitidez` do preset e do vigia
   * de DPR — é ele que chama `resize()`, e é o `resize` que refaz o alvo
   * do pós e o da nebulosa. Um `setPixelRatio` solto daqui deixaria a
   * cena desenhando numa densidade e o composer noutra.
   *
   * `null` devolve o teto do preset, e o Auto volta a poder mexer nele.
   */
  forcarEscala(fator: number | null) {
    this.escalaForcada = fator;
    this.aplicarNitidez();
  }

  /**
   * O VIGIA DE DPR — uma media query armada no valor VIVO; ela dispara
   * exatamente quando `devicePixelRatio` deixa de ser o que era (troca
   * de monitor, zoom do navegador), e aí a nitidez é reaplicada e o
   * vigia re-armado no valor novo. `once` porque a query velha vira
   * mentira no instante em que dispara. Não passa por `applyQuality`:
   * trocar de tela não é opinião sobre tier nem desliga o auto-quality.
   */
  private armarVigiaDeDpr() {
    if (typeof window.matchMedia !== 'function') return;
    this.vigiaDeDpr = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`
    );
    this.vigiaDeDpr.addEventListener('change', this.aoMudarDpr, { once: true });
  }

  private aoMudarDpr = () => {
    this.aplicarNitidez();
    this.armarVigiaDeDpr();
  };

  onTick(fn: (t: number, dt: number) => void) {
    this.tickFns.add(fn);
  }

  onResize(fn: (w: number, h: number) => void) {
    this.resizeFns.add(fn);
  }

  onQuality(fn: (quality: QualityLevel) => void) {
    this.qualityFns.add(fn);
  }

  private resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!medidaDeResizeValida(w, h)) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.resizeFns.forEach((f) => f(w, h));
  };

  /** a medida do Auto recomeça do zero (o laço que andou sem desenhar, `Director.suspenderDesenho`) */
  recomecarMedida() {
    this.medidor.zerar();
    this.semFolego = 0;
  }

  start() {
    this.timer.reset();
    const loop = (timestamp: number) => {
      this.raf = requestAnimationFrame(loop);
      this.timer.update(timestamp);
      this.quadroEm = timestamp;
      // DUAS grandezas do mesmo quadro (item 68): o real, que o medidor
      // conta, e o grampeado, que o integrador anda.
      const dtReal = this.timer.getDelta();
      const dt = Math.min(dtReal, GRAMPO_DO_PASSO_S);
      const t = this.timer.getElapsed();

      // A MEDIÇÃO (Ajustes D). Ela roda SEMPRE — inclusive com o
      // seletor no manual —, porque a régua do dono é "medição sugere":
      // uma sugestão que só existisse depois de o visitante já ter
      // escolhido Auto não sugeriria nada a ninguém. O que ela nunca faz
      // é trocar de tier: daqui sai um aviso, não uma decisão.
      const amostra = this.medidor.amostrar(dtReal, JANELA_DA_MEDIDA_S);
      if (amostra) {
        const avg = amostra.fps;
        this.peakAvg = Math.max(this.peakAvg, avg);
        this.upgradeCooldown = Math.max(0, this.upgradeCooldown - amostra.janelaS);
        // subir pede limiar RELATIVO ao teto de refresh observado (94%)
        // + a espera anti-vaivém — limiares absolutos (>72 fps) eram
        // inatingíveis sob vsync a 60 Hz. E a TRAVA, que é o que faz o
        // Auto parar de balançar depois de a primeira volta se fechar.
        const noTeto =
          this.peakAvg > 20
          && avg > this.peakAvg * 0.94
          && this.upgradeCooldown <= 0
          && !this.travaDoVaivem.travada;
        const sugestao = tierMedido(this.quality, avg, noTeto);
        const antes = this.medicaoAtual;
        this.semFolego = janelasSemFolego(this.semFolego, avg);
        this.medicaoAtual = { fps: avg, sugestao, semFolego: this.semFolego };
        // AVISA QUANDO A SUGESTÃO MUDA (inclusive a primeira, que sai do
        // "medindo") OU QUANDO O NÚMERO ANDOU DE VERDADE. O critério do
        // número entrou no item 145: o mostrador virou a RÉGUA da gaveta
        // Avançado — o dono troca a suavização de bordas e compara os
        // quadros/s ali mesmo —, e sem ele o painel ficava preso no
        // valor de ANTES da troca até a sugestão mudar (medido a
        // 2560×1500: 21 quadros/s no rótulo com a cena já a 25).
        // Movimento pequeno segue calado, que era a razão original do
        // freio: o número balança sozinho de janela a janela, e um
        // evento a cada 2,5 s para dizer o mesmo é re-render do HUD à
        // toa. 5% é maior que esse balanço (a 60 quadros/s presos no
        // vsync a variação medida fica abaixo de 1%). Sem fôlego, avisa a
        // cada janela: o Auto conta as seguidas e espera um momento calmo.
        if (!antes || this.semFolego > 0 || sugestao !== antes.sugestao || Math.abs(avg - antes.fps) > antes.fps * 0.05) {
          this.medicaoFns.forEach((fn) => fn(this.medicaoAtual!));
        }
      }

      this.tickFns.forEach((f) => f(t, dt));
    };
    this.raf = requestAnimationFrame(loop);
  }

  dispose() {
    this.parar();
    window.removeEventListener('resize', this.resize);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.aoPerderContexto
    );
    this.vigiaDeDpr?.removeEventListener('change', this.aoMudarDpr);
    this.timer.dispose();
    this.renderer.dispose();
  }
}
