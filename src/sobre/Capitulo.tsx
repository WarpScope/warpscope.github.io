import type { ReactNode } from 'react';
import { FOTOS, type Foto as DadosDaFoto } from './listas';
import type { Chave, Lingua, Textos } from './textos';
import { linkDoApp, VISTAS } from './vistas';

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
  olho: Chave;
  titulo: Chave;
  paragrafos: Chave[];
  fichas?: Chave[];
  children: ReactNode;
};

export function Capitulo({ id, t, olho, titulo, paragrafos, fichas, children }: PropsDoCapitulo) {
  return (
    <section className="capitulo" id={id}>
      <div className="envelope">
        <header className="surge">
          <div>
            <p className="olho">{t[olho]}</p>
            <h2>{t[titulo]}</h2>
          </div>
          <div>
            {paragrafos.map((p) => <p key={p}>{t[p]}</p>)}
          </div>
          {fichas && (
            <ul className="fichas">
              {fichas.map((f) => <li key={f}>{t[f]}</li>)}
            </ul>
          )}
        </header>
        {children}
      </div>
    </section>
  );
}

/** Os seis cartões de texto de "Por que é diferente" e de "Por dentro". */
export function Artigos({ t, prefixo }: { t: Textos; prefixo: 'dif' | 'tec' }) {
  return (
    <div className="tecnica">
      {([1, 2, 3, 4, 5, 6] as const).map((n) => (
        <article key={n} className="surge"><h3>{t[`${prefixo}.t${n}` as const]}</h3><p>{t[`${prefixo}.d${n}` as const]}</p></article>
      ))}
    </div>
  );
}

export function Quadro({ capitulo, ...fotos }: Fotos & { capitulo: string }) {
  return (
    <div className="quadro">
      {FOTOS.filter((f) => f.capitulo === capitulo).map((f) => <Foto key={f.id} foto={f} {...fotos} />)}
    </div>
  );
}

// As fotos: duas larguras, carregadas só perto da tela; a que não carrega some com a legenda.
function Foto({ foto, t, lingua, quebradas, aoAbrir, aoQuebrar }: Fotos & { foto: DadosDaFoto }) {
  const vista = VISTAS[foto.id];
  const grande = foto.classe.split(' ').includes('grande');
  return (
    <figure className={foto.classe} data-id={foto.id} hidden={quebradas.has(foto.id)}>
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
        <span>{t[foto.legenda]}</span>
        <a href={vista ? linkDoApp(vista, lingua) : '#'} hidden={!vista}>{t[foto.ver]}</a>
      </figcaption>
    </figure>
  );
}
