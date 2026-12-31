// ============================================================
// A CADEIA DA CARGA — os três assados pesados do init num lugar só, na
// ordem em que se alimentam: poeira → estrutura → população. É CPU
// PURA: nada aqui toca WebGL (os mapas voltam como RGBA cru, e quem
// tem GPU é quem os veste de textura), e é isso que deixa a MESMA
// função rodar dentro do worker (`cargaEmWorker`) e no fallback da
// thread (`assarCargaEmWorker`, director/carregamento.ts). A igualdade
// bit a bit entre os dois caminhos não é revisão: é construção.
//
// A ordem não é arranjo — é dependência. O bake da poeira entrega
// `density`/`coverage` (APOGEE) e a crista `arms`, que o campo acoplado
// consome em vez de recalcular; o campo acoplado entrega os quatro
// canais de resposta/suporte, que a população lê para semear os braços.
// ============================================================
import {
  bakeDustMap,
  DUST_MAP_SIZE,
  DUST_MAP_HALF_EXTENT,
} from '../cartography/dustMap';
import { bakeGalacticStructureMap } from '../cartography/structureMap';
import type { GalacticAssets } from '../cartography/galacticAssets';
import { buildGalaxy, medirCelulas, paraAPlaca, tauDasNuvensEmMeia } from './geradorDaGalaxia';
import type { MedidasDasCelulas } from './geradorDaGalaxia';
import { empacotarSorteio } from './galaxiaWebgpu/motor';
import type { SorteioEmpacotado } from './galaxiaWebgpu/motor';

/** as etapas do loader que a cadeia atravessa DEPOIS de começar */
export type EtapaDaCadeia = 'structure' | 'galaxy';

export interface EntradaDaCarga {
  /** a semente da galáxia — um número, um dono (README: mulberry32) */
  seed: number;
  /** os catálogos observacionais JÁ decididos pelo `?cart` da página:
   *  `null` é cena 100% procedural. O knob que decide alocação lê-se
   *  ANTES de quem aloca — aqui só chega a decisão tomada. */
  catalogos: GalacticAssets | null;
  populationScale: number;
  /** ?galaxia=particulas: as partículas carregam a galáxia inteira (ensaio);
   *  ausente = o buffer de sempre, bit a bit */
  soParticulas?: boolean;
  /** devolver também o τ⊥ das nuvens (`nuvens`): só a carga principal do
   *  modo só-partículas o pede — os sorteios extras não */
  nuvens?: boolean;
  /** o sorteio volta também no formato do motor WebGPU (`pacote`), empacotado
   *  aqui e não na thread (~0,7 s, 02/12/2026): a `principal` leva os
   *  indivíduos, cada `extra` só as populações contínuas */
  paraOMotor?: 'principal' | 'extra';
  /** só o motor quer este sorteio: `lugar` e `cor` vêm vazios — a thread não precisa deles */
  soOMotor?: boolean;
}

export interface CargaAssada {
  /** RGBA 512² do mapa de poeira (dustMap.ts descreve os canais) */
  poeira: Uint8Array;
  coberturaDaPoeira: number;
  /** RGBA 512² do campo acoplado (structureMap.ts descreve os canais) */
  estrutura: Uint8Array;
  coberturaDeGas: number;
  coberturaDeJovens: number;
  /** as partículas no formato da placa — o contrato de `ParticulasNaPlaca` */
  lugar: Float32Array;
  cor: Uint16Array;
  brightCount: number;
  /** o τ⊥ das nuvens de poeira em meia precisão (`tauDasNuvensEmMeia`), ou null */
  nuvens: Uint16Array | null;
  /** o sorteio no formato do motor (só com `paraOMotor`), ou null */
  pacote: SorteioEmpacotado | null;
  /** as medidas das células do nível de detalhe (só-partículas, com `lugar`),
   *  tiradas aqui para a `Galaxy` não varrer o buffer na thread; ou null */
  celulas: MedidasDasCelulas | null;
}

/**
 * `aoAvancar` recebe a etapa que VAI começar agora, e é esperado: no
 * worker ele só publica o rótulo (o await vira um microtask), e no
 * fallback inline ele é quem devolve o fôlego do `setTimeout(0)` que o
 * `stage()` do director dava entre um bloqueio e o seguinte — sem
 * worker a thread congela como sempre congelou, mas o rótulo pinta.
 */
export async function assarCarga(
  { seed, catalogos, populationScale, soParticulas, nuvens, paraOMotor, soOMotor }: EntradaDaCarga,
  aoAvancar: (etapa: EtapaDaCadeia) => void | Promise<void>
): Promise<CargaAssada> {
  const poeira = bakeDustMap(catalogos ? catalogos.dustDensity : null);
  await aoAvancar('structure');
  const estrutura = bakeGalacticStructureMap(
    catalogos,
    poeira.density,
    poeira.coverage,
    poeira.arms
  );
  await aoAvancar('galaxy');
  const populacao = buildGalaxy(
    seed,
    {
      gasResponse: estrutura.gasResponse,
      gasSupport: estrutura.gasSupport,
      youngResponse: estrutura.youngResponse,
      youngSupport: estrutura.youngSupport,
      size: DUST_MAP_SIZE,
      halfExtentPc: DUST_MAP_HALF_EXTENT,
    },
    populationScale,
    soParticulas
  );
  const celulas = soParticulas && !soOMotor ? medirCelulas(populacao.bright, populacao.brightCount) : null;
  return {
    poeira: poeira.pixels,
    coberturaDaPoeira: poeira.coverageFraction,
    estrutura: estrutura.pixels,
    coberturaDeGas: estrutura.gasCoverageFraction,
    coberturaDeJovens: estrutura.youngCoverageFraction,
    ...(soOMotor
      ? { lugar: new Float32Array(0), cor: new Uint16Array(0), brightCount: populacao.brightCount }
      : paraAPlaca(populacao)),
    nuvens: nuvens ? tauDasNuvensEmMeia() : null,
    celulas,
    pacote: paraOMotor
      ? empacotarSorteio(populacao.bright, populacao.brightCount, paraOMotor === 'principal')
      : null,
  };
}
