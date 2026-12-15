import { useRef } from 'react';
import { TextoComGlossario } from '../components/TextoComGlossario';
import type { Foto as DadosDaFoto } from './listas';
import type { Lingua, Textos } from './textos';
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

/**
 * "Por que é diferente" e "Por dentro": o olho, o título, um parágrafo e os seis itens numa lista
 * tipográfica. No telefone os itens ficam num `<details>` fechado; no computador o CSS os mostra
 * sempre (onde o navegador entende `::details-content`; nos outros, o `<details>` fica como está).
 */
export function PorDentro({ t, lingua, prefixo }: { t: Textos; lingua: Lingua; prefixo: 'dif' | 'tec' }) {
  return (
    <section className="capitulo por-dentro" id={prefixo === 'dif' ? 'diferente' : 'tecnica'}>
      <div className="envelope">
        <header className="surge">
          <p className="olho">{t[`${prefixo}.olho`]}</p>
          <h2>{t[`${prefixo}.titulo`]}</h2>
          <p><TextoComGlossario texto={t[`${prefixo}.p1`]} idioma={lingua} /></p>
        </header>
        <details className="ciencia mais">
          <summary>{t[`${prefixo}.mais`]}</summary>
          <ul className="itens">
            {([1, 2, 3, 4, 5, 6] as const).map((n) => (
              <li key={n}>
                <h3>{t[`${prefixo}.t${n}`]}</h3>
                <p><TextoComGlossario texto={t[`${prefixo}.d${n}`]} idioma={lingua} /></p>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}

// As fotos: duas larguras, carregadas só perto da tela; a que não carrega some com a legenda.
// A moldura se inclina de leve para o ponteiro (variáveis de `usePonteiro`, desenhadas no CSS).
// `sizes` só muda onde a foto tem outra largura no computador (as do momento editorial, `Prancha`).
export function Foto({ foto, t, lingua, quebradas, aoAbrir, aoQuebrar, sizes = '(max-width: 960px) 84vw, 620px' }: Fotos & { foto: DadosDaFoto; sizes?: string }) {
  const quadro = useRef<HTMLElement>(null);
  usePonteiro(quadro);
  const vista = VISTAS[foto.id];
  return (
    <figure ref={quadro} className={foto.classe} data-id={foto.id} hidden={quebradas.has(foto.id)}>
      <button type="button" onClick={() => aoAbrir(foto.id)}>
        <img
          loading="lazy"
          decoding="async"
          src={`img/${foto.id}-1280.webp`}
          srcSet={`img/${foto.id}-1280.webp 1280w, img/${foto.id}-2560.webp 2560w`}
          sizes={sizes}
          width={1280}
          height={720}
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
