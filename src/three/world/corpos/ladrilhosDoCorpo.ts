import * as THREE from 'three';
import {
  ancestral,
  chaveDoLadrilho,
  direcaoDe,
  filhos,
  janelaNoAncestral,
  janelaNoGlobo,
  ladoEmGraus,
  limitesDoLadrilho,
  OrcamentoLRU,
  raizes,
  selecionarLadrilhos,
  type GradeDeLadrilhos,
  type Ladrilho,
  type VistaDosLadrilhos,
} from '../../../lib/atlas/gradeDeLadrilhos';
import { ANISOTROPIA_DOS_MAPAS, aquecerProgramas, contandoOsBytes, type QuemSobe, type VezDaImagem } from './texturas';

const MIB = 1024 ** 2;
/** fusão de quando um trecho sai da imagem inteira para o primeiro ladrilho */
const FUSAO_MS = 200;
/** fusão de um ladrilho para outro mais fino, no canal que tem `anterior` */
const FUSAO_ENTRE_NIVEIS_MS = 350;
/**
 * A LEVA (canal `junto`, as luzes da noite): o ladrilho da NASA e a imagem
 * inteira têm nitidez e cor de chão diferentes, e um a um eles acendiam como
 * retângulos soltos — 25 s deles a 4 Mbps (medido em 22/12). Por isso a tela
 * pede primeiro a BASE, os ancestrais do `nivelDaBase` (13 cobrem a noite do filme,
 * contra 66 folhas) e nada mais, e fica na imagem inteira até a base estar
 * completa: aí tudo acende junto, e cada folha que chega depois só aguça. Uma
 * resposta presa não segura as outras: sem nada novo na base neste tempo, ou
 * no teto, acende o que já chegou e a fila segue.
 */
const FUSAO_DA_LEVA_MS = 600;
const LEVA_PARADA_MS = 4000;
const TETO_DA_LEVA_MS = 15_000;
/** pré-busca: o cone da tela alargado em ~11,5°, as folhas mais perto da borda, e vagas que ficam livres */
const MARGEM_DO_ANEL_RAD = 0.2;
const LADRILHOS_DO_ANEL = 32;
const FOLGA_DA_PRE_BUSCA = 16;
/**
 * Rede: buscas simultâneas, das quais a fonte externa (a NASA) ocupa no máximo
 * oito — as outras quatro ficam para o que o próprio site serve. Pedido que passa
 * o prazo sem receber nada é falha: um servidor pendurado, antes da resposta ou no
 * meio dela, prendia as vagas para sempre. O prazo do site é folgado para um 3G
 * não derrubar a altura.
 */
const PEDIDOS_SIMULTANEOS = 12;
const PEDIDOS_EXTERNOS = 8;
const PRAZO_EXTERNO_MS = 15_000;
const PRAZO_DO_SITE_MS = 45_000;
const FALHAS_ATE_A_PAUSA = 8;
const PAUSA_MS = 60_000;
export type FaixaDosLadrilhos = 'cinema' | 'padrao' | 'telefone';

/** O que muda de um corpo para outro. */
export interface PerfilDosLadrilhos {
  tetos: Record<FaixaDosLadrilhos, { bytes: number; malhas: number; nivel: number }>;
  /** o pico mais alto acima do raio 1, em raios */
  relevoMaximo: number;
  /** quadrados da malha por lado do ladrilho */
  quadrosPorLado: number;
  /** o nível da BASE da leva (canal `junto`) */
  nivelDaBase: number;
  /** o nível em que o ladrilho passa a valer mais que a imagem inteira; sem ele, sai da largura dela */
  nivelMinimo?: number;
  /** os ladrilhos da raiz ficam todos na placa: girar em volta do corpo nunca volta à imagem inteira */
  raizesResidentes?: boolean;
}

const PERFIL_DA_TERRA: PerfilDosLadrilhos = {
  tetos: {
    cinema: { bytes: 384 * MIB, malhas: 160, nivel: 7 },
    padrao: { bytes: 192 * MIB, malhas: 96, nivel: 7 },
    telefone: { bytes: 96 * MIB, malhas: 40, nivel: 6 },
  },
  relevoMaximo: 0.0014,
  // um vértice a ~2 km na folha de nível 7: 33.792 triângulos com a saia, contra 2.304 na de 32
  quadrosPorLado: 128,
  nivelDaBase: 5,
};

interface CanalDosLadrilhos {
  nome: 'cor' | 'noite' | 'altura';
  url: (ladrilho: Ladrilho) => string;
  /** a imagem inteira, ancestral de todos; sem ela, sem reserva o sampler fica vazio e o peso 0 */
  mapaDoGlobo?: string;
  /** o nível mais fino que a fonte tem; a folha mais funda usa o ancestral dele */
  nivelMaximo?: number;
  /** o índice da fonte: o que não existe não se pede, não é falha e não tem reserva */
  existe?: (ladrilho: Ladrilho) => boolean;
  /** DADO, não imagem: sem espaço de cor, sem mipmaps, filtro linear */
  dado?: boolean;
  /** o dado usa também o canal B (o passo da altura da Lua): sobe em RGBA, e custa o dobro na placa */
  dadoEmRgba?: boolean;
  /** de outro servidor: falhas e pausa à parte, prazo curto e no máximo PEDIDOS_EXTERNOS em voo */
  externo?: boolean;
  /** troca a imagem inteira de uma vez, com a tela coberta, e não ladrilho a ladrilho (`nivelDaBase`) */
  junto?: boolean;
  /** vem na frente em toda malha, sem olhar o Sol (na Terra: a cor de dia, a noite no escuro) */
  principal?: boolean;
  /** texels do vizinho em cada borda da imagem (o canal de dado tem sempre 1) */
  bordaPx?: number;
  /** funde com o ladrilho mais grosso que estava na tela, em vez de trocar direto (`mistura` 0..1) */
  anterior?: { sampler: string; janela: string; mistura: string };
  sampler: string;
  janela: string;
  /** uniform 0..1 da fusão entre a imagem inteira e o ladrilho */
  peso: string;
  passo?: string;
  querPedir?: (cossenoDoSol: number, raioAngular: number) => boolean;
}

interface OpcoesDosLadrilhos {
  grade: GradeDeLadrilhos;
  /** sem perfil, o da Terra */
  perfil?: PerfilDosLadrilhos;
  faixa: FaixaDosLadrilhos;
  canais: readonly CanalDosLadrilhos[];
  superficie: THREE.Mesh;
  material: THREE.ShaderMaterial;
  vertexShader: string;
  fragmentShader: string;
  vez: VezDaImagem;
  /** o renderer; sem `compile`, as malhas compilam no primeiro quadro em que aparecem */
  quemSobe: QuemSobe & Partial<Pick<THREE.WebGLRenderer, 'compile' | 'getRenderTarget' | 'setRenderTarget' | 'properties'>>;
  buscar: (url: string, opcoes: RequestInit) => Promise<Response>;
  decodificar: (blob: Blob, opcoes: ImageBitmapOptions) => Promise<ImageBitmap>;
  agora?: () => number;
}

interface Pedido {
  aborto: AbortController;
  ultimoQuadro: number;
  externo: boolean;
  /** quando saiu, ou quando chegou o último pedaço: o prazo conta o silêncio, não a descida */
  sinalEm: number;
  /** o arquivo desceu inteiro: daqui em diante é decodificação, sem prazo */
  chegou: boolean;
  bitmap?: ImageBitmap;
}

interface Desejo {
  canal: CanalDosLadrilhos;
  ladrilho: Ladrilho;
}

function chaveDoCanal(canal: CanalDosLadrilhos, ladrilho: Ladrilho): string {
  return `${canal.nome}/${chaveDoLadrilho(ladrilho)}`;
}

/**
 * O ladrilho que o canal pede para a folha: ela mesma (ou o ancestral no nível
 * máximo da fonte) e, com índice, o ancestral mais fino que a fonte tem — quantos
 * níveis gerar é escolha dos dados, não do código.
 */
function alvoDoCanal(canal: CanalDosLadrilhos, l: Ladrilho, nivelRaiz: number): Ladrilho {
  const topo = canal.nivelMaximo !== undefined && l.nivel > canal.nivelMaximo ? ancestral(l, canal.nivelMaximo) : l;
  if (!canal.existe) return topo;
  for (let nivel = topo.nivel; nivel >= nivelRaiz; nivel--) {
    const a = ancestral(topo, nivel);
    if (canal.existe(a)) return a;
  }
  return topo;
}

/** `lado`×`lado` quadrados por ladrilho, para a altura levantar o chão, e a saia que tapa a fresta. */
function geometriaComSaia(lado: number): THREE.BufferGeometry {
  const passo = lado + 1;
  const uv: number[] = [];
  const posicoes: number[] = [];
  const saia: number[] = [];
  const indices: number[] = [];
  const vertice = (u: number, v: number, marca: number) => {
    uv.push(u, v);
    posicoes.push(u, v, 0);
    saia.push(marca);
  };
  for (let y = 0; y <= lado; y++) {
    for (let x = 0; x <= lado; x++) {
      vertice(x / lado, y / lado, 0);
      if (x === lado || y === lado) continue;
      const a = y * passo + x;
      indices.push(a, a + 1, a + passo, a + 1, a + passo + 1, a + passo);
    }
  }

  const borda: number[] = [];
  for (let i = 0; i < lado; i++) {
    borda[i] = i;
    borda[i + lado] = i * passo + lado;
    borda[i + 2 * lado] = lado * passo + lado - i;
    borda[i + 3 * lado] = (lado - i) * passo;
  }
  const inicioDaSaia = saia.length;
  for (let i = 0; i < borda.length; i++) {
    const a = borda[i]!;
    const proximo = (i + 1) % borda.length;
    const b = borda[proximo]!;
    vertice(uv[2 * a]!, uv[2 * a + 1]!, 1);
    indices.push(a, inicioDaSaia + i, b, b, inicioDaSaia + i, inicioDaSaia + proximo);
  }

  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    .setAttribute('aSaia', new THREE.Float32BufferAttribute(saia, 1))
    .setIndex(indices);
}

/**
 * O CHÃO QUE SAI numa troca de roupa, desenhado por cima do novo e pesado pela
 * constante da mistura. Puxado um passo de profundidade para vencer o novo sem
 * cintilar, e sem gravá-la: gravada, taparia as nuvens de longe.
 */
export function sairPorCima(m: THREE.Material): void {
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.ConstantAlphaFactor;
  m.blendDst = THREE.OneMinusConstantAlphaFactor;
  m.blendAlpha = 1;
  m.depthWrite = false;
  m.polygonOffset = true;
  m.polygonOffsetFactor = m.polygonOffsetUnits = -1;
}

type MalhaDeLadrilho = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

function soltarMalhas(malhas: MalhaDeLadrilho[]): void {
  for (const malha of malhas) {
    malha.removeFromParent();
    malha.material.dispose();
  }
  malhas.length = 0;
}

export class LadrilhosDoCorpo {
  private readonly opcoes: OpcoesDosLadrilhos;
  private readonly perfil: PerfilDosLadrilhos;
  private readonly agora: () => number;
  private readonly geometria: THREE.BufferGeometry;
  /** bytes de uma imagem da grade na placa, com mipmaps: a unidade das vagas */
  private readonly bytesPorLadrilho: number;
  private readonly malhas: MalhaDeLadrilho[] = [];
  private roupa: {
    material: THREE.ShaderMaterial; fragmentShader: string; malhas: MalhaDeLadrilho[]; saem: MalhaDeLadrilho[];
  } | null = null;
  /** as malhas da roupa de antes, por cima das de agora enquanto a troca funde (`fundirRoupa`) */
  private readonly saindo: MalhaDeLadrilho[] = [];
  private readonly pedidos = new Map<string, Pedido>();
  private readonly prontas = new Map<string, THREE.Texture>();
  /** pedidos em voo que são só do anel fora da tela */
  private readonly preBusca = new Set<string>();
  private readonly tentarDepoisDe = new Map<string, { ate: number; falhou: boolean }>();
  private orcamento = new OrcamentoLRU(0);
  private faixa: FaixaDosLadrilhos | null = null;
  /** falhas seguidas e pausa de cada fonte: a NASA caída não pausa o site */
  private readonly rede = { externo: { falhas: 0, pausaAte: 0 }, site: { falhas: 0, pausaAte: 0 } };
  private andouEm = Number.NaN;
  private quadroDaSubida = -1;
  private descartado = false;
  /** o aquecimento do programa das malhas em curso; enquanto houver, elas não aparecem */
  private aquecendo: Promise<void> | null = null;
  /** a tela da última vista tem todo ladrilho no nível pedido e já fundido (ver `assentados`) */
  private assentadosNaVista = false;
  /** alguma malha da vista ainda espera o primeiro ladrilho do canal `junto`, dentro do teto */
  private faltaNaLeva = false;
  /** a base que falta na vista, desde quando e o último avanço dela; `venceu` = não se espera mais por ela */
  private leva: { chaves: string[]; desde: number; andouEm: number; venceu: boolean } | null = null;
  private fundindoALeva = false;
  /**
   * O corpo é o foco do Atlas: lá não há som, e os ladrilhos dele passam na frente
   * das imagens dos outros corpos. No filme pedem atrás do som (`pedacosDeSom.ts`).
   */
  noFoco = false;
  /** foi o foco, e pode haver pedido daquela hora no ar: sem o foco, o que a vista não pede sai já da linha do destino */
  private foiFoco = false;
  private cobertaPorLadrilhos = false;
  /** as chaves desenhadas no último quadro: o que a troca de nível tem para fundir */
  private desenhadas = new Set<string>();

  /**
   * O SINAL PARA QUEM ESPERA A IMAGEM INTEIRA (a capa da entrada na Terra):
   * com vista, nenhum ladrilho da tela falta no nível dela e nenhum está no
   * meio da fusão. O que já falhou uma vez (404, sem rede, sem vaga) não se
   * espera, nem o que é da fonte em pausa pelas falhas seguidas, nem o que não cabe
   * no teto com a tela já o enchendo: a nova tentativa vem depois, à vista.
   * Sem vista é `false`: o globo ainda não pediu nada.
   */
  get assentados(): boolean {
    return this.assentadosNaVista;
  }

  /** assentados, e nada mais a caminho: nem a Lua inteira grossa, nem o anel da pré-busca */
  get quietos(): boolean {
    return this.assentadosNaVista && this.pedidos.size === 0;
  }

  /** a tela ainda vai trocar a imagem inteira pela leva: a cortina de abertura espera por isto, não pelas folhas */
  get levaPorVir(): boolean {
    return this.faltaNaLeva || this.fundindoALeva;
  }

  /** há ladrilho da vista desenhado, neste ou num nível mais grosso */
  get desenhando(): boolean {
    return this.desenhadas.size > 0;
  }

  /** muda a cada pedaço que chega da rede ou sobe à placa (`EstadoNoPalco.passos`) */
  passos = 0;

  /** quantos ladrilhos a última vista ainda quer e não tem na placa */
  faltam = 0;

  /** a rede ainda entrega: o último pedaço chegou há menos de `LEVA_PARADA_MS` (o primeiro pedido vale como um) */
  get chegando(): boolean {
    return this.agora() - this.andouEm < LEVA_PARADA_MS;
  }

  /**
   * A TELA ESTÁ APAGADA, à espera desta vista inteira (a cortina de abertura
   * do filme): os ladrilhos dela vêm direto, sem a base, que só serve de
   * reserva a quem olha, e sem esperar a imagem inteira; as raízes e o anel
   * só depois que a tela acende, para não dividir a linha com o que ela ainda
   * espera dos outros; nada funde; e o que falhou uma vez ainda se espera.
   */
  telaApagada = false;

  /** todo trecho da tela tem ladrilho em todos os canais: a imagem inteira não aparece em lugar nenhum */
  get cobreATela(): boolean {
    return this.cobertaPorLadrilhos;
  }

  constructor(opcoes: OpcoesDosLadrilhos) {
    this.opcoes = opcoes;
    this.perfil = opcoes.perfil ?? PERFIL_DA_TERRA;
    this.geometria = geometriaComSaia(this.perfil.quadrosPorLado);
    this.bytesPorLadrilho = Math.floor((opcoes.grade.pxDoLadrilho ** 2 * 16) / 3);
    this.agora = opcoes.agora ?? (() => performance.now());
    this.definirFaixa(opcoes.faixa);
  }

  definirFaixa(faixa: FaixaDosLadrilhos): void {
    if (this.descartado || faixa === this.faixa) return;
    this.limparMalhasETexturas();
    this.faixa = faixa;
    this.orcamento = new OrcamentoLRU(this.perfil.tetos[faixa].bytes);
    this.malhas.push(...this.criarMalhas(this.opcoes.material, this.opcoes.fragmentShader));
    this.aquecer();
  }

  /** com `gemeas`, cada malha lê o MESMO ladrilho da gêmea: os objetos de uniform são os dela */
  private criarMalhas(
    base: THREE.ShaderMaterial, fragmentShader: string, gemeas?: readonly MalhaDeLadrilho[]
  ): MalhaDeLadrilho[] {
    const { superficie, vertexShader, canais } = this.opcoes;
    return Array.from({ length: this.perfil.tetos[this.faixa!].malhas }, (_, i) => {
      const uniforms: Record<string, THREE.IUniform> = { ...base.uniforms };
      const proprio = (nome: string, value: unknown) => {
        uniforms[nome] = gemeas?.[i]?.material.uniforms[nome] ?? { value };
      };
      proprio('uJanelaGeografica', new THREE.Vector4());
      for (const canal of canais) {
        proprio(canal.janela, new THREE.Vector4());
        proprio(canal.sampler, null);
        proprio(canal.peso, 0);
        if (canal.passo) proprio(canal.passo, 0);
        if (canal.anterior) {
          proprio(canal.anterior.janela, new THREE.Vector4());
          proprio(canal.anterior.sampler, null);
          proprio(canal.anterior.mistura, 1);
        }
      }
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        depthTest: base.depthTest,
        depthWrite: base.depthWrite,
        depthFunc: base.depthFunc,
        transparent: base.transparent,
        side: base.side,
        // O fantasma do campo lê position cru. Nesta malha o próprio
        // vértice projeta a grade no chão, inclusive no passe só de depth.
        allowOverride: false,
      });
      // os uniforms são os mesmos objetos: o que a base escreve antes de cada desenho vale aqui
      material.onBeforeRender = base.onBeforeRender;
      const malha = new THREE.Mesh(this.geometria, material);
      malha.matrixAutoUpdate = false;
      malha.matrix = superficie.matrix;
      malha.layers.mask = superficie.layers.mask;
      malha.renderOrder = superficie.renderOrder;
      malha.frustumCulled = false;
      malha.visible = false;
      malha.onBeforeRender = (_renderer, cena) => {
        material.colorWrite = cena.overrideMaterial === null;
      };
      superficie.parent!.add(malha);
      return malha;
    });
  }

  /**
   * A TROCA DE MATERIAL SEM PERDER O CHÃO (o ar tabelado que chega com a
   * Terra já na tela): as malhas novas nascem escondidas e compilam; até
   * `vestirRoupa` desenham as de antes, e as texturas são as mesmas. Com
   * `funde`, as de antes ganham uma cópia que sai por cima das novas
   * (`fundirRoupa`): na troca de uma vez só o chão mudava de cor num quadro.
   */
  prepararRoupa(material: THREE.ShaderMaterial, fragmentShader: string, funde = false): Promise<void> | null {
    this.largarRoupa();
    if (this.descartado) return null;
    const malhas = this.criarMalhas(material, fragmentShader);
    const saem = funde ? this.criarMalhas(this.opcoes.material, this.opcoes.fragmentShader, malhas) : [];
    for (const malha of saem) {
      sairPorCima(malha.material);
      malha.layers.set(0);
      malha.renderOrder += 0.1;
    }
    this.roupa = { material, fragmentShader, malhas, saem };
    const espera = [malhas, saem].map((m) => aquecerProgramas(this.opcoes.quemSobe, m[0] ?? null));
    return espera.some((e) => e !== null) ? Promise.all(espera).then(() => undefined) : null;
  }

  /** veste o que `prepararRoupa` compilou; `false` se não há (a faixa mudou no meio) */
  vestirRoupa(): boolean {
    const nova = this.roupa;
    if (!nova) return false;
    this.roupa = null;
    soltarMalhas(this.malhas);
    this.malhas.push(...nova.malhas);
    this.fundirRoupa(1);
    this.saindo.push(...nova.saem);
    this.opcoes.material = nova.material;
    this.opcoes.fragmentShader = nova.fragmentShader;
    if (this.aquecendo) this.aquecer();
    return true;
  }

  /** quanto da troca já andou: a roupa de antes sai com o que falta, e em 1 não há mais dela */
  fundirRoupa(andou: number): void {
    if (andou >= 1) soltarMalhas(this.saindo);
    for (const malha of this.saindo) malha.material.blendAlpha = 1 - andou;
  }

  private largarRoupa(): void {
    if (this.roupa) for (const malhas of [this.roupa.malhas, this.roupa.saem]) soltarMalhas(malhas);
    this.roupa = null;
  }

  /**
   * Compila o par de shaders ao criar as malhas (`aquecerProgramas`, o mesmo
   * da Terra, com o alvo amarrado do composer) e só as mostra quando o driver
   * terminou de ligar: só compilar não bastava, o primeiro quadro com elas
   * esperava a ligação no `getProgramInfoLog` (~0,6 s no telefone, 4G e CPU
   * 4×, medido em 16/12). Uma malha basta, todas partilham o programa. Até
   * lá fica o globo e os pedidos andam. A espera nunca rejeita nem fica
   * pendurada; a que resolve depois de `descartar` ou de outra faixa não vale.
   */
  private aquecer(): void {
    const aquecendo = aquecerProgramas(this.opcoes.quemSobe, this.malhas[0] ?? null);
    this.aquecendo = aquecendo;
    void aquecendo?.then(() => {
      if (this.descartado || this.aquecendo !== aquecendo) return;
      this.aquecendo = null;
      if (this.telaApagada) return;
      // o que subiu na espera nunca apareceu: a fusão começa agora, sem estalo
      const agora = this.agora();
      for (const textura of this.prontas.values()) {
        textura.userData.prontaEm = Math.max(textura.userData.prontaEm as number, agora);
      }
    });
  }

  atualizar(vista: VistaDosLadrilhos | null, quadro: number, sol: THREE.Vector3): void {
    if (this.descartado) return;
    const { perfil } = this;
    const { grade } = this.opcoes;
    const teto = perfil.tetos[this.faixa!];
    const canais = this.opcoes.canais.map((canal) => {
      if (!canal.mapaDoGlobo) return { canal, globo: null, largura: 0, nivelMinimo: grade.nivelRaiz };
      const globo = this.opcoes.material.uniforms[canal.mapaDoGlobo].value as THREE.Texture | null;
      const largura = globo?.userData.largura ?? 0;
      return { canal, globo, largura, nivelMinimo: perfil.nivelMinimo ?? (largura >= 8192 ? 5 : 4) };
    });
    const cor = canais.find(({ canal }) => canal.nome === 'cor')!;
    const gradeDoTeto = { ...grade, nivelMaximo: Math.min(grade.nivelMaximo, teto.nivel) };
    // sem o mapa do globo, só o que se escolheu com a tela apagada, enquanto houver ladrilho na tela
    const selecao = vista && (cor.globo || this.telaApagada || this.desenhando)
      ? selecionarLadrilhos(gradeDoTeto, vista, { maxLadrilhos: teto.malhas, relevoMaximo: perfil.relevoMaximo })
      : null;
    const folhas = selecao?.ladrilhos ?? [];
    const ativas = folhas.some((l) => l.nivel >= cor.nivelMinimo) ? folhas : [];
    // Ordem dos pedidos: o canal principal de cada malha (cor no dia, noite no
    // escuro); depois a cor e a altura das malhas com alguma parte ao Sol; por
    // fim o resto. Com a memória curta o que fica de fora é o fim da fila, e
    // juntos, na ordem das malhas, a altura do lado claro perdia a vaga para a
    // cor do lado escuro e para as luzes da noite onde a máscara é quase zero.
    let semLadrilho = new Map<string, Desejo>();
    const desejosDe = (ladrilhos: readonly Ladrilho[], protegerReservas: boolean) => {
      const base = new Map<string, Desejo>();
      const principais = new Map<string, Desejo>();
      const iluminados = new Map<string, Desejo>();
      const secundarios = new Map<string, Desejo>();
      for (const l of ladrilhos) {
        const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
        const [x, y, z] = direcaoDe((oeste + leste) / 2, (norte + sul) / 2);
        const cossenoDoSol = x * sol.x + y * sol.y + z * sol.z;
        const raioAngular = THREE.MathUtils.degToRad(ladoEmGraus(grade, l.nivel) * Math.SQRT1_2);
        const principal = cossenoDoSol < 0 ? 'noite' : 'cor';
        const aoSol = cossenoDoSol > -Math.sin(raioAngular);
        for (const { canal, nivelMinimo } of canais) {
          const alvo = alvoDoCanal(canal, l, grade.nivelRaiz);
          if (canal.existe?.(alvo) === false) continue;
          // Protege as reservas atuais na placa antes de subir texturas novas.
          const reserva = protegerReservas ? this.reserva(canal, l, quadro) : undefined;
          if (l.nivel < nivelMinimo || reserva?.nivel === alvo.nivel ||
            canal.querPedir?.(cossenoDoSol, raioAngular) === false) continue;
          const naFrente = canal.principal ?? canal.nome === principal;
          if (canal.junto && protegerReservas && naFrente && !reserva && !this.telaApagada) {
            const daBase = alvo.nivel > perfil.nivelDaBase ? ancestral(alvo, perfil.nivelDaBase) : alvo;
            base.set(chaveDoCanal(canal, daBase), { canal, ladrilho: daBase });
          }
          const passagem = naFrente ? principais
            : aoSol && canal.nome !== 'noite' ? iluminados : secundarios;
          passagem.set(chaveDoCanal(canal, alvo), { canal, ladrilho: alvo });
        }
      }
      if (protegerReservas) semLadrilho = base;
      return new Map([...base, ...principais, ...iluminados, ...secundarios]);
    };
    // O anel logo fora do cone, no mesmo limiar da tela: só textura, nenhuma malha.
    const naTela = new Set(ativas.map(chaveDoLadrilho));
    const anel = desejosDe(ativas.length === 0 ? [] : selecionarLadrilhos(
      gradeDoTeto,
      { ...vista!, meioAngulo: vista!.meioAngulo + MARGEM_DO_ANEL_RAD },
      { maxLadrilhos: 4 * teto.malhas, relevoMaximo: perfil.relevoMaximo, limiarPx: selecao!.limiarUsado },
    ).ladrilhos.filter((l) => !naTela.has(chaveDoLadrilho(l))).slice(0, LADRILHOS_DO_ANEL), false);
    // O anel pronto fica à frente das sobras no LRU (um quadro atrás da tela, que é
    // intocável); antes de a tela marcar as reservas dela, que valem mais.
    let bytesDoAnelPronto = 0;
    for (const [chave, { canal }] of anel) if (this.orcamento.usar(chave, quadro - 1)) bytesDoAnelPronto += this.custoDoCanal(canal);
    const desejados = desejosDe(ativas, true);
    this.faltam = desejados.size;
    const residentes = new Map<string, Desejo>();
    if (perfil.raizesResidentes && ativas.length > 0) {
      for (const { canal } of canais) {
        for (const ladrilho of raizes(grade)) residentes.set(chaveDoCanal(canal, ladrilho), { canal, ladrilho });
      }
    }
    const todos = new Map([...desejados, ...residentes, ...anel]);
    const agora = this.agora();
    if (this.noFoco) this.foiFoco = true;
    else if (this.pedidos.size === 0) this.foiFoco = false;
    const largado = this.foiFoco && !this.noFoco;
    for (const [chave, pedido] of this.pedidos) {
      if (!pedido.chegou && agora - pedido.sinalEm >= (pedido.externo ? PRAZO_EXTERNO_MS : PRAZO_DO_SITE_MS)) {
        pedido.aborto.abort();
        this.pedidos.delete(chave);
        this.preBusca.delete(chave);
        this.registrarFalha(chave, pedido.externo);
      } else if (todos.has(chave)) pedido.ultimoQuadro = quadro;
      else if (quadro - pedido.ultimoQuadro >= 30 || (largado && !pedido.bitmap)) {
        pedido.aborto.abort();
        if (pedido.bitmap) {
          pedido.bitmap.close();
          this.pedidos.delete(chave);
        }
      }
    }
    this.subir(todos, quadro);
    // o que é de uma fonte em pausa (falhas seguidas) não será pedido tão cedo
    const nadaPorVir = ![...desejados].some(([chave, { canal }]) => {
      const falha = this.tentarDepoisDe.get(chave);
      return this.telaApagada
        ? !falha || (falha.falhou && falha.ate !== Infinity)
        : !falha && agora >= this.redeDo(canal).pausaAte;
    });
    this.andarALeva([...semLadrilho].filter(([chave, { canal }]) =>
      !this.prontas.has(chave) && !this.tentarDepoisDe.has(chave) && agora >= this.redeDo(canal).pausaAte
    ).map(([chave]) => chave), agora);
    if (!this.faltaNaLeva) this.acenderALeva(agora);
    // com o programa ainda ligando, a tela é o globo: nada assentado nela
    const mostraveis = this.aquecendo === null;
    this.fundindoALeva = !mostraveis && ativas.length > 0;
    let fundidos = vista !== null && (mostraveis || ativas.length === 0);
    const emUso = new Set<string>();
    let bytesEmUso = 0;
    for (const [chave, { canal }] of residentes) {
      if (!this.orcamento.usar(chave, quadro)) continue;
      emUso.add(chave);
      bytesEmUso += this.custoDoCanal(canal);
    }
    const antes = this.desenhadas;
    this.desenhadas = new Set();
    this.cobertaPorLadrilhos = mostraveis && selecao !== null;
    for (const [i, malha] of this.malhas.entries()) {
      const l = ativas[i];
      const u = malha.material.uniforms;
      malha.visible = l !== undefined && mostraveis;
      if (!l) {
        for (const { canal } of canais) {
          u[canal.sampler].value = null;
          if (canal.anterior) u[canal.anterior.sampler].value = null;
        }
        continue;
      }
      const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
      const rad = Math.PI / 180;
      u.uJanelaGeografica.value.set(oeste * rad, sul * rad, (leste - oeste) * rad, (norte - sul) * rad);
      for (const { canal, globo, largura } of canais) {
        const existe = canal.existe?.(alvoDoCanal(canal, l, grade.nivelRaiz)) !== false;
        const reserva = existe && (!canal.passo || largura > 0) ? this.reserva(canal, l, quadro) : undefined;
        if (reserva && !emUso.has(reserva.chave)) {
          emUso.add(reserva.chave);
          bytesEmUso += this.custoDoCanal(canal);
        }
        const { desvioU, desvioV, escalaU, escalaV } = reserva?.janela ?? janelaNoGlobo(grade, l);
        u[canal.janela].value.set(desvioU, desvioV, escalaU, escalaV);
        u[canal.sampler].value = reserva?.textura ?? globo;
        u[canal.peso].value = reserva
          ? THREE.MathUtils.clamp((agora - reserva.textura.userData.prontaEm) / (canal.junto ? FUSAO_DA_LEVA_MS : FUSAO_MS), 0, 1)
          : 0;
        if (reserva && u[canal.peso].value < 1) {
          fundidos = false;
          if (canal.junto) this.fundindoALeva = true;
        }
        if (existe && !(u[canal.peso].value >= 1)) this.cobertaPorLadrilhos = false;
        if (canal.anterior) {
          const troca = reserva && mostraveis ? this.trocaDeNivel(canal, l, reserva, antes, quadro, agora) : null;
          u[canal.anterior.sampler].value = troca?.textura ?? null;
          u[canal.anterior.mistura].value = troca?.mistura ?? 1;
          if (troca) {
            const j = troca.janela;
            u[canal.anterior.janela].value.set(j.desvioU, j.desvioV, j.escalaU, j.escalaV);
            fundidos = false;
          }
        }
        if (canal.passo) u[canal.passo].value = reserva ? (360 / largura) / ladoEmGraus(grade, reserva.nivel) : 0;
      }
    }
    for (const [i, malha] of this.saindo.entries()) malha.visible = this.malhas[i]!.visible;
    this.opcoes.superficie.visible = ativas.length === 0 || !mostraveis;
    // Vagas em BYTES, o mesmo livro-caixa do orçamento: uma altura em RG8 custa
    // menos que uma cor, e contá-la como vaga inteira fechava a trava com o teto
    // ainda livre (malhas no globo para sempre, de câmera parada). Sem canal de
    // dado, todo ladrilho custa `bytesPorLadrilho` e a conta é a de vagas inteiras.
    const vagasLivres = (bytes: number) => Math.floor((teto.bytes - bytes) / this.bytesPorLadrilho);
    const limiteDePedidos = Math.min(PEDIDOS_SIMULTANEOS, vagasLivres(bytesEmUso));
    // SEM VAGA PARA A TELA: as reservas da própria tela enchem o teto e nada
    // dela está em voo — o que ela ainda quer nunca será pedido nesta vista e
    // não se espera, como o "sem vaga" de `subir` (telefone deitado: 35 malhas
    // passam dos 96 MiB e a capa esperava até o teto; medido em 13/12)
    const semVaga = limiteDePedidos <= 0 && ![...desejados.keys()].some((chave) => this.pedidos.has(chave));
    this.assentadosNaVista = fundidos && (nadaPorVir || semVaga);
    // A tela nunca espera pelo anel: o que falta de vaga para os desejos dela por
    // pedir sai da pré-busca em voo, só o que falta. Ceder tudo por um desejo só
    // abortava o anel a cada quadro de um giro, quando sempre entra ladrilho novo.
    // O mesmo para as vagas da fonte externa, que o anel também pode encher.
    const porPedirNaTela = [...desejados].filter(([chave, { canal }]) => this.podePedir(chave, canal, agora));
    if (porPedirNaTela.length > 0) {
      const externosPorPedir = porPedirNaTela.filter(([, { canal }]) => canal.externo).length;
      this.cederPreBusca(
        desejados,
        porPedirNaTela.length - (limiteDePedidos - this.pedidos.size),
        externosPorPedir - (PEDIDOS_EXTERNOS - this.externosEmVoo()),
      );
    }
    this.pedir(this.faltaNaLeva ? semLadrilho : desejados, quadro, limiteDePedidos);
    if (this.telaApagada) return;
    if (!this.faltaNaLeva) this.pedir(residentes, quadro, limiteDePedidos);
    // O anel pede quando a tela não tem mais nada por pedir, mesmo com pedidos dela
    // em voo (esperar a tela inteira baixada travava a pré-busca em movimento
    // contínuo, que sempre tem algo da tela em voo), e só até a folga: tela + anel
    // cabem juntos no teto (o que ele despeja são sobras de vistas passadas, nunca a
    // tela nem o próprio anel).
    if ([...desejados].some(([chave, { canal }]) => this.podePedir(chave, canal, agora))) return;
    // pedido em voo conta como ladrilho inteiro, por prudência
    const vagas = vagasLivres(bytesEmUso + bytesDoAnelPronto) - FOLGA_DA_PRE_BUSCA - this.pedidos.size;
    if (vagas <= 0) return;
    this.pedir(anel, quadro, Math.min(limiteDePedidos, this.pedidos.size + vagas));
    for (const chave of anel.keys()) if (this.pedidos.has(chave)) this.preBusca.add(chave);
  }

  private andarALeva(chaves: string[], agora: number): void {
    const antes = this.leva;
    if (chaves.length === 0) this.leva = null;
    // outra vista (um salto), outra leva: a conta recomeça
    else if (!antes || !chaves.some((c) => antes.chaves.includes(c))) {
      this.leva = { chaves, desde: agora, andouEm: Infinity, venceu: false };
    } else {
      if (antes.chaves.some((c) => this.prontas.has(c))) antes.andouEm = agora;
      antes.chaves = chaves;
      antes.venceu ||= agora - antes.desde >= TETO_DA_LEVA_MS || agora - antes.andouEm >= LEVA_PARADA_MS;
    }
    this.faltaNaLeva = this.leva !== null && !this.leva.venceu;
  }

  /** com a tela coberta (ou no teto da espera), tudo o que esperava começa a fundir no mesmo quadro */
  private acenderALeva(agora: number): void {
    for (const textura of this.prontas.values()) {
      if (textura.userData.prontaEm === Infinity) textura.userData.prontaEm = this.telaApagada ? -Infinity : agora;
    }
  }

  /**
   * aborta até `falta` pedidos da pré-busca, primeiro os ainda sem bitmap (na ordem
   * em que saíram), e entre eles antes os externos até `faltaExterna`
   */
  private cederPreBusca(desejados: ReadonlyMap<string, Desejo>, falta: number, faltaExterna: number): void {
    const cedentes: string[] = [];
    for (const chave of this.preBusca) {
      const pedido = this.pedidos.get(chave);
      if (!pedido || desejados.has(chave)) this.preBusca.delete(chave);
      else cedentes.push(chave);
    }
    cedentes.sort((a, b) => Number(!!this.pedidos.get(a)!.bitmap) - Number(!!this.pedidos.get(b)!.bitmap));
    const externos = cedentes.filter((chave) => this.pedidos.get(chave)!.externo).slice(0, Math.max(0, faltaExterna));
    const resto = cedentes.filter((chave) => !externos.includes(chave));
    for (const chave of [...externos, ...resto.slice(0, Math.max(0, falta - externos.length))]) {
      const pedido = this.pedidos.get(chave)!;
      this.preBusca.delete(chave);
      pedido.aborto.abort();
      pedido.bitmap?.close();
      this.pedidos.delete(chave);
    }
  }

  private redeDo(canal: CanalDosLadrilhos) {
    return canal.externo ? this.rede.externo : this.rede.site;
  }

  private externosEmVoo(): number {
    let n = 0;
    for (const pedido of this.pedidos.values()) if (pedido.externo) n++;
    return n;
  }

  private reserva(canal: CanalDosLadrilhos, l: Ladrilho, quadro: number) {
    for (let nivel = alvoDoCanal(canal, l, this.opcoes.grade.nivelRaiz).nivel; nivel >= this.opcoes.grade.nivelRaiz; nivel--) {
      const a = ancestral(l, nivel);
      const chave = chaveDoCanal(canal, a);
      const textura = this.prontas.get(chave);
      if (textura) {
        this.orcamento.usar(chave, quadro);
        return { chave, nivel, textura, janela: janelaNoAncestral(l, a) };
      }
    }
  }

  /**
   * A TROCA DE NÍVEL SEM ESTALO: a textura que entra na tela funde a partir do
   * ancestral que estava desenhado. Sem ancestral na tela (um salto, a borda do
   * quadro) ou vindo de ladrilhos mais finos (a câmera se afastando: a troca é
   * abaixo de um pixel) ela entra direto. O estado é da textura, porque várias
   * malhas a partilham.
   */
  private trocaDeNivel(
    canal: CanalDosLadrilhos, l: Ladrilho, reserva: { chave: string; nivel: number; textura: THREE.Texture },
    antes: ReadonlySet<string>, quadro: number, agora: number,
  ) {
    const { grade } = this.opcoes;
    const dados = reserva.textura.userData;
    const daReserva = ancestral(l, reserva.nivel);
    if (!antes.has(reserva.chave) && !this.desenhadas.has(reserva.chave)) {
      dados.trocaDe = null;
      dados.trocaDesde = agora;
      if (!filhos(grade, daReserva).some((f) => antes.has(chaveDoCanal(canal, f)))) {
        for (let nivel = reserva.nivel - 1; nivel >= grade.nivelRaiz && dados.trocaDe === null; nivel--) {
          if (antes.has(chaveDoCanal(canal, ancestral(l, nivel)))) dados.trocaDe = nivel;
        }
      }
    }
    this.desenhadas.add(reserva.chave);
    if (dados.trocaDe === null) return null;
    const mistura = (agora - dados.trocaDesde) / FUSAO_ENTRE_NIVEIS_MS;
    const de = ancestral(l, dados.trocaDe as number);
    const chave = chaveDoCanal(canal, de);
    const textura = this.prontas.get(chave);
    if (mistura >= 1 || !textura) {
      dados.trocaDe = null;
      return null;
    }
    this.orcamento.usar(chave, quadro);
    return { textura, janela: janelaNoAncestral(l, de), mistura };
  }

  /** bytes de uma textura do canal na placa: o que o orçamento guarda e as vagas descontam */
  private custoDoCanal(canal: CanalDosLadrilhos): number {
    // o dado sobe sem mipmaps, com a borda do vizinho, em RG8 (a altura em 16
    // bits): 514² × 2 bytes na Terra; em RGBA8 quando o shader lê também o B
    const px = this.opcoes.grade.pxDoLadrilho;
    return canal.dado ? (px + 2) ** 2 * (canal.dadoEmRgba ? 4 : 2) : Math.floor(((px + 2 * (canal.bordaPx ?? 0)) ** 2 * 16) / 3);
  }

  private podePedir(chave: string, canal: CanalDosLadrilhos, agora: number): boolean {
    return !this.prontas.has(chave) && !this.pedidos.has(chave) && agora >= this.redeDo(canal).pausaAte &&
      agora >= (this.tentarDepoisDe.get(chave)?.ate ?? 0);
  }

  private ancestralPronto(canal: CanalDosLadrilhos, l: Ladrilho): THREE.Texture | undefined {
    for (let nivel = l.nivel - 1; nivel >= this.opcoes.grade.nivelRaiz; nivel--) {
      const textura = this.prontas.get(chaveDoCanal(canal, ancestral(l, nivel)));
      if (textura) return textura;
    }
  }

  private pedir(desejados: ReadonlyMap<string, Desejo>, quadro: number, limite: number): void {
    const agora = this.agora();
    let externos = this.externosEmVoo();
    for (const [chave, desejo] of desejados) {
      if (this.pedidos.size >= limite) break;
      const externo = desejo.canal.externo === true;
      if (!this.podePedir(chave, desejo.canal, agora) || (externo && externos >= PEDIDOS_EXTERNOS)) continue;
      if (externo) externos++;
      const pedido = { aborto: new AbortController(), ultimoQuadro: quadro, externo, sinalEm: agora, chegou: false };
      this.pedidos.set(chave, pedido);
      if (Number.isNaN(this.andouEm)) this.andouEm = agora;
      void this.baixar(chave, desejo, pedido);
    }
  }

  private async baixar(chave: string, { canal, ladrilho }: Desejo, pedido: Pedido): Promise<void> {
    const { signal } = pedido.aborto;
    try {
      const resposta = await this.opcoes.buscar(canal.url(ladrilho), {
        signal,
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        priority: this.noFoco ? 'auto' : 'low',
      });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const sinal = () => {
        pedido.sinalEm = this.andouEm = this.agora();
        this.passos++;
      };
      sinal();
      const bytes = await contandoOsBytes(resposta, sinal).blob();
      pedido.chegou = true;
      if (signal.aborted) return;
      const bitmap = await this.opcoes.decodificar(bytes, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      if (signal.aborted) bitmap.close();
      else pedido.bitmap = bitmap;
    } catch {
      if (!signal.aborted) this.registrarFalha(chave, canal.externo === true);
    } finally {
      if (!pedido.bitmap && this.pedidos.get(chave) === pedido) this.pedidos.delete(chave);
    }
  }

  private subir(desejados: ReadonlyMap<string, Desejo>, quadro: number): void {
    // cede ao QUADRO em que um mapa de corpo subiu, não à vez inteira: a
    // decodificação de um 8192 vizinho (a Lua, ~2 s no trabalhador) prendia os
    // ladrilhos do foco, que já chegaram decodificados (medido em 13/12)
    if (this.opcoes.vez.subiuNesteQuadro || this.quadroDaSubida === quadro) return;
    this.quadroDaSubida = quadro;
    let subidas = 0;
    for (const [chave, { canal, ladrilho }] of desejados) {
      const bitmap = this.pedidos.get(chave)?.bitmap;
      if (!bitmap) continue;
      const despejadas = this.orcamento.guardar(chave, this.custoDoCanal(canal), quadro);
      this.pedidos.delete(chave);
      this.preBusca.delete(chave);
      if (!despejadas) {
        bitmap.close();
        const falhou = this.tentarDepoisDe.get(chave)?.falhou ?? false;
        this.tentarDepoisDe.set(chave, { ate: this.agora() + 5000, falhou });
        continue;
      }
      for (const id of despejadas) {
        this.prontas.get(id)!.dispose();
        this.prontas.delete(id);
      }
      const textura = new THREE.Texture(bitmap);
      textura.flipY = false;
      textura.wrapS = textura.wrapT = THREE.ClampToEdgeWrapping;
      if (canal.dado) {
        textura.colorSpace = THREE.NoColorSpace;
        textura.format = canal.dadoEmRgba ? THREE.RGBAFormat : THREE.RGFormat;
        textura.generateMipmaps = false;
        textura.minFilter = textura.magFilter = THREE.LinearFilter;
      } else {
        textura.colorSpace = THREE.SRGBColorSpace;
        textura.anisotropy = ANISOTROPIA_DOS_MAPAS;
      }
      textura.needsUpdate = true;
      // Vindo de um ladrilho mais grosso, a troca segue a fusão dele (já
      // assentada, ela é direta); vindo da imagem inteira, a fusão começa agora.
      textura.userData.prontaEm = this.ancestralPronto(canal, ladrilho)?.userData.prontaEm ??
        (this.telaApagada ? -Infinity : canal.junto ? Infinity : this.agora());
      try {
        this.opcoes.quemSobe.initTexture(textura);
        this.passos++;
        this.prontas.set(chave, textura);
        this.tentarDepoisDe.delete(chave);
        this.redeDo(canal).falhas = 0;
      } catch {
        this.orcamento.soltar(chave);
        textura.dispose();
        this.registrarFalha(chave, canal.externo === true);
      } finally {
        bitmap.close();
      }
      if (++subidas === 4) break;
    }
  }

  private registrarFalha(chave: string, externo: boolean): void {
    const agora = this.agora();
    const ate = this.tentarDepoisDe.get(chave)?.falhou ? Infinity : agora + 5000;
    this.tentarDepoisDe.set(chave, { ate, falhou: true });
    const rede = externo ? this.rede.externo : this.rede.site;
    if (++rede.falhas === FALHAS_ATE_A_PAUSA) {
      rede.pausaAte = agora + PAUSA_MS;
      rede.falhas = 0;
    }
  }

  private limparMalhasETexturas(): void {
    this.largarRoupa();
    this.fundirRoupa(1);
    soltarMalhas(this.malhas);
    for (const [chave, textura] of this.prontas) {
      this.orcamento.soltar(chave);
      textura.dispose();
    }
    this.prontas.clear();
    this.opcoes.superficie.visible = true;
  }

  descartar(): void {
    if (this.descartado) return;
    this.descartado = true;
    for (const pedido of this.pedidos.values()) {
      pedido.aborto.abort();
      pedido.bitmap?.close();
    }
    this.pedidos.clear();
    this.preBusca.clear();
    this.tentarDepoisDe.clear();
    this.limparMalhasETexturas();
    this.geometria.dispose();
  }
}
