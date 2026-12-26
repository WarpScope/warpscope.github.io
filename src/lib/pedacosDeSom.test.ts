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

  const tudo = arquivo('voz/guia-luz-en.m4a');
  const terminaCom = (posto: Uint8Array, de: number, ate: number) =>
    Buffer.from(posto.slice(de - ate)).equals(tudo.subarray(de, ate));
  type Pedido = { de: number; ate: number; semCache: boolean; signal: AbortSignal };

  /** a faixa ligada a um servidor de mentira; `postos` é o que chegou ao tocador */
  const montar = (servidor: (p: Pedido, n: number) => Response | Promise<Response>) => {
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
          buffered: { length: 0 },
          appendBuffer: (b: Uint8Array) => postos.push(b),
        });
      }
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:som');
    const desistir = vi.fn();
    const som = new PedacosDeSom({} as HTMLAudioElement, 'voz.m4a', desistir);
    return { som, pedidos, postos, desistir };
  };
  const trecho = ({ de, ate }: Pedido, etiqueta: string, de_ = tudo) =>
    new Response(de_.slice(de, ate), {
      status: 206,
      headers: { ETag: `"${etiqueta}"`, 'Content-Range': `bytes ${de}-${ate - 1}/${de_.length}` },
    });
  const inteiro = (etiqueta: string) => new Response(tudo.slice(), { status: 200, headers: { ETag: `"${etiqueta}"` } });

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

  describe('com o site publicado de novo no meio do filme (200 no lugar do trecho)', () => {
    const abrir = async (depois: (p: Pedido, n: number) => Response | Promise<Response>) => {
      const m = montar((p, n) => (n === 1 ? trecho(p, 'a') : depois(p, n)));
      m.som.abastecer(0);
      await vi.waitFor(() => expect(m.postos).toHaveLength(1));
      m.som.abastecer(100);
      return m;
    };

    it('o mesmo arquivo com etiqueta nova: um pedido só, sem cache, e o som entra', async () => {
      const { som, pedidos, postos, desistir } = await abrir((p, n) => (n === 2 ? inteiro('b') : trecho(p, 'b')));
      await vi.waitFor(() => expect(postos).toHaveLength(2));
      const [, falhou, denovo, cabeca] = pedidos;
      expect(denovo).toMatchObject({ de: falhou.de, ate: falhou.ate, semCache: true });
      expect(cabeca).toMatchObject({ de: 0, ate: 65536, semCache: true });
      expect(terminaCom(postos[1], falhou.de, falhou.ate)).toBe(true);
      // a etiqueta nova passou a ser a conhecida: o seguinte é um pedido comum
      som.abastecer(100);
      await vi.waitFor(() => expect(postos).toHaveLength(3));
      expect(pedidos).toHaveLength(5);
      expect(pedidos[4].semCache).toBe(false);
      expect(desistir).not.toHaveBeenCalled();
    });

    const outro = tudo.slice();
    outro[40000] ^= 1;
    const curto = tudo.slice(0, -1);
    it.each<[string, number, (p: Pedido, n: number) => Response]>([
      ['200 de novo', 3, () => inteiro('b')],
      ['o arquivo mudou', 4, (p, n) => (n === 2 ? inteiro('b') : trecho(p, 'b', outro))],
      ['o arquivo mudou e o trecho veio como 206 comum', 3, (p) => trecho(p, 'b', outro)],
      ['o total mudou com a mesma etiqueta', 4, (p, n) => (n === 2 ? inteiro('a') : trecho(p, n === 3 ? 'a' : 'b', curto))],
      ['outra publicação entre os dois pedidos', 4, (p, n) => (n === 2 ? inteiro('b') : trecho(p, n === 3 ? 'b' : 'c'))],
      ['veio outro intervalo', 3, (p, n) => (n === 2 ? inteiro('b') : trecho({ ...p, de: p.de + 1, ate: p.ate + 1 }, 'b'))],
      ['sem etiqueta que prove', 3, (p, n) => (n === 2 ? inteiro('b') : new Response(tudo.slice(p.de, p.ate), { status: 206 }))],
    ])('%s: nada entra, e a faixa volta ao arquivo inteiro', async (_, quantos, servidor) => {
      const { pedidos, postos, desistir } = await abrir(servidor);
      await vi.waitFor(() => expect(desistir).toHaveBeenCalledOnce());
      expect(pedidos).toHaveLength(quantos);
      expect(postos).toHaveLength(1);
    });

    it.each([3, 4])('o filme salta durante o pedido %i: ele é cortado, nada entra, e o lugar novo é pedido', async (preso) => {
      const { som, pedidos, postos, desistir } = await abrir((p, n) => {
        if (n === 2) return inteiro('b');
        if (n !== preso) return trecho(p, 'b');
        return new Promise((_, corta) => p.signal.addEventListener('abort', () => corta(p.signal.reason)));
      });
      await vi.waitFor(() => expect(pedidos).toHaveLength(preso));
      som.abastecer(200);
      expect(pedidos[preso - 1].signal.aborted).toBe(true);
      await vi.waitFor(() => {
        som.abastecer(200);
        expect(postos).toHaveLength(2);
      });
      const novo = pedidos[preso];
      expect(novo.de).toBeGreaterThan(pedidos[1].ate);
      expect(terminaCom(postos[1], novo.de, novo.ate)).toBe(true);
      expect(desistir).not.toHaveBeenCalled();
    });
  });
});
