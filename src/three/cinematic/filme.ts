// ============================================================
// O FILME COMO OBJETO (E1 da viagem solar, 04/10/2026). O motor tocava
// UM filme, montado no nível do módulo de `journey.ts`, e o caminho do
// filme lia as constantes dele direto. Agora ele toca o filme que o
// registro abaixo devolve pelo id: os planos, os pedidos de carga, o
// calendário do céu, o salto do "Ir à galáxia", a dose do Sol e os
// pinos de corpo vêm todos do objeto. O documentário remonta tomadas
// dos três filmes sem modificar os planos de origem.
// ============================================================
import type * as THREE from 'three';
import type { ChaveDeTexto } from '../../lib/idioma';
import { doseDaDramaturgia } from '../director/doseDoSol';
import type { montarApoiosDoRoteiro } from './apoiosDoRoteiro';
import { Journey } from './journey';
import { APOIOS_DO_FILME, REVEAL_T, jdDoFilme } from './filmes/galactico/montar';
import { JD_DO_FILME_TDB, LUA_PC, TERRA_PC } from './filmes/galactico/atos/volta';
import { montarGalaxiaDeFora } from './filmes/galactico/fora';
import { CORTE_DE_HOJE, CORTE_LUZ, montarFilmeSolar, type CorteSolar } from './filmes/solar/montar';
import { corteGalactico, documentario } from './filmes/cinema';
import { ROTEIROS_VIDA, montarFilmeEstelar } from './filmes/estelar/montar';
import { comLegendas, type FalaNoRelogio } from './filmes/montagem';
import legendasDeFora from '../../assets/voz/legendas-fora.json';
import legendasDaLuz from '../../assets/voz/legendas-luz.json';
import legendasDaVida from '../../assets/voz/legendas-vida.json';
import vozDaLuz from '../../assets/voz/guia-luz-en.m4a';
import musicaDaLuzComVoz from '../../assets/musica/luz-com-voz.m4a';
import musicaDaLuzInteira from '../../assets/musica/luz-inteira.m4a';
import vozDaVida from '../../assets/voz/guia-vida-en.m4a';
import musicaDaVidaComVoz from '../../assets/musica/vida-com-voz.m4a';
import musicaDaVidaInteira from '../../assets/musica/vida-inteira.m4a';

/** o que `montarApoiosDoRoteiro` devolve: os pedidos de carga e os marcos de QA */
export type ApoiosDoRoteiro = ReturnType<typeof montarApoiosDoRoteiro>;

/**
 * A TELA FINAL do filme — o que o véu de encerramento diz quando ele acaba.
 * O véu lê daqui, nunca de um texto fixo, e cada filme assina o seu: um filme
 * novo que esquecesse o fim não compilaria, em vez de herdar calado a citação
 * de outro.
 */
export type Encerramento =
  /** a frase emprestada do roteiro do fim (`roteiros/encerramento.json`): várias
   *  linhas que entram uma a uma, com a atribuição e a fonte dela — tudo vem do
   *  roteiro; só a nota do rodapé é chave de idioma */
  | { citacao: true; rodape: ChaveDeTexto }
  /** a linha e o crédito do próprio filme, por chave de idioma; sem `rodape`,
   *  o véu não mostra nota ao lado dos botões; `alto` troca o "de volta a casa"
   *  do filme que termina em outro lugar */
  | { citacao?: false; linha: ChaveDeTexto; credito: ChaveDeTexto; rodape?: ChaveDeTexto; alto?: ChaveDeTexto };

/** O SOM de um filme narrado: três faixas do tamanho dele, que o seguem (`useSomDoFilme`). */
export interface SomDoFilme {
  voz: string;
  /** a música tem duas versões: a que abre espaço para as falas e a inteira */
  musicaComVoz: string;
  musicaInteira: string;
  falas: readonly FalaNoRelogio[];
}

export interface Filme {
  id: string;
  /** o nome do filme nos botões de escolha (capa, "Mais", Atlas) — chave de idioma */
  titulo: ChaveDeTexto;
  /** imagem do catálogo em public/previas para o cartaz da abertura */
  previa: string;
  /** a linha que diz o que o filme é, sob o botão da capa — chave de idioma */
  nota: ChaveDeTexto;
  /** o que o véu de encerramento diz quando o filme acaba */
  encerramento: Encerramento;
  /** os planos e as legendas, no relógio do filme */
  journey: Journey;
  /** o que pré-carregar e a partir de quando (corpos, efemérides) */
  apoios: ApoiosDoRoteiro;
  /** a data do céu (JD TDB) em cada segundo do corte */
  jdDoFilme(t: number): number;
  /** onde o "Ir à galáxia" salta; `null` quando o filme não tem galáxia a revelar */
  revealT: number | null;
  /** a dose de ocupação do Sol no instante (1 = o Sol da data, inteiro) */
  doseDoSol(t: number): number;
  /** corpos desenhados num centro fixo durante o filme, pelo id da casa */
  pinos: ReadonlyMap<string, THREE.Vector3>;
  /** o Sol gira pela DATA do filme (`anguloDoGiro`: a mesma face no mesmo
   *  instante, em toda sessão) em vez do tempo de tela. O galáctico fica no
   *  giro de tela — a abertura que o dono aprovou; a capa também, sempre */
  giroPeloRelogio: boolean;
  /** as ejeções de massa (a nuvem em anel que se solta do Sol ou de outra estrela)
   *  tocam neste filme e na tela final dele? Ausente = sim. A ejeção corre no relógio
   *  de tela da estrela, não no do filme: o instante dela mudava com a carga do aparelho */
  ejecoes?: boolean;
  /** documentário narrado: a legenda de cinema, no centro embaixo, e o selo junto
   *  dos controles do filme (some e volta com eles) como um interruptor de luz de
   *  uma linha, luz assistida ↔ real. Ausente = só no beat de luz do roteiro */
  narrado?: boolean;
  /** a voz e a música; ausente, o filme é mudo e os botões de som não nascem */
  som?: SomDoFilme;
  /** o "cima" da câmera enquanto ele toca (`cimaDoFilme`); ausente, o polo galáctico */
  cima?: THREE.Vector3;
}

/** Do alinhamento em Órion à Via Láctea vista de fora. */
export const FILME_PADRAO = 'galactico';

function montarGalactico(): Filme {
  return {
    id: FILME_PADRAO,
    titulo: 'hud.filme.galactico.titulo',
    previa: 'via-lactea',
    nota: 'hud.filme.galactico.nota',
    encerramento: { linha: 'hud.fim.galactico.linha', credito: 'hud.fim.galactico.credito' },
    journey: corteGalactico(new Journey()),
    apoios: APOIOS_DO_FILME,
    jdDoFilme,
    revealT: REVEAL_T,
    doseDoSol: doseDaDramaturgia,
    pinos: new Map([
      ['earth', TERRA_PC],
      ['moon', LUA_PC],
    ]),
    giroPeloRelogio: false,
  };
}

/** a viagem solar (item 210): dois relógios (a Terra às 16:00 UTC, os atos de fora
 *  horas antes, para Io e Encélado acesas), sem galáxia a revelar, Sol inteiro do
 *  primeiro segundo e o polo da eclíptica no alto. O mesmo molde monta o corte
 *  novo, "O que a luz toca" (`luz`), com os textos do solar até a troca */
function montarSolar(id: string, corte: CorteSolar & { falas?: readonly FalaNoRelogio[] }): Filme {
  const m = montarFilmeSolar(corte.roteiros, corte);
  return {
    id,
    titulo: 'hud.filme.solar.titulo',
    previa: 'saturn',
    nota: 'hud.filme.solar.nota',
    encerramento: { linha: 'hud.fim.solar.linha', credito: 'hud.fim.solar.credito' },
    journey: new Journey(corte.falas ? comLegendas(m.shots, corte.falas) : m.shots, m.starts),
    apoios: m.apoios,
    jdDoFilme: m.jdDoFilme,
    revealT: null,
    doseDoSol: () => 1,
    pinos: m.pinos,
    giroPeloRelogio: true,
    cima: m.cima,
  };
}

/** a viagem estelar (14/11/2026, em montagem no ramo `filme-estelar`): a vida
 *  de uma estrela pelos lugares reais; uma data só, que anda nos planos que
 *  declaram relógio, sem galáxia a revelar, Sol inteiro e girando pela data,
 *  e o polo da eclíptica no alto, como no solar. Sem pinos: os corpos da casa
 *  ficam na efeméride (o filme não para neles). O mesmo molde monta o roteiro
 *  novo, "A vida das estrelas" (`vida`) */
function montarEstelar(id = 'estelar', roteiros?: readonly unknown[], falas?: readonly FalaNoRelogio[]): Filme {
  const m = montarFilmeEstelar(roteiros);
  return {
    id,
    titulo: 'hud.filme.estelar.titulo',
    previa: 'nebulosa-de-orion',
    nota: 'hud.filme.estelar.nota',
    encerramento: { linha: 'hud.fim.estelar.linha', credito: 'hud.fim.estelar.credito' },
    journey: new Journey(falas ? comLegendas(m.shots, falas) : m.shots, m.starts),
    apoios: m.apoios,
    jdDoFilme: m.jdDoFilme,
    revealT: null,
    doseDoSol: () => 1,
    pinos: new Map(),
    giroPeloRelogio: true,
    cima: m.cima,
  };
}

const FALAS_DA_LUZ = legendasDaLuz as unknown as FalaNoRelogio[];
const FALAS_DA_VIDA = legendasDaVida as unknown as FalaNoRelogio[];
const FALAS_DE_FORA = legendasDeFora as unknown as FalaNoRelogio[];

/** O REGISTRO: id → quem monta. Cada filme só é montado quando pedido. */
export const FILMES: ReadonlyMap<string, () => Filme> = new Map([
  [FILME_PADRAO, montarGalactico],
  ['solar', () => montarSolar('solar', CORTE_DE_HOJE)],
  // a Viagem solar do cartaz desde 28/12/2026, com voz e música; o
  // `solar` ficou só por link, e o "Endereço" ainda é montado dele.
  // A frase do fim é a dele: o dono pediu fala de documentário em todo texto
  ['luz', () => ({
    ...montarSolar('luz', { ...CORTE_LUZ, falas: FALAS_DA_LUZ }),
    encerramento: { linha: 'hud.fim.luz.linha', credito: 'hud.fim.solar.credito' },
    // 20/12: o anel solto da ejeção cruzava o plano do Sol num instante que
    // mudava a cada reprodução
    ejecoes: false,
    narrado: true,
    som: { voz: vozDaLuz, musicaComVoz: musicaDaLuzComVoz, musicaInteira: musicaDaLuzInteira, falas: FALAS_DA_LUZ },
  })],
  // só por link desde 01/01/2027; o "Endereço" ainda é montado dele
  ['estelar', () => montarEstelar()],
  // "A vida das estrelas" (roteiro V6 do Astra, 01/01/2027): a Viagem estelar
  // do cartaz, narrada
  ['vida', () => ({
    ...montarEstelar('vida', ROTEIROS_VIDA, FALAS_DA_VIDA),
    encerramento: { linha: 'hud.fim.vida.linha', credito: 'hud.fim.estelar.credito', alto: 'hud.filme.vida.titulo' },
    ejecoes: false,
    narrado: true,
    som: { voz: vozDaVida, musicaComVoz: musicaDaVidaComVoz, musicaInteira: musicaDaVidaInteira, falas: FALAS_DA_VIDA },
  })],
  // "A galáxia que ninguém viu de fora" (roteiro V3 do Astra, 02/01/2027), em
  // construção: por enquanto só a cena da virada, só por link
  ['fora', () => {
    const m = montarGalaxiaDeFora();
    return {
      id: 'fora',
      titulo: 'hud.filme.galactico.titulo',
      previa: 'via-lactea',
      nota: 'hud.filme.galactico.nota',
      encerramento: { linha: 'hud.fim.galactico.linha', credito: 'hud.fim.galactico.credito' },
      journey: new Journey(comLegendas(m.shots, FALAS_DE_FORA), m.starts),
      apoios: m.apoios,
      jdDoFilme: () => JD_DO_FILME_TDB,
      revealT: m.revealT,
      doseDoSol: () => 1,
      pinos: new Map(),
      giroPeloRelogio: true,
      narrado: true,
    };
  }],
  ['endereco', () => {
    const solar = filmeDe('solar');
    const m = documentario(solar, filmeDe('estelar'), filmeDe('galactico'));
    return {
      ...solar,
      ...m,
      id: 'endereco',
      titulo: 'hud.filme.endereco.titulo',
      nota: 'hud.filme.endereco.nota',
      previa: 'earth',
      encerramento: { linha: 'hud.fim.endereco.linha', credito: 'hud.fim.endereco.credito' },
    };
  }],
]);

/** os filmes do registro que não vão ao cartaz (só por `?filme=`) */
const FORA_DO_CARTAZ: ReadonlySet<string> = new Set(['solar', 'estelar', 'fora']);

/** o filme que o link sozinho já abre, parado no começo (`abertura.ts`): o que o HUD
 *  não oferece, e os narrados, porque é o toque em Iniciar que libera o som deles */
export const abreEmCena = (id: string | null): boolean =>
  id !== null && (id === 'luz' || id === 'vida' || FORA_DO_CARTAZ.has(id));

/** os filmes que o HUD oferece, na ordem do cartaz (capa, "Mais" e Atlas): os do
 *  registro, menos os de fora — nunca uma segunda lista de ids */
export const FILMES_EM_CARTAZ: readonly string[] = [...FILMES.keys()].filter((id) => !FORA_DO_CARTAZ.has(id));

const montados = new Map<string, Filme>();

/**
 * O filme pelo id. Ausente (ou vazio) é o galáctico; um id que o
 * registro não conhece avisa no console e TAMBÉM toca o galáctico — link
 * torto não deixa a tela sem filme. O mesmo id devolve o mesmo objeto.
 */
export function filmeDe(id?: string | null): Filme {
  const pedido = id || FILME_PADRAO;
  const chave = FILMES.has(pedido) ? pedido : FILME_PADRAO;
  if (chave !== pedido) console.warn('?filme= desconhecido, toca o galáctico:', pedido);
  let filme = montados.get(chave);
  if (!filme) {
    filme = (FILMES.get(chave) ?? montarGalactico)();
    montados.set(chave, filme);
  }
  return filme;
}
