import { expect, it, vi } from 'vitest';
import type { CargaDoMundo } from './carregamento';
import { TrocaDeMundo } from './trocaDeMundo';

function cenario() {
  const carga = {} as CargaDoMundo;
  const troca = new TrocaDeMundo();
  const etapas = {
    montar: vi.fn<(sinal: AbortSignal) => Promise<CargaDoMundo>>().mockResolvedValue(carga),
    preparar: vi.fn(async () => true),
    instalar: vi.fn<(carga: CargaDoMundo, controle: AbortController, assumir: () => void) => void>(),
    descartar: vi.fn(),
    publicar: vi.fn(),
    reverter: vi.fn(),
  };
  const pedir = (chave: 'performance' | 'alta' = 'performance') => troca.executar(chave, chave, 'alta', 'alta', etapas);
  return { carga, troca, etapas, pedir };
}

it('alta → performance → alta cancela inclusive uma montagem que responde tarde', async () => {
  const { carga, etapas, pedir, troca } = cenario();
  const primeira = pedir();
  await pedir('alta');
  await primeira;
  expect(etapas.montar.mock.calls[0][0].aborted).toBe(true);
  expect(etapas.descartar).toHaveBeenCalledWith(carga);
  expect(etapas.preparar).not.toHaveBeenCalled();
  expect(etapas.reverter).not.toHaveBeenCalled();
  expect(troca.pendente).toBeNull();
});

it('repetir uma escolha em voo conserva a montagem e o sinal do mundo instalado', async () => {
  const { etapas, pedir, troca } = cenario();
  await Promise.all([pedir(), pedir()]);
  troca.cancelar();
  expect(etapas.montar).toHaveBeenCalledOnce();
  expect(etapas.instalar).toHaveBeenCalledOnce();
  expect(etapas.montar.mock.calls[0][0].aborted).toBe(false);
  expect(etapas.descartar).not.toHaveBeenCalled();
});

it('cancelar durante a preparação descarta só a carga antiga', async () => {
  const { etapas, pedir, troca } = cenario();
  etapas.preparar.mockImplementationOnce(async () => {
    troca.cancelar();
    return true;
  });
  await pedir();
  expect(etapas.descartar).toHaveBeenCalledOnce();
  expect(etapas.instalar).not.toHaveBeenCalled();
});

it.each(['auto', 'performance'] as const)('falha em %s restaura o nível anterior e permite repetir', async (escolha) => {
  const { troca, etapas, pedir } = cenario();
  expect(troca.escolher(escolha, 'performance')).toBe('performance');
  etapas.preparar.mockRejectedValueOnce(new Error('sem memória'));
  const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await pedir();
    expect(etapas.reverter).toHaveBeenCalledWith('alta', escolha === 'auto' ? 'auto' : 'alta');
    expect(troca.pendente).toBeNull();
    expect(etapas.descartar).toHaveBeenCalledOnce();
    await pedir();
    expect(etapas.instalar).toHaveBeenCalledOnce();
  } finally {
    aviso.mockRestore();
  }
});

it('falha depois do swap começar deixa o mundo novo na tela, com sinal, carga e nível', async () => {
  const { troca, etapas, pedir } = cenario();
  etapas.instalar.mockImplementationOnce((_carga, _controle, assumir) => {
    assumir();
    throw new Error('setDustMap lançou');
  });
  const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await pedir();
    troca.cancelar();
    expect(etapas.instalar.mock.calls[0][1].signal.aborted).toBe(false);
    expect(etapas.descartar).not.toHaveBeenCalled();
    expect(etapas.reverter).not.toHaveBeenCalled();
    expect(troca.pendente).toBeNull();
    expect(aviso).toHaveBeenCalledOnce();
    expect(etapas.publicar).toHaveBeenCalledTimes(2);
  } finally {
    aviso.mockRestore();
  }
});

it('o Auto não volta a pedir um nível que falhou; a escolha manual tenta e o sucesso apaga a marca', async () => {
  const { troca, etapas, pedir } = cenario();
  etapas.montar.mockRejectedValueOnce(new Error('sem memória'));
  const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    expect(troca.escolher('auto', 'performance')).toBe('performance');
    await pedir();
    expect(troca.escolher('auto', 'performance')).toBeUndefined();
    expect(troca.escolher('performance')).toBe('performance');
    await pedir();
    expect(troca.escolher('auto', 'performance')).toBe('performance');
  } finally {
    aviso.mockRestore();
  }
});
