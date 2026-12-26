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
// texto da fonte e as leituras das tabelas (`arAtePonto` com o nome e a
// assinatura de hoje). A luz que chega troca por pares [hoje, troca]: a do
// chão (P2c, `trocasDaLuzDoChao`) na superfície e no ladrilho, e a das
// nuvens (P3a, `trocasDaLuzDasNuvens`, `trocasDaLuzDoVolume`) nas duas nuvens.
//
// UNIDADES: o frame esticado (chão = esfera unitária) vai à fonte por
// escala uniforme, p_km = p · 6360; o topo da fonte é 6420 km. A tabela de
// espalhamento já sai em π·L/E com o branco no Sol fora do ar (a unidade do
// app); a saída só leva o ganho de hoje (`uLuzGanho`), nos mesmos lugares.
// ============================================================
import * as THREE from 'three';
import {
  chaveDoAr,
  desempacotarAr,
  empacotarAr,
  fatoresDoBranco,
  pedidoDoArDaTerra,
  type PedidoDoAr,
  type TabelasEmMeia,
} from '../../../lib/atlas/arTabelado';
import { fetchBinary } from '../../config';
import {
  ATMOSFERA_CABECALHO,
  ATMOSFERA_PROFUNDIDADE_FRAG,
  GLSL_AR_NO_CAMINHO,
  GLSL_DENTRO_DO_DISCO_DO_SOL,
  GLSL_TRANSMITANCIA_DO_SOL,
  comPesoDaFusao,
} from '../../shaders/terra/arShaders';
import { LADRILHO_FRAG } from '../../shaders/terra/ladrilhoShaders';
import {
  GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME,
  NUVEM_TERMINADOR,
  NUVENS_PROFUNDIDADE_FRAG,
  NUVENS_VOLUME_FRAG,
} from '../../shaders/terra/nuvensShaders';
import { TERRA_PROFUNDIDADE_FRAG } from '../../shaders/terra/superficieShaders';
import { corpoDaFonteDoAr, gerarTabelasDoAr, textoDoPreCalculo, uniformesDoTrio } from './tabelasDoAr';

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
 * As LEITURAS das tabelas (`arAtePonto` com o nome e a assinatura de hoje,
 * a luz do chão e das nuvens) e a luz da casca. Quem inclui já traz `GLSL_GUARDAS`, `GLSL_SOMBRA_ECLIPSE` e os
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

// A LUZ DO CHAO (P2c) e DAS NUVENS (P3a), em E/E☉: o Sol direto ABSOLUTO
// (a transmitancia ate o topo com a fracao do disco no horizonte, sem
// cosseno: quem chama poe o da encosta) e o ceu sobre o plano horizontal
// (a tabela de irradiancia so tem o ceu). O raio preso entre o chao + 1 m
// e o topo.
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
// centro. Em vista, a transmitancia da visada (1 fora do ar, 0 com o chao
// atras: GetSkyRadiance ja da 0 quando o raio bate no chao).
vec3 luzDaCascaTabelada(vec3 camera, vec3 noAr, vec3 solLocal, out vec3 vista) {
  vec3 paraOFragmento = noAr - camera;
  float distancia = length(paraOFragmento);
  vec3 raio = paraOFragmento / max(distancia, 1.0e-6);
  float tFragmento = dot(noAr, raio);
  vec3 perto = noAr - tFragmento * raio;
  float perto2 = dot(perto, perto);
  float tCamera = tFragmento - distancia;
  float topo2 = TOPO_DA_FONTE * TOPO_DA_FONTE;
  vista = vec3(1.0);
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
  vista = clamp(transmitancia, 0.0, 1.0);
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

function comTrocas(frag: string, trocas: [string, string][], rotulo: string): string {
  return trocas.reduce((txt, [hoje, troca]) => {
    exigirUma(txt, hoje, rotulo);
    return txt.replace(hoje, () => troca);
  }, frag);
}

const LO = NUVEM_TERMINADOR.lo.toFixed(2);
const HI = NUVEM_TERMINADOR.hi.toFixed(2);
const PISO = NUVEM_TERMINADOR.pisoNoturno.toFixed(2);

/**
 * A luz da casca de nuvens pela mesma tabela (P3a), em pares [texto de
 * hoje, troca]: o topo inferido recebe o Sol direto ABSOLUTO que atravessa
 * o ar até ele (a tabela já apaga o Sol abaixo do horizonte do topo, então
 * o corte `solAcimaDoHorizonte` de hoje sai) e soma o céu da tabela, que
 * hoje a nuvem não recebia, pesado pela inclinação do relevo como no chão.
 * Com a porta, o piso noturno fixo sai da conta (P3b): além do Sol direto a
 * nuvem fica só com o céu da tabela.
 */
export function trocasDaLuzDasNuvens(): [string, string][] {
  return [
    [
      `  float cosDoPorDoSol = -sqrt(2.0 * topoKm / RAIO_KM);
  float solAcimaDoHorizonte = linstep(cosDoPorDoSol - DISCO_DO_SOL, cosDoPorDoSol, ndotl);
  vec3 dia = max(
    linstep(${LO}, ${HI}, ndotl)
      * mix(razao * sombraPropria, 1.0, multipla)
      * transmitanciaDoSol(topoKm, ndotl) * solAcimaDoHorizonte,
    vec3(${PISO})
  );`,
      `  vec3 dia = linstep(${LO}, ${HI}, ndotl)
      * mix(razao * sombraPropria, 1.0, multipla)
      * solDiretoNoChao(topoKm, ndotl)
    + 0.5 * (1.0 + dot(nRelevo, n)) * ceuNoChao(topoKm, ndotl);`,
    ],
  ];
}

/**
 * A luz da nuvem de volume pela mesma tabela (P3a), em pares [texto de
 * hoje, troca]: cada amostra da marcha recebe o Sol direto absoluto na
 * altura do PRÓPRIO ponto (não mais no topo óptico calibrado do modo fundo,
 * que só existia para o corte do horizonte, agora dentro da tabela) e o céu
 * da tabela nessa altura, que chega atravessando a nuvem acima do ponto na
 * própria coluna, apagado como a parcela múltipla; o céu entra numa soma à
 * parte (`corCeu`), somada no fim. Com a porta, o piso noturno fixo
 * (`corPiso`) sai da soma (P3b): além do Sol direto a nuvem fica só com o
 * céu da tabela.
 */
export function trocasDaLuzDoVolume(): [string, string][] {
  return [
    ['  vec3 corPiso = vec3(0.0);\n  vec3 corSimples = vec3(0.0);\n  vec3 corMultipla = vec3(0.0);', '  vec3 corSimples = vec3(0.0);\n  vec3 corMultipla = vec3(0.0);\n  vec3 corCeu = vec3(0.0);'],
    [
      `    // O topo óptico da calibração é o do modo fundo. A geometria abaixo
    // do teto usa a espessura reescalada, só para as marchas.
    float topoOpticoKm = ESPESSURA_OPTICA_KM * tauVertical / TAU_TETO;
    float cosDoPorDoSol = -sqrt(max(2.0 * topoOpticoKm / RAIO_DO_AR_KM, 0.0));
    float solAcima = linstep(cosDoPorDoSol - DISCO_DO_SOL, cosDoPorDoSol, ndotl);
    vec3 pesado = peso * fatorDeEclipse(ponto / ESTICA, n, ndotl);
    corPiso += pesado * ${PISO};
    if (solAcima > 0.0) {
      vec3 nPonto = normSeguro(ponto);
      float mu0 = max(dot(sol, nPonto), MU0_MINIMO);
      float mu = max(abs(dot(rumo, nPonto)), 0.05);
      float tauSolar = tauAteOSol(ponto, nPonto, sol, mu0, gx, gy, pixelKm, forcaDoContraste);
      float multipla = FRACAO_MULTIPLA_OPACA * (1.0 - exp(-tauVertical));
      vec3 luz = linstep(${LO}, ${HI}, ndotl)
        * solAcima * transmitanciaDoSol(topoOpticoKm, ndotl) * pesado;
      corSimples += luz * (1.0 - multipla) * normalizacaoDaLaje(tauVertical, mu, mu0) * exp(-tauSolar);
      corMultipla += luz * multipla * exp(-EXTINCAO_DA_MULTIPLA * tauSolar);
    }`,
      `    // (porta) a altura do PROPRIO ponto vale para o Sol e para o ceu
    float alturaKm = (length(ponto) - 1.0) * RAIO_DO_AR_KM;
    vec3 solDireto = solDiretoNoChao(alturaKm, ndotl);
    vec3 pesado = peso * fatorDeEclipse(ponto / ESTICA, n, ndotl);
    // o ceu chega atravessando a nuvem acima do ponto, na propria coluna
    float tauAcima = extincaoDaColuna(tauVertical) * max(BASE_KM + espessuraDaColuna(tauVertical) - alturaKm, 0.0);
    corCeu += pesado * ceuNoChao(alturaKm, ndotl) * exp(-EXTINCAO_DA_MULTIPLA * tauAcima);
    if (max(solDireto.r, max(solDireto.g, solDireto.b)) > 0.0) {
      vec3 nPonto = normSeguro(ponto);
      float mu0 = max(dot(sol, nPonto), MU0_MINIMO);
      float mu = max(abs(dot(rumo, nPonto)), 0.05);
      float tauSolar = tauAteOSol(ponto, nPonto, sol, mu0, gx, gy, pixelKm, forcaDoContraste);
      float multipla = FRACAO_MULTIPLA_OPACA * (1.0 - exp(-tauVertical));
      vec3 luz = linstep(${LO}, ${HI}, ndotl) * solDireto * pesado;
      corSimples += luz * (1.0 - multipla) * normalizacaoDaLaje(tauVertical, mu, mu0) * exp(-tauSolar);
      corMultipla += luz * multipla * exp(-EXTINCAO_DA_MULTIPLA * tauSolar);
    }`,
    ],
    ['  vec3 cor = max(corPiso, corSimples + corMultipla);', '  vec3 cor = corSimples + corMultipla + corCeu;'],
  ];
}

const MAIN_DA_CASCA = /* glsl */ `
// a composicao da casca de hoje (saida = ar + T.fundo, alfa = 1 - T escalar,
// os limites ditos la): T e a desta tabela, com aerossol e ozonio; o disco
// do Sol fica fora do alfa (a extincao dele e a da CPU)
void main() {
  float foraDoDisco = 1.0 - dentroDoDiscoDoSol(normalize(vPosRaios - uCamLocal), uDirSolLocal);
  vec3 vista;
  vec3 ar = luzDaCascaTabelada(uCamLocal * ESTICA, vPosRaios * ESTICA, uDirSolLocal, vista);
  float opaco = clamp(1.0 - (vista.r + vista.g + vista.b) / 3.0, 0.0, 1.0);
  opaco *= foraDoDisco;
  gl_FragColor = vec4(ar * uLuzGanho, opaco);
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
    superficie: comTrocas(comArTabelado(TERRA_PROFUNDIDADE_FRAG, p), trocasDaLuzDoChao('0.0'), 'a luz do chão de hoje'),
    ladrilho: comTrocas(comArTabelado(LADRILHO_FRAG, p), trocasDaLuzDoChao('max(vAlturaKm, 0.0)'), 'a luz do chão de hoje'),
    nuvens: comPesoDaFusao(
      comTrocas(comArTabelado(NUVENS_PROFUNDIDADE_FRAG, p), trocasDaLuzDasNuvens(), 'a luz das nuvens de hoje'),
      'entra',
      false,
    ),
    volume: comPesoDaFusao(
      comTrocas(
        comArTabelado(NUVENS_VOLUME_FRAG, p, GLSL_TRANSMITANCIA_DO_SOL_NO_VOLUME),
        trocasDaLuzDoVolume(),
        'a luz do volume de hoje',
      ),
      'entra',
      false,
    ),
    atmosfera: comPesoDaFusao(comArTabelado(cascaDeHoje, p) + GLSL_DENTRO_DO_DISCO_DO_SOL + MAIN_DA_CASCA, 'entra', true),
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

/** As três tabelas lidas pelos shaders (a irradiância é só o céu, em E/E☉), direto dos Uint16. */
export function texturasDoAr(t: TabelasEmMeia, p: PedidoDoAr) {
  const T = p.tamanhos;
  const transmitancia = prepararTextura(new THREE.DataTexture(t.transmitancia, T.TW, T.TH, THREE.RGBAFormat, THREE.HalfFloatType));
  const espalhamento = prepararTextura(new THREE.Data3DTexture(t.espalhamento, T.NU * T.MU_S, T.MU, T.R));
  espalhamento.wrapR = THREE.ClampToEdgeWrapping;
  const irradiancia = prepararTextura(new THREE.DataTexture(t.irradiancia, T.IW, T.IH, THREE.RGBAFormat, THREE.HalfFloatType));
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
    // o peso da entrada (`comPesoDaFusao`): 1 = o ar tabelado inteiro
    uFusaoDoAr: { value: 1 },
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
  /** de onde vieram as tabelas: o arquivo pronto ou a geração na placa */
  origem: 'arquivo' | 'gerado';
  ms: number;
  dispose(): void;
}

/** O arquivo das tabelas prontas, sob a base do app (publicado como `.bin` + `.bin.gz`). */
export const ARQUIVO_DO_AR = 'data/atlas/ar-da-terra.bin';

/**
 * A geração na placa (trava a página 1,6–3,4 s, medido na P2a): as tabelas
 * em meia precisão, como sobem, e o mínimo do espalhamento tirado antes da
 * meia precisão. É o fabricante do arquivo e a reserva quando ele falta.
 */
export function gerarTabelasEmMeia(p: PedidoDoAr): TabelasEmMeia {
  const t = gerarTabelasDoAr(p, fatoresDoBranco(p.passadas));
  return {
    transmitancia: emMeiaPrecisao(t.transmitancia),
    irradiancia: emMeiaPrecisao(t.irradiancia),
    espalhamento: emMeiaPrecisao(t.espalhamento),
    minimo: minimoPorCanal(t.espalhamento),
  };
}

/** A chave das tabelas de hoje (pedido, branco e shaders do pré-cálculo); cobrada por teste, não pelo app. */
export function chaveDoArDaTerra(p = pedidoDoArDaTerra()): string {
  return chaveDoAr(p, fatoresDoBranco(p.passadas), textoDoPreCalculo(p));
}

/** O pacote gerado agora, para o fabricante (`scripts/visual/ar-tabelado.mjs`). */
export function pacoteDoArGerado(): { bin: Uint8Array; chave: string } {
  const p = pedidoDoArDaTerra();
  const chave = chaveDoArDaTerra(p);
  return { bin: empacotarAr(gerarTabelasEmMeia(p), p.tamanhos, chave), chave };
}

let avisouSemArquivo = false;

/**
 * As tabelas da Terra pelo arquivo pronto (`fetchBinary`, o mesmo caminho
 * dos outros .bin); sem ele, ou se a marca, as dimensões ou o tamanho não
 * conferem, um aviso por sessão e a geração na placa. Devolve os
 * fragmentos e os uniformes.
 */
export async function montarArTabeladoDaTerra(base: string): Promise<ArTabeladoDaTerra> {
  const t0 = performance.now();
  const p = pedidoDoArDaTerra();
  let tabelas: TabelasEmMeia;
  let origem: ArTabeladoDaTerra['origem'] = 'arquivo';
  try {
    tabelas = desempacotarAr(await fetchBinary(`${base}${ARQUIVO_DO_AR}`, undefined, 'low'), p.tamanhos);
  } catch (e) {
    if (!avisouSemArquivo) {
      avisouSemArquivo = true;
      console.warn(`[ar tabelado] ${ARQUIVO_DO_AR} não veio ou não confere (${e instanceof Error ? e.message : String(e)}); gera na placa`);
    }
    tabelas = gerarTabelasEmMeia(p);
    origem = 'gerado';
  }
  const texturas = texturasDoAr(tabelas, p);
  return {
    frags: fragsDoArTabelado(p),
    uniformes: uniformesDoArTabelado(texturas, p),
    minimoDoEspalhamento: tabelas.minimo,
    origem,
    ms: performance.now() - t0,
    dispose() {
      texturas.transmitancia.dispose();
      texturas.espalhamento.dispose();
      texturas.irradiancia.dispose();
    },
  };
}
