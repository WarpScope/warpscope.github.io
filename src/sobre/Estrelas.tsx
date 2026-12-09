import { useEffect, useRef } from 'react';

const QUANTAS = 100;
/** Marfim, branco-azulado e ouro pálido, nessa proporção. */
const TONS = ['#f3eee4', '#f3eee4', '#f3eee4', '#f3eee4', '#d9e4ff', '#d9e4ff', '#e2b872', '#e2b872'];
/** Quanto do rolar as estrelas acompanham: o céu fundo anda bem mais devagar que a página. */
const PARALAXE = 0.15;

/**
 * Um céu fundo de micro-estrelas numa tela fixa do tamanho da janela. Desenha só ao rolar ou
 * mudar de tamanho (no máximo uma vez por quadro), nada com a aba escondida, e sem paralaxe
 * para quem pede menos movimento. A força de cada estrela vem de `--estrelas` no CSS.
 */
export default function Estrelas() {
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = tela.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // As posições só nascem aqui, no navegador: o render fica igual em qualquer lugar.
    const estrelas = Array.from({ length: QUANTAS }, () => {
      const peso = Math.random() ** 3; // quase todas miúdas, poucas maiores e mais claras
      return {
        x: Math.random(),
        y: Math.random(),
        raio: 0.5 + peso,
        brilho: 0.55 + 0.45 * Math.max(peso, Math.random()),
        tom: TONS[Math.floor(Math.random() * TONS.length)],
      };
    });

    const forca = Number.parseFloat(getComputedStyle(c).getPropertyValue('--estrelas')) || 0.1;
    let quadro = 0;
    const desenhar = () => {
      quadro = 0;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      // Realocar só quando o tamanho em pixels muda de fato (a barra do telefone dispara `resize` ao rolar).
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const desvio = calmo ? 0 : scrollY * PARALAXE;
      for (const e of estrelas) {
        const y = (((e.y * h - desvio) % h) + h) % h;
        ctx.globalAlpha = Math.min(1, forca * e.brilho);
        ctx.fillStyle = e.tom;
        ctx.beginPath();
        ctx.arc(e.x * w, y, e.raio, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const pedir = () => {
      if (!quadro && !document.hidden) quadro = requestAnimationFrame(desenhar);
    };

    desenhar();
    if (!calmo) addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    document.addEventListener('visibilitychange', pedir);
    return () => {
      removeEventListener('scroll', pedir);
      removeEventListener('resize', pedir);
      document.removeEventListener('visibilitychange', pedir);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return <canvas ref={tela} className="estrelas" />;
}
