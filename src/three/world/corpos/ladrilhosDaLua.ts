// OS LADRILHOS DA LUA: o relevo e a cor MEDIDOS do globo inteiro (LOLA e
// WAC, LRO), servidos em ladrilhos pela máquina que já servia os da Terra
// (`LadrilhosDoCorpo`). Quem decide o que se desenha é a câmera e o tamanho
// na tela, em qualquer fase do app: não há plano, filme nem porta de URL
// aqui. Sem a pasta dos dados a Lua é o globo de sempre.
import * as THREE from 'three';
import { BODY_AXES } from '../../../lib/atlas/iauOrientation';
import { GRADE_DA_LUA, chaveDoLadrilho } from '../../../lib/atlas/gradeDeLadrilhos';
import { LadrilhosDoCorpo, type FaixaDosLadrilhos, type PerfilDosLadrilhos } from './ladrilhosDoCorpo';
import { RelogioDaNovaTentativa, type VezDaImagem } from './texturas';

export const PASTA_DOS_LADRILHOS_DA_LUA = 'data/lua/ladrilhos';

/** O contrato da altura (`indice.json`): metros = (R·256 + G) · B · 0,5 − 10000. B, o passo, é um só por ladrilho. */
export const VERSAO_DO_CONTRATO_DA_LUA = 2;
export const PASSO_DA_ALTURA_M = 0.5;
export const ZERO_DA_ALTURA_M = 10_000;
/** a cor para neste nível: a fonte dela tem 22,8 px por grau e ele já tem 32 */
export const NIVEL_MAXIMO_DA_COR = 2;

const MIB = 1024 ** 2;

export const PERFIL_DA_LUA: PerfilDosLadrilhos = {
  tetos: {
    cinema: { bytes: 192 * MIB, malhas: 200, nivel: 3 },
    padrao: { bytes: 128 * MIB, malhas: 140, nivel: 3 },
    telefone: { bytes: 96 * MIB, malhas: 64, nivel: 3 },
  },
  // o ponto mais alto do LDEM, 10.757 m
  relevoMaximo: 0.0062,
  // um vértice a cada 4 texels: 16.200 triângulos por ladrilho
  quadrosPorLado: 90,
  nivelDaBase: GRADE_DA_LUA.nivelRaiz,
  // a pirâmide é a Lua em toda distância: o ladrilho da raiz já vence o globo
  nivelMinimo: GRADE_DA_LUA.nivelRaiz,
  raizesResidentes: true,
};

const PX = GRADE_DA_LUA.pxDoLadrilho.toFixed(1);
const RAIO_M = (BODY_AXES.moon[0] * 1000).toFixed(1);

const GLSL_ALTURA_DA_LUA = /* glsl */ `
uniform sampler2D uMapaDaAltura;
uniform sampler2D uMapaDaAlturaAnterior;
uniform vec4 uJanelaDaAltura;          // desvio uv, escala uv
uniform vec4 uJanelaDaAlturaAnterior;
uniform float uPesoDaAltura;           // 0..1: do globo liso ao relevo
uniform float uMisturaDaAltura;        // 0..1: do ladrilho mais grosso a este
vec2 texelDoLadrilho(vec2 uv) { return (uv * ${PX} + 1.0) / (${PX} + 2.0); }
// em raios. A conta é linear em R e G, e B é um só no ladrilho: a interpolação da placa já é a da altura.
float alturaEm(sampler2D mapa, vec2 uv) {
  vec3 rgb = textureLod(mapa, texelDoLadrilho(uv), 0.0).rgb * 255.0;
  return ((rgb.r * 256.0 + rgb.g) * floor(rgb.b + 0.5) * ${PASSO_DA_ALTURA_M.toFixed(1)} - ${ZERO_DA_ALTURA_M.toFixed(1)}) / ${RAIO_M};
}
// uv = o lugar no ladrilho desenhado, 0..1
float alturaDaLua(vec2 uv) {
  float h = alturaEm(uMapaDaAltura, uv * uJanelaDaAltura.zw + uJanelaDaAltura.xy);
  if (uMisturaDaAltura < 1.0) {
    h = mix(alturaEm(uMapaDaAlturaAnterior, uv * uJanelaDaAlturaAnterior.zw + uJanelaDaAlturaAnterior.xy), h, uMisturaDaAltura);
  }
  return h;
}`;

export const LADRILHO_DA_LUA_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec2 vUv;
varying vec2 vUvDoLadrilho;
attribute float aSaia;
uniform vec4 uJanelaGeografica; // oeste, sul, largura, altura (rad)
${GLSL_ALTURA_DA_LUA}
void main() {
  const float PI = 3.141592653589793;
  float lon = uJanelaGeografica.x + uv.x * uJanelaGeografica.z;
  float lat = uJanelaGeografica.y + uv.y * uJanelaGeografica.w;
  float cosLat = cos(lat);
  // a convenção de direcaoDe e da SphereGeometry
  vec3 direcao = vec3(cosLat * cos(lon), sin(lat), -cosLat * sin(lon));
  float altura = uPesoDaAltura > 0.0 ? uPesoDaAltura * alturaDaLua(uv) : 0.0;
  // a saia desce 11 km: tapa a fresta entre vizinhos de níveis diferentes
  vLocal = direcao * (1.0 + altura - aSaia * 0.0065);
  vUv = vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
  vUvDoLadrilho = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
}
`;

/**
 * As trocas no fragmento da Lua, cada uma por uma âncora que aparece uma vez
 * só (o teste confere). A luz, o eclipse e a leitura são os do globo: só a
 * normal e o albedo mudam de fonte.
 */
export const TROCAS_DO_LADRILHO_DA_LUA: readonly (readonly [string, string])[] = [
  ['void main() {', /* glsl */ `varying vec2 vUvDoLadrilho;
uniform vec4 uJanelaGeografica;
uniform sampler2D uMapaDaCor;
uniform sampler2D uMapaDaCorAnterior;
uniform vec4 uJanelaDaCor;
uniform vec4 uJanelaDaCorAnterior;
uniform float uPesoDaCor;
uniform float uMisturaDaCor;
${GLSL_ALTURA_DA_LUA}
/** quanto a altura muda de a até b: em longitude na latitude de 'em', em latitude na longitude dele */
vec2 degrauDaAltura(vec2 a, vec2 b, vec2 em) {
  return vec2(
    alturaDaLua(vec2(b.x, em.y)) - alturaDaLua(vec2(a.x, em.y)),
    alturaDaLua(vec2(em.x, b.y)) - alturaDaLua(vec2(em.x, a.y))
  );
}
/**
 * A NORMAL DA PRÓPRIA ALTURA, em escala real: diferença central com o passo
 * do pixel (nunca menor que um texel do dado), que sobre a pegada inteira é a
 * inclinação média dela. Além de 75° o passo em longitude abre com 1/cos(lat):
 * ali o texel encolhe a metros e a diferença viraria o degrau do dado.
 * Só um quarto do passo de latitude no chão, porque o dado já vem promediado
 * nessa largura e um passo maior bateria na borda do ladrilho (uma faceta).
 */
vec3 normalDaAltura(vec3 n, vec3 daReserva) {
  vec3 leste = vec3(n.z, 0.0, -n.x);
  float cosLat = length(leste);
  if (cosLat < 1.0e-4) return daReserva;
  leste /= cosLat;
  vec3 norte = cross(n, leste);
  vec2 texel = 1.0 / (${PX} * uJanelaDaAltura.zw);
  vec2 pegada = abs(dFdx(vUvDoLadrilho)) + abs(dFdy(vUvDoLadrilho));
  vec2 passo = max(texel * vec2(max(1.0, 0.25 / cosLat), 1.0), 0.5 * pegada);
  // o lugar das duas leituras, dentro do que a imagem tem (meio texel de borda do vizinho)
  vec2 minimo = (vec2(-0.5 / ${PX}) - uJanelaDaAltura.xy) / uJanelaDaAltura.zw;
  vec2 maximo = (vec2(1.0 + 0.5 / ${PX}) - uJanelaDaAltura.xy) / uJanelaDaAltura.zw;
  vec2 a = clamp(vUvDoLadrilho - passo, minimo, maximo);
  vec2 b = clamp(vUvDoLadrilho + passo, minimo, maximo);
  vec2 chao = max((b - a) * uJanelaGeografica.zw * vec2(cosLat, 1.0), vec2(1.0e-7));
  // visto rasante o pixel cobre vários texels: a inclinação é a média de duas
  // leituras ao longo da pegada (uma só faria o chão cintilar em movimento)
  vec2 folga = 0.25 * max(pegada - texel, vec2(0.0));
  vec2 inclinacao = degrauDaAltura(a, b, clamp(vUvDoLadrilho + folga, minimo, maximo));
  if (max(folga.x / texel.x, folga.y / texel.y) > 0.1) {
    inclinacao = 0.5 * (inclinacao + degrauDaAltura(a, b, clamp(vUvDoLadrilho - folga, minimo, maximo)));
  }
  inclinacao /= chao;
  return normSeguro(n - leste * inclinacao.x - norte * inclinacao.y);
}
vec3 corEm(sampler2D mapa, vec4 janela, float senDoPolo) {
  return amostraComPolo(mapa, texelDoLadrilho(vUvDoLadrilho * janela.zw + janela.xy), 1.0, senDoPolo).rgb;
}
void main() {`],
  ['  vec3 n = normalDoMapa(normSeguro(vLocal), vUv);', /* glsl */ `  vec3 nDoGlobo = normSeguro(vLocal);
  vec3 n = uPesoDaAltura < 1.0 ? normalDoMapa(nDoGlobo, vUv) : nDoGlobo;
  if (uPesoDaAltura > 0.0) n = normSeguro(mix(n, normalDaAltura(nDoGlobo, n), uPesoDaAltura));`],
  ['  vec3 albedo = texture2D(uMapaDia, vUv).rgb;', /* glsl */ `  vec3 albedo = vec3(0.0);
  if (uPesoDaCor < 1.0) albedo = texture2D(uMapaDia, vUv).rgb;
  if (uPesoDaCor > 0.0) {
    float senDoPolo = length(nDoGlobo.xz);
    vec3 medido = corEm(uMapaDaCor, uJanelaDaCor, senDoPolo);
    if (uMisturaDaCor < 1.0) medido = mix(corEm(uMapaDaCorAnterior, uJanelaDaCorAnterior, senDoPolo), medido, uMisturaDaCor);
    albedo = mix(albedo, medido, uPesoDaCor);
  }`],
];

/** o fragmento do globo (`LUA_FRAG`) com as trocas do ladrilho */
export function fragDoLadrilhoDaLua(doGlobo: string): string {
  return TROCAS_DO_LADRILHO_DA_LUA.reduce((texto, [ancora, troca]) => texto.replace(ancora, () => troca), doGlobo);
}

/** os canais, para quem monta a `LadrilhosDoCorpo` */
export function canaisDaLua(pasta: string) {
  const externo = /^https?:/.test(pasta);
  return [
    {
      nome: 'altura' as const,
      externo,
      url: (l: Parameters<typeof chaveDoLadrilho>[0]) => `${pasta}/altura/${chaveDoLadrilho(l)}.webp`,
      dado: true,
      dadoEmRgba: true,
      junto: true,
      principal: true,
      sampler: 'uMapaDaAltura',
      janela: 'uJanelaDaAltura',
      peso: 'uPesoDaAltura',
      anterior: { sampler: 'uMapaDaAlturaAnterior', janela: 'uJanelaDaAlturaAnterior', mistura: 'uMisturaDaAltura' },
    },
    {
      nome: 'cor' as const,
      externo,
      url: (l: Parameters<typeof chaveDoLadrilho>[0]) => `${pasta}/cor/${chaveDoLadrilho(l)}.webp`,
      nivelMaximo: NIVEL_MAXIMO_DA_COR,
      bordaPx: 1,
      mapaDoGlobo: 'uMapaDia',
      junto: true,
      principal: true,
      sampler: 'uMapaDaCor',
      janela: 'uJanelaDaCor',
      peso: 'uPesoDaCor',
      anterior: { sampler: 'uMapaDaCorAnterior', janela: 'uJanelaDaCorAnterior', mistura: 'uMisturaDaCor' },
    },
  ];
}

/** o que o app entrega para a Lua ter ladrilhos; sem isto (testes, retratos) ela é o globo */
export interface PortaDosLadrilhosDaLua {
  quemSobe: ConstructorParameters<typeof LadrilhosDoCorpo>[0]['quemSobe'];
  telefone: boolean;
  /** outros endereços da mesma pasta, tentados antes da do próprio site, que é a reserva deles */
  origens?: readonly string[];
  /** só os testes */
  buscar?: (url: string, opcoes: RequestInit) => Promise<Response>;
  decodificar?: (blob: Blob, opcoes: ImageBitmapOptions) => Promise<ImageBitmap>;
  agora?: () => number;
}

/**
 * Quanto se espera por um endereço antes de passar ao próximo, ou de tentar de
 * novo. Conta em batidas de um segundo, e a página travada não bate: na abertura
 * a frio ela passa ~20 s compilando, e um prazo de relógio cortava a resposta já
 * chegada.
 */
export const PRAZO_DA_ORIGEM_S = 8;
/**
 * Quanto se espera depois da 1ª, da 2ª e da 3ª falha; daí em diante vale
 * `novaTentativa`. Três pedidos no mesmo segundo caíam na mesma queda, e o
 * quarto só saía 5 s depois: o detalhe da Lua perdia a abertura do filme.
 */
const ESPERAS_CURTAS_S = [0, 1, 2] as const;

/**
 * O `indice.json` diz que a pasta existe e fala o mesmo contrato. Sem ele
 * nenhum ladrilho se pede. Com mais de uma pasta vale a primeira que serve;
 * a escolha é só aqui, e todos os ladrilhos vêm dela.
 *
 * Se nenhuma serve e alguma falhou por REDE (5xx, sem resposta), tenta de novo
 * logo, porque um 503 do Pages é passageiro e no filme cada segundo de índice é
 * um segundo de Lua lisa na abertura; depois em `ESPERAS_CURTAS_S`, e daí no
 * ritmo de `novaTentativa`. "Não existe" (4xx) é resposta e não se repete.
 */
export class IndiceDaLua {
  estado: 'nada' | 'pedindo' | 'pronto' | 'sem' = 'nada';
  private falhas = 0;
  /** o primeiro tick depois da falha */
  private falhouEmS: number | null = null;
  private readonly novaBusca = new RelogioDaNovaTentativa();
  /** a pasta escolhida; antes de `pronto`, a próxima a tentar */
  pasta: string;
  private pastas: readonly string[];
  private readonly buscar: NonNullable<PortaDosLadrilhosDaLua['buscar']>;
  private readonly sinal?: AbortSignal;

  constructor(pastas: readonly string[], buscar: NonNullable<PortaDosLadrilhosDaLua['buscar']>, sinal?: AbortSignal) {
    this.pastas = pastas;
    this.pasta = pastas[0]!;
    this.buscar = buscar;
    this.sinal = sinal;
  }

  pedir(tS: number): void {
    if (this.estado !== 'nada' || this.sinal?.aborted) return;
    if (this.falhas > 0 && !this.vencida(tS)) return;
    this.estado = 'pedindo';
    void this.escolher().then((pasta) => {
      if (pasta !== null) this.pasta = pasta;
      this.estado = pasta !== null ? 'pronto' : 'sem';
    }).catch(() => {
      this.falhas++;
      this.falhouEmS = null;
      this.estado = 'nada';
    });
  }

  private vencida(tS: number): boolean {
    const espera = ESPERAS_CURTAS_S[this.falhas - 1];
    if (espera === undefined) return this.novaBusca.vence(tS);
    this.falhouEmS ??= tS;
    return tS - this.falhouEmS >= espera;
  }

  /** a primeira pasta que serve, ou `null`; se nenhuma serve e alguma falhou por rede, lança */
  private async escolher(): Promise<string | null> {
    const caidas: string[] = [];
    for (const [i, pasta] of this.pastas.entries()) {
      try {
        if (await this.ler(pasta)) return pasta;
      } catch {
        caidas.push(pasta);
      }
      if (this.sinal?.aborted) break;
      if (this.falhas === 0 && i < this.pastas.length - 1) console.warn(`[lua] ${pasta} não serviu o terreno; tento o próximo endereço.`);
    }
    this.pastas = caidas;
    if (caidas.length > 0) throw new Error('rede');
    return null;
  }

  private async ler(pasta: string): Promise<boolean> {
    const corte = new AbortController();
    const cortar = () => corte.abort();
    this.sinal?.addEventListener('abort', cortar);
    let batidas = 0;
    const prazo = setInterval(() => { if (++batidas >= PRAZO_DA_ORIGEM_S) cortar(); }, 1000);
    try {
      return await this.conferir(pasta, corte.signal);
    } finally {
      clearInterval(prazo);
      this.sinal?.removeEventListener('abort', cortar);
    }
  }

  private async conferir(pasta: string, signal: AbortSignal): Promise<boolean> {
    const resposta = await this.buscar(`${pasta}/indice.json`, { signal, credentials: 'omit' });
    if (resposta.status >= 400 && resposta.status < 500) return false;
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    let indice: { grade?: Partial<typeof GRADE_DA_LUA>; contrato?: { versao?: number } };
    try {
      indice = await resposta.json();
    } catch (erro) {
      if (!(erro instanceof SyntaxError)) throw erro;
      return false; // um servidor que devolve a página no lugar do que falta
    }
    const chaves = Object.keys(GRADE_DA_LUA) as (keyof typeof GRADE_DA_LUA)[];
    const mesma = indice.contrato?.versao === VERSAO_DO_CONTRATO_DA_LUA && chaves.every((k) => indice.grade?.[k] === GRADE_DA_LUA[k]);
    if (!mesma) console.warn(`[lua] ${pasta} é de outra grade ou de outro contrato.`);
    return mesma;
  }
}

/** a máquina dos ladrilhos vestida de Lua */
export function criarLadrilhosDaLua(opcoes: {
  pasta: string;
  faixa: FaixaDosLadrilhos;
  porta: PortaDosLadrilhosDaLua;
  superficie: THREE.Mesh;
  material: THREE.ShaderMaterial;
  fragmentShader: string;
  vez: VezDaImagem;
}): LadrilhosDoCorpo {
  const { pasta, porta, fragmentShader, ...resto } = opcoes;
  return new LadrilhosDoCorpo({
    ...resto,
    grade: GRADE_DA_LUA,
    perfil: PERFIL_DA_LUA,
    canais: canaisDaLua(pasta),
    vertexShader: LADRILHO_DA_LUA_VERT,
    fragmentShader: fragDoLadrilhoDaLua(fragmentShader),
    quemSobe: porta.quemSobe,
    buscar: porta.buscar ?? ((url, o) => fetch(url, o)),
    decodificar: porta.decodificar ?? ((blob, o) => createImageBitmap(blob, o)),
    agora: porta.agora,
  });
}
