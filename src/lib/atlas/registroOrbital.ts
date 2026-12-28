// ============================================================
// Registro orbital — que modelo responde por cada corpo, em que
// janela, com que acurácia MEDIDA. Dado + renasce (doutrina de travessia, docs/NORTE.md):
// as constantes de acurácia e as janelas migram verbatim do doador
// (atlas-orbital/src/lib/orbital/registry.ts:37-125, VALIDITY_RANGES);
// a ESTRUTURA renasce, porque a máquina de providers/fallback do
// doador morreu na travessia (ver adaptação 2 abaixo).
//
// ADAPTAÇÃO 5 (2026-08-22): A REDAÇÃO DAS NOTAS FALA PORTUGUÊS. Enquanto
// `notaDeValidade` não tinha leitor na tela, o inglês do doador era só
// procedência guardada; desde a ficha do objeto (item 74) ela é IMPRESSA
// inteira, ao lado do editorial em pt-BR. O que mudou foi a frase; os
// NÚMEROS — 3.6°, 5.2°, as janelas — seguem verbatim, ponto decimal
// incluído, porque são a medição e não a redação.
//
// CONSTANTES MEDIDAS HERDADAS (não recalibrar sem fixture novo):
//   - VSOP87D: nível de arcsec em −2000..6000; Pluto-Meeus 1885..2099;
//     ELP/MPP02-trunc −3000..3000.
//   - Satélites 2020–2030 (época 2025-01-01 ±5 anos): piores resíduos
//     por família medidos DOS DOIS LADOS da época — Phobos 3,6°,
//     Europa 1,6°, Mimas 5,2°, Miranda 1,3°; Triton 0,16° e Charon
//     0,01° são unilaterais (sem fixture pré-época). Só 4 das 18
//     mean motions são publicadas (pub: Phobos, Mimas, Tethys, Io);
//     as outras 14 foram ajustadas in-sample — as notas dizem isso.
//
// MEDIDOS NESTA CASA (27/12/2026): `LIMITES_MEDIDOS`, abaixo — as pequenas de
// Saturno, Febe, Hipérion, os asteroides e os transnetunianos contra o JPL
// Horizons.
//
// ADAPTAÇÕES DECLARADAS:
//   1. Janela de TABELA da casa: os planetas, Plutão e a Lua não rodam
//      mais a teoria ao vivo — leem a tabela Hermite de
//      public/data/atlas/efemerides.bin, amostrada em 1950–2050
//      (JANELA_TABELA). A janela da TEORIA (campo `janelaTeoria`) fica
//      registrada porque é ela que regenera a tabela quando a Decisão 2
//      do plano fixar o orçamento de payload. A nota de validade das
//      tabelas soma o erro de interpolação MEDIDO do manifest
//      (erroMedidoAu) — quem compõe é notaDeValidade em efemerides.ts,
//      que tem o manifest em mãos.
//   2. A dualidade provider-analítico vs fallback-Kepler do doador
//      COLAPSOU para os satélites/asteroides: aqui `fonte: 'kepler'`
//      significa posicaoKepler SEMPRE, dentro ou fora da janela — os
//      dois lados do doador eram a MESMA matemática (setup.ts:29-69 de
//      lá; Miranda deitada 104,6° morreu por construção). A janela
//      passou a ser só honestidade: dentro cita a acurácia medida,
//      fora avisa extrapolação.
//   3. `centro` deriva dos blocos de elementosOrbitais.ts (parent) —
//      uma fonte de verdade; ninguém copia parent para cá à mão.
//   4. hygiea entrou na família AsteroidOsculating na Onda 2 (o doador
//      a deixava no Kepler de catálogo); mesma janela e nota da
//      família, pipeline derive-elements-from-fixtures idêntica.
// ============================================================

import {
  ASTEROIDS,
  CATALOG_MOONS,
  CATALOG_TNOS,
  SATELLITES,
} from './elementosOrbitais';
import type { TextoBilingue } from '../../three/world/corpos/texturas';

export interface JanelaAnos {
  anoInicio: number;
  anoFim: number;
}

export interface RegistroCorpo {
  /** Nome do modelo, herdado do doador (o rótulo que a UI mostraria). */
  modelo: string;
  /** 'tabela' = efemerides.bin (Hermite); 'kepler' = posicaoKepler. */
  fonte: 'tabela' | 'kepler';
  /** Id do corpo pai (centro do vetor posição). */
  centro: string;
  /**
   * Janela de validade em anos civis, inclusiva. Ausente = a fase da órbita
   * é NOMINAL: o desenho mostra a órbita e não prevê onde o corpo está.
   */
  janela?: JanelaAnos;
  /** Para fonte 'tabela': a janela da TEORIA que gerou a tabela. */
  janelaTeoria?: JanelaAnos;
  /**
   * Nota de acurácia MEDIDA, bilíngue na fonte (pt-BR e inglês, item 130).
   *
   * O NÚMERO É VERBATIM do doador e não se toca: `3.6°`, `5.2°`,
   * `1885-2099` são a MEDIÇÃO, e reescrevê-los (nem que fosse só a vírgula
   * decimal) seria mexer no dado para arrumar a redação. A PROSA em volta
   * deles passou para pt-BR em 22/08, quando a ficha do objeto começou a
   * imprimir esta nota inteira na tela ao lado do editorial traduzido — meia
   * língua num painel só era a coisa que o item 74 existe para não fazer.
   * `ficha.ts` escolhe a língua de agora com `noIdioma`.
   */
  nota: TextoBilingue;
}

/** Adaptação 1: janela amostrada em efemerides.bin (regenerável). */
export const JANELA_TABELA: JanelaAnos = { anoInicio: 1950, anoFim: 2050 };

// Notas por família — a medição do doador, a redação em pt-BR (22/08).
// O PREFIXO REPETIDO das seis famílias de satélite e dos asteroides sai de
// uma constante só: ele é a mesma frase seis vezes, e seis cópias de uma
// frase é como um número acaba divergindo de si mesmo.
const KEPLER_2025: TextoBilingue = {
  pt: 'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01',
  en: 'two-body Kepler from the osculating elements of 2025-01-01',
};
const RESSONANTE: TextoBilingue = {
  pt: 'taxa publicada; lua ressonante de período curto não se sustenta em dois corpos por ±1 ano',
  en: 'published rate; a short-period resonant moon does not hold up in two-body motion over ±1 year',
};
const SEM_VALIDACAO: TextoBilingue = {
  pt: 'sem validação fora dessa faixa',
  en: 'no validation outside this range',
};
const NOTA_VSOP87: TextoBilingue = {
  pt: 'série VSOP87D truncada, nível de arcsegundo entre 2000 a.C. e 6000 d.C.',
  en: 'truncated VSOP87D series, arcsecond level between 2000 BC and 6000 AD',
};
const NOTA_PLUTO: TextoBilingue = {
  pt: 'teoria de Plutão do Meeus (cap. 37), válida de 1885 a 2099',
  en: "Meeus's Pluto theory (ch. 37), valid from 1885 to 2099",
};
const NOTA_ELP: TextoBilingue = {
  pt: 'ELP/MPP02 truncada (nível de poucos arcsegundos ao longo de milênios)',
  en: 'truncated ELP/MPP02 (a few arcseconds over millennia)',
};
const NOTA_MARTIAN: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 3.6° em ±1 ano da época, medido dos DOIS lados (Fobos, ${RESSONANTE.pt}), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 3.6° within ±1 year of the epoch, measured on BOTH sides (Phobos, ${RESSONANTE.en}), ${SEM_VALIDACAO.en}`,
};
const NOTA_GALILEAN: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 1.6° em ±1 ano da época, medido dos DOIS lados (Europa), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 1.6° within ±1 year of the epoch, measured on BOTH sides (Europa), ${SEM_VALIDACAO.en}`,
};
const NOTA_SATURNIAN: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 5.2° em ±1 ano da época, medido dos DOIS lados (Mimas, ${RESSONANTE.pt}), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 5.2° within ±1 year of the epoch, measured on BOTH sides (Mimas, ${RESSONANTE.en}), ${SEM_VALIDACAO.en}`,
};
const NOTA_URANIAN: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 1.3° em ±1 ano da época, medido dos DOIS lados (Miranda), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 1.3° within ±1 year of the epoch, measured on BOTH sides (Miranda), ${SEM_VALIDACAO.en}`,
};
const NOTA_NEPTUNIAN: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 0.16° em +1 ano da época (um lado só — não há fixture antes da época), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 0.16° at +1 year from the epoch (one side only — there is no fixture before the epoch), ${SEM_VALIDACAO.en}`,
};
const NOTA_PLUTOSAT: TextoBilingue = {
  pt: `${KEPLER_2025.pt}; pior caso 0.01° em +1 ano da época (um lado só — não há fixture antes da época), ${SEM_VALIDACAO.pt}`,
  en: `${KEPLER_2025.en}; worst case 0.01° at +1 year from the epoch (one side only — there is no fixture before the epoch), ${SEM_VALIDACAO.en}`,
};

// Janelas por família, verbatim do doador.
const JANELA_SATELITES: JanelaAnos = { anoInicio: 2020, anoFim: 2030 };
const JANELA_ASTEROIDES: JanelaAnos = { anoInicio: 2000, anoFim: 2050 };
/** Casa: os transnetunianos, medidos na janela inteira da tabela. */
const JANELA_TRANSNETUNIANOS: JanelaAnos = JANELA_TABELA;
const JANELA_VSOP: JanelaAnos = { anoInicio: -2000, anoFim: 6000 };
const JANELA_PLUTO_MEEUS: JanelaAnos = { anoInicio: 1885, anoFim: 2099 };
const JANELA_ELP: JanelaAnos = { anoInicio: -3000, anoFim: 3000 };

// Família de cada satélite analítico deriva do pai (a relação é 1:1 no
// nosso catálogo: todo satélite analítico de um mesmo primário pertence
// à mesma família do doador).
const FAMILIA_POR_PAI: Record<string, { modelo: string; nota: TextoBilingue }> = {
  mars: { modelo: 'MartianSatOsculating2Body', nota: NOTA_MARTIAN },
  jupiter: { modelo: 'GalileanOsculating2Body', nota: NOTA_GALILEAN },
  saturn: { modelo: 'SaturnianOsculating2Body', nota: NOTA_SATURNIAN },
  uranus: { modelo: 'UranianOsculating2Body', nota: NOTA_URANIAN },
  neptune: { modelo: 'NeptunianOsculating2Body', nota: NOTA_NEPTUNIAN },
  pluto: { modelo: 'PlutoSatOsculating2Body', nota: NOTA_PLUTOSAT },
};

/**
 * A MAIOR DIFERENÇA MEDIDA entre `posicaoKepler` e o JPL Horizons na janela do
 * corpo, arredondada para cima: a direção vista do corpo central (graus) e a
 * distância a ele (%). É a fonte única das notas da ficha; `kepler.test.ts`
 * a cobra contra a série do Horizons. Nas quatro internas o próprio JPL
 * extrapola a Cassini de 2018 em diante: o acordo é com a efeméride dele, não
 * com uma observação.
 */
export const LIMITES_MEDIDOS: Record<string, { graus: number; distanciaPct: number; janela: JanelaAnos }> = {
  ceres: { graus: 1.4, distanciaPct: 0.6, janela: JANELA_ASTEROIDES },
  pallas: { graus: 4, distanciaPct: 1.3, janela: JANELA_ASTEROIDES },
  vesta: { graus: 1.9, distanciaPct: 0.5, janela: JANELA_ASTEROIDES },
  // Hígia é a mais próxima de Júpiter das quatro, e a elipse fixa a perde antes
  hygiea: { graus: 12.3, distanciaPct: 3.8, janela: JANELA_ASTEROIDES },
  pan: { graus: 0.01, distanciaPct: 0.1, janela: JANELA_SATELITES },
  atlas: { graus: 3.1, distanciaPct: 0.2, janela: JANELA_SATELITES },
  prometheus: { graus: 0.8, distanciaPct: 0.3, janela: JANELA_SATELITES },
  pandora: { graus: 3, distanciaPct: 0.5, janela: JANELA_SATELITES },
  phoebe: { graus: 3.7, distanciaPct: 2.8, janela: JANELA_SATELITES },
  hyperion: { graus: 32, distanciaPct: 21, janela: JANELA_SATELITES },
  orcus: { graus: 0.4, distanciaPct: 0.5, janela: JANELA_TRANSNETUNIANOS },
  quaoar: { graus: 0.2, distanciaPct: 0.3, janela: JANELA_TRANSNETUNIANOS },
  haumea: { graus: 0.1, distanciaPct: 0.6, janela: JANELA_TRANSNETUNIANOS },
  makemake: { graus: 0.3, distanciaPct: 0.5, janela: JANELA_TRANSNETUNIANOS },
  eris: { graus: 0.1, distanciaPct: 0.3, janela: JANELA_TRANSNETUNIANOS },
};

/** O que cada nota diz do limite. */
function limiteMedido(id: string): TextoBilingue {
  const { graus, distanciaPct } = LIMITES_MEDIDOS[id]!;
  return {
    pt: `fica a até ${graus}° da efeméride do JPL (e a distância, a até ${distanciaPct}%)`,
    en: `stays within ${graus}° of the JPL ephemeris (and within ${distanciaPct}% in distance)`,
  };
}

const NOMINAL: TextoBilingue = {
  pt: 'desenha a órbita, nunca prevê a posição',
  en: 'it draws the orbit and never predicts the position',
};
const NOTA_COORBITAIS: TextoBilingue = {
  pt: `órbita média com fase NOMINAL: Jano e Epimeteu trocam de órbita entre si a cada quatro anos, mais ou menos, e nenhuma elipse fixa os acompanha — ${NOMINAL.pt}`,
  en: `mean orbit with a NOMINAL phase: Janus and Epimetheus swap orbits about every four years, and no fixed ellipse can follow them — ${NOMINAL.en}`,
};

/** Casa: as pequenas de Saturno, uma a uma (ver `elementosOrbitais.ts`). */
const PEQUENAS_DE_SATURNO: Record<string, Pick<RegistroCorpo, 'modelo' | 'janela' | 'nota'>> = {
  ...Object.fromEntries(
    ['pan', 'atlas', 'prometheus', 'pandora'].map((id) => [
      id,
      {
        modelo: 'SaturnianMean2Body',
        janela: JANELA_SATELITES,
        nota: {
          pt: `órbita circular no equador de Saturno, com a fase e a taxa ajustadas à efeméride do JPL de 2020 a 2025; ${limiteMedido(id).pt}, ${SEM_VALIDACAO.pt}`,
          en: `circular orbit in Saturn's equator, with phase and rate fitted to the JPL ephemeris from 2020 to 2025; ${limiteMedido(id).en}, ${SEM_VALIDACAO.en}`,
        },
      },
    ])
  ),
  phoebe: {
    modelo: 'SaturnianOsculating2Body',
    janela: JANELA_SATELITES,
    nota: {
      pt: `${KEPLER_2025.pt}; ${limiteMedido('phoebe').pt} (o Sol perturba a órbita), ${SEM_VALIDACAO.pt}`,
      en: `${KEPLER_2025.en}; ${limiteMedido('phoebe').en} (the Sun perturbs the orbit), ${SEM_VALIDACAO.en}`,
    },
  },
  hyperion: {
    modelo: 'Kepler',
    nota: {
      pt: `órbita média com fase NOMINAL: Titã perturba Hipérion demais para uma elipse fixa, que ${limiteMedido('hyperion').pt} entre 2020 e 2030 — ${NOMINAL.pt}`,
      en: `mean orbit with a NOMINAL phase: Titan perturbs Hyperion too much for a fixed ellipse, which ${limiteMedido('hyperion').en} between 2020 and 2030 — ${NOMINAL.en}`,
    },
  },
  janus: { modelo: 'Kepler', nota: NOTA_COORBITAIS },
  epimetheus: { modelo: 'Kepler', nota: NOTA_COORBITAIS },
  daphnis: {
    modelo: 'Kepler',
    nota: {
      pt: `órbita média com fase NOMINAL: a efeméride do JPL para Dafnis acaba em janeiro de 2018, e a posição de hoje não tem com o que ser conferida — ${NOMINAL.pt}`,
      en: `mean orbit with a NOMINAL phase: the JPL ephemeris for Daphnis ends in January 2018, so today's position has nothing to be checked against — ${NOMINAL.en}`,
    },
  },
};

function registroTabela(
  modelo: string,
  centro: string,
  janelaTeoria: JanelaAnos,
  nota: TextoBilingue
): RegistroCorpo {
  return {
    modelo,
    fonte: 'tabela',
    centro,
    janela: JANELA_TABELA,
    janelaTeoria,
    nota,
  };
}

export const REGISTRO_ORBITAL: Record<string, RegistroCorpo> = {
  // O Sol é a origem do sistema — não tem modelo nem janela; o motor o
  // trata como bypass (contrato do cache herdado do doador).
  sun: {
    modelo: 'Solar System Barycenter',
    fonte: 'tabela',
    centro: 'sun',
    nota: {
      pt: 'referência de origem do sistema solar',
      en: 'origin reference of the solar system',
    },
  },
  mercury: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  venus: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  earth: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  mars: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  jupiter: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  saturn: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  uranus: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  neptune: registroTabela('VSOP87D', 'sun', JANELA_VSOP, NOTA_VSOP87),
  pluto: registroTabela('Pluto-Meeus', 'sun', JANELA_PLUTO_MEEUS, NOTA_PLUTO),
  moon: registroTabela('ELP-MPP02-trunc', 'earth', JANELA_ELP, NOTA_ELP),

  // Os satélites analíticos (adaptação 3: parent vem do dado migrado).
  ...Object.fromEntries(
    Object.entries(SATELLITES).map(([id, { parent }]) => {
      const familia = FAMILIA_POR_PAI[parent];
      if (!familia) {
        throw new Error(
          `registroOrbital: satélite "${id}" com pai "${parent}" sem família`
        );
      }
      return [
        id,
        {
          modelo: familia.modelo,
          fonte: 'kepler',
          centro: parent,
          janela: JANELA_SATELITES,
          nota: familia.nota,
          ...(id in PEQUENAS_DE_SATURNO && { janela: undefined, ...PEQUENAS_DE_SATURNO[id] }),
        } satisfies RegistroCorpo,
      ];
    })
  ),

  // Asteroides analíticos (hygiea incluída — adaptação 4).
  ...Object.fromEntries(
    Object.keys(ASTEROIDS).map((id) => [
      id,
      {
        modelo: 'AsteroidOsculating',
        fonte: 'kepler',
        centro: 'sun',
        janela: JANELA_ASTEROIDES,
        nota: {
          pt: `${KEPLER_2025.pt}; ~0.01° perto da época; na faixa inteira, ${limiteMedido(id).pt}, ${SEM_VALIDACAO.pt}`,
          en: `${KEPLER_2025.en}; ~0.01° near the epoch; over the whole range it ${limiteMedido(id).en}, ${SEM_VALIDACAO.en}`,
        },
      } satisfies RegistroCorpo,
    ])
  ),

  // Os transnetunianos: a mesma receita dos asteroides, com o limite medido
  // de cada um.
  ...Object.fromEntries(
    Object.keys(CATALOG_TNOS).map((id) => [
      id,
      {
        modelo: 'TransneptunianOsculating',
        fonte: 'kepler',
        centro: 'sun',
        janela: LIMITES_MEDIDOS[id]!.janela,
        nota: {
          pt: `${KEPLER_2025.pt}; ${limiteMedido(id).pt}, ${SEM_VALIDACAO.pt}`,
          en: `${KEPLER_2025.en}; ${limiteMedido(id).en}, ${SEM_VALIDACAO.en}`,
        },
      } satisfies RegistroCorpo,
    ])
  ),

  // Luas de catálogo: sem janela (INDEFINIDA) — Ω/ω/M0 fabricados, nunca
  // houve fixture para medir (elementosOrbitais.ts declara).
  ...Object.fromEntries(
    Object.entries(CATALOG_MOONS).map(([id, { parent }]) => [
      id,
      {
        modelo: 'Kepler',
        fonte: 'kepler',
        centro: parent,
        nota: {
          pt:
            'órbita de catálogo por Kepler; orientação do plano e fase FABRICADAS ' +
            '(Ω/ω/M0 = 0) — desenha uma órbita plausível, nunca prevê uma posição',
          en:
            'catalog orbit by Kepler; plane orientation and phase FABRICATED ' +
            '(Ω/ω/M0 = 0) — draws a plausible orbit, never predicts a position',
        },
      } satisfies RegistroCorpo,
    ])
  ),
};
