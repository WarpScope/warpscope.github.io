// Módulo puro — sem three, sem React, sem Director — porque quem lê a
// tabela vai do motor ao painel, passando por `atlasConfig.ts`, que não
// importa three. Os tipos do engine entram só como `import type`.
import type { ChaveDeTexto } from '../../lib/idioma';
import type { EstadoDaQualidade, QualityPreset } from './engine';

/**
 * A TABELA DOS CONTROLES FORÇADOS (fase 3.2, 01/12/2026) — um controle
 * da gaveta Avançado cujo valor é uma escolha à mão ou `null` (o do
 * preset). Uma linha por controle, e dela saem a porta de URL, o texto do
 * painel, a régua do "Personalizado" (`foraDoPreset`), a lista que o
 * clique do selo solta (`FORCADOS_QUE_O_CLIQUE_SOLTA`) e o verbo único na
 * fronteira (`Director.forcar`, `trocar` no gancho, `onForcar` no
 * painel). O que é de cada controle fica fora dela: o `aplicarX` do
 * motor, a regra do selo, onde a fileira aparece. Piloto com as
 * partículas; os outros sete do mesmo molde ainda andam pelo caminho
 * velho (fatia 3.2b).
 */
interface LinhaDeControleForcado {
  /** os valores aceitos, na ordem dos botões — e os únicos que a porta deixa passar */
  valores: readonly string[];
  /** o campo do preset que dá o valor do tier (o mesmo nome no estado publicado) */
  campo: keyof QualityPreset & keyof EstadoDaQualidade;
  /** o nome da fileira e a dica do "?" */
  rotulo: ChaveDeTexto;
  dica: ChaveDeTexto;
  /** o prefixo do texto de cada valor: `${textoDoValor}${valor}` */
  textoDoValor: string;
}

export const CONTROLES_FORCADOS = {
  particulas: {
    valores: ['todas', 'metade', 'quarto'],
    campo: 'particulas',
    rotulo: 'ajustes.particulasControle',
    dica: 'ajustes.particulasNota',
    textoDoValor: 'ajustes.particulas.',
  },
} as const satisfies Record<string, LinhaDeControleForcado>;

/** a chave de um controle — a mesma da URL e do selo */
export type ChaveDeControle = keyof typeof CONTROLES_FORCADOS;
export type ValorDeControle<K extends ChaveDeControle> =
  (typeof CONTROLES_FORCADOS)[K]['valores'][number];
export type ControlesForcados = { [K in ChaveDeControle]: ValorDeControle<K> | null };

export const CHAVES_DE_CONTROLE = Object.keys(CONTROLES_FORCADOS) as ChaveDeControle[];

export const ehChaveDeControle = (chave: string): chave is ChaveDeControle =>
  Object.hasOwn(CONTROLES_FORCADOS, chave);

/** chave do controle → campo do estado, a lista que o selo espalha na dele */
export const CAMPOS_DOS_CONTROLES = Object.fromEntries(
  CHAVES_DE_CONTROLE.map((k) => [k, CONTROLES_FORCADOS[k].campo])
) as { readonly [K in ChaveDeControle]: (typeof CONTROLES_FORCADOS)[K]['campo'] };

/** a lei da porta de cada controle, no contrato de `lerPortaGas`: comparação por literal */
export function lerPortaDoControle<K extends ChaveDeControle>(
  chave: K,
  bruto: string | null | undefined
): ValorDeControle<K> | null {
  const valores: readonly ValorDeControle<K>[] = CONTROLES_FORCADOS[chave].valores;
  return valores.find((v) => v === bruto) ?? null;
}
