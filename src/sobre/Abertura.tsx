import { Fragment, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { preload } from 'react-dom';
import Botao from './Botao';
import Fita from './Fita';
import Rolar from './Rolar';
import type { Lingua, Textos } from './textos';
import { ENTRADA, linkDoApp, VISTAS } from './vistas';
import './capa.css';

type Props = { t: Textos; lingua: Lingua; acoes: RefObject<HTMLDivElement | null> };

// Em pé estreito (a caixa da foto mais alta que larga) o recorte de 1396 px traz o mesmo enquadramento
// da 2560 com `object-position: 78%` (ele começa no px 908 = 0,78 × 1164); acima de 7/10 a caixa já é
// mais larga que o recorte. O React não emite o preload de um <img> dentro de <picture>: os dois vêm
// daqui, com as mesmas condições dos <source>, um por orientação.
const RETRATO = '(max-aspect-ratio: 7/10)';
const CAPA_RETRATO = 'img/S00-abertura-retrato-1396.webp';
const CAPA_SRCSET = 'img/S00-abertura-1280.webp 1280w, img/S00-abertura-2560.webp 2560w';
const CAPA_SIZES = '(max-aspect-ratio: 1/1) 132vh, 100vw';
const PASSO_TITULO = 0.09; // s entre uma palavra e a seguinte
const INICIO = 0.1;

/**
 * Cada palavra surge do desfoque, uma depois da outra, só em CSS: o atraso de cada uma sai da
 * posição dela, igual em qualquer render. Os espaços ficam entre as palavras, então o texto e o
 * nome lido pelo leitor de tela continuam exatamente a frase.
 */
function Palavras({ texto, inicio, passo }: { texto: string; inicio: number; passo: number }) {
  return texto.split(' ').map((palavra, i) => (
    <Fragment key={`${i}-${palavra}`}>
      {i > 0 && ' '}
      <span className="palavra" style={{ animationDelay: `${(inicio + i * passo).toFixed(2)}s` }}>{palavra}</span>
    </Fragment>
  ));
}

/**
 * A capa: a foto de ponta a ponta e, no pé, a promessa, o convite e o que tranquiliza. Em pé o
 * Sol, a Via Láctea e o arco azul do ar ficam no alto, livres de texto (só o CSS decide o recorte).
 * Em pé a foto é desenhada com 74% da altura da tela (132vh de largura), na resolução da 2560
 * (nas nuvens a 1280 se vê mais mole, nitidez-1280-2560-v2.png); no telefone em pé vem só o recorte
 * dela que aparece (110 kB contra 162 kB: LCP de 6,2 para 4,8 s no Slow 4G, capa-vertical-controlada-v5.png).
 */
export function Abertura({ t, lingua, acoes }: Props) {
  preload(CAPA_RETRATO, { as: 'image', media: RETRATO, fetchPriority: 'high' });
  preload('img/S00-abertura-2560.webp', { as: 'image', media: `not all and ${RETRATO}`, imageSrcSet: CAPA_SRCSET, imageSizes: CAPA_SIZES, fetchPriority: 'high' });
  return (
    <section className="abertura">
      <div className="fundo">
        <picture>
          <source media={RETRATO} srcSet={CAPA_RETRATO} width={1396} height={1440} />
          <img
            src="img/S00-abertura-2560.webp"
            srcSet={CAPA_SRCSET}
            sizes={CAPA_SIZES}
            alt={t['abertura.alt']}
            width={2560}
            height={1440}
            fetchPriority="high"
          />
        </picture>
      </div>
      <div className="envelope">
        <p className="olho">{t['abertura.olho']}</p>
        <h1><Palavras texto={t['abertura.titulo']} inicio={INICIO} passo={PASSO_TITULO} /></h1>
        <p className="lide">{t['abertura.lide']}</p>
        <div className="acoes" ref={acoes}>
          <Botao tipo="primario" href={linkDoApp(ENTRADA, lingua)}>{t['cta.embarcar']}</Botao>
          <a className="modo-leve" href={linkDoApp(`${ENTRADA}&q=performance`, lingua)}>{t['cta.leve']}</a>
        </div>
        <p className="gratis">{t['abertura.gratis']}</p>
        {/* a legenda da foto vem depois do convite: no telefone fica no pé, discreta; no computador, no canto */}
        <a className="vista-capa" href={linkDoApp(VISTAS['S00-abertura'], lingua)}>{t['abertura.vista']}</a>
      </div>
      <Rolar t={t} />
    </section>
  );
}

const DURACAO_DA_CONTAGEM = 1100; // ms

/**
 * O número escrito com os separadores do texto final, numa fração `f` do valor: `casas` diz
 * quantos dígitos vêm depois da vírgula (ou do ponto), e o outro sinal, se houver, separa milhares.
 */
function escrever(final: string, casas: number, f: number): string {
  const achado = /\d[\d.,]*/.exec(final);
  if (!achado) return final;
  const bruto = achado[0];
  const inteiro = casas ? bruto.slice(0, -casas - 1) : bruto;
  const decimal = casas ? bruto[bruto.length - casas - 1] : '';
  const milhar = /[.,]/.exec(inteiro)?.[0] ?? '';
  const valor = Number(inteiro.replace(/[.,]/g, '') + (casas ? `.${bruto.slice(-casas)}` : ''));
  const [i, d] = (valor * f).toFixed(casas).split('.');
  const numero = (milhar ? i.replace(/\B(?=(\d{3})+(?!\d))/g, milhar) : i) + (d ? decimal + d : '');
  return final.slice(0, achado.index) + numero + final.slice(achado.index + bruto.length);
}

/**
 * Um número que conta de zero até o valor (saída exponencial) quando o item aparece, uma vez.
 * O HTML já traz o valor final, legível sem JavaScript. A volta a zero acontece no mesmo quadro
 * em que o `.surge` do item começa a surgir da transparência, então não se vê; com menos
 * movimento não há contagem. Os quadros mexem só no texto do nó, nunca no estado do React.
 */
function Contagem({ valor, casas = 0 }: { valor: string; casas?: number }) {
  const ref = useRef<HTMLElement>(null);
  const alvo = useRef(valor);

  useLayoutEffect(() => {
    alvo.current = valor;
  }, [valor]);

  useEffect(() => {
    const el = ref.current;
    const no = el?.firstChild;
    if (!el || !(no instanceof Text) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let quadro = 0;
    // A mesma margem do `.surge` da página: a contagem começa quando o item começa a aparecer.
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olho.disconnect();
      const inicio = performance.now();
      const passo = (agora: number) => {
        const p = Math.min(1, (agora - inicio) / DURACAO_DA_CONTAGEM);
        no.nodeValue = p < 1 ? escrever(alvo.current, casas, 1 - 2 ** (-10 * p)) : alvo.current;
        if (p < 1) quadro = requestAnimationFrame(passo);
      };
      passo(inicio);
    }, { rootMargin: '0px 0px -8% 0px' });
    olho.observe(el);
    return () => {
      olho.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [casas]);

  return <strong ref={ref}>{valor}</strong>;
}

export function Numeros({ t }: { t: Textos }) {
  return (
    <section className="numeros" id="numeros" aria-label={t['numeros.rotulo']}>
      <Fita texto={t['abertura.fita']} />
      <ul>
        <li className="surge"><Contagem valor={t['numeros.estrelas.n']} /><span>{t['numeros.estrelas']}</span></li>
        <li className="surge"><Contagem valor={t['numeros.particulas.n']} casas={1} /><span>{t['numeros.particulas']}</span></li>
        <li className="surge"><Contagem valor="48" /><span>{t['numeros.corpos']}</span></li>
        <li className="surge"><Contagem valor="408 km" /><span>{t['numeros.terra']}</span></li>
        <li className="surge"><strong>{t['numeros.precisao.n']}</strong><span>{t['numeros.precisao']}</span></li>
      </ul>
    </section>
  );
}
