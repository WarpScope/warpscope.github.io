import { describe, expect, it } from 'vitest';
import { pedidoDoArDaTerra } from '../../../lib/atlas/arTabelado';
import { ATMOSFERA_CABECALHO, GLSL_AR_NO_CAMINHO, GLSL_TRANSMITANCIA_DO_SOL } from '../../shaders/terra/arShaders';
import { LADRILHO_FRAG } from '../../shaders/terra/ladrilhoShaders';
import { NUVENS_PROFUNDIDADE_FRAG, NUVENS_VOLUME_FRAG } from '../../shaders/terra/nuvensShaders';
import { TERRA_PROFUNDIDADE_FRAG } from '../../shaders/terra/superficieShaders';
import { blocoDoArTabelado, fragsDoArTabelado } from './arTabeladoDaTerra';

const p = pedidoDoArDaTerra();
const frags = fragsDoArTabelado(p);
const bloco = blocoDoArTabelado(p);
const vezes = (txt: string, s: string) => txt.split(s).length - 1;
const deVolta = (txt: string) =>
  txt.replace(bloco, '').replace(/transmitanciaDoSolDeHoje/g, 'transmitanciaDoSol').replace(/arAtePontoDeHoje/g, 'arAtePonto');
const CASCA_DE_HOJE = ATMOSFERA_CABECALHO + GLSL_TRANSMITANCIA_DO_SOL + GLSL_AR_NO_CAMINHO;

describe('o ar tabelado na Terra funda (AR 6, P2b)', () => {
  it('tirado o bloco e desfeitos os renomes, cada variante volta ao texto de hoje (os pontos de chamada são os mesmos)', () => {
    expect(deVolta(frags.superficie)).toBe(TERRA_PROFUNDIDADE_FRAG);
    expect(deVolta(frags.ladrilho)).toBe(LADRILHO_FRAG);
    expect(deVolta(frags.nuvens)).toBe(NUVENS_PROFUNDIDADE_FRAG);
    expect(deVolta(frags.volume)).toBe(NUVENS_VOLUME_FRAG);
    expect(deVolta(frags.atmosfera).startsWith(CASCA_DE_HOJE)).toBe(true);
  });

  it.each(Object.entries(frags))('%s: as funções antigas só com o nome …DeHoje e sem chamada; as constantes de hoje uma vez; as leituras da fonte', (_, f) => {
    expect(vezes(f, 'transmitanciaDoSolDeHoje')).toBe(1);
    expect(vezes(f, 'arAtePontoDeHoje')).toBe(1);
    expect(vezes(f, 'vec3 transmitanciaDoSol(float alturaKm, float cosZenite)')).toBe(1);
    expect(vezes(f, 'vec3 arAtePonto(vec3 camera, vec3 ponto, float raioDoFim, vec3 solLocal, out vec3 vista)')).toBe(1);
    for (const c of ['const float RAIO_DO_AR_KM', 'const float ALTURA_DE_ESCALA_KM', 'const vec3 ESTICA', 'const float TOPO_DO_AR =',
      'const vec3 TAU_RAYLEIGH', 'const vec3 TAU_AEROSSOL', 'float massaDeArDeChapman(']) expect(vezes(f, c)).toBe(1);
    expect(f).toContain('GetSkyRadianceToPoint(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,');
    expect(f).toContain('GetTransmittanceToTopAtmosphereBoundary(ATMOSPHERE, uTransmitanciaDoAr, r,');
    expect(f).toContain('#define PI PI_daFonte');
    expect(f).toContain('#undef Length');
  });

  it('a casca lê GetSkyRadiance num main novo sobre o mesmo cabeçalho, com o ganho de hoje', () => {
    expect(frags.atmosfera).toContain('GetSkyRadiance(ATMOSPHERE, uTransmitanciaDoAr, uEspalhamentoDoAr, uEspalhamentoDoAr,');
    expect(frags.atmosfera).toContain('gl_FragColor = vec4(ar * uLuzGanho, 1.0);');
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
