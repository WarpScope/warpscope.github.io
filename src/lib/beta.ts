// ============================================================
// AS PORTAS DE BETA (item 90 cravou o padrão; item 109 é a primeira).
// Moram FORA dos arquivos governados do selo de propósito, com a
// doutrina dele (29/08): rotulagem é ponto de vista, não assunto de
// honestidade declarada — "a realidade está nos olhos de quem vê". A
// porta existe para o link reproduzir a vista; o catálogo dela é este
// arquivo e o item no PENDENCIAS.
// ============================================================

/** `?r3d=1` — os rótulos 3D (beta, item 109). */
export function lerPortaRotulos3d(query: URLSearchParams): boolean {
  return query.get('r3d') === '1';
}

/** O toque novo (o chão acompanha o dedo) é o padrão desde 29/12; `?toque=anterior` traz o de antes. */
export function lerPortaToque(query: URLSearchParams): boolean {
  return query.get('toque') !== 'anterior';
}

/** O granulado de filme é o padrão; `?grao=0` o desliga (31/12/2026, escolha dele). */
export function lerPortaGrao(query: URLSearchParams): boolean {
  return query.get('grao') !== '0';
}
