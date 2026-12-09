import type { Textos } from './textos';

const RAIO = 38;
// O texto é esticado até fechar a volta em qualquer língua; no `text` e no `textPath`, porque os
// navegadores não concordam sobre qual dos dois respeitam (aplicado duas vezes, dá o mesmo).
const VOLTA = (2 * Math.PI * RAIO).toFixed(2);
// Espaço que o SVG não engole, entre o fim do texto e o começo na emenda da volta.
const ESPACO_FIRME = String.fromCharCode(0xa0);

/**
 * O convite para rolar, no pé da capa: um selo com o texto girando em volta, uma seta fina no
 * meio e um fio de onde desce um pulso de luz, passando da borda da capa. É um link de verdade
 * para a faixa seguinte (`#numeros`); o texto que gira é enfeite e o nome vem de `aria-label`.
 */
export default function Selo({ t }: { t: Textos }) {
  return (
    <a className="selo" href="#numeros" aria-label={t['abertura.selo.rotulo']}>
      <span className="giro" aria-hidden="true">
        <span>
          <svg viewBox="0 0 100 100">
            <path id="selo-volta" d={`M50 50m-${RAIO} 0a${RAIO} ${RAIO} 0 1 1 ${2 * RAIO} 0a${RAIO} ${RAIO} 0 1 1 -${2 * RAIO} 0`} fill="none" />
            <text textLength={VOLTA} lengthAdjust="spacing">
              <textPath href="#selo-volta" textLength={VOLTA} lengthAdjust="spacing">{t['abertura.selo'] + ESPACO_FIRME}</textPath>
            </text>
          </svg>
        </span>
      </span>
      <svg className="miolo" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="29" vectorEffect="non-scaling-stroke" />
        <path d="M50 37v23M43.5 53.5 50 60l6.5-6.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="fio" aria-hidden="true" />
    </a>
  );
}
