import { useEffect, type RefObject } from 'react';

/**
 * Segue o mouse sobre o elemento de `ref` e escreve variáveis CSS nele, sem estado (nada se
 * redesenha): `--px` e `--py`, a posição do ponteiro dentro do elemento (0 a 1), e `--dentro`
 * (1 com o ponteiro em cima, 0 fora). O ímã, o brilho, a inclinação e o holofote se desenham
 * em CSS a partir delas. Desligado no toque e para quem pede menos movimento: as variáveis
 * nunca aparecem e o CSS fica no valor de repouso.
 */
export function usePonteiro(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return;
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', ((e.clientX - r.left) / r.width).toFixed(3));
      el.style.setProperty('--py', ((e.clientY - r.top) / r.height).toFixed(3));
    };
    const entrar = () => el.style.setProperty('--dentro', '1');
    const sair = () => el.style.setProperty('--dentro', '0');
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerenter', entrar);
    el.addEventListener('pointerleave', sair);
    return () => {
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('pointerenter', entrar);
      el.removeEventListener('pointerleave', sair);
    };
  }, [ref]);
}
