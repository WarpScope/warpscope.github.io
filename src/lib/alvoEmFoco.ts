/**
 * O ALVO EM FOCO (fase 3.1, 01/12/2026): O QUE a escada anuncia — o que a
 * barra, a ficha e o link mostram —, dito por classe e id de tabela. O NOME
 * é só texto de tela e muda com a língua; quem pergunta "ainda é o mesmo
 * alvo?" compara isto, nunca o nome.
 *
 * Lua e anéis são `corpo` (o degrau diz QUÃO PERTO); o id da estrela é o
 * `n` do catálogo, igual nas duas línguas.
 */
export interface AlvoEmFoco {
  classe: 'corpo' | 'lugar' | 'sonda' | 'cometa' | 'exoplaneta' | 'estrela';
  id: string;
}

/** a chave interna única do alvo — `classe:id`, para toda classe */
export function chaveDoAlvo(alvo: AlvoEmFoco): string {
  return `${alvo.classe}:${alvo.id}`;
}

/** o id do CORPO em foco (lua e anéis incluídos); `null` nas outras classes */
export function corpoDoAlvo(alvo: AlvoEmFoco | null): string | null {
  return alvo?.classe === 'corpo' ? alvo.id : null;
}
