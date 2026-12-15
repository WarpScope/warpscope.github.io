import type { Textos } from './textos';

/**
 * O convite para rolar, no pé da capa: um link de verdade para a primeira prancha (`#sol`),
 * com um desenho e uma palavra. Quem tem mouse vê um mouse com a roda descendo; quem tem tela de
 * toque vê uma mão que encosta e desliza. A escolha é só do CSS (a página é pré-montada por
 * língua), e o grupo escondido fica fora do nome do link, que é a palavra visível.
 * O mouse é arquivo de terceiros (`public/sobre/img/mouse-scroll-cue.svg`, CC BY 4.0): o crédito
 * está no comentário do próprio arquivo e em `LICENSE-mouse-scroll-cue.txt` ao lado dele. A mão é
 * o `hand-finger` do Tabler Icons (MIT, `LICENSE-tabler.txt` ao lado deste arquivo), com o anel
 * do toque acrescentado. O mouse é `lazy`: no toque ele fica escondido e não baixa, e o React não
 * o põe no `<head>` como preload.
 */
export default function Rolar({ t }: { t: Textos }) {
  return (
    <a className="rolar" href="#sol">
      <span className="de-mouse">
        <img src="img/mouse-scroll-cue.svg" alt="" width={69} height={80} loading="lazy" />
        <span className="rotulo">{t['abertura.rolar.mouse']}</span>
      </span>
      <span className="de-toque">
        <svg className="mao" viewBox="0 0 34 40" width="42" height="50" aria-hidden="true">
          <g className="desliza">
            <circle className="traco ouro anel" cx="14.5" cy="13.2" r="4.4" />
            <g transform="translate(5 9)">
              <path className="traco" d="M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5" />
              <path className="traco" d="M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5" />
              <path className="traco" d="M14 10.5a1.5 1.5 0 0 1 3 0v1.5" />
              <path className="traco" d="M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47" />
            </g>
          </g>
        </svg>
        <span className="rotulo">{t['abertura.rolar.toque']}</span>
      </span>
    </a>
  );
}
