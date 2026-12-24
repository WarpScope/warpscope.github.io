import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CARTA_DA_LUA_LOCAL, LuaLocal } from './luaLocal';
import { RELEVO_DA_ABERTURA } from '../../../../scripts/data/atlas/lib-texturas.mjs';
import { PRAZO_SEM_BYTES_S, vezDoCarregador, type CarregadorDeTextura } from './texturas';

const K = CARTA_DA_LUA_LOCAL;
const alturas = () => new Uint16Array((K.NA + 1) * (K.NR + 1)).buffer;

/** um carregador de mentira: cada imagem fica na mão do teste, e conta os descartes */
function bancada(opcoes: { maxTextureSize?: number } = {}) {
  const soltas: { url: string; entregar: () => void; cair: () => void; tex: THREE.Texture; sinal?: AbortSignal }[] = [];
  const descartadas: string[] = [];
  const carregar: CarregadorDeTextura = (url, sinal, _aoChegar, aVez) =>
    new Promise((resolver, rejeitar) => {
      const tex = new THREE.Texture();
      tex.addEventListener('dispose', () => descartadas.push(url));
      soltas.push({
        url,
        tex,
        sinal,
        entregar: () => void (aVez ? aVez() : Promise.resolve()).then(() => resolver(tex), rejeitar),
        cair: () => rejeitar(new Error('caiu')),
      });
    });
  let entregarAlturas: (r: Response) => void = () => {};
  const buscar = vi.fn(
    () => new Promise<Response>((r) => (entregarAlturas = r))
  ) as unknown as typeof fetch;
  const corte = new AbortController();
  const lua = new LuaLocal({ base: './', sinal: corte.signal, carregarTextura: carregar, buscar, ...opcoes });
  const assentar = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  };
  return {
    lua, soltas, descartadas, buscar, corte, assentar, carregar,
    chegarAlturas: () => entregarAlturas(new Response(alturas())),
  };
}

describe('LuaLocal', () => {
  it('a carta e o contrato que o verify cobra de alturas.bin são os mesmos', () => {
    const { colunas, fileiras, escala } = RELEVO_DA_ABERTURA;
    expect([K.NA + 1, K.NR + 1, K.HMIN, K.HESC]).toEqual([colunas, fileiras, escala.minKm, escala.faixaKm]);
  });

  it('fica pronta só com os três recursos', async () => {
    const b = bancada();
    b.lua.pedir();
    expect(b.lua.estado).toBe('carregando');
    b.chegarAlturas();
    b.soltas[0].entregar();
    await b.assentar();
    expect(b.lua.estado).toBe('carregando');
    b.soltas[1].entregar();
    await b.assentar();
    expect(b.lua.estado).toBe('pronta');
    expect(b.descartadas).toEqual([]);
    expect(vezDoCarregador(b.carregar).temAVez).toBe(false);
  });

  it('aparelho com teto abaixo da normal nem pede', () => {
    const b = bancada({ maxTextureSize: 2048 });
    b.lua.pedir();
    expect(b.lua.estado).toBe('semCapacidade');
    expect(b.buscar).not.toHaveBeenCalled();
    expect(b.soltas).toEqual([]);
  });

  it('o que chega depois de soltar é descartado, não mostrado, e a vez fica livre', async () => {
    const b = bancada();
    b.lua.pedir();
    b.lua.soltar();
    expect(b.soltas.every((s) => s.sinal?.aborted)).toBe(true);
    // a resposta atrasada: os três chegam com a carga já cancelada
    b.chegarAlturas();
    b.soltas[0].entregar();
    b.soltas[1].entregar();
    await b.assentar();
    expect(b.lua.estado).toBe('nada');
    expect(b.lua.recursos).toBeNull();
    expect(vezDoCarregador(b.carregar).temAVez).toBe(false);
  });

  it('imagem que já tinha pousado é descartada quando a carga é solta antes do fim', async () => {
    const b = bancada();
    b.lua.pedir();
    b.soltas[0].entregar();
    await b.assentar();
    b.lua.soltar();
    b.chegarAlturas();
    b.soltas[1].entregar();
    await b.assentar();
    expect(b.descartadas).toContain(b.soltas[0].url);
    expect(b.lua.recursos).toBeNull();
    expect(vezDoCarregador(b.carregar).temAVez).toBe(false);
  });

  it('carga muda desiste no prazo da casa e cancela os pedidos', async () => {
    const b = bancada();
    b.lua.pedir();
    b.lua.aoTick(100);
    b.lua.aoTick(100 + PRAZO_SEM_BYTES_S - 0.1);
    expect(b.lua.estado).toBe('carregando');
    b.lua.aoTick(100 + PRAZO_SEM_BYTES_S);
    expect(b.lua.estado).toBe('desistiu');
    expect(b.soltas.every((s) => s.sinal?.aborted)).toBe(true);
    // e o atrasado depois da desistência vai fora
    b.chegarAlturas();
    b.soltas[0].entregar();
    b.soltas[1].entregar();
    await b.assentar();
    expect(b.lua.estado).toBe('desistiu');
    expect(b.lua.recursos).toBeNull();
  });

  it('uma parte caída derruba as outras e descarta a que chegou', async () => {
    const b = bancada();
    b.lua.pedir();
    b.chegarAlturas();
    b.soltas[0].entregar();
    await b.assentar();
    b.soltas[1].cair();
    await b.assentar();
    expect(b.lua.estado).toBe('falhou');
    expect(b.descartadas).toContain(b.soltas[0].url);
  });

  it('soltar devolve o que subiu e deixa pedir de novo', async () => {
    const b = bancada();
    b.lua.pedir();
    b.chegarAlturas();
    b.soltas[0].entregar();
    b.soltas[1].entregar();
    await b.assentar();
    expect(b.lua.estado).toBe('pronta');
    b.lua.soltar();
    expect(b.descartadas).toHaveLength(2);
    expect(b.lua.estado).toBe('nada');
    b.lua.pedir();
    expect(b.lua.estado).toBe('carregando');
  });
});
