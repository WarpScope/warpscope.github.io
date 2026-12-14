import { useRef, type ReactNode } from 'react';
import { TextoComGlossario } from '../components/TextoComGlossario';
import { FOTOS, type Foto as DadosDaFoto } from './listas';
import type { Chave, Lingua, Textos } from './textos';
import { usePonteiro } from './usePonteiro';
import { linkDoApp, VISTAS } from './vistas';
import './fundo.css';

/** O que cada foto precisa da página: os textos, a língua dos links e a lupa. */
export type Fotos = {
  t: Textos;
  lingua: Lingua;
  quebradas: ReadonlySet<string>;
  aoAbrir: (id: string) => void;
  aoQuebrar: (id: string) => void;
};

type PropsDoCapitulo = {
  id: string;
  t: Textos;
  lingua: Lingua;
  olho: Chave;
  titulo: Chave;
  paragrafos: Chave[];
  fichas?: Chave[];
  /** Raios de luz e a carta celeste atrás do texto (só "Por que é diferente" e "Por dentro"). */
  ceu?: boolean;
  children: ReactNode;
};

export function Capitulo({ id, t, lingua, olho, titulo, paragrafos, fichas, ceu, children }: PropsDoCapitulo) {
  return (
    <section className={ceu ? 'capitulo com-ceu' : 'capitulo'} id={id}>
      {ceu && <Ceu />}
      <div className="envelope">
        <header className="surge">
          <div>
            <p className="olho">{t[olho]}</p>
            <h2>{t[titulo]}</h2>
          </div>
          <div>
            {paragrafos.map((p) => <p key={p}><TextoComGlossario texto={t[p]} idioma={lingua} /></p>)}
          </div>
          {fichas && (
            <ul className="fichas">
              {fichas.map((f) => <li key={f}><TextoComGlossario texto={t[f]} idioma={lingua} /></li>)}
            </ul>
          )}
        </header>
        {children}
      </div>
    </section>
  );
}

// A carta celeste: órbitas e um anel de graduação, traço de 1 px que não engrossa com a escala.
const CENTRO_DA_CARTA = [300, 1900] as const;
const GRADUACAO = Array.from({ length: 13 }, (_, i) => ((-128 + i * 7.5) * Math.PI) / 180)
  .map((a) => {
    const [cx, cy] = CENTRO_DA_CARTA;
    const ponto = (r: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    return `M${ponto(1350)}L${ponto(1650)}`;
  })
  .join('');

/** Raios de luz oblíquos vindos do alto e a carta celeste, atrás do texto do capítulo. */
function Ceu() {
  return (
    <div className="ceu" aria-hidden="true">
      <div className="raios" />
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="1">
        <g transform="rotate(-14 1010 130)">
          {[150, 290, 450, 640, 860].map((r, i) => (
            <ellipse key={r} cx="1010" cy="130" rx={r} ry={r * 0.36} vectorEffect="non-scaling-stroke" strokeDasharray={i % 2 ? '2 7' : undefined} />
          ))}
          <circle cx="1300" cy="130" r="3" fill="currentColor" stroke="none" />
          <circle cx="1010" cy="292" r="2" fill="currentColor" stroke="none" />
        </g>
        {[1350, 1500, 1650].map((r) => (
          <circle key={r} cx={CENTRO_DA_CARTA[0]} cy={CENTRO_DA_CARTA[1]} r={r} vectorEffect="non-scaling-stroke" />
        ))}
        <path d={GRADUACAO} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

/** Os seis cartões de texto de "Por que é diferente" e de "Por dentro". */
export function Artigos({ t, lingua, prefixo }: { t: Textos; lingua: Lingua; prefixo: 'dif' | 'tec' }) {
  return (
    <div className="tecnica">
      {([1, 2, 3, 4, 5, 6] as const).map((n) => (
        <Cartao key={n} titulo={t[`${prefixo}.t${n}` as const]} texto={t[`${prefixo}.d${n}` as const]} lingua={lingua} />
      ))}
    </div>
  );
}

/** Um cartão com holofote: a luz segue o ponteiro (variáveis de `usePonteiro`, desenhadas no CSS). */
function Cartao({ titulo, texto, lingua }: { titulo: string; texto: string; lingua: Lingua }) {
  const cartao = useRef<HTMLElement>(null);
  usePonteiro(cartao);
  return <article ref={cartao} className="surge"><h3>{titulo}</h3><p><TextoComGlossario texto={texto} idioma={lingua} /></p></article>;
}

export function Quadro({ capitulo, ...fotos }: Fotos & { capitulo: string }) {
  return (
    <div className="quadro">
      {FOTOS.filter((f) => f.capitulo === capitulo).map((f) => <Foto key={f.id} foto={f} {...fotos} />)}
    </div>
  );
}

// As fotos: duas larguras, carregadas só perto da tela; a que não carrega some com a legenda.
// A moldura se inclina de leve para o ponteiro (variáveis de `usePonteiro`, desenhadas no CSS).
export function Foto({ foto, t, lingua, quebradas, aoAbrir, aoQuebrar }: Fotos & { foto: DadosDaFoto }) {
  const quadro = useRef<HTMLElement>(null);
  usePonteiro(quadro);
  const vista = VISTAS[foto.id];
  const grande = foto.classe.split(' ').includes('grande');
  return (
    <figure ref={quadro} className={foto.classe} data-id={foto.id} hidden={quebradas.has(foto.id)}>
      <button type="button" onClick={() => aoAbrir(foto.id)}>
        <img
          loading="lazy"
          decoding="async"
          src={`img/${foto.id}-1280.webp`}
          srcSet={`img/${foto.id}-1280.webp 1280w, img/${foto.id}-2560.webp 2560w`}
          sizes={grande ? '(max-width: 1240px) 100vw, 1240px' : '(max-width: 960px) 100vw, 620px'}
          alt={t[foto.alt]}
          onError={() => aoQuebrar(foto.id)}
        />
      </button>
      <figcaption>
        <span><TextoComGlossario texto={t[foto.legenda]} idioma={lingua} /></span>
        <a href={vista ? linkDoApp(vista, lingua) : '#'} hidden={!vista}>{t[foto.ver]}</a>
      </figcaption>
    </figure>
  );
}
