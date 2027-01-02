// A AMOSTRA E AS MARCAS DE UM PLANO (02/01/2027, a Viagem galáctica nova): o
// filme mostra primeiro só os pontos do catálogo e depois acende a galáxia
// reconstruída em volta deles, com a câmera parada. Tudo aqui é função do
// segundo do plano: pausar, voltar ou saltar dá sempre o mesmo quadro, e o plano
// que não declara nada recebe a galáxia de sempre.
import { Vector3, type PerspectiveCamera } from 'three';
import { booleano, erro, lista, numero, objeto, opcional, texto } from './dadosDoRoteiro';

/** um trecho do plano, em segundos contados do começo dele */
type Trecho = readonly [de: number, ate: number];
type Lugar = readonly [x: number, y: number];

/** No JSON: `"amostra": {"radio": [10, 24], "modelo": [22, 26]}`. */
export interface AmostraDoPlano {
  /** quando o contorno das regiões medidas por rádio entra e sai */
  radio?: Trecho;
  /** quando a galáxia reconstruída acende; ausente, o plano é todo da amostra */
  modelo?: Trecho;
}

/**
 * Uma marca desenhada por cima da imagem: um anel e/ou um texto, presos a um
 * ponto do mundo ou a um lugar do quadro (frações, do alto à esquerda). No JSON:
 * `{"ponto": "Sol", "anel": true}` ou `{"quadro": [0.5, 0.09], "quadroEmPe": [0.5, 0.2],
 * "nota": true, "de": 0, "ate": 3, "pt": "…", "en": "…"}`.
 */
export interface MarcaDoPlano {
  ponto?: Vector3;
  quadro?: Lugar;
  /** o lugar na tela em pé, onde o alto é dos botões; ausente, o mesmo */
  quadroEmPe?: Lugar;
  anel: boolean;
  /** letra de aviso ("Modelo"), centrada; ausente, letra de nome, ao lado do anel */
  nota: boolean;
  de: number;
  ate: number;
  textos?: { pt: string; en: string };
}

/** a marca pronta para o desenho: lugar em frações da tela */
export interface MarcaNaTela {
  x: number;
  y: number;
  alfa: number;
  anel: 'sol' | 'radio' | null;
  nota: boolean;
  textos?: { pt: string; en: string };
}

/** quanto o símbolo de cada ponto cresce enquanto só a amostra está na tela */
export const GANHO_DA_AMOSTRA = 30;
/** a marca entra e sai neste tempo; a que começa ou acaba com o plano não pisca no corte */
const PASSAGEM_S = 0.6;
/** o contorno do rádio fica fora da faixa da legenda e da beira do quadro */
const CAMPO_DO_CONTORNO = { x: [0.02, 0.98], y: [0.09, 0.76] } as const;

const rampa = (s: number, de: number, ate: number) => {
  const k = Math.min(1, Math.max(0, (s - de) / (ate - de)));
  return k * k * (3 - 2 * k);
};

export interface PesosDaAmostra {
  /** a galáxia reconstruída: 0 fora da tela, 1 como no Atlas */
  modelo: number;
  /** o contorno das regiões medidas por rádio */
  radio: number;
  /** o ganho do símbolo dos pontos do catálogo; 1 = como no Atlas */
  ganho: number;
}

const DE_SEMPRE: PesosDaAmostra = { modelo: 1, radio: 0, ganho: 1 };

export function pesosDaAmostra(amostra: AmostraDoPlano | undefined, s: number): PesosDaAmostra {
  if (!amostra) return DE_SEMPRE;
  const { radio, modelo } = amostra;
  const m = modelo ? rampa(s, ...modelo) : 0;
  return {
    // a luz cresce devagar no começo: o olho vê metade dela com um quinto
    modelo: m ** 2.2,
    radio: radio ? rampa(s, radio[0], radio[0] + 1) * (1 - rampa(s, radio[1] - 1, radio[1])) : 0,
    ganho: GANHO_DA_AMOSTRA ** (1 - m),
  };
}

const projetado = new Vector3();

/** as marcas do plano neste segundo, já no lugar da tela; `radio` traz os pontos do contorno */
export function marcasNaTela(
  plano: { dur: number; marcas?: readonly MarcaDoPlano[] },
  s: number,
  camera: PerspectiveCamera,
  radio: { pontos: readonly Vector3[]; alfa: number }
): MarcaNaTela[] {
  const saida: MarcaNaTela[] = [];
  const por = (ponto: Vector3, resto: Omit<MarcaNaTela, 'x' | 'y'>) => {
    projetado.copy(ponto).applyMatrix4(camera.matrixWorldInverse);
    if (projetado.z >= 0) return;
    projetado.applyMatrix4(camera.projectionMatrix);
    const [x, y] = [(projetado.x + 1) / 2, (1 - projetado.y) / 2];
    const campo = resto.anel === 'radio' ? CAMPO_DO_CONTORNO : { x: [0, 1], y: [0, 1] };
    if (x < campo.x[0] || x > campo.x[1] || y < campo.y[0] || y > campo.y[1]) return;
    saida.push({ x, y, ...resto });
  };
  if (radio.alfa > 0) for (const p of radio.pontos) por(p, { alfa: radio.alfa, anel: 'radio', nota: false });
  for (const m of plano.marcas ?? []) {
    const entra = m.de > 0 ? rampa(s, m.de, m.de + PASSAGEM_S) : 1;
    const sai = m.ate < plano.dur ? 1 - rampa(s, m.ate - PASSAGEM_S, m.ate) : 1;
    const alfa = Math.min(entra, sai);
    if (alfa <= 0) continue;
    const resto = { alfa, anel: m.anel ? ('sol' as const) : null, nota: m.nota, textos: m.textos };
    if (m.ponto) por(m.ponto, resto);
    const lugar = (camera.aspect < 1 && m.quadroEmPe) || m.quadro;
    if (lugar) saida.push({ x: lugar[0], y: lugar[1], ...resto });
  }
  return saida;
}

function trecho(valor: unknown, campo: string, dur: number): Trecho {
  const t = lista(valor, campo);
  const [de, ate] = [numero(t[0], `${campo}[0]`), numero(t[1], `${campo}[1]`)];
  if (t.length !== 2 || de < 0 || ate <= de || ate > dur) return erro(campo, 'deve ser [começo, fim], em segundos dentro do plano');
  return [de, ate];
}

const soConhece = (o: Record<string, unknown>, campo: string, chaves: readonly string[]) => {
  for (const k of Object.keys(o)) if (!chaves.includes(k)) erro(`${campo}.${k}`, `desconhecido (${chaves.join(', ')})`);
};

export function lerAmostra(valor: unknown, campo: string, dur: number): AmostraDoPlano {
  const o = objeto(valor, campo);
  soConhece(o, campo, ['radio', 'modelo']);
  const ler = (k: 'radio' | 'modelo') => opcional(o[k], `${campo}.${k}`, (v, c) => trecho(v, c, dur));
  return { radio: ler('radio'), modelo: ler('modelo') };
}

export function lerMarcas(
  valor: unknown, campo: string, dur: number, pontos: Readonly<Record<string, Vector3>>
): MarcaDoPlano[] {
  return Array.from(lista(valor, campo), (item, i) => {
    const c = `${campo}[${i}]`;
    const o = objeto(item, c);
    soConhece(o, c, ['ponto', 'quadro', 'quadroEmPe', 'anel', 'nota', 'de', 'ate', 'pt', 'en']);
    const ponto = opcional(o.ponto, `${c}.ponto`, (v, k) => {
      const nome = texto(v, k);
      return Object.hasOwn(pontos, nome) ? pontos[nome] : erro(k, `não encontra o ponto “${nome}”`);
    });
    const lugar = (v: unknown, k: string): Lugar => {
      const q = lista(v, k);
      return [numero(q[0], `${k}[0]`), numero(q[1], `${k}[1]`)];
    };
    const quadro = opcional(o.quadro, `${c}.quadro`, lugar);
    if (!ponto === !quadro) erro(c, 'precisa de um ponto ou de um lugar do quadro, e só um');
    const [de, ate] = trecho([o.de ?? 0, o.ate ?? dur], c, dur);
    const pt = opcional(o.pt, `${c}.pt`, texto);
    const en = opcional(o.en, `${c}.en`, texto);
    if (!pt !== !en) erro(c, 'precisa do texto nas duas línguas');
    const anel = opcional(o.anel, `${c}.anel`, booleano) ?? false;
    if (!anel && !pt) erro(c, 'não desenha nada: falta o anel ou o texto');
    return {
      ponto, quadro, anel, de, ate,
      quadroEmPe: opcional(o.quadroEmPe, `${c}.quadroEmPe`, lugar),
      nota: opcional(o.nota, `${c}.nota`, booleano) ?? false,
      textos: pt && en ? { pt, en } : undefined,
    };
  });
}
