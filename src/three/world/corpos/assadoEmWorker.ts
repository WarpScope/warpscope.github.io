// ============================================================
// O TRABALHADOR DO ASSADO DAS PEDRAS: a mesma conta da página
// (`assarTudo`, ~2 s de CPU), fora da linha principal. O lado de fora é
// `prepararPedrasDoFilme`; se ele não sobe ou morre, a página assa em
// fatias, como sempre assou.
// ============================================================
import { assarTudo } from './pedrasDoAnel';

onmessage = () => {
  const a = assarTudo();
  postMessage(a, {
    transfer: [
      a.campo.envelope, a.campo.gradiente, a.campo.lido, a.grao.dado, a.longe.dado,
      ...a.formas.flatMap((f) => [f.posicao, f.indice, f.dado]),
      ...a.ordens.flatMap((o) => Object.values(o)),
      ...a.celulas.flatMap((c) => Object.values(c)),
    ].map((v: ArrayBufferView<ArrayBuffer>) => v.buffer),
  });
};
