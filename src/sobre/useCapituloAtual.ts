import { useEffect, useState } from 'react';

/**
 * O capítulo na faixa central da tela (`id` da `section`, ou `null` na capa), uma
 * fonte só para o topo (pílula da navegação) e para o fundo (a luz de cada capítulo).
 * Quanto da página já foi rolado (0 a 1) vai para a variável CSS `--progresso` do
 * `<html>`, não para o estado: mudaria a cada quadro e redesenharia a página inteira.
 * Só toca `window`/`document` dentro do efeito: a página pode ser desenhada fora do navegador.
 */
export function useCapituloAtual(): string | null {
  const [capitulo, setCapitulo] = useState<string | null>(null);

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setCapitulo(e.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const s of document.querySelectorAll('main section[id]')) observador.observe(s);

    const raiz = document.documentElement;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const total = raiz.scrollHeight - innerHeight;
      raiz.style.setProperty('--progresso', String(total > 0 ? Math.min(1, scrollY / total) : 0));
      if (scrollY < innerHeight * 0.5) setCapitulo(null);
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    medir();
    addEventListener('scroll', aoRolar, { passive: true });
    addEventListener('resize', aoRolar);
    return () => {
      observador.disconnect();
      removeEventListener('scroll', aoRolar);
      removeEventListener('resize', aoRolar);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return capitulo;
}
