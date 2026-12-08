// ============================================================
// O TRABALHADOR DA DECODIFICAÇÃO DAS IMAGENS DOS CORPOS: a mesma
// `createImageBitmap`, com as opções que a página manda (as três de
// `carregarPelaRede`, em `texturas.ts`), fora da linha principal — a
// virada `flipY` de um 8192×4096 prendia a linha 118–220 ms (vol23,
// 08/12). O bitmap volta TRANSFERIDO, não copiado. O lado de fora é
// `decodificar`, em `texturas.ts`, com a linha principal de reserva.
// ============================================================

export interface PedidoDeDecodificacao {
  id: number;
  bytes: Blob;
  opcoes: ImageBitmapOptions;
}

export type RespostaDaDecodificacao =
  | { id: number; bitmap: ImageBitmap }
  | { id: number; erro: string };

// exceção de `onmessage` assíncrono não chega ao `onerror` da página:
// ela volta como mensagem, e a página decodifica aquela imagem na linha
onmessage = async (e: MessageEvent<PedidoDeDecodificacao>) => {
  const { id, bytes, opcoes } = e.data;
  try {
    const bitmap = await createImageBitmap(bytes, opcoes);
    postMessage({ id, bitmap } satisfies RespostaDaDecodificacao, { transfer: [bitmap] });
  } catch (erro) {
    postMessage({ id, erro: String(erro) } satisfies RespostaDaDecodificacao);
  }
};
