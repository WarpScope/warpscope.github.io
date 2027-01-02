// Serve: chão — a abertura que pode ver a galáxia nasce com a camada WebGPU na carga, e a que não pode não
import { describe, expect, it } from 'vitest';
import type { NamedStar } from '../config';

// a cadeia do filme lê a URL da página no escopo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const {
  cenaDaAbertura,
  chegadaDaVisita,
  comOLugarDe,
  enderecoDaEntrada,
  entradaPedida,
  lerChegada,
  partidaTocaOFilme,
  portasDaEntrada,
  semFolgaNoTeto,
  semPortaDaEntrada,
  vazaoDosCatalogos,
} = await import('./abertura');
const { camadaWebgpuQuerida } = await import('../world/galaxy');
const { FILMES_EM_CARTAZ } = await import('../cinematic/filme');

const nasce = (search: string) =>
  camadaWebgpuQuerida(
    cenaDaAbertura(search, (foco) =>
      foco === 'Sirius'
        ? { tipo: 'estrela', estrela: { n: 'Sirius', x: 2.6, y: 0, z: 0 } as NamedStar }
        : foco === 'saturn'
          ? { tipo: 'corpo', corpo: { id: 'saturn', nome: 'Saturno', classe: 'planeta', rUA: 9.5 } }
          : foco === 'trappist-1e'
            ? { tipo: 'corpo', corpo: { id: 'trappist-1e', nome: 'TRAPPIST-1 e', classe: 'exoplaneta', rUA: 12.47 * 206264.8 } }
            : foco === 'sem-meta'
              ? { tipo: 'corpo', corpo: { id: 'sem-meta', nome: 'Sem meta', classe: 'exoplaneta', rUA: Number.NaN } }
              : null
    )
  );

describe('a cena em que a visita abre, lida na carga (19/11/2026)', () => {
  it('a mesma precedência do useDirector: ?pos= > Atlas/?foco= > o filme em cena', () => {
    // a abertura padrão é o galáctico na intro, e o ?t= dele: nasce na carga
    expect(nasce('')).toBe(true);
    expect(nasce('?t=20')).toBe(true);
    // os filmes sem galáxia a revelar, na intro ou tocando: não nasce
    expect(nasce('?filme=solar')).toBe(false);
    expect(nasce('?filme=estelar&t=100&play=1')).toBe(false);
    // voo livre e Atlas: pela distância, e eles ganham do filme
    expect(nasce('?pos=0,0,3000&filme=solar')).toBe(true);
    expect(nasce('?pos=0,0,0.001&t=150')).toBe(false);
    expect(nasce('?atlas=1&t=150')).toBe(false);
    expect(nasce('?foco=Sirius')).toBe(true);
    expect(nasce('?atlas=1&foco=saturn')).toBe(false);
  });

  it('o link de um exoplaneta nasce com a camada na carga, e um rUA sem número fica em casa', () => {
    expect(nasce('?foco=trappist-1e')).toBe(true);
    expect(nasce('?foco=sem-meta')).toBe(false);
  });
});

// auditoria rodada 3 (1b.3): o lugar do "Tentar novamente" sai do endereço na chegada
describe('a partida que toca o filme (19/12): a regra do play do fim da carga, lida também pelo App', () => {
  it('os narrados e os que saíram do cartaz já abrem em cena pelo link sozinho; os outros, na capa', () => {
    expect(partidaTocaOFilme('?filme=luz', '')).toBe(true);
    expect(partidaTocaOFilme('?filme=luz&lang=pt', '')).toBe(true);
    expect(partidaTocaOFilme('?filme=luz&atlas=1', '')).toBe(false);
    expect(partidaTocaOFilme('?filme=luz&foco=saturn', '')).toBe(false);
    expect(partidaTocaOFilme('?filme=luz&entrada=terra', '')).toBe(false);
    expect(partidaTocaOFilme('?filme=luz', '?filme=luz&pos=0,0,3000')).toBe(false);
    for (const id of ['vida', 'solar', 'estelar']) expect(partidaTocaOFilme(`?filme=${id}`, ''), id).toBe(true);
    for (const id of FILMES_EM_CARTAZ.filter((id) => id !== 'luz' && id !== 'vida')) {
      expect(partidaTocaOFilme(`?filme=${id}`, ''), id).toBe(false);
    }
    expect(cenaDaAbertura('?filme=luz', () => null).fase).toBe('journey');
    expect(cenaDaAbertura('?filme=endereco', () => null).fase).toBe('intro');
  });

  it('toca com ?t= ou ?play= sem lugar e sem Atlas; o lugar vem do endereço como chegou', () => {
    expect(partidaTocaOFilme('?filme=luz&play=1', '?filme=luz&play=1')).toBe(true);
    expect(partidaTocaOFilme('?filme=luz&t=30&play=1', '')).toBe(true);
    expect(partidaTocaOFilme('?t=20', '')).toBe(true);
    expect(partidaTocaOFilme('?play=', '')).toBe(false);
    expect(partidaTocaOFilme('?atlas=1&t=150', '')).toBe(false);
    expect(partidaTocaOFilme('?foco=saturn&play=1', '')).toBe(false);
    expect(partidaTocaOFilme('?play=1', '?pos=0,0,3000&play=1')).toBe(false);
    // um ?pos= inválido não é lugar: o filme toca
    expect(partidaTocaOFilme('?play=1', '?pos=1,2&play=1')).toBe(true);
  });
});

describe('a chegada da visita', () => {
  it('com a marca o endereço perde pos, look e recomeco; sem ela fica intacto', () => {
    const marcada = lerChegada('?filme=solar&pos=1,2,3&look=1,2,4&recomeco=1&q=alta');
    expect(marcada.comLugarDoRecomeco).toBe(true);
    expect(marcada.limpo).toBe('?filme=solar&q=alta');
    expect(marcada.search).toBe('?filme=solar&pos=1,2,3&look=1,2,4&recomeco=1&q=alta');
    expect(lerChegada('?pos=1,2,3&recomeco=1').limpo).toBe('');
    const aMao = lerChegada('?pos=1,2,3&look=1,2,4&fov=40');
    expect(aMao.comLugarDoRecomeco).toBe(false);
    expect(aMao.limpo).toBe('?pos=1,2,3&look=1,2,4&fov=40');
  });

  it('é lida uma vez, limpa a barra só então, e a carga segue vendo o lugar', () => {
    const gravados: string[] = [];
    Object.assign(window, {
      location: { search: '?pos=0,0,3000&recomeco=1', pathname: '/mar/', hash: '#x' },
      history: { replaceState: (_: unknown, __: string, url: string) => gravados.push(url) },
    });
    expect(chegadaDaVisita().comLugarDoRecomeco).toBe(true);
    expect(chegadaDaVisita().search).toBe('?pos=0,0,3000&recomeco=1');
    expect(gravados).toEqual(['/mar/#x']);
  });

  // auditoria da entrada na Terra (14/12): ao acabar a chegada a porta sai do endereço, o resto fica
  it('o endereço perde só a porta da entrada, e nada muda sem ela', () => {
    expect(semPortaDaEntrada('?entrada=terra&lang=pt&q=performance')).toBe('?lang=pt&q=performance');
    expect(semPortaDaEntrada('?entrada=terra')).toBe('');
    expect(semPortaDaEntrada('?lang=pt')).toBeNull();
  });

  // auditoria da entrada na Terra (14/12): a placa que cai na chegada recomeça pela entrada
  it('o recomeço da chegada volta à porta da entrada, sem o lugar a 408 km', () => {
    const lugar = new URL(
      'https://x.test/?lang=pt&atlas=1&foco=terra&ver=corpo&d=1.064&cam=0.3,-0.5,-0.6,0.3,1.1,1&anel=1&jd=2461382.548&t=12&play=1&q=alta'
    );
    const volta = enderecoDaEntrada(lugar);
    expect(entradaPedida(volta.search)).toBe('terra');
    expect([...volta.searchParams.keys()].sort()).toEqual(['entrada', 'lang', 'q']);
  });

  // a lente da entrada é a da pose do nível: trocar para Performance na chegada a solta
  it('a pose leve não força lente; a Alta e o Cinema, a redonda', () => {
    expect(portasDaEntrada(16 / 9, 'performance').lente).toBeUndefined();
    expect(portasDaEntrada(16 / 9, 'alta').lente).toBe('redonda');
    expect(portasDaEntrada(16 / 9, 'cinema').lente).toBe('redonda');
  });
});

describe('o endereço de uma volta (useHistorico)', () => {
  it('traz o lugar da entrada antiga e fica com as preferências de agora', () => {
    expect(comOLugarDe('?lang=en&luz=real&foco=venus&d=3&filme=solar', '?entrada=terra&d=9&luz=assistida')).toBe(
      '?lang=en&luz=real&d=9&entrada=terra'
    );
    expect(comOLugarDe('?foco=venus', '')).toBe('');
  });
});

describe('a capa da chegada não espera a Terra que não chega no teto', () => {
  const o = 'https://x.io';
  const r = (caminho: string, startTime: number, responseEnd: number, transferSize: number) => ({
    name: `${o}${caminho}`,
    startTime,
    responseEnd,
    transferSize,
  });
  it('mede a vazão na janela dos catálogos, e sem dado confiável não mede', () => {
    const cat = [r('/data/stars.bin.gz', 0, 10000, 1_000_000), r('/data/galaxy/dust-density.bin.gz', 0, 8000, 500_000)];
    // o de outra origem e o que passa da janela não contam
    const resto = [r('/assets/a.js', 100, 900, 500_000), r('/x.webp', 9000, 12000, 9e9), { ...r('/y', 1, 2, 9e9), name: 'https://n.gov/y' }];
    expect(vazaoDosCatalogos([...cat, ...resto], o)).toBe(200);
    expect(vazaoDosCatalogos([{ ...cat[0], transferSize: 0 }, cat[1]], o)).toBeNull();
    expect(vazaoDosCatalogos([r('/data/stars.bin.gz', 0, 300, 1e6)], o)).toBeNull();
    expect(vazaoDosCatalogos(resto, o)).toBeNull();
  });
  it('sai cedo só quando o lote pede mais que o dobro do que resta do teto', () => {
    // 9 MB a 1 MB/s: 9 s, contra 2 × 3 s
    expect(semFolgaNoTeto(9e6, 1000, Number.NaN, 3000)).toBe(true);
    // já descendo há 4 s: faltam 5 s, menos que 6
    expect(semFolgaNoTeto(9e6, 1000, 4000, 3000)).toBe(false);
    // a mesma conta com o teto acabando: 5 s contra 2 × 2 s
    expect(semFolgaNoTeto(9e6, 1000, 4000, 2000)).toBe(true);
    // rede boa, sem vazão, sem lote ou teto vencido: o comportamento de hoje
    expect(semFolgaNoTeto(9e6, 100_000, Number.NaN, 3000)).toBe(false);
    expect(semFolgaNoTeto(9e6, null, Number.NaN, 3000)).toBe(false);
    expect(semFolgaNoTeto(0, 1000, Number.NaN, 3000)).toBe(false);
    expect(semFolgaNoTeto(9e6, 1000, Number.NaN, 0)).toBe(false);
  });
});
