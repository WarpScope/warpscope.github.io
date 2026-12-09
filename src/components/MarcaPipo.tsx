// ============================================================
// A MARCA DA PIPO STUDIO LABS — o desenho do dono, trazido do projeto
// irmão (ASTEROIDS_ROGUEFIELD, `src/index.html` e
// `styles/loadingMarkScene.css`) sem mudar traço nem cor.
//
// A CENA (7,3 s, só CSS): o robô, o "o" visto de costas, vira, pisca,
// pula por cima das letras e pousa diante do primeiro "p". Parada, a
// marca mostra o FIM da cena — o repouso de cada peça é o último quadro.
//
// CADA PEÇA QUE SE MOVE É UMA CAIXA PRÓPRIA (um <svg> dentro de <div>s
// aninhadas), não um grupo dentro de um <svg> só: o Safari congelava os
// grupos animados. A estrutura veio inteira, caixa por caixa.
//
// AUTOSSUFICIENTE: traz o próprio <symbol> (os alvos dos <use>, com ids
// únicos por instância) e o próprio CSS; não lê token, dicionário nem
// nada do app — a página de apresentação também a usa. O único ajuste
// que quem usa pode fazer é `--marca-pipo-fundo`: a cor do miolo do
// robô, que no jogo era o fundo da página (#03070d).
// ============================================================
import { useId } from 'react';
import type { CSSProperties } from 'react';
import './MarcaPipo.css';

export function MarcaPipo({
  tamanho,
  animar = true,
  rodada = 0,
}: {
  /** a altura da marca em px; a largura segue a proporção 430:361 */
  tamanho: number;
  /** `false` mostra a marca parada, já no fim da cena */
  animar?: boolean;
  /** trocar o número recomeça a cena do início (tocar de novo ao aparecer) */
  rodada?: number;
}) {
  // ids únicos: duas marcas na mesma página não disputam os mesmos alvos
  const p = `pipo${useId().replace(/[^\w-]/g, '')}`;
  // a escala do palco: o viewBox antigo (-135 -133 532 361) ajustado à
  // largura da caixa 430:361 — altura × 430 / (361 × 532)
  const estilo = { height: tamanho, '--om-s': (tamanho * 430) / 192052 } as CSSProperties;
  return (
    <div
      className={animar ? 'marca-pipo' : 'marca-pipo marca-pipo--parada'}
      role="img"
      aria-label="Pipo Studio Labs"
      style={estilo}
    >
      <svg className="marca-pipo-defs" aria-hidden="true">
        <symbol id={`${p}-brand`} viewBox="-33 -133 430 361">
          <g
            className="pipo-word"
            fill="none"
            stroke="#eaf3f7"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path id={`${p}-p1s`} d="M-3.4 3.1L7.1 152.7" />
            <path
              id={`${p}-p1b`}
              d="M38.5 0.1L42.9 0.1L47.3 0.6L51.6 1.7L55.9 3.2L59.9 5.3L63.8 7.9L67.4 11.0L70.8 14.4L73.8 18.3L76.5 22.5L78.9 27.0L80.8 31.8L82.3 36.8L83.3 41.9L83.9 47.1L84.0 52.3L83.7 57.5L82.9 62.6L81.7 67.6L80.0 72.4L77.9 76.9L75.5 81.2L72.6 85.1L69.4 88.6L66.0 91.7L62.2 94.4L58.3 96.5L54.1 98.2L49.8 99.3L45.5 99.9L41.1 99.9L36.7 99.4L32.4 98.3L28.1 96.8L24.1 94.7L20.2 92.1L16.6 89.0L13.2 85.6L10.2 81.7L7.5 77.5L5.1 73.0L3.2 68.2L1.7 63.2L0.7 58.1L0.1 52.9L-0.0 47.7L0.3 42.5L1.1 37.4L2.3 32.4L4.0 27.6L6.1 23.1L8.5 18.8L11.4 14.9L14.6 11.4L18.0 8.3L21.8 5.6L25.7 3.5L29.9 1.8L34.2 0.7L38.5 0.1"
            />
            <path id={`${p}-i`} d="M132.6 -5.9L127.4 93.9" />
            <path id={`${p}-p2s`} d="M173.4 4.3L181.3 154.1" />
            <path
              id={`${p}-p2b`}
              d="M215.4 2.1L219.8 2.1L224.2 2.7L228.5 3.8L232.7 5.5L236.7 7.7L240.5 10.3L244.1 13.4L247.4 17.0L250.4 20.9L253.0 25.1L255.3 29.7L257.1 34.5L258.5 39.5L259.4 44.6L259.9 49.8L260.0 55.0L259.6 60.2L258.7 65.3L257.4 70.3L255.6 75.1L253.5 79.6L250.9 83.8L248.0 87.6L244.8 91.1L241.2 94.1L237.5 96.7L233.4 98.8L229.3 100.4L225.0 101.4L220.6 101.9L216.2 101.9L211.8 101.3L207.5 100.2L203.3 98.5L199.3 96.3L195.5 93.7L191.9 90.6L188.6 87.0L185.6 83.1L183.0 78.9L180.7 74.3L178.9 69.5L177.5 64.5L176.6 59.4L176.1 54.2L176.0 49.0L176.4 43.8L177.3 38.7L178.6 33.7L180.4 28.9L182.5 24.4L185.1 20.2L188.0 16.4L191.2 12.9L194.8 9.9L198.5 7.3L202.6 5.2L206.7 3.6L211.0 2.6L215.4 2.1"
            />
          </g>
          <circle
            id={`${p}-idot`}
            className="pipo-dot"
            cx="134.3"
            cy="-37.9"
            r="15"
            fill="#eaf3f7"
          />
          <g className="pipo-robot">
            <path
              id={`${p}-o`}
              d="M333.7 2.0L338.1 2.5L342.4 3.4L346.6 4.9L350.7 6.9L354.5 9.5L358.1 12.4L361.4 15.8L364.4 19.7L367.0 23.8L369.2 28.3L371.1 33.0L372.5 38.0L373.4 43.0L373.9 48.2L374.0 53.5L373.6 58.7L372.7 63.8L371.4 68.8L369.6 73.7L367.5 78.3L364.9 82.6L362.0 86.5L358.8 90.1L355.3 93.3L351.5 96.0L347.5 98.2L343.3 100.0L339.0 101.2L334.7 101.8L330.3 102.0L325.9 101.5L321.6 100.6L317.4 99.1L313.3 97.1L309.5 94.5L305.9 91.6L302.6 88.2L299.6 84.3L297.0 80.2L294.8 75.7L292.9 71.0L291.5 66.0L290.6 61.0L290.1 55.8L290.0 50.5L290.4 45.3L291.3 40.2L292.6 35.2L294.4 30.3L296.5 25.7L299.1 21.4L302.0 17.5L305.2 13.9L308.7 10.7L312.5 8.0L316.5 5.8L320.7 4.0L325.0 2.8L329.3 2.2L333.7 2.0"
              fill="none"
              stroke="#eaf3f7"
              strokeWidth="24"
            />
            <circle cx="319.0" cy="48.0" r="7.0" fill="#eaf3f7" />
            <circle cx="345.0" cy="48.0" r="7.0" fill="#eaf3f7" />
            <path
              d="M338.0 -8.0 L346.0 -32.0"
              fill="none"
              stroke="#eaf3f7"
              strokeWidth="7.00"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="349.0" cy="-40.0" r="12.0" fill="#ff7ab6" />
          </g>
          <g
            id={`${p}-tag`}
            className="pipo-tag"
            fill="none"
            stroke="#eaf3f7"
            strokeWidth="6.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M19.3 200.3L18.9 199.5L18.4 198.7L17.8 198.0L17.1 197.4L16.3 196.8L15.5 196.3L14.6 195.9L13.7 195.5L12.7 195.3L11.7 195.1L10.7 195.0L9.7 195.0L8.7 195.1L7.7 195.3L6.7 195.6L5.8 195.9L4.9 196.3L4.1 196.8L3.4 197.4L2.7 198.1L2.1 198.8L1.6 199.5L1.2 200.3L0.9 201.1L0.7 201.9L0.6 202.8L0.7 203.6L0.8 204.5L1.1 205.3L1.4 206.1L1.8 206.9L2.4 207.6L3.0 208.3L3.7 208.9L4.5 209.4L5.4 209.9L6.3 210.3L7.2 210.6L8.2 210.8L9.2 211.0L10.2 211.0L11.3 211.0L12.4 211.2L13.5 211.4L14.5 211.7L15.4 212.1L16.3 212.6L17.2 213.1L17.9 213.7L18.6 214.4L19.2 215.1L19.7 215.9L20.0 216.7L20.3 217.5L20.4 218.4L20.5 219.2L20.4 220.1L20.2 220.9L19.9 221.7L19.5 222.5L18.9 223.2L18.3 223.9L17.6 224.6L16.8 225.2L15.9 225.7L15.0 226.1L14.0 226.4L13.0 226.7L11.9 226.9L10.8 227.0L9.7 227.0L8.6 226.9L7.6 226.7L6.5 226.5L5.5 226.1L4.6 225.7L3.7 225.2L2.9 224.6L2.2 224.0L1.6 223.3L1.0 222.5L0.6 221.7"
            />
            <path
              d="M39.7 182.2L39.7 217.4L39.7 218.4L39.9 219.4L40.1 220.4L40.4 221.3L40.8 222.2L41.3 223.0L41.8 223.8L42.4 224.5L43.1 225.2L43.8 225.7L44.6 226.2L45.4 226.5L46.3 226.8L47.1 226.9L48.0 227.0"
            />
            <path d="M34.6 196.3L48.6 196.3" />
            <path
              d="M63.4 195.0L63.4 212.3L63.4 213.8L63.7 215.3L64.0 216.8L64.5 218.3L65.2 219.6L65.9 220.9L66.8 222.1L67.8 223.2L68.9 224.2L70.1 225.0L71.3 225.7L72.6 226.3L74.0 226.7L75.4 226.9L76.8 227.0L78.2 226.9L79.6 226.7L81.0 226.3L82.3 225.7L83.5 225.0L84.7 224.2L85.8 223.2L86.8 222.1L87.7 220.9L88.4 219.6L89.1 218.3L89.6 216.8L89.9 215.3L90.2 213.8L90.2 212.3L90.2 195.0"
            />
            <path d="M90.2 195.0L90.2 227.0" />
            <path
              d="M117.8 195.0L119.2 195.1L120.6 195.3L121.9 195.8L123.2 196.4L124.5 197.1L125.7 198.1L126.8 199.1L127.7 200.3L128.6 201.6L129.4 203.0L130.0 204.5L130.5 206.1L130.9 207.7L131.1 209.3L131.2 211.0L131.1 212.7L130.9 214.3L130.5 215.9L130.0 217.5L129.4 219.0L128.6 220.4L127.7 221.7L126.8 222.9L125.7 223.9L124.5 224.9L123.2 225.6L121.9 226.2L120.6 226.7L119.2 226.9L117.8 227.0L116.4 226.9L115.0 226.7L113.6 226.2L112.3 225.6L111.0 224.9L109.9 223.9L108.8 222.9L107.8 221.7L106.9 220.4L106.1 219.0L105.5 217.5L105.0 215.9L104.6 214.3L104.4 212.7L104.3 211.0L104.4 209.3L104.6 207.7L105.0 206.1L105.5 204.5L106.1 203.0L106.9 201.6L107.8 200.3L108.8 199.1L109.9 198.1L111.0 197.1L112.3 196.4L113.6 195.8L115.0 195.3L116.4 195.1L117.8 195.0"
            />
            <path d="M131.2 175.8L131.2 227.0" />
            <path d="M145.3 195.0L145.3 227.0" />
            <path
              d="M172.8 195.0L174.2 195.1L175.6 195.3L177.0 195.8L178.3 196.4L179.5 197.1L180.7 198.1L181.8 199.1L182.8 200.3L183.7 201.6L184.4 203.0L185.1 204.5L185.6 206.1L185.9 207.7L186.2 209.3L186.2 211.0L186.2 212.7L185.9 214.3L185.6 215.9L185.1 217.5L184.4 219.0L183.7 220.4L182.8 221.7L181.8 222.9L180.7 223.9L179.5 224.9L178.3 225.6L177.0 226.2L175.6 226.7L174.2 226.9L172.8 227.0L171.4 226.9L170.0 226.7L168.6 226.2L167.3 225.6L166.1 224.9L164.9 223.9L163.8 222.9L162.8 221.7L161.9 220.4L161.2 219.0L160.5 217.5L160.0 215.9L159.7 214.3L159.4 212.7L159.4 211.0L159.4 209.3L159.7 207.7L160.0 206.1L160.5 204.5L161.2 203.0L161.9 201.6L162.8 200.3L163.8 199.1L164.9 198.1L166.1 197.1L167.3 196.4L168.6 195.8L170.0 195.3L171.4 195.1L172.8 195.0"
            />
            <path d="M222.8 175.8L222.8 227.0" />
            <path
              d="M250.4 195.0L251.8 195.1L253.2 195.3L254.5 195.8L255.8 196.4L257.1 197.1L258.3 198.1L259.4 199.1L260.4 200.3L261.2 201.6L262.0 203.0L262.6 204.5L263.2 206.1L263.5 207.7L263.7 209.3L263.8 211.0L263.7 212.7L263.5 214.3L263.2 215.9L262.6 217.5L262.0 219.0L261.2 220.4L260.4 221.7L259.4 222.9L258.3 223.9L257.1 224.9L255.8 225.6L254.5 226.2L253.2 226.7L251.8 226.9L250.4 227.0L249.0 226.9L247.6 226.7L246.2 226.2L244.9 225.6L243.6 224.9L242.5 223.9L241.4 222.9L240.4 221.7L239.5 220.4L238.7 219.0L238.1 217.5L237.6 215.9L237.2 214.3L237.0 212.7L236.9 211.0L237.0 209.3L237.2 207.7L237.6 206.1L238.1 204.5L238.7 203.0L239.5 201.6L240.4 200.3L241.4 199.1L242.5 198.1L243.6 197.1L244.9 196.4L246.2 195.8L247.6 195.3L249.0 195.1L250.4 195.0"
            />
            <path d="M263.8 195.0L263.8 227.0" />
            <path d="M277.9 175.8L277.9 227.0" />
            <path
              d="M291.3 195.0L292.7 195.1L294.1 195.3L295.5 195.8L296.8 196.4L298.0 197.1L299.2 198.1L300.3 199.1L301.3 200.3L302.2 201.6L303.0 203.0L303.6 204.5L304.1 206.1L304.5 207.7L304.7 209.3L304.8 211.0L304.7 212.7L304.5 214.3L304.1 215.9L303.6 217.5L303.0 219.0L302.2 220.4L301.3 221.7L300.3 222.9L299.2 223.9L298.0 224.9L296.8 225.6L295.5 226.2L294.1 226.7L292.7 226.9L291.3 227.0L289.9 226.9L288.5 226.7L287.2 226.2L285.9 225.6L284.6 224.9L283.4 223.9L282.3 222.9L281.3 221.7L280.5 220.4L279.7 219.0L279.0 217.5L278.5 215.9L278.2 214.3L278.0 212.7L277.9 211.0L278.0 209.3L278.2 207.7L278.5 206.1L279.0 204.5L279.7 203.0L280.5 201.6L281.3 200.3L282.3 199.1L283.4 198.1L284.6 197.1L285.9 196.4L287.2 195.8L288.5 195.3L289.9 195.1L291.3 195.0"
            />
            <path
              d="M338.1 200.3L337.7 199.5L337.2 198.7L336.6 198.0L335.9 197.4L335.2 196.8L334.4 196.3L333.5 195.9L332.6 195.5L331.6 195.3L330.6 195.1L329.6 195.0L328.6 195.0L327.5 195.1L326.5 195.3L325.6 195.6L324.6 195.9L323.8 196.3L322.9 196.8L322.2 197.4L321.5 198.1L320.9 198.8L320.4 199.5L320.1 200.3L319.8 201.1L319.6 201.9L319.5 202.8L319.5 203.6L319.7 204.5L319.9 205.3L320.2 206.1L320.7 206.9L321.2 207.6L321.9 208.3L322.6 208.9L323.4 209.4L324.2 209.9L325.1 210.3L326.1 210.6L327.1 210.8L328.1 211.0L329.1 211.0L330.2 211.0L331.3 211.2L332.3 211.4L333.3 211.7L334.3 212.1L335.2 212.6L336.0 213.1L336.8 213.7L337.5 214.4L338.0 215.1L338.5 215.9L338.9 216.7L339.1 217.5L339.3 218.4L339.3 219.2L339.2 220.1L339.0 220.9L338.7 221.7L338.3 222.5L337.8 223.2L337.2 223.9L336.4 224.6L335.6 225.2L334.8 225.7L333.8 226.1L332.8 226.4L331.8 226.7L330.7 226.9L329.7 227.0L328.6 227.0L327.5 226.9L326.4 226.7L325.4 226.5L324.4 226.1L323.4 225.7L322.6 225.2L321.8 224.6L321.1 224.0L320.4 223.3L319.9 222.5L319.5 221.7"
            />
          </g>
          <circle
            id={`${p}-tdot`}
            className="pipo-dot"
            cx="145.3"
            cy="184.8"
            r="4.2"
            fill="#eaf3f7"
          />
        </symbol>
      </svg>
      <div className="om-stage" key={rodada}>
        <div className="om-word">
          <div className="om-p1">
            <svg>
              <use href={`#${p}-p1s`} />
              <use href={`#${p}-p1b`} />
            </svg>
          </div>
          <div className="om-i">
            <svg><use href={`#${p}-i`} /></svg>
            <div className="om-idot">
              <svg><use href={`#${p}-idot`} stroke="none" /></svg>
            </div>
          </div>
          <div className="om-p2">
            <svg>
              <use href={`#${p}-p2s`} />
              <use href={`#${p}-p2b`} />
            </svg>
          </div>
          <div className="om-o">
            <div className="om-oring">
              <svg><use href={`#${p}-o`} /></svg>
            </div>
          </div>
        </div>
        <svg>
          <use className="om-tag" href={`#${p}-tag`} />
          <use className="om-tdot" href={`#${p}-tdot`} />
        </svg>
        <div className="om-rx">
          <div className="om-ry">
            <div className="om-rs">
              <div className="om-squash">
                <div className="om-tilt">
                  <div className="om-shell">
                    <svg>
                      <ellipse
                        rx="54"
                        ry="62"
                        fill="#eaf3f7"
                        stroke="#03070d"
                        strokeWidth="5"
                      />
                    </svg>
                  </div>
                  <div className="om-ball">
                    <div className="om-face">
                      <div className="om-hole">
                        <svg>
                          <ellipse rx="30" ry="38" fill="#03070d" />
                        </svg>
                      </div>
                      <div className="om-eyes">
                        <svg fill="#eaf3f7">
                          <circle cx="-14" cy="-4" r="7" />
                          <circle cx="14" cy="-4" r="7" />
                        </svg>
                      </div>
                      <div className="om-smile">
                        <svg
                          fill="none"
                          stroke="#eaf3f7"
                          strokeWidth="5"
                          strokeLinecap="round"
                        >
                          <path d="M-22 -1Q-14 -11 -6 -1" />
                          <path d="M6 -1Q14 -11 22 -1" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div className="om-antpos">
                    <div className="om-ant">
                      <svg>
                        <path
                          d="M6 -60L14 -84"
                          stroke="#eaf3f7"
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="17"
                          cy="-92"
                          r="12"
                          fill="#ff7ab6"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
