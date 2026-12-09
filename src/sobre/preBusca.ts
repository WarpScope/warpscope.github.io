import { useEffect } from 'react';

/**
 * Só no site publicado: na primeira vez que o ponteiro passa por (ou o teclado chega a) um link
 * para o app (`href` começando por `../`), lê o `index.html` do app e pede ao navegador que
 * adiante o módulo de entrada e os `modulepreload` dele. Os nomes com hash saem do próprio
 * arquivo, nunca escritos aqui. Um ouvinte só no `document`: os links do app estão espalhados
 * pela página (botões, fotos, vídeos, lupa).
 */
export function usePreBusca() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const parar = () => {
      document.removeEventListener('pointerover', chegar);
      document.removeEventListener('focusin', chegar);
    };
    const chegar = (e: Event) => {
      if (!(e.target instanceof Element) || !e.target.closest('a[href^="../"]')) return;
      parar();
      void adiantarApp();
    };
    document.addEventListener('pointerover', chegar, { passive: true });
    document.addEventListener('focusin', chegar);
    return parar;
  }, []);
}

async function adiantarApp() {
  try {
    const resposta = await fetch(new URL('../index.html', location.href));
    if (!resposta.ok) return;
    const doc = new DOMParser().parseFromString(await resposta.text(), 'text/html');
    const enderecos = [
      ...Array.from(doc.querySelectorAll('script[type="module"][src]'), (s) => s.getAttribute('src')),
      ...Array.from(doc.querySelectorAll('link[rel="modulepreload"][href]'), (l) => l.getAttribute('href')),
    ];
    for (const endereco of new Set(enderecos)) {
      if (!endereco) continue;
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = new URL(endereco, resposta.url).href;
      document.head.append(link);
    }
  } catch {
    // Sem rede ou sem o arquivo: o clique carrega o app do jeito de sempre.
  }
}
