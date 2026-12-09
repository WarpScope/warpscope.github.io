import { useEffect, type RefObject } from 'react';
import { usePonteiro } from './usePonteiro';

export type Faiscas = 'cheias' | 'discretas';

/**
 * Os efeitos de todo botão da página, num lugar só: o ponteiro vira variáveis CSS (`usePonteiro`),
 * e o CSS desenha delas o ímã e o reflexo do dourado e a borda acesa do escuro e do PT|EN; o
 * clique solta faíscas. Num grupo (o PT|EN), o clique vale para o botão dentro dele.
 */
export function useBotao(ref: RefObject<HTMLElement | null>, faiscas: Faiscas) {
  usePonteiro(ref);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const clicar = (e: MouseEvent) => {
      const alvo = (e.target as Element | null)?.closest<HTMLElement>('a, button');
      if (alvo && el.contains(alvo)) soltarFaiscas(e, alvo, faiscas);
    };
    el.addEventListener('click', clicar);
    return () => el.removeEventListener('click', clicar);
  }, [ref, faiscas]);
}

/**
 * Faíscas douradas que saem do ponto do clique (do centro do botão, pelo teclado) e somem em
 * ~350 ms. Moram no `body`, fixas na tela: nada as recorta, nada do React é tocado, e o clique
 * segue sem esperar por elas.
 */
function soltarFaiscas(e: MouseEvent, botao: HTMLElement, tipo: Faiscas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = botao.getBoundingClientRect();
  const peloTeclado = e.detail === 0;
  const caixa = document.createElement('div');
  caixa.className = `faiscas ${tipo}`;
  caixa.style.left = `${peloTeclado ? r.left + r.width / 2 : e.clientX}px`;
  caixa.style.top = `${peloTeclado ? r.top + r.height / 2 : e.clientY}px`;
  const n = tipo === 'cheias' ? 8 : 6;
  const alcance = tipo === 'cheias' ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i');
    f.style.setProperty('--a', `${((i + Math.random() * 0.5) * 360) / n}deg`);
    f.style.setProperty('--d', `${alcance + Math.random() * 8}px`);
    caixa.append(f);
  }
  document.body.append(caixa);
  setTimeout(() => caixa.remove(), 420);
}
