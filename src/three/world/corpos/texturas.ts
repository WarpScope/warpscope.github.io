// ============================================================
// O PIPELINE DE TEXTURAS de todos os corpos resolvidos.
//
// O manifest, o alvo de pixels por tier e canal (a dose de VRAM), a
// escolha de variante, a política de recarga — e,
// desde 22/08, A CARGA EM SI. Morava em terra.ts; serve a Terra, Lua,
// rochosos e gigantes.
//
// POR QUE A CARGA MUDOU DE CASA. Os quatro corpos tinham cada um o SEU
// `iniciarCarga` quase igual — 71/54/58/65 linhas de EXTENSÃO (Terra, Lua,
// rochoso, gigante), medidas no método inteiro em `12b2394^`; a mensagem
// daquele commit conta as mesmas quatro em LINHAS DE CÓDIGO (58/45/51/62),
// que é outra unidade e não outra medida — e as diferenças entre eles não
// eram desenho, eram os três furos que quatro cópias sempre acabam tendo:
//
//  (a) a Terra pedia os cinco canais com `Promise.all`, que REJEITA no
//      primeiro canal que cai: os outros quatro terminavam para lugar
//      nenhum, e o catch não descartava nada — até 12 imagens
//      abandonadas em três tentativas;
//  (b) Saturno publicava o `map` ANTES de buscar o `ring`, então uma
//      falha do anel voltava tudo a 'fria' e recarregava, deixando até
//      três mapas de superfície residentes (42,7 MiB cada em cinema) e
//      o planeta nunca aparecia;
//  (c) cada corpo buscava o SEU `texturas.json` — 33 pedidos do mesmo
//      arquivo de 3,44 MiB ao entrar no Atlas.
//
// A carga daqui é TRANSACIONAL: o manifest é buscado uma vez por
// buscador (`buscarManifestUmaVez`), os canais descem para um lote
// TEMPORÁRIO, e o lote inteiro é entregue ao corpo num passo só — ou
// nenhum canal é entregue e TODOS os que chegaram são descartados. O
// corpo continua dono do seu estado ('fria'/'buscando'/'pronta'/
// 'falhou'), do seu material e do seu `dispose`; o que ele delega é o
// caminho de rede e a transação.
//
// E A DESCARGA (item 115, bloco A da colheita do Eyes, 31/08). Até
// aqui a carga era uma via de mão única: uma vez baixada, a textura de
// um corpo ficava residente pela sessão inteira — o único `dispose()`
// de textura de corpo morava no teardown do Director. MEDIDO no
// passeio de oito corpos em cinema (`capturas/item115-passeio-memoria
// .mjs`): 54,1 MiB no boot, 1.082,9 MiB depois da visita, e 1.082,9
// MiB vinte segundos depois de sair — 100% do pico, porque não havia
// caminho de volta. Agora há três: quem SEGURA os texels
// (`Seguradores`), a CARÊNCIA de 15 s entre o último soltar e o
// `dispose` de verdade (`CARENCIA_DA_DESCARGA_S`), e o `soltar` do
// corpo, que apaga os uniforms antes de os texels voltarem para a GPU.
// ============================================================
import * as THREE from 'three';
import type { QualityLevel } from '../../core/engine';
import { CompactacaoNaPlaca, daParaCompactar } from './compactarNaPlaca';
import type { PedidoDeDecodificacao, RespostaDaDecodificacao } from './decodificadorEmWorker';

/**
 * RECARGAS além da primeira tentativa antes de o estado virar `'falhou'`
 * (auditoria item 6: um 404 transitório matava o globo a sessão inteira).
 * O precedente é o backoff CONTADO dos 3 `pointerlockerror` da Onda 5
 * (`ERROS_ATE_DESISTIR`, cameraRig.ts): 1 carga + 2 recargas = 3
 * tentativas, e só então o estado desiste — com um aviso único, porque
 * três falhas seguidas não são degradação projetada, são um defeito que
 * alguém precisa ler.
 */
export const RECARGAS_ATE_DESISTIR = 2;

/**
 * A ESPERA entre a desistência e a tentativa seguinte de quem continua
 * SEGURADO (a janela do filme, o visitante parado no corpo). Sem ela o
 * corpo só renascia se o segurador saísse e voltasse (item 225) — num
 * filme, nunca: a rede caía um instante e o planeta sumia até recarregar
 * a página. Uma tentativa por espera, calada. É a espera do primeiro
 * minuto de `novaTentativa`.
 */
export const ESPERA_DA_NOVA_TENTATIVA_S = 5;
/** o minuto, contado da PRIMEIRA falha da sequência, em que a espera fica em 5 s */
const MINUTO_DA_ESPERA_CURTA_S = 60;
/** o teto da espera que dobra depois do primeiro minuto */
const TETO_DA_ESPERA_S = 60;

/**
 * A POLÍTICA ÚNICA DE NOVA TENTATIVA (M9 + B7): a carga que desistiu, a
 * subida de resolução recusada e o perfil do anel. No primeiro minuto
 * contado DESDE A PRIMEIRA FALHA da sequência (a tentativa não o zera),
 * uma tentativa a cada `ESPERA_DA_NOVA_TENTATIVA_S`; depois a espera
 * dobra (10, 20, 40) até `TETO_DA_ESPERA_S`. Sem rede, nada; a rede que
 * VOLTA (a borda, vista no tick — sem ouvinte para o `dispose` lembrar)
 * tenta na hora. O 404 segue a mesma espera. Pura: quem chama guarda os
 * instantes e lê a rede (`semRede`).
 */
export function novaTentativa(
  agoraS: number,
  primeiraFalhaS: number,
  ultimaFalhaS: number,
  esperaAnteriorS: number,
  semRedeAgora: boolean,
  estavaSemRede: boolean
): { tentarAgora: boolean; esperaS: number } {
  const esperaS =
    ultimaFalhaS - primeiraFalhaS < MINUTO_DA_ESPERA_CURTA_S
      ? ESPERA_DA_NOVA_TENTATIVA_S
      : Math.min(TETO_DA_ESPERA_S, 2 * esperaAnteriorS);
  if (semRedeAgora) return { tentarAgora: false, esperaS };
  return { tentarAgora: estavaSemRede || agoraS - ultimaFalhaS >= esperaS, esperaS };
}

/**
 * O navegador diz que está SEM REDE. Só o `false` é confiável (o `true`
 * mente atrás de um roteador sem internet), e a leitura é guardada: o
 * vitest roda em Node, sem `navigator` (ou sem `onLine`).
 */
export function semRede(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * Os INSTANTES de uma sequência de falhas, para `novaTentativa` — cada
 * lugar que tenta de novo guarda o seu. `vence` é chamado a cada tick em
 * falha; a falha que chega depois de uma tentativa é marcada no primeiro
 * tick seguinte. `zerar` quando a sequência acaba (deu certo, descarregou,
 * um segurador voltou).
 */
export class RelogioDaNovaTentativa {
  private primeiraFalhaS: number | null = null;
  private ultimaFalhaS: number | null = null;
  private esperaS = ESPERA_DA_NOVA_TENTATIVA_S;
  private estavaSemRede = false;

  /** true = tentar agora */
  vence(tS: number): boolean {
    this.anotar(tS);
    const semRedeAgora = semRede();
    const r = novaTentativa(
      tS,
      this.primeiraFalhaS ?? tS,
      this.ultimaFalhaS ?? tS,
      this.esperaS,
      semRedeAgora,
      this.estavaSemRede
    );
    if (semRedeAgora) this.estavaSemRede = true;
    if (!r.tentarAgora) return false;
    this.estavaSemRede = false;
    this.esperaS = r.esperaS;
    this.ultimaFalhaS = null;
    return true;
  }

  /** Marca a falha que ainda não tem instante (as duas linhas que o `vence` já fazia). */
  anotar(tS: number): void {
    this.primeiraFalhaS ??= tS;
    this.ultimaFalhaS ??= tS;
  }

  /** A janela do primeiro minuto recomeça; o intervalo desde a última tentativa e a falta de rede ficam. */
  recomecarJanela(): void {
    this.primeiraFalhaS = null;
    this.esperaS = ESPERA_DA_NOVA_TENTATIVA_S;
  }

  zerar(): void {
    this.primeiraFalhaS = null;
    this.ultimaFalhaS = null;
    this.esperaS = ESPERA_DA_NOVA_TENTATIVA_S;
    this.estavaSemRede = false;
  }
}

/**
 * O filtro ANISOTRÓPICO de todo mapa de corpo (o teto do three é o da
 * GPU). A amostra segura no polo (`GLSL_AMOSTRA_EQUIRETANGULAR`) encolhe o
 * gradiente em u até a razão caber neste número — os dois andam juntos.
 */
export const ANISOTROPIA_DOS_MAPAS = 4;

/**
 * DE ONDE VEIO ESTA IMAGEM — os quatro campos que `texturas.json` guarda por
 * entrada desde a Onda 6, e que até 22/08 não tinham leitor nenhum: o
 * manifesto os escrevia e o app os ignorava. A ficha do objeto (item 74) é o
 * primeiro consumidor, na seção "a imagem".
 */
export interface OrigemDaTextura {
  fonte: TextoBilingue | null;
  url: string | null;
  licenca: TextoBilingue;
  atribuicao: TextoBilingue | null;
}

/**
 * UMA FRASE DO MANIFESTO NAS DUAS LÍNGUAS (item 130/F4). Elas são texto de
 * TELA — a ficha as imprime na seção "a imagem" —, e o app fala pt-BR e
 * inglês desde a F1. O pt-BR é a CHAVE da tradução no gerador e o PISO na
 * leitura: manifesto antigo, sem `en`, ainda monta a ficha em português em
 * vez de quebrar.
 */
export interface TextoBilingue {
  pt: string;
  en?: string;
}

/**
 * Uma entrada do manifest de texturas (public/data/atlas/texturas.json).
 *
 * SÃO DOIS LEITORES E NÃO UM, e é por isso que a interface deixou de
 * declarar só os quatro campos da carga: o PIPELINE usa `corpo`, `canal`,
 * `arquivo` e `larguraPx` para escolher a variante e baixá-la; a FICHA usa
 * `origem`, `proveniencia` e `nota` para dizer ao visitante de onde a foto
 * veio, sob que licença, e qual é o defeito medido dela. O tipo é a forma do
 * ARQUIVO, e agora ele a declara inteira até onde alguém a lê.
 */
export interface EntradaDeTextura {
  corpo: string;
  canal: string;
  arquivo: string;
  larguraPx: number;
  /** o tamanho do arquivo (a capa da chegada estima o que falta descer) */
  bytes?: number;
  origem?: OrigemDaTextura;
  /** o vocabulário do selo, mais o `nao-resolvida` da política do dono */
  proveniencia?: 'medido' | 'derivado' | 'nao-resolvida';
  /**
   * O DEFEITO MEDIDO, quando a bancada achou um — Ceres inventado pela
   * fonte, as emendas de Titã, as 68 linhas de Europa, Vênus sem luz
   * visível. A frase nasce em `docs/reference/ASSETS.md` (§ A CONFISSÃO NA
   * TELA), o gerador a lê de lá, e AUSÊNCIA quer dizer "a bancada não achou
   * defeito" — nunca "ninguém olhou".
   */
  nota?: TextoBilingue;
  /**
   * O SELO DO QUE A NOTA CONFESSA — o tier mais fraco dela, da coluna
   * `selo` da mesma tabela do ASSETS.md. Vem sempre junto da `nota`.
   */
  seloDaNota?: 'medido' | 'derivado' | 'inventado';
  /** As partes do selo, quando o canal é misto (ver `PartesDoSelo`). */
  partes?: PartesDoSelo;
}

/**
 * AS PARTES DO SELO MISTO (16/10/2026): a porcentagem da ÁREA em cada tier
 * presente, da mesma coluna `selo` do ASSETS.md (`medido 21 · derivado 41 ·
 * inventado 38`); soma 100 (±1), e o `seloDaNota` continua sendo o mais
 * fraco delas. Ausente quando o canal é de um tier só.
 */
export type PartesDoSelo = Partial<
  Record<NonNullable<EntradaDeTextura['seloDaNota']>, number>
>;

/**
 * A CONFISSÃO DA FORMA de um corpo: a frase bilíngue de sempre — quem lê só
 * `pt`/`en` continua lendo — com o selo ao lado, no mesmo nome e vocabulário
 * da imagem, da coluna `selo` da tabela "a forma" do ASSETS.md. Opcional só
 * para o manifesto anterior ao selo.
 */
export interface FormaConfessada extends TextoBilingue {
  seloDaNota?: EntradaDeTextura['seloDaNota'];
  partes?: PartesDoSelo;
}

export interface ManifestDeTexturas {
  entradas: EntradaDeTextura[];
  /**
   * A FORMA, por corpo (item 20; tabela "a forma" do ASSETS.md): os que têm
   * malha irregular publicada e são desenhados como elipsoide de
   * `BODY_AXES`, e as luas esculpidas por código. Fica no topo e não na
   * entrada porque a forma é do corpo, não de um mapa — as esculpidas não
   * têm textura nenhuma onde pendurar a confissão.
   */
  formas?: Record<string, FormaConfessada>;
}

/** Teto de cinema para os canais de APOIO (tudo que não é `map`) —
 *  a dose de VRAM; a conta mora no doc de `alvoDePixels`. */
export const ALVO_DE_APOIO_CINEMA = 4096;

/**
 * Os canais que o olho LÊ como assunto, e por isso ficam com o 8k de
 * cinema. O `map` sempre foi um. O `ring` de Saturno entrou por escrito
 * em 22/08 e saiu no item 137: o anel lê o perfil medido
 * (`PERFIL_DO_ANEL`), não textura, então o canal não tem mais dono.
 */
const CANAIS_DE_ASSUNTO = new Set(['map']);

/**
 * O ALVO de pixels por tier E POR CANAL — a política do dono (D4/decisão
 * 2) com a DOSE DE VRAM da auditoria: cinema usa a MELHOR variante que o
 * aparelho aguenta (`maxTextureSize` da sonda da Onda 1) SÓ no canal
 * `map`, que é o que o olho lê; os canais de apoio (clouds/night/normal/
 * roughness) tetam em 4k. Alta 2k, performance 1k, em todos os canais.
 *
 * A CONTA (RGBA8 + mipmaps 4/3). As nossas texturas são EQUIRET 2:1,
 * não quadradas — a conta antiga (w×w) era 2× alta. Map cinema
 * 8192×4096 = 179 MB; 4 apoios 4096×2048 = 179 MB; um corpo Terra =
 * 0,36 GB com mip. A lição N-9 do doador (tela branca por 3,9 GB)
 * continua válida: a dose existe para não empilhar 8k em todo canal.
 * A 795 px de disco os apoios em 4k já estão acima de 2 texels/pixel.
 * A regra mora AQUI, por canal, e vale para qualquer corpo futuro:
 * um corpo de poucos canais (a Lua: `map` + o `normal` do item 140)
 * mantém o 8k no `map` de graça.
 *
 * Sem sonda legível o teto é 2k — errar para baixo é barato, estourar o
 * limite do driver é tela preta.
 *
 * `assunto` (07/10): o corpo pode declarar um canal de apoio como
 * assunto do olho no PEDIDO (`CanalPedido.assunto`) — as nuvens da Terra
 * na variante `profundidade`, que o relevo e a sombra põem em primeiro
 * plano, e (item 232, 08/10) a normal dela, o relevo medido de 8192. Em
 * cinema ele sobe ao 8k como o `map`; nos outros tiers nada muda. A dose
 * dessa Terra em cinema: três canais de 8k (map, clouds, normal) = 537 MB
 * e quatro de 4k (night, roughness, os dois horizontes) = 179 MB, ~0,72 GB
 * com mip; a `classica` fica nos 0,36 GB de cima.
 */
export function alvoDePixels(
  tier: QualityLevel,
  canal: string,
  maxTextureSize?: number,
  assunto = false
): number {
  const teto =
    typeof maxTextureSize === 'number' && Number.isFinite(maxTextureSize) && maxTextureSize > 0
      ? maxTextureSize
      : 2048;
  const alvo =
    tier === 'cinema'
      ? assunto || CANAIS_DE_ASSUNTO.has(canal)
        ? 8192
        : ALVO_DE_APOIO_CINEMA
      : tier === 'alta'
        ? 2048
        : 1024;
  return Math.min(alvo, teto);
}

/**
 * A variante de um canal de um CORPO para um alvo: a MAIOR largura ≤
 * alvo e, na mesma largura, o `.webp`. O `.png`/`.jpg` gêmeo de um webp
 * fica no manifest e no repositório, mas não é publicado
 * (`vite.config.ts`; decisão de 04/12: o app exige WebGL2, e todo
 * navegador com WebGL2 lê webp) — só sai daqui o `.jpg` que não tem
 * webp. Sem candidata (canal ausente, alvo abaixo do menor degrau)
 * devolve null e o chamador decide. `corpo` entrou na F2b (a Lua é o
 * segundo consumidor); a escada é a mesma para todos.
 */
export function escolherVariante(
  entradas: readonly EntradaDeTextura[],
  corpo: string,
  canal: string,
  alvoPx: number
): EntradaDeTextura | null {
  let melhor: EntradaDeTextura | null = null;
  for (const e of entradas) {
    if (e.corpo !== corpo || e.canal !== canal) continue;
    if (!(e.larguraPx <= alvoPx)) continue;
    if (
      !melhor ||
      e.larguraPx > melhor.larguraPx ||
      (e.larguraPx === melhor.larguraPx && e.arquivo.endsWith('.webp'))
    ) {
      melhor = e;
    }
  }
  return melhor;
}

// ------------------------------------------------------------
// O DEGRAU DA TELA — a imagem igual, com menos bytes (peso de rede,
// 18/10/2026)
// ------------------------------------------------------------
//
// MEDIDO (`capturas/peso/rede.md`): o gate de 4 px arma pelo TAMANHO, não
// pelo quadro, e o tier mandava cada corpo armado baixar a variante cheia.
// Em Saturno de perto 11,7 dos 11,8 MB de textura eram de Dione, fora do
// quadro; na Terra de perto, 18,5 eram da Lua, um disco de ~15 px.
//
// A REGRA É DE IMAGEM IGUAL, e por isso tem só dois degraus. As variantes
// menores do manifesto NÃO são o mip da cheia (`capturas/peso/rede-v2.md`:
// a `map_4096` da Lua contra a cheia reduzida 2× difere até 51 níveis —
// outro filtro, outra compressão), então um degrau intermediário para um
// corpo VISÍVEL muda a imagem em qualquer tamanho onde o disco se lê. O
// corpo no quadro com mais de `LIMIAR_DA_IMAGEM_PX` de diâmetro pede o teto
// do tier, como antes; fora do quadro, ou menor que isso, o PISO da escada.
// Destino declarado (o foco do Atlas, o roteiro do filme) pede o teto
// sempre: a viagem até ele não pode chegar borrada. Mas a PRIMEIRA carga de
// qualquer corpo é o piso, e o teto sobe pela troca logo depois
// (`TexturasDoCorpo.aoTick`). O teto do tier continua mandando por cima de
// tudo (`alvoDePixels`).

/** O menor degrau da escada do manifesto: todo canal tem variante ≤ 1024. */
export const PISO_DA_TELA_PX = 1024;

/**
 * T: o diâmetro aparente (px) abaixo do qual o piso desenha a MESMA imagem
 * que o teto (A/B: média |Δ| < 0,5/255, máximo ≤ 3/255). MEDIDO na
 * varredura de tamanho (`capturas/peso/rede-v3.md`, piso × teto, o corpo
 * sozinho no centro): Jano passa até 16 px (máx 2); Terra e Lua passam até
 * 8 px e falham a 10 (máx 9 e 4); Dione, sem ponto que a cubra, passa a
 * 4 px e já falha a 5 (máx 5). T fica nos 4 px do gate: todo disco armado
 * no quadro pede o teto, e o piso é só de quem está fora dele.
 */
export const LIMIAR_DA_IMAGEM_PX = 4;

/**
 * A MARGEM sobre T: o teto é pedido quando o disco passa de T / MARGEM, para
 * o lote chegar antes de o corpo cruzar T na aproximação.
 */
export const MARGEM_DO_LIMIAR = 2;

/**
 * A margem do cone da tela: corpo até este ângulo além da borda já conta
 * como no quadro — girar a câmera não revela um corpo no piso.
 */
export const MARGEM_DO_QUADRO_RAD = 0.15;

/**
 * O TETO DO TELEFONE (a dose de memória do aparelho): nenhum canal acima de
 * 4096 num telefone. Um 8192×4096 com mip são 179 MB de VRAM por canal, e a
 * Terra cinema empilhava três; o telefone em retrato (780 px de largura no
 * pr 2 do cinema) enquadra o disco pela largura, e 4096 já dá ~1 texel por
 * pixel no centro dele. MUDA A IMAGEM (Terra de perto no telefone: média
 * 0,65/255, máximo 42) — é escolha do dono, separada da regra da imagem
 * igual.
 */
export const TETO_DO_TELEFONE_PX = 4096;

/**
 * O aparelho é um telefone? Ponteiro grosso E tela estreita — a mesma régua
 * de 760 px do HUD (`LARGURA_DO_CELULAR_PX`), lida na tela e não na janela,
 * porque o teto é do aparelho e congela no boot. Tablet fica com o teto do
 * computador.
 */
export function ehTelefone(larguraDoCelularPx: number): boolean {
  try {
    return (
      window.matchMedia('(pointer: coarse)').matches &&
      Math.min(window.screen.width, window.screen.height) <= larguraDoCelularPx
    );
  } catch {
    return false;
  }
}

/** O teto de textura DO APARELHO: a sonda do GPU, e no telefone a dose. */
export function tetoDoAparelho(
  sondaPx: number | undefined,
  telefone: boolean
): number | undefined {
  if (!telefone) return sondaPx;
  return Math.min(sondaPx ?? TETO_DO_TELEFONE_PX, TETO_DO_TELEFONE_PX);
}

/**
 * O que a tela informa ao corpo para ele pedir o degrau. Os campos da mira
 * são opcionais: sem eles o corpo conta como no quadro (o pedido vira só o
 * tamanho) e sem `destinoDoAtlas` ele não é destino.
 */
export interface MiraDaTela {
  /** o eixo da câmera, unitário (o Director escreve a cada quadro) */
  direcaoDaCamera?: THREE.Vector3;
  /** meia diagonal do quadro, em radianos (`meioConeDaTela`) */
  meioConeDaTelaRad?: number;
  /** o Atlas está focado NESTE corpo — não na lua dele, não no pai */
  destinoDoAtlas?: boolean;
  /** o destino do Atlas é um ponto do ANEL deste corpo (15/11): o assado
   *  dos pedaços corre em fatias largas até o fim (`gigante.ts`) */
  anelNoDestino?: boolean;
  /**
   * o corpo é do SISTEMA do foco do Atlas (`corpoNaVizinhancaDoAtlas`) e a
   * rede pode adiantá-lo: armado, ele pede o teto na última vez da fila
   */
  vizinhoDoAtlas?: boolean;
}

/** A meia diagonal do quadro (o cone que o circunscreve), em radianos. */
export function meioConeDaTela(fovDeg: number, aspecto: number): number {
  const meiaAltura = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  return Math.atan(meiaAltura * Math.hypot(1, aspecto));
}

/**
 * O DIÂMETRO que a tela pede deste corpo AGORA (`diametroPx`, a régua do
 * gate): infinito = o teto (destino declarado, ou câmera dentro do raio);
 * 0 = o piso (fora do quadro, ou sem posição). `raioPc` é o MAIOR semieixo.
 */
export function diametroPedidoPelaTela(
  diametroPx: number,
  raioPc: number,
  centroPc: THREE.Vector3,
  q: MiraDaTela & { camPosPc: THREE.Vector3; pedidoDoRoteiro: boolean }
): number {
  if (q.pedidoDoRoteiro || q.destinoDoAtlas) return Number.POSITIVE_INFINITY;
  const dPc = q.camPosPc.distanceTo(centroPc);
  if (!Number.isFinite(dPc)) return 0;
  if (dPc <= raioPc) return Number.POSITIVE_INFINITY;
  return noConeDaTela(raioPc, centroPc, q) ? diametroPx : 0;
}

/**
 * O LIMBO do corpo alcança o cone da tela (a meia diagonal mais a margem)?
 * Sem a mira o corpo conta como no quadro; sem posição, como fora. É a
 * régua única de "está na tela": o degrau da textura acima e a cortina de
 * abertura do filme (`aCaminho`, em `director/palco.ts`).
 */
export function noConeDaTela(
  raioPc: number,
  centroPc: THREE.Vector3,
  q: MiraDaTela & { camPosPc: THREE.Vector3 }
): boolean {
  const dPc = q.camPosPc.distanceTo(centroPc);
  if (!Number.isFinite(dPc)) return false;
  if (dPc <= raioPc) return true;
  const eixo = q.direcaoDaCamera;
  if (!eixo || q.meioConeDaTelaRad === undefined) return true;
  const cos =
    (eixo.x * (centroPc.x - q.camPosPc.x) +
      eixo.y * (centroPc.y - q.camPosPc.y) +
      eixo.z * (centroPc.z - q.camPosPc.z)) /
    dPc;
  const foraDoEixo = Math.acos(Math.min(1, Math.max(-1, cos))) - Math.asin(raioPc / dPc);
  return !(foraDoEixo > q.meioConeDaTelaRad + MARGEM_DO_QUADRO_RAD);
}


// ------------------------------------------------------------
// A CARGA — uma só, para os quatro corpos
// ------------------------------------------------------------

/** O estado da textura de um corpo. Um enum, quatro moradores, e desde
 *  o item 59 um único leitor — `TexturasDoCorpo`, aqui dentro. */
type EstadoDasTexturas = 'fria' | 'buscando' | 'pronta' | 'falhou';

export type BuscadorDeManifest = (
  url: string,
  sinal?: AbortSignal
) => Promise<ManifestDeTexturas>;
/**
 * O carregador de UMA imagem. O `sinal` é a peça 3 do bloco A: pedido
 * que perdeu o dono no meio do caminho para de descer. `aoChegar` é
 * chamado a cada pedaço de bytes que desce — o relógio da casa
 * (`PRAZO_SEM_BYTES_S`); quem não o chama conta só a imagem que pousa.
 * `aVez` (`VezDaImagem`) é esperada ENTRE os bytes e a decodificação:
 * os bytes comprimidos descem em paralelo, os pixels decodificados
 * nascem um de cada vez. Quem não a chama (o carregador de teste) entrega
 * a textura pronta, e a vez é pedida logo depois, antes de configurar.
 */
export type CarregadorDeTextura = (
  url: string,
  sinal?: AbortSignal,
  aoChegar?: () => void,
  aVez?: (aoAndar?: () => void) => Promise<void>,
  /** à frente dos tetos na rede: a primeira imagem de um corpo que o filme já vai mostrar */
  urgente?: boolean
) => Promise<THREE.Texture>;

/**
 * O DESCARTE DE UMA TEXTURA DE CORPO — as DUAS metades, e a segunda é a
 * que quase todo projeto three.js esquece (mergulho 09, §1.5, o
 * `ThreeJsHelper.destroyTexture` deles).
 *
 * `dispose()` devolve a textura da GPU. O `ImageBitmap` que a
 * alimentou é memória do lado da CPU, num objeto que o GC não coleta
 * sozinho enquanto não for fechado — e desde a peça 2 do bloco A TODA
 * textura de corpo nasce de um bitmap. Fechar antes de `dispose()` é
 * seguro: o three já subiu os texels no `needsUpdate` do primeiro
 * quadro em que o material desenhou.
 *
 * A guarda de `typeof` existe porque a suíte roda em Node, onde
 * `ImageBitmap` não é global — e a alternativa (`instanceof` cru)
 * estouraria em todo teste que descarta textura.
 */
export function descartarTextura(tex: THREE.Texture): void {
  const dado: unknown = tex.source?.data;
  if (typeof ImageBitmap !== 'undefined' && dado instanceof ImageBitmap) dado.close();
  tex.dispose();
}

/**
 * O que TODO corpo resolvido precisa saber para pedir os pixels dele —
 * o bloco que era copiado nas quatro `Opcoes*`, palavra por palavra.
 */
export interface OpcoesDeTextura {
  /**
   * O TIER, LIDO NA HORA DE ALOCAR — função, não valor. É a regra do
   * NORTE ("knob que decide alocação lê-se ANTES de quem aloca") escrita
   * ao pé da letra: a textura destes corpos é preguiçosa, então o número
   * que decide o alvo de pixels só faz sentido no instante em que ela é
   * pedida. Congelado no construtor (como era até os Ajustes C), trocar
   * de qualidade ao vivo não alcançava corpo nenhum; e reconstruí-los
   * para alcançar tirava o globo da tela por ~2 s enquanto a textura
   * nova vinha — medido, e é exatamente o véu que a letra C proíbe.
   * Desde o item 59 esta função é lida A CADA TICK por quem já está
   * carregado, e não só na primeira carga: é ela que o double-buffer de
   * `TexturasDoCorpo` compara com o `tierVivo` para decidir se há um
   * lote novo a buscar em segundo plano.
   */
  tier: () => QualityLevel;
  maxTextureSize?: number;
  /** BASE_URL do vite — o Director injeta; teste injeta ''. */
  base: string;
  /**
   * O sinal da SESSÃO (o `abortController` do Director), o mesmo para
   * todos os corpos: a desistência e o dispose cortam os pedidos
   * partilhados (o manifest, o perfil do anel). Nunca o de um lote — a
   * promessa partilhada não pode cair porque um corpo só desistiu.
   */
  sinal?: AbortSignal;
  /** o que falta para o filme mostrar o corpo (`PrazoDoFilme`), lido a cada tick; ausente ou null, não há prazo */
  prazo?: (corpo: string) => PrazoDoFilme | null;
  /** injeção de teste do fetch do manifest. */
  buscarManifest?: BuscadorDeManifest;
  /** injeção de teste do loader de imagem. */
  carregarTextura?: CarregadorDeTextura;
}

/**
 * O PRAZO DO FILME PARA UM CORPO (27/12): a câmera do filme é conhecida, então
 * o motor sabe quando o corpo entra em cena e quando sai. Em linha lenta é por
 * isto que a rede é repartida: quem aparece antes desce antes, e o teto que não
 * chega a tempo dá lugar ao maior degrau que chega.
 */
export interface PrazoDoFilme {
  /** segundos até o corpo entrar no quadro (0: já está nele) */
  faltaS: number;
  /** segundos até o piso já não bastar — o prazo do teto na fila; infinito, ele basta */
  tetoS: number;
  /** segundos até o corpo sair de cena; infinito com o filme parado, que não corre contra ninguém */
  fimS: number;
}

/** Um canal que o corpo quer, com o pouco que varia entre eles. */
export interface CanalPedido {
  /** o nome no manifest — 'map', 'night', 'clouds'… */
  canal: string;
  /**
   * COR (sRGB, o sampler decodifica para linear) ou DADO (linear cru).
   * `normal` e `roughness` da Terra são dado; todo o resto é cor.
   */
  cor: boolean;
  /**
   * Wrap em U: REPEAT fecha a emenda 0/360 do equiretangular sem risca
   * de mipmap. O anel de Saturno não é equiretangular — é uma placa
   * radial — e prende nas bordas.
   */
  repetirEmU: boolean;
  /**
   * O canal é ASSUNTO do olho neste corpo e sobe ao 8k de cinema como o
   * `map` (ver `alvoDePixels`). Lido a CADA carga, então o corpo pode
   * mudá-lo e a próxima carga obedece; ausente = apoio.
   */
  assunto?: boolean;
  /**
   * Quantos números por texel o shader lê de um mapa de DADO: só eles
   * ocupam a placa, com os mesmos valores. 1 = a rugosidade (R8); 2 = a
   * normal (RG8), que tira o z do x e do y (`GLSL_NORMAL_LIDA`) — só no
   * mapa grande: num corpo pequeno e escarpado (Hipérion) a média dos
   * níveis distantes perderia meio grau, para poupar 10 MiB.
   */
  numeros?: 1 | 2;
}

/** O canal comum: superfície equiretangular em cor. */
export const CANAL_MAP: CanalPedido = { canal: 'map', cor: true, repetirEmU: true };

/**
 * OS DOIS CANAIS DO RELEVO (item 134/S2) — DADO, nunca cor: a altura
 * desloca o vértice e a normal gira a luz. Em sRGB os dois sairiam
 * torcidos em silêncio, pelo mesmo motivo que o `normal` da Terra é
 * linear. Equiretangulares como as irmãs, então repetem em U.
 */
export const CANAL_ALTURA: CanalPedido = { canal: 'height', cor: false, repetirEmU: true };
export const CANAL_NORMAL: CanalPedido = { canal: 'normal', cor: false, repetirEmU: true, numeros: 2 };

/**
 * OS DOIS CANAIS DO HORIZONTE (PLAN-HIPERION, contrato do mapa de
 * horizonte) — DADO como a altura e a normal: cada texel guarda
 * sen(elevação do horizonte) em três azimutes por mapa (rgb, sem alfa),
 * `horizon` em 0°, 120°, 240° e `horizon2` em 60°, 180°, 300°. Não são assunto do
 * olho, então a dose de `alvoDePixels` os trata como os outros apoios.
 */
export const CANAL_HORIZONTE: CanalPedido = { canal: 'horizon', cor: false, repetirEmU: true };
export const CANAL_HORIZONTE2: CanalPedido = { canal: 'horizon2', cor: false, repetirEmU: true };

/**
 * QUEM SEGURA os texels de um corpo neste quadro (item 115, bloco A).
 *
 * Não é um flag de "pode descarregar": é a lista das razões REAIS pelas
 * quais a imagem precisa existir agora, e basta UMA para os bytes
 * ficarem. Quem solta não decide sozinho — só o último a soltar começa
 * a contar a carência. É a diferença entre uma contagem e um botão: com
 * um botão, a mão que solta o foco levaria junto a imagem que a TELA
 * ainda está desenhando.
 *
 *  - `tela`: o gate binário de 4 px está armado — o corpo ESTÁ (ou está
 *    prestes a estar) desenhando. É este segurador que torna a descarga
 *    segura POR CONSTRUÇÃO: `emQuadro` exige `armado` nos quatro
 *    corpos, então nenhuma textura é tirada de um corpo em quadro.
 *  - `foco`: o Atlas está focado neste corpo (ou na lua dele) — a dose
 *    antecipada de `director/preAquecimento.ts`. Solta no clique
 *    seguinte do visitante, e é EXATAMENTE esse caso que a carência
 *    protege: quem vai a Marte e volta à Terra em cinco segundos não
 *    paga rede nenhuma.
 *  - `filme`: a câmera do filme vê o corpo agora ou vai ver em seguida.
 *    Quem calcula é o motor, do caminho da câmera e dos pinos
 *    (`PalcoDoRoteiro`, apoiosDoRoteiro.ts); o `preload.corpos` do roteiro
 *    só adianta o pedido. É função só do tempo do filme, então vale igual
 *    tocando, saltando ou retomando no meio — e a descarga nunca alcança
 *    um corpo que o filme ainda vai mostrar. Até 19/11 o pedido ia até o
 *    fim do filme, e os vinte e dois corpos do filme solar ficavam todos
 *    residentes. (O filme que não dá palco ao motor segue assim: pedido
 *    até o fim.)
 */
export interface Seguradores {
  tela: boolean;
  foco: boolean;
  filme: boolean;
}

/**
 * A CARÊNCIA entre "o último soltou" e o `dispose()` de verdade — o
 * número literal do `ResourceManager` do NASA Eyes (mergulho 09, §1.5:
 * `unloadTimeout = setTimeout(_deleteEntry, 15e3)`).
 *
 * Não é folga arbitrária: é a peça que faz a ida e volta sair de graça.
 * Dentro dela o corpo continua INTEIRO — os texels na GPU, os uniforms
 * escritos, o estado 'pronta' —, e um segurador que volte é o
 * `clearTimeout` deles: o relógio simplesmente zera, sem tocar a rede.
 *
 * A conta corre no relógio de PAREDE do app (o `tS` do quadro, que é o
 * `Timer.getElapsed()` do Engine), e não na soma dos `dtS`: o `dtS` é
 * grampeado em `GRAMPO_DO_PASSO_S` e numa vista pesada a carência
 * esticaria sozinha. Aba escondida congela o relógio junto com o rAF —
 * e isso é o certo: sem quadro não há visitante indo a lugar nenhum.
 */
export const CARENCIA_DA_DESCARGA_S = 15;

const buscarPelaRede: BuscadorDeManifest = async (url, sinal) => {
  const r = await fetch(url, { signal: sinal });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json() as Promise<ManifestDeTexturas>;
};

/**
 * A CARGA DE UMA IMAGEM — `fetch` + `createImageBitmap`, e não mais o
 * `THREE.TextureLoader` (item 115, bloco A, peça 2).
 *
 * O `TextureLoader` monta um `<img>`, e `<img>` DECODIFICA NA THREAD
 * PRINCIPAL. Medido em 31/08 (`capturas/item115-thread-na-carga.mjs`,
 * 3 repetições, navegação nova por repetição): pousar na Terra em
 * cinema — cinco canais, o `map` 8192×4096 virando 134 MB de RGBA8 —
 * travava a thread por **1.308 ms** no pior bloqueio, TBT 1.413 ms.
 * `createImageBitmap` decodifica FORA da thread, que é a mesma escolha
 * de engenharia do Eyes (mergulho 09, §1.2).
 *
 * MAS A VIRADA NÃO ERA. Medido em 08/12 (`capturas/terra-hero-0212/
 * vol23-engasgos.json`): chamada da página, a decodificação com `flipY`
 * de um 8192×4096 prendia a linha principal 118–220 ms (sem `flipY`,
 * nada passava de 40 ms) — um quadro parado por imagem em toda chegada.
 * Por isso a MESMA chamada roda no trabalhador (`decodificar`, abaixo),
 * e o bitmap volta transferido: vão de 8–9 ms e o mesmo byte nas
 * 33,5 M amostras (`vol23-decodifica-prova.json`).
 *
 * AS TRÊS OPÇÕES NÃO SÃO ENFEITE, e duas existem para o pixel NÃO mudar:
 *
 *  - `imageOrientation: 'flipY'` COM `tex.flipY = false`. O three IGNORA
 *    `Texture.flipY` quando a fonte é um `ImageBitmap` (está escrito no
 *    docblock do `ImageBitmapLoader` dele), então o flip que o caminho
 *    do `<img>` fazia no UPLOAD passa a ser feito na DECODIFICAÇÃO. Sem
 *    isto todo globo da casa nasceria de cabeça para baixo — e o par é à
 *    prova dos dois comportamentos: o bitmap já vem virado, e o
 *    `UNPACK_FLIP_Y` desligado não o vira de novo se o navegador o
 *    respeitar.
 *  - `premultiplyAlpha: 'none'`: o `<img>` subia com
 *    `UNPACK_PREMULTIPLY_ALPHA_WEBGL` = `texture.premultiplyAlpha`, que
 *    é `false` por padrão. Mesma conta, do outro lado da fronteira.
 *  - `colorSpaceConversion: 'none'`: nenhum dos webp do atlas carrega
 *    perfil ICC (medido: 7 dos 174 arquivos têm perfil, e são os
 *    `.jpg`/`.png` do fallback, todos sRGB), então converter ou não dá o
 *    mesmo byte — e 'none' é o que protege `normal` e `roughness`, que
 *    são DADO e não cor.
 *
 * A prova de que o pixel não mudou é o `ab-identidade` nas 54 vistas.
 */
export const carregarPelaRede: CarregadorDeTextura = async (url, sinal, aoChegar, aVez, urgente) => {
  // atrás do som do filme (`pedacosDeSom.ts`); só o piso de quem já vai aparecer,
  // que é pequeno, passa à frente: o site atende por ordem de chegada, e 53 KB de
  // Júpiter esperavam 20 s atrás dos tetos dos outros
  const r = await fetch(url, { signal: sinal, priority: urgente ? 'auto' : 'low' });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const bytes = await contandoOsBytes(r, aoChegar).blob();
  // os bytes comprimidos são pequenos; o que pesa é o bitmap — e ele só
  // nasce na vez dele (`VezDaImagem`), quando o anterior já subiu à placa
  if (aVez) await aVez(aoChegar);
  const bitmap = await decodificar(bytes);
  // O CANCELAMENTO PODE CAIR DURANTE A DECODIFICAÇÃO, que é justamente o
  // trecho longo desta função: o bitmap já existe, é memória de CPU, e
  // ninguém mais vai buscá-lo para fechar. É o mesmo guard do
  // `t.isCanceled` deles (mergulho 09, §1.2).
  if (sinal?.aborted) {
    bitmap.close();
    throw new Error(`${url}: carga cancelada`);
  }
  const tex = new THREE.Texture(bitmap);
  tex.flipY = false;
  tex.needsUpdate = true;
  // OS PIXELS DECODIFICADOS SÓ SERVEM ATÉ SUBIREM À PLACA. O three chama
  // `onUpdate` logo depois do upload, e dali em diante o bitmap é uma
  // segunda cópia da imagem na memória do sistema: 128 MiB por mapa de
  // 8192×4096, perto de 1 GiB com a Terra e a Lua em cinema (medido em
  // 19/11, `capturas/queda-filme-solar-19-11/`). Ninguém o lê depois: o
  // tamanho do mapa é anotado em `userData` ao configurar o canal
  // (`carregarCanaisDoCorpo`), antes do upload, e textura de corpo nunca
  // sobe duas vezes (não há `needsUpdate` depois).
  tex.onUpdate = () => {
    bitmap.close();
    tex.onUpdate = null;
  };
  return tex;
};

const OPCOES_DO_BITMAP: ImageBitmapOptions = {
  imageOrientation: 'flipY',
  premultiplyAlpha: 'none',
  colorSpaceConversion: 'none',
};

/**
 * UM trabalhador para a casa, nascido na primeira imagem e vivo pela vida
 * da página: ocioso não segura nada (o bitmap sai transferido). A vez
 * (`VezDaImagem`) continua na página, então ele decodifica uma por vez.
 * `null` = caiu ou não nasceu: daí em diante, a linha principal.
 */
let trabalhador: Worker | null | undefined;
const pendentes = new Map<number, (bitmap: ImageBitmap | null) => void>();
let ultimoPedido = 0;

function oTrabalhador(): Worker | null {
  if (trabalhador !== undefined) return trabalhador;
  // sem Worker (a suíte em Node) não se decide nada: fica na linha
  if (typeof Worker === 'undefined') return null;
  try {
    trabalhador = new Worker(new URL('./decodificadorEmWorker.ts', import.meta.url), {
      type: 'module',
    });
  } catch {
    trabalhador = null;
    return null;
  }
  const w = trabalhador;
  w.onmessage = (e: MessageEvent<RespostaDaDecodificacao>) => {
    const entregar = pendentes.get(e.data.id);
    pendentes.delete(e.data.id);
    const bitmap = 'bitmap' in e.data ? e.data.bitmap : null;
    if (entregar) entregar(bitmap);
    else bitmap?.close(); // ninguém mais espera: nada de bitmap órfão
  };
  // o trabalhador que cai solta TODOS os que esperavam para a linha
  // principal, e a casa não tenta outro
  w.onerror = w.onmessageerror = () => {
    w.terminate();
    trabalhador = null;
    const soltos = [...pendentes.values()];
    pendentes.clear();
    for (const entregar of soltos) entregar(null);
  };
  return w;
}

/** o trabalhador de decodificação está vivo? Existe para o juiz de memória
 *  (scripts/visual/memoria.mjs), que desconta este, de propósito, dos workers. */
export function decodificadorVivo(): boolean {
  return trabalhador != null;
}

/** a decodificação no trabalhador; a linha principal quando ele não há, cai
 *  ou devolve erro para esta imagem (aí o erro de verdade sai daqui) */
function decodificar(bytes: Blob): Promise<ImageBitmap> {
  const naLinha = () => createImageBitmap(bytes, OPCOES_DO_BITMAP);
  const w = oTrabalhador();
  if (!w) return naLinha();
  const id = ++ultimoPedido;
  return new Promise<ImageBitmap | null>((entregar) => {
    pendentes.set(id, entregar);
    try {
      w.postMessage({ id, bytes, opcoes: OPCOES_DO_BITMAP } satisfies PedidoDeDecodificacao);
    } catch {
      pendentes.delete(id);
      entregar(null);
    }
  }).then((bitmap) => bitmap ?? naLinha());
}

/**
 * A RESPOSTA COM OS BYTES CONTADOS: cada pedaço que desce avisa
 * `aoChegar`, e os cabeçalhos também contam. Os bytes passam os mesmos,
 * na mesma ordem, e o tipo do blob sai dos mesmos cabeçalhos — o blob é
 * o mesmo, e o pixel também. O aborto do `fetch` derruba o corpo da
 * resposta, e o cano leva o erro até o `blob()`. Navegador sem
 * `TransformStream` recebe a resposta crua: sem contar, só o prazo do
 * destino parado vale, e a textura chega igual.
 */
export function contandoOsBytes(r: Response, aoChegar?: () => void): Response {
  if (!aoChegar || !r.body || typeof TransformStream === 'undefined') return r;
  aoChegar();
  const contar = new TransformStream<Uint8Array, Uint8Array>({
    transform(pedaco, saida) {
      aoChegar();
      saida.enqueue(pedaco);
    },
  });
  return new Response(r.body.pipeThrough(contar), { headers: r.headers });
}

/**
 * O manifest é UM arquivo de 3,44 MiB e treze corpos o pediam ao mesmo
 * tempo (33 pedidos medidos ao entrar no Atlas em cinema, um por corpo
 * e por recarga). A promessa em voo é reusada por (buscador, url).
 *
 * A chave é o BUSCADOR e não só a url porque o buscador é injetável: um
 * teste que dá o seu próprio `buscarManifest` tem o seu próprio cache, e
 * dois testes nunca leem o manifest um do outro. O buscador de rede é um
 * só (`buscarPelaRede`, módulo), então em produção o cache é global de
 * verdade. WeakMap: buscador que morre leva o cache dele junto.
 *
 * FALHA NÃO SE GUARDA. A recarga contada (`RECARGAS_ATE_DESISTIR`)
 * existe porque um 404 transitório não é sentença; guardar a promessa
 * rejeitada faria a segunda tentativa reler o mesmo erro sem tocar a
 * rede, e as três tentativas do contrato viravam uma.
 */
const manifestosEmVoo = new WeakMap<
  BuscadorDeManifest,
  Map<string, Promise<ManifestDeTexturas>>
>();

export function buscarManifestUmaVez(
  buscar: BuscadorDeManifest,
  url: string,
  /** o da SESSÃO (`OpcoesDeTextura.sinal`), nunca o de um lote */
  sinal?: AbortSignal
): Promise<ManifestDeTexturas> {
  let porUrl = manifestosEmVoo.get(buscar);
  if (!porUrl) {
    porUrl = new Map();
    manifestosEmVoo.set(buscar, porUrl);
  }
  const emVoo = porUrl.get(url);
  if (emVoo) return emVoo;
  const nova = buscar(url, sinal);
  porUrl.set(url, nova);
  // o `.catch` cria um RAMO — a promessa devolvida ao chamador continua
  // sendo `nova`, com o erro dele para tratar; o ramo só limpa o cache
  // (e, de quebra, tira a rejeição de "não tratada" caso ninguém a leia)
  void nova.catch(() => {
    if (porUrl.get(url) === nova) porUrl.delete(url);
  });
  return nova;
}

/** Quem sobe uma textura à placa fora do desenho — o renderer do three. */
export interface QuemSobe {
  initTexture(tex: THREE.Texture): void;
  /** com ele a imagem grande sobe em faixas (`VezDaImagem.aoQuadro`); sem ele, inteira */
  copyTextureToTexture?: THREE.WebGLRenderer['copyTextureToTexture'];
}

/**
 * OS TEXELS QUE SOBEM POR QUADRO. Um mapa de 8192×4096 inteiro custa 55 a
 * 88 ms de CPU no `texSubImage2D`, e a Terra tem quatro: eram as travadas do
 * filme aos 66 s e aos 240 s. Em faixas de 4 Mi texels (512 linhas dele) são
 * ~7 ms por quadro; até este tamanho a imagem sobe inteira, como sempre.
 */
const TEXELS_POR_QUADRO = 4 * 1024 * 1024;

/** o mesmo renderer, pelo que ele tiver para compilar (a suíte liga só o `initTexture`) */
type QuemCompila = QuemSobe &
  Partial<Pick<THREE.WebGLRenderer, 'compile' | 'getRenderTarget' | 'setRenderTarget' | 'properties'>>;

/**
 * O AQUECIMENTO DOS PROGRAMAS de um corpo: compila todos os materiais de
 * `objeto` nas threads do driver e resolve quando o desenho já não espera
 * por eles. Medido em 08/12 (perfil frio, D3D11): sem isto a Terra prendia a
 * tela 1 s no primeiro desenho, dentro do `getProgramInfoLog`.
 *
 * É o `compileAsync` do three com duas diferenças: a parte síncrona (o
 * `compile`, onde a chave do programa é lida) roda com um alvo HalfFloat
 * amarrado — o desenho real é dentro do composer, e sem alvo a chave sai
 * com a saída da tela e o primeiro quadro liga tudo de novo (a receita do
 * `aquecer` dos ladrilhos e do Director) —; e a espera NUNCA rejeita nem
 * fica pendurada: material descartado no meio (o `isReady` do three estoura
 * fora de qualquer try nesse caso) ou erro contam como prontos — o corpo
 * não pode ficar preso pelo aquecimento.
 *
 * `null` quando não há quem compile (a suíte, em Node): o chamador segue
 * síncrono, como antes.
 */
export function aquecerProgramas(
  quem: QuemSobe | null,
  objeto: THREE.Object3D | null
): Promise<void> | null {
  const r = quem as QuemCompila | null;
  if (!objeto || !r?.compile || !r.getRenderTarget || !r.setRenderTarget || !r.properties) {
    return null;
  }
  const propriedades = r.properties;
  const alvo = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const antes = r.getRenderTarget();
  let materiais: Set<THREE.Material>;
  r.setRenderTarget(alvo);
  try {
    materiais = r.compile(objeto, new THREE.PerspectiveCamera());
  } catch {
    return Promise.resolve();
  } finally {
    r.setRenderTarget(antes);
    alvo.dispose();
  }
  return new Promise((resolver) => {
    const olhar = () => {
      try {
        for (const m of materiais) {
          const p = (propriedades.get(m) as { currentProgram?: { isReady(): boolean } })
            .currentProgram;
          if (!p || p.isReady()) materiais.delete(m);
        }
      } catch {
        materiais.clear();
      }
      if (materiais.size === 0) resolver();
      else setTimeout(olhar, 10);
    };
    olhar();
  });
}

/** Um canal esperando a vez de decodificar. */
interface EsperaDaVez {
  conceder: () => void;
  aoAndar: (() => void) | undefined;
}

/**
 * A VEZ DA IMAGEM: o trecho PESADO de uma textura — decodificar,
 * configurar, subir à placa, fechar o bitmap — acontece UMA de cada vez,
 * na casa inteira.
 *
 * Por quê (medido em 19/11, `capturas/queda-filme-solar-19-11/`): com os
 * canais decodificados em paralelo e o lote inteiro subindo no quadro da
 * entrega, a Terra e a Lua em Cinema somavam ~900 MiB na placa, ~700 MiB
 * de bitmaps na página e as cópias de trânsito no MESMO instante — e num
 * PC com pouca memória reservável esse pico derrubava o contexto
 * (`GL_OUT_OF_MEMORY`). Aqui o pico é de UMA imagem: a próxima só
 * decodifica depois de a anterior ter subido e fechado o bitmap.
 *
 * Os `fetch` continuam em paralelo, sob a `FilaDeCargas` e as vezes dela:
 * a ordem da vez da imagem é a de chegada dos bytes.
 *
 * A SUBIDA é do Director: `aoQuadro`, uma vez por tick, sobe no máximo
 * UMA textura (`initTexture`) — a grande, uma faixa dela — e só com ela
 * inteira na placa o canal anda. Sem ninguém ligado
 * (`ligar`) a casa faz o de antes, bit a bit — é o caso da suíte, que roda
 * em Node sem renderer.
 *
 * Uma por carregador, como a fila (`vezDoCarregador`): em produção é uma
 * só; o teste que injeta o carregador dele tem a dele.
 */
export class VezDaImagem {
  private quemSobe: QuemSobe | null = null;
  /** alguém está com a vez (decodificando, configurando ou subindo) */
  private ocupada = false;
  private readonly esperando: EsperaDaVez[] = [];
  /** a textura de quem está com a vez, esperando o quadro para subir */
  private aSubir: THREE.Texture | null = null;
  private subiu: ((naPlaca: THREE.Texture) => void) | null = null;
  private caiu: ((erro: unknown) => void) | null = null;
  /** a subida em faixas de `aSubir`: o que já foi, e o que o three chamaria no fim */
  private emFaixas: { linha: number; portador: THREE.Texture; aoSubir: THREE.Texture['onUpdate'] } | null = null;
  /** a de `aSubir` quando ela é um mapa de cor e a placa lê BC7 (`compactarNaPlaca.ts`) */
  private compactacao: CompactacaoNaPlaca | null = null;

  /** há quem suba? Lido no início de cada lote. */
  get ligada(): boolean {
    return this.quemSobe !== null;
  }

  get temAVez(): boolean {
    return this.ocupada;
  }

  /** uma textura subiu no `aoQuadro` deste quadro (os ladrilhos cedem só a este quadro) */
  private subiuAgora = false;

  get subiuNesteQuadro(): boolean {
    return this.subiuAgora;
  }

  /** quem está ligado (null: ninguém) — o aquecimento dos programas usa o mesmo */
  get quem(): QuemSobe | null {
    return this.quemSobe;
  }

  ligar(quemSobe: QuemSobe): void {
    this.quemSobe = quemSobe;
  }

  /** só quem ligou desliga — dois Directors (Fast Refresh) não se desligam */
  desligar(quemSobe: QuemSobe): void {
    if (this.quemSobe === quemSobe) this.quemSobe = null;
  }

  /**
   * Espera a vez. O cancelamento tira o canal da fila na hora. `aoAndar`
   * é avisado a cada vez que a fila anda: um lote cujos bytes já chegaram
   * e que espera a decodificação dos outros não está mudo, e o prazo sem
   * bytes (`PRAZO_SEM_BYTES_S`) não pode tomá-lo por morto.
   */
  vez(sinal?: AbortSignal, aoAndar?: () => void): Promise<void> {
    if (sinal?.aborted) return Promise.reject(new Error('carga cancelada'));
    if (!this.ocupada) {
      this.ocupada = true;
      return Promise.resolve();
    }
    return new Promise((resolver, rejeitar) => {
      const espera: EsperaDaVez = { conceder: () => {}, aoAndar };
      const desistir = () => {
        const i = this.esperando.indexOf(espera);
        if (i >= 0) this.esperando.splice(i, 1);
        rejeitar(new Error('carga cancelada'));
      };
      espera.conceder = () => {
        sinal?.removeEventListener('abort', desistir);
        resolver();
      };
      this.esperando.push(espera);
      sinal?.addEventListener('abort', desistir, { once: true });
    });
  }

  /** quem estava com a vez terminou (subiu, caiu ou foi cancelado) */
  liberar(): void {
    const proxima = this.esperando.shift();
    if (!proxima) {
      this.ocupada = false;
      return;
    }
    proxima.aoAndar?.();
    for (const e of this.esperando) e.aoAndar?.();
    proxima.conceder();
  }

  /**
   * Pede a subida da textura de quem está com a vez; resolve no quadro em
   * que ela subiu. Cancelada antes, a textura sai do lugar NA HORA — quem
   * a descarta em seguida não pode deixá-la para o `initTexture` recriar
   * na placa a partir de um bitmap fechado.
   *
   * Devolve a textura que ficou na placa: a própria, ou a compactada que
   * tomou o lugar dela.
   */
  subir(tex: THREE.Texture, sinal?: AbortSignal): Promise<THREE.Texture> {
    if (sinal?.aborted) return Promise.reject(new Error('carga cancelada'));
    return new Promise((resolver, rejeitar) => {
      const desistir = () => {
        if (this.aSubir === tex) {
          this.aSubir = null;
          this.emFaixas = null;
          this.largarACompactacao();
          this.subiu = null;
          this.caiu = null;
        }
        rejeitar(new Error('carga cancelada'));
      };
      sinal?.addEventListener('abort', desistir, { once: true });
      this.aSubir = tex;
      this.subiu = (naPlaca) => {
        sinal?.removeEventListener('abort', desistir);
        resolver(naPlaca);
      };
      this.caiu = (erro) => {
        sinal?.removeEventListener('abort', desistir);
        rejeitar(erro);
      };
    });
  }

  /**
   * O QUADRO DO DIRECTOR: no máximo UMA textura sobe. O three chama o
   * `onUpdate` da textura no fim do upload, e é ali que o bitmap fecha
   * (`carregarPelaRede`). Um upload que estoura derruba o lote como
   * qualquer falha, em vez de prender a vez para sempre.
   *
   * `inteira`: atrás da cortina não há movimento a proteger, e as faixas só
   * atrasariam a entrada (medido: 0,2 a 0,6 s).
   */
  aoQuadro(inteira = false): void {
    const tex = this.aSubir;
    const quemSobe = this.quemSobe;
    this.subiuAgora = tex !== null && quemSobe !== null;
    if (!tex || !quemSobe) return;
    const subiu = this.subiu;
    const caiu = this.caiu;
    let acabou = true;
    let falha: { erro: unknown } | null = null;
    try {
      acabou = this.subirFaixa(tex, quemSobe, inteira);
    } catch (erro) {
      falha = { erro };
    }
    if (!acabou) return;
    let naPlaca = tex;
    if (this.compactacao) {
      if (falha) this.compactacao.destino.dispose();
      else naPlaca = this.compactacao.destino;
      this.compactacao.soltar();
      this.compactacao = null;
    }
    this.aSubir = null;
    this.emFaixas = null;
    this.subiu = null;
    this.caiu = null;
    if (falha) caiu?.(falha.erro);
    else subiu?.(naPlaca);
  }

  private largarACompactacao(): void {
    this.compactacao?.destino.dispose();
    this.compactacao?.soltar();
    this.compactacao = null;
  }

  /**
   * Sobe a textura, ou a próxima faixa dela; `true` com ela inteira na placa.
   * A primeira passada só reserva a memória (`dataReady = false`); as seguintes
   * copiam `TEXELS_POR_QUADRO` do bitmap, e a última refaz os mipmaps e chama
   * o `onUpdate` guardado (o que fecha o bitmap).
   */
  private subirFaixa(tex: THREE.Texture, quemSobe: QuemSobe, semFaixas: boolean): boolean {
    const img = tex.image as { width: number; height: number } | null;
    const copiar = quemSobe.copyTextureToTexture;
    const cabe = !img || !(img.width * img.height > TEXELS_POR_QUADRO);
    if (!cabe && !this.emFaixas && (this.compactacao || daParaCompactar(quemSobe, tex))) {
      this.compactacao ??= new CompactacaoNaPlaca(
        quemSobe as THREE.WebGLRenderer,
        tex,
        TEXELS_POR_QUADRO / img!.width,
        (malha) => aquecerProgramas(quemSobe, malha)
      );
      if (!this.compactacao.passo(semFaixas)) return false;
      if (!daParaCompactar(quemSobe, tex)) {
        // a placa recusou: o mapa recomeça pelo caminho de baixo
        this.largarACompactacao();
        return false;
      }
      // a original nunca foi à placa: o `onUpdate` dela fecha o bitmap
      tex.onUpdate?.(tex);
      return true;
    }
    if (cabe || !copiar || (semFaixas && !this.emFaixas)) {
      quemSobe.initTexture(tex);
      return true;
    }
    if (!this.emFaixas) {
      this.emFaixas = { linha: 0, portador: new THREE.Texture(img), aoSubir: tex.onUpdate };
      tex.onUpdate = null;
      tex.source.dataReady = false;
      quemSobe.initTexture(tex);
      tex.source.dataReady = true;
      return false;
    }
    const f = this.emFaixas;
    const ate = Math.min(img.height, f.linha + Math.max(1, Math.floor(TEXELS_POR_QUADRO / img.width)));
    const mipmaps = tex.generateMipmaps;
    tex.generateMipmaps = mipmaps && ate === img.height;
    copiar.call(
      quemSobe,
      f.portador,
      tex,
      new THREE.Box2(new THREE.Vector2(0, f.linha), new THREE.Vector2(img.width, ate)),
      new THREE.Vector2(0, f.linha)
    );
    tex.generateMipmaps = mipmaps;
    f.linha = ate;
    if (ate < img.height) return false;
    tex.onUpdate = f.aoSubir;
    tex.onUpdate?.(tex);
    return true;
  }
}

const vezesPorCarregador = new WeakMap<CarregadorDeTextura, VezDaImagem>();

/** A vez da imagem do carregador; sem argumento, a da rede (a do Director). */
export function vezDoCarregador(carregar?: CarregadorDeTextura): VezDaImagem {
  const chave = carregar ?? carregarPelaRede;
  let vez = vezesPorCarregador.get(chave);
  if (!vez) {
    vez = new VezDaImagem();
    vezesPorCarregador.set(chave, vez);
  }
  return vez;
}

/** O manifest do carregador, pelo cache de `buscarManifestUmaVez` — o sinal
 *  é o da SESSÃO, não o de um lote: o manifest é partilhado. Não é `async`:
 *  devolve a MESMA promessa do cache, sem um passo a mais de microtask. */
function manifestDasOpcoes(opcoes: OpcoesDeTextura): Promise<ManifestDeTexturas> {
  return buscarManifestUmaVez(
    opcoes.buscarManifest ?? buscarPelaRede,
    `${opcoes.base}data/atlas/texturas.json`,
    opcoes.sinal
  );
}

/** Onde o DEGRAU vira arquivo: o alvo de um canal num lote (tier, degrau).
 *  O alvo é por canal — a dose de VRAM mora em `alvoDePixels` — e o degrau
 *  da tela só o baixa, nunca o sobe. */
function alvoDoLote(
  tier: QualityLevel,
  pedido: CanalPedido,
  maxTextureSize: number | undefined,
  degrau: number
): number {
  return Math.min(alvoDePixels(tier, pedido.canal, maxTextureSize, pedido.assunto), degrau);
}

/**
 * A CARGA TRANSACIONAL de um corpo: manifest (uma vez), os canais em
 * paralelo, e a entrega ATÔMICA.
 *
 * Devolve o lote por canal, ou `null` se o pedido foi CANCELADO no
 * caminho (corpo descartado, ou geração vencida por uma carga mais nova)
 * — e nesse caso tudo que chegou já foi descartado aqui dentro. Se
 * QUALQUER canal falhar, o que chegou também é descartado e o erro sobe:
 * é o furo (a) do cabeçalho fechado por construção, e o (b) junto, porque
 * o anel de Saturno é só mais um canal do MESMO lote.
 *
 * `Promise.allSettled` e não `Promise.all`: com `all`, o primeiro canal
 * que cai resolve a espera e os outros terminam sozinhos, sem ninguém
 * para descartá-los. Aqui todos são esperados até o fim, sempre.
 *
 * O `tier` vem PRONTO de quem pede, e não de `opcoes.tier()`: um lote é
 * de um tier só (ou os canais da Terra viriam de duas doses diferentes),
 * e quem pede já o leu para anotar o lote em voo. Duas leituras da mesma
 * função hoje coincidem por serem o mesmo turno síncrono — se um dia
 * divergirem, o `tierVivo` que a casa grava mentiria sobre os pixels que
 * ela acabou de publicar.
 */
export async function carregarCanaisDoCorpo(
  corpo: string,
  canais: readonly CanalPedido[],
  opcoes: OpcoesDeTextura,
  tier: QualityLevel,
  cancelado: () => boolean,
  sinal?: AbortSignal,
  /** o degrau da tela (`degrauPara`); infinito = só o teto do tier */
  degrau = Number.POSITIVE_INFINITY,
  /** a vez da imagem; só vale ligada — desligada, a carga de antes */
  vez?: VezDaImagem,
  /** a imagem pronta para a tela, antes das outras: `true` a adota, e o lote não a descarta mais */
  aoPousar?: (canal: string, tex: THREE.Texture) => boolean
): Promise<Map<string, THREE.Texture> | null> {
  const { base, maxTextureSize } = opcoes;
  const carregar = opcoes.carregarTextura ?? carregarPelaRede;
  const umaPorVez = vez?.ligada ? vez : null;

  const manifest = await manifestDasOpcoes(opcoes);

  const lote = await Promise.allSettled(
    canais.map(async (pedido) => {
      // A VEZ DESTE CANAL, pedida uma vez só: pelo carregador entre os
      // bytes e a decodificação, ou aqui, depois dele, se ele não a pediu.
      // `segura` diz se ela foi concedida — só quem a tem a devolve.
      let pedida: Promise<void> | null = null;
      let segura = false;
      const aVez = umaPorVez
        ? (aoAndar?: () => void) =>
            (pedida ??= umaPorVez.vez(sinal, aoAndar).then(() => {
              segura = true;
              // cancelado no instante da concessão: nem decodifica
              if (sinal?.aborted) throw new Error('carga cancelada');
            }))
        : undefined;
      try {
        const alvo = alvoDoLote(tier, pedido, maxTextureSize, degrau);
        const variante = escolherVariante(manifest.entradas, corpo, pedido.canal, alvo);
        if (!variante) {
          throw new Error(`${corpo} sem variante para '${pedido.canal}' ≤ ${alvo}px`);
        }
        const tex = await carregar(`${base}${variante.arquivo}`, sinal, undefined, aVez);
        let naPlaca = tex;
        try {
          if (aVez) await aVez();
          // CONFIGURAR ANTES DE SUBIR: o espaço de cor e o wrap entram no
          // upload, e depois dele o bitmap já está fechado
          if (pedido.cor) tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = pedido.repetirEmU ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = ANISOTROPIA_DOS_MAPAS;
          // o tamanho em texels, anotado enquanto a imagem existe — quem o
          // lê na entrega (`uTamanhoDoMapa`) já encontra o bitmap fechado
          const img = tex.image as { width?: number; height?: number } | null | undefined;
          tex.userData.largura = img?.width ?? 0;
          tex.userData.altura = img?.height ?? 0;
          if (pedido.numeros === 1) tex.format = THREE.RedFormat;
          else if (pedido.numeros === 2 && tex.userData.largura * tex.userData.altura > TEXELS_POR_QUADRO) {
            tex.format = THREE.RGFormat;
          }
          if (umaPorVez) naPlaca = await umaPorVez.subir(tex, sinal);
        } catch (erro) {
          // a textura já existe e o canal cai: ninguém mais a vê (o lote só
          // descarta o que chegou inteiro), então o descarte é daqui
          descartarTextura(tex);
          throw erro;
        }
        const adotada = !cancelado() && !sinal?.aborted && aoPousar?.(pedido.canal, naPlaca) === true;
        return { canal: pedido.canal, tex: naPlaca, adotada };
      } finally {
        if (segura) umaPorVez!.liberar();
      }
    })
  );

  const chegaram = lote.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const caiu = lote.find((r) => r.status === 'rejected');
  if (caiu || cancelado()) {
    for (const { tex, adotada } of chegaram) if (!adotada) descartarTextura(tex);
    if (caiu) throw (caiu as PromiseRejectedResult).reason;
    return null;
  }
  return new Map(chegaram.map(({ canal, tex }) => [canal, tex]));
}

/**
 * A POLÍTICA DE RECARGA, uma vez para os quatro (auditoria item 6): UMA
 * falha não é sentença — volta a 'fria' e o MESMO gatilho de sempre
 * (gate armado ou fase atlas) rearma no tick seguinte, até
 * `RECARGAS_ATE_DESISTIR`. Só então o estado é 'falhou', com o aviso
 * ÚNICO: três falhas seguidas não são degradação projetada, são um
 * defeito que alguém precisa ler. `recargas` sai ACIMA do teto, e é
 * isso que cala as tentativas espaçadas de quem segue segurado
 * (`ESPERA_DA_NOVA_TENTATIVA_S`). Quem desiste degrada honesto — o
 * planeta conserva o PONTO com a fotometria certa, a lua simplesmente
 * não nasce — e a captura REPROVA em vez de fingir (o `captura` do
 * Director segura com o gate armado a frio).
 *
 * `oQueNaoNasce` é a única coisa que variava entre as quatro cópias.
 */
function estadoAposFalha(
  recargas: number,
  etiqueta: string,
  oQueNaoNasce: string
): { texturas: EstadoDasTexturas; recargas: number } {
  if (recargas < RECARGAS_ATE_DESISTIR) {
    return { texturas: 'fria', recargas: recargas + 1 };
  }
  if (recargas === RECARGAS_ATE_DESISTIR) {
    console.warn(
      `[${etiqueta}] carga de textura falhou ${1 + RECARGAS_ATE_DESISTIR}×; ${oQueNaoNasce}` +
        ` — nova tentativa a cada ${ESPERA_DA_NOVA_TENTATIVA_S} s no primeiro minuto, depois` +
        ' mais espaçada, enquanto seguir em cena'
    );
  }
  return { texturas: 'falhou', recargas: RECARGAS_ATE_DESISTIR + 1 };
}

// ------------------------------------------------------------
// A FILA DAS CARGAS — quem desce primeiro (peso de rede, 18/10/2026)
// ------------------------------------------------------------
//
// MEDIDO (`capturas/peso/rede-v3.md`): com o vizinho fora do quadro no
// piso, a Lua clicada da Terra de perto ficou 6,6 s no 1024 e Dione,
// clicada de Saturno, 4,6 s — antes do piso as duas já estavam no teto.
// E os lotes desciam todos de uma vez, dividindo a banda: o corpo que o
// visitante escolheu disputava com cada vizinho armado.
//
// UMA FILA, TRÊS VEZES, e o lote é a unidade (os canais de um corpo
// descem juntos, como sempre):
//  - o DESTINO declarado (pedido infinito: o foco do Atlas desde o clique,
//    o roteiro do filme) não espera as outras vezes. O PISO de quem já se vê
//    ou vai aparecer (`PISO_URGENTE_S`) desce na hora; o resto, tetos e pisos
//    distantes, um de cada vez, o de prazo mais curto primeiro (27/12): o
//    site entrega por ordem de chegada, e com todos pedidos de uma vez o corpo do próximo corte esperava os 40 MB dos que vinham depois;
//  - a TELA espera o destino e desce pelo diâmetro no quadro, o maior
//    primeiro, `LOTES_DA_TELA_DE_UMA_VEZ` por vez;
//  - a VIZINHANÇA (o armado do sistema do foco, já servido pela tela) só
//    desce com a fila quieta, um lote por vez, e sobe ao teto do tier: o
//    próximo clique acha a imagem cheia. Um destino que chega a
//    INTERROMPE — ela volta a esperar, e os bytes dela param.
// Nenhuma vez muda o degrau que a tela pede: muda só QUANDO ele desce.
//
// E NENHUM LOTE SEGURA A FILA PARA SEMPRE (a casa mede, no relógio do
// tick): o destino no ar sem imagem pousada há `ESPERA_PELO_DESTINO_S`
// continua descendo, mas não segura mais a tela nem a vizinhança; e o
// lote, de qualquer vez, sem byte nenhum há `PRAZO_SEM_BYTES_S` CAI, pelo
// mesmo caminho de toda falha — volta a fria e rearma pelo gatilho.

/**
 * Quanto a tela espera por um destino que não pousa imagem nenhuma: 10 s.
 * O lote de destino mais lento medido a 25 Mbps (a Lua no teto, ~7 s,
 * `capturas/peso/rede-v4.md`) cabe com folga, então na rede de referência
 * o destino desce sempre sozinho, como antes. Passado isso ele está
 * pendurado ou rastejando, e a tela não fica vazia esperando por ele.
 */
export const ESPERA_PELO_DESTINO_S = 10;

/**
 * Lote sem byte nenhum há 20 s é FALHA. Rede lenta não é rede muda: a
 * 1 Mbps um pedaço de 64 KB chega a cada meio segundo. Vinte segundos de
 * silêncio são uma conexão morta, e o dobro da espera do destino: a tela
 * já andou antes de ele cair. O relógio só corre com as imagens no ar —
 * o manifest, de todos, não conta.
 */
export const PRAZO_SEM_BYTES_S = 20;

/** Abaixo disto o lote não mede a linha: cabe num pedaço de rede só. */
export const LOTE_QUE_MEDE_BYTES = 200_000;

/** O teto do corpo que o filme vai mostrar espera faltar isto para a vista... */
export const TETO_ANTES_DA_VISTA_S = 20;
/**
 * ...mais o tempo de a linha entregar isto, o teto da Terra e mais um: a mesma
 * conta para todos, senão o corpo leve só entra na fila com o pesado já descendo.
 */
export const TETOS_NA_FRENTE_BYTES = 35e6;

/** Do tempo até a vista, a parte com que um lote conta para descer inteiro. */
export const FOLGA_DO_PRAZO = 0.8;

/**
 * A imagem que o filme baixou cedo só abre e sobe à placa faltando isto para o corpo
 * aparecer: até lá são os bytes comprimidos (16 MB na Terra, contra 660 MB de
 * placa). A Terra, a mais pesada, abre e sobe em 3 a 4 s com o filme tocando.
 */
export const SUBIDA_ANTES_DA_VISTA_S = 8;

/** O piso a menos disto de aparecer no filme passa à frente dos tetos na rede. */
export const PISO_URGENTE_S = 10;

/** A VEZ de um lote na fila — o menor desce primeiro. */
export const VEZ_DO_DESTINO = 0;
export const VEZ_DA_TELA = 1;
export const VEZ_DA_VIZINHANCA = 2;
export type VezDaCarga = typeof VEZ_DO_DESTINO | typeof VEZ_DA_TELA | typeof VEZ_DA_VIZINHANCA;

/**
 * Quantos lotes da TELA descem juntos: dois, para a banda de um cobrir a
 * decodificação do outro, e o maior disco não dividir a rede com todos.
 */
export const LOTES_DA_TELA_DE_UMA_VEZ = 2;

/** O terreno do corpo em foco no Atlas, quando enche a tela: ainda desce, ou está todo aqui. */
export type TerrenoDoFoco = 'descendo' | 'quieto' | null;

/** Um lote na fila: esperando a vez, ou já descendo. A casa o monta. */
export interface LugarNaFila {
  vez: VezDaCarga;
  /** o diâmetro na tela (px): na vez da tela, o maior desce primeiro */
  tamanhoPx: number;
  /** entre os DESTINOS, desce sozinho: os outros esperam ele sair (ou parar); o teto dele não segura o piso de ninguém */
  primeiro: boolean;
  /** a primeira imagem do corpo: sem ela ele não existe na tela */
  piso: boolean;
  /** entre os DESTINOS, quem desce antes: segundos até o filme precisar do lote (`PrazoDoFilme`); 0 sem filme */
  prazoS: number;
  /** descendo, com bytes ainda por chegar: o próximo teto espera; decodificar e subir não ocupam a rede */
  naRede: boolean;
  /** a ordem de chegada (a fila escreve) — o desempate */
  chegada: number;
  /** a fila já mandou descer */
  descendo: boolean;
  /** o destino no ar sem avanço (`ESPERA_PELO_DESTINO_S`): desce, sem segurar ninguém */
  parado: boolean;
  /** a casa começa a baixar o lote */
  comecar: () => void;
  /** a casa corta o lote em voo; ele continua na fila, esperando */
  interromper: () => void;
}

/**
 * A FILA. Não baixa nada: decide QUANDO cada casa baixa o lote dela, e a
 * casa avisa quando ele sai (pousou, caiu ou foi cancelado). Uma por
 * carregador de imagem (`filaDoCarregador`), como o manifest.
 *
 * A VEZ SE DECIDE NO FIM DO TICK (um microtask), nunca no meio: o palco
 * percorre os corpos numa ordem fixa — Terra, Lua, rochosos, gigantes —, e
 * Dione armada não pode começar a descer antes de Saturno, o destino que só
 * entra na fila mais adiante no MESMO tick.
 */
export class FilaDeCargas {
  /**
   * O que a rede entregou no último lote de peso, em bytes por ms, do primeiro
   * byte ao último (a espera pela resposta não é velocidade); 0 = não se sabe.
   */
  bytesPorMs = 0;
  /** quando chegou o último byte de QUALQUER lote, no tempo do app (`TexturasDoCorpo.vigiar`) */
  byteS = Number.NEGATIVE_INFINITY;

  private readonly lugares = new Set<LugarNaFila>();
  private chegadas = 0;
  private agendada = false;
  terrenoPassa = false;

  /**
   * O TERRENO DE QUEM ENCHE A TELA PASSA NA FRENTE (25/12): os ladrilhos não
   * são lotes desta fila, e o teto da Terra (~10 MB no telefone) dividia a rede
   * com o chão da Lua que o visitante olhava. Enquanto ele desce só começa o
   * PISO dos outros corpos; o lote de destino ou de tela já no ar segue.
   */
  darPassagemAoTerreno(passa: boolean): void {
    if (this.terrenoPassa === passa) return;
    this.terrenoPassa = passa;
    this.agendar();
  }

  private podeComecar(l: LugarNaFila): boolean {
    return !l.descendo && (l.piso || !this.terrenoPassa);
  }

  /** o terreno do foco do Atlas enche a tela (null: não há) */
  private terreno: TerrenoDoFoco = null;
  private readonly noFundo: {
    urgente: () => boolean;
    /** o menor primeiro; no empate, o que chegou antes */
    ordem: () => number;
    /** nem urgente desce: os tetos do mesmo corpo vão na frente */
    atras: () => boolean;
    conceder: (soltar: () => void) => void;
  }[] = [];
  private fundoOcupado = false;
  /** ticks seguidos sem lote no ar nem à espera */
  private ticksVazia = 0;

  /**
   * COM O TERRENO DO FOCO NA TELA (27/12), o que só refina os outros corpos (o
   * teto deles, o ar da Terra) desce UM arquivo por vez, e nenhum começa com
   * ladrilho por chegar; o piso, que os põe na tela, não espera. A prioridade
   * do navegador não basta: o que o servidor já pôs na linha chega antes do
   * ladrilho, e 14 MB da Terra juntos enchiam a linha do telefone (o arrasto da
   * Lua afinava em 5 a 11 s, não 2).
   */
  avisarDoTerreno(terreno: TerrenoDoFoco): void {
    this.ticksVazia = this.lugares.size === 0 ? this.ticksVazia + 1 : 0;
    // com alguém esperando relê a cada tick: a urgência dele muda sem aviso
    if (this.terreno === terreno && this.noFundo.length === 0) return;
    this.terreno = terreno;
    this.agendar();
  }

  /** a vez de um arquivo que só refina, com quem a devolve; null = desce já, sem vez */
  vezNoFundo(
    urgente: () => boolean, sinal?: AbortSignal, ordem = () => 0, atras = () => false,
  ): Promise<() => void> | null {
    if (!atras() && (this.terreno === null || urgente())) return null;
    return new Promise((resolver, rejeitar) => {
      const espera = {
        urgente,
        ordem,
        atras,
        conceder: (soltar: () => void) => {
          sinal?.removeEventListener('abort', desistir);
          resolver(soltar);
        },
      };
      const desistir = () => {
        const i = this.noFundo.indexOf(espera);
        if (i >= 0) this.noFundo.splice(i, 1);
        rejeitar(new Error('carga cancelada'));
      };
      this.noFundo.push(espera);
      sinal?.addEventListener('abort', desistir, { once: true });
      this.agendar();
    });
  }

  private atenderOFundo(): void {
    for (const espera of [...this.noFundo].sort((a, b) => a.ordem() - b.ordem())) {
      if (espera.atras()) continue;
      const semVez = this.terreno === null || espera.urgente();
      if (!semVez && (this.terreno === 'descendo' || this.fundoOcupado)) continue;
      this.noFundo.splice(this.noFundo.indexOf(espera), 1);
      let ocupa = !semVez;
      this.fundoOcupado ||= ocupa;
      espera.conceder(() => {
        if (!ocupa) return;
        ocupa = false;
        this.fundoOcupado = false;
        this.agendar();
      });
    }
  }

  /** a linha está parada; um tick só não basta: entre o piso e o teto de um corpo a fila esvazia por um instante */
  get ociosa(): boolean {
    return this.ticksVazia > 1;
  }

  entrar(lugar: LugarNaFila): void {
    this.ticksVazia = 0;
    lugar.chegada = this.chegadas++;
    lugar.descendo = false;
    lugar.naRede = false;
    lugar.parado = false;
    this.lugares.add(lugar);
    this.agendar();
  }

  /** o destino no ar parou de avançar: a fila anda sem ele, que segue descendo */
  parou(lugar: LugarNaFila): void {
    if (lugar.parado || !this.lugares.has(lugar)) return;
    lugar.parado = true;
    this.agendar();
  }

  /** os bytes do lote chegaram todos: a rede é do próximo */
  saiuDaRede(lugar: LugarNaFila): void {
    lugar.naRede = false;
    if (this.lugares.has(lugar)) this.agendar();
  }

  /** a vez do lote mudou: o corpo virou destino, entrou na tela, cresceu nela */
  mudarVez(lugar: LugarNaFila, vez: VezDaCarga, tamanhoPx: number): void {
    lugar.tamanhoPx = tamanhoPx;
    if (lugar.vez === vez) return;
    lugar.vez = vez;
    this.agendar();
  }

  sair(lugar: LugarNaFila): void {
    if (this.lugares.delete(lugar)) this.agendar();
  }

  private agendar(): void {
    if (this.agendada) return;
    this.agendada = true;
    queueMicrotask(() => {
      this.agendada = false;
      this.atenderOFundo();
      this.escoar();
    });
  }

  private comecar(lugar: LugarNaFila): void {
    lugar.descendo = true;
    lugar.naRede = true;
    lugar.parado = false;
    lugar.comecar();
  }

  /** o próximo que espera nesta vez: o maior disco, e o mais antigo no empate */
  private proximo(vez: VezDaCarga): LugarNaFila | null {
    let melhor: LugarNaFila | null = null;
    for (const l of this.lugares) {
      if (l.vez !== vez || !this.podeComecar(l)) continue;
      if (
        !melhor ||
        l.tamanhoPx > melhor.tamanhoPx ||
        (l.tamanhoPx === melhor.tamanhoPx && l.chegada < melhor.chegada)
      ) {
        melhor = l;
      }
    }
    return melhor;
  }

  private escoar(): void {
    let destino = false;
    let primeiro = false;
    let pisoDoPrimeiro = false;
    let tela = false;
    let telaDescendo = 0;
    let vizinhancaDescendo = false;
    let destinoNaRede = false;
    let teto: LugarNaFila | null = null;
    for (const l of this.lugares) {
      if (l.primeiro && !l.parado) {
        primeiro = true;
        pisoDoPrimeiro ||= l.piso;
      }
      // o destino parado não segura ninguém, e também não ocupa vez nenhuma
      if (l.vez === VEZ_DO_DESTINO) destino ||= !l.parado;
      else if (l.vez === VEZ_DA_TELA) {
        tela = true;
        if (l.descendo) telaDescendo += 1;
      } else if (l.descendo) vizinhancaDescendo = true;
    }
    if (destino) {
      for (const l of this.lugares) {
        if (l.vez === VEZ_DO_DESTINO) {
          if (this.podeComecar(l) && (l.primeiro || !(l.piso ? pisoDoPrimeiro : primeiro))) {
            if ((l.piso && l.prazoS < PISO_URGENTE_S) || l.primeiro) this.comecar(l);
            else if (!teto || l.prazoS < teto.prazoS) teto = l;
          }
          destinoNaRede ||= l.descendo && l.naRede;
        } else if (l.vez === VEZ_DA_VIZINHANCA && l.descendo) {
          l.descendo = false;
          l.interromper();
        }
      }
      if (teto && !destinoNaRede) this.comecar(teto);
      return;
    }
    if (tela) {
      for (; telaDescendo < LOTES_DA_TELA_DE_UMA_VEZ; telaDescendo++) {
        const l = this.proximo(VEZ_DA_TELA);
        if (!l) break;
        this.comecar(l);
      }
      return;
    }
    if (vizinhancaDescendo) return;
    const l = this.proximo(VEZ_DA_VIZINHANCA);
    if (l) this.comecar(l);
  }
}

/**
 * Uma fila por CARREGADOR, pela mesma razão do cache do manifest: em
 * produção o carregador é um só (`carregarPelaRede`) e a fila é global de
 * verdade; o teste que injeta o seu tem a sua, e um nunca espera o outro.
 */
const filasPorCarregador = new WeakMap<CarregadorDeTextura, FilaDeCargas>();

export function filaDoCarregador(carregar: CarregadorDeTextura): FilaDeCargas {
  let fila = filasPorCarregador.get(carregar);
  if (!fila) {
    fila = new FilaDeCargas();
    filasPorCarregador.set(carregar, fila);
  }
  return fila;
}

/**
 * O relógio de UM lote no ar. Os avisos do carregador só marcam o que
 * chegou; quem lê o relógio é o tick (`vigiar`), no tempo do app.
 */
interface VigiaDoLote {
  /** imagens cujos bytes ainda não chegaram inteiros */
  naRede: number;
  /** as imagens já foram pedidas (o manifest chegou): o relógio corre */
  noAr: boolean;
  /** chegaram bytes desde o tick anterior */
  chegou: boolean;
  /** pousou imagem desde o tick anterior */
  pousou: boolean;
  /** o tick do último byte e da última imagem; null antes do primeiro */
  byteS: number | null;
  pousoS: number | null;
  /** o lote cai como qualquer falha */
  desistir: () => void;
}

// ------------------------------------------------------------
// A CASA DO ESTADO — uma por corpo
// ------------------------------------------------------------

/**
 * O que o corpo declara UMA vez, no construtor, e nunca mais repete.
 *
 * `publicar` é o único passo que continua sendo do corpo: só ele sabe em
 * que uniform cada canal entra (a Terra tem cinco, Saturno escreve o
 * anel em DOIS materiais). Ele é chamado com o lote INTEIRO já em mãos,
 * e é dentro dele que a casca nasce na primeira necessidade.
 */
export interface PedidoDeTexturas {
  /** o id no manifest — 'earth', 'moon', 'io'… */
  corpo: string;
  /**
   * Os canais que este corpo quer. VAZIO é o corpo PROCEDURAL (Palas,
   * Haumea): não há imagem para pedir, então ele nasce pronto no
   * primeiro gatilho, sem tocar a rede — e nenhuma troca de qualidade o
   * alcança, porque não há pixel de arquivo para trocar.
   */
  canais: readonly CanalPedido[];
  /** o bloco comum de rede e tier (`OpcoesDeTextura`) */
  rede: OpcoesDeTextura;
  /** a fiação nos uniforms, com o lote inteiro em mãos */
  publicar: (porCanal: Map<string, THREE.Texture>) => void;
  /**
   * O ESPELHO de `publicar`, e obrigatório pelo mesmo motivo que ele: só
   * o corpo sabe em que uniform cada canal entrou. Chamado ANTES do
   * `dispose()` da descarga, e a ordem não é detalhe — um uniform
   * apontando para textura já devolvida à GPU é um texel que o walker da
   * memória continua contando e que o three re-subiria se o material
   * voltasse a desenhar. Depois dele os uniforms ficam nulos, e o corpo
   * volta a 'fria': quem manda no que aparece é `emQuadro`, que exige
   * `pronta`.
   */
  soltar: () => void;
  /**
   * TUDO o que o corpo pode vestir sem outro passo assíncrono, com os
   * materiais já nascidos (chamado logo depois do primeiro `publicar`): a
   * primeira entrega só vira 'pronta' — e o corpo só entra na tela — depois
   * de os programas disso compilarem (`aquecerProgramas`).
   */
  aquecer?: () => THREE.Object3D | null;
  /** o que o visitante perde se as três tentativas caírem */
  oQueNaoNasce: string;
  /** a etiqueta do aviso; default = `corpo` (a Terra avisa 'terra') */
  etiqueta?: string;
}

/**
 * O ESTADO DE TEXTURA DE UM CORPO, numa casa só — o quarteto
 * ('fria'/'buscando'/'pronta'/'falhou' + as recargas + as texturas
 * residentes + o `disposto`) que morava COPIADO nas quatro classes.
 *
 * Por que mudou de casa: enquanto o estado morava em cada corpo, uma
 * mudança de política de carga tinha de ser escrita quatro vezes — e as
 * quatro cópias da carga em si já haviam provado (cabeçalho) que o que
 * se repete diverge no que importa. O corpo continua dono do material,
 * da casca e do `dispose` dele; o que ele delega é QUANDO pedir, o que
 * fazer quando cai, e quem descarta os texels no fim.
 *
 * ------------------------------------------------------------
 * O DOUBLE-BUFFER DA TROCA DE TIER (item 59, 31/08)
 * ------------------------------------------------------------
 * Até aqui o tier era lido só na HORA do primeiro pedido: quem já
 * estava carregado ficava com os pixels do tier velho para sempre, e a
 * Terra em close-up continuava em 1k depois de o visitante escolher
 * Cinema. Refazer o corpo para alcançá-lo tirava o globo da tela por
 * ~2 s (medido em 20/08) — o véu que a letra C dos Ajustes proíbe.
 *
 * O conserto é o MESMO desenho do `reassarMundo`, um degrau abaixo: o
 * `tierVivo` diz de que tier são os pixels QUE ESTÃO NA TELA; quando o
 * seletor discorda dele — e o corpo está na tela, que é o gatilho de
 * `aoTick` —, sai um pedido em SEGUNDO PLANO (o corpo segue
 * 'pronta', desenhando os pixels velhos), e a troca de ponteiro
 * acontece num passo síncrono só — `publicar` o lote novo, descartar o
 * velho. Nunca existe um quadro sem globo.
 *
 * A GERAÇÃO é quem decide validade, não o tier pedido: quem clica em
 * três tiers seguidos gera três pedidos, e só o último vira pixel — os
 * outros descartam o que baixaram pela transação que já existe
 * (`carregarCanaisDoCorpo` recebe `cancelado`). Pela régua do tier, um
 * clique que VOLTA ao tier vivo passaria batido e deixaria o lote do
 * meio do caminho pousar; é a mesma lição que o `geracaoDaTroca` do
 * Director aprendeu em 21/08.
 */
export class TexturasDoCorpo {
  private estado: EstadoDasTexturas = 'fria';
  /** recargas já gastas depois de falha — ver RECARGAS_ATE_DESISTIR */
  private recargas = 0;
  /** os texels residentes (canal → a textura na tela), dos quais esta casa é a dona */
  private vivas = new Map<string, THREE.Texture>();
  private disposto = false;
  private readonly pedido: PedidoDeTexturas;

  /** de que tier são os pixels QUE ESTÃO NA TELA (null: nenhum ainda) */
  private tierVivo: QualityLevel | null = null;
  /**
   * o tier do lote PEDIDO — esperando a vez na fila ou já no ar; null
   * quando não há pedido. `degrauEmVoo` é o degrau dele.
   */
  private tierEmVoo: QualityLevel | null = null;
  private degrauEmVoo = 0;
  /** o lugar do lote pedido na fila (`FilaDeCargas`); null sem pedido */
  private lugar: LugarNaFila | null = null;
  private readonly fila: FilaDeCargas;
  /** a vez da imagem do mesmo carregador (`VezDaImagem`) */
  private readonly vez: VezDaImagem;
  /**
   * O tier cuja TROCA esgotou as três tentativas. Sem ele o tick
   * repetiria o pedido para sempre, 60 vezes por segundo, contra uma
   * rede que já disse não três vezes. Uma troca bem-sucedida o apaga.
   */
  private tierRecusado: QualityLevel | null = null;
  /**
   * O DEGRAU DA TELA dos pixels vivos e da troca recusada (o piso ou o
   * teto do tier — `degrauPara`): um lote é o par (tier, degrau). 0 =
   * nenhum.
   */
  private degrauVivo = 0;
  private degrauRecusado = 0;
  /** o degrau que a imagem igual exige no último tick (T sem a margem) */
  private degrauPreciso = 0;
  /** o degrau que a tela pediu no último tick (T com a margem) */
  private degrauPedido = 0;
  /** o último tick o pediu como destino do Atlas ou do roteiro */
  private destino = false;
  /** o último tick o tinha no foco do Atlas, sem filme */
  private noFoco = false;
  /**
   * A PRIMEIRA CARGA POUSOU NO PISO e a tela pede mais: a subida sai no
   * tick seguinte, e até lá o corpo ainda está carregando — sem isto,
   * `carregando` cairia a `false` por um instante e a captura fotografaria
   * o piso. Todo tick o apaga e decide de novo (pede a subida, ou não há
   * o que subir), então ele nunca fica preso.
   */
  private subindoDoPiso = false;
  /** o prazo do filme no último tick (`OpcoesDeTextura.prazo`) */
  private prazo: PrazoDoFilme | null = null;
  /** o manifest do carregador, guardado no primeiro lote: o pouso compara
   *  os arquivos do piso e do alvo por ele (`mesmosArquivos`) */
  private manifest: ManifestDeTexturas | null = null;
  /** quando o lote em voo foi à rede (`baixar`): a régua do `loteDoTeto` */
  private desceDesdeMs = Number.NaN;
  /** o pedido que vale; qualquer outro que chegue é descartado */
  private geracao = 0;
  /**
   * O INSTANTE em que o ÚLTIMO segurador soltou (relógio de parede do
   * app), ou `null` enquanto alguém segura. É o `unloadTimeout` deles
   * sem timer: o tick já passa aqui sessenta vezes por segundo, e um
   * `setTimeout` por corpo seria um relógio a mais para o `dispose`
   * lembrar de limpar.
   */
  private soltoDesde: number | null = null;
  /** as imagens do lote no ar já baixadas, à espera da hora de subir */
  private esperamSubir: (() => void)[] = [];
  /** quantos seguram os texels AGORA — 0 é a carência correndo */
  private quantosSeguram = 0;
  /**
   * NINGUÉM SEGURAVA NO TICK ANTERIOR (item 225) — a BORDA que a
   * ressurreição de `'falhou'` espera, nunca o NÍVEL: sem ela, um corpo
   * desistido e CONTINUAMENTE segurado martelaria a rede a cada tick
   * enquanto o teto de `RECARGAS_ATE_DESISTIR` reabrisse e fechasse de
   * novo. Começa `true` — ninguém segura antes do primeiro tick.
   */
  private ninguemSegurava = true;
  /** o relógio da nova tentativa de quem desistiu ('falhou') segurado */
  private readonly novaCarga = new RelogioDaNovaTentativa();
  /**
   * O relógio da SUBIDA recusada (B7): vencida a espera, o par
   * (`tierRecusado`, `degrauRecusado`) fica LIBERADO para uma tentativa;
   * se ela cair, o par é recusado de novo na hora e calado — o aviso foi
   * o da primeira recusa.
   */
  private readonly novaSubida = new RelogioDaNovaTentativa();
  private recusadoLiberado = false;
  /**
   * O ABORTO do lote EM VOO (item 115, peça 3). A geração já invalidava
   * o lote — mas invalidar é decidir que os bytes não servem, não parar
   * de recebê-los: até aqui o `map` de cinema da Terra descia INTEIRO
   * para ser descartado na chegada. `AbortController` corta a
   * transferência. `null` quando não há pedido no ar.
   */
  private abortoEmVoo: AbortController | null = null;
  /** o relógio do lote NO AR (`vigiar`); null sem lote descendo */
  private vigia: VigiaDoLote | null = null;

  constructor(pedido: PedidoDeTexturas) {
    this.pedido = pedido;
    this.fila = filaDoCarregador(pedido.rede.carregarTextura ?? carregarPelaRede);
    // resolvida AQUI e não dentro da carga: lá o carregador é o `vigiado`,
    // um embrulho novo por lote, que acharia uma vez nova e desligada
    this.vez = vezDoCarregador(pedido.rede.carregarTextura);
  }

  /** quantos dos três seguram os texels neste quadro (0 = carência) */
  get segurando(): number {
    return this.quantosSeguram;
  }

  /** há pixels na tela? (o `emQuadro` dos quatro corpos depende disto) */
  get pronta(): boolean {
    return this.estado === 'pronta';
  }

  /**
   * Há carga EM VOO — mudança já pedida que ainda não chegou, seja a
   * primeira (sem globo na tela) ou a troca de tier (com o globo velho
   * ainda desenhando). Os dois casos contam pelo mesmo motivo: o
   * `captura` do Director espera por eles para fotografar a imagem em
   * vez da corrida, e o `perturbar` do palco recomeça a contagem de
   * estabilidade quando o lote novo entra. E o piso da primeira carga que
   * pousou com a tela pedindo mais conta também (`subindoDoPiso`).
   */
  get carregando(): boolean {
    return this.estado === 'buscando' || this.tierEmVoo !== null || this.subindoDoPiso;
  }

  /** muda a cada pedaço que chega da rede ou sobe à placa (`EstadoNoPalco.passos`) */
  passos = 0;

  /** o próximo lote desce antes dos outros destinos (`LugarNaFila.primeiro`) */
  primeiroNaFila = false;

  /** outra coisa desenha o corpo (o terreno da Lua): estes mapas são a reserva, e o prazo do filme não os cresce */
  soDeReserva = false;

  /** o terreno deste corpo enche a tela e ainda desce (`FilaDeCargas.darPassagemAoTerreno`) */
  darPassagemAoTerreno(passa: boolean): void {
    this.fila.darPassagemAoTerreno(passa);
  }

  /** o terreno deste corpo, em foco no Atlas, enche a tela (`FilaDeCargas.avisarDoTerreno`) */
  avisarDoTerreno(terreno: TerrenoDoFoco): void {
    this.fila.avisarDoTerreno(terreno);
  }

  /**
   * Um arquivo do corpo que não é imagem do lote (o ar da Terra, 6,4 MB): com o
   * terreno de outro na tela espera a vez no fundo. Com este corpo no quadro vai
   * na frente dos tetos (muda o disco que se vê, eles quase nada); fora dele, por
   * último: é o que mais atrasa o ladrilho de quem arrasta enquanto ele desce.
   *
   * COM ESTE CORPO NO FOCO DO ATLAS (o clique, a entrada direta) espera os tetos
   * dele saírem da rede (27/12): juntos dividiam a linha e o detalhe só acabava
   * com o ar; um atrás do outro, o detalhe chega antes e o ar, quando já chegava.
   *
   * SEM NINGUÉM SEGURANDO O CORPO (o visitante foi embora antes de a vez chegar)
   * espera a fila esvaziar (27/12): sair da Terra soltava os 6,4 MB na frente das
   * imagens de Saturno. Com a linha parada ele desce, e a volta o acha pronto.
   *
   * COM O TERRENO DE OUTRO PASSANDO NA FRENTE espera como os tetos, também no
   * filme (29/12): na abertura ele atrasava a cortina por uma Terra de 140 px,
   * em que o ar não se distingue.
   */
  async foraDoLote<T>(baixar: () => Promise<T>): Promise<T> {
    const soltar = await this.fila.vezNoFundo(
      () => this.disposto || this.destino,
      undefined,
      () => (this.degrauPedido > PISO_DA_TELA_PX ? -1 : 1),
      () => this.fila.terrenoPassa && !this.disposto || (this.quantosSeguram === 0
        ? !this.disposto && !this.fila.ociosa
        : this.noFoco && this.destino && this.lugar !== null && !this.lugar.parado && !this.loteForaDaRede)
    );
    try {
      return await baixar();
    } finally {
      soltar?.();
    }
  }

  /** o lote no ar já deixou a rede livre: falta só decodificar e subir */
  get loteForaDaRede(): boolean {
    return this.vigia !== null && this.vigia.naRede <= 0;
  }

  /** o tier dos pixels na tela — a sonda da troca lê isto. */
  get tierNaTela(): QualityLevel | null {
    return this.tierVivo;
  }

  /**
   * O GATILHO, uma vez por tick. `seguram` são os três de sempre (gate
   * armado, foco do Atlas, pedido do roteiro) — e qualquer um deles é o
   * gatilho da carga; a carga preguiçosa é o contrato — sem segurador
   * nenhum byte desce, e as vistas oficiais não fazem fetch.
   *
   * A TROCA DE TIER PEDE O MESMO GATILHO, porque ele é justamente quem
   * diz "este corpo está NA TELA agora": gate armado (grande o bastante
   * para o olho ler) ou o foco do Atlas. Sem essa condição bastava
   * 'pronta' — "carregou alguma vez" —, e um clique no seletor mandava
   * os 38 corpos do palco que alguém já visitou e abandonou re-baixar o
   * lote inteiro (34,4 MiB de variante de cinema, medidos na auditoria
   * de 31/08), cada um disparando o `perturbar` do palco por pixels que
   * ninguém olha. Quem VOLTA pede a troca no primeiro tick em que o
   * segurador volta, pela mesma comparação com `tierVivo` que já está
   * aqui — ela não some, só não dispara enquanto ninguém olha.
   *
   * E QUANDO NINGUÉM SEGURA (item 115, bloco A) a mão vai para o outro
   * lado, com a regra do `releaseByUrl` deles copiada letra a letra:
   *
   *  - lote em voo SEM pixel na tela → cancela NA HORA, sem carência.
   *    Não há imagem a preservar, e a volta recomeçaria do zero de
   *    qualquer jeito; o que a espera compraria seria só banda descendo
   *    para ninguém (mergulho 09, §1.5: "senão (ainda baixando) →
   *    `_deleteEntry` imediato").
   *  - com pixels residentes → a CARÊNCIA de 15 s, e só então o
   *    `dispose`. Um lote de TROCA que ainda esteja no ar perde o dono
   *    junto, porque os pixels velhos continuam servindo.
   *
   * `tS` é o relógio de parede do app (o `t` do tick). Ver
   * `CARENCIA_DA_DESCARGA_S` para o porquê de não ser a soma dos `dtS`.
   *
   * `diametroPx` é o que a TELA pede (`diametroPedidoPelaTela`); ausente,
   * o teto do tier, como antes do degrau. A troca de DEGRAU é a troca de
   * tier um passo abaixo, com duas regras a mais: no mesmo tier o degrau
   * SÓ SOBE enquanto alguém segura (encolher na tela não troca pixel nenhum
   * — quem devolve os texels é a carência), e uma subida em voo POUSA
   * antes de qualquer outra troca no mesmo tier.
   *
   * O pedido infinito é o DESTINO e desce na frente; o finito espera na
   * vez da tela, pelo tamanho (`FilaDeCargas`). Um lote que ainda espera
   * a vez não baixou nada: segue o pedido de agora a cada tick, ou sai.
   * `vizinho` (`MiraDaTela.vizinhoDoAtlas`): com a tela servida, o corpo
   * ARMADO pede o teto do tier na última vez — o que o visitante ainda não
   * vê, mas o próximo clique ou giro mostra.
   */
  aoTick(
    seguram: Seguradores,
    tS: number,
    diametroPx = Number.POSITIVE_INFINITY,
    vizinho = false
  ): void {
    if (this.disposto) return;
    this.subindoDoPiso = false;
    const prazo = this.pedido.rede.prazo?.(this.pedido.corpo) ?? null;
    this.prazo = prazo;
    const gatilho = seguram.tela || seguram.foco || seguram.filme || prazo !== null;
    this.quantosSeguram =
      (seguram.tela ? 1 : 0) + (seguram.foco ? 1 : 0) + (seguram.filme || prazo ? 1 : 0);
    if (!gatilho) {
      this.ninguemSegurava = true;
      this.destino = false;
      this.noFoco = false;
      this.aoSoltar(tS);
      return;
    }
    // RESSURREIÇÃO: qualquer segurador que volte zera o relógio da
    // carência — é o `clearTimeout` do `acquire` deles.
    this.soltoDesde = null;
    if (!this.cedoParaSubir()) this.abrirAsQueEsperam();
    // E 'falhou' TAMBÉM RESSUSCITA (item 225), por dois caminhos e nunca
    // a cada tick — martelar a rede a 60 Hz contra quem já disse não
    // três vezes é o mesmo defeito que a carência evita do outro lado:
    //  - na BORDA de um segurador que VOLTA depois de ter ido embora, e
    //    o teto de `RECARGAS_ATE_DESISTIR` reabre por ciclo de armação —
    //    um 404 de uma visita não deve envenenar a visita seguinte;
    //  - SEGURADO SEM PARAR (a janela do filme não solta), pela política
    //    de `novaTentativa`, com `recargas` deixado acima do teto: a que
    //    cai, cai calada, e a rede que voltou traz o corpo sem recarregar
    //    a página.
    if (this.estado === 'falhou') {
      if (this.ninguemSegurava) {
        this.estado = 'fria';
        this.recargas = 0;
        this.novaCarga.zerar();
      } else if (this.novaCarga.vence(tS)) {
        this.estado = 'fria';
      }
    }
    this.ninguemSegurava = false;
    this.vigiar(tS);
    // o tier lido AGORA, na hora do pedido (pino de `atlasConfig.test.ts`)
    const { rede } = this.pedido;
    const tier = rede.tier();
    // o prazo do filme é pedido dele, como o de sempre, só que mais cedo
    if (prazo && !this.soDeReserva) diametroPx = Number.POSITIVE_INFINITY;
    let degrauDaTela = this.degrauPara(tier, diametroPx, LIMIAR_DA_IMAGEM_PX / MARGEM_DO_LIMIAR);
    if (prazo && !seguram.foco) degrauDaTela = this.degrauQueChega(tier, degrauDaTela, prazo);
    this.degrauPreciso = this.degrauPara(tier, diametroPx, LIMIAR_DA_IMAGEM_PX);
    this.degrauPedido = degrauDaTela;
    this.destino = diametroPx === Number.POSITIVE_INFINITY;
    this.noFoco = seguram.foco && !seguram.filme && prazo === null;
    const vezDaTela = this.destino ? VEZ_DO_DESTINO : VEZ_DA_TELA;
    // A PRIMEIRA CARGA É SEMPRE O PISO (medido em 08/12): o voo do clique
    // dura 1,2–1,7 s e não espera imagem, e a Terra no teto pousava 1 a
    // 1,5 s DEPOIS de a câmera chegar — só o ponto de luz, e o globo
    // estalava. O piso pousa rápido e põe o globo na tela; a subida ao que
    // a tela pede sai no tick seguinte pela troca de sempre (o ramo de
    // 'pronta', abaixo), com a mesma vez. Quando piso e alvo são os mesmos
    // arquivos o pouso já vale como o alvo (`baixar`): nada desce duas vezes.
    if (this.estado === 'fria') {
      this.pedir(tier, PISO_DA_TELA_PX, vezDaTela, diametroPx);
      return;
    }
    if (this.estado === 'buscando') {
      // a PRIMEIRA carga: na fila, segue o tier de agora (o degrau é o
      // piso); no ar, pousa antes de qualquer troca — e nos dois casos a
      // vez acompanha a tela
      if (!this.lugar) return;
      this.lugar.prazoS = prazo?.faltaS ?? 0;
      if (!this.lugar.descendo) this.tierEmVoo = tier;
      this.fila.mudarVez(this.lugar, vezDaTela, diametroPx);
      return;
    }
    // corpo procedural (sem canais) não tem pixel de arquivo a trocar
    if (this.estado !== 'pronta' || this.pedido.canais.length === 0) return;
    let degrau =
      tier === this.tierVivo ? Math.max(this.degrauVivo, degrauDaTela) : degrauDaTela;
    let vez: VezDaCarga = vezDaTela;
    // A VIZINHANÇA: a tela já está servida, e o vizinho armado pede o teto
    // do tier na última vez da fila
    if (vizinho && seguram.tela && tier === this.tierVivo && degrau === this.degrauVivo) {
      const teto = this.degrauPara(tier, Number.POSITIVE_INFINITY, 0);
      if (teto > degrau) {
        degrau = teto;
        vez = VEZ_DA_VIZINHANCA;
      }
    }
    const nadaATrocar = tier === this.tierVivo && degrau === this.degrauVivo;
    // a SUBIDA RECUSADA volta a ser tentada pela mesma política enquanto
    // o corpo segue segurado — sem sair e voltar (B7)
    if (
      !this.recusadoLiberado &&
      tier === this.tierRecusado &&
      degrau === this.degrauRecusado &&
      this.novaSubida.vence(tS)
    ) {
      this.recusadoLiberado = true;
    }
    const recusado =
      !this.recusadoLiberado && tier === this.tierRecusado && degrau === this.degrauRecusado;
    if (this.lugar) this.lugar.prazoS = this.prazoDoTeto(tier, this.degrauEmVoo);
    if (this.lugar && !this.lugar.descendo) {
      // NA FILA, nada desceu ainda: o lote segue o pedido de agora, ou sai
      if (nadaATrocar || recusado) {
        this.cancelarEmVoo();
        return;
      }
      this.tierEmVoo = tier;
      this.degrauEmVoo = degrau;
      this.fila.mudarVez(this.lugar, vez, diametroPx);
      return;
    }
    if (this.lugar) {
      // contra o lote EM VOO: dois cliques no mesmo tier não abrem dois
      // pedidos, e a subida de degrau em voo pousa antes da próxima — a
      // não ser a da VIZINHANÇA, que ninguém mais pede: essa para
      if (tier === this.tierEmVoo) {
        if (degrau === this.degrauEmVoo) {
          this.fila.mudarVez(this.lugar, vez, diametroPx);
          return;
        }
        if (this.lugar.vez !== VEZ_DA_VIZINHANCA) return;
        this.cancelarEmVoo();
      }
      // VOLTAR AO TIER QUE JÁ ESTÁ NA TELA É CANCELAR o que está no ar:
      // ninguém o espera mais — a geração nova o invalida. É a lição do
      // `reassarMundo` (21/08) num corpo só. Fora da tela quem cancela é
      // o `aoSoltar`, que não olha tier nenhum: sem segurador, nenhum
      // lote tem dono.
      else if (tier === this.tierVivo) this.cancelarEmVoo();
    }
    if (nadaATrocar || recusado) return;
    this.pedir(tier, degrau, vez, diametroPx);
  }

  /** os pixels na tela são de que degrau (0: nenhum) — a sonda da aproximação */
  get degrauNaTela(): number {
    return this.degrauVivo;
  }

  /** o degrau que a imagem igual exige agora (T, sem a margem) — a sonda */
  get degrauPrecisoNaTela(): number {
    return this.degrauPreciso;
  }

  /**
   * O degrau de um diâmetro pedido: o TETO do tier (o maior alvo entre os
   * canais deste corpo) a partir de `limiarPx`, o piso abaixo. O teto é um
   * número só para o foco (infinito) e para o close: virar destino de um
   * corpo já carregado no teto não baixa nada de novo.
   */
  private degrauPara(tier: QualityLevel, diametroPx: number, limiarPx: number): number {
    if (!(diametroPx >= limiarPx)) return PISO_DA_TELA_PX;
    const { rede, canais } = this.pedido;
    let teto = PISO_DA_TELA_PX;
    for (const c of canais) {
      teto = Math.max(teto, alvoDePixels(tier, c.canal, rede.maxTextureSize, c.assunto));
    }
    return teto;
  }

  /**
   * O MAIOR DEGRAU QUE CHEGA A TEMPO de servir ao filme (27/12), pela
   * velocidade que a fila mediu: pronto antes de o corpo se ver grande. Sem
   * nenhum assim (um salto, por exemplo), o maior que chegue no primeiro quarto
   * desse trecho, ou o menor que chegue até o meio; e se nem esse, o que já está
   * na tela — os bytes ficam para o próximo corpo, em vez de serem
   * cortados no corte. Com linha boa, linha por medir ou filme parado é o teto,
   * como sempre.
   */
  private degrauQueChega(tier: QualityLevel, teto: number, prazo: PrazoDoFilme): number {
    const v = this.fila.bytesPorMs * 1000;
    const jaVem = Math.max(this.degrauVivo, PISO_DA_TELA_PX);
    // longe de se ver grande a memória fica só com o piso, até faltar o que a
    // fila leva para descer: em linha boa, os 20 s de sempre
    if (prazo.tetoS > TETO_ANTES_DA_VISTA_S && !(v && prazo.tetoS < TETO_ANTES_DA_VISTA_S + TETOS_NA_FRENTE_BYTES / v)) {
      return jaVem;
    }
    if (!v || !this.manifest || prazo.fimS === Number.POSITIVE_INFINITY) return teto;
    // o que ainda não se vê grande chega ANTES de se ver, com folga para o que
    // passa à frente na linha (som, ladrilhos): a troca não acontece em quadro
    const antesS = prazo.tetoS * FOLGA_DO_PRAZO;
    const cedoS = prazo.tetoS + (prazo.fimS - prazo.tetoS) / 4;
    const ateOMeioS = (prazo.tetoS + prazo.fimS) / 2;
    let cedo = 0;
    let menor = 0;
    for (let d = teto; d > jaVem; d /= 2) {
      const s = this.bytesDoLote(tier, d) / v;
      if (s <= antesS) return d;
      if (s <= cedoS) cedo ||= d;
      if (s <= ateOMeioS) menor = d;
    }
    // só o piso se troca em quadro: quem entrou acima dele fica como entrou
    return this.degrauVivo > PISO_DA_TELA_PX ? jaVem : cedo || menor || jaVem;
  }

  /**
   * A ordem de um teto na fila: o prazo dele mais o que ele leva para descer, para
   * que o leve (Calisto, 0,3 MB) não espere atrás de um pesado de prazo parecido.
   */
  private prazoDoTeto(tier: QualityLevel, degrau: number): number {
    if (!this.prazo) return 0;
    const v = this.fila.bytesPorMs * 1000;
    return this.prazo.tetoS + (v ? this.bytesDoLote(tier, degrau) / v : 0);
  }

  /** os bytes de um lote deste corpo, pelo manifest em mãos (0 sem ele) */
  private bytesDoLote(tier: QualityLevel, degrau: number): number {
    const { corpo, canais, rede } = this.pedido;
    let bytes = 0;
    for (const c of canais) {
      bytes += escolherVariante(
        this.manifest?.entradas ?? [], corpo, c.canal, alvoDoLote(tier, c, rede.maxTextureSize, degrau)
      )?.bytes ?? 0;
    }
    return bytes;
  }

  /**
   * O LOTE EM VOO PERDE O DONO — a geração nova o invalida (quem chegar
   * é descartado) e o aborto corta os bytes que ainda estão descendo.
   * As duas metades andam juntas: sem a geração, um lote abortado
   * poderia pousar; sem o aborto, um lote invalidado continua custando
   * banda. Um `abort()` depois de a carga terminar é inócuo. E o lote
   * sai da fila, esperando ou no ar: a vez dele passa adiante.
   */
  private cancelarEmVoo(): void {
    this.interromper();
    this.tierEmVoo = null;
    this.degrauEmVoo = 0;
    const lugar = this.lugar;
    this.lugar = null;
    if (lugar) this.fila.sair(lugar);
  }

  /** a subida de degrau, esperando ou no ar, deixou de servir ao corpo (a Lua que passou aos ladrilhos) */
  largarSubida(): void {
    if (this.estado === 'pronta' && this.lugar && this.degrauEmVoo > this.degrauVivo) this.cancelarEmVoo();
  }

  /**
   * O LOTE NO AR PARA, mas o pedido fica: a geração nova invalida o que
   * chegar e o aborto corta os bytes. É o que a fila chama quando um
   * destino passa à frente da vizinhança — ela volta a esperar a vez.
   */
  private interromper(): void {
    this.geracao += 1;
    this.abortoEmVoo?.abort();
    this.abrirAsQueEsperam();
    this.abortoEmVoo = null;
    this.vigia = null;
  }

  /** o filme, tocando, ainda está longe de mostrar o corpo grande (parado, tudo sobe) */
  private cedoParaSubir(): boolean {
    const p = this.prazo;
    return p !== null && p.fimS !== Number.POSITIVE_INFINITY && p.faltaS > SUBIDA_ANTES_DA_VISTA_S;
  }

  private abrirAsQueEsperam(): void {
    for (const abrir of this.esperamSubir.splice(0)) abrir();
  }

  /**
   * O RELÓGIO DO LOTE NO AR, a cada tick em que alguém segura: o que
   * chegou desde o tick anterior zera o relógio dele. Sem imagem pousada
   * há `ESPERA_PELO_DESTINO_S`, o destino deixa a fila andar; sem byte há
   * `PRAZO_SEM_BYTES_S`, o lote desiste e cai no `catch` de sempre.
   */
  private vigiar(tS: number): void {
    const v = this.vigia;
    const lugar = this.lugar;
    if (!v || !lugar || !v.noAr) return;
    if (v.chegou || v.pousou) this.fila.byteS = tS;
    if (v.byteS === null || v.chegou || v.pousou) v.byteS = tS;
    if (v.pousoS === null || v.pousou) v.pousoS = tS;
    v.chegou = false;
    v.pousou = false;
    // com bytes de outro lote descendo este não está mudo, espera a vez dele no
    // site; derrubado, o piso de Júpiter voltava para o fim da linha (27/12)
    if (tS - Math.max(v.byteS, this.fila.byteS) >= PRAZO_SEM_BYTES_S) v.desistir();
    else if (lugar.vez === VEZ_DO_DESTINO && tS - v.pousoS >= ESPERA_PELO_DESTINO_S) {
      this.fila.parou(lugar);
    }
  }

  /**
   * NINGUÉM SEGURA — o outro lado do gatilho. Devolve na primeira linha
   * que puder: quem não tem nada residente nem nada no ar não está em
   * carência de coisa nenhuma, está simplesmente frio (é o estado dos 30
   * corpos que o visitante nunca visitou).
   */
  private aoSoltar(tS: number): void {
    // PRIMEIRA CARGA EM VOO: nada na tela para preservar. Cancela já —
    // a geração nova invalida o lote, e o `abortar` corta os bytes.
    if (this.estado === 'buscando') {
      this.cancelarEmVoo();
      this.estado = 'fria';
      this.soltoDesde = null;
      // soltar no meio de uma tentativa encerra a sequência, como soltar
      // em 'falhou' (auditoria R3, 1b.4)
      this.recargas = 0;
      this.novaCarga.zerar();
      return;
    }
    // TROCA DE TIER EM VOO: os pixels velhos continuam servindo, então
    // o lote novo é que perde o dono. A carência abaixo julga os velhos.
    if (this.tierEmVoo !== null) this.cancelarEmVoo();
    // nada residente (corpo frio, procedural ou que desistiu): sem relógio
    if (this.vivas.size === 0) {
      this.soltoDesde = null;
      return;
    }
    if (this.soltoDesde === null) {
      this.soltoDesde = tS;
      return;
    }
    if (tS - this.soltoDesde >= CARENCIA_DA_DESCARGA_S) this.descarregar();
  }

  /**
   * A DESCARGA — os texels voltam para a GPU e o corpo volta a 'fria'.
   *
   * A ordem é o espelho exato da troca de ponteiro do `pedir`: `soltar`
   * (os uniforms deixam de apontar) ANTES do `dispose` (os texels
   * somem). Entre as duas linhas nenhum quadro é desenhado.
   *
   * Volta a 'fria' e não a 'falhou': descarregar não é fracasso, e o
   * corpo tem de poder recarregar no primeiro tick em que alguém o
   * segurar de novo — por isso as recargas e o `tierRecusado` também
   * zeram. Quem desistiu de verdade ('falhou') nunca chega aqui, porque
   * não tem texel residente.
   */
  private descarregar(): void {
    this.cancelarEmVoo();
    this.pedido.soltar();
    for (const t of this.vivas.values()) descartarTextura(t);
    this.vivas.clear();
    this.estado = 'fria';
    this.tierVivo = null;
    this.tierEmVoo = null;
    this.tierRecusado = null;
    this.degrauVivo = 0;
    this.degrauRecusado = 0;
    this.recusadoLiberado = false;
    this.novaSubida.zerar();
    this.recargas = 0;
    this.soltoDesde = null;
  }

  private pedir(tier: QualityLevel, degrau: number, vez: VezDaCarga, tamanhoPx: number): void {
    // com o globo já na tela o pedido é de TROCA: o estado continua
    // 'pronta' e os pixels velhos seguem desenhando até o lote chegar
    if (this.estado !== 'pronta') this.estado = 'buscando';
    // corpo procedural: nada a baixar, e a casca nasce no `publicar`
    if (this.pedido.canais.length === 0) {
      this.pedido.publicar(new Map());
      const aquecendo = this.aquecerPrimeiraEntrega();
      if (!aquecendo) {
        this.estado = 'pronta';
        return;
      }
      // a espera não tem lote: só o soltar (`cancelarEmVoo`) e o dispose a vencem
      const minha = this.geracao;
      void aquecendo.then(() => {
        if (!this.disposto && minha === this.geracao) this.estado = 'pronta';
      });
      return;
    }
    // um pedido novo cancela o anterior — a geração já o invalidava, e
    // agora os bytes dele também param
    this.cancelarEmVoo();
    this.tierEmVoo = tier;
    this.degrauEmVoo = degrau;
    // o lote espera a vez dele; a fila manda descer (`baixar`), talvez já
    const lugar: LugarNaFila = {
      vez,
      tamanhoPx,
      primeiro: this.primeiroNaFila,
      piso: this.estado === 'buscando',
      prazoS: this.estado === 'buscando' ? this.prazo?.faltaS ?? 0 : this.prazoDoTeto(tier, degrau),
      naRede: false,
      chegada: 0,
      descendo: false,
      parado: false,
      comecar: () => this.baixar(lugar),
      interromper: () => {
        if (this.lugar === lugar) this.interromper();
      },
    };
    this.lugar = lugar;
    this.fila.entrar(lugar);
  }

  /** a fila mandou descer: o lote pedido (`tierEmVoo`, `degrauEmVoo`) vai à rede */
  private baixar(lugar: LugarNaFila): void {
    const tier = this.tierEmVoo;
    if (this.disposto || this.lugar !== lugar || tier === null) return;
    const degrau = this.degrauEmVoo;
    this.desceDesdeMs = performance.now();
    const daPrimeiraVez = this.estado !== 'pronta';
    const { corpo, canais, rede, publicar } = this.pedido;
    // o MESMO manifest que a carga lê (o cache): guardado aqui por um ramo
    // ao lado, para o pouso comparar arquivos sem um passo a mais na carga
    if (!this.manifest) {
      manifestDasOpcoes(rede).then(
        (m) => {
          this.manifest = m;
        },
        () => {}
      );
    }
    const aborto = new AbortController();
    this.abortoEmVoo = aborto;
    const minha = ++this.geracao;
    const vencida = () => this.disposto || minha !== this.geracao;
    // O PRAZO: o lote mudo desiste por aqui, mesmo que o carregador não
    // obedeça ao aborto — e o que chegar depois é descartado lá dentro
    let desistiu = false;
    let cair: (erro: Error) => void = () => {};
    const prazo = new Promise<never>((_, rejeitar) => {
      cair = rejeitar;
    });
    const vigia: VigiaDoLote = {
      naRede: canais.length,
      noAr: false,
      chegou: false,
      pousou: false,
      byteS: null,
      pousoS: null,
      desistir: () => {
        desistiu = true;
        aborto.abort();
        cair(new Error(`${corpo}: nenhum byte há ${PRAZO_SEM_BYTES_S} s`));
      },
    };
    this.vigia = vigia;
    const carregar = rede.carregarTextura ?? carregarPelaRede;
    let primeiroByteMs = Number.NaN;
    const urgente = daPrimeiraVez && this.prazo !== null && this.prazo.faltaS < PISO_URGENTE_S;
    const vigiado: CarregadorDeTextura = (url, sinal, _aoChegar, aVez) => {
      const vez = this.fila.vezNoFundo(() => lugar.piso || lugar.vez === VEZ_DO_DESTINO, sinal);
      if (!vez) return descer(url, sinal, aVez);
      esperouNoFundo = true;
      return vez.then((soltar) => descer(url, sinal, aVez, soltar).finally(soltar));
    };
    let descendo = 0;
    let esperouNoFundo = false;
    const descer = (
      url: string, sinal?: AbortSignal, aVez?: Parameters<CarregadorDeTextura>[3], soltar?: () => void,
    ) => {
      vigia.noAr = true;
      descendo += 1;
      // a vez é pedida com os bytes desta imagem já inteiros
      let desceu = false;
      const descida = () => {
        if (desceu) return;
        desceu = true;
        vigia.naRede -= 1;
        descendo -= 1;
        soltar?.();
        if (vigia.naRede > 0) {
          // as que faltam esperam a vez delas no fundo: ninguém no ar, o relógio para
          if (descendo === 0) {
            vigia.noAr = false;
            vigia.byteS = null;
            vigia.pousoS = null;
          }
          return;
        }
        const bytes = this.bytesDoLote(tier, degrau);
        const ms = performance.now() - primeiroByteMs;
        // a espera no fundo não é linha lenta, e o filme aberto depois a leria assim
        if (!esperouNoFundo && bytes >= LOTE_QUE_MEDE_BYTES && ms > 0) this.fila.bytesPorMs = bytes / ms;
        this.fila.saiuDaRede(lugar);
      };
      return carregar(
        url,
        sinal,
        () => {
          vigia.chegou = true;
          this.passos++;
          if (Number.isNaN(primeiroByteMs)) primeiroByteMs = performance.now();
        },
        aVez &&
          ((aoAndar) => {
            descida();
            // a primeira imagem é a pequena, que não espera
            if (daPrimeiraVez || !this.cedoParaSubir()) return aVez(aoAndar);
            // guardada, ela não está muda: o relógio do lote para com a rede dele
            if (vigia.naRede <= 0) vigia.noAr = false;
            return new Promise<void>((abrir) => this.esperamSubir.push(abrir)).then(() => {
              vigia.noAr = true;
              vigia.chegou = true;
              return aVez(aoAndar);
            });
          }),
        urgente
      ).then((tex) => {
        descida();
        vigia.pousou = true;
        this.passos++;
        return tex;
      });
    };
    /** o lote saiu (pousou ou caiu): a vez dele passa adiante */
    const sair = () => {
      this.tierEmVoo = null;
      this.degrauEmVoo = 0;
      this.lugar = null;
      if (this.abortoEmVoo === aborto) this.abortoEmVoo = null;
      if (this.vigia === vigia) this.vigia = null;
      this.fila.sair(lugar);
    };
    /**
     * O QUE JÁ DESCEU APARECE (27/12): no foco do Atlas, subindo de degrau, cada
     * imagem troca a sua assim que está na placa — a cor da Terra esperava as
     * nuvens, 9 MB, por 45 s numa linha de 3 Mb/s. A que sai é devolvida na hora:
     * o pico de memória é o de uma imagem, não o do lote. Quem publica recebe
     * sempre o conjunto inteiro. O filme segue com a troca de uma vez só: lá ela
     * tem hora marcada.
     */
    const aoPousar = (canal: string, tex: THREE.Texture): boolean => {
      const antes = this.vivas.get(canal);
      if (!antes || !this.noFoco || this.estado !== 'pronta' || tier !== this.tierVivo) return false;
      this.vivas.set(canal, tex);
      publicar(new Map(this.vivas));
      descartarTextura(antes);
      return true;
    };
    void Promise.race([
      carregarCanaisDoCorpo(
        corpo,
        canais,
        { ...rede, carregarTextura: vigiado },
        tier,
        () => vencida() || desistiu,
        aborto.signal,
        degrau,
        this.vez,
        aoPousar
      ),
      prazo,
    ])
      .then((porCanal) => {
        // cancelada no caminho: o lote já foi descartado lá dentro
        if (!porCanal) return;
        // e o microtask entre a chegada e esta linha ainda cabe um
        // `dispose()` do Director ou um clique num terceiro tier — o
        // lote não fica sem dono
        if (vencida()) {
          for (const [canal, t] of porCanal) if (this.vivas.get(canal) !== t) descartarTextura(t);
          return;
        }
        // ---- A TROCA DE PONTEIRO: síncrona, sem um `await` no meio ---
        // publicar ANTES de descartar; entre as duas linhas nenhum
        // quadro é desenhado, então nenhum material aponta para um texel
        // já devolvido à GPU
        publicar(porCanal);
        for (const [canal, t] of this.vivas) if (porCanal.get(canal) !== t) descartarTextura(t);
        this.vivas = porCanal;
        // ---- fim da troca -------------------------------------------
        this.tierRecusado = null;
        this.degrauRecusado = 0;
        this.recusadoLiberado = false;
        this.novaSubida.zerar();
        this.novaCarga.zerar();
        this.recargas = 0;
        /** os pixels pousados viram os da tela */
        const assentar = () => {
          this.tierVivo = tier;
          this.degrauVivo = degrau;
          // o PISO DA PRIMEIRA CARGA com a tela pedindo mais: se os arquivos
          // do alvo são os mesmos (o maior do manifest já cabe no piso, como
          // em Fobos), o pouso já É o alvo e não há subida; senão ela sai no
          // tick seguinte, e o corpo segue carregando até lá
          if (daPrimeiraVez && this.degrauPedido > degrau) {
            if (this.mesmosArquivos(tier, degrau, this.degrauPedido)) {
              this.degrauVivo = this.degrauPedido;
            } else this.subindoDoPiso = true;
          }
          this.estado = 'pronta';
        };
        // A PRIMEIRA ENTREGA espera os programas dos materiais que o
        // `publicar` acabou de criar: até lá o estado segue 'buscando' (o
        // corpo carregando, fora da tela). O lote sai da fila já — a espera
        // não é lote mudo para o `vigiar` — e o soltar ou o dispose na espera
        // a vencem pela geração. As trocas de tier usam os mesmos materiais.
        const aquecendo = daPrimeiraVez ? this.aquecerPrimeiraEntrega() : null;
        if (!aquecendo) {
          assentar();
          sair();
          return;
        }
        sair();
        void aquecendo.then(() => {
          if (!vencida()) assentar();
        });
      })
      .catch(() => {
        if (vencida()) return;
        sair();
        // abortada pela SESSÃO (desistência, dispose): não é recarga
        // perdida nem aviso — a sessão acabou
        if (rede.sinal?.aborted) return;
        const etiqueta = this.pedido.etiqueta ?? corpo;
        if (daPrimeiraVez) {
          const r = estadoAposFalha(this.recargas, etiqueta, this.pedido.oQueNaoNasce);
          this.recargas = r.recargas;
          this.estado = r.texturas;
          return;
        }
        // a nova tentativa da subida recusada que CAI: recusada de novo na
        // hora e calada, e o relógio segue a mesma sequência
        if (this.recusadoLiberado && tier === this.tierRecusado && degrau === this.degrauRecusado) {
          this.recusadoLiberado = false;
          return;
        }
        // A TROCA QUE CAI não é sentença nem véu: o corpo continua com
        // os pixels que tem. A política de recarga é a mesma da primeira
        // carga (uma falha não é sentença), e o aviso é OUTRO porque a
        // verdade é outra — o globo está na tela, no tier de antes.
        if (this.recargas < RECARGAS_ATE_DESISTIR) {
          this.recargas += 1;
          return;
        }
        this.recargas = 0;
        this.tierRecusado = tier;
        this.degrauRecusado = degrau;
        this.recusadoLiberado = false;
        this.novaSubida.zerar();
        console.warn(
          `[${etiqueta}] troca de qualidade falhou ${1 + RECARGAS_ATE_DESISTIR}×; ` +
            `o corpo segue no tier '${this.tierVivo}' (degrau ${this.degrauVivo})`
        );
      });
  }

  /** `aquecerProgramas` pelo renderer ligado à vez deste carregador — para
   *  o corpo aquecer o material que nasce depois (o ar tabelado da Terra) */
  aquecer(objeto: THREE.Object3D): Promise<void> | null {
    return aquecerProgramas(this.vez.quem, objeto);
  }

  /** o que o corpo indica, aquecido; null sem renderer ou sem `aquecer` */
  private aquecerPrimeiraEntrega(): Promise<void> | null {
    if (!this.pedido.aquecer || !this.vez.quem) return null;
    return aquecerProgramas(this.vez.quem, this.pedido.aquecer());
  }

  /** os dois degraus dão os MESMOS arquivos em todos os canais neste tier?
   *  Pelo mesmo caminho da carga (`alvoDoLote` → `escolherVariante`); sem
   *  manifest em mãos, não — e a subida decide pela troca de sempre. */
  private mesmosArquivos(tier: QualityLevel, a: number, b: number): boolean {
    const m = this.manifest;
    if (!m) return false;
    const { corpo, canais, rede } = this.pedido;
    const arquivo = (c: CanalPedido, degrau: number) =>
      escolherVariante(m.entradas, corpo, c.canal, alvoDoLote(tier, c, rede.maxTextureSize, degrau))
        ?.arquivo;
    return canais.every((c) => arquivo(c, a) === arquivo(c, b));
  }

  /**
   * O LOTE DO TETO QUE FALTA (a capa da chegada pela Terra): os bytes do
   * manifest dos arquivos do teto do tier e, se é ele que já desce, desde
   * quando. `null` com o teto já na tela ou sem manifest em mãos.
   */
  loteDoTeto(): { bytes: number; desdeMs: number } | null {
    const m = this.manifest;
    if (!m) return null;
    const tier = this.pedido.rede.tier();
    const teto = this.degrauPara(tier, Number.POSITIVE_INFINITY, 0);
    if (this.estado === 'pronta' && tier === this.tierVivo && this.mesmosArquivos(tier, this.degrauVivo, teto)) {
      return null;
    }
    const bytes = this.bytesDoLote(tier, teto);
    const desce =
      this.lugar?.descendo === true && tier === this.tierEmVoo && this.mesmosArquivos(tier, this.degrauEmVoo, teto);
    return { bytes, desdeMs: desce ? this.desceDesdeMs : Number.NaN };
  }

  dispose(): void {
    this.disposto = true;
    this.subindoDoPiso = false;
    // o que ainda está descendo para uma cena que morreu para de descer,
    // e o que esperava a vez sai da fila
    this.cancelarEmVoo();
    for (const t of this.vivas.values()) descartarTextura(t);
    this.vivas.clear();
  }
}
