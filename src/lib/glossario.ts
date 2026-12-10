// ============================================================
// O GLOSSÁRIO — parte um texto em pedaços de texto puro e pedaços de termo.
//
// Módulo PURO: sem React, sem DOM e sem depender da língua de agora. Os
// termos vêm das duas tabelas juntas, porque a prosa da ficha pode estar
// em português sob uma interface em inglês.
// ============================================================
import { GLOSSARIO_PT } from './idioma/glossarioPt';
import { GLOSSARIO_EN } from './idioma/glossarioEn';

export type TermoDoGlossario = { id: string; formas: readonly string[] };
export type Pedaco = { tipo: 'texto'; texto: string } | { tipo: 'termo'; texto: string; id: string };

const CHAVE_DE_FORMAS = /^glossario\.(.+)\.formas$/;

function separarFormas(bruto: string | undefined): string[] {
  return (bruto ?? '')
    .split('|')
    .map((forma) => forma.trim())
    .filter((forma) => forma.length > 0);
}

let termosEmCache: readonly TermoDoGlossario[] | null = null;

/** Os termos do dicionário: as formas das duas línguas, sem repetição. */
export function termosDoGlossario(): readonly TermoDoGlossario[] {
  if (termosEmCache) return termosEmCache;
  const pt = GLOSSARIO_PT as Record<string, string>;
  const en = GLOSSARIO_EN as Record<string, string>;
  const termos: TermoDoGlossario[] = [];
  for (const chave of Object.keys(pt)) {
    const id = CHAVE_DE_FORMAS.exec(chave)?.[1];
    if (!id) continue;
    const formas = new Set([...separarFormas(pt[chave]), ...separarFormas(en[chave])]);
    termos.push({ id, formas: [...formas] });
  }
  termosEmCache = termos;
  return termos;
}

/** Título e texto de um verbete na língua pedida; null se o id não existe. */
export function verbeteDoGlossario(
  id: string,
  idioma: 'pt' | 'en'
): { titulo: string; texto: string } | null {
  const tabela = (idioma === 'pt' ? GLOSSARIO_PT : GLOSSARIO_EN) as Record<string, string>;
  const titulo = tabela[`glossario.${id}.titulo`];
  const texto = tabela[`glossario.${id}.texto`];
  return titulo === undefined || texto === undefined ? null : { titulo, texto };
}

type Compilado = {
  regex: RegExp;
  porForma: Map<string, { id: string; exata: boolean; forma: string }>;
};

const compilados = new WeakMap<readonly TermoDoGlossario[], Compilado | null>();

function compilar(termos: readonly TermoDoGlossario[]): Compilado | null {
  if (compilados.has(termos)) return compilados.get(termos) ?? null;
  const porForma = new Map<string, { id: string; exata: boolean; forma: string }>();
  const formas: string[] = [];
  for (const termo of termos) {
    for (const forma of termo.formas) {
      const minuscula = forma.toLowerCase();
      if (porForma.has(minuscula)) continue;
      // Só a sigla (uma palavra com maiúscula: UA, L☉) exige a grafia exata;
      // "cinturão de Kuiper" também vale no começo de frase ou como "Kuiper Belt".
      const exata = forma !== minuscula && !/\s/.test(forma);
      porForma.set(minuscula, { id: termo.id, exata, forma });
      formas.push(forma);
    }
  }
  let compilado: Compilado | null = null;
  if (formas.length > 0) {
    formas.sort((a, b) => b.length - a.length);
    const alternativas = formas.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    compilado = {
      regex: new RegExp(`(?<![\\p{L}\\p{N}'’])(?:${alternativas})(?![\\p{L}\\p{N}])`, 'giu'),
      porForma,
    };
  }
  compilados.set(termos, compilado);
  return compilado;
}

/** Parte o texto em pedaços; só a primeira ocorrência de cada termo vira `termo`. */
export function partirPorGlossario(
  texto: string,
  termos: readonly TermoDoGlossario[] = termosDoGlossario()
): Pedaco[] {
  if (texto.length === 0) return [];
  const compilado = compilar(termos);
  if (!compilado) return [{ tipo: 'texto', texto }];

  const pedacos: Pedaco[] = [];
  const vistos = new Set<string>();
  let corte = 0;
  const juntarTexto = (de: number, ate: number): void => {
    if (ate <= de) return;
    const trecho = texto.slice(de, ate);
    const ultimo = pedacos[pedacos.length - 1];
    if (ultimo?.tipo === 'texto') ultimo.texto += trecho;
    else pedacos.push({ tipo: 'texto', texto: trecho });
  };

  const regex = new RegExp(compilado.regex.source, compilado.regex.flags);
  for (const achado of texto.matchAll(regex)) {
    const casado = achado[0];
    const entrada = compilado.porForma.get(casado.toLowerCase());
    if (!entrada || vistos.has(entrada.id)) continue;
    if (entrada.exata && casado !== entrada.forma) continue;
    vistos.add(entrada.id);
    juntarTexto(corte, achado.index);
    pedacos.push({ tipo: 'termo', texto: casado, id: entrada.id });
    corte = achado.index + casado.length;
  }
  juntarTexto(corte, texto.length);
  return pedacos;
}
