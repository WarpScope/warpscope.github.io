// Serve: lei — a Lua obedece Lommel-Seeliger derivado por quadratura, a libração do kernel e a cadeia de luz heliocêntrica
// ============================================================
// A LUA RESOLVIDA (F2b) — os cinco juízes do módulo:
//
//  1. O ORÁCULO DE LOMMEL-SEELIGER POR QUADRATURA (correção de fato 1
//     do desenho da onda, traduzido do regolithPhotometry.test.ts do
//     doador): o teste NÃO lê o 4/3 do módulo para conferi-lo —
//     INTEGRA os dois perfis de radiância sobre o disco visível em
//     fase zero, RESOLVE a razão de neutralidade de fluxo e cobra que
//     o literal do GLSL seja o que a integral produziu. Valor ajustado
//     a olho falha.
//  2. O ORÁCULO DE ORIENTAÇÃO (emenda D-E4): o transform do mesh em 3
//     instantes contra `subSolarPoint('moon')` — a rotação síncrona E a
//     LIBRAÇÃO entram pelos termos periódicos do W do kernel, e o
//     controle negativo (mapeamento espelhado) TEM de falhar.
//  3. A CADEIA DE LUZ (o oráculo Europa/Júpiter prometido em luz.ts,
//     adaptado): a irradiância da Lua sai da distância HELIOCÊNTRICA
//     da cadeia (Terra + geocêntrica) — razão Lua/Terra ≈ 1 a ±1e-2 —
//     e o controle negativo prova que a distância AO PAI daria um erro
//     de ~150.000× (o bug que o contrato de luz.ts proíbe).
//  4. GATE + CARGA PREGUIÇOSA, como a Terra — e o contrato próprio da
//     Lua: SEM efeméride não há corpo (o retrato não tem luas).
//  5. TEXTO-FONTE: sem relógio, sem chunk, sem termo ambiente, sem
//     especular. O texto lido aqui é o de `lua.ts` e o do shader
//     MONTADO — nunca o de outro arquivo. A fiação do posto no Director
//     (traços, palco, rótulos, captura, teardown) mudou de casa em 22/08
//     para `director.test.ts`, que é o dono dela: refatorar o Director
//     não pode quebrar o teste da Lua.
// ============================================================
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { MetaEfemerides } from '../../../lib/atlas/efemerides';
import { decodeEfemerides, MotorEfemerides } from '../../../lib/atlas/efemerides';
import { subSolarPoint } from '../../../lib/atlas/orientacao';
import { GRADE_DA_LUA } from '../../../lib/atlas/gradeDeLadrilhos';
import { IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import { ganhoFundido, irradianciaRelativa } from '../../../lib/atlas/luz';
import {
  LANTERNA_DE_LEITURA,
  S_DO_TERMINADOR,
  ganhoDoGlobo,
} from '../../../lib/atlas/luzDaVisita';
import { eclipticaParaEquatorial, AU_PARA_PC } from '../../../lib/atlas/frameGalactico';
import {
  BETA_EMISSAO,
  EXPO_M0,
  SIGMA_PX,
  picoDaPsf,
  psfPointSizePx,
} from '../../luzDaCasa';
import { EPOCA_JD_TDB } from '../planetas/retrato2026';
import { Planetas, magDoVertice } from '../planetas/planetas';
import { IDS_DOS_PONTOS } from '../planetas/fotometria';
import { JD_DO_FILME_TDB, LUA_PC } from '../../cinematic/filmes/galactico/atos/volta';
import { passoDoPalco, quadroDoPalcoVazio } from '../../director/palco';
import type { PostoNoPalco } from '../../director/palco';
import {
  ESCALA_DA_NORMAL_DA_LUA,
  ESPERA_DO_TETO_PELO_INDICE_S, PASSAGEM_DO_TERRENO_S,
  LS_NORMALIZACAO,
  LS_NORMALIZACAO_GLSL,
  LUA_FRAG,
  LuaResolvida,
  RAIO_LUA_PC,
} from './lua';
import { eixosDoMesh } from './terra';
import type { ManifestDeTexturas } from './terra';
import { CARENCIA_DA_DESCARGA_S, type OpcoesDeTextura, type TexturasDoCorpo } from './texturas';

const DATA_DIR = fileURLToPath(new URL('../../../../public/data/atlas/', import.meta.url));
const meta = JSON.parse(
  readFileSync(join(DATA_DIR, 'efemerides_meta.json'), 'utf8')
) as MetaEfemerides;
const binNode = readFileSync(join(DATA_DIR, 'efemerides.bin'));
const motor = new MotorEfemerides(
  decodeEfemerides(
    binNode.buffer.slice(binNode.byteOffset, binNode.byteOffset + binNode.byteLength),
    meta
  )
);
const MANIFEST = JSON.parse(
  readFileSync(join(DATA_DIR, 'texturas.json'), 'utf8')
) as ManifestDeTexturas;

/** o jd PINADO da onda (eclipse solar de 2024) + dois controles na janela */
const JDS = [2460409.26395835, EPOCA_JD_TDB, 2458327.34980323];
const JD = JDS[0];

const FONTE = readFileSync(new URL('./lua.ts', import.meta.url), 'utf8');

function grau360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

// ------------------------------------------------------------
// 1. Lommel-Seeliger por quadratura — a lei independente do código
// ------------------------------------------------------------

/**
 * Fluxo ponderado por área projetada de um perfil de radiância sobre o
 * hemisfério visível de uma esfera unitária em FASE ZERO (luz e
 * observador coincidentes) — a tradução exata do oráculo do doador:
 * anel no ângulo polar θ do ponto sub-observador tem área
 * 2π·senθ·dθ, escorço cosθ, e μ == μ₀ == cosθ porque as duas direções
 * coincidem.
 */
function fluxoEmFaseZero(radiancia: (mu: number) => number): number {
  const passos = 200_000;
  const dTheta = Math.PI / 2 / passos;
  let fluxo = 0;
  for (let i = 0; i < passos; i++) {
    const theta = (i + 0.5) * dTheta;
    const mu = Math.cos(theta);
    fluxo += radiancia(mu) * mu * 2 * Math.PI * Math.sin(theta) * dTheta;
  }
  return fluxo;
}

describe('1. a normalização de Lommel-Seeliger, por QUADRATURA', () => {
  it('deriva o 4/3 da neutralidade de fluxo contra Lambert — não do gosto', () => {
    const fluxoLambert = fluxoEmFaseZero((mu) => mu);
    // LS sem normalização: μ₀/(μ₀+μ) = 1/2 em todo o disco em fase zero
    // — o disco chato da Lua cheia
    const fluxoLsCru = fluxoEmFaseZero((mu) => mu / (mu + mu));
    const normalizacao = fluxoLambert / fluxoLsCru;
    expect(normalizacao).toBeCloseTo(4 / 3, 5);
    // e a constante exportada é EXATAMENTE a derivada (4/3 como conta)
    expect(LS_NORMALIZACAO).toBe(4 / 3);
  });

  it('o GLSL embarca o valor DERIVADO, e nenhum outro', () => {
    // o literal sai do GLSL MONTADO (o texto que a GPU compila) — um
    // número trocado no shader, venha de onde vier, reprova aqui
    const literal = LUA_FRAG.match(/float ls = ([0-9.]+) \* mu0 \/ max\(mu0 \+ mu, 1\.0e-4\);/);
    expect(literal).not.toBeNull();
    expect(Number(literal?.[1])).toBeCloseTo(4 / 3, 6);
    expect(literal?.[1]).toBe(LS_NORMALIZACAO_GLSL);
  });

  it('redistribui o brilho sem mudar o fluxo da fase cheia', () => {
    const fluxoLambert = fluxoEmFaseZero((mu) => mu);
    const fluxoLs = fluxoEmFaseZero((mu) => LS_NORMALIZACAO * (mu / (mu + mu)));
    expect(fluxoLs / fluxoLambert).toBeCloseTo(1, 5);
    // ...e a distribuição MUDA de verdade: Lambert cai rumo ao limbo,
    // LS é CHATA em fase zero — o fato fotométrico conferível
    expect(LS_NORMALIZACAO * (0.1 / 0.2)).toBeCloseTo(LS_NORMALIZACAO * (0.9 / 1.8), 12);
  });
});

// ------------------------------------------------------------
// 2. O oráculo de orientação — libração incluída, pelo kernel
// ------------------------------------------------------------

function dirSolCena(jd: number): readonly [number, number, number] {
  const p = motor.posicaoHeliocentrica('moon', jd);
  const norma = Math.hypot(p.x, p.y, p.z);
  return eclipticaParaEquatorial([-p.x / norma, -p.y / norma, -p.z / norma]);
}

function subSolarDosEixos(
  eixos: { colunaX: readonly number[]; colunaY: readonly number[]; colunaZ: readonly number[] },
  dir: readonly number[]
): { lonEastDeg: number; latDeg: number } {
  const dot = (a: readonly number[], b: readonly number[]) =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return {
    lonEastDeg: grau360(Math.atan2(-dot(dir, eixos.colunaZ), dot(dir, eixos.colunaX)) / (Math.PI / 180)),
    latDeg: Math.asin(Math.max(-1, Math.min(1, dot(dir, eixos.colunaY)))) / (Math.PI / 180),
  };
}

function malhaDaSuperficie(group: THREE.Object3D): THREE.Mesh {
  for (const c of group.children) {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.SphereGeometry) return c;
  }
  throw new Error('malhaDaSuperficie: nenhuma esfera no grupo');
}

describe('2. o oráculo de orientação da Lua (D-E4)', () => {
  it.each(JDS)('o transform do MESH põe o Sol a pino onde o Horizons diz — jd %f', async (jd) => {
    const { lua } = luaDeTeste();
    const perto = centroPc(jd);
    perto.z += RAIO_LUA_PC * 4;
    const q = quadro(perto, { jdTdb: jd });
    lua.atualizar(q);
    await flush();
    expect(lua.atualizar(q).emQuadro).toBe(true);
    const doMesh = subSolarDosEixos(eixosDoMesh(malhaDaSuperficie(lua.group)), dirSolCena(jd));
    const oraculo = subSolarPoint('moon', jd, motor);
    expect(doMesh.lonEastDeg).toBeCloseTo(oraculo.lonEastDeg, 8);
    expect(doMesh.latDeg).toBeCloseTo(oraculo.latPlanetocentricaDeg, 8);
    lua.dispose();
  });

  it('a LIBRAÇÃO está no W: o sub-ponto anda em longitude ao longo do mês', () => {
    const termos = IAU_ORIENTATIONS.moon.nutPrec ?? [];
    const doW = termos.filter((t) => t.pmAmpDeg !== undefined);
    expect(doW.length).toBeGreaterThanOrEqual(8);
    expect(Math.max(...doW.map((t) => Math.abs(t.pmAmpDeg ?? 0)))).toBeCloseTo(3.561, 3);
  });

  it('controle negativo: deitar o polo no equador no MESH reprova', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    const q = quadro(perto);
    lua.atualizar(q);
    await flush();
    expect(lua.atualizar(q).emQuadro).toBe(true);
    const mesh = malhaDaSuperficie(lua.group);
    const e = mesh.matrix.elements;
    // troca X↔Y: o polo cai no meridiano-primo (Y↔Z quase não mexe
    // a latitude quando o Sol já está no equador — lua nova)
    for (let i = 0; i < 3; i++) {
      const tmp = e[i];
      e[i] = e[4 + i];
      e[4 + i] = tmp;
    }
    const doMesh = subSolarDosEixos(eixosDoMesh(mesh), dirSolCena(JD));
    const oraculo = subSolarPoint('moon', JD, motor);
    expect(Math.abs(doMesh.latDeg - oraculo.latPlanetocentricaDeg)).toBeGreaterThan(40);
    lua.dispose();
  });
});

// ------------------------------------------------------------
// A classe, com carga INJETADA (nenhum fetch de verdade)
// ------------------------------------------------------------

const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};

function luaDeTeste() {
  const chamadas: string[] = [];
  const lua = new LuaResolvida({
    tier: () => 'cinema',
    maxTextureSize: 16384,
    base: '',
    buscarManifest: async (url) => {
      chamadas.push(`manifest:${url}`);
      return MANIFEST;
    },
    carregarTextura: async (url) => {
      chamadas.push(`tex:${url}`);
      return new THREE.Texture();
    },
  });
  return { lua, chamadas };
}

/** O INSTRUMENTO DA CASA, importado e não redigitado — é ele que o
 *  Director entrega ao `Planetas` (`CALIBRACAO_DA_CASA`), e o halo do ponto
 *  da Lua sai dele. */
const PSF = { expoM0: EXPO_M0, sigmaPx: SIGMA_PX, beta: BETA_EMISSAO } as const;

/** centro da Lua em pc na cena, pelo mesmo caminho do módulo. */
function centroPc(jd: number): THREE.Vector3 {
  const p = motor.posicaoHeliocentrica('moon', jd);
  const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
  return new THREE.Vector3(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
}

function quadro(camPosPc: THREE.Vector3, extra: Partial<Parameters<LuaResolvida['atualizar']>[0]> = {}) {
  return {
    jdTdb: JD,
    fonte: motor as unknown as { posicaoHeliocentrica(id: string, jd: number): { x: number; y: number; z: number } },
    camPosPc,
    screenHPx: 1080,
    fovDeg: 58,
    ligado: true,
    focoDoAtlas: false,
    pedidoDoRoteiro: false,
    politica: 'assistida' as const,
    tS: 0,
    // o instrumento e o relógio da cessão do ponto (item 108)
    dtS: 1 / 60,
    pr: 1,
    salto: false,
    ...extra,
  };
}

describe('3. a cadeia de luz da Lua (o oráculo Europa/Júpiter, adaptado)', () => {
  it('a razão de irradiância Lua/Terra é ≈ 1 a ±1e-2 nos três instantes', () => {
    for (const jd of JDS) {
      const lua = motor.posicaoHeliocentrica('moon', jd);
      const terra = motor.posicaoHeliocentrica('earth', jd);
      const eLua = irradianciaRelativa(Math.hypot(lua.x, lua.y, lua.z));
      const eTerra = irradianciaRelativa(Math.hypot(terra.x, terra.y, terra.z));
      // a Lua está a ≤ 0,00257 UA da Terra: a irradiância dela é a da
      // vizinhança da Terra, sempre — se isto falhar, alguém alimentou
      // a lei com a distância errada
      expect(Math.abs(eLua / eTerra - 1)).toBeLessThan(1e-2);
    }
  });

  it('controle negativo: a distância AO PAI daria irradiância ~150.000× alta', () => {
    const geo = motor.posicao('moon', JD); // geocêntrica por construção
    const rGeo = Math.hypot(geo.x, geo.y, geo.z);
    expect(rGeo).toBeLessThan(0.003);
    // MIN_UA clampa 0,00257 → 0,05, senão seria ~150.000×; mesmo
    // clampada a razão fica 400/1 ≈ 400× — nunca plausível
    expect(irradianciaRelativa(rGeo) / irradianciaRelativa(1)).toBeGreaterThan(100);
  });

  /**
   * A PROMESSA MUDOU DUAS VEZES, e as duas estão declaradas. No ITEM 91
   * o uniform passou a ser a exposição da visita; no ITEM 93 ele virou
   * **1 literal** em `assistida` — o Sol do NASA Eyes —, e E(d) bit a
   * bit em `real`.
   *
   * O PINO BIT-IDÊNTICO DO 91 CAIU AQUI, e caiu autorizado: o contrato
   * do 93 diz em letra que "bit-idêntico da Terra/Lua do item 91: cai".
   * Antes o ganho da Lua era `ganhoFundido(rUA, 'assistida')` ≈ 1,0118 —
   * a âncora quase, mas não exatamente, em 1. Este bloco mede a queda em
   * vez de a esconder: o número velho fica escrito, e a diferença é de
   * 1,2 %.
   */
  it('uLuzGanho do MESH é 1 em assistida e E(d) em real — e o pino do 91 caiu, com o delta medido', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    const e = lua.atualizar(quadro(perto));
    expect(e.emQuadro).toBe(true);
    const p = motor.posicaoHeliocentrica('moon', JD);
    const rUA = Math.hypot(p.x, p.y, p.z);
    expect(e.rUA).toBe(rUA);
    const mat = (lua.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(mat.uniforms.uLuzGanho.value).toBe(1);
    expect(mat.uniforms.uLuzGanho.value).toBe(ganhoDoGlobo(rUA, 'assistida'));
    // a política troca o MESMO uniform no tick seguinte
    lua.atualizar(quadro(perto, { politica: 'real' }));
    expect(mat.uniforms.uLuzGanho.value).toBe(ganhoDoGlobo(rUA, 'real'));
    expect(Object.is(ganhoDoGlobo(rUA, 'real'), ganhoFundido(rUA, 'real'))).toBe(true);
    // O QUE CAIU, com número: neste jd a Lua está a 0,9991 UA e o ganho
    // de antes era 1,000635 — o pino bit-idêntico morre por 0,063 %, que
    // é MENOS de um nível de 255. Quem move `lua` e `terralua` na tela é
    // a LANTERNA, não este número.
    const ANTES_DO_93 = ganhoFundido(rUA, 'assistida');
    expect(ANTES_DO_93).toBeCloseTo(1.000634968993, 9);
    expect(Object.is(ganhoDoGlobo(rUA, 'assistida'), ANTES_DO_93)).toBe(false);
    expect(Math.abs(1 / ANTES_DO_93 - 1)).toBeCloseTo(0.000634566, 8);
    lua.dispose();
  });

  /**
   * ITEM 93, PROVA 5 — A LUA RECEBE A LANTERNA E **NÃO** RECEBE A
   * LOGÍSTICA. É a decisão do contrato §4.3: o disco chato de
   * Lommel-Seeliger é o fato que se confere contra uma fotografia, e o
   * Eyes, que usa Phong até aqui, é PIOR nisto.
   *
   * O JUIZ LÊ O UNIFORM, não o texto: com a receita revertida os dois
   * uniformes ficariam em 0 nas duas políticas, e o `uTerminadorS`
   * declarado a 3 seria a assinatura de alguém ter posto a logística na
   * Lua por engano — o shader dela não o consome, e por isso ele vale 3
   * aqui SEM mudar um pixel do disco (a prova de que não mudou é a foto
   * `capturas/item93-lua-cheia.png`).
   */
  it('PINO 93: a Lua recebe a lanterna de leitura, e o BRDF continua LS', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    expect(lua.atualizar(quadro(perto)).emQuadro).toBe(true);
    const mat = (lua.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(mat.uniforms.uLanternaLeitura.value).toBe(LANTERNA_DE_LEITURA);
    // em `real` a lanterna APAGA — a decisão 2 do dono vale aqui também
    lua.atualizar(quadro(perto, { politica: 'real' }));
    expect(mat.uniforms.uLanternaLeitura.value).toBe(0);
    expect(mat.uniforms.uTerminadorS.value).toBe(0);
    lua.atualizar(quadro(perto));
    expect(mat.uniforms.uTerminadorS.value).toBe(S_DO_TERMINADOR);
    // e o MAIN não consome o `s`: o BRDF continua sendo o LS puro. Lê-se
    // o corpo do main, não o shader inteiro — o helper da logística está
    // no chunk compartilhado e ESTAR lá não é usá-lo.
    const main = LUA_FRAG.slice(LUA_FRAG.indexOf('void main()'));
    expect(main).not.toContain('terminadorSuave(');
    expect(main).toContain('lanternaDeLeitura(');
    lua.dispose();
  });

  /**
   * PINO 93/104 — O INVARIANTE NOVO: assistido SEMPRE traduzido, real
   * SEMPRE cru. Este dente nasceu em 26/08 cobrando a fiação da porta
   * `?calib=`, achada por SABOTAGEM: apagar o `q.calibracao` da chamada de
   * `escreverLuzDaVisita` compilava e atravessava os 2.360 testes calado.
   *
   * A porta MORREU no mesmo dia — ele escolheu a C1, ela virou o padrão —,
   * e o dente ficou, com o alvo que sobrou. O gate da tradução passou a
   * ser o `uTerminadorS` (a convenção "0 = Lambert cru", que é dizer
   * `?luz=real`), então este uniforme deixou de ser só a suavidade do
   * terminador: é ele que acende e apaga a TRADUÇÃO. Um corpo que o
   * escrevesse sem passar a política acenderia a curva do Eyes dentro do
   * modo que promete penumbra física — a decisão 2 do dono desfeita por
   * dentro, e sem uma linha vermelha. O que o chunk FAZ com o uniforme é
   * cobrado em `luzDaVisita.test.ts`, que executa o GLSL.
   *
   * E COBRA A MORTE DAS CHAVES: um `uTraduzDaTela` de volta no bloco de
   * uniformes é uma segunda dose de brilho assistido entrando pela porta
   * de trás.
   */
  it('PINO 93/104: a Lua assistida traduz, e em `real` os dois zeram', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    lua.atualizar(quadro(perto));
    const mat = (lua.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(mat.uniforms.uTraduzDaTela).toBeUndefined();
    expect(mat.uniforms.uLanternaDepois).toBeUndefined();
    expect(mat.uniforms.uLanternaLeitura.value).toBe(LANTERNA_DE_LEITURA);
    expect(mat.uniforms.uTerminadorS.value).toBeGreaterThan(0);
    lua.atualizar(quadro(perto, { politica: 'real' }));
    expect(Object.is(mat.uniforms.uLanternaLeitura.value, 0)).toBe(true);
    expect(Object.is(mat.uniforms.uTerminadorS.value, 0)).toBe(true);
    lua.atualizar(quadro(perto));
    expect(mat.uniforms.uTerminadorS.value).toBeGreaterThan(0);
    lua.dispose();
  });

  it('o sub-ponto solar do UNIFORM bate com o oráculo — a fiação inteira', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    lua.atualizar(quadro(perto));
    const mat = (lua.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    const dir = mat.uniforms.uDirSolLocal.value as THREE.Vector3;
    const lon = grau360(Math.atan2(-dir.z, dir.x) / (Math.PI / 180));
    const lat = Math.asin(Math.max(-1, Math.min(1, dir.y))) / (Math.PI / 180);
    const oraculo = subSolarPoint('moon', JD, motor);
    expect(lon).toBeCloseTo(oraculo.lonEastDeg, 6);
    expect(lat).toBeCloseTo(oraculo.latPlanetocentricaDeg, 6);
    lua.dispose();
  });
});

describe('4. gate, carga preguiçosa e o contrato "sem efeméride não há Lua"', () => {
  it('o construtor não busca NADA; de longe segue frio', async () => {
    const { lua, chamadas } = luaDeTeste();
    await flush();
    expect(chamadas).toEqual([]);
    lua.atualizar(quadro(new THREE.Vector3(0, 0, 0.001)));
    await flush();
    expect(chamadas).toEqual([]);
    lua.dispose();
  });

  it('o gate armando carrega a escada da LUA (dois canais, tier cinema = webp)', async () => {
    const { lua, chamadas } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    expect(chamadas[0]).toBe('manifest:data/atlas/texturas.json');
    // a PRIMEIRA carga é o piso (1024) dos dois canais; o teto do tier sobe
    // no tick seguinte, pela troca. DOIS canais desde o item 140: a cor e o
    // mapa de NORMAIS do LDEM
    expect(chamadas.slice(1)).toEqual([
      'tex:textures/atlas/moon/map_1024.webp',
      'tex:textures/atlas/moon/normal_1024.webp',
    ]);
    lua.atualizar(quadro(perto));
    await flush();
    expect(chamadas.slice(3)).toEqual([
      'tex:textures/atlas/moon/map.webp',
      'tex:textures/atlas/moon/normal.webp',
    ]);
    expect(chamadas.filter((c) => c.startsWith('tex:'))).toHaveLength(4);
    lua.dispose();
  });

  it('a fase atlas pré-aquece mesmo de longe — o mesmo gatilho duplo da Terra', async () => {
    const { lua, chamadas } = luaDeTeste();
    lua.atualizar(quadro(new THREE.Vector3(0, 0, 0.001), { focoDoAtlas: true }));
    await flush();
    expect(chamadas.length).toBeGreaterThan(0);
    lua.dispose();
  });

  it('o pino da coda coloca a Lua no lugar medido, sem inventar', async () => {
    const { lua } = luaDeTeste();
    const pin = centroPc(JD);
    const perto = pin.clone();
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto, { focoDoAtlas: true }));
    await flush();
    lua.atualizar(quadro(perto));
    const e = lua.atualizar(quadro(perto, { fonte: null, centroPinadoPc: pin }));
    expect(e.centroPc.distanceTo(pin)).toBe(0);
    expect(Number.isFinite(e.rUA)).toBe(true);
    lua.dispose();
  });

  it('o pino faz a Lua EXISTIR mesmo com a fonte null (item 225) — emQuadro não é refém da efeméride', async () => {
    // O DEFEITO: `emQuadro` exigia `q.fonte !== null`, então uma
    // efeméride que caísse ou chegasse tarde apagava a Lua da coda
    // mesmo com o PINO das 16:00 dando um centro perfeitamente finito —
    // a mesma posição que o teste acima já prova correta, aqui também
    // cobrada para a VISIBILIDADE, não só para o lugar.
    const { lua } = luaDeTeste();
    const pin = centroPc(JD);
    const perto = pin.clone();
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto, { focoDoAtlas: true }));
    await flush();
    lua.atualizar(quadro(perto));
    const e = lua.atualizar(quadro(perto, { fonte: null, centroPinadoPc: pin }));
    expect(e.emQuadro).toBe(true);
    expect(lua.group.visible).toBe(true);
    lua.dispose();
  });

  it('o pino MANDA sobre a efeméride VIVA — o relógio sequestrado não move a Lua (item 108)', async () => {
    // O DEFEITO, de 30/08: o pino só valia SEM fonte (`!q.fonte`), e por
    // isso não salvava o quadro quando um `?jd=` — que o PRÓPRIO app
    // grava na barra de endereços — punha a efeméride viva na data
    // errada dentro do filme. A coda mira um lugar pré-computado; é ele
    // que tem de estar lá. Recolocar o `!q.fonte` reprova aqui.
    const { lua } = luaDeTeste();
    const pin = centroPc(JD);
    const perto = pin.clone();
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto, { focoDoAtlas: true }));
    await flush();
    // o CONTROLE: com a fonte viva e o relógio um dia adiante, a Lua
    // anda de verdade — é a magnitude que o pino tem de cancelar
    const doDiaSeguinte = lua.atualizar(quadro(perto, { jdTdb: JD + 1 })).centroPc.clone();
    expect(doDiaSeguinte.distanceTo(pin)).toBeGreaterThan(RAIO_LUA_PC * 4);
    // ...e com o pino, no MESMO relógio errado (outro jd para o cache
    // por (jd, fonte) recomputar), a Lua está onde a câmera a espera
    const comPino = lua.atualizar(quadro(perto, { jdTdb: JD + 2, centroPinadoPc: pin }));
    expect(comPino.centroPc.distanceTo(pin)).toBe(0);
    expect(Number.isFinite(comPino.rUA)).toBe(true);
    lua.dispose();
  });

  it('o pino que entra ou sai na MESMA data e fonte refaz o centro', () => {
    const { lua } = luaDeTeste();
    const pin = centroPc(JD + 1);
    const livre = lua.atualizar(quadro(pin)).centroPc.clone();
    expect(livre.distanceTo(pin)).toBeGreaterThan(RAIO_LUA_PC * 4);
    expect(lua.atualizar(quadro(pin, { centroPinadoPc: pin })).centroPc.distanceTo(pin)).toBe(0);
    expect(lua.atualizar(quadro(pin)).centroPc.distanceTo(livre)).toBe(0);
    lua.dispose();
  });

  it('SEM efeméride não há Lua: centro NaN, nunca em quadro, nada inventado', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    // com textura pronta e câmera colada, mas fonte null: fora de quadro
    lua.atualizar(quadro(perto, { focoDoAtlas: true }));
    await flush();
    const e = lua.atualizar(quadro(perto, { fonte: null }));
    expect(Number.isNaN(e.centroPc.x)).toBe(true);
    expect(Number.isNaN(e.rUA)).toBe(true);
    expect(e.emQuadro).toBe(false);
    expect(lua.group.visible).toBe(false);
    // a fonte chegando TARDE dá a Lua no MESMO jd (o cache é por jd E fonte)
    const depois = lua.atualizar(quadro(perto));
    expect(depois.emQuadro).toBe(true);
    expect(depois.centroPc.distanceTo(centroPc(JD))).toBe(0);
    lua.dispose();
  });

  it('a composição do palco: superfície OPACA escreve depth', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    lua.atualizar(quadro(perto));
    const mat = (lua.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(mat.depthWrite).toBe(true);
    expect(mat.depthTest).toBe(true);
    expect(mat.transparent).toBe(false);
    lua.dispose();
  });

  it('falha de carga volta a fria e a recarga traz a Lua — o MESMO backoff da Terra', async () => {
    let falhas = 1;
    const chamadas: string[] = [];
    const lua = new LuaResolvida({
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async (url) => {
        chamadas.push(`manifest:${url}`);
        if (falhas-- > 0) throw new Error('HTTP 500');
        return MANIFEST;
      },
      carregarTextura: async () => new THREE.Texture(),
    });
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto)); // 1ª carga dispara e falha
    await flush();
    let e = lua.atualizar(quadro(perto)); // o gatilho rearma (recarga)
    expect(e.carregando).toBe(true);
    await flush();
    e = lua.atualizar(quadro(perto));
    expect(e.emQuadro).toBe(true);
    expect(chamadas.filter((c) => c.startsWith('manifest:'))).toHaveLength(2);
    lua.dispose();
  });
});

describe('5. texto-fonte de lua.ts e do shader montado (as leis pinadas)', () => {
  it('a luz direta multiplica o ESCALAR ÚNICO e não existe outro termo', () => {
    expect(FONTE).toContain('vec3(ls * uLuzGanho)');
    // o NOME do escalar mudou no item 91 (a malha deixou de chamar a lei do ponto)
    expect(FONTE).toContain('ganhoDoGlobo(');
    expect(FONTE).not.toContain('ganhoFundido(');
    // sem ambiente, sem especular, sem emissão: regolito é o que é —
    // os NOMES de uniform/termos, não a palavra (o cabeçalho fala deles)
    expect(LUA_FRAG).not.toMatch(/uAmbient|ambientLight|uPiso|uEspec|dEspec|fresnel|uNoite/);
  });

  it('o needle do eclipse (F2c/D3): o chunk da lib, MONTADO, multiplica SÓ a direta', () => {
    // a lição do chunk renomeado: lê-se o shader montado, não o texto-fonte
    expect(LUA_FRAG).toContain('vec3 fatorDeEclipse(vec3 p, vec3 n, float ndotlGeo)');
    expect(LUA_FRAG).toContain('if (uEclipseAtivo < 0.5) return vec3(1.0);');
    // depois do BRDF de Lommel-Seeliger, na direta e só nela — não há
    // outro termo no shader para o fator tocar
    expect(LUA_FRAG).toContain(
      'vec3 sombras = fatorDeEclipse(vLocal, n, dot(n, uDirSolLocal));'
    );
    expect(LUA_FRAG).toContain('vec3 luzSol = vec3(ls * uLuzGanho) * sombras;');
    // e a LANTERNA (item 93) entra DEPOIS do BRDF, levando as MESMAS
    // sombras — a divergência declarada do 93, que impede o fill de
    // câmera de acender a umbra de um eclipse
    expect(LUA_FRAG).toContain('luzDoRegolito(luzSol, lanternaDeLeitura(n, dirCam, sombras))');
  });

});

// ============================================================
// 6. A ORDEM FOTOMÉTRICA DO CÉU (item 108, a terceira perna)
//
// O juiz que trava o que o olho do dono viu quebrado: no quadro final
// do filme a Lua tem de ser a fonte mais viva do céu depois da Terra —
// acima de TODA estrela de fundo, em pico e em fluxo. Antes desta obra
// o pico dela era 148 de 255 contra SETE das dez fontes de fundo do
// rastro, a mais viva com 230 (`capturas/item108-lua-fotometria.json`;
// ERRATA de 31/08 — o texto dizia "dez, entre 166 e 244", número de uma
// varredura sem máximo local em que oito das dez eram o mesmo borrão no
// halo da Terra; o fato é o mesmo), porque a Lua não tinha
// ponto fotométrico: o globo é exposto "para si" e não carrega o fluxo
// verdadeiro de um disco de dez pixels.
//
// A RÉGUA DA COMPARAÇÃO É SIRIUS (V = −1,46), a estrela mais brilhante
// do céu inteiro. Bater Sirius é bater qualquer estrela de fundo, em
// qualquer quadro — é a forma mais forte da afirmação e a única que não
// depende de qual estrela caiu naquele recorte.
//
// E ELE MEDE COMPORTAMENTO, não texto: roda o `passoDoPalco` DE
// VERDADE contra uma `Planetas` de verdade. Apagar a publicação do
// lugar do ponto (`escreverPontoDeCorpo`) deixa o vértice na origem e o
// primeiro `expect` cai; apagar a cessão (`escreverCessao`) deixa o
// `aCede` no 1 de nascimento e o segundo cai; errar o H ou a lei de
// fase derruba o terceiro e o quarto.
// ============================================================
describe('6. a ordem fotométrica — o ponto da Lua no fim do filme', () => {
  /** o quadro final MEDIDO: câmera, fov e altura de
   *  `capturas/item108-fim-wide-medidas.json` (t=193, 1920×993). */
  const CAM_T193 = new THREE.Vector3(
    -9.003307607805455e-7, 0.000004294125917834365, 0.0000018618398447841702
  );
  const FOV_T193 = 52;
  const ALTURA_T193 = 993;
  /** V de Sirius, a estrela mais brilhante do céu. */
  const M_SIRIUS = -1.46;

  function luaNoQuadroFinal(
    camPosPc: THREE.Vector3,
    lua = luaDeTeste().lua,
    screenHPx = ALTURA_T193
  ) {
    const planetas = new Planetas(PSF);
    const posto: PostoNoPalco = {
      corpo: lua,
      id: 'moon',
      // os traços da Lua, como `montarCorposDoPalco` os declara (o pino
      // das 16:00, ponto sim, retrato não)
      pinoNoFilme: LUA_PC,
      temPonto: true,
      temRetrato: false,
      rotuloDeLua: true,
      emQuadroAntes: false,
      carregavaAntes: false,
      carregando: false,
      friaNoGate: false,
      aCaminho: false,
      subindo: false,
      passos: 0, faltam: 0,
    };
    const q = quadroDoPalcoVazio();
    q.jdTdb = JD_DO_FILME_TDB;
    q.fonte = motor as unknown as typeof q.fonte;
    q.camPosPc = camPosPc;
    q.screenHPx = screenHPx;
    q.fovDeg = FOV_T193;
    q.ligado = true;
    q.salto = true;
    q.tS = 0;
    passoDoPalco([posto], q, {
      palco: { registrar() {}, remover() {} } as unknown as Parameters<typeof passoDoPalco>[2]['palco'],
      planetas,
      rotulos: { escreverPosicaoDeLua() {} } as unknown as Parameters<typeof passoDoPalco>[2]['rotulos'],
      efemeride: motor,
      noFilme: true,
      noFoco: () => false,
      noRoteiro: () => false,
      noDestino: () => false,
      noVizinho: () => false,
      perturbar: () => {},
    });
    // o quadro da camada, DEPOIS do palco — é ele que escreve o Φ de
    // cada ponto a partir da posição que a Lua acabou de publicar. Sem
    // esta linha o juiz mediria uma Lua CHEIA que não existe naquele
    // instante (o arremate a pega gibosa), e o número sairia otimista.
    planetas.update(screenHPx, camPosPc);
    const geo = planetas.points.geometry;
    const i = (IDS_DOS_PONTOS as readonly string[]).indexOf('moon');
    const pos = geo.getAttribute('position');
    const centro = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
    const m = magDoVertice(
      geo.getAttribute('aMagBase').getX(i),
      camPosPc.distanceTo(centro),
      geo.getAttribute('aFase').getX(i)
    );
    return { centro, cede: geo.getAttribute('aCede').getX(i), m, planetas, lua };
  }

  it('a Lua bate Sirius no quadro final — em pico E em fluxo integrado', () => {
    const { centro, cede, m, planetas, lua } = luaNoQuadroFinal(CAM_T193);

    // 1. o LUGAR do ponto é o do globo: o PINO das 16:00, não um
    //    segundo lugar que a camada tenha inventado por efeméride. Bit a
    //    bit no float32 do buffer — é o mais forte que a régua permite
    expect(centro.x).toBe(Math.fround(LUA_PC.x));
    expect(centro.y).toBe(Math.fround(LUA_PC.y));
    expect(centro.z).toBe(Math.fround(LUA_PC.z));

    // 2. o ponto está ACESO: neste tick único a textura não chegou, o
    //    globo está fora de quadro e a régua do disco devolve 0
    expect(cede).toBe(0);

    // 3. e é a Lua GIBOSA do arremate, a 389 mil km: magnitude de −12
    //    (o Φ de [ALLEN76] naquele ângulo de fase já está dentro)
    expect(m).toBeLessThan(-12);

    // 4. PICO e FLUXO acima de Sirius, e não por pouco
    const picoLua = picoDaPsf(m, PSF.expoM0, PSF.sigmaPx, ALTURA_T193);
    const picoSirius = picoDaPsf(M_SIRIUS, PSF.expoM0, PSF.sigmaPx, ALTURA_T193);
    expect(picoLua / picoSirius).toBeGreaterThan(1e4);
    // o fluxo integrado é a mesma razão (a PSF conserva o fluxo por
    // construção): as duas afirmações do critério, medidas
    const fluxo = (mag: number) => 10 ** (-0.4 * (mag - PSF.expoM0));
    expect(fluxo(m) / fluxo(M_SIRIUS)).toBeGreaterThan(1e4);

    // 5. e o sprite dele CABE no disco: o clarão não é uma bola que
    //    engole a Terra ao lado — poucas dezenas de pixels
    expect(psfPointSizePx(m, PSF.expoM0, PSF.sigmaPx, ALTURA_T193)).toBeLessThan(40);

    planetas.dispose();
    lua.dispose();
  });

  it('de perto o ponto SE APAGA: o globo carrega o fluxo sozinho', async () => {
    // a câmera a 20 raios lunares — o disco passa dos 12 px com folga. E
    // o globo tem de estar EM QUADRO: mesh fora de quadro não cede nada
    // e o ponto fica inteiro (é o `cessaoAlvo` de sempre), então a
    // textura precisa ter chegado — a carga injetada faz isso.
    const perto = LUA_PC.clone().addScaledVector(
      CAM_T193.clone().sub(LUA_PC).normalize(), 20 * RAIO_LUA_PC
    );
    const { lua } = luaDeTeste();
    luaNoQuadroFinal(perto, lua).planetas.dispose(); // arma o gate e dispara a carga
    await flush();
    const { cede, planetas } = luaNoQuadroFinal(perto, lua);
    expect(cede).toBe(1);
    planetas.dispose();
    lua.dispose();
  });

  it('sem lugar não há ponto: a Lua sem efeméride e sem pino fica MUDA', () => {
    const planetas = new Planetas(PSF);
    const lua = new LuaResolvida({ tier: () => 'cinema', maxTextureSize: 16384, base: '' });
    const e = lua.atualizar(
      quadro(CAM_T193, { fonte: null, centroPinadoPc: undefined, jdTdb: JD_DO_FILME_TDB })
    );
    expect(e.cede).toBe(1);
    // e o vértice nasce com o MESMO 1 na camada: os dois lados combinam
    const i = (IDS_DOS_PONTOS as readonly string[]).indexOf('moon');
    expect(planetas.points.geometry.getAttribute('aCede').getX(i)).toBe(1);
    // escrever um centro NaN não move um bit do buffer
    expect(
      planetas.escreverPontoDeCorpo(
        'moon', new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN)
      )
    ).toBe(false);
    planetas.dispose();
    lua.dispose();
  });
});

// ------------------------------------------------------------
// 7. O RELEVO MEDIDO DA LUA (item 140) — na LUZ, nunca na forma
// ------------------------------------------------------------

/**
 * O QUE O DONO PEDIU, 03/09: "a lua só aparece a iluminação fazendo como
 * se fosse sombra nas crateras". O relevo entrou como MAPA DE NORMAIS
 * assado do LDEM do LOLA/LRO e a Lua saiu de `BUMP_DO_ALBEDO` (o relevo
 * derivado da COR, que afundava os mares e levantava os raios de Tycho).
 *
 * O QUE ESTE BLOCO COBRA, e por que os dois oráculos de cima seguem
 * valendo: a normal do MAPA entra ANTES do BRDF — então o μ₀ que o
 * Lommel-Seeliger de (1) normaliza e o sub-ponto solar que (2) mede são
 * os do terreno, não os da esfera —, o mapa DESCE e chega ao material, e
 * a SILHUETA não se mexe (nada desloca vértice).
 */
describe('7. o relevo medido entra na LUZ, não na forma (item 140)', () => {
  it('o mapa de normais desce, chega ao material e a escala é a MEDIDA (ganho 1)', async () => {
    const { lua, chamadas } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    expect(lua.atualizar(quadro(perto)).emQuadro).toBe(true);
    expect(chamadas.some((c) => c.includes('moon/normal'))).toBe(true);
    const u = (malhaDaSuperficie(lua.group).material as THREE.ShaderMaterial).uniforms;
    expect(u.uMapaNormal.value).not.toBeNull();
    expect(u.uRelevoNormal.value).toBe(ESCALA_DA_NORMAL_DA_LUA);
    expect(u.uRelevoNormal.value).toBe(1); // amplitude física, sem exagero
    lua.dispose();
  });

  it('a normal do MAPA entra ANTES do BRDF — os dois oráculos medem com ela', () => {
    // o chunk está no shader montado, com o gate que o desliga em 0
    expect(LUA_FRAG).toContain('vec3 normalDoMapa(vec3 n, vec2 uv)');
    expect(LUA_FRAG).toContain('if (uRelevoNormal <= 0.0) return n;');
    // e a ORDEM: a normal é perturbada antes do primeiro cosseno de
    // incidência, senão a cratera não faria sombra nenhuma
    const perturba = LUA_FRAG.indexOf('normalDoMapa(n');
    const primeiroMu = LUA_FRAG.indexOf('dot(n, uDirSolLocal)');
    expect(perturba).toBeGreaterThan(0);
    expect(primeiroMu).toBeGreaterThan(0);
    expect(perturba).toBeLessThan(primeiroMu);
    // ...e o Lommel-Seeliger é calculado depois disso, com esse μ₀
    expect(LUA_FRAG.indexOf('float ls =')).toBeGreaterThan(perturba);
  });

  it('a Lua NÃO usa mais o relevo inventado da cor (o bump do albedo)', () => {
    expect(FONTE).not.toContain('normalComBumpDoAlbedo');
    expect(FONTE).not.toContain('escalaDoBumpDoAlbedo');
    expect(LUA_FRAG).not.toContain('uBumpAlbedo');
  });

  it('a SILHUETA não muda: esfera lisa de 128x64, nenhum vértice deslocado', async () => {
    const { lua } = luaDeTeste();
    const perto = centroPc(JD);
    perto.z += RAIO_LUA_PC * 4;
    lua.atualizar(quadro(perto));
    await flush();
    lua.atualizar(quadro(perto));
    const g = malhaDaSuperficie(lua.group).geometry as THREE.SphereGeometry;
    expect(g.parameters.widthSegments).toBe(128);
    expect(g.parameters.heightSegments).toBe(64);
    expect(g.parameters.radius).toBe(1);
    const pos = g.getAttribute('position');
    for (const k of [0, 500, pos.count - 1]) {
      expect(Math.hypot(pos.getX(k), pos.getY(k), pos.getZ(k)), `vértice ${k}`).toBeCloseTo(1, 5);
    }
    // e o vértice não lê mapa nenhum: nada de deslocamento
    expect(FONTE).not.toContain('uMapaAltura');
    lua.dispose();
  });
});

// ------------------------------------------------------------
// O terreno medido é do UNIVERSO: a Lua decide pela câmera e pela tela
// ------------------------------------------------------------

describe('8. o terreno medido, em qualquer fase do app', () => {
  /** `indice`: o que a pasta dos ladrilhos responde; os ladrilhos só chegam com `entregar` */
  function bancada(indice: 'ha' | 'nao-ha' | 'pendurado' | '503', entregar: boolean | 'devagar' = true, origens?: string[], prazo?: OpcoesDeTextura['prazo']) {
    const pedidos: string[] = [];
    const mapas: string[] = [];
    const voltar = () => { indice = 'ha'; };
    /** daqui em diante o mapa pedido não chega; `noAr` conta os que ninguém cortou */
    let penduradas = false;
    const sinais: AbortSignal[] = [];
    const pendurar = () => { penduradas = true; };
    const noAr = () => sinais.filter((s) => !s.aborted).length;
    /** 'devagar': um ladrilho por segundo, até `parar` */
    const fila: (() => void)[] = [];
    const parar = () => { entregar = false; };
    const lua = new LuaResolvida({
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => MANIFEST,
      prazo,
      carregarTextura: async (url, sinal) => {
        mapas.push(url);
        if (penduradas) {
          sinais.push(sinal!);
          return new Promise(() => {});
        }
        return new THREE.Texture();
      },
      ladrilhos: {
        telefone: false,
        origens,
        quemSobe: { initTexture: () => {} },
        buscar: async (url) => {
          pedidos.push(url);
          if (url.endsWith('indice.json')) {
            if (indice === 'pendurado') return new Promise(() => {});
            if (indice === '503') return { ok: false, status: 503 } as Response;
            return { ok: indice === 'ha', status: indice === 'ha' ? 200 : 404, json: async () => ({ grade: GRADE_DA_LUA, contrato: { versao: 2 } }) } as Response;
          }
          if (!entregar) return new Promise(() => {});
          if (entregar === 'devagar') await new Promise<void>((chega) => { fila.push(chega); });
          return { ok: true, status: 200, blob: async () => ({}) as Blob } as Response;
        },
        decodificar: async () => ({ close() {} }) as unknown as ImageBitmap,
        agora: () => relogio * 1000,
      },
    });
    let relogio = 0;
    const centro = centroPc(JD);
    const tick = async (tS: number, raios = 1.5, extra: Parameters<typeof quadro>[1] = {}) => {
      if (entregar && Math.floor(tS) > Math.floor(relogio)) fila.shift()?.();
      relogio = tS;
      const perto = centro.clone();
      perto.z += RAIO_LUA_PC * raios;
      const e = { ...lua.atualizar(quadro(perto, {
        tS, direcaoDaCamera: new THREE.Vector3(0, 0, -1), meioConeDaTelaRad: 0.8, ...extra,
      })) };
      await flush();
      await flush();
      return e;
    };
    const correr = async (de: number, ate: number, raios = 1.5) => {
      let e = await tick(de, raios);
      for (let t = de + 1 / 60; t < ate; t += 1 / 60) e = await tick(t, raios);
      return e;
    };
    const ladrilhos = () => pedidos.filter((u) => u.endsWith('.webp'));
    return { lua, tick, correr, pedidos, ladrilhos, mapas, voltar, pendurar, noAr, parar };
  }

  it('perto dela os ladrilhos entram sem filme nem Atlas dizerem nada, e o globo fica na reserva pequena', async () => {
    const b = bancada('ha');
    const e = await b.correr(0, 4);
    expect(b.ladrilhos().some((u) => u.includes('/altura/'))).toBe(true);
    expect(b.ladrilhos().some((u) => u.includes('/cor/'))).toBe(true);
    expect(e.chaoPorVir).toBe(false);
    expect(malhaDaSuperficie(b.lua.group).visible).toBe(false);
    const doPiso = b.mapas.length;
    await b.correr(4, 5, 1.05);
    expect(b.mapas).toHaveLength(doPiso);
    b.lua.dispose();
  });

  it('o prazo do filme não cresce o globo que o terreno cobre: os 18 MB dele atrasavam a Terra do corte seguinte', async () => {
    const parado = () => ({ faltaS: 0, tetoS: 0, fimS: Infinity });
    const b = bancada('ha', true, undefined, parado);
    await b.correr(0, 4);
    expect(new Set(b.mapas).size).toBe(b.mapas.length);
    expect(b.mapas.every((u) => u.includes('_1024'))).toBe(true);
    b.lua.dispose();
    const semTerreno = bancada('nao-ha', true, undefined, parado);
    await semTerreno.correr(0, 4);
    expect(semTerreno.mapas.some((u) => !u.includes('_1024'))).toBe(true);
    semTerreno.lua.dispose();
  });

  it('com outro endereço configurado, o índice e todos os ladrilhos vêm dele', async () => {
    const b = bancada('ha', true, ['/terreno/lua/v2']);
    await b.correr(0, 4);
    expect(b.ladrilhos().length).toBeGreaterThan(0);
    expect(b.pedidos.filter((u) => !u.startsWith('/terreno/lua/v2/'))).toEqual([]);
    b.lua.dispose();
  });

  it('de longe ela é o globo, sem pedir ladrilho', async () => {
    const b = bancada('ha');
    await b.correr(0, 0.5, 200);
    expect(b.pedidos).toHaveLength(0);
    expect(malhaDaSuperficie(b.lua.group).visible).toBe(true);
    b.lua.dispose();
  });

  it('sem a pasta dos dados a Lua é a de sempre, com o mapa que a tela pede', async () => {
    const com = bancada('ha');
    await com.correr(0, 3);
    const sem = bancada('nao-ha');
    await sem.correr(0, 3);
    expect(sem.pedidos).toHaveLength(1);
    expect(sem.mapas.length).toBeGreaterThan(com.mapas.length);
    expect(malhaDaSuperficie(sem.lua.group).visible).toBe(true);
    com.lua.dispose();
    sem.lua.dispose();
  });

  it('com o índice pendurado o teto do globo desce assim mesmo, e não conta como passo do terreno que a cortina espera', async () => {
    const b = bancada('pendurado');
    const parado = await b.correr(0, 3);
    expect(parado.chaoPorVir).toBe(true);
    const antes = b.mapas.length;
    const depois = await b.correr(ESPERA_DO_TETO_PELO_INDICE_S, ESPERA_DO_TETO_PELO_INDICE_S + 1);
    expect(b.mapas.length).toBeGreaterThan(antes);
    // é por aqui que a cortina sabe que a rede parou (`PARADA_DA_ABERTURA_MS`)
    expect(depois.passos).toBe(parado.passos);
    b.lua.dispose();
  });

  it('sem a pasta dos dados a cortina espera o globo que a tela pede, e a carga dele conta', async () => {
    const b = bancada('nao-ha');
    await b.correr(0, 0.2);
    const antes = (await b.tick(0.3)).passos!;
    b.pendurar();
    const e = await b.correr(0.4, 1);
    expect(e.chaoPorVir).toBe(false);
    expect(antes).toBeGreaterThan(0);
    b.lua.dispose();
  });

  it('enquanto o índice é tentado de novo o teto do globo não desce; se ele volta, nunca desce; se não volta, desce no prazo', async () => {
    for (const volta of [true, false]) {
      const b = bancada('503');
      await b.correr(0, 2.5);
      expect(b.pedidos).toHaveLength(3);
      const doPiso = b.mapas.length;
      if (volta) b.voltar();
      await b.correr(2.5, ESPERA_DO_TETO_PELO_INDICE_S - 0.5);
      expect(b.mapas).toHaveLength(doPiso);
      await b.correr(ESPERA_DO_TETO_PELO_INDICE_S - 0.5, ESPERA_DO_TETO_PELO_INDICE_S + 1);
      if (volta) expect(b.mapas).toHaveLength(doPiso);
      else expect(b.mapas.length).toBeGreaterThan(doPiso);
      expect(b.ladrilhos().length > 0).toBe(volta);
      b.lua.dispose();
    }
  });

  it('o índice que volta logo depois do prazo corta o teto que ainda descia; bem mais tarde, deixa terminar', async () => {
    for (const [volta, cortado] of [[8.5, true], [20, false]] as const) {
      const b = bancada('503');
      await b.correr(0, 1);
      b.pendurar();
      await b.correr(ESPERA_DO_TETO_PELO_INDICE_S, ESPERA_DO_TETO_PELO_INDICE_S + 0.5);
      expect(b.noAr()).toBeGreaterThan(0);
      b.voltar();
      await b.correr(volta, volta + 1);
      expect(b.ladrilhos().length).toBeGreaterThan(0);
      expect(b.noAr() === 0).toBe(cortado);
      b.lua.dispose();
    }
  });

  it('com a página travada, o índice que falhou volta a ser pedido pelo relógio de parede', async () => {
    const b = bancada('503');
    await b.correr(0, 0.2);
    expect(b.pedidos).toHaveLength(2);
    await b.tick(1.5, 1.5, { tS: 0.3 });
    expect(b.pedidos).toHaveLength(3);
    b.lua.dispose();
  });

  it('o terreno segura a cortina até assentar, sem prazo; o que não chega não dá passo nenhum', async () => {
    const b = bancada('ha', false);
    await b.tick(0);
    await b.tick(0.1);
    const antes = await b.tick(0.2);
    expect(antes.chaoPorVir).toBe(true);
    const depois = await b.correr(0.3, 12);
    expect(depois.chaoPorVir).toBe(true);
    expect(depois.passos).toBe(antes.passos);
    b.lua.dispose();
    const chega = bancada('ha');
    await chega.tick(0);
    const inicio = (await chega.tick(0.1)).passos!;
    const fim = await chega.correr(0.2, 4);
    expect(fim.chaoPorVir).toBe(false);
    expect(fim.passos).toBeGreaterThan(inicio);
    chega.lua.dispose();
  });

  it('sob a cortina do filme os ladrilhos vêm direto no nível da tela; no Atlas coberto, como sempre', async () => {
    for (const pedidoDoRoteiro of [true, false]) {
      const b = bancada('ha', false);
      b.lua.sobCortina = true;
      for (const tS of [0, 0.1, 0.2, 0.3]) await b.tick(tS, 1.5, { pedidoDoRoteiro });
      const { ladrilhos } = b.lua as unknown as { ladrilhos: { telaApagada: boolean } };
      expect(ladrilhos.telaApagada).toBe(pedidoDoRoteiro);
      b.lua.dispose();
    }
  });

  it('com a tela apagada o terreno que a cobre basta, sem o piso do globo, e a Lua fica quando ela acende', async () => {
    for (const [sobCortina, terreno] of [[true, true], [true, false], [false, true]]) {
      const b = bancada('ha', terreno);
      b.pendurar();
      b.lua.sobCortina = sobCortina;
      let faltavam = 0;
      const correr = async (de: number, ate: number) => {
        const extra = { pedidoDoRoteiro: true, meioConeDaTelaRad: 0.2 };
        let e = await b.tick(de, 1.5, extra);
        for (let t = de + 0.05; t < ate; t += 0.05) {
          e = await b.tick(t, 1.5, extra);
          if (!e.emQuadro) faltavam = Math.max(faltavam, e.faltam ?? 0);
        }
        return e;
      };
      const e = await correr(0, 4);
      const abre = sobCortina && terreno;
      expect([e.emQuadro, e.carregando, e.chaoPorVir]).toEqual([abre, !abre, false]);
      // o progresso da espera conta desde já, com a Lua ainda fora do quadro
      if (abre) expect([faltavam > 0, e.faltam]).toEqual([true, 0]);
      b.lua.sobCortina = false;
      // a rede para: nem as raízes nem o anel chegam
      b.parar();
      expect((await correr(4, 5)).emQuadro).toBe(abre);
      if (abre) {
        // desenhada, e não o globo sem mapa nenhum, que sai preto
        const { ladrilhos } = b.lua as unknown as { ladrilhos: { cobreATela: boolean } };
        expect([ladrilhos.cobreATela, malhaDaSuperficie(b.lua.group).visible]).toEqual([true, false]);
        // o salto para o outro lado: lá não há ladrilho nem piso, e ela sai do quadro
        const doOutroLado = centroPc(JD);
        doOutroLado.z -= RAIO_LUA_PC * 1.5;
        const la = { pedidoDoRoteiro: true, meioConeDaTelaRad: 0.2, camPosPc: doOutroLado, direcaoDaCamera: new THREE.Vector3(0, 0, 1) };
        for (const t of [5, 5.05]) await b.tick(t, 1.5, la);
        expect((await b.tick(5.1, 1.5, la)).emQuadro).toBe(false);
      }
      b.lua.dispose();
    }
  });

  it('com a tela apagada o teto do globo não desce enquanto o terreno chega, por mais que demore; se ele para, desce', async () => {
    const b = bancada('ha', 'devagar');
    b.lua.sobCortina = true;
    const correr = async (de: number, ate: number) => {
      let e = await b.tick(de, 1.5, { pedidoDoRoteiro: true });
      for (let t = de + 0.1; t < ate; t += 0.1) e = await b.tick(t, 1.5, { pedidoDoRoteiro: true });
      return e;
    };
    const teto = () => b.mapas.filter((u) => !u.includes('_1024')).length;
    const chegando = (await correr(0, 20)).passos!;
    expect(chegando).toBeGreaterThan(15);
    expect(teto()).toBe(0);
    b.parar();
    const parado = await correr(20, 30);
    expect(teto()).toBeGreaterThan(0);
    // e não é ele que a cortina espera
    expect(parado.passos! - chegando).toBeLessThan(3);
    b.lua.dispose();
  });

  it('o terreno que enche a tela passa na frente dos outros corpos até assentar, e uma vez por visita', async () => {
    const b = bancada('ha');
    const { texturas } = b.lua as unknown as { texturas: TexturasDoCorpo };
    const passagem = vi.spyOn(texturas, 'darPassagemAoTerreno');
    await b.tick(0);
    expect(passagem).toHaveBeenLastCalledWith(true);
    await b.correr(0.1, 4);
    expect(passagem).toHaveBeenLastCalledWith(false);
    passagem.mockClear();
    await b.correr(4, 5, 1.05);
    expect(passagem).not.toHaveBeenCalledWith(true);
    b.lua.dispose();
    const longe = bancada('ha');
    const daLonge = vi.spyOn((longe.lua as unknown as { texturas: TexturasDoCorpo }).texturas, 'darPassagemAoTerreno');
    await longe.tick(0, 200);
    expect(daLonge).toHaveBeenLastCalledWith(false);
    longe.lua.dispose();
  });

  it('o terreno que não chega devolve a rede aos outros em PASSAGEM_DO_TERRENO_S', async () => {
    const b = bancada('ha', false);
    const { texturas } = b.lua as unknown as { texturas: TexturasDoCorpo };
    const passagem = vi.spyOn(texturas, 'darPassagemAoTerreno');
    await b.tick(0);
    await b.tick(1);
    expect(passagem).toHaveBeenLastCalledWith(true);
    await b.tick(PASSAGEM_DO_TERRENO_S);
    expect(passagem).toHaveBeenLastCalledWith(false);
    b.lua.dispose();
  });

  it('cada giro no foco do Atlas segura o refino dos outros corpos até o terreno aquietar, ou por PASSAGEM_DO_TERRENO_S', async () => {
    const foco = { focoDoAtlas: true };
    const espiar = (b: ReturnType<typeof bancada>) =>
      vi.spyOn((b.lua as unknown as { texturas: TexturasDoCorpo }).texturas, 'avisarDoTerreno');
    const b = bancada('ha');
    const aviso = espiar(b);
    for (let t = 0; t < 8; t += 0.05) await b.tick(t, 1.5, foco);
    expect(aviso).toHaveBeenLastCalledWith('quieto');
    aviso.mockClear();
    const { ladrilhos } = b.lua as unknown as { ladrilhos: { quietos: boolean } };
    let parouEmS = 8;
    let soltouEmS = Number.NaN;
    for (let t = 8; t < 16; t += 0.05) {
      await b.tick(t, 1.05, foco);
      if (!ladrilhos.quietos) parouEmS = t;
      if (aviso.mock.lastCall?.[0] === 'descendo') soltouEmS = t;
    }
    expect(aviso).toHaveBeenLastCalledWith('quieto');
    // um gesto chama outro: o refino só volta com o terreno parado há 3 s
    expect(soltouEmS - parouEmS).toBeCloseTo(3, 0);
    await b.tick(16.1, 1.05);
    expect(aviso).toHaveBeenLastCalledWith(null);
    b.lua.dispose();
    const parado = bancada('ha', false);
    const doParado = espiar(parado);
    await parado.tick(0, 1.5, foco);
    await parado.tick(1, 1.5, foco);
    expect(doParado).toHaveBeenLastCalledWith('descendo');
    await parado.tick(PASSAGEM_DO_TERRENO_S, 1.5, foco);
    expect(doParado).toHaveBeenLastCalledWith('quieto');
    parado.lua.dispose();
  });

  it('o filme que ainda vai mostrá-la pede os ladrilhos daquele quadro antes do corte', async () => {
    const b = bancada('ha');
    const c = centroPc(JD);
    const camPosPc = c.clone();
    camPosPc.z += RAIO_LUA_PC * 1.2;
    const porVir = {
      jdTdb: JD, camPosPc, direcaoDaCamera: new THREE.Vector3(0, 0, -1), fovDeg: 58, meioConeDaTelaRad: 0.8,
    };
    for (let t = 0; t < 1; t += 1 / 60) await b.tick(t, 5000, { pedidoDoRoteiro: true, porVir });
    expect(b.ladrilhos().length).toBeGreaterThan(0);
    b.lua.dispose();
  });

  it('quem vai embora da Lua devolve o terreno à memória, e na volta ele desce de novo', async () => {
    const b = bancada('ha');
    const malhas = () => {
      let n = 0;
      b.lua.group.traverse((o) => (n += o instanceof THREE.Mesh ? 1 : 0));
      return n;
    };
    await b.correr(0, 4);
    expect(malhas()).toBeGreaterThan(1);
    for (let t = 4; t < 4 + CARENCIA_DA_DESCARGA_S + 1; t += 0.25) await b.tick(t, 5000);
    expect(malhas()).toBe(1);
    const antes = b.ladrilhos().length;
    await b.correr(30, 32);
    expect(b.ladrilhos().length).toBeGreaterThan(antes);
    b.lua.dispose();
  });

  it('a primeira carga do globo entra na fila com o tamanho da tela, não como reserva', async () => {
    const b = bancada('ha');
    const { texturas } = b.lua as unknown as { texturas: TexturasDoCorpo };
    const aoTick = vi.spyOn(texturas, 'aoTick');
    await b.tick(0);
    await b.tick(0.1);
    expect(aoTick.mock.calls[0][2]).toBeGreaterThan(1000);
    await b.correr(0.2, 3);
    expect(aoTick.mock.calls.at(-1)![2]).toBe(0);
    b.lua.dispose();
  });
});
