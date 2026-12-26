import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fragmento, lerIndice, PedacosDeSom, pedirTrecho, temAte } from './pedacosDeSom';

const arquivo = (nome: string) => new Uint8Array(readFileSync(new URL(`../assets/${nome}`, import.meta.url)));

describe('o m4a em pedaços', () => {
  it.each(['voz/guia-luz-en.m4a', 'musica/luz-com-voz.m4a', 'musica/luz-inteira.m4a'])(
    '%s: o índice cabe no começo do arquivo e os quadros o cobrem até o último byte',
    (nome) => {
      const tudo = arquivo(nome);
      const indice = lerIndice(tudo.slice(0, 65536));
      expect(indice.inicio.at(-1)).toBe(tudo.length);
      expect(indice).toMatchObject({ amostrasPorSegundo: 48000, aquecimento: 1024, duracao: 299 });
    }
  );

  it('o fragmento leva os bytes intactos e diz onde eles começam', () => {
    const tudo = arquivo('voz/guia-luz-en.m4a');
    const indice = lerIndice(tudo.slice(0, 65536));
    const bytes = tudo.slice(indice.inicio[1000], indice.inicio[1010]);
    const f = fragmento(indice, 1000, 1010, bytes);
    const v = new DataView(f.buffer);
    const moof = v.getUint32(0);
    expect(v.getUint32(moof)).toBe(bytes.length + 8);
    expect(f.slice(moof + 8)).toEqual(bytes);
    const texto = String.fromCharCode(...f.slice(0, moof));
    expect(v.getUint32(texto.indexOf('tfdt') + 8)).toBe(1000 * 1024);
    // o deslocamento do `trun` aponta para o primeiro byte do som
    expect(v.getUint32(texto.indexOf('trun') + 12)).toBe(moof + 8);
  });

  it('diz até onde há som sem buraco', () => {
    const faixas = { length: 2, start: (i: number) => [0, 20][i], end: (i: number) => [5, 30][i] } as TimeRanges;
    expect(temAte(faixas, 3)).toBe(5);
    expect(temAte(faixas, 10)).toBe(10);
    expect(temAte(faixas, 21)).toBe(30);
  });
});

describe('o pedido de um trecho', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('preso sem resposta, é repetido ao lado uma vez; respondido a tempo, não', async () => {
    vi.useFakeTimers();
    const resposta = {} as Response;
    const buscar = vi.fn<typeof fetch>().mockReturnValueOnce(new Promise(() => {})).mockResolvedValue(resposta);
    vi.stubGlobal('fetch', buscar);
    const { signal } = new AbortController();
    const preso = pedirTrecho('voz.m4a', 0, 100, signal);
    await vi.advanceTimersByTimeAsync(5900);
    expect(buscar).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(await preso).toBe(resposta);
    expect(buscar.mock.calls.map(([, o]) => o)).toEqual([
      { headers: { Range: 'bytes=0-99' }, signal, cache: undefined },
      { headers: { Range: 'bytes=0-99' }, signal, cache: 'no-store' },
    ]);
    await pedirTrecho('voz.m4a', 100, 200, signal);
    await vi.advanceTimersByTimeAsync(20000);
    expect(buscar).toHaveBeenCalledTimes(3);
  });

  it('é um só por vez no mesmo arquivo, e não repete o que veio com o índice', async () => {
    const tudo = arquivo('voz/guia-luz-en.m4a');
    const pedidos: number[][] = [];
    vi.stubGlobal('fetch', async (_: string, { headers }: { headers: { Range: string } }) => {
      const [de, ate] = headers.Range.slice(6).split('-').map(Number);
      pedidos.push([de, ate + 1]);
      return new Response(tudo.slice(de, ate + 1), { status: 206 });
    });
    const postos: Uint8Array[] = [];
    vi.stubGlobal(
      'MediaSource',
      class {
        readyState = 'open';
        addSourceBuffer = () => ({
          buffered: { length: 0 },
          appendBuffer: (b: Uint8Array) => postos.push(b),
        });
      }
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:som');
    const desistir = vi.fn();
    const som = new PedacosDeSom({} as HTMLAudioElement, 'voz.m4a', desistir);
    som.abastecer(0);
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(1));
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(2));
    const { inicio } = lerIndice(tudo.slice(0, 65536));
    const fim = pedidos[1][1];
    expect(pedidos).toEqual([[0, 65536], [65536, fim]]);
    // o som entra inteiro, do primeiro byte ao fim do trecho
    expect(postos[1].slice(-(fim - inicio[0]))).toEqual(tudo.slice(inicio[0], fim));
    expect(desistir).not.toHaveBeenCalled();
  });
});
