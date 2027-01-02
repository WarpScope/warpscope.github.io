import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fragmento, lerIndice, marcado, PedacosDeSom, pedirTrecho, temAte } from './pedacosDeSom';

const arquivo = (nome: string) => new Uint8Array(readFileSync(new URL(`../assets/${nome}`, import.meta.url)));

describe('o m4a em pedaços', () => {
  it.each([
    ['voz/guia-luz-en.m4a', 299], ['musica/luz-com-voz.m4a', 299], ['musica/luz-inteira.m4a', 299],
    ['voz/guia-vida-en.m4a', 278], ['musica/vida-com-voz.m4a', 278], ['musica/vida-inteira.m4a', 278],
  ] as const)(
    '%s: o índice cabe no começo do arquivo e os quadros o cobrem até o último byte',
    (nome, duracao) => {
      const tudo = arquivo(nome);
      const indice = lerIndice(tudo.slice(0, 65536));
      expect(indice.inicio.at(-1)).toBe(tudo.length);
      expect(indice).toMatchObject({ amostrasPorSegundo: 48000, aquecimento: 1024, duracao });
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

  const tudo = arquivo('voz/guia-luz-en.m4a');
  const terminaCom = (posto: Uint8Array, de: number, ate: number) =>
    Buffer.from(posto.slice(de - ate)).equals(tudo.subarray(de, ate));
  type Pedido = { de: number; ate: number; semCache: boolean; signal: AbortSignal };

  const COM_MARCA = './assets/guia-luz-en-B-AF-FJ4.m4a';
  const SEM_MARCA = '/src/assets/voz/guia-luz-en.m4a';

  /** o trecho que o tocador diz ter na mão */
  let faixa: [number, number] | null = null;
  beforeEach(() => {
    faixa = null;
  });

  /** a faixa ligada a um servidor de mentira; `postos` é o que chegou ao tocador */
  const montar = (servidor: (p: Pedido, n: number) => Response | Promise<Response>, url = COM_MARCA) => {
    const pedidos: Pedido[] = [];
    vi.stubGlobal('fetch', async (_: string, { headers, cache, signal }: RequestInit & { headers: { Range: string }; signal: AbortSignal }) => {
      const [de, ate] = headers.Range.slice(6).split('-').map(Number);
      const p = { de, ate: ate + 1, semCache: cache === 'no-store', signal };
      return servidor(p, pedidos.push(p));
    });
    const postos: Uint8Array[] = [];
    vi.stubGlobal(
      'MediaSource',
      class {
        readyState = 'open';
        addSourceBuffer = () => ({
          buffered: {
            get length() {
              return faixa ? 1 : 0;
            },
            start: () => faixa![0],
            end: () => faixa![1],
          },
          appendBuffer: (b: Uint8Array) => postos.push(b),
        });
      }
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:som');
    const desistir = vi.fn();
    const som = new PedacosDeSom({} as HTMLAudioElement, url, desistir);
    return { som, pedidos, postos, desistir };
  };
  const trecho = ({ de, ate }: Pedido, etiqueta: string, de_ = tudo) =>
    new Response(de_.slice(de, ate), {
      status: 206,
      headers: { ETag: `"${etiqueta}"`, 'Content-Range': `bytes ${de}-${ate - 1}/${de_.length}` },
    });
  const inteiro = (etiqueta: string) => new Response(tudo.slice(), { status: 200, headers: { ETag: `"${etiqueta}"` } });

  it('só o nome que o build dá prova o conteúdo; o do disco, não', () => {
    expect(marcado(COM_MARCA)).toBe(true);
    for (const nome of ['voz/guia-luz-en', 'musica/luz-com-voz', 'musica/luz-inteira', 'voz/guia-vida-en', 'musica/vida-com-voz', 'musica/vida-inteira']) expect(marcado(`/src/assets/${nome}.m4a`)).toBe(false);
  });

  it('é um só por vez no mesmo arquivo, e não repete o que veio com o índice', async () => {
    const { som, pedidos, postos, desistir } = montar((p) => trecho(p, 'a'));
    som.abastecer(0);
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(1));
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(2));
    const { inicio } = lerIndice(tudo.slice(0, 65536));
    const fim = pedidos[1].ate;
    expect(pedidos.map(({ de, ate, semCache }) => [de, ate, semCache])).toEqual([[0, 65536, false], [65536, fim, false]]);
    // o som entra inteiro, do primeiro byte ao fim do trecho
    expect(terminaCom(postos[1], inicio[0], fim)).toBe(true);
    expect(desistir).not.toHaveBeenCalled();
  });

  it('antes de o filme andar só o primeiro pedaço é pedido; andando, segue adiante', async () => {
    const { som, pedidos, postos } = montar((p) => trecho(p, 'a'));
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(1));
    som.abastecer(0);
    await vi.waitFor(() => expect(postos).toHaveLength(2));
    expect(som.passos).toBeGreaterThanOrEqual(2);
    faixa = [0, 20];
    som.abastecer(0);
    expect(pedidos).toHaveLength(2);
    som.abastecer(0.1);
    expect(pedidos).toHaveLength(3);
    expect(pedidos[2].de).toBeGreaterThan(pedidos[1].de);
  });

  describe('com o site publicado de novo no meio do filme (200 no lugar do trecho)', () => {
    const abrir = async (depois: (p: Pedido, n: number) => Response | Promise<Response>, url?: string) => {
      const m = montar((p, n) => (n === 1 ? trecho(p, 'a') : depois(p, n)), url);
      m.som.abastecer(0);
      await vi.waitFor(() => expect(m.postos).toHaveLength(1));
      m.som.abastecer(100);
      return m;
    };

    it('endereço com marca: um pedido a mais, sem cache, e o som entra; na publicação seguinte também', async () => {
      const { som, pedidos, postos, desistir } = await abrir((p, n) => (n === 2 ? inteiro('b') : n === 5 ? inteiro('c') : trecho(p, n < 5 ? 'b' : 'c')));
      for (const chegou of [2, 3, 4]) {
        await vi.waitFor(() => expect(postos).toHaveLength(chegou));
        if (chegou < 4) som.abastecer(100);
      }
      expect(pedidos.map((p) => p.semCache)).toEqual([false, false, true, false, false, true]);
      expect(pedidos[2]).toMatchObject({ de: pedidos[1].de, ate: pedidos[1].ate });
      expect(terminaCom(postos[1], pedidos[1].de, pedidos[1].ate)).toBe(true);
      expect(desistir).not.toHaveBeenCalled();
    });

    const curto = tudo.slice(0, -1);
    /** outro som com o mesmo começo e o mesmo tamanho: só o final muda */
    const outroFim = tudo.slice();
    outroFim[outroFim.length - 1] ^= 1;
    it.each<[string, number, string, (p: Pedido, n: number) => Response]>([
      ['200 de novo', 3, COM_MARCA, () => inteiro('b')],
      ['o total mudou', 3, COM_MARCA, (p, n) => (n === 2 ? inteiro('b') : trecho(p, 'b', curto))],
      ['veio outro intervalo', 3, COM_MARCA, (p, n) => (n === 2 ? inteiro('b') : trecho({ ...p, de: p.de + 1, ate: p.ate + 1 }, 'b'))],
      ['a resposta não diz o intervalo', 3, COM_MARCA, (p, n) => (n === 2 ? inteiro('b') : new Response(tudo.slice(p.de, p.ate), { status: 206 }))],
      ['o endereço saiu do ar', 2, COM_MARCA, () => new Response(null, { status: 404 })],
      ['sem marca e só o final mudou', 2, SEM_MARCA, () => inteiro('b')],
      ['sem marca, só o final mudou e veio como 206 comum', 2, SEM_MARCA, (p) => trecho(p, 'b', outroFim)],
    ])('%s: nada entra, e a faixa volta ao arquivo inteiro', async (_, quantos, url, servidor) => {
      const { pedidos, postos, desistir } = await abrir(servidor, url);
      await vi.waitFor(() => expect(desistir).toHaveBeenCalledOnce());
      expect(pedidos).toHaveLength(quantos);
      expect(postos).toHaveLength(1);
    });

    it('o filme salta durante o novo pedido: ele é cortado, nada entra, e o lugar novo é pedido', async () => {
      const { som, pedidos, postos, desistir } = await abrir((p, n) => {
        if (n === 2) return inteiro('b');
        if (n !== 3) return trecho(p, 'b');
        return new Promise((_, corta) => p.signal.addEventListener('abort', () => corta(p.signal.reason)));
      });
      await vi.waitFor(() => expect(pedidos).toHaveLength(3));
      som.abastecer(200);
      expect(pedidos[2].signal.aborted).toBe(true);
      await vi.waitFor(() => {
        som.abastecer(200);
        expect(postos).toHaveLength(2);
      });
      expect(pedidos[3].de).toBeGreaterThan(pedidos[1].ate);
      expect(terminaCom(postos[1], pedidos[3].de, pedidos[3].ate)).toBe(true);
      expect(desistir).not.toHaveBeenCalled();
    });
  });
});
