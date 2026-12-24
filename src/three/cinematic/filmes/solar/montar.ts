// A MONTAGEM DO FILME SOLAR (item 210) — os seis roteiros (o prólogo
// no Sol, o ato I dos mundos de pedra, os três atos de fora e o epílogo
// de volta à Terra; e, ao lado, o corte novo "O que a luz toca", `CORTE_LUZ`)
// lidos pelo MESMO leitor do filme galáctico, com os
// pontos e os números nomeados calculados a partir dos pinos (nada de
// coordenada copiada no JSON). A geometria de cada ato mora em `atos/` (um módulo
// por roteiro, mais `atos/geometria.ts` com o que é comum); aqui os
// pontos e números dos atos se reúnem. Devolve planos, inícios, duração,
// apoios, o calendário dos quatro relógios e o "cima"; quem registra o filme
// é o objeto `Filme` (o Journey daqui só serve para o motor olhar o caminho
// da câmera ao montar os apoios).
import * as THREE from 'three';
import type { Shot } from '../../lerSequencia';
import { avancoNoPlano, montarAtos } from '../montagem';
import { assuntoDasTabelas } from '../../assuntos';
import { glide } from '../../movimentos';
import { montarApoiosDoRoteiro } from '../../apoiosDoRoteiro';
import { Journey } from '../../journey';
import { GIGANTES } from '../../../world/corpos/gigante';
import { JD2_SOLAR_TDB, PINOS_SOLAR, RELOGIOS_SOLAR, type RelogioSolar } from './pinos';
import { CIMA_DA_ECLIPTICA, PONTOS_DOS_CORPOS, raioPc } from './atos/geometria';
import { NUMEROS_PROLOGO, PONTOS_PROLOGO } from './atos/prologo';
import { NUMEROS_CASA, PONTOS_CASA } from './atos/casa';
import { NUMEROS_JUPITER, PONTOS_JUPITER } from './atos/jupiter';
import { NUMEROS_SATURNO, PONTOS_SATURNO } from './atos/saturno';
import { NUMEROS_AFASTAMENTO, PONTOS_AFASTAMENTO } from './atos/afastamento';
import { NUMEROS_EPILOGO, PONTOS_EPILOGO } from './atos/epilogo';
import { NUMEROS_LUZ_ABERTURA, PONTOS_LUZ_ABERTURA } from './atos/luzAbertura';
import { NUMEROS_LUZ_FONTE, PONTOS_LUZ_FONTE } from './atos/luzFonte';
import { NUMEROS_LUZ_PERTO, PONTOS_LUZ_PERTO } from './atos/luzPerto';
import { NUMEROS_LUZ_TOCA, PONTOS_LUZ_TOCA } from './atos/luzToca';
import { NUMEROS_LUZ_VIRADA, PONTOS_LUZ_VIRADA } from './atos/luzVirada';
import { NUMEROS_LUZ_SATURNO, PONTOS_LUZ_SATURNO, cameraNaDataDasPedras, chegaNaDataDoAto, semLegendaDeOutraTaxa } from './atos/luzSaturno';
import { NUMEROS_LUZ_LONGE, PONTOS_LUZ_LONGE } from './atos/luzLonge';
import { NUMEROS_LUZ_AMANHECER, PONTOS_LUZ_AMANHECER } from './atos/luzAmanhecer';
import prologo from '../../roteiros/solar/prologo.json';
import casa from '../../roteiros/solar/casa.json';
import jupiter from '../../roteiros/solar/jupiter.json';
import saturno from '../../roteiros/solar/saturno.json';
import afastamento from '../../roteiros/solar/afastamento.json';
import epilogo from '../../roteiros/solar/epilogo.json';
import luzAbertura from '../../roteiros/solar/luz-abertura.json';
import luzFonte from '../../roteiros/solar/luz-fonte.json';
import luzPerto from '../../roteiros/solar/luz-perto.json';
import luzToca from '../../roteiros/solar/luz-toca.json';
import luzVirada from '../../roteiros/solar/luz-virada.json';
import luzSaturno from '../../roteiros/solar/luz-saturno.json';
import luzLonge from '../../roteiros/solar/luz-longe.json';
import luzAmanhecer from '../../roteiros/solar/luz-amanhecer.json';

export { raioPc };
export { RAIO_DOS_ANEIS, RAIO_DO_CRUZAMENTO } from './atos/saturno';

/** os pontos nomeados dos roteiros dos dois cortes, em pc */
const PONTOS: Readonly<Record<string, THREE.Vector3>> = {
  ...PONTOS_DOS_CORPOS, ...PONTOS_PROLOGO, ...PONTOS_CASA, ...PONTOS_JUPITER,
  ...PONTOS_SATURNO, ...PONTOS_AFASTAMENTO, ...PONTOS_EPILOGO, ...PONTOS_LUZ_ABERTURA, ...PONTOS_LUZ_FONTE,
  ...PONTOS_LUZ_PERTO, ...PONTOS_LUZ_TOCA, ...PONTOS_LUZ_VIRADA, ...PONTOS_LUZ_SATURNO, ...PONTOS_LUZ_LONGE,
  ...PONTOS_LUZ_AMANHECER,
};

/** os números nomeados: distâncias em pc; o rolamento em radianos; a lente do epílogo em graus */
const NUMEROS: Readonly<Record<string, number>> = {
  ...NUMEROS_PROLOGO, ...NUMEROS_CASA, ...NUMEROS_JUPITER, ...NUMEROS_SATURNO, ...NUMEROS_AFASTAMENTO,
  ...NUMEROS_EPILOGO, ...NUMEROS_LUZ_ABERTURA, ...NUMEROS_LUZ_FONTE, ...NUMEROS_LUZ_PERTO,
  ...NUMEROS_LUZ_TOCA, ...NUMEROS_LUZ_VIRADA, ...NUMEROS_LUZ_SATURNO, ...NUMEROS_LUZ_LONGE,
  ...NUMEROS_LUZ_AMANHECER,
};

export interface FilmeSolarMontado {
  shots: Shot[];
  starts: number[];
  duracao: number;
  apoios: ReturnType<typeof montarApoiosDoRoteiro>;
  pinos: typeof PINOS_SOLAR;
  /** o instante dos atos de fora (JD2), de que o filme é retrato */
  jd: number;
  /** as trocas de um relógio ao outro, na ordem do corte: onde começam e
   *  quanto duram, em segundos do corte, e de que relógio a que relógio
   *  (duração 0: um degrau, num corte) */
  trocas: { t: number; duracao: number; de: RelogioSolar; para: RelogioSolar }[];
  /** a data do céu (JD TDB) em cada segundo do corte */
  jdDoFilme(t: number): number;
  /** o "cima" da câmera: o polo norte da eclíptica na cena (equatorial J2000) */
  cima: THREE.Vector3;
  /** quantos planos cada roteiro (ato) deu, na ordem prólogo → epílogo */
  planosPorAto: number[];
}

/** quanto dura cada rampa de um relógio ao outro, em segundos */
const DURACAO_DA_TROCA = 1.5;

/** a troca PARA cada relógio: onde começa, em segundos do início do
 *  roteiro em que ele volta a valer (negativo: antes do corte), e quanto
 *  dura — 0 é um degrau, e só cabe no começo de um roteiro que abre num
 *  corte — ver `trocas` */
type TrocaPara = Readonly<Partial<Record<RelogioSolar, { inicio: number; duracao: number }>>>;

/** O QUE VARIA ENTRE OS CORTES do filme solar: os roteiros, na ordem, o
 *  relógio de cada um e onde cai a troca para cada relógio. Pinos, tabelas
 *  de pontos e números e os quatro relógios são os mesmos. */
export interface CorteSolar {
  roteiros: readonly unknown[];
  relogioDoAto: readonly RelogioSolar[];
  trocaPara: TrocaPara;
}

/** o filme de hoje: os seis roteiros, do prólogo ao epílogo */
export const CORTE_DE_HOJE: CorteSolar = {
  roteiros: [prologo, casa, jupiter, saturno, afastamento, epilogo],
  relogioDoAto: ['a', 'a', 'jupiter', 'fora', 'escuro', 'a'],
  trocaPara: {
    jupiter: { inicio: -DURACAO_DA_TROCA, duracao: DURACAO_DA_TROCA },
    fora: { inicio: 1, duracao: DURACAO_DA_TROCA },
    escuro: { inicio: 4.5, duracao: DURACAO_DA_TROCA },
    a: { inicio: 0, duracao: 0 },
  },
};

/** "O que a luz toca" (19/12/2026, em montagem; só por `?filme=luz`): todo
 *  ato abre num corte, então toda troca de relógio é um degrau no corte */
export const CORTE_LUZ: CorteSolar = {
  roteiros: [luzAbertura, luzFonte, luzPerto, luzToca, luzVirada, semLegendaDeOutraTaxa(luzSaturno), luzLonge, luzAmanhecer],
  relogioDoAto: ['a', 'a', 'a', 'luzJupiter', 'jupiter', 'fora', 'escuro', 'a'],
  trocaPara: {
    a: { inicio: 0, duracao: 0 },
    jupiter: { inicio: 0, duracao: 0 },
    fora: { inicio: 0, duracao: 0 },
    escuro: { inicio: 0, duracao: 0 },
    luzJupiter: { inicio: 0, duracao: 0 },
  },
};

/**
 * O QUE UM PLANO DO FILME SOLAR PODE NOMEAR: o que as tabelas dos assuntos
 * conhecem. Ele não fixa estrela do catálogo (essa chega depois da
 * montagem, e é por isso que o galáctico fica sem filtro), então nome que
 * as tabelas não acham é nome que sumiria calado — como "ceres" sumiu até
 * 19/11/2026 — e a montagem o recusa.
 */
const conheceAssunto = (nome: string): boolean => assuntoDasTabelas(nome) !== null;

export function montarFilmeSolar(
  roteiros: readonly unknown[] = CORTE_DE_HOJE.roteiros,
  { relogioDoAto, trocaPara }: Omit<CorteSolar, 'roteiros'> = CORTE_DE_HOJE
): FilmeSolarMontado {
  const { shots, starts, duracao, inicioDoAto, planosPorAto } = montarAtos(
    roteiros, PONTOS, NUMEROS, conheceAssunto
  );
  /**
   * AS TROCAS DE RELÓGIO, em segundos do corte: cada roteiro corre no
   * relógio do seu ato, e onde o relógio muda o céu passa de um ao outro
   * numa RAMPA (`glide`, a de todo gesto do filme) de `DURACAO_DA_TROCA`
   * segundos, fora do quadro dos corpos que mudam — ou, num corte, num
   * DEGRAU (duração 0) no instante dele.
   *
   * JD_A → JD_J acaba onde a travessia para Júpiter começa. Entre os dois
   * céus há nove dias e meio e Júpiter anda 0,072 UA: visto da saída de
   * Ceres (5,5 UA) são 0,62° — num degrau, um pulo de ~7 px do ponto que a câmera
   * mira; e dentro da travessia, que em 1 s já está a 2 UA de Júpiter,
   * seriam vários graus. Na rampa, nos últimos segundos da passagem por
   * Ceres, quando o olhar já virou para Júpiter, ele escorrega a ~0,02°
   * por quadro de 1/30 s, e a travessia começa inteira em JD_J, com
   * Júpiter no pino. Terra e Lua, que giram nove vezes e meia na rampa, estão a
   * 2,7 UA — pontos, a 47° ou mais da visada (montar.test.ts confere).
   *
   * JD_J → JD2 (5 h 52 min: Júpiter gira 213°, Io anda 50° na órbita)
   * cai DENTRO da chegada a Saturno, 1 s depois do corte: a câmera sai do
   * fim do arco a ~2 UA/s (o ritmo `settle`) e em 1/30 s já deixou
   * Júpiter e as galileanas para trás; a 1 s eles estão a 177° da
   * visada, e o folgado sobra para o ato II mudar de duração ou de fim
   * (atos/jupiter.test.ts confere, a cada 1/30 s da rampa, que estão a
   * mais de meio quadro mais 10° da visada). Mais cedo é melhor que mais
   * tarde: a 2,5 s Saturno, que a câmera mira, ainda é um ponto.
   *
   * JD2 → JD_E (7 h para trás: Saturno gira 237°, Encélado anda 77° na
   * órbita) começa no fim da saída de Saturno, 4,5 s depois do começo
   * dela, e acaba no meio da chegada a Urano: a câmera já deu a volta
   * por fora do planeta e olha Urano, ainda um ponto,
   * com Saturno e as luas atrás dela (atos/afastamento.test.ts confere, a
   * cada 1/30 s da rampa, que estão a mais de meio quadro mais 10° da
   * visada).
   *
   * JD_E → JD_A (de volta ao céu do ato I, nove dias e meio adiante) é um
   * DEGRAU, no corte do retrato de família para a Terra: a câmera salta
   * 40 UA e nada do quadro atravessa o corte; do primeiro instante do
   * epílogo em diante o céu é o de JD_A, o da Terra no pino.
   */
  // quem a câmera acompanha (`acompanha`) tem pino e é gigante: o motor só
  // sabe pôr no lugar, pela mesma conta, o centro de um gigante
  for (const s of shots) {
    if (s.acompanha === undefined) continue;
    if (!GIGANTES.some((g) => g.id === s.acompanha) || !PINOS_SOLAR.has(s.acompanha)) {
      throw new Error(`filme solar: o plano “${s.nome}” acompanha “${s.acompanha}”, e só se acompanha gigante com pino`);
    }
  }
  // ensaio da cópia (21/12): a câmera da descida e a do gelo andam pela data arredondada das pedras (o ato V é o
  // relógio `fora`); a descida conta para trás e chega na data do ato, onde o gelo começa
  for (const s of shots) cameraNaDataDasPedras(s, RELOGIOS_SOLAR.fora);
  const chegaNoFim = shots.map(chegaNaDataDoAto);
  const camera = new Journey(shots, starts);
  const trocas: FilmeSolarMontado['trocas'] = [];
  for (let n = 1; n < inicioDoAto.length; n++) {
    const de = relogioDoAto[n - 1];
    const para = relogioDoAto[n];
    if (de === para) continue;
    const troca = trocaPara[para];
    if (troca === undefined) throw new Error(`filme solar: sem lugar para a troca de ${de} a ${para}`);
    trocas.push({ t: inicioDoAto[n] + troca.inicio, duracao: troca.duracao, de, para });
  }
  const dataDoAto = (t: number) => {
    let jd = RELOGIOS_SOLAR[relogioDoAto[0]];
    // `<` e não `<=`: no começo de uma rampa o glide dá 0 e o céu é o de
    // antes do mesmo jeito; no degrau, o instante do corte já é o novo
    for (const troca of trocas) {
      if (t < troca.t) return jd;
      const para = RELOGIOS_SOLAR[troca.para];
      if (t < troca.t + troca.duracao) return jd + (para - jd) * glide((t - troca.t) / troca.duracao);
      jd = para;
    }
    return jd;
  };
  return {
    shots,
    starts,
    duracao,
    // o motor olha o caminho da câmera e os pinos e decide sozinho quando segurar
    // cada corpo (`PalcoDoRoteiro`); o Sol não é corpo do palco, tem o motor dele
    apoios: montarApoiosDoRoteiro(shots, starts, {
      duracao,
      camera: (t) => camera.at(t),
      corpos: [...PINOS_SOLAR]
        .filter(([id]) => id !== 'sun')
        .map(([id, centro]) => [id, centro, raioPc(id)] as const),
    }),
    pinos: PINOS_SOLAR,
    jd: JD2_SOLAR_TDB,
    trocas,
    // a data do ato mais o que o plano em curso anda (`diasPorSegundo`), só
    // dentro dele: no corte seguinte o céu volta à data do ato
    jdDoFilme: (t) => {
      const { i } = camera.shotAt(t);
      return dataDoAto(t) + avancoNoPlano(shots[i], starts[i], t, chegaNoFim[i]);
    },
    // a mesma rotação da cadeia dos pinos, aplicada ao polo da eclíptica
    cima: CIMA_DA_ECLIPTICA.clone(),
    planosPorAto,
  };
}
