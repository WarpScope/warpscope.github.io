// A MONTAGEM DO FILME GALÁCTICO — do Sol a Órion, o mergulho no centro, a
// Via Láctea vista de fora e a volta para casa. Saiu de `journey.ts` na
// etapa A da reescrita (18/12/2026), sem mudar um número, para o molde do
// solar e do estelar: um roteiro JSON por ato em `roteiros/galactico/`, os
// pontos e números nomeados de cada ato em `atos/`, e aqui eles se reúnem.
//
// O CÉU anda pelo `relogioDosPlanos` até `REVEAL_T` (o plano das estrelas S
// declara um ano por segundo) e ali SALTA para o dia da coda (ver `jdDoFilme`):
// um relógio por taxa não reproduz um degrau, então o degrau fica aqui.
import type * as THREE from 'three';
import { EPOCA_JD_TDB } from '../../../world/planetas/retrato2026';
import type { Shot } from '../../lerSequencia';
import { montarApoiosDoRoteiro } from '../../apoiosDoRoteiro';
import { montarAtos, relogioDosPlanos } from '../montagem';
import { PONTOS_DAS_JUNTAS } from './atos/juntas';
import { NUMEROS_ABERTURA, PONTOS_ABERTURA } from './atos/abertura';
import { PONTOS_CINTURAO } from './atos/cinturao';
import { PONTOS_ORION } from './atos/orion';
import { NUMEROS_MERGULHO, PONTOS_MERGULHO } from './atos/mergulho';
import { NUMEROS_CENTRO } from './atos/centro';
import { NUMEROS_REVELACAO, PONTOS_REVELACAO } from './atos/revelacao';
import { JD_DO_FILME_TDB, K_LUA_NO_TAKE, NUMEROS_VOLTA, PONTOS_VOLTA } from './atos/volta';
import abertura from '../../roteiros/galactico/abertura.json';
import cinturao from '../../roteiros/galactico/cinturao.json';
import orion from '../../roteiros/galactico/orion.json';
import mergulho from '../../roteiros/galactico/mergulho.json';
import centro from '../../roteiros/galactico/centro.json';
import revelacao from '../../roteiros/galactico/revelacao.json';
import volta from '../../roteiros/galactico/volta.json';

/** os roteiros, na ordem do filme */
const ROTEIROS: readonly unknown[] = [abertura, cinturao, orion, mergulho, centro, revelacao, volta];

/** os pontos nomeados de todos os atos, em pc */
const PONTOS: Readonly<Record<string, THREE.Vector3>> = {
  ...PONTOS_DAS_JUNTAS,
  ...PONTOS_ABERTURA,
  ...PONTOS_CINTURAO,
  ...PONTOS_ORION,
  ...PONTOS_MERGULHO,
  ...PONTOS_REVELACAO,
  ...PONTOS_VOLTA,
};

/** os números nomeados de todos os atos */
const NUMEROS: Readonly<Record<string, number>> = {
  ...NUMEROS_ABERTURA,
  ...NUMEROS_MERGULHO,
  ...NUMEROS_CENTRO,
  ...NUMEROS_REVELACAO,
  ...NUMEROS_VOLTA,
};

export interface FilmeGalacticoMontado {
  shots: Shot[];
  starts: number[];
  duracao: number;
  apoios: ReturnType<typeof montarApoiosDoRoteiro>;
  /** início do Ato IV — o botão "Ir à galáxia" salta para cá */
  revealT: number;
  /** a data do céu (JD TDB) em cada segundo do corte */
  jdDoFilme(t: number): number;
  planosPorAto: number[];
}

export function montarFilmeGalactico(roteiros: readonly unknown[] = ROTEIROS): FilmeGalacticoMontado {
  const m = montarAtos(roteiros, PONTOS, NUMEROS);
  /** Achado pelo NOME do plano (a fuga do estilingue), não por índice
   *  mágico nem pelo texto da legenda: a conta de planos muda com o corte,
   *  e a legenda o corte que toca apaga. */
  const iDoEstilingue = m.shots.findIndex((s) => s.nome === 'estilingue');
  if (iDoEstilingue < 0) throw new Error('filme galáctico: falta o plano "estilingue" (início do Ato IV)');
  const revealT = m.starts[iDoEstilingue];
  const relogio = relogioDosPlanos(m.shots, m.starts, EPOCA_JD_TDB);
  return {
    shots: m.shots,
    starts: m.starts,
    duracao: m.duracao,
    apoios: montarApoiosDoRoteiro(m.shots, m.starts),
    revealT,
    /**
     * O CALENDÁRIO DO FILME — que dia o céu mostra em cada segundo do
     * corte, e é o filme quem manda. Os atos partem do instante do retrato
     * (2026-01-01 00:00 UTC, a época em que os dez corpos estão congelados
     * quando não há rede); no plano das estrelas S o céu ANDA um ano por
     * segundo — um time-lapse que a legenda declara ("Cada segundo aqui é
     * um ano") — e fica 16 anos adiante no rasante. Em `REVEAL_T` ele salta
     * para as 16:00 UTC do dia do filme, o meio-dia solar a ~60°O que acende
     * as Américas para o pouso: o único trecho em que nada que dependa do
     * relógio está em quadro — a câmera sai do buraco negro, a 26.000
     * anos-luz de casa.
     *
     * Por que uma FUNÇÃO e não a linha solta que existia no tick: a linha
     * só corria a partir de `REVEAL_T`, então a data que o visitante
     * escolhera no Atlas atravessava o portal e ficava dentro do filme.
     * Medido em 21/08: viajar para 2035 no Atlas, Partir e arrastar a barra
     * para o Ato I dava planetas de 2035 no filme, com o relógio saltando
     * sozinho para 2026 quando a barra chegava à coda — dois calendários no
     * mesmo corte, nenhum declarado. Um relógio só, e no filme ele é este.
     * A porta `?jd=` manda no ATLAS (reaplicada ao entrar, `aplicarPortaJd`)
     * e NUNCA cala este relógio dentro do filme — conserto do item 108
     * (30/08): a guarda que a checava no tick foi removida com censo.
     */
    jdDoFilme: (t) => (t >= revealT ? JD_DO_FILME_TDB : relogio(t)),
    planosPorAto: m.planosPorAto,
  };
}

const FILME = montarFilmeGalactico();

/** os planos do galáctico e o início de cada um — o corte que `new Journey()` toca */
export const PLANOS_DO_GALACTICO: readonly Shot[] = FILME.shots;
export const INICIOS_DO_GALACTICO: readonly number[] = FILME.starts;
export const APOIOS_DO_FILME = FILME.apoios;

/**
 * OS INSTANTES DA CODA QUE OS JUÍZES PRECISAM, derivados da lista de
 * shots e não copiados dela. A coda tem QUATRO planos desde o dolly
 * zoom (item 108 v2): aproximação, take Lua→Terra, o recuo e a parada
 * final; o take é achado pelo nome, como o estilingue. Antes disso `voltaParaCasa.test.ts` escrevia `duration - 12`
 * à mão, e a conta envelheceu no primeiro plano que entrou.
 */
const I_DO_TAKE = FILME.shots.findIndex((s) => s.nome === 'take');
if (I_DO_TAKE < 0) throw new Error('filme galáctico: falta o plano "take" (Lua→Terra, na volta)');
/** quando o take Lua→Terra começa */
export const T_DO_TAKE = FILME.starts[I_DO_TAKE];
/** quando o raspão entrega o voo ao arco da volta */
export const T_DA_VOLTA = T_DO_TAKE + K_LUA_NO_TAKE * FILME.shots[I_DO_TAKE].dur;
/** quando o arco pousa e o dolly zoom começa a recuar */
export const T_DO_DOLLY = FILME.starts[I_DO_TAKE + 1];

/** Marcos nomeados do roteiro; mantém o arredondamento dos juízes existentes. */
export const CAPTURE_T = {
  edge: Math.round(APOIOS_DO_FILME.instanteDeQA('edge')),
  face: Math.round(APOIOS_DO_FILME.instanteDeQA('face')),
};
/** início do Ato IV — o botão "Ir à galáxia" salta para cá */
export const REVEAL_T = FILME.revealT;
/** a data do céu do galáctico em cada segundo do corte (ver `montarFilmeGalactico`) */
export const jdDoFilme = FILME.jdDoFilme;
