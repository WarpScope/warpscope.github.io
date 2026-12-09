import { Fragment, useEffect, useRef } from 'react';

const COPIAS = 4; // cada cópia passa de 1.100 px; quatro cobrem uma tela de 3.000 px andando
const VELOCIDADE = 28; // px/s com a página parada
const TEMPO_DE_VOLTA = 0.22; // s: quanto a rapidez e a inclinação levam para assentar

/**
 * A fita na emenda da capa com a faixa dos números: os capítulos correndo devagar, sem emenda
 * visível; rolar a página a acelera e a inclina um pouco, e ela volta ao passo de sempre. Enfeite
 * (`aria-hidden`). Um laço de quadros só, parado fora da tela, com a aba escondida e, para quem
 * pede menos movimento, nem começa.
 */
export default function Fita({ texto }: { texto: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = caixa.current;
    const tr = trilho.current;
    const copia = tr?.firstElementChild;
    if (!c || !tr || !(copia instanceof HTMLElement) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let largura = copia.offsetWidth;
    const medida = new ResizeObserver(() => { largura = copia.offsetWidth; });
    medida.observe(copia);

    let x = 0;
    let rolagem = 0; // px/s da página, suavizada
    let ultimoY = scrollY;
    let antes = 0;
    let quadro = 0;
    let naTela = false;
    const passo = (agora: number) => {
      const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 1 / 60;
      antes = agora;
      const y = scrollY;
      rolagem += ((y - ultimoY) / dt - rolagem) * (1 - Math.exp(-dt / TEMPO_DE_VOLTA));
      ultimoY = y;
      x -= VELOCIDADE * (1 + Math.min(Math.abs(rolagem) / 300, 6)) * dt;
      if (largura > 0) x %= largura;
      const inclinacao = Math.max(-7, Math.min(7, -rolagem / 220));
      tr.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${inclinacao.toFixed(2)}deg)`;
      quadro = requestAnimationFrame(passo);
    };
    const ligar = () => {
      if (quadro || !naTela || document.hidden) return;
      antes = 0;
      ultimoY = scrollY;
      quadro = requestAnimationFrame(passo);
    };
    const desligar = () => {
      cancelAnimationFrame(quadro);
      quadro = 0;
    };
    const olho = new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      if (naTela) ligar(); else desligar();
    });
    olho.observe(c);
    const aba = () => (document.hidden ? desligar() : ligar());
    document.addEventListener('visibilitychange', aba);
    return () => {
      desligar();
      olho.disconnect();
      medida.disconnect();
      document.removeEventListener('visibilitychange', aba);
    };
  }, []);

  const itens = texto.split('✦').map((s) => s.trim()).filter(Boolean);
  return (
    <div className="fita" ref={caixa} aria-hidden="true">
      <div className="trilho" ref={trilho}>
        {/* Sem `span` nem `strong`: a faixa dos números já dá estilo a eles. */}
        {Array.from({ length: COPIAS }, (_, n) => (
          <div className="copia" key={n}>
            {itens.map((item, i) => {
              const [, numero, resto] = /^(\d+)\s+(.*)$/.exec(item) ?? [item, '', item];
              return (
                <Fragment key={i}>
                  {numero && <b>{numero}</b>}
                  <i>{resto}</i>
                  <i className="estrela">✦</i>
                </Fragment>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
