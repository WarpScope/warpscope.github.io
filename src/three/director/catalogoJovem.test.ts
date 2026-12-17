// Serve: chão — o catálogo jovem adiado não fica preso: a rede que falha baixa de novo, a troca que falha refaz sem baixar, e os ouvintes saem no fim
import { expect, it, vi } from 'vitest';
import type { CatalogueTable } from '../cartography/galacticAssets';
import type { CargaDoMundo } from './carregamento';
import { CatalogoJovemAdiado } from './catalogoJovem';
import { TrocaDeMundo } from './trocaDeMundo';

const TABELA: CatalogueTable = { data: new Float32Array(4), count: 1, stride: 4 };
const tique = () => new Promise((r) => setTimeout(r, 0));

function cenario(respostas: ('ok' | 'falha')[] = ['ok']) {
  const controle = new AbortController();
  const alvo = new EventTarget();
  const baixar = vi.fn(() =>
    respostas.shift() === 'falha' ? Promise.reject(new Error('rede')) : Promise.resolve(TABELA)
  );
  const ao = { chegou: vi.fn(), refazer: vi.fn(), mudou: vi.fn() };
  const ob = new CatalogoJovemAdiado(baixar, controle.signal, ao, alvo);
  return { controle, alvo, baixar, ao, ob };
}

it('a rede que falha baixa de novo pelo relógio, sem laço apertado', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { baixar, ao, ob } = cenario(['falha', 'ok']);
  ob.pedir();
  await tique();
  expect(ob.estado).toBe('falhou');
  const mundo = { naTelaComOb: false, trocaPendente: false };
  for (let t = 100; t < 104.9; t += 0.1) ob.cuidar(t, mundo);
  expect(baixar).toHaveBeenCalledOnce();
  ob.cuidar(105, mundo);
  await tique();
  expect(baixar).toHaveBeenCalledTimes(2);
  expect(ob.estado).toBe('chegou');
  expect(ao.chegou).toHaveBeenCalledExactlyOnceWith(TABELA);
});

it('a troca que falha com o catálogo em mãos refaz o mundo pelo relógio, sem baixar de novo', async () => {
  const { baixar, ao, ob } = cenario();
  ob.pedir();
  await tique();
  expect(ob.estado).toBe('chegou');
  // a troca em voo: nada a fazer, e o relógio nem marca
  for (let t = 0; t < 30; t++) ob.cuidar(t, { naTelaComOb: false, trocaPendente: true });
  expect(ao.refazer).not.toHaveBeenCalled();
  // a troca acabou sem o levar (falhou, abortou, contexto caiu): o relógio refaz, uma vez por espera
  const semTroca = { naTelaComOb: false, trocaPendente: false };
  for (let t = 30; t < 34.9; t += 0.1) ob.cuidar(t, semTroca);
  expect(ao.refazer).not.toHaveBeenCalled();
  ob.cuidar(35, semTroca);
  expect(ao.refazer).toHaveBeenCalledOnce();
  ob.cuidar(35.1, semTroca);
  ob.cuidar(39.9, semTroca);
  expect(ao.refazer).toHaveBeenCalledOnce();
  ob.cuidar(40.2, semTroca);
  expect(ao.refazer).toHaveBeenCalledTimes(2);
  expect(baixar).toHaveBeenCalledOnce();
  expect(ob.estado).toBe('chegou');
});

it('o mundo na tela com o catálogo fecha o ciclo e solta os ouvintes de gesto', async () => {
  const { alvo, ao, ob } = cenario();
  alvo.dispatchEvent(new Event('pointerdown'));
  expect(ob.apertados).toBe(1);
  ob.pedir();
  await tique();
  expect(ob.trazNaTroca('alta|preset|preset|ob', 'alta|preset|preset|sem-ob')).toBe(true);
  ob.cuidar(1, { naTelaComOb: true, trocaPendente: false });
  expect(ob.estado).toBe('pronto');
  // a chave na tela zerada (o WebGPU pedido de novo) não refaz as forjas depois de pronto
  expect(ob.trazNaTroca('alta|preset|preset|ob', null)).toBe(false);
  expect(ao.mudou).toHaveBeenLastCalledWith('pronto');
  const gesto = ob.ultimoGestoMs;
  alvo.dispatchEvent(new Event('pointerdown'));
  alvo.dispatchEvent(new Event('wheel'));
  expect(ob.apertados).toBe(1);
  expect(ob.ultimoGestoMs).toBe(gesto);
  // depois de pronto, nada mais: nem pedido, nem refazer
  ob.pedir();
  ob.cuidar(100, { naTelaComOb: false, trocaPendente: false });
  expect(ao.refazer).not.toHaveBeenCalled();
});

it('a troca de qualidade durante a espera pelo momento calmo leva o catálogo, e o estado vira pronto', async () => {
  const troca = new TrocaDeMundo();
  let naTela = 'alta|preset|preset|sem-ob';
  let soltarACalma: (v: boolean) => void = () => {};
  const etapas = (chave: string, esperaCalma: boolean) => ({
    montar: async () => ({}) as CargaDoMundo,
    preparar: (_c: CargaDoMundo, sinal: AbortSignal) =>
      esperaCalma
        ? new Promise<boolean>((r) => {
            soltarACalma = r;
            sinal.addEventListener('abort', () => r(false));
          })
        : Promise.resolve(true),
    instalar: (_c: CargaDoMundo, _ctl: AbortController, assumir: () => void) => {
      assumir();
      naTela = chave;
    },
    descartar: vi.fn(),
    publicar: () => {},
    reverter: vi.fn(),
  });
  const { baixar, ao, ob } = cenario();
  ob.pedir();
  await tique();
  const mundo = () => ({ naTelaComOb: naTela.endsWith('|ob'), trocaPendente: troca.pendente !== null });
  const primeira = troca.executar('alta', 'alta|preset|preset|ob', naTela, 'alta', etapas('alta|preset|preset|ob', true));
  await tique();
  ob.cuidar(10, mundo());
  expect(ob.estado).toBe('chegou');
  // o visitante troca a qualidade: o pedido antigo cai, o novo já leva o catálogo
  const segunda = troca.executar(
    'performance', 'performance|preset|preset|ob', naTela, 'alta', etapas('performance|preset|preset|ob', false)
  );
  await Promise.all([primeira, segunda]);
  soltarACalma(true);
  ob.cuidar(11, mundo());
  expect(naTela).toBe('performance|preset|preset|ob');
  expect(ob.estado).toBe('pronto');
  expect(ao.refazer).not.toHaveBeenCalled();
  expect(baixar).toHaveBeenCalledOnce();
});

it('o toque que nunca solta (troca de aplicativo, janela sem foco, soltar perdido) não segura a troca', () => {
  const { alvo, ob } = cenario();
  const ponteiro = (tipo: string, pointerId: number, buttons = 1) =>
    Object.assign(new Event(tipo), { pointerId, buttons });
  alvo.dispatchEvent(ponteiro('pointerdown', 1));
  alvo.dispatchEvent(ponteiro('pointerdown', 1));
  alvo.dispatchEvent(ponteiro('pointerdown', 2));
  expect(ob.apertados).toBe(2);
  alvo.dispatchEvent(new Event('visibilitychange'));
  expect(ob.apertados).toBe(0);
  alvo.dispatchEvent(ponteiro('pointerdown', 3));
  alvo.dispatchEvent(ponteiro('pointermove', 3));
  expect(ob.apertados).toBe(1);
  alvo.dispatchEvent(new Event('blur'));
  expect(ob.apertados).toBe(0);
  // o mouse que volta sem botão (o soltar ficou no menu do botão direito)
  alvo.dispatchEvent(ponteiro('pointerdown', 4));
  alvo.dispatchEvent(ponteiro('pointermove', 4, 0));
  expect(ob.apertados).toBe(0);
});

it('a carga abortada não muda mais nada', async () => {
  const { controle, alvo, ao, ob } = cenario();
  ob.pedir();
  controle.abort();
  await tique();
  expect(ob.estado).toBe('baixando');
  expect(ao.chegou).not.toHaveBeenCalled();
  alvo.dispatchEvent(new Event('pointerdown'));
  expect(ob.apertados).toBe(0);
});
