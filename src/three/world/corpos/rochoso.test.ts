// Serve: chão — os mesmos consertos dos gigantes (ganho de visita, tradução) não regridem nos rochosos
// ============================================================
// OS ROCHOSOS (F3+F5) — os juízes do módulo genérico:
//
//  1. O ORÁCULO DE ORIENTAÇÃO (D-E4) POR CORPO: o transform do mesh
//     de cada rochoso texturizado, em dois instantes, tem de pôr o
//     sub-ponto solar onde `subSolarPoint` (julgado por Horizons)
//     diz — textura girada passa em md5, não passa aqui. Vênus
//     retrógrada, Fobos triaxial e as luas da F5 incluídos.
//  2. O NEEDLE dos dois GLSL montados: o chunk do eclipse existe nos
//     dois, o C de Lommel-Seeliger é o LITERAL IMPORTADO da Lua (uma
//     fonte só — a quadratura mora em lua.test.ts) e o fator multiplica
//     SÓ a direta.
//  3. A FIGURA: triaxial por BODY_AXES com o gradiente EXATO do
//     elipsoide (a aproximação de 1ª ordem da Terra erraria 20% em
//     Fobos), e Vênus na fonte única de raio.
//  4. A CLASSE: gate, carga preguiçosa com backoff contado, retrato
//     × sem-retrato, cessão de planeta × lua-sem-ponto.
//  5. TEXTO-FONTE: relógio único, raios só de BODY_AXES, sem ambiente.
// ============================================================
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { MetaEfemerides } from '../../../lib/atlas/efemerides';
import { decodeEfemerides, MotorEfemerides } from '../../../lib/atlas/efemerides';
import { PARES_DE_ECLIPSE } from '../../../lib/atlas/eclipse';
import { eclipticaParaEquatorial, AU_PARA_PC } from '../../../lib/atlas/frameGalactico';
import { posicaoKepler } from '../../../lib/atlas/kepler';
import { BODY_AXES, IAU_ORIENTATIONS } from '../../../lib/atlas/iauOrientation';
import { subSolarPoint } from '../../../lib/atlas/orientacao';
import { ANOES_DO_SISTEMA, ASTEROIDES_DO_SISTEMA, LUAS_DO_SISTEMA } from '../../atlasConfig';
import { EPOCA_JD_TDB, RETRATO_2026 } from '../planetas/retrato2026';
import { LS_NORMALIZACAO_GLSL } from './lua';
import { eixosDoMesh } from './terra';
import type { ManifestDeTexturas } from './terra';
import { ANEIS_CITADOS } from './gigante';
import { FAMILIAS_DE_REGOLITO, FORMAS_ESCULPIDAS } from './esculpido';
import { ganhoFundido } from '../../../lib/atlas/luz';
import {
  LANTERNA_DE_LEITURA,
  S_DO_TERMINADOR,
  ganhoDoGlobo,
} from '../../../lib/atlas/luzDaVisita';
import {
  GLSL_AMOSTRA_EQUIRETANGULAR,
  GLSL_NORMAL_DO_MAPA,
  GLSL_SOMBRA_DO_HORIZONTE,
  LIMIAR_DO_GATE_PX,
  escalaDoBumpDoAlbedo,
} from './corpos';
import { FILMES } from '../../cinematic/filme';
import { pedeJatosDoFilme, PlumasDeEncelado } from './plumas';
import { direcaoLocalDeLonLat, orientacaoDoCorpoNaCena } from './orientacaoNaCena';
import {
  type ConfigDoRochoso,
  LIMIAR_DA_MALHA_DENSA_PX,
  NORMAL_MEDIDA,
  RELEVO_DA_LUA,
  ROCHOSOS,
  ROCHOSO_LAMBERT_FRAG,
  ROCHOSO_LS_FRAG,
  ROCHOSO_PROC_FRAG,
  RochosoResolvido,
  portaoDoRochoso,
  posicaoDoRochosoUA,
  raiosDoRochosoPc,
} from './rochoso';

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

/** o jd PINADO da onda (eclipse solar 2024-04-08) + a época do retrato */
const JDS = [2460409.26395835, EPOCA_JD_TDB];
const JD = JDS[0];

const FONTE = readFileSync(new URL('./rochoso.ts', import.meta.url), 'utf8');

function grau360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function dirSolCena(id: string, jd: number): readonly [number, number, number] {
  const p = motor.posicaoHeliocentrica(id, jd);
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

/**
 * O JUIZ DO MAPA PLANETOCÊNTRICO: cada vértice de `geo`, levado pela matriz
 * do mesh (base IAU + a escala do elipsoide) e lido nos eixos dele, tem de
 * estar na lat/lon PLANETOCÊNTRICA que o uv dele pede pela convenção pinada
 * (`direcaoLocalDeLonLat`). Devolve o pior erro em radianos; a longitude do
 * vértice do polo não existe e fica fora, a da costura dá a volta.
 */
function piorErroDoMapa(mesh: THREE.Mesh, geo: THREE.BufferGeometry): { lat: number; lon: number } {
  const { colunaX, colunaY, colunaZ } = eixosDoMesh(mesh);
  const centro = new THREE.Vector3().setFromMatrixPosition(mesh.matrix);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  const p = new THREE.Vector3();
  const nos = (e: readonly number[]) => p.x * e[0] + p.y * e[1] + p.z * e[2];
  let lat = 0;
  let lon = 0;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix).sub(centro);
    const [x, y, z] = [nos(colunaX), nos(colunaY), nos(colunaZ)];
    const latPedida = (uv.getY(i) - 0.5) * Math.PI;
    lat = Math.max(lat, Math.abs(Math.atan2(y, Math.hypot(x, z)) - latPedida));
    if (Math.abs(latPedida) >= Math.PI / 2) continue;
    const d = Math.atan2(-z, x) - (uv.getX(i) - 0.5) * 2 * Math.PI;
    lon = Math.max(lon, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
  }
  return { lat, lon };
}

function malhaDaSuperficie(group: THREE.Object3D): THREE.Mesh {
  for (const c of group.children) {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.SphereGeometry) return c;
    // o esculpido (134/S3) não é esfera: é a malha soldada com as máscaras
    if (c instanceof THREE.Mesh && c.geometry.hasAttribute('aFundoDeCratera')) return c;
  }
  throw new Error('malhaDaSuperficie: nenhuma superfície no grupo');
}

describe('2. o needle dos GLSL montados', () => {
  it('o chunk do eclipse existe nos DOIS shaders e multiplica SÓ a direta, depois do BRDF', () => {
    for (const frag of [ROCHOSO_LS_FRAG, ROCHOSO_LAMBERT_FRAG]) {
      expect(frag).toContain('vec3 fatorDeEclipse(vec3 p, vec3 n, float ndotlGeo)');
      expect(frag).toContain('if (uEclipseAtivo < 0.5) return vec3(1.0);');
      expect(frag).toContain('fatorDeEclipse(pElip, n,');
    }
    for (const frag of [ROCHOSO_LS_FRAG]) {
      expect(frag).toContain('vec3 sombras = fatorDeEclipse(pElip, n, mu0);');
      expect(frag).toContain('vec3 luzSol = vec3(ls * uLuzGanho) * sombras;');
    }
    for (const frag of [ROCHOSO_LAMBERT_FRAG, ROCHOSO_PROC_FRAG]) {
      expect(frag).toContain('vec3 sombras = fatorDeEclipse(pElip, n, ndotlGeo);');
      expect(frag).toContain(
        'vec3 luzSol = vec3(terminadorSuave(ndotlGeo)) * uLuzGanho * sombras;'
      );
    }
    // A DIVERGENCIA DECLARADA do item 93: a lanterna leva o fator do
    // ECLIPSE. Sem isso ela acenderia a umbra de um eclipse total.
    //
    // ⚠ ESTE GUARDA ESTAVA FROUXO ATÉ 26/08, e o item 104 o denunciou por
    // acidente: o padrão era `/lanternaDeLeitura\([^)]*sombras\)/` sobre o
    // fragmento INTEIRO, e quem o satisfazia era a DECLARAÇÃO da função no
    // chunk (`vec3 lanternaDeLeitura(vec3 n, vec3 dirCam, vec3 sombras)`),
    // não a chamada — as chamadas daqui têm um `)` no meio
    // (`normSeguro(...)`) e nunca casaram. Renomear o parâmetro do chunk
    // fez o guarda cair sem que uma linha de shader tivesse mudado. Agora
    // ele lê o `main` e amarra o ARGUMENTO à variável que veio do eclipse.
    for (const frag of [ROCHOSO_LS_FRAG, ROCHOSO_LAMBERT_FRAG, ROCHOSO_PROC_FRAG]) {
      const corpo = frag.slice(frag.indexOf('void main()'));
      const chamada = /lanternaDeLeitura\(\s*\w+,[^,]*,\s*(\w+)\s*\)/.exec(corpo);
      expect(chamada, 'o `main` não chama a lanterna').not.toBeNull();
      expect(new RegExp(`vec3 ${chamada![1]} = fatorDeEclipse\\(`).test(corpo)).toBe(true);
    }
  });

  /**
   * ITEM 93 — QUEM RECEBE A LOGÍSTICA E QUEM NÃO RECEBE, contado por
   * DERIVAÇÃO e não por lista decorada: os três fragmentos desta
   * classe repartem-se pelo BRDF, e é o BRDF que decide. Lambert (com
   * mapa ou procedural) usa a curva do Eyes; Lommel-Seeliger fica com o
   * disco chato, que é o fato da foto. Todos os quatro recebem a
   * lanterna — ela é a mesma luz para todo mundo.
   */
  it('a logística entra nos Lambert e NÃO nos Lommel-Seeliger; a lanterna entra em todos', () => {
    const main = (glsl: string) => glsl.slice(glsl.indexOf('void main()'));
    const comLogistica = [ROCHOSO_LAMBERT_FRAG, ROCHOSO_PROC_FRAG];
    const semLogistica = [ROCHOSO_LS_FRAG];
    // a contagem é derivada das listas acima, e elas cobrem os TRÊS
    expect(new Set([...comLogistica, ...semLogistica]).size).toBe(3);
    for (const frag of comLogistica) expect(main(frag)).toContain('terminadorSuave(');
    for (const frag of semLogistica) expect(main(frag)).not.toContain('terminadorSuave(');
    for (const frag of [...comLogistica, ...semLogistica]) {
      expect(main(frag)).toContain('lanternaDeLeitura(');
    }
    // R2: o Sol do LS já é linear e fica fora da tradução — soma própria
    for (const frag of comLogistica) expect(main(frag)).toContain('luzDoGlobo(');
    for (const frag of semLogistica) expect(main(frag)).toContain('luzDoRegolito(');
  });

  it('o C de Lommel-Seeliger é o LITERAL da Lua — uma fonte só, nunca redigitado', () => {
    expect(ROCHOSO_LS_FRAG).toContain(`${LS_NORMALIZACAO_GLSL} * mu0 / max(mu0 + mu, 1.0e-4)`);
    expect(FONTE).toContain("import { LS_NORMALIZACAO_GLSL } from './lua';");
    expect(FONTE).not.toContain('1.3333');
  });

  it('não existe termo ambiente nem especular inventado (anti-padrões 3 e 9)', () => {
    expect(ROCHOSO_LS_FRAG).not.toMatch(/uAmbient|ambientLight|uPiso|fresnel/);
    expect(ROCHOSO_LAMBERT_FRAG).not.toMatch(/uAmbient|ambientLight|uPiso|fresnel/);
  });
});

describe('3. a figura — BODY_AXES e o gradiente EXATO do elipsoide', () => {
  it('Vênus está na fonte única de raio (a exceção mão-mantida da Lua)', () => {
    expect(BODY_AXES.venus).toEqual([6051.8, 6051.8, 6051.8]);
    expect(raiosDoRochosoPc('venus').a).toBeCloseTo((6051.8 / 149597870.7) * AU_PARA_PC, 20);
  });

  it('Fobos é triaxial de verdade (a > b > c do pck00011)', () => {
    const { a, c, b } = raiosDoRochosoPc('phobos');
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(c);
    expect(a / c).toBeCloseTo(13 / 9.1, 12);
  });

  it('Ceres usa o raio polar ATUAL do kernel (446), não o bloco antigo 454,7', () => {
    expect(BODY_AXES.ceres).toEqual([487.3, 487.3, 446]);
  });

  it('Quaoar: o anel divide pelos km equatoriais da malha, não por 543', () => {
    expect(ANEIS_CITADOS.quaoar.rInt).toBeCloseTo(2520 / BODY_AXES.quaoar[0], 12);
    expect(ANEIS_CITADOS.quaoar.rExt).toBeCloseTo(4057 / BODY_AXES.quaoar[0], 12);
  });

  it('a normal é o gradiente exato no ponto da esfera unitária: p·(1, a/c, a/b), como a Terra', () => {
    // o vLocal é p, antes da escala; o ponto real é q = p·(1, c/a, b/a), e
    // (qx, qy·a²/c², qz·a²/b²) = p·(1, a/c, a/b). O a²/c² aplicado em p,
    // que valeu até 15/10/2026, inclinava a normal ~9° em Fobos a 45°
    const fobos = new RochosoResolvido({
      config: { id: 'phobos', brdf: 'lambert' },
      tier: () => 'cinema',
      base: '',
    });
    // o uniform nasce no garantirCasca (privado) — a fórmula é pinada
    // no texto-fonte, derivada dos raios
    expect(FONTE).toContain('new THREE.Vector3(1, 1 / this.razaoC, 1 / this.razaoB)');
    expect(FONTE).not.toContain('1 / (this.razaoC * this.razaoC)');
    fobos.dispose();
  });
});

// ------------------------------------------------------------
// 4. A classe, com carga INJETADA (nenhum fetch de verdade)
// ------------------------------------------------------------

// uma volta inteira do laço de eventos: esvazia TODAS as promessas da carga
// injetada, sem contar quantos `await` o carregador faz
const flush = () => new Promise<void>((pronto) => setTimeout(pronto, 0));

function rochosoDeTeste(
  id: string,
  brdf: 'ls' | 'lambert',
  superficie?: ConfigDoRochoso['superficie']
) {
  const chamadas: string[] = [];
  const corpo = new RochosoResolvido({
    config: { id, brdf, superficie },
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
  return { corpo, chamadas };
}

function centroPc(id: string, jd: number): THREE.Vector3 {
  const p = motor.posicaoHeliocentrica(id, jd);
  const eq = eclipticaParaEquatorial([p.x, p.y, p.z]);
  return new THREE.Vector3(eq[0] * AU_PARA_PC, eq[1] * AU_PARA_PC, eq[2] * AU_PARA_PC);
}

function quadro(id: string, distanciaRaios: number, extra: Record<string, unknown> = {}) {
  const jd = typeof extra.jdTdb === 'number' ? extra.jdTdb : JD;
  const c = centroPc(id, jd);
  const raio = raiosDoRochosoPc(id).a;
  const cam = c.clone().add(new THREE.Vector3(0, 0, distanciaRaios * raio));
  return {
    jdTdb: jd,
    fonte: motor as unknown as {
      posicaoHeliocentrica(id2: string, jd: number): { x: number; y: number; z: number };
    },
    camPosPc: cam,
    screenHPx: 1080,
    fovDeg: 58,
    ligado: true,
    focoDoAtlas: false,
    pedidoDoRoteiro: false,
    politica: 'assistida' as const,
    tS: 0,
    dtS: 0.016,
    pr: 1,
    salto: true,
    ...extra,
  };
}

describe('1. o oráculo de orientação por corpo (D-E4)', () => {
  for (const c of ROCHOSOS) {
    it(`${c.id}: o transform do MESH põe o Sol a pino nos dois instantes`, async () => {
      const { corpo } = rochosoDeTeste(c.id, c.brdf, c.superficie);
      for (const jd of JDS) {
        const q = quadro(c.id, 4, { jdTdb: jd });
        corpo.atualizar(q);
        await flush();
        expect(corpo.atualizar(q).emQuadro, c.id).toBe(true);
        const doMesh = subSolarDosEixos(
          eixosDoMesh(malhaDaSuperficie(corpo.group)),
          dirSolCena(c.id, jd)
        );
        const oraculo = subSolarPoint(c.id, jd, motor);
        expect(doMesh.lonEastDeg).toBeCloseTo(oraculo.lonEastDeg, 8);
        expect(doMesh.latDeg).toBeCloseTo(oraculo.latPlanetocentricaDeg, 8);
      }
      corpo.dispose();
    });
  }

  it('controle negativo: deitar o polo no equador no MESH reprova — Titã', async () => {
    const { corpo } = rochosoDeTeste('titan', 'lambert');
    const q = quadro('titan', 4);
    corpo.atualizar(q);
    await flush();
    expect(corpo.atualizar(q).emQuadro).toBe(true);
    const mesh = malhaDaSuperficie(corpo.group);
    const e = mesh.matrix.elements;
    for (let i = 0; i < 3; i++) {
      const tmp = e[4 + i];
      e[4 + i] = e[8 + i];
      e[8 + i] = tmp;
    }
    const doMesh = subSolarDosEixos(eixosDoMesh(mesh), dirSolCena('titan', JD));
    const oraculo = subSolarPoint('titan', JD, motor);
    expect(Math.abs(doMesh.latDeg - oraculo.latPlanetocentricaDeg)).toBeGreaterThan(10);
    corpo.dispose();
  });

  it('o uv cai na lat/lon PLANETOCÊNTRICA do elipsoide — Mimas nas duas malhas, polo e costura; a esfera não muda', async () => {
    const { corpo } = rochosoDeTeste('mimas', 'lambert');
    // a 4 raios o portão dá a densa do relevo; a 100 raios (~20 px), a da casa
    for (const [distancia, segmentos] of [[4, 256], [100, 128]] as const) {
      corpo.atualizar(quadro('mimas', distancia));
      await flush();
      expect(corpo.atualizar(quadro('mimas', distancia)).emQuadro).toBe(true);
      const mesh = malhaDaSuperficie(corpo.group);
      const geo = mesh.geometry as THREE.SphereGeometry;
      expect(geo.parameters.widthSegments).toBe(segmentos);
      const erro = piorErroDoMapa(mesh, geo);
      expect(erro.lat, `${segmentos}: latitude`).toBeLessThan(1e-6);
      expect(erro.lon, `${segmentos}: longitude`).toBeLessThan(1e-6);
      // controle negativo: a esfera crua sob a MESMA matriz é a latitude
      // paramétrica de antes (2,5° em Mimas, 1,6° de longitude)
      const crua = new THREE.SphereGeometry(1, segmentos, segmentos / 2);
      expect(piorErroDoMapa(mesh, crua).lat).toBeGreaterThan(0.03);
      expect(piorErroDoMapa(mesh, crua).lon).toBeGreaterThan(0.02);
      crua.dispose();
    }
    corpo.dispose();
    // corpo esférico: a malha é a SphereGeometry de sempre, byte a byte
    const { corpo: calisto } = rochosoDeTeste('callisto', 'ls');
    calisto.atualizar(quadro('callisto', 4));
    await flush();
    calisto.atualizar(quadro('callisto', 4));
    const esfera = new THREE.SphereGeometry(1, 128, 64);
    const geoCalisto = malhaDaSuperficie(calisto.group).geometry;
    for (const nome of ['position', 'normal'] as const) {
      expect(geoCalisto.getAttribute(nome).array).toEqual(esfera.getAttribute(nome).array);
    }
    esfera.dispose();
    calisto.dispose();
  });

  it('o anel de Quaoar é inercial: um dia não gira o padrão', async () => {
    const { corpo } = rochosoDeTeste('quaoar', 'lambert');
    const q1 = quadro('quaoar', 4, { jdTdb: JD });
    corpo.atualizar(q1);
    await flush();
    expect(corpo.atualizar(q1).emQuadro).toBe(true);
    const anel = [...corpo.group.children].find(
      (ch) => ch instanceof THREE.Mesh && ch.geometry instanceof THREE.RingGeometry
    ) as THREE.Mesh;
    expect(anel).toBeTruthy();
    const x1 = eixosDoMesh(anel).colunaX.slice();
    const xGlobo1 = eixosDoMesh(malhaDaSuperficie(corpo.group)).colunaX.slice();
    expect(corpo.atualizar(quadro('quaoar', 4, { jdTdb: JD + 0.3 })).emQuadro).toBe(true);
    const x2 = eixosDoMesh(anel).colunaX;
    const xGlobo2 = eixosDoMesh(malhaDaSuperficie(corpo.group)).colunaX;
    const dot = (a: readonly number[], b: readonly number[]) =>
      a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    expect(dot(x1, x2)).toBeGreaterThan(0.999);
    expect(dot(xGlobo1, xGlobo2)).not.toBeCloseTo(1, 2);
    corpo.dispose();
  });

  it('Haumea e Quaoar nascem com o anel fino no plano equatorial, e a malha dá folga ao piso de pixels', async () => {
    for (const id of ['haumea', 'quaoar'] as const) {
      const { corpo } = rochosoDeTeste(id, id === 'haumea' ? 'ls' : 'lambert');
      corpo.atualizar(quadro(id, 4));
      await flush();
      expect(corpo.atualizar(quadro(id, 4)).emQuadro, id).toBe(true);
      const anel = [...corpo.group.children].find(
        (ch) => ch instanceof THREE.Mesh && ch.geometry instanceof THREE.RingGeometry
      ) as THREE.Mesh<THREE.RingGeometry>;
      expect(anel, id).toBeTruthy();
      // equatorial: a normal do anel é o polo do globo
      const n = eixosDoMesh(anel).colunaZ;
      const polo = eixosDoMesh(malhaDaSuperficie(corpo.group)).colunaY;
      expect(Math.abs(n[0] * polo[0] + n[1] * polo[1] + n[2] * polo[2]), id).toBeCloseTo(1, 9);
      // as faixas nascem NO raio citado (a borda da entrada): a malha passa dele dos dois lados
      const { innerRadius, outerRadius } = anel.geometry.parameters;
      expect(innerRadius, id).toBeLessThan(ANEIS_CITADOS[id].rInt);
      expect(outerRadius, id).toBeGreaterThan(ANEIS_CITADOS[id].rExt);
      corpo.dispose();
    }
  });
});

describe('4. a classe — gate, carga, retrato × sem-retrato, cessão', () => {
  it('perto, o mesh nasce com a textura do manifest REAL; longe, nada carrega', async () => {
    const { corpo, chamadas } = rochosoDeTeste('mercury', 'ls');
    // longe (a 100 mil raios): sub-pixel — nenhum fetch
    corpo.atualizar(quadro('mercury', 100_000));
    await flush();
    expect(chamadas).toHaveLength(0);
    // perto (4 raios): o gate arma, a carga desce, o mesh entra em quadro
    corpo.atualizar(quadro('mercury', 4));
    await flush();
    const e2 = corpo.atualizar(quadro('mercury', 4));
    expect(chamadas.some((c) => c.startsWith('manifest:'))).toBe(true);
    expect(chamadas.some((c) => c.includes('mercury/map'))).toBe(true);
    expect(e2.emQuadro).toBe(true);
    expect(e2.gateArmado).toBe(true);
    // a cessão de planeta: a 4 raios o disco passa dos 12 px
    expect(e2.cede).toBeGreaterThan(0);
    corpo.dispose();
  });

  it('planeta sem efeméride cai no RETRATO (o "sem rede" honesto da Terra)', () => {
    const { corpo } = rochosoDeTeste('mars', 'lambert');
    const p = posicaoDoRochosoUA('mars', Number.NaN, null);
    expect(p).not.toBeNull();
    const v = p!;
    expect(Math.hypot(v.x, v.y, v.z)).toBeGreaterThan(1.3); // Marte ~1,52 UA
    expect(Math.hypot(v.x, v.y, v.z)).toBeLessThan(1.7);
    corpo.dispose();
  });

  it('lua sem efeméride NÃO nasce (o contrato da Lua, palavra por palavra)', async () => {
    const { corpo } = rochosoDeTeste('phobos', 'lambert');
    expect(posicaoDoRochosoUA('phobos', JD, null)).toBeNull();
    const e = corpo.atualizar(quadro('phobos', 4, { fonte: null }));
    await flush();
    expect(Number.isFinite(e.diametroPx)).toBe(false);
    expect(e.emQuadro).toBe(false);
    expect(e.cede).toBe(0); // lua não tem ponto a ceder
    corpo.dispose();
  });

  it('lua COM efeméride nasce — Fobos pelo Kepler composto com Marte', async () => {
    const { corpo } = rochosoDeTeste('phobos', 'lambert');
    corpo.atualizar(quadro('phobos', 4));
    await flush();
    const e = corpo.atualizar(quadro('phobos', 4));
    expect(e.emQuadro).toBe(true);
    // a CADEIA heliocêntrica: a 1,52 UA de Marte, nunca os 9.376 km do pai
    expect(e.rUA).toBeGreaterThan(1.3);
    expect(e.rUA).toBeLessThan(1.7);
    corpo.dispose();
  });

  it('a carga que falha volta a fria e rearma pelo gatilho, até desistir com aviso', async () => {
    const chamadas: string[] = [];
    const corpo = new RochosoResolvido({
      config: { id: 'venus', brdf: 'lambert' },
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => MANIFEST,
      carregarTextura: async (url) => {
        chamadas.push(url);
        throw new Error('rede caiu');
      },
    });
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      corpo.atualizar(quadro('venus', 4));
      await flush();
    }
    // 1 carga + 2 recargas = 3 tentativas; a 4ª passada não dispara mais
    expect(chamadas).toHaveLength(3);
    const e = corpo.atualizar(quadro('venus', 4));
    expect(e.emQuadro).toBe(false);
    expect(e.gateArmado).toBe(true); // o gate a frio que a captura segura
    corpo.dispose();
  });

  /**
   * O PINO DE REGRESSÃO DO ITEM 91, o irmão do de `gigante.test.ts` — e
   * os dois nasceram de uma SABOTAGEM que passou. Em 25/08 o auditor
   * reverteu a obra alimentando `ganhoDoGlobo` com o id `'earth'` em vez
   * do id do corpo, aqui e no gigante, e os 2.249 testes passaram TODOS:
   * o conserto existia sem nada que o protegesse.
   *
   * NO ITEM 93 O PINO MUDOU DE ALVO, e ficou mais duro: a compensação
   * por corpo saiu inteira, e o que o uniform tem de dizer em
   * `assistida` é **1 literal**. Qualquer resíduo de distância no globo
   * — inclusive o do próprio item 91 — reprova aqui.
   */
  describe('PINO 93: o uniform é o SOL DO EYES — 1 literal em assistida, E(d) em real', () => {
    /**
     * TRÊS FAMÍLIAS, TRÊS PINOS. Esta classe serve rochoso, lua e TNO
     * com uma lei só; um pino em Marte não prova Titã nem Éris. O que
     * mudou no item 93 é que a lei parou de ter caminhos: em `assistida`
     * o Sol é 1 para os três, e a distância só reaparece em `real`.
     *
     * OS NÚMEROS DA REVERSÃO SÃO LITERAIS, de fora do código: são os
     * valores que o item 91 escrevia aqui, com o resíduo do 1/d² ainda
     * vivo dentro do globo. Se um deles voltar, este pino morde.
     */
    for (const caso of [
      // corpo      brdf        superficie      sob a reversão (item 91)
      { id: 'mars', brdf: 'lambert' as const, sup: undefined, revertido: 1.067588635207, familia: 'rochoso' },
      { id: 'titan', brdf: 'lambert' as const, sup: undefined, revertido: 0.987842741269, familia: 'lua (herda o pai)' },
      { id: 'eris', brdf: 'lambert' as const, sup: undefined, revertido: 0.796563463514, familia: 'TNO' },
    ]) {
      it(`${caso.id} — ${caso.familia}`, async () => {
        const { corpo } = rochosoDeTeste(caso.id, caso.brdf, caso.sup);
        corpo.atualizar(quadro(caso.id, 4));
        await flush();
        const e = corpo.atualizar(quadro(caso.id, 4));
        expect(e.emQuadro, caso.id).toBe(true);
        const mat = malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial;
        expect(mat.uniforms.uLuzGanho.value, caso.id).toBe(1);
        // e o valor que a reversão ao item 91 produziria fica de fora
        expect(mat.uniforms.uLuzGanho.value, `${caso.id} sob a reversão`).not.toBeCloseTo(
          caso.revertido,
          6
        );
        // AS DUAS PEÇAS NOVAS chegam ao material, e apagam em `real`
        expect(mat.uniforms.uLanternaLeitura.value, caso.id).toBe(LANTERNA_DE_LEITURA);
        expect(mat.uniforms.uTerminadorS.value, caso.id).toBe(S_DO_TERMINADOR);
        corpo.atualizar(quadro(caso.id, 4, { politica: 'real' }));
        expect(mat.uniforms.uLanternaLeitura.value, caso.id).toBe(0);
        expect(mat.uniforms.uTerminadorS.value, caso.id).toBe(0);
        // e em `real` o ganho volta a ser a lei física, na rUA viva
        expect(mat.uniforms.uLuzGanho.value, caso.id).toBe(
          ganhoDoGlobo(e.rUA, 'real')
        );
        corpo.dispose();
      });
    }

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
    it('PINO 93/104: o rochoso assistido traduz, e em `real` os dois zeram', async () => {
      const { corpo } = rochosoDeTeste('mars', 'lambert');
      corpo.atualizar(quadro('mars', 4));
      await flush();
      corpo.atualizar(quadro('mars', 4));
      const mat = malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial;
      expect(mat.uniforms.uTraduzDaTela).toBeUndefined();
      expect(mat.uniforms.uLanternaDepois).toBeUndefined();
      expect(mat.uniforms.uLanternaLeitura.value).toBe(LANTERNA_DE_LEITURA);
      expect(mat.uniforms.uTerminadorS.value).toBeGreaterThan(0);
      corpo.atualizar(quadro('mars', 4, { politica: 'real' }));
      expect(Object.is(mat.uniforms.uLanternaLeitura.value, 0)).toBe(true);
      expect(Object.is(mat.uniforms.uTerminadorS.value, 0)).toBe(true);
      corpo.atualizar(quadro('mars', 4));
      expect(mat.uniforms.uTerminadorS.value).toBeGreaterThan(0);
      corpo.dispose();
    });

    it('Éris é o caso em que a visita mais gasta: ~24,2× sobre a lei crua', () => {
      // o número que separa este pino de um teste decorativo — sem a
      // exposição da visita, Éris cairia para 4% do que está na tela
      const dEris = 95.0;
      expect(1 / ganhoDoGlobo(dEris, 'assistida')).toBe(1);
      expect(1 / ganhoFundido(dEris, 'assistida')).toBeCloseTo(24.233, 3);
    });
  });
});

describe('5. texto-fonte (as leis do cabeçalho, pinadas)', () => {
  it('a tabela da fase é o dado vivo: LS nos opt-in + F7, Vanth/Weywot fora', () => {
    expect(ROCHOSOS.map((c) => c.id)).toEqual([
      'mercury',
      'venus',
      'mars',
      'phobos',
      'deimos',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'mimas',
      'enceladus',
      'tethys',
      'dione',
      'rhea',
      'titan',
      'hyperion',
      'iapetus',
      'miranda',
      'ariel',
      'umbriel',
      'titania',
      'oberon',
      'triton',
      'pluto',
      'charon',
      'ceres',
      'vesta',
      'pallas',
      'hygiea',
      'haumea',
      'makemake',
      'eris',
      'quaoar',
      'pan',
      'daphnis',
      'atlas',
      'prometheus',
      'pandora',
      'janus',
      'epimetheus',
      'phoebe',
    ]);
    expect(ROCHOSOS.filter((c) => c.brdf === 'ls').map((c) => c.id)).toEqual([
      'mercury',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'enceladus',
      'vesta',
      'pallas',
      'hygiea',
      'haumea',
    ]);
    expect(ROCHOSOS.some((c) => c.id === 'vanth' || c.id === 'weywot')).toBe(false);
  });

  it('a lua cresce de um ponto: entra aos 4 px na esfera da casa e só troca pela densa aos 48', () => {
    expect(LIMIAR_DA_MALHA_DENSA_PX / LIMIAR_DO_GATE_PX).toBe(12);
    // chegando: 3 px nada, 4 e 30 px a esfera, 48 e 100 px a densa
    const subindo = [3, 4, 30, 48, 100].map((px) => portaoDoRochoso(0, px));
    expect(subindo).toEqual([0, 1, 1, 2, 2]);
    // indo embora, a histerese de cada degrau: a densa segura até 24, o corpo até 2
    expect([30, 23, 3, 1.9].map((px) => portaoDoRochoso(2, px))).toEqual([2, 1, 1, 0]);
    // diâmetro envenenado preserva o estado
    expect(portaoDoRochoso(2, Number.NaN)).toBe(2);
    expect(portaoDoRochoso(0, Number.NaN)).toBe(0);
  });

  it('o relevo fingido da cor nasce desligado e a ficha o liga ao vivo', async () => {
    const { corpo } = rochosoDeTeste('ganymede', 'lambert');
    expect(corpo.relevoDaCor).toBe(false);
    corpo.atualizar(quadro('ganymede', 4));
    await flush();
    expect(corpo.atualizar(quadro('ganymede', 4)).emQuadro).toBe(true);
    const mat = malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial;
    // a foto fica; só o bump nasce em zero (item 144)
    expect(mat.fragmentShader).toBe(ROCHOSO_LAMBERT_FRAG);
    expect(mat.uniforms.uBumpAlbedo.value).toBe(0);
    corpo.definirRelevoDaCor(true);
    expect(corpo.relevoDaCor).toBe(true);
    expect(mat.fragmentShader).toBe(ROCHOSO_LAMBERT_FRAG);
    expect(mat.uniforms.uBumpAlbedo.value).toBe(escalaDoBumpDoAlbedo('ganymede'));
    corpo.definirRelevoDaCor(false);
    expect(mat.uniforms.uBumpAlbedo.value).toBe(0);
    corpo.dispose();

    // ligado ANTES de a casca nascer: `garantirCasca` lê a flag
    const { corpo: cedo } = rochosoDeTeste('triton', 'ls');
    cedo.definirRelevoDaCor(true);
    cedo.atualizar(quadro('triton', 4));
    await flush();
    expect(cedo.atualizar(quadro('triton', 4)).emQuadro).toBe(true);
    const matCedo = malhaDaSuperficie(cedo.group).material as THREE.ShaderMaterial;
    expect(matCedo.uniforms.uBumpAlbedo.value).toBe(escalaDoBumpDoAlbedo('triton'));
    cedo.dispose();

    // sem o que ligar: esculpido, relevo medido
    // (Mercúrio, Mimas) e bump zerado (Europa) dizem `null` — o botão só
    // existe onde o relevo seria fingido da cor
    expect(rochosoDeTeste('phoebe', 'lambert', 'esculpido').corpo.relevoDaCor).toBeNull();
    for (const id of ['mercury', 'mimas', 'europa']) {
      expect(rochosoDeTeste(id, 'lambert').corpo.relevoDaCor, id).toBeNull();
    }
  });

  it('todo rochoso tem IAU, BODY_AXES e textura ou procedural', () => {
    for (const c of ROCHOSOS) {
      expect(IAU_ORIENTATIONS[c.id], `${c.id} sem IAU`).toBeTruthy();
      expect(BODY_AXES[c.id], `${c.id} sem BODY_AXES`).toBeTruthy();
      if (c.superficie === 'esculpido') {
        // sem textura por desenho: a forma e a família de regolito são o dado
        expect(FORMAS_ESCULPIDAS[c.id], `${c.id} sem forma esculpida`).toBeTruthy();
        expect(FAMILIAS_DE_REGOLITO[c.id], `${c.id} sem família de regolito`).toBeTruthy();
        continue;
      }
      expect(
        MANIFEST.entradas.some((e) => e.corpo === c.id && e.canal === 'map'),
        `${c.id} sem textura no manifest`
      ).toBe(true);
      if (
        c.id in RETRATO_2026 ||
        ANOES_DO_SISTEMA.some((a) => a.id === c.id) ||
        ASTEROIDES_DO_SISTEMA.some((a) => a.id === c.id)
      ) {
        continue;
      }
      const lua = LUAS_DO_SISTEMA.find((l) => l.id === c.id);
      expect(lua, `${c.id} fora de LUAS_DO_SISTEMA`).toBeTruthy();
      if (PARES_DE_ECLIPSE[c.id]) expect(PARES_DE_ECLIPSE[c.id]).toBe(lua!.pai);
    }
  });
});

// ------------------------------------------------------------
// 7. A MEIA VOLTA DOS MAPAS DAS SEIS (item 138)
// ------------------------------------------------------------

/**
 * A CONVENÇÃO DE LONGITUDE DOS ARQUIVOS. Os mosaicos de Schenk e os
 * mapas de relevo do projeto Saturn nascem em layout Schenk, que pede o
 * `offset 0.5` que ele aplica no shader e a casa não trouxe: até o item
 * 138 o relevo das seis luas caía MEIA VOLTA fora do albedo. O conserto
 * foi girar os doze mapas de relevo e os seis mosaicos NO ARQUIVO — uma
 * convenção só na árvore, nada no shader —, e é o arquivo que este juiz
 * lê.
 *
 * A MEDIDA é a do executor do 138 (`capturas/item138-medidas.txt`):
 * Herschel, a cratera que cobre um terço de Mimas, está a 104° W, que na
 * grade equiretangular centrada em 0° cai em u = 0,211; o mapa de altura
 * dela, como veio da S2, tinha o mínimo em u = 0,695 — a meia volta
 * exata — e depois do giro no arquivo ficou em u = 0,197. O juiz
 * reamostra a faixa equatorial dos DOIS arquivos (barato: 64x32) e cobra
 * o encontro.
 */
// Herschel a 104° W = 256° E; a grade da casa é centrada em 0° com o
// leste crescendo para a direita, então u = (0,5 + lonLeste/360) mod 1.
const U_DE_HERSCHEL = (0.5 + (360 - 104) / 360) % 1; // 0,2111…

/** o perfil da faixa equatorial de um arquivo, em 64 colunas. */
async function faixaEquatorial(caminho: string): Promise<number[]> {
  const { default: sharp } = await import('sharp');
  const L = 64;
  const A = 32;
  const { data, info } = await sharp(caminho)
    .removeAlpha()
    .resize(L, A, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const perfil: number[] = [];
  for (let x = 0; x < L; x += 1) {
    let soma = 0;
    for (let y = 13; y < 19; y += 1) soma += data[(y * L + x) * info.channels]!;
    perfil.push(soma / 6);
  }
  return perfil;
}

/** o u da coluna mais escura da faixa. */
function uDoMinimo(perfil: number[]): number {
  let iMin = 0;
  perfil.forEach((v, i) => {
    if (v < perfil[iMin]!) iMin = i;
  });
  return (iMin + 0.5) / perfil.length;
}

/** distância entre dois u DANDO A VOLTA (0,98 e 0,02 distam 0,04). */
const distanciaEmU = (a: number, b: number) => {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
};

const TEXTURAS = fileURLToPath(new URL('../../../../public/textures/atlas/', import.meta.url));

describe('7. a meia volta dos mapas das seis luas de mosaico (item 138)', () => {
  it('Herschel está a 104° W, que é u = 0,211 na grade da casa', () => {
    expect(U_DE_HERSCHEL).toBeCloseTo(0.2111, 4);
  });

  it('o mapa de ALTURA de Mimas tem o fundo de Herschel em u ≈ 0,2 — não meia volta adiante', async () => {
    const u = uDoMinimo(await faixaEquatorial(join(TEXTURAS, 'mimas/height.png')));
    expect(distanciaEmU(u, U_DE_HERSCHEL), `mínimo em u = ${u.toFixed(3)}`).toBeLessThan(0.05);
    // e NÃO no antípoda, que é onde a S2 o punha (u = 0,695 medido)
    expect(distanciaEmU(u, U_DE_HERSCHEL + 0.5)).toBeGreaterThan(0.4);
  });

  it('o fundo é fundo mesmo: Herschel afunda mais de 4 km abaixo do resto do equador', async () => {
    // o byte é uma RAZÃO sobre o elipsoide (escala/viés de `RELEVO_DA_LUA`), então a fundura se mede em km, não em
    // fração do byte: ~5,9 km na média das 64 colunas, que alisa o fundo (a bacia tem ~10 km do fundo ao topo da borda)
    const perfil = await faixaEquatorial(join(TEXTURAS, 'mimas/height.png'));
    const media = perfil.reduce((a, b) => a + b, 0) / perfil.length;
    const kmPorByte = (RELEVO_DA_LUA.mimas!.escala / 255) * BODY_AXES.mimas![1]!;
    expect((media - Math.min(...perfil)) * kmPorByte).toBeGreaterThan(4);
  });

  it('o MOSAICO de Mimas está na MESMA convenção do relevo (os dois girados)', async () => {
    const uAltura = uDoMinimo(await faixaEquatorial(join(TEXTURAS, 'mimas/height.png')));
    const uAlbedo = uDoMinimo(await faixaEquatorial(join(TEXTURAS, 'mimas/map_1024.jpg')));
    // a mancha escura do equador do mosaico cai junto do fundo da bacia;
    // um dos dois arquivos girado sozinho poria os dois a meia volta
    expect(distanciaEmU(uAlbedo, uAltura), `albedo em ${uAlbedo.toFixed(3)}`).toBeLessThan(0.1);
  });

  it('as seis têm os três mapas (mosaico, altura e normal) na árvore', async () => {
    const { existsSync } = await import('node:fs');
    for (const id of ['mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'iapetus']) {
      for (const arq of ['map.jpg', 'height.png', 'normal.png']) {
        expect(existsSync(join(TEXTURAS, id, arq)), `${id}/${arq}`).toBe(true);
      }
    }
  });
});

// ------------------------------------------------------------
// 8. O RELEVO MEDIDO E O BUMP APOSENTADO (itens 140 e 141)
// ------------------------------------------------------------

/** o brdf REAL de cada corpo, tirado do registro — nada de segunda tabela. */
const brdfDe = (id: string) => ROCHOSOS.find((r) => r.id === id)!.brdf;

describe('8. o relevo dos seis da NORMAL_MEDIDA, e o inventado que saiu (141)', () => {
  it('todos os da tabela: normal medida ligada em 1 (ganho nenhum) e bump ZERADO', async () => {
    // A varredura é sobre a TABELA, não sobre uma lista de nomes: corpo
    // novo que entrar no relevo medido é cobrado aqui no mesmo dia. Os
    // quatro do item 141 e os dois da New Horizons (Plutão e Caronte,
    // 01/10) — tabela esvaziada aprovaria por vazio.
    // Vesta saiu em 16/10/2026: a forma medida passou a `RELEVO_DA_LUA` (com `normal: 1`, a mesma amplitude medida)
    expect(Object.keys(NORMAL_MEDIDA)).toEqual(['mercury', 'mars', 'ceres', 'pluto', 'charon']);
    for (const id of Object.keys(NORMAL_MEDIDA)) {
      const { corpo, chamadas } = rochosoDeTeste(id, brdfDe(id));
      corpo.atualizar(quadro(id, 4));
      await flush();
      expect(corpo.atualizar(quadro(id, 4)).emQuadro, id).toBe(true);
      const u = (malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial).uniforms;
      expect(u.uRelevoNormal.value, `${id} relevo`).toBe(NORMAL_MEDIDA[id]);
      expect(u.uRelevoNormal.value, `${id} ganho`).toBe(1);
      expect(u.uBumpAlbedo.value, `${id} bump`).toBe(0);
      // o mapa de normais DESCE e CHEGA ao material — sem isso o relevo
      // some sem ninguém notar
      expect(chamadas.some((c) => c.includes(`${id}/normal`)), `${id} pediu a normal`).toBe(true);
      expect(u.uMapaNormal.value, `${id} normal no material`).not.toBeNull();
      corpo.dispose();
    }
  });

  it('todo corpo da tabela tem o canal `normal` no manifesto, e com ORIGEM declarada', () => {
    // O uniform ligado sem imagem na árvore seria relevo que não existe;
    // e imagem sem origem seria dado sem procedência — a ficha do
    // visitante lê exatamente este campo para dizer de onde o relevo vem.
    for (const id of Object.keys(NORMAL_MEDIDA)) {
      const normais = MANIFEST.entradas.filter((e) => e.corpo === id && e.canal === 'normal');
      expect(normais.length, `${id} sem canal normal`).toBeGreaterThan(0);
      for (const e of normais) {
        expect(e.origem?.fonte, `${id} ${e.arquivo}: fonte`).toBeTruthy();
        expect(e.origem?.licenca, `${id} ${e.arquivo}: licença`).toBeTruthy();
      }
    }
  });

  it('Europa e Io ficam LISAS: sem normal medida e sem bump inventado', async () => {
    for (const id of ['europa', 'io']) {
      const { corpo, chamadas } = rochosoDeTeste(id, 'ls');
      corpo.atualizar(quadro(id, 4));
      await flush();
      corpo.atualizar(quadro(id, 4));
      const u = (malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial).uniforms;
      expect(u.uRelevoNormal.value, `${id} relevo`).toBe(0);
      expect(u.uBumpAlbedo.value, `${id} bump`).toBe(0);
      // e nenhum canal de relevo é sequer pedido
      expect(chamadas.some((c) => c.includes('/normal') || c.includes('/height')), id).toBe(false);
      corpo.dispose();
    }
  });

  it('quem não tem relevo medido nasce sem a aproximação do albedo; a ficha a liga', async () => {
    const { corpo } = rochosoDeTeste('ganymede', 'ls');
    corpo.atualizar(quadro('ganymede', 4));
    await flush();
    corpo.atualizar(quadro('ganymede', 4));
    const u = (malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial).uniforms;
    // item 144 + o interruptor (04/09): desligado por padrão, foto crua
    expect(u.uBumpAlbedo.value).toBe(0);
    expect(u.uRelevoNormal.value).toBe(0);
    corpo.definirRelevoDaCor(true);
    expect(u.uBumpAlbedo.value).toBe(escalaDoBumpDoAlbedo('ganymede'));
    expect(u.uBumpAlbedo.value).toBeGreaterThan(0);
    corpo.dispose();
  });

  it('no fragmento, a normal MEDIDA exclui o bump — nunca as duas juntas', () => {
    for (const frag of [ROCHOSO_LS_FRAG, ROCHOSO_LAMBERT_FRAG]) {
      expect(frag).toContain('n = uRelevoNormal > 0.0');
      expect(frag).toContain('? normalDoMapa(n, vUv)');
      expect(frag).toContain(': normalComBumpDoAlbedo(n, pElip, alturaDoAlbedo(albedo));');
    }
  });

  it('a normal medida não desloca vértice: a malha dos seis segue a esfera lisa', async () => {
    for (const id of Object.keys(NORMAL_MEDIDA)) {
      const { corpo } = rochosoDeTeste(id, brdfDe(id));
      corpo.atualizar(quadro(id, 4));
      await flush();
      corpo.atualizar(quadro(id, 4));
      const g = malhaDaSuperficie(corpo.group).geometry as THREE.SphereGeometry;
      // a esfera de 128x64 da casa, não a malha densa do relevo de vértice
      expect(g.parameters.widthSegments, id).toBe(128);
      expect(g.parameters.heightSegments, id).toBe(64);
      // e nenhum vértice saiu da esfera unitária
      const pos = g.getAttribute('position');
      for (const k of [0, 100, pos.count - 1]) {
        expect(
          Math.hypot(pos.getX(k), pos.getY(k), pos.getZ(k)),
          `${id} vértice ${k}`
        ).toBeCloseTo(1, 5);
      }
      corpo.dispose();
    }
  });
});

// ------------------------------------------------------------
// 9. HIPÉRION — SAI DA ESCULPIDA, ENTRA NO RELEVO MEDIDO (item 134/S3,
//    23/09/2026): o mesmo caminho de Mimas, com a forma inteira no mapa
//    de altura em vez de um relevo sobre elipsoide.
// ------------------------------------------------------------

describe('9. Hipérion — o relevo medido substitui a esculpida (23/09)', () => {
  it('a casca do relevo tem boundingSphere no pico do deslocamento (1 + viés + escala)', async () => {
    const relevo = RELEVO_DA_LUA.hyperion!;
    // manifesto FALSO, só para este teste: prova a fórmula do
    // boundingSphere sem depender do `public/data` real (que o dono ainda
    // não regenerou para Hipérion).
    const manifestFalso: ManifestDeTexturas = {
      entradas: ['map', 'height', 'normal', 'horizon', 'horizon2'].map((canal) => ({
        corpo: 'hyperion',
        canal,
        arquivo: `textures/atlas/hyperion/${canal}.png`,
        larguraPx: 1024,
      })),
    };
    const corpo = new RochosoResolvido({
      config: { id: 'hyperion', brdf: 'lambert' },
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => manifestFalso,
      carregarTextura: async () => new THREE.Texture(),
    });
    corpo.atualizar(quadro('hyperion', 4));
    await flush();
    expect(corpo.atualizar(quadro('hyperion', 4)).emQuadro).toBe(true);
    const geo = malhaDaSuperficie(corpo.group).geometry;
    expect(geo.boundingSphere, 'sem boundingSphere próprio').toBeTruthy();
    expect(geo.boundingSphere!.radius).toBeCloseTo(1 + relevo.vies + relevo.escala, 10);
    corpo.dispose();
  });

  /**
   * O ESPELHO NÃO GIROU. Três direções do GRID MEDIDO do piloto (branch
   * `piloto-hiperion`, `pilotoHiperionForma.json` — não versionado aqui:
   * os números abaixo são a TRAVESSIA, não o arquivo). `rPilot` é o raio
   * medido na direção `d`; `rEspelho` é o raio na direção espelhada
   * (z → −z). Se o mapa publicado tivesse saído invertido em longitude —
   * o defeito que já custou meia volta ao item 138 —, a leitura bateria
   * em `rEspelho`, nunca em `rPilot`: a diferença entre os dois (>0,06) é
   * grande o bastante para o teste DISTINGUIR os dois casos, não só medir
   * "parecido". As três direções ficam longe de todo poço aprovado
   * (`fonte/hyperion-pocos.json`): o grid do piloto é liso, e o mapa tem
   * cratera onde ele não tem.
   */
  const DIRECOES_DO_ESPELHO_DE_HIPERION = [
    { d: [-0.823857, -0.463296, -0.326521], rPilot: 1.149428, rEspelho: 1.261048 },
    { d: [-0.824276, 0.192008, -0.532636], rPilot: 1.12828, rEspelho: 1.036057 },
    { d: [0.085716, -0.970758, -0.224234], rPilot: 1.03479, rEspelho: 0.947947 },
  ] as const;

  const TOLERANCIA_DO_RELEVO_DE_HIPERION = 0.02;

  it('o mapa de altura PUBLICADO de Hipérion não está espelhado em longitude', async () => {
    const { default: sharp } = await import('sharp');
    const relevo = RELEVO_DA_LUA.hyperion!;
    // a MAIOR variante de hyperion/height no manifesto real, o PNG antes
    // do webp (o PNG é o dado canônico do canal).
    const entrada = [...MANIFEST.entradas]
      .filter((e) => e.corpo === 'hyperion' && e.canal === 'height')
      .sort(
        (a, b) => b.larguraPx - a.larguraPx || Number(b.arquivo.endsWith('.png')) - Number(a.arquivo.endsWith('.png'))
      )[0];
    expect(entrada, 'hyperion/height sem entrada no manifesto — faltam as texturas de Hipérion regeneradas').toBeTruthy();
    const caminho = join(
      fileURLToPath(new URL('../../../../public/', import.meta.url)),
      entrada!.arquivo
    );
    // ATENÇÃO SHARP: sem `toColourspace('b-w')` o `.raw()` devolve 3 canais
    // (RGB duplicado) mesmo com metadata.channels === 1 — o mesmo cuidado
    // que `baixa-texturas.mjs` já tem do lado da ESCRITA.
    const { data, info } = await sharp(caminho)
      .toColourspace('b-w')
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (const { d, rPilot, rEspelho } of DIRECOES_DO_ESPELHO_DE_HIPERION) {
      const [x, y, z] = d;
      // convenção da casa (direcaoLocalDeLonLat, orientacaoNaCena.ts):
      // direção = (cosφ·cosλ, sinφ, −cosφ·sinλ) ⇒ λ = atan2(−z, x), φ = asin(y);
      // coluna = (λ+π)/(2π) (Greenwich no centro), linha 0 = norte.
      const lambda = Math.atan2(-z, x);
      const phi = Math.asin(Math.max(-1, Math.min(1, y)));
      const col = Math.max(
        0,
        Math.min(info.width - 1, Math.round(((lambda + Math.PI) / (2 * Math.PI)) * info.width - 0.5))
      );
      const row = Math.max(
        0,
        Math.min(info.height - 1, Math.round(((Math.PI / 2 - phi) / Math.PI) * info.height - 0.5))
      );
      const cinza = data[row * info.width + col]!;
      const rMapa = 1 + relevo.vies + relevo.escala * (cinza / 255);
      expect(Math.abs(rMapa - rPilot), `direção (${x},${y},${z}): bate no piloto`).toBeLessThan(
        TOLERANCIA_DO_RELEVO_DE_HIPERION
      );
      expect(
        Math.abs(rMapa - rEspelho),
        `direção (${x},${y},${z}): tem de DISCRIMINAR o espelho`
      ).toBeGreaterThan(TOLERANCIA_DO_RELEVO_DE_HIPERION);
    }
  });
});

// ------------------------------------------------------------
// 10. O HORIZONTE ASSADO (PLAN-HIPERION, etapa B): quem declara
//     `horizonte` em RELEVO_DA_LUA pede os dois mapas e o Lambert
//     escurece o Sol dentro dos poços; o resto fica como era.
// ------------------------------------------------------------

describe('10. o horizonte assado — só quem declara `horizonte`', () => {
  /** a carga injetada com manifesto FALSO de cinco canais: a real ainda
   *  não tem os mapas de horizonte, e o lote é atômico */
  function hiperionComHorizonte(id = 'hyperion') {
    const chamadas: string[] = [];
    const manifestFalso: ManifestDeTexturas = {
      entradas: ['map', 'height', 'normal', 'horizon', 'horizon2'].map((canal) => ({
        corpo: id,
        canal,
        arquivo: `textures/atlas/${id}/${canal}.png`,
        larguraPx: 1024,
      })),
    };
    const corpo = new RochosoResolvido({
      config: { id, brdf: 'lambert' },
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => manifestFalso,
      carregarTextura: async (url) => {
        chamadas.push(url);
        return new THREE.Texture();
      },
    });
    return { corpo, chamadas };
  }

  it('Hipérion pede cinco canais e os dois do horizonte chegam ao material; Encélado segue com três', async () => {
    const { corpo, chamadas } = hiperionComHorizonte();
    corpo.atualizar(quadro('hyperion', 4));
    await flush();
    expect(corpo.atualizar(quadro('hyperion', 4)).emQuadro).toBe(true);
    expect(chamadas.map((c) => c.split('/').pop()).sort()).toEqual(
      ['height.png', 'horizon.png', 'horizon2.png', 'map.png', 'normal.png']
    );
    const u = (malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial).uniforms;
    expect(u.uMapaHorizonte.value).not.toBeNull();
    expect(u.uMapaHorizonte2.value).not.toBeNull();
    corpo.dispose();

    const encelado = rochosoDeTeste('enceladus', brdfDe('enceladus'));
    encelado.corpo.atualizar(quadro('enceladus', 4));
    await flush();
    encelado.corpo.atualizar(quadro('enceladus', 4));
    const texEncelado = encelado.chamadas.filter((c) => c.startsWith('tex:'));
    expect(texEncelado).toHaveLength(3);
    expect(texEncelado.some((c) => c.includes('/horizon')), 'Encélado pediu horizonte').toBe(false);
    encelado.corpo.dispose();
  });

  it('os jatos de Encélado assam em fatias enquanto o roteiro o pede de longe, e a nuvem sai a mesma', async () => {
    const nuvem = (corpo: RochosoResolvido) =>
      (corpo.group.children.find((o) => o instanceof THREE.Points) as THREE.Points).geometry.attributes
        .position.array as Float32Array;
    const prontos = (a: Float32Array) => {
      let n = 0;
      while (n < a.length && (a[n] !== 0 || a[n + 1] !== 0 || a[n + 2] !== 0)) n += 3;
      return n / 3;
    };
    const direto = rochosoDeTeste('enceladus', brdfDe('enceladus')).corpo;
    direto.atualizar(quadro('enceladus', 4));
    await flush();
    direto.atualizar(quadro('enceladus', 4));

    const pedido = rochosoDeTeste('enceladus', brdfDe('enceladus')).corpo;
    const longe = quadro('enceladus', 1e6, { pedidoDoRoteiro: true });
    pedido.atualizar(longe);
    await flush();
    const antes = prontos(nuvem(pedido));
    pedido.atualizar(longe);
    const depois = prontos(nuvem(pedido));
    expect(depois).toBeGreaterThan(antes);
    expect(depois, 'assou tudo num quadro só').toBeLessThan(131072);
    pedido.atualizar(quadro('enceladus', 4));
    expect(prontos(nuvem(pedido))).toBe(131072);
    expect(Buffer.from(nuvem(pedido).buffer).equals(Buffer.from(nuvem(direto).buffer))).toBe(true);
    direto.dispose();
    pedido.dispose();
  });

  it('o portão `uHorizonte` é 1 em Hipérion, 2 em Mimas, Tétis, Dione, nas sete pequenas de Saturno, Fobos, Deimos e Vesta (só do relevo) e 0 em Encélado — e só os quatorze o declaram', async () => {
    const PEQUENAS = ['pan', 'daphnis', 'atlas', 'prometheus', 'pandora', 'janus', 'epimetheus'] as const;
    expect(Object.keys(RELEVO_DA_LUA).filter((id) => RELEVO_DA_LUA[id]!.horizonte)).toEqual([
      'mimas',
      'tethys',
      'dione',
      'hyperion',
      ...PEQUENAS,
      'phobos',
      'deimos',
      'vesta',
    ]);
    // a sombra só do relevo é opção da tabela: Pã (as encostas da aba a 65° do plano radial), Fobos e Deimos (12 % e
    // 17 % da superfície a mais de 30° dele), Vesta (6,8 %: as escarpas de Rheasilvia e Veneneia) e Mimas (as paredes
    // de Herschel) e Dione (as paredes dos chasmata) e Tétis (as paredes de Odisseu e de Ithaca), e as outras seis pequenas
    // de Saturno (17/10/2026: de 4 % da superfície a mais de 30° do plano radial em Jano a 51 % em Atlas)
    expect(Object.keys(RELEVO_DA_LUA).filter((id) => RELEVO_DA_LUA[id]!.horizonte === 'soDoRelevo')).toEqual([
      'mimas',
      'tethys',
      'dione',
      ...PEQUENAS,
      'phobos',
      'deimos',
      'vesta',
    ]);
    const portoes: [string, number][] = [['hyperion', 1], ['mimas', 2], ['tethys', 2], ['dione', 2], ...PEQUENAS.map((id): [string, number] => [id, 2]), ['phobos', 2], ['deimos', 2], ['vesta', 2]];
    for (const [id, portao] of portoes) {
      const { corpo } = hiperionComHorizonte(id);
      corpo.atualizar(quadro(id, 4));
      await flush();
      corpo.atualizar(quadro(id, 4));
      const uH = (malhaDaSuperficie(corpo.group).material as THREE.ShaderMaterial).uniforms;
      expect(uH.uHorizonte.value, id).toBe(portao);
      corpo.dispose();
    }

    const { corpo: encelado } = rochosoDeTeste('enceladus', brdfDe('enceladus'));
    encelado.atualizar(quadro('enceladus', 4));
    await flush();
    encelado.atualizar(quadro('enceladus', 4));
    const uE = (malhaDaSuperficie(encelado.group).material as THREE.ShaderMaterial).uniforms;
    expect(uE.uHorizonte.value).toBe(0);
    expect(uE.uMapaHorizonte.value).toBeNull();
    expect(uE.uMapaHorizonte2.value).toBeNull();
    encelado.dispose();
  });

  it('o Lambert e o Lommel-Seeliger chamam a sombra (na direta) e o céu (na lanterna); o procedural não', () => {
    const main = ROCHOSO_LAMBERT_FRAG.slice(ROCHOSO_LAMBERT_FRAG.indexOf('void main()'));
    expect(main).toContain('vec3 nGeo = n;');
    expect(main).toContain('float sombraRelevo = sombraDoHorizonte(nGeo, vUv, uDirSolLocal);');
    expect(main).toContain('luzSol *= sombraRelevo;');
    // o portão 2 troca a sombra pela só do relevo, antes de ela tocar a luz
    expect(main).toContain('if (uHorizonte > 1.5) sombraRelevo = sombraSoDoRelevo(nGeo, vUv, uDirSolLocal);');
    expect(main.indexOf('sombraSoDoRelevo(')).toBeLessThan(main.indexOf('luzSol *= sombraRelevo;'));
    expect(main).toContain('fill *= visibilidadeDoCeu(vUv);');
    // o nGeo é a normal RADIAL, tirada ANTES da normal do mapa
    expect(main.indexOf('vec3 nGeo = n;')).toBeLessThan(main.indexOf('normalDoMapa(n, vUv)'));
    // o LS desde Vesta (16/10/2026): o mesmo portão, a mesma ordem
    const mainLs = ROCHOSO_LS_FRAG.slice(ROCHOSO_LS_FRAG.indexOf('void main()'));
    expect(mainLs).toContain('if (uHorizonte > 1.5) sombraRelevo = sombraSoDoRelevo(nGeo, vUv, uDirSolLocal);');
    expect(mainLs.indexOf('vec3 nGeo = n;')).toBeLessThan(mainLs.indexOf('normalDoMapa(n, vUv)'));
    expect(mainLs).toContain('luzSol *= sombraRelevo;');
    expect(mainLs).toContain('* visibilidadeDoCeu(vUv);');
    expect(GLSL_SOMBRA_DO_HORIZONTE).not.toMatch(/uAmbient|ambientLight|uPiso|fresnel/);
    // sem alfa (o Safari do iPhone o pré-multiplica): toda leitura é `.rgb`
    expect(GLSL_SOMBRA_DO_HORIZONTE.match(/amostraEquiretangular\(uMapaHorizonte2?, uv\)/g)).toHaveLength(4);
    expect(GLSL_SOMBRA_DO_HORIZONTE.match(/amostraEquiretangular\([^)]*\)\.rgb;/g)).toHaveLength(4);
  });

  it('o polo dos mapas equiretangulares: toda leitura de mapa passa pela amostra segura (16/10/2026)', () => {
    // a estrela de cunhas de Vesta: o mip subia pela razão u/v do polo e borrava em v
    for (const frag of [ROCHOSO_LAMBERT_FRAG, ROCHOSO_LS_FRAG]) {
      const main = frag.slice(frag.indexOf('void main()'));
      expect(main).toContain('vec3 albedo = amostraEquiretangular(uMapaDia, vUv).rgb;');
      expect(frag).not.toMatch(/texture2D\(uMapa/);
      // o guarda deixa UMA definição, venha o chunk por quantos caminhos vier
      expect(frag.split('vec4 amostraEquiretangular(').length - 1).toBeGreaterThan(1);
      expect(frag).toContain('#ifndef AMOSTRA_EQUIRETANGULAR');
    }
    expect(GLSL_NORMAL_DO_MAPA).toContain('amostraEquiretangular(uMapaNormal, uv)');
    // fora do polo a leitura é a de antes; no polo, o gradiente em u encolhido
    // e as leituras lado a lado que cobrem a pegada inteira
    expect(GLSL_AMOSTRA_EQUIRETANGULAR).toContain('if (f >= 1.0) return texture2D(mapa, uv);');
    expect(GLSL_AMOSTRA_EQUIRETANGULAR).toContain('sin(3.14159265 * uv.y)');
    expect(GLSL_AMOSTRA_EQUIRETANGULAR).toMatch(/textureGrad\(mapa, uv \+ vec2\(/);
    expect(GLSL_AMOSTRA_EQUIRETANGULAR).toContain('return soma / m;');
  });

  it('a normal do mapa e o horizonte leem o MESMO frame tangente — uma cópia só', () => {
    const corposFonte = readFileSync(new URL('./corpos.ts', import.meta.url), 'utf8');
    expect(corposFonte.split('cross(vec3(0.0, 1.0, 0.0), n)')).toHaveLength(2);
    expect(GLSL_NORMAL_DO_MAPA).toContain('bool quadroTangente(vec3 n, out vec3 t, out vec3 b)');
    expect(GLSL_NORMAL_DO_MAPA).toContain('if (!quadroTangente(n, t, b)) return n;');
    expect(GLSL_SOMBRA_DO_HORIZONTE).toContain('if (!quadroTangente(nGeo, t, b)) return 1.0;');
    // e o horizonte vem DEPOIS de quem define o frame
    expect(ROCHOSO_LAMBERT_FRAG.indexOf('bool quadroTangente(')).toBeLessThan(
      ROCHOSO_LAMBERT_FRAG.indexOf('float sombraDoHorizonte(')
    );
  });
});

// ------------------------------------------------------------
// 11. PÃ — SAI DA ESCULPIDA, ENTRA NO RELEVO MEDIDO (08/10/2026,
//     PLAN-LUAS-PEQUENAS.md): o caminho do Hipérion, com a ponta comprida
//     virada para Saturno pelo W₀ = 180° de `IAU_ORIENTATIONS.pan`.
// ------------------------------------------------------------

describe('11. Pã — a forma medida virada para Saturno (08/10)', () => {
  /**
   * O EIXO, NÃO A PONTA. As duas pontas de Pã têm quase o mesmo raio (no
   * modelo da Cassini, a do lado de Saturno ganha por ~0,2 km), e o relevo
   * fino da versão F leva o texel de byte máximo para a ponta de TRÁS — o
   * "raio máximo" do piloto apontaria 178° fora com a orientação certa. O
   * juiz é em dois passos: o DIÂMETRO mais comprido do mapa publicado
   * (r(d) + r(−d), sem sinal) fica na reta de Saturno, e a longitude 0 do
   * mapa — o ponto sub-Saturno do referencial da IAU, de onde o modelo vem —
   * fica de frente para ele (W₀ = 180°; com W₀ = 0 este passo dá 180°).
   */
  it('o diâmetro mais comprido do mapa de altura PUBLICADO fica na reta de Saturno e a longitude 0 de frente para ele (< 5°) em três datas', async () => {
    const { default: sharp } = await import('sharp');
    const entrada = [...MANIFEST.entradas]
      .filter((e) => e.corpo === 'pan' && e.canal === 'height')
      .sort(
        (a, b) => b.larguraPx - a.larguraPx || Number(b.arquivo.endsWith('.png')) - Number(a.arquivo.endsWith('.png'))
      )[0];
    expect(entrada, 'pan/height sem entrada no manifesto — faltam as texturas de Pã regeneradas').toBeTruthy();
    const caminho = join(fileURLToPath(new URL('../../../../public/', import.meta.url)), entrada!.arquivo);
    const { data, info } = await sharp(caminho).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H, channels } = info;
    // convenção da casa (`direcaoLocalDeLonLat`): coluna 0 = 180°E, linha 0 = norte; o
    // antípoda do texel (i, j) é (i + W/2, H − 1 − j)
    let maior = -1;
    let eixo: readonly number[] = [0, 0, 0];
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const diametro = data[(j * W + i) * channels]! + data[((H - 1 - j) * W + ((i + W / 2) % W)) * channels]!;
        if (diametro <= maior) continue;
        maior = diametro;
        eixo = direcaoLocalDeLonLat(((i + 0.5) * 360) / W - 180, 90 - ((j + 0.5) * 180) / H);
      }
    }
    const meridiano0 = direcaoLocalDeLonLat(0, 0);

    // J2000, o sobrevoo da Cassini (07/03/2017) e 08/10/2026
    for (const jd of [2451545.0, 2457819.5, 2461321.5]) {
      const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(IAU_ORIENTATIONS.pan!, jd);
      const naCena = (l: readonly number[]) => [0, 1, 2].map((k) => l[0]! * colunaX[k]! + l[1]! * colunaY[k]! + l[2]! * colunaZ[k]!);
      const p = posicaoKepler('pan', jd);
      const doPai = eclipticaParaEquatorial([p.x, p.y, p.z]);
      const n = Math.hypot(...doPai);
      const paraSaturno = (l: readonly number[]) => {
        const c = naCena(l);
        return -(c[0]! * doPai[0] + c[1]! * doPai[1] + c[2]! * doPai[2]) / n;
      };
      const graus = (cos: number) => Math.acos(Math.min(1, cos)) / (Math.PI / 180);
      expect(graus(Math.abs(paraSaturno(eixo))), `JD ${jd}: o eixo comprido`).toBeLessThan(5);
      expect(graus(paraSaturno(meridiano0)), `JD ${jd}: a longitude 0`).toBeLessThan(5);
    }
  });
});

// ------------------------------------------------------------
// 12. FOBOS E DEIMOS — SAEM DO ELIPSOIDE, ENTRAM NA FORMA MEDIDA (15/10/2026,
//     `completar-corpo` passo 2): o caminho de Pã, com o lado comprido virado
//     para Marte pelo W da IAU (pck00011, sem meia volta: o modelo vem no
//     referencial da IAU, longitude 0 = ponto sub-Marte).
// ------------------------------------------------------------

describe('12. Fobos e Deimos — a forma medida no lugar certo (15/10)', () => {
  /**
   * O RAIO QUE O APP DESENHA — (1 + viés + b/255·escala) × o raio do elipsoide de `BODY_AXES` na direção
   * planetocêntrica — lido da FONTE local que a cadeia copia (`scripts/data/atlas/fonte/<lua>-altura.png`, convenção da
   * casa), nos seis eixos do corpo, contra os do modelo (Gaskell Q512; Thomas pelo DSK V02 da ESA, suavizado a 2°):
   * Fobos é 0,45 km mais curto no lado de Marte (+x) que no de trás, 0,6 km mais largo a leste e 1,7 km mais alto no
   * norte; Deimos é 0,65 km mais estreito a leste e tem a bacia do sul (−z, 4 km). Meia volta, espelho ou norte
   * trocado — e um par escala/viés que não é o do mapa — trocam esses números.
   */
  const MODELO = {
    phobos: { '+x': 12.562, '-x': 13.008, '+y': 11.881, '-y': 11.264, '+z': 9.924, '-z': 8.191 },
    deimos: { '+x': 7.376, '-x': 7.939, '+y': 5.888, '-y': 6.556, '+z': 5.64, '-z': 3.969 },
  } as const;
  const EIXOS = { '+x': [0, 0], '-x': [180, 0], '+y': [90, 0], '-y': [-90, 0], '+z': [0, 89.9], '-z': [0, -89.9] } as const;
  for (const id of ['phobos', 'deimos'] as const) {
    it(`${id}: o raio desenhado nos seis eixos é o do modelo medido (± 50 m)`, async () => {
      const { default: sharp } = await import('sharp');
      const caminho = fileURLToPath(new URL(`../../../../scripts/data/atlas/fonte/${id}-altura.png`, import.meta.url));
      const { data, info } = await sharp(caminho).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true });
      const { width: W, height: H, channels } = info;
      const [a, b, c] = BODY_AXES[id]!;
      const { escala, vies } = RELEVO_DA_LUA[id]!;
      for (const [eixo, [lon, lat]] of Object.entries(EIXOS)) {
        const d = direcaoLocalDeLonLat(lon, lat); // malha: x = a, y = polo (c), z = b
        const elipsoide = 1 / Math.hypot(d[0]! / a, d[1]! / c, d[2]! / b);
        const i = Math.min(W - 1, Math.floor(((lon + 180) / 360) * W));
        const j = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
        const raio = (1 + vies + (data[(j * W + i) * channels]! / 255) * escala) * elipsoide;
        expect(Math.abs(raio - MODELO[id][eixo as keyof (typeof MODELO)[typeof id]]), `${id} ${eixo}: ${raio.toFixed(3)} km`).toBeLessThan(0.05);
      }
    });
  }
});

// ------------------------------------------------------------
// 13. AS SEIS PEQUENAS DE SATURNO — SAEM DA ESCULPIDA, ENTRAM NA FORMA MEDIDA
//     (17/10/2026, PLAN-LUAS-PEQUENAS.md E4/E5): Dafnis, Atlas, Prometeu,
//     Pandora, Jano e Epimeteu pela receita de Pã, com o W das sete
//     síncronas lido da órbita da casa (`sincronaNaOrbitaDaCasa`).
// ------------------------------------------------------------

describe('13. As seis pequenas de Saturno — a forma medida virada para Saturno (17/10)', () => {
  const SEIS = ['daphnis', 'atlas', 'prometheus', 'pandora', 'janus', 'epimetheus'] as const;
  // J2000, o sobrevoo de Pã pela Cassini (07/03/2017) e 17/10/2026
  const DATAS = [2451545.0, 2457819.5, 2461330.5];
  const graus = (cos: number) => Math.acos(Math.min(1, cos)) / (Math.PI / 180);
  /** o cosseno entre uma direção LOCAL do corpo (malha) e a direção da lua a Saturno, na cena, em `jd` */
  const paraSaturno = (id: string, jd: number, l: readonly number[]) => {
    const { colunaX, colunaY, colunaZ } = orientacaoDoCorpoNaCena(IAU_ORIENTATIONS[id]!, jd);
    const c = [0, 1, 2].map((k) => l[0]! * colunaX[k]! + l[1]! * colunaY[k]! + l[2]! * colunaZ[k]!);
    const p = posicaoKepler(id, jd);
    const doPai = eclipticaParaEquatorial([p.x, p.y, p.z]);
    return -(c[0]! * doPai[0] + c[1]! * doPai[1] + c[2]! * doPai[2]) / Math.hypot(...doPai) / Math.hypot(...c);
  };
  /** a altura da FONTE local que a cadeia copia (convenção da casa), como o raio que o app desenha, em unidades do raio */
  const alturaDaFonte = async (id: string) => {
    const { default: sharp } = await import('sharp');
    const caminho = fileURLToPath(new URL(`../../../../scripts/data/atlas/fonte/${id}-altura.png`, import.meta.url));
    const { data, info } = await sharp(caminho).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true });
    const { escala, vies } = RELEVO_DA_LUA[id]!;
    const raio = Float64Array.from({ length: info.width * info.height }, (_, k) => 1 + vies + (data[k * info.channels]! / 255) * escala);
    return { raio, W: info.width, H: info.height };
  };

  it('a regra única: nas sete síncronas a longitude 0 fica de frente para Saturno (< 5°) em três datas — Pã inclusive', () => {
    for (const id of ['pan', ...SEIS]) {
      for (const jd of DATAS) expect(graus(paraSaturno(id, jd, direcaoLocalDeLonLat(0, 0))), `${id} JD ${jd}`).toBeLessThan(5);
    }
    // Epimeteu, que nasce 60° à frente na órbita, ganha os 60°
    expect(IAU_ORIENTATIONS.epimetheus!.primeMeridianDeg).toBe(240);
  });

  /**
   * O LADO COMPRIDO NA RETA DE SATURNO (< 5°, três datas), lido da altura que o app desenha. O juiz é o de Pã — o
   * DIÂMETRO mais comprido, r(d) + r(−d), sem sinal — menos em Jano: o equador dele é quase redondo (103 × 91 km no
   * elipsoide ajustado) e o diâmetro máximo cai num calombo a 147°E, 34° fora; ali o juiz é o EIXO PRINCIPAL do
   * volume (o segundo momento ∫ r⁵ d dᵀ dΩ, o eixo de menor inércia, que é o que a maré alinha): 1,1°. Dafnis fica no
   * limite pelo próprio modelo (diâmetro 4,5°, eixo principal 5,5°: o lado comprido medido está ~5° a leste do ponto
   * sub-Saturno).
   */
  const JUIZ: Record<(typeof SEIS)[number], 'diametro' | 'eixoPrincipal'> = {
    daphnis: 'diametro',
    atlas: 'diametro',
    prometheus: 'diametro',
    pandora: 'diametro',
    janus: 'eixoPrincipal',
    epimetheus: 'diametro',
  };
  for (const id of SEIS) {
    it(`${id}: o lado comprido fica na reta de Saturno (< 5°, ${JUIZ[id] === 'diametro' ? 'o diâmetro mais comprido' : 'o eixo principal'})`, async () => {
      const { raio, W, H } = await alturaDaFonte(id);
      let eixo: readonly number[];
      if (JUIZ[id] === 'diametro') {
        let maior = -1;
        eixo = [1, 0, 0];
        for (let j = 0; j < H; j++) {
          for (let i = 0; i < W; i++) {
            const diametro = raio[j * W + i]! + raio[(H - 1 - j) * W + ((i + W / 2) % W)]!;
            if (diametro <= maior) continue;
            maior = diametro;
            eixo = direcaoLocalDeLonLat(((i + 0.5) * 360) / W - 180, 90 - ((j + 0.5) * 180) / H);
          }
        }
      } else {
        const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let j = 0; j < H; j++) {
          const lat = 90 - ((j + 0.5) * 180) / H;
          for (let i = 0; i < W; i++) {
            const d = direcaoLocalDeLonLat(((i + 0.5) * 360) / W - 180, lat);
            const w = Math.cos((lat * Math.PI) / 180) * raio[j * W + i]! ** 5;
            for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[3 * a + b] = C[3 * a + b]! + w * d[a]! * d[b]!;
          }
        }
        let v = [1, 0, 0];
        for (let it = 0; it < 100; it++) {
          const u = [0, 1, 2].map((a) => C[3 * a]! * v[0]! + C[3 * a + 1]! * v[1]! + C[3 * a + 2]! * v[2]!);
          const n = Math.hypot(...u);
          v = u.map((x) => x / n);
        }
        eixo = v;
      }
      for (const jd of DATAS) expect(graus(Math.abs(paraSaturno(id, jd, eixo))), `${id} JD ${jd}`).toBeLessThan(5);
    });
  }

  /**
   * O RAIO DESENHADO NOS SEIS EIXOS DO CORPO é o do modelo medido (Thomas, Joseph & Ansty 2018, suavizado a 1°, em km;
   * `capturas/luas-pequenas/seis/produtos/<lua>/numeros.json`), a menos de dois bytes do mapa: meia volta, espelho,
   * norte trocado ou um par escala/viés que não é o do mapa trocam estes números (Jano é 12 km mais curto do lado de
   * Saturno; Epimeteu, 4,7 km mais baixo no sul, a grande cratera; Atlas, 0,85 km).
   */
  const MODELO: Record<(typeof SEIS)[number], Record<'+x' | '-x' | '+y' | '-y' | '+z' | '-z', number>> = {
    daphnis: { '+x': 5.456, '-x': 5.534, '+y': 4.857, '-y': 4.622, '+z': 2.774, '-z': 3.012 },
    atlas: { '+x': 23.247, '-x': 23.978, '+y': 20.807, '-y': 20.043, '+z': 9.196, '-z': 10.049 },
    prometheus: { '+x': 69.066, '-x': 71.182, '+y': 39.553, '-y': 41.532, '+z': 26.394, '-z': 27.997 },
    pandora: { '+x': 55.225, '-x': 56.06, '+y': 40.797, '-y': 40.187, '+z': 31.654, '-z': 31.666 },
    janus: { '+x': 93.727, '-x': 105.878, '+y': 95.885, '-y': 88.846, '+z': 70.356, '-z': 74.118 },
    epimetheus: { '+x': 69.537, '-x': 75.251, '+y': 52.803, '-y': 56.41, '+z': 51.73, '-z': 47.005 },
  };
  const EIXOS = { '+x': [0, 0], '-x': [180, 0], '+y': [90, 0], '-y': [-90, 0], '+z': [0, 89.9], '-z': [0, -89.9] } as const;
  for (const id of SEIS) {
    it(`${id}: o raio desenhado nos seis eixos é o do modelo medido (± 2 bytes, mais o relevo fino onde ele entrou)`, async () => {
      const { raio, W, H } = await alturaDaFonte(id);
      const R = BODY_AXES[id]![0];
      // Pandora e Epimeteu ganharam o relevo fino das fotos e da síntese (rms ~0,3 km): no
      // ponto do eixo o raio pode sair até ~2,5 rms do modelo de placas, que não o tem
      const fino = id === 'pandora' || id === 'epimetheus' ? 0.8 : 0;
      const tolerancia = Math.max((2 * RELEVO_DA_LUA[id]!.escala * R) / 255, fino);
      for (const [eixo, [lon, lat]] of Object.entries(EIXOS)) {
        const i = Math.min(W - 1, Math.floor(((lon + 180) / 360) * W));
        const j = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
        const km = raio[j * W + i]! * R;
        expect(Math.abs(km - MODELO[id][eixo as keyof (typeof MODELO)[typeof id]]), `${id} ${eixo}: ${km.toFixed(3)} km`).toBeLessThan(tolerancia);
      }
    });
  }
});

describe('os dois desenhos dos jatos de Encélado', () => {
  it('só o filme `luz` tocando ou no cartão final pede o dele; os outros filmes e o Atlas, não', () => {
    for (const [id, montar] of FILMES) {
      const { planos } = montar().journey;
      expect(pedeJatosDoFilme('journey', planos), id).toBe(id === 'luz');
      expect(pedeJatosDoFilme('end', planos), id).toBe(id === 'luz');
      expect(pedeJatosDoFilme('atlas', planos), id).toBe(false);
    }
  });

  it('depois do filme o geral volta à nuvem, à dose e ao borrão de antes dele', () => {
    const plumas = new PlumasDeEncelado();
    const estado = (doFilme: boolean) => {
      plumas.atualizar({
        dirSolLocal: new THREE.Vector3(1, 0, 0), camLocal: new THREE.Vector3(0, 0, 4),
        luzGanho: 1, atividade: 1, alturaPx: 720, tier: 'performance', doFilme,
      });
      const nuvem = createHash('sha256');
      for (const k of ['position', 'aSemente']) {
        const { array, itemSize } = plumas.pontos.geometry.attributes[k] as THREE.BufferAttribute;
        nuvem.update(new Uint8Array((array as Float32Array).slice(0, 8192 * itemSize).buffer));
      }
      const { uDoFilme, uDose, uGrao } = (plumas.pontos.material as THREE.ShaderMaterial).uniforms;
      return { nuvem: nuvem.digest('hex').slice(0, 16), doFilme: uDoFilme.value, alfa: uDose.value / uGrao.value };
    };
    // a nuvem de antes dos dois desenhos (aa52e84d), medida
    const geral = { nuvem: '7483aa326781b8c3', doFilme: 0, alfa: expect.closeTo(0.055, 12) };
    expect(estado(false)).toEqual(geral);
    expect(estado(true)).toEqual({ nuvem: expect.not.stringMatching(geral.nuvem), doFilme: 1, alfa: expect.closeTo(0.11, 12) });
    expect(estado(false)).toEqual(geral);
  });
});
