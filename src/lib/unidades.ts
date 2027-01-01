// ============================================================
// AS UNIDADES QUE O VISITANTE LÊ — uma escada, uma função, um lugar.
//
// A REGRA DA CASA (decisão do dono, 2026-08-11): quilômetros no par
// lua↔pai, UA perto de casa, ANOS-LUZ nas estrelas. O parsec é régua
// interna do motor e NÃO aparece na tela — as posições do mundo 3D
// seguem em pc, e é aqui que elas viram texto.
//
// POR QUE ESTE ARQUIVO EXISTE (2026-08-14). A escada estava escrita
// QUATRO vezes, com quatro resultados diferentes para a mesma estrela:
//
//   `buscaEstrelas.notaDeDistancia`  km/UA, vírgula ....... "8,6 anos-luz"
//   `PaletaDeBusca.distanciaEmAnosLuz` anos-luz, vírgula
//   `LabelCanvas.formatDistance`     UA/AL, `toFixed` ...... "8.6 AL"
//   `director.emitDest`              AL, `toFixed` ......... "8.6 AL"
//
// Duas grafias da mesma unidade ("AL" e "anos-luz") e dois separadores
// decimais na MESMA tela — o rótulo da estrela dizia "8.6 AL" enquanto
// a paleta de busca, a um palmo dele, dizia "8,6 anos-luz". As QUATRO
// saem daqui: as três primeiras desde 2026-08-14, e a quarta
// (`director.emitDest`, a linha de rumo "→ ALNILAM · 1913 anos-luz")
// no acabamento do mesmo dia — é a chamada de uma linha em
// `three/director.ts:1521`. Não sobra cópia; se aparecer uma quinta,
// ela é um bug, não uma exceção.
//
// A GRAFIA ESCOLHIDA é a por extenso. "AL" é abreviação de astrônomo, e
// a razão de o dono ter pedido ano-luz em vez de parsec foi justamente
// a unidade CARREGAR o significado ("a luz levou X anos"); abreviar a
// devolve para o jargão de que ela veio.
//
// `formatar` entra INJETADO, como já entrava: o formatador pt-BR da
// casa (`numeroPtBr`) mora em `three/tempoDoAtlas`, e importá-lo daqui
// inverteria a seta (lib pura não depende do three).
// ============================================================
import { AU_KM } from './atlas/elementosOrbitais';
import { decimalDoIdioma, idiomaAtual, milharDoIdioma, t } from './idioma';

/**
 * Anos-luz por parsec. É o número que as quatro cópias já usavam — e
 * fica aqui para que ele seja UM, e não quatro literais soltos.
 */
export const AL_POR_PC = 3.262;

/** UA por ano-luz (63.241,08 exatos; a casa sempre contou com o inteiro) */
export const UA_POR_AL = 63_241;

/**
 * UA por parsec — o número EXATO, não o produto dos dois de cima.
 *
 * A primeira versão deste módulo derivava `AL_POR_PC × UA_POR_AL` e saía
 * com **206.292,14**, contra os 206.264,81 verdadeiros: 0,013% de erro,
 * porque os dois fatores acima são arredondamentos de EXIBIÇÃO, não a
 * conta. Um módulo que nasceu para acabar com quatro cópias divergentes
 * não pode nascer sendo a quinta, e errada.
 *
 * O valor vem da definição da IAU — um parsec é a distância em que 1 UA
 * subtende 1 segundo de arco, logo `648.000/π` UA. Escrito como a conta,
 * e não como literal, para não haver dígito para envelhecer.
 *
 * SEGUNDA CÓPIA DECLARADA: `three/world/planetas/planetas.ts:148` exporta
 * o mesmo símbolo como `1 / AU_PARA_PC` (`lib/atlas/frameGalactico.ts:84`,
 * `1/206_264.80624548031`). As duas concordam até a 11ª casa. Se um dia
 * divergirem, esta é a que manda: as outras são recíprocos de um literal.
 */
export const UA_POR_PC = 648_000 / Math.PI;

/** abaixo disto a distância fala QUILÔMETROS (o par lua↔pai) */
const UA_MINIMA = 0.1;

/** abaixo disto a distância fala UA (0,1 al ≈ 6.324 UA) */
const AL_MINIMO = 0.1;

/**
 * A NOTA DE DISTÂNCIA, em UA na entrada e em pt-BR na saída. Devolve
 * `null` quando não há medida (NaN, zero, negativo) — quem chama
 * escreve o nome sem número, nunca um número inventado. Foi assim que
 * o Sol deixou de dizer "0 UA" no próprio rótulo.
 *
 * OS DEGRAUS, de baixo para cima:
 *
 *   < 0,1 UA ......... km ("9378 km", "384 mil km" acima de 10 mil)
 *   < 0,1 al ......... UA ("1 UA", "35,4 UA")
 *   < 100 al ......... anos-luz com a décima ("8,6 anos-luz")
 *   < 10 mil al ...... anos-luz inteiros (a décima já é menor que a
 *                      incerteza da paralaxe — seria ruído)
 *   acima ............ milhares ("26 mil anos-luz")
 *
 * O limiar de 0,1 UA é o da emenda P-E10a: nenhuma órbita de PLANETA é
 * sub-UA (Mercúrio: 0,39) e nenhuma lua do catálogo orbita a mais de
 * 0,1 UA do pai (Jápeto, a mais larga: 0,024).
 *
 * O plural começa em 2, como no rótulo da taxa da máquina do tempo:
 * em pt-BR "1,5 ano-luz" é singular e "2,8 anos-luz" é plural.
 */
export function notaDeDistancia(
  ua: number,
  formatar: (v: number) => string
): string | null {
  if (!Number.isFinite(ua) || ua <= 0) return null;

  if (ua < UA_MINIMA) {
    const km = ua * AU_KM; // o conversor único da casa, importado
    if (km >= 10_000) return t('unidade.milKm', { n: formatar(Math.round(km / 1000)) });
    return t('unidade.km', { n: formatar(Math.round(km)) });
  }

  const al = ua / UA_POR_AL;
  if (al < AL_MINIMO) return t('unidade.ua', { n: formatar(ua) });

  if (al < 100) return t(chaveDoAnoLuz(al), { n: formatar(al) });
  if (al < 10_000) {
    const inteiro = Math.round(al);
    return t(chaveDoAnoLuz(inteiro), { n: formatar(inteiro) });
  }
  // ACIMA DE UM MILHÃO (as galáxias vizinhas: Andrômeda a 2,48 milhões):
  // "2482,1 mil" é conta que o leitor teria de fazer; duas casas porque
  // o milhão inteiro é grosso demais para a régua (2,5 esconderia 20 mil al)
  if (al >= 1_000_000) return t('unidade.milhoesAnosLuz', { n: comCasas(al / 1_000_000, 2) });
  return t('unidade.milAnosLuz', { n: formatar(al / 1000) });
}

/**
 * SINGULAR OU PLURAL, e a REGRA MUDA DE LÍNGUA (item 130). Em pt-BR o
 * plural começa em 2 — "1,5 ano-luz" é singular, "2,8 anos-luz" é
 * plural —, a mesma regra do rótulo da taxa da máquina do tempo. Em
 * inglês só o 1 EXATO é singular: "1.5 light-years" já é plural, e
 * traduzir a regra da casa daria "1.5 light-year".
 */
function chaveDoAnoLuz(al: number): 'unidade.anoLuz' | 'unidade.anosLuz' {
  const singular = idiomaAtual() === 'en' ? al === 1 : al < 2;
  return singular ? 'unidade.anoLuz' : 'unidade.anosLuz';
}

// ============================================================
// A VÍRGULA DECIMAL, e ela nasce AQUI.
//
// As três funções abaixo formatam número para o visitante ler e são as
// únicas da ficha do objeto que decidem grafia. Elas nasceram espalhadas
// pela obra da ficha — duas em `atlas/ficha.ts` e uma em
// `atlas/fisicaDoCorpo.ts` —, que é como a escada de distância tinha
// nascido em quatro cópias antes deste arquivo existir. Não é o mesmo
// bug (elas não divergiam), é o mesmo CAMINHO: regra de grafia escrita
// onde o valor é usado, e não onde a grafia mora.
//
// `numeroPtBr` (`three/tempoDoAtlas`) não vem para cá e a razão é a do
// cabeçalho: ele é o formatador INJETADO em `notaDeDistancia`, e
// importá-lo daqui inverteria a seta. As três de baixo não dependem de
// nada — são função de número em texto.
// ============================================================

/**
 * Um número adimensional com casas fixas e vírgula — excentricidade e
 * fração iluminada. Duas casas achatariam a excentricidade da Terra
 * (0,017) em "0,02", e uma casa a mataria de vez.
 */
export function comCasas(valor: number, casas: number): string {
  return decimalDoIdioma(valor.toFixed(casas));
}

const SOBRESCRITOS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/**
 * A MASSA EM NOTAÇÃO CIENTÍFICA COMO SE ESCREVE, e não como o JavaScript
 * escreve: `1,35 × 10²³ kg` no lugar de `1.345e+23 kg`. Um `e+23` é
 * endereço de programador; o visitante desta casa é leigo, e a potência de
 * dez com o expoente sobrescrito é a forma que ele viu na escola.
 *
 * A IRONIA DECLARADA: o doador guardava a massa exatamente assim, como
 * STRING de exibição ("3.301 × 10²³ kg"), e a reparseava em runtime varrendo
 * sobrescritos Unicode para recuperar o número. Aqui o caminho vai na
 * direção certa — o número vem do kernel, a conta é `GM/G`, e a grafia
 * bonita nasce no fim, sem ninguém precisar desfazê-la depois.
 */
export function formatarMassaKg(kg: number): string | null {
  if (!Number.isFinite(kg) || kg <= 0) return null;
  const [mantissa, expoente] = kg.toExponential(2).split('e');
  const n = Number(expoente);
  const digitos = String(Math.abs(n))
    .split('')
    .map((d) => SOBRESCRITOS[Number(d)])
    .join('');
  return `${decimalDoIdioma(mantissa!)} × 10${n < 0 ? '⁻' : ''}${digitos} kg`;
}

/**
 * O SELO "×TERRA" ESCRITO: `11,21× Terra`. Duas casas de 1 para cima, dois
 * algarismos significativos abaixo de 1. Quem decide se a razão CARREGA
 * informação é `razaoTerra` (`atlas/fisicaDoCorpo.ts`), e separar as duas
 * coisas é o que permite a um teste julgar a regra sem julgar a vírgula.
 */
export function formatarRazaoTerra(razao: number): string {
  const texto =
    razao >= 1 ? razao.toFixed(2) : Number(razao.toPrecision(2)).toString();
  return t('unidade.vezesTerra', { n: milharDoIdioma(texto) });
}
