import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { chaveDoPacote, pedidoDoArDaTerra } from '../../../lib/atlas/arTabelado';
import { ATMOSFERA_CABECALHO, GLSL_AR_NO_CAMINHO, GLSL_TRANSMITANCIA_DO_SOL, comPesoDaFusao } from '../../shaders/terra/arShaders';
import { LADRILHO_FRAG } from '../../shaders/terra/ladrilhoShaders';
import { NUVENS_PROFUNDIDADE_FRAG, NUVENS_VOLUME_FRAG } from '../../shaders/terra/nuvensShaders';
import { TERRA_PROFUNDIDADE_FRAG } from '../../shaders/terra/superficieShaders';
import {
  blocoDoArTabelado,
  chaveDoArDaTerra,
  fragsDoArTabelado,
  trocasDaLuzDasNuvens,
  trocasDaLuzDoChao,
  trocasDaLuzDoVolume,
} from './arTabeladoDaTerra';

const p = pedidoDoArDaTerra();
const frags = fragsDoArTabelado(p);
const bloco = blocoDoArTabelado(p);
const vezes = (txt: string, s: string) => txt.split(s).length - 1;
const ALTURA_DO_CHAO: Record<string, string> = { superficie: '0.0', ladrilho: 'max(vAlturaKm, 0.0)' };
const desfazer = (txt: string, trocas: [string, string][]) => trocas.reduce((t, [hoje, troca]) => t.replace(troca, () => hoje), txt);
const semLuzDoChao = (txt: string, alturaKm?: string) =>
  alturaKm === undefined ? txt : desfazer(txt, trocasDaLuzDoChao(alturaKm));
const deVolta = (txt: string, alturaKm?: string) =>
  desfazer(desfazer(semLuzDoChao(txt, alturaKm), trocasDaLuzDasNuvens()), trocasDaLuzDoVolume())
    .replace(bloco, '')
    .replace(/transmitanciaDoSolDeHoje/g, 'transmitanciaDoSol')
    .replace(/arAtePontoDeHoje/g, 'arAtePonto');
const CASCA_DE_HOJE = ATMOSFERA_CABECALHO + GLSL_TRANSMITANCIA_DO_SOL + GLSL_AR_NO_CAMINHO;

describe('o ar tabelado na Terra funda (AR 6, P2b)', () => {
  it('tirado o bloco e desfeitos os renomes, cada variante volta ao texto de hoje (os pontos de chamada são os mesmos)', () => {
    expect(deVolta(frags.superficie, ALTURA_DO_CHAO.superficie)).toBe(TERRA_PROFUNDIDADE_FRAG);
    expect(deVolta(frags.ladrilho, ALTURA_DO_CHAO.ladrilho)).toBe(LADRILHO_FRAG);
    // as três cascas ganham ainda o peso da entrada na saída (`comPesoDaFusao`)
    expect(deVolta(frags.nuvens)).toBe(comPesoDaFusao(NUVENS_PROFUNDIDADE_FRAG, 'entra', false));
    expect(deVolta(frags.volume)).toBe(comPesoDaFusao(NUVENS_VOLUME_FRAG, 'entra', false));
    expect(deVolta(frags.atmosfera).startsWith(CASCA_DE_HOJE)).toBe(true);
  });

  it.each(Object.entries(frags))('%s: as funções antigas só com o nome …DeHoje e sem chamada; as constantes de hoje uma vez; as leituras da fonte', (_, f) => {
    expect(vezes(f, 'transmitanciaDoSolDeHoje')).toBe(1);
    expect(vezes(f, 'arAtePontoDeHoje')).toBe(1);
    // a transmitância normalizada pelo zênite saiu da tabela: ninguém mais a chama
    expect(vezes(f, 'transmitanciaDoSol(')).toBe(0);
    expect(vezes(f, 'vec3 arAtePonto(vec3 camera, vec3 ponto, float raioDoFim, vec3 solLocal, out vec3 vista)')).toBe(1);
    for (const c of ['const float RAIO_DO_AR_KM', 'const float ALTURA_DE_ESCALA_KM', 'const vec3 ESTICA', 'const float TOPO_DO_AR =',
      'const vec3 TAU_RAYLEIGH', 'const vec3 TAU_AEROSSOL', 'float massaDeArDeChapman(']) expect(vezes(f, c)).toBe(1);
    expect(f).toContain('GetSkyRadianceToPoint(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,');
    expect(f).toContain('#define PI PI_daFonte');
    expect(f).toContain('#undef Length');
  });

  it.each(Object.entries(frags))('%s: a luz do chão pela tabela (P2c) só na superfície e no ladrilho', (nome, f) => {
    const doChao = nome in ALTURA_DO_CHAO;
    expect(vezes(f, 'vec3 arDoSol = solDiretoNoChao(')).toBe(doChao ? 1 : 0);
    expect(vezes(f, 'solSemAr * ceuNoChao(')).toBe(doChao ? 1 : 0);
    if (doChao) {
      expect(f).toContain(`ceuNoChao(${ALTURA_DO_CHAO[nome]}, ndotlGeo)`);
      expect(f).not.toContain('fracaoDoCeu(ndotlGeo)');
      // o ar fica fora da tradução de tela: `luzDoGlobo` só vê a geometria do Sol
      expect(vezes(f, 'arDoSol * (luzDoGlobo(vec3(ndotl) * solSemAr, lanterna) - escuro)')).toBe(1);
      expect(f).not.toContain('luzDoGlobo(vec3(ndotl) * luzSol');
    }
    expect(f).toContain('GetTransmittanceToSun(ATMOSPHERE, uTransmitanciaDoAr, raioDoChaoNaFonte(alturaKm)');
    expect(f).toContain('max(GetIrradiance(ATMOSPHERE, uIrradianciaDoAr, raioDoChaoNaFonte(alturaKm)');
  });

  it('as duas nuvens recebem o Sol direto absoluto e o céu da tabela (P3a), sem o corte do horizonte de hoje', () => {
    expect(vezes(frags.nuvens, 'solDiretoNoChao(topoKm, ndotl)')).toBe(1);
    expect(vezes(frags.nuvens, 'ceuNoChao(topoKm, ndotl)')).toBe(1);
    expect(frags.nuvens).not.toContain('solAcimaDoHorizonte');
    expect(vezes(frags.volume, 'solDiretoNoChao(alturaKm, ndotl)')).toBe(1);
    expect(vezes(frags.volume, 'ceuNoChao(alturaKm, ndotl)')).toBe(1);
    expect(frags.volume).toContain('vec3 cor = corSimples + corMultipla + corCeu;');
    expect(frags.volume).not.toContain('topoOpticoKm');
    expect(frags.volume).not.toContain('corPiso');
    expect(frags.nuvens).not.toContain('vec3(0.03)');
    expect(frags.nuvens).not.toContain('vec3 dia = max(');
  });

  it('a casca lê GetSkyRadiance num main novo sobre o mesmo cabeçalho, com o ganho de hoje', () => {
    expect(frags.atmosfera).toContain('GetSkyRadiance(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,');
    expect(frags.atmosfera).toContain('float opaco = clamp(1.0 - (vista.r + vista.g + vista.b) / 3.0, 0.0, 1.0);');
    expect(frags.atmosfera).toContain('gl_FragColor = vec4(ar * uLuzGanho, opaco);');
    expect(vezes(frags.atmosfera, 'void main()')).toBe(1);
  });

  it('o raio preso no chão + 1 m e a saída presa em zero estão no texto', () => {
    expect(bloco).toContain('clamp(r, CHAO_DA_FONTE_KM + 0.001, TOPO_DA_FONTE_KM - 0.001)');
    expect(bloco).toContain('clamp(CHAO_DA_FONTE_KM + alturaKm, CHAO_DA_FONTE_KM + 0.001, TOPO_DA_FONTE_KM)');
    expect(vezes(bloco, 'return max(luz * sombra, vec3(0.0));')).toBe(2);
    expect(bloco).toContain('#define COMBINED_SCATTERING_TEXTURES');
    expect(bloco).toContain('#define FASE_HG');
    expect(bloco).not.toContain('#version');
    expect(bloco).not.toContain('precision');
  });
});

const PUBLICADO = fileURLToPath(new URL('../../../../public/data/atlas/ar-da-terra.bin', import.meta.url));

describe('o arquivo publicado das tabelas do ar', () => {
  it.skipIf(!existsSync(PUBLICADO))('tem no cabeçalho a chave de hoje (pedido, branco e shaders do pré-cálculo)', () => {
    const bin = readFileSync(PUBLICADO);
    const chave = chaveDoPacote(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
    expect(chave, 'as tabelas publicadas são de outro pedido ou de outros shaders: rode npm run data:ar-tabelado').toBe(chaveDoArDaTerra());
  });
});
