// ============================================================
// O AR TABELADO NA TERRA (AR 6, P2b) — atrás da porta `?ar=tabela`, só na
// variante `profundidade`. Este é o ÚNICO módulo do app que importa o
// gerador (`tabelasDoAr`), a parte pura (`arTabelado`) e, por eles, o texto
// de Bruneton (2017, BSD de 3 cláusulas; o aviso inteiro está em
// shaders/terra/bruneton/); a Terra o carrega por `import()` dinâmico.
//
// AS VARIANTES são montadas sobre as strings de hoje, sem mudar nenhuma:
// dentro dos dois trechos do ar (`GLSL_TRANSMITANCIA_DO_SOL`, ou a cópia do
// volume, e `GLSL_AR_NO_CAMINHO`) as duas funções antigas ganham o nome
// `…DeHoje` (ficam inteiras e sem uso, e as constantes que o resto usa
// continuam definidas uma vez); logo depois do trecho do caminho entra o
// texto da fonte e as duas funções com os nomes e assinaturas de hoje, que
// leem as tabelas. Os pontos de chamada não mudam, salvo a luz do chão
// (P2c, `trocasDaLuzDoChao`) na superfície e no ladrilho.
//
// UNIDADES: o frame esticado (chão = esfera unitária) vai à fonte por
// escala uniforme, p_km = p · 6360; o topo da fonte é 6420 km. A tabela de
// espalhamento já sai em π·L/E com o branco no Sol fora do ar (a unidade do
// app); a saída só leva o ganho de hoje (`uLuzGanho`), nos mesmos lugares.
// ============================================================
import * as THREE from 'three';
import { fatoresDoBranco, pedidoDoArDaTerra, type PedidoDoAr } from '../../../lib/atlas/arTabelado';
import { ATMOSFERA_CABECALHO, ATMOSFERA_PROFUNDIDADE_FRAG, GLSL_AR_NO_CAMINHO, GLSL_TRANSMITANCIA_DO_SOL } from '../../shaders/terra/arShaders';
import { LADRILHO_FRAG } from '../../shaders/terra/ladrilhoShaders';
import {
  GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME,
  NUVENS_PROFUNDIDADE_FRAG,
  NUVENS_VOLUME_FRAG,
} from '../../shaders/terra/nuvensShaders';
import { TERRA_PROFUNDIDADE_FRAG } from '../../shaders/terra/superficieShaders';
import { corpoDaFonteDoAr, gerarTabelasDoAr, uniformesDoTrio, type TabelasDoAr } from './tabelasDoAr';

function contar(txt: string, trecho: string): number {
  return txt.split(trecho).length - 1;
}

function exigirUma(txt: string, trecho: string, rotulo: string) {
  const k = contar(txt, trecho);
  if (k !== 1) throw new Error(`arTabeladoDaTerra: ${rotulo} aparece ${k} vezes (esperado 1)`);
}

const comNomesDeHoje = (txt: string) =>
  txt.replace(/\btransmitanciaDoSol\b/g, 'transmitanciaDoSolDeHoje').replace(/\barAtePonto\b/g, 'arAtePontoDeHoje');

/**
 * As LEITURAS das tabelas, com os nomes e as assinaturas de hoje, e a luz
 * da casca. Quem inclui já traz `GLSL_GUARDAS`, `GLSL_SOMBRA_ECLIPSE` e os
 * dois trechos do ar (ESTICA). Tudo o que está aqui roda dentro do bloco
 * da fonte (antes dos `#undef`), porque usa `ATMOSPHERE`.
 */
function leiturasDoAr(p: PedidoDoAr): string {
  const chao = (p.raioDoChaoM / 1000).toFixed(1);
  const topo = (p.raioDoTopoM / 1000).toFixed(1);
  return /* glsl */ `
uniform sampler2D uTransmitanciaDoAr;
uniform sampler3D uEspalhamentoDoAr;
uniform sampler2D uIrradianciaDoAr;
const float CHAO_DA_FONTE_KM = ${chao};
const float TOPO_DA_FONTE_KM = ${topo};
const float TOPO_DA_FONTE = TOPO_DA_FONTE_KM / CHAO_DA_FONTE_KM; // no frame esticado

// o raio (km) preso entre o chao + 1 m (abaixo dele a raiz da fonte da NaN)
// e o topo - 1 m (acima dele a leitura do ceu devolve zero)
vec3 presoNoArDaFonte(vec3 pKm) {
  float r = length(pKm);
  return pKm * (clamp(r, CHAO_DA_FONTE_KM + 0.001, TOPO_DA_FONTE_KM - 0.001) / max(r, 1.0e-6));
}

// o Sol que chega a alturaKm, cosseno do zenite cosZenite: a transmitancia
// da tabela ate o topo, normalizada pelo zenite na mesma altura (como a de
// hoje: o meio-dia fica no brilho do mapa). Sem corte no horizonte: quem
// chama ja aplica o dele; o cosseno so e preso no horizonte geometrico de r.
vec3 transmitanciaDoSol(float alturaKm, float cosZenite) {
  float r = clamp(CHAO_DA_FONTE_KM + alturaKm, CHAO_DA_FONTE_KM + 0.001, TOPO_DA_FONTE_KM);
  float seno = CHAO_DA_FONTE_KM / r;
  float muHorizonte = -sqrt(max(1.0 - seno * seno, 0.0));
  vec3 t = GetTransmittanceToTopAtmosphereBoundary(ATMOSPHERE, uTransmitanciaDoAr, r, clamp(cosZenite, muHorizonte, 1.0));
  vec3 tZenite = GetTransmittanceToTopAtmosphereBoundary(ATMOSPHERE, uTransmitanciaDoAr, r, 1.0);
  return min(t / max(tZenite, vec3(1.0e-6)), vec3(1.0));
}

// A LUZ DO CHAO (P2c), em E/E☉: o Sol direto ABSOLUTO (a transmitancia ate
// o topo com a fracao do disco no horizonte, sem cosseno: quem chama poe o
// da encosta) e o ceu sobre o plano horizontal (a tabela de irradiancia so
// tem o ceu). O raio preso como em transmitanciaDoSol.
float raioDoChaoNaFonte(float alturaKm) {
  return clamp(CHAO_DA_FONTE_KM + alturaKm, CHAO_DA_FONTE_KM + 0.001, TOPO_DA_FONTE_KM);
}
vec3 solDiretoNoChao(float alturaKm, float cosZenite) {
  return max(GetTransmittanceToSun(ATMOSPHERE, uTransmitanciaDoAr, raioDoChaoNaFonte(alturaKm), clamp(cosZenite, -1.0, 1.0)), vec3(0.0));
}
vec3 ceuNoChao(float alturaKm, float cosZenite) {
  return max(GetIrradiance(ATMOSPHERE, uIrradianciaDoAr, raioDoChaoNaFonte(alturaKm), clamp(cosZenite, -1.0, 1.0)), vec3(0.0));
}

// o ar da camera ate o ponto, pelo frame esticado: o caminho comeca onde o
// raio entra no topo da fonte (ou na camera, dentro dele) e termina onde
// cruza a esfera raioDoFim mais perto do ponto, como hoje; os dois pontos
// saem do ponto de maxima aproximacao (sem perda de float com a camera
// longe). O eclipse e um fator so, no ponto final.
vec3 arAtePonto(vec3 camera, vec3 ponto, float raioDoFim, vec3 solLocal, out vec3 vista) {
  vec3 paraOPonto = ponto - camera;
  float distancia = length(paraOPonto);
  vec3 raio = paraOPonto / max(distancia, 1.0e-6);
  float tPonto = dot(ponto, raio);
  vec3 perto = ponto - tPonto * raio;
  float perto2 = dot(perto, perto);
  float topo2 = TOPO_DA_FONTE * TOPO_DA_FONTE;
  vista = vec3(1.0);
  if (perto2 >= topo2) return vec3(0.0);
  float tInicio = max(-sqrt(topo2 - perto2), tPonto - distancia);
  float corda = sqrt(max(raioDoFim * raioDoFim - perto2, 0.0));
  float tFim = abs(tPonto + corda) < abs(tPonto - corda) ? -corda : corda;
  if (tFim <= tInicio + 1.0e-7) return vec3(0.0);
  vec3 fim = perto + tFim * raio;
  vec3 sol = normSeguro(solLocal * ESTICA);
  vec3 transmitancia;
  vec3 luz = GetSkyRadianceToPoint(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,
      presoNoArDaFonte((perto + tInicio * raio) * CHAO_DA_FONTE_KM), presoNoArDaFonte(fim * CHAO_DA_FONTE_KM),
      0.0, sol, transmitancia);
  vista = clamp(transmitancia, 0.0, 1.0);
  vec3 fimReal = fim / ESTICA;
  vec3 sombra = fatorDeEclipseNoAr(fimReal, normSeguro(fimReal), dot(normSeguro(fim), sol));
  return max(luz * sombra, vec3(0.0));
}

// a luz da casca do limbo (sem o ganho), camera e fragmento no frame
// esticado: a mesma divisao de trabalho da casca de hoje — raio que erra o
// ar, zero; raio que bate no chao, o ar ate o chao; camera dentro do ar,
// dela em diante. O eclipse e um fator so, no ponto do raio mais perto do
// centro.
vec3 luzDaCascaTabelada(vec3 camera, vec3 noAr, vec3 solLocal) {
  vec3 paraOFragmento = noAr - camera;
  float distancia = length(paraOFragmento);
  vec3 raio = paraOFragmento / max(distancia, 1.0e-6);
  float tFragmento = dot(noAr, raio);
  vec3 perto = noAr - tFragmento * raio;
  float perto2 = dot(perto, perto);
  float tCamera = tFragmento - distancia;
  float topo2 = TOPO_DA_FONTE * TOPO_DA_FONTE;
  if (perto2 >= topo2) return vec3(0.0);
  float meiaCorda = sqrt(topo2 - perto2);
  float tInicio = max(-meiaCorda, tCamera);
  float tFim = meiaCorda;
  if (perto2 < 1.0) {
    float meiaCordaDoChao = sqrt(1.0 - perto2);
    if (tCamera < meiaCordaDoChao) tFim = min(tFim, -meiaCordaDoChao);
  }
  if (tFim <= tInicio) return vec3(0.0);
  vec3 sol = normSeguro(solLocal * ESTICA);
  vec3 transmitancia;
  vec3 luz = GetSkyRadiance(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,
      presoNoArDaFonte((perto + tInicio * raio) * CHAO_DA_FONTE_KM), raio, 0.0, sol, transmitancia);
  vec3 pertoReal = perto / ESTICA;
  vec3 sombra = fatorDeEclipseNoAr(pertoReal, normSeguro(pertoReal), dot(normSeguro(perto), sol));
  return max(luz * sombra, vec3(0.0));
}
`;
}

/**
 * O bloco que entra depois do trecho do caminho: o texto da fonte e as
 * leituras, entre renomes por `#define` das constantes globais da fonte
 * (`PI`, `m`, `km`, …, que colidem com as do app) e os `#undef` de todas as
 * macros dela no fim — nada do bloco vaza para o texto que vem depois.
 */
export function blocoDoArTabelado(p: PedidoDoAr): string {
  const corpo = corpoDaFonteDoAr(p);
  const constantes = [...new Set([...corpo.matchAll(/^const\s+\w+\s+(\w+)\s*=/gm)].map((x) => x[1]))];
  const macros = [...new Set([...corpo.matchAll(/^#define\s+(\w+)/gm)].map((x) => x[1]))];
  return [
    '',
    '// ---- o ar tabelado: Bruneton (2017), BSD de 3 clausulas, aviso em shaders/terra/bruneton/ ----',
    ...constantes.map((n) => `#define ${n} ${n}_daFonte`),
    corpo,
    leiturasDoAr(p),
    ...constantes.map((n) => `#undef ${n}`),
    ...macros.map((n) => `#undef ${n}`),
    '// ---- fim do ar tabelado ----',
    '',
  ].join('\n');
}

/** Troca o ar de um fragmento de hoje pelo tabelado (os dois trechos têm de aparecer uma vez). */
export function comArTabelado(frag: string, p: PedidoDoAr, trechoDoSol = GLSL_TRANSMITANCIA_DO_SOL): string {
  exigirUma(frag, trechoDoSol, 'o trecho do Sol que chega');
  exigirUma(frag, GLSL_AR_NO_CAMINHO, 'o trecho do ar no caminho');
  return frag
    .replace(trechoDoSol, () => comNomesDeHoje(trechoDoSol))
    .replace(GLSL_AR_NO_CAMINHO, () => comNomesDeHoje(GLSL_AR_NO_CAMINHO) + blocoDoArTabelado(p));
}

const LUZ_DO_CHAO_DE_HOJE = /* glsl */ `  vec3 escuro = luzDoGlobo(vec3(0.0), lanterna);
  vec3 luz = luzDoSolEDoCeu(
    escuro,
    luzDoGlobo(vec3(ndotl) * luzSol, lanterna),
    luzDoGlobo(vec3(terminadorSuave(ndotlGeo)) * luzSol, lanterna),
    transmissao + nuvens.y,
    0.5 * (1.0 + dot(nRelevo, n)),
    fracaoDoCeu(ndotlGeo)
  );`;

/**
 * A luz do chão pela mesma tabela (P2c), em pares [texto de hoje, troca]:
 * o Sol direto absoluto e o céu da tabela no lugar da transmitância
 * normalizada pelo zênite e de `fracaoDoCeu`. O AR FICA FORA de
 * `luzDoGlobo`: a tradução de tela da luz assistida (o padrão do app) só
 * vê a geometria do Sol, como hoje vê; a atenuação do ar, a sombra das
 * nuvens e do relevo e o céu entram lineares, nos dois modos de luz. Em
 * `?luz=real` (tradução desligada, lanterna zero) sobra a soma física
 * direto × cosseno + céu. `alturaKm` é o argumento de hoje (0.0 no globo;
 * a altura do vértice no ladrilho).
 */
export function trocasDaLuzDoChao(alturaKm: string): [string, string][] {
  return [
    [
      `vec3 luzSol = vec3(uLuzGanho) * sombras * transmitanciaDoSol(${alturaKm}, ndotlGeo);`,
      `vec3 solSemAr = vec3(uLuzGanho) * sombras;
  vec3 arDoSol = solDiretoNoChao(${alturaKm}, ndotlGeo);
  vec3 luzSol = solSemAr * arDoSol;
  vec3 luzCeu = solSemAr * ceuNoChao(${alturaKm}, ndotlGeo);`,
    ],
    [
      LUZ_DO_CHAO_DE_HOJE,
      `  vec3 escuro = luzDoGlobo(vec3(0.0), lanterna);
  vec3 luz = escuro + (transmissao + nuvens.y) * arDoSol * (luzDoGlobo(vec3(ndotl) * solSemAr, lanterna) - escuro)
    + 0.5 * (1.0 + dot(nRelevo, n)) * luzCeu;`,
    ],
  ];
}

function comLuzDoChaoTabelada(frag: string, alturaKm: string): string {
  return trocasDaLuzDoChao(alturaKm).reduce((txt, [hoje, troca]) => {
    exigirUma(txt, hoje, 'a luz do chão de hoje');
    return txt.replace(hoje, () => troca);
  }, frag);
}

const MAIN_DA_CASCA = /* glsl */ `
void main() {
  vec3 ar = luzDaCascaTabelada(uCamLocal * ESTICA, vPosRaios * ESTICA, uDirSolLocal);
  gl_FragColor = vec4(ar * uLuzGanho, 1.0);
}
`;

export interface FragsDoArTabelado {
  superficie: string;
  ladrilho: string;
  nuvens: string;
  volume: string;
  atmosfera: string;
}

/** Os cinco fragmentos da Terra funda com o ar tabelado. */
export function fragsDoArTabelado(p: PedidoDoAr): FragsDoArTabelado {
  const cascaDeHoje = ATMOSFERA_CABECALHO + GLSL_TRANSMITANCIA_DO_SOL + GLSL_AR_NO_CAMINHO;
  if (!ATMOSFERA_PROFUNDIDADE_FRAG.startsWith(cascaDeHoje)) throw new Error('arTabeladoDaTerra: o cabeçalho da casca mudou');
  return {
    superficie: comLuzDoChaoTabelada(comArTabelado(TERRA_PROFUNDIDADE_FRAG, p), '0.0'),
    ladrilho: comLuzDoChaoTabelada(comArTabelado(LADRILHO_FRAG, p), 'max(vAlturaKm, 0.0)'),
    nuvens: comArTabelado(NUVENS_PROFUNDIDADE_FRAG, p),
    volume: comArTabelado(NUVENS_VOLUME_FRAG, p, GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME),
    atmosfera: comArTabelado(cascaDeHoje, p) + MAIN_DA_CASCA,
  };
}

/** Float32 → meia precisão, para subir as tabelas como RGBA16F. */
export function emMeiaPrecisao(v: Float32Array): Uint16Array {
  const u = new Uint16Array(v.length);
  for (let i = 0; i < v.length; i++) u[i] = THREE.DataUtils.toHalfFloat(v[i]);
  return u;
}

function prepararTextura<T extends THREE.Texture>(t: T): T {
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** As três tabelas lidas pelos shaders (a irradiância é só o céu, em E/E☉). */
export function texturasDoAr(t: Pick<TabelasDoAr, 'transmitancia' | 'espalhamento' | 'irradiancia' | 'largura'>, p: PedidoDoAr) {
  const { W, H, D } = t.largura;
  const transmitancia = prepararTextura(
    new THREE.DataTexture(emMeiaPrecisao(t.transmitancia), p.tamanhos.TW, p.tamanhos.TH, THREE.RGBAFormat, THREE.HalfFloatType),
  );
  const espalhamento = prepararTextura(new THREE.Data3DTexture(emMeiaPrecisao(t.espalhamento), W, H, D));
  espalhamento.wrapR = THREE.ClampToEdgeWrapping;
  const irradiancia = prepararTextura(
    new THREE.DataTexture(emMeiaPrecisao(t.irradiancia), p.tamanhos.IW, p.tamanhos.IH, THREE.RGBAFormat, THREE.HalfFloatType),
  );
  return { transmitancia, espalhamento, irradiancia };
}

/** Os uniformes que as variantes tabeladas acrescentam: as três tabelas e os espectros `U_*` da struct. */
export function uniformesDoArTabelado(
  texturas: ReturnType<typeof texturasDoAr>,
  p: PedidoDoAr,
): Record<string, THREE.IUniform> {
  const u: Record<string, THREE.IUniform> = {
    uTransmitanciaDoAr: { value: texturas.transmitancia },
    uEspalhamentoDoAr: { value: texturas.espalhamento },
    uIrradianciaDoAr: { value: texturas.irradiancia },
  };
  for (const [nome, v] of Object.entries(uniformesDoTrio(p.espectrosRGB))) u[nome] = { value: new THREE.Vector3().fromArray(v) };
  return u;
}

/** O menor valor de cada canal (rgba) de uma tabela RGBA. */
export function minimoPorCanal(v: Float32Array): [number, number, number, number] {
  const m: [number, number, number, number] = [Infinity, Infinity, Infinity, Infinity];
  for (let i = 0; i < v.length; i++) if (v[i] < m[i & 3]) m[i & 3] = v[i];
  return m;
}

export interface ArTabeladoDaTerra {
  frags: FragsDoArTabelado;
  uniformes: Record<string, THREE.IUniform>;
  /** o menor valor por canal da tabela de espalhamento (rgb = π·L/E, a = névoa simples) */
  minimoDoEspalhamento: [number, number, number, number];
  ms: number;
  dispose(): void;
}

/**
 * Gera as tabelas da Terra (síncrono: trava a página 1,6–3,4 s, medido na
 * P2a; aceito na opção) e devolve os fragmentos e os uniformes.
 */
export function montarArTabeladoDaTerra(): ArTabeladoDaTerra {
  const t0 = performance.now();
  const p = pedidoDoArDaTerra();
  const tabelas = gerarTabelasDoAr(p, fatoresDoBranco(p.passadas));
  const texturas = texturasDoAr(tabelas, p);
  return {
    frags: fragsDoArTabelado(p),
    uniformes: uniformesDoArTabelado(texturas, p),
    minimoDoEspalhamento: minimoPorCanal(tabelas.espalhamento),
    ms: performance.now() - t0,
    dispose() {
      texturas.transmitancia.dispose();
      texturas.espalhamento.dispose();
      texturas.irradiancia.dispose();
    },
  };
}
