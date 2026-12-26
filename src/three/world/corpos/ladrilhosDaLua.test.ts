import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GRADE_DA_LUA, OrcamentoLRU, chaveDoLadrilho, direcaoDe, limitesDoLadrilho, selecionarLadrilhos, type VistaDosLadrilhos,
} from '../../../lib/atlas/gradeDeLadrilhos';
import {
  IndiceDaLua, LADRILHO_DA_LUA_VERT, PERFIL_DA_LUA, PRAZO_DA_ORIGEM_S, TROCAS_DO_LADRILHO_DA_LUA, canaisDaLua, criarLadrilhosDaLua, fragDoLadrilhoDaLua,
} from './ladrilhosDaLua';
import type { LadrilhosDoCorpo } from './ladrilhosDoCorpo';
import { LUA_FRAG } from './lua';
import { VezDaImagem } from './texturas';

const SOL = new THREE.Vector3(1, 0, 0);
const assentar = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

/** a câmera olhando para o centro, sobre o ponto pedido */
function vistaSobre(lon: number, lat: number, distancia: number, pxPorRadiano = 1800): VistaDosLadrilhos {
  const d = direcaoDe(lon, lat);
  return {
    posicao: [d[0] * distancia, d[1] * distancia, d[2] * distancia], eixo: [-d[0], -d[1], -d[2]], meioAngulo: 0.5, pxPorRadiano,
  };
}

const vivos: LadrilhosDoCorpo[] = [];
afterEach(() => { for (const s of vivos.splice(0)) s.descartar(); });

function bancada(faixa: 'cinema' | 'padrao' | 'telefone' = 'cinema', falha: (url: string) => boolean = () => false) {
  const cena = new THREE.Group();
  const globo = new THREE.Texture();
  const material = new THREE.ShaderMaterial({ uniforms: { uMapaDia: { value: globo }, uMapaNormal: { value: null } } });
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(1), material);
  cena.add(superficie);
  const agora = { valor: 0 };
  const pedidos: string[] = [];
  const sinais: AbortSignal[] = [];
  const subidas: THREE.Texture[] = [];
  const sut = criarLadrilhosDaLua({
    pasta: 'p', faixa, superficie, material, fragmentShader: LUA_FRAG, vez: new VezDaImagem(),
    porta: {
      telefone: faixa === 'telefone',
      quemSobe: { initTexture: (t) => { subidas.push(t); } },
      buscar: async (url, init) => {
        pedidos.push(url);
        sinais.push(init.signal as AbortSignal);
        if (falha(url)) throw new Error('rede');
        return { ok: true, status: 200, blob: async () => ({}) as Blob } as Response;
      },
      decodificar: async () => ({ close() {} }) as unknown as ImageBitmap,
      agora: () => agora.valor,
    },
  });
  vivos.push(sut);
  const malhas = () => cena.children.filter((m): m is THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> =>
    m instanceof THREE.Mesh && m !== superficie && m.visible);
  let quadro = 0;
  const andar = async (vista: VistaDosLadrilhos | null, quadros: number) => {
    for (let i = 0; i < quadros; i++) {
      agora.valor += 16;
      sut.atualizar(vista, ++quadro, SOL);
      await assentar();
    }
  };
  return { sut, cena, superficie, globo, agora, pedidos, sinais, subidas, malhas, andar };
}

describe('o terreno medido da Lua', () => {
  it('as trocas no texto do globo casam uma vez cada, e a luz é a mesma', () => {
    for (const [ancora] of TROCAS_DO_LADRILHO_DA_LUA) expect(LUA_FRAG.split(ancora)).toHaveLength(2);
    const frag = fragDoLadrilhoDaLua(LUA_FRAG);
    const depoisDoAlbedo = (s: string) => s.slice(s.indexOf('float ls ='));
    expect(depoisDoAlbedo(frag)).toBe(depoisDoAlbedo(LUA_FRAG));
    expect(LADRILHO_DA_LUA_VERT).toContain('direcao * (1.0 + altura');
  });

  it('a altura chega à placa com o canal B, que é o passo dela: sem ele a Lua fica lisa', async () => {
    const b = bancada();
    await b.andar(vistaSobre(20, 0, 3), 60);
    const alturas = b.subidas.filter((t) => t.colorSpace === THREE.NoColorSpace);
    expect(alturas.length).toBeGreaterThan(0);
    expect(new Set(alturas.map((t) => t.format))).toEqual(new Set([THREE.RGBAFormat]));
  });

  it('cobre a Lua de qualquer lado: visível, oculto, polos e a emenda de 180°, com ladrilho em todo ponto à vista', () => {
    for (const [lon, lat] of [[0, 0], [180, 0], [-179.9, 10], [90, -45], [0, 89.9], [0, -89.9]] as const) {
      const { ladrilhos } = selecionarLadrilhos(GRADE_DA_LUA, vistaSobre(lon, lat, 1.05), {
        maxLadrilhos: PERFIL_DA_LUA.tetos.cinema.malhas, relevoMaximo: PERFIL_DA_LUA.relevoMaximo,
      });
      const contem = (x: number, y: number) => ladrilhos.filter((l) => {
        const j = limitesDoLadrilho(GRADE_DA_LUA, l);
        return x >= j.oeste && x < j.leste && y > j.sul && y <= j.norte;
      }).length;
      for (const [dx, dy] of [[0, 0], [3, 2], [-3, -2]] as const) {
        const y = Math.max(-89.99, Math.min(89.99, lat + dy));
        const x = ((lon + dx + 540) % 360) - 180;
        expect(contem(x, y), `${lon},${lat} + ${dx},${dy}`).toBe(1);
      }
      expect(Math.max(...ladrilhos.map((l) => l.nivel))).toBe(GRADE_DA_LUA.nivelMaximo);
    }
  });

  it('de longe já é a mesma Lua: troca o globo de uma vez, cor e altura juntas, e nunca volta a ele', async () => {
    const b = bancada();
    const longe = vistaSobre(20, 0, 6);
    await b.andar(longe, 4);
    for (const m of b.malhas()) {
      expect(m.material.uniforms.uPesoDaCor!.value).toBe(0);
      expect(m.material.uniforms.uPesoDaAltura!.value).toBe(0);
    }
    await b.andar(longe, 200);
    expect(b.malhas().length).toBeGreaterThan(0);
    expect(b.sut.cobreATela).toBe(true);
    expect(b.sut.assentados).toBe(true);
    // as 32 raízes dos dois canais ficam na placa: a volta inteira em órbita não mostra o globo
    for (let lon = 20; lon < 380; lon += 30) {
      await b.andar(vistaSobre(((lon + 180) % 360) - 180, 0, 6), 1);
      expect(b.sut.cobreATela, `lon ${lon}`).toBe(true);
    }
  });

  it('a chegada refina por fusão a partir do ladrilho que estava na tela, sem degrau', async () => {
    const b = bancada();
    for (const d of [6, 3]) await b.andar(vistaSobre(20, 0, d), 200);
    const vistos: number[] = [];
    for (let i = 0; i < 120; i++) {
      await b.andar(vistaSobre(20, 0, 1.3), 1);
      expect(b.sut.cobreATela).toBe(true);
      for (const m of b.malhas()) {
        const u = m.material.uniforms;
        if (u.uMisturaDaAltura!.value < 1) {
          vistos.push(u.uMisturaDaAltura!.value);
          expect(u.uMapaDaAlturaAnterior!.value).toBeTruthy();
          expect(u.uMapaDaAlturaAnterior!.value).not.toBe(u.uMapaDaAltura!.value);
        }
      }
    }
    expect(Math.min(...vistos)).toBe(0);
    expect(Math.max(...vistos)).toBeGreaterThan(0.8);
    expect(b.sut.assentados).toBe(true);
  });

  it('o telefone fica no orçamento dele, com o relevo inteiro ao alcance', async () => {
    const b = bancada('telefone');
    await b.andar(vistaSobre(20, 0, 1.2, 900), 300);
    expect(b.malhas().length).toBeLessThanOrEqual(PERFIL_DA_LUA.tetos.telefone.malhas);
    expect((b.sut as unknown as { orcamento: OrcamentoLRU }).orcamento.bytes).toBeLessThanOrEqual(PERFIL_DA_LUA.tetos.telefone.bytes);
    expect(b.sut.assentados).toBe(true);
    expect(b.sut.cobreATela).toBe(true);
  });

  it('um ladrilho que falta não abre buraco: a malha dele desenha o ancestral', async () => {
    const faltam = (url: string) => url.includes('/altura/3/');
    const b = bancada('cinema', faltam);
    await b.andar(vistaSobre(20, 0, 1.05), 300);
    expect(b.sut.cobreATela).toBe(true);
    for (const m of b.malhas()) expect(m.material.uniforms.uMapaDaAltura!.value).toBeTruthy();
    // e a falha não vira enxurrada: 300 quadros são 4,8 s
    expect(b.pedidos.filter(faltam).length).toBeLessThan(40);
  });

  it('sair de cena cancela o que está em voo, e o descarte não deixa malha', async () => {
    const b = bancada();
    b.sut.atualizar(vistaSobre(20, 0, 1.05), 1, SOL);
    expect(b.sinais.length).toBeGreaterThan(0);
    const emVoo = [...b.sinais];
    b.sut.descartar();
    expect(emVoo.every((s) => s.aborted)).toBe(true);
    expect(b.cena.children).toEqual([b.superficie]);
  });

  it('a chave do arquivo é nível/linha/coluna', () => {
    expect(chaveDoLadrilho({ nivel: 3, linha: 31, coluna: 63 })).toBe('3/31/63');
  });
});

describe('o índice da pasta da Lua', () => {
  const resposta = (status: number, corpo: unknown = {}) =>
    ({ ok: status < 400, status, json: async () => corpo }) as Response;

  it('sem a pasta (404) responde uma vez e não insiste', async () => {
    const buscar = vi.fn(async () => resposta(404));
    const i = new IndiceDaLua(['p'], buscar);
    for (let t = 0; t < 600; t += 10) { i.pedir(t); await assentar(); }
    expect(i.estado).toBe('sem');
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('um 503 passageiro se resolve em seguida, sem espera', async () => {
    let vez = 0;
    const buscar = vi.fn(async () => (++vez < 2 ? resposta(503) : resposta(200, { grade: GRADE_DA_LUA, contrato: { versao: 2 } })));
    const i = new IndiceDaLua(['p'], buscar);
    for (let t = 0; t < 0.1; t += 1 / 60) { i.pedir(t); await assentar(); }
    expect(i.estado).toBe('pronto');
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('com a rede caída espaça: na hora, 1 s, 2 s, 5 s no primeiro minuto, até 60 s depois; e volta sozinho', async () => {
    let caida = true, t = 0;
    const horas: number[] = [];
    const i = new IndiceDaLua(['p'], async () => {
      horas.push(t);
      if (caida) throw new TypeError('rede');
      return resposta(200, { grade: GRADE_DA_LUA, contrato: { versao: 2 } });
    });
    for (; t < 600; t += 0.5) { i.pedir(t); await assentar(); }
    const esperas = horas.slice(1).map((h, k) => h - horas[k]!);
    expect(horas.filter((h) => h < 5)).toHaveLength(4);
    expect(Math.max(...horas.filter((h) => h < 5))).toBeGreaterThan(3);
    expect(Math.min(...esperas.slice(3))).toBeGreaterThanOrEqual(5);
    expect(horas.filter((h) => h >= 300).length).toBeLessThanOrEqual(5);
    caida = false;
    for (; t < 662; t += 0.5) { i.pedir(t); await assentar(); }
    expect(i.estado).toBe('pronto');
  });

  it('sair da página para as tentativas', async () => {
    const saida = new AbortController();
    const buscar = vi.fn(async () => { throw new TypeError('rede'); });
    const i = new IndiceDaLua(['p'], buscar, saida.signal);
    i.pedir(0); await assentar();
    saida.abort();
    for (let t = 1; t < 100; t++) { i.pedir(t); await assentar(); }
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('outra grade, a altura do contrato antigo, ou a página no lugar do índice, vale como ausência', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const buscar of [
      async () => resposta(200, { grade: { ...GRADE_DA_LUA, pxDoLadrilho: 512 }, contrato: { versao: 2 } }),
      async () => resposta(200, { grade: GRADE_DA_LUA, contrato: {} }),
      async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('<'); } }) as unknown as Response,
    ]) {
      const i = new IndiceDaLua(['p'], buscar);
      i.pedir(0); await assentar();
      expect(i.estado).toBe('sem');
    }
    const certo = new IndiceDaLua(['p'], async () => resposta(200, { grade: GRADE_DA_LUA, contrato: { versao: 2 } }));
    certo.pedir(0); await assentar();
    expect(certo.estado).toBe('pronto');
    vi.restoreAllMocks();
  });

  describe('com outro endereço antes da pasta do site', () => {
    const certa = () => resposta(200, { grade: GRADE_DA_LUA, contrato: { versao: 2 } });
    const servidor = (outro: (o: RequestInit) => Promise<Response>, site: () => Promise<Response> = async () => certa()) =>
      vi.fn((url: string, o: RequestInit) => (url.startsWith('/terreno/') ? outro(o) : site()));
    const indice = (buscar: ReturnType<typeof servidor>) => new IndiceDaLua(['/terreno/lua/v2', 'site'], buscar);
    beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });
    afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

    it('se ele serve, vale ele, e a pasta do site nem é pedida', async () => {
      const buscar = servidor(async () => certa());
      const i = indice(buscar);
      i.pedir(0); await assentar();
      expect([i.estado, i.pasta]).toEqual(['pronto', '/terreno/lua/v2']);
      expect(buscar).toHaveBeenCalledTimes(1);
    });

    it('fora do ar, sem a pasta, com erro ou com outro contrato, vale a do site na mesma tentativa', async () => {
      for (const outro of [
        async () => { throw new TypeError('rede'); },
        async () => resposta(404),
        async () => resposta(503),
        async () => resposta(200, { grade: GRADE_DA_LUA, contrato: { versao: 3 } }),
      ]) {
        const i = indice(servidor(outro));
        i.pedir(0); await assentar();
        expect([i.estado, i.pasta]).toEqual(['pronto', 'site']);
      }
    });

    it('pendurado, é cortado no prazo e vale a do site', async () => {
      vi.useFakeTimers();
      const i = indice(servidor((o) => new Promise((_, nao) => {
        o.signal!.addEventListener('abort', () => nao(new DOMException('', 'AbortError')));
      })));
      i.pedir(0);
      await vi.advanceTimersByTimeAsync(PRAZO_DA_ORIGEM_S * 1000 - 1);
      expect(i.estado).toBe('pedindo');
      await vi.advanceTimersByTimeAsync(1);
      expect([i.estado, i.pasta]).toEqual(['pronto', 'site']);
    });

    it('sem a reserva no site, o endereço caído é tentado de novo e a pasta que não existe não', async () => {
      let caido = true;
      const buscar = servidor(async () => { if (caido) throw new TypeError('rede'); return certa(); }, async () => resposta(404));
      const i = indice(buscar);
      i.pedir(0); await assentar();
      expect(i.estado).toBe('nada');
      caido = false;
      i.pedir(0.1); await assentar();
      expect([i.estado, i.pasta]).toEqual(['pronto', '/terreno/lua/v2']);
      expect(buscar.mock.calls.map(([url]) => url)).toEqual(['/terreno/lua/v2/indice.json', 'site/indice.json', '/terreno/lua/v2/indice.json']);
    });

    it('sem a reserva no site e sem resposta, a nova tentativa também tem prazo', async () => {
      vi.useFakeTimers();
      let mudo = true;
      const buscar = servidor((o) => mudo ? new Promise((_, nao) => {
        o.signal!.addEventListener('abort', () => nao(new DOMException('', 'AbortError')));
      }) : Promise.resolve(certa()), async () => resposta(404));
      const i = indice(buscar);
      i.pedir(0);
      await vi.advanceTimersByTimeAsync(PRAZO_DA_ORIGEM_S * 1000);
      expect(i.estado).toBe('nada');
      i.pedir(8);
      mudo = false;
      await vi.advanceTimersByTimeAsync(PRAZO_DA_ORIGEM_S * 1000);
      i.pedir(16);
      i.pedir(17);
      await vi.advanceTimersByTimeAsync(1);
      expect([i.estado, i.pasta]).toEqual(['pronto', '/terreno/lua/v2']);
      expect(buscar).toHaveBeenCalledTimes(4);
    });
  });

  it('só um endereço de outro servidor entra no orçamento e na pausa das fontes externas', () => {
    expect(canaisDaLua('/terreno/lua/v2').map((c) => c.externo)).toEqual([false, false]);
    expect(canaisDaLua('https://terreno.exemplo/lua/v2').map((c) => c.externo)).toEqual([true, true]);
  });
});
