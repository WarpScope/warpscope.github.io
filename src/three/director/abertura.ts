// ============================================================
// A CENA EM QUE A VISITA ABRE, LIDA NA CARGA (19/11/2026). A camada WebGPU
// da galáxia nasce na carga, em paralelo com ela, quando a regra
// (`camadaWebgpuQuerida`) a quer já na abertura: o nascimento congela a
// tela por instantes, e na carga isso fica escondido no carregamento. Na
// carga a câmera ainda está no lugar provisório do engine: quem a põe no
// lugar é o `useDirector`, DEPOIS do `init`, pela URL. Aqui a mesma URL, na
// MESMA precedência de lá (`?pos=` > `?atlas=1`/`?foco=` > `?t=`/`?play=` >
// a intro do filme escolhido), vira a cena que a regra lê.
// ============================================================
import { filmeDe, soPorLink } from '../cinematic/filme';
import type { EntradaDaBusca } from '../../lib/buscaEstrelas';
import { UA_POR_PC } from '../../lib/unidades';
import type { CenaDaCamada } from '../world/galaxy';

/** O endereço como a visita chegou, e se ela nasceu de um recomeço com lugar. */
export interface ChegadaDaVisita {
  search: string;
  /** o `search` sem as portas do recomeço (`pos`, `look`, `recomeco`) */
  limpo: string;
  comLugarDoRecomeco: boolean;
}

/**
 * A CHEGADA, sobre a string (auditoria rodada 3, 1b.3). Só a marca
 * `recomeco` (escrita pelo "Tentar novamente" junto com o lugar) tira o
 * lugar do endereço; um `?pos=` digitado à mão fica como está.
 */
export function lerChegada(search: string): ChegadaDaVisita {
  const query = new URLSearchParams(search);
  const comLugarDoRecomeco = query.has('recomeco');
  if (!comLugarDoRecomeco) return { search, limpo: search, comLugarDoRecomeco };
  for (const porta of ['pos', 'look', 'recomeco']) query.delete(porta);
  const resto = query.toString();
  return { search, limpo: resto ? `?${resto}` : '', comLugarDoRecomeco };
}

/**
 * A ENTRADA NA TERRA (`?entrada=terra`, 12/12/2026): uma porta SEMÂNTICA,
 * resolvida dentro do app — o link diz "entre pela Terra" e a pose mora
 * aqui, num lugar só. É a vista `S00-abertura` da apresentação
 * (`sobre/vistas.ts`) SEM `q=` (quem chega pelo botão fica na política de
 * qualidade de sempre) e SEM `noorbitas` (camada é da sessão). As fatias
 * seguintes escolhem a pose pela proporção da tela e pela qualidade.
 */
export const ENTRADA_NA_TERRA = {
  /** as portas de URL que a pose usa, com os valores da vista */
  portas: {
    foco: 'terra',
    ver: 'corpo',
    d: '1.064',
    lente: 'redonda',
    cam: '0.319379,-0.5488852,-0.6721628,0.3806826,1.186824,1',
  },
  /** a data da foto (luz dourada), pinada só nesta chegada */
  jd: 2461382.548,
  /**
   * as camadas que a chegada esconde sem tocar na URL (`useEspelhoDaUrl`,
   * `ceuDaChegada`): as linhas de órbita (as dos cometas também) e os nomes
   * de astros no céu (13/12, pedido do dono: a chegada é cinema; na
   * exploração as linhas voltam)
   */
  camadasQuietas: ['noorbitas', 'nocometas', 'nonomes'],
} as const;

/**
 * A TELA ESTREITA (fatia 4): abaixo desta proporção (`camera.aspect`) a pose
 * da mesa deixa o Sol fora do quadro — ele fica ~26° ao lado da mira, e o
 * campo horizontal de 58° de altura só o alcança de ~1,1 para cima, colado
 * na borda. O telefone em pé (0,46) e o tablet em pé (0,75) usam a pose
 * própria, com o Sol a ~4° do centro.
 */
export const ASPECTO_DA_TELA_ESTREITA = 1.25;

/**
 * AS POSES DA ENTRADA (fatia 4; Alta em 13/12), mesma data, por proporção e
 * por nível. Em pé: o Sol no alto, dentro do quadro (x 0,62, y 0,17), a câmera
 * no mesmo lugar da mesa levada até o Sol a 3° abaixo do horizonte local,
 * as nuvens douradas do terminador na metade de baixo. Leve
 * (`performance`: Terra clássica, mapas de 1024, sem relevo nem nuvem de
 * volume; 13/12): a Terra INTEIRA de manhã sobre a Ásia e a Oceania — a
 * câmera sobre 12° N, 108° L, olhando o centro, norte para cima, o Sol atrás
 * e à direita (62° de fase: China, Japão, Indonésia e Austrália de dia, a
 * Índia no terminador). Na mesa a 2,6 raios, livre do relógio e da barra; em
 * pé a 4,4, a largura da tela. SEM `lente`: vale a do nível (nenhuma), a
 * entrada não força uma lente cara. Nesta data o miolo da Via Láctea fica a
 * ~12° do Sol: ele só entra no quadro com a Terra em crescente
 * (capturas/entrada-1212/f9-*.png).
 */
const CAM_DA_ASIA_DE_MANHA = '-0.035895,-0.434642,-0.072933,0.896927,0,1';
const POSES_DA_ENTRADA = {
  emPe: { ...ENTRADA_NA_TERRA.portas, cam: '0.413884,-0.468863,-0.737861,0.253829,1.144129,1' },
  leve: { foco: 'terra', ver: 'corpo', d: '3.0', cam: CAM_DA_ASIA_DE_MANHA },
  leveEmPe: { foco: 'terra', ver: 'corpo', d: '4.4', cam: CAM_DA_ASIA_DE_MANHA },
  // Alta (13/12): sem ladrilhos, relevo nem nuvem de volume, mapas de 2048 —
  // a 408 km as nuvens viram borrão sépia. Na mesa a mesma Terra inteira do
  // modo leve, um pouco maior (2,5 raios), com o terminador dourado; em pé,
  // de 1,5 raios, o limbo em arco (capturas/entrada-1212/f8-alta*.png, f9-alta*)
  alta: { ...ENTRADA_NA_TERRA.portas, d: '2.9', cam: CAM_DA_ASIA_DE_MANHA },
  altaEmPe: { ...ENTRADA_NA_TERRA.portas, d: '1.5', cam: '0.436155,-0.542788,-0.688397,0.203124,0.904261,1' },
  // tela baixa (telefone deitado, 13/12): a mesma Terra inteira mais longe, entre a barra e a fileira do relógio
  leveBaixa: { foco: 'terra', ver: 'corpo', d: '4.0', cam: CAM_DA_ASIA_DE_MANHA },
  altaBaixa: { ...ENTRADA_NA_TERRA.portas, d: '4.0', cam: CAM_DA_ASIA_DE_MANHA },
} as const;

/**
 * A TELA BAIXA, em px de CSS: o mesmo limiar da fileira compacta do relógio
 * (06-responsivo.css, `max-height: 480px`). Ali a Terra inteira da mesa
 * encosta na barra de cima e a fileira cobre a base dela.
 */
export const ALTURA_DA_TELA_BAIXA = 480;

/** as portas de URL da pose da entrada para esta tela (proporção e altura em px de CSS) e este nível */
export function portasDaEntrada(
  aspecto: number,
  nivel: string,
  alturaCss = Infinity
): Readonly<Record<string, string>> {
  const estreita = aspecto < ASPECTO_DA_TELA_ESTREITA;
  const baixa = !estreita && alturaCss <= ALTURA_DA_TELA_BAIXA;
  if (nivel === 'performance') {
    return estreita ? POSES_DA_ENTRADA.leveEmPe : baixa ? POSES_DA_ENTRADA.leveBaixa : POSES_DA_ENTRADA.leve;
  }
  if (nivel === 'alta') {
    return estreita ? POSES_DA_ENTRADA.altaEmPe : baixa ? POSES_DA_ENTRADA.altaBaixa : POSES_DA_ENTRADA.alta;
  }
  return estreita ? POSES_DA_ENTRADA.emPe : ENTRADA_NA_TERRA.portas;
}

/**
 * ONDE O SOL E O LIMBO APARECEM NA CHEGADA (frações da tela, de cima; o
 * limbo no meio da largura), para a capa do nascer terminar o clarão e o
 * horizonte ali (`ChegadaDaCena`; medidos nas fotos de 13/12,
 * capturas/entrada-1212/f10-*): só nas poses de Cinema, com o Sol no
 * quadro. Leve e Alta chegam na Terra inteira, sem Sol à vista.
 */
export function solDaChegada(
  aspecto: number,
  nivel: string
): { sol: readonly [number, number]; horizonte: number } | null {
  if (nivel === 'performance' || nivel === 'alta') return null;
  return aspecto < ASPECTO_DA_TELA_ESTREITA
    ? { sol: [0.62, 0.17], horizonte: 0.48 }
    : { sol: [0.72, 0.17], horizonte: 0.51 };
}

/**
 * A lente que o fim da carga vai pedir (`useDirector`): a da pose da entrada,
 * senão a do `?lente=`. O aquecimento de shaders a lê para compilar as
 * estrelas já com ela — elas trocam de programa com a lente.
 */
export function lenteDaChegada(search: string, aspecto: number, nivel: string): string | null {
  const pose: Readonly<Record<string, string>> = entradaPedida(search) ? portasDaEntrada(aspecto, nivel) : {};
  return pose.lente ?? new URLSearchParams(search).get('lente');
}

/**
 * A porta pedida — e ela PERDE para qualquer porta de lugar (`?pos=`,
 * `?atlas`, `?foco=`, `?t=`, `?play=`): o link copiado de dentro do Atlas
 * leva `atlas=1&foco=…` junto do `entrada` que ficou no endereço, e é o
 * lugar copiado que tem de reabrir.
 */
export function entradaPedida(search: string): 'terra' | null {
  const query = new URLSearchParams(search);
  if (query.get('entrada') !== 'terra') return null;
  for (const porta of ['pos', 'atlas', 'foco', 't', 'play']) if (query.has(porta)) return null;
  return 'terra';
}

/**
 * A PARTIDA TOCA O FILME: o fim do boot (`useDirector`) dá `play()` — sem
 * lugar válido (`?pos=` do endereço como chegou, `lugar`), sem Atlas
 * (`?atlas`, `?foco=`) e com `?t=`, `?play=` ou o filme fora do cartaz. O App lê a mesma regra: a
 * tela de carga espera a primeira tomada e o motor anda sem desenhar sob ela.
 */
export function partidaTocaOFilme(search: string, lugar: string): boolean {
  const query = new URLSearchParams(search);
  const pos = (new URLSearchParams(lugar).get('pos') ?? '').split(',').map(Number);
  if (pos.length === 3 && pos.every(Number.isFinite)) return false;
  if (query.has('atlas') || query.get('foco')) return false;
  return comFilmeEmCena(query);
}

/** `?t=`, `?play=` ou o filme fora do cartaz, que não tem capa de onde partir:
 *  sozinho ele abre parado no começo. A entrada pela Terra ganha dele. */
function comFilmeEmCena(query: URLSearchParams): boolean {
  return query.has('t') || !!query.get('play') || (!query.has('entrada') && soPorLink(query.get('filme')));
}

/** as portas de lugar que o espelho da URL escreve (`urlComMomento`) e que calam a entrada */
const PORTAS_DO_LUGAR = ['pos', 'look', 'atlas', 'foco', 'ver', 'd', 'cam', 'anel', 'jd', 't', 'play'] as const;

/**
 * O ENDEREÇO DA CHEGADA AINDA NÃO MODIFICADA (o "Tentar novamente" depois de
 * a placa cair): a porta da entrada de volta, sem o lugar que o espelho
 * escreveu — a pose (e a data e a lente dela) é escolhida de novo para o
 * nível do recomeço.
 */
export function enderecoDaEntrada(momento: URL): URL {
  const url = new URL(momento);
  for (const porta of PORTAS_DO_LUGAR) url.searchParams.delete(porta);
  url.searchParams.set('entrada', 'terra');
  return url;
}

/** o `search` sem a porta da entrada, para quando a chegada acaba; `null` se ela não está lá */
export function semPortaDaEntrada(search: string): string | null {
  const query = new URLSearchParams(search);
  if (!query.has('entrada')) return null;
  query.delete('entrada');
  const resto = query.toString();
  return resto ? `?${resto}` : '';
}

/**
 * O ENDEREÇO DE UMA VOLTA (`useHistorico`): o lugar de uma entrada antiga do
 * histórico com as preferências de agora (luz, camadas, qualidade, língua),
 * que são da visita e não do lugar.
 */
export function comOLugarDe(agora: string, entrada: string): string {
  const query = new URLSearchParams(agora);
  const daEntrada = new URLSearchParams(entrada);
  for (const porta of [...PORTAS_DO_LUGAR, 'fov', 'freeze', 'entrada', 'filme']) {
    const valor = daEntrada.get(porta);
    if (valor === null) query.delete(porta);
    else query.set(porta, valor);
  }
  const resto = query.toString();
  return resto ? `?${resto}` : '';
}

let chegada: ChegadaDaVisita | null = null;

/**
 * A chegada desta página, lida UMA vez (o recarregar a zera). Na
 * primeira leitura, se veio de um recomeço com lugar, o lugar sai do
 * endereço: um F5 ou o endereço copiado da barra não reabrem o voo livre
 * velho, e a página que cair de novo volta ao começo em vez de ao mesmo
 * lugar, em laço. O boot e a camada da carga leem o lugar daqui, do
 * endereço como chegou.
 */
export function chegadaDaVisita(): ChegadaDaVisita {
  if (chegada) return chegada;
  chegada = lerChegada(window.location.search);
  if (chegada.comLugarDoRecomeco) {
    const { pathname, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${chegada.limpo}${hash}`);
  }
  return chegada;
}

/**
 * A cena de abertura. `alvoDoFoco` resolve o `?foco=` como o `useDirector`
 * (o índice da busca e o atalho dos anéis). `?pos=` é voo livre;
 * `?atlas`/`?foco=` é o Atlas — na estrela ou no lugar do céu enquadrado
 * (todos a mais de 1 pc: a distância deles), no corpo pela distância dele
 * (o exoplaneta, longe; os do Sistema Solar, em casa) ou sem foco, em casa.
 * Sem eles é o filme escolhido em cena: tocando (`?t=`/`?play=`) ou na intro.
 */
export function cenaDaAbertura(
  search: string,
  alvoDoFoco: (foco: string) => EntradaDaBusca | null
): CenaDaCamada {
  const query = new URLSearchParams(search);
  const revealT = filmeDe(query.get('filme')).revealT;
  const pos = (query.get('pos') ?? '').split(',').map(Number);
  if (pos.length === 3 && pos.every(Number.isFinite)) {
    return { fase: 'free', revealT, dHomePc: Math.hypot(pos[0], pos[1], pos[2]) };
  }
  const foco = query.get('foco') ?? (entradaPedida(search) ? ENTRADA_NA_TERRA.portas.foco : null);
  if (query.has('atlas') || foco) {
    const alvo = foco ? alvoDoFoco(foco) : null;
    const p = alvo?.tipo === 'estrela' ? alvo.estrela : alvo?.tipo === 'lugar' ? alvo.lugar : null;
    // o corpo pela distância dele: o exoplaneta está na anfitriã (20/11/2026)
    const dCorpo = alvo?.tipo === 'corpo' && Number.isFinite(alvo.corpo.rUA) ? alvo.corpo.rUA / UA_POR_PC : 0;
    return { fase: 'atlas', revealT, dHomePc: p ? Math.hypot(p.x, p.y, p.z) : dCorpo };
  }
  // com filme em cena a regra não lê a distância
  return { fase: comFilmeEmCena(query) ? 'journey' : 'intro', revealT, dHomePc: 0 };
}

/** os catálogos que a carga baixa juntos (`startLoading`): a janela em que a vazão é medida */
const CATALOGOS_DA_CARGA = /\/data\/(stars|galaxy\/dust-density|galaxy\/gaia-ob-proxy-stars)\.bin(\.gz)?$/;
/** janela mais curta que isto (cache, rede local) não mede a rede */
const JANELA_MINIMA_DA_VAZAO_MS = 500;
/** quantas vezes o que resta do teto a Terra precisa passar para a capa não esperar por ela */
const FOLGA_DO_TETO = 2;

type EntradaDeRecurso = Pick<PerformanceResourceTiming, 'name' | 'startTime' | 'responseEnd' | 'transferSize'>;

/**
 * A VAZÃO DA REDE (bytes/ms) medida nos catálogos da carga: tudo que desceu
 * da própria origem dentro da janela deles, sobre a janela. `null` sem dado
 * confiável — catálogo vindo do cache (0 bytes) ou janela curta demais.
 */
export function vazaoDosCatalogos(entradas: readonly EntradaDeRecurso[], origem: string): number | null {
  const daCasa = entradas.filter((e) => e.name.startsWith(`${origem}/`));
  const catalogos = daCasa.filter((e) => CATALOGOS_DA_CARGA.test(new URL(e.name).pathname));
  if (catalogos.length === 0 || catalogos.some((e) => !(e.transferSize > 0))) return null;
  const inicio = Math.min(...catalogos.map((e) => e.startTime));
  const fim = Math.max(...catalogos.map((e) => e.responseEnd));
  if (!(fim - inicio >= JANELA_MINIMA_DA_VAZAO_MS)) return null;
  let bytes = 0;
  for (const e of daCasa) if (e.startTime >= inicio && e.responseEnd <= fim) bytes += e.transferSize;
  return bytes / (fim - inicio);
}

/**
 * A TERRA NÃO CHEGA NO TETO DA CAPA? O tempo que o lote do teto ainda pede
 * (bytes sobre a vazão, menos o que ele já desce) passa de `FOLGA_DO_TETO`
 * vezes o que resta do teto. É um piso do tempo verdadeiro — a vazão é a da
 * rede inteira, e os ladrilhos e as nuvens finas nem contam —, então só diz
 * sim quando é certo; sem vazão, sem lote ou sem teto, não.
 */
export function semFolgaNoTeto(
  bytesDoLote: number,
  bytesPorMs: number | null,
  msDesdeOLote: number,
  restanteMs: number
): boolean {
  if (bytesPorMs === null || !(bytesPorMs > 0) || !(bytesDoLote > 0) || !(restanteMs > 0)) return false;
  const precisaMs = bytesDoLote / bytesPorMs - (msDesdeOLote > 0 ? msDesdeOLote : 0);
  return precisaMs > FOLGA_DO_TETO * restanteMs;
}
