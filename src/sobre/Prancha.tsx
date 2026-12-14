import { useState, type ReactNode } from 'react';
import { TextoComGlossario } from '../components/TextoComGlossario';
import { Foto, type Fotos } from './Capitulo';
import { FOTOS, VIDEOS, type Foto as DadosDaFoto } from './listas';
import type { Chave } from './textos';
import { linkDoApp, VISTAS } from './vistas';
import './prancha.css';

function dados(id: string): DadosDaFoto {
  const foto = FOTOS.find((f) => f.id === id);
  if (!foto) throw new Error(`a foto ${id} não está em FOTOS`);
  return foto;
}

/**
 * Uma foto do palco, de ponta a ponta: a mesma anatomia das outras para a lupa (figure[data-id] >
 * button > img). A inativa (Saturno tem duas) fica por baixo, apagada, fora do leitor e do Tab.
 */
function Cena({ foto, ativa = true, t, quebradas, aoAbrir, aoQuebrar }: Fotos & { foto: DadosDaFoto; ativa?: boolean }) {
  return (
    <figure className={ativa ? 'cena ativa' : 'cena'} data-id={foto.id} hidden={quebradas.has(foto.id)} aria-hidden={ativa ? undefined : true} inert={!ativa}>
      <button type="button" onClick={() => aoAbrir(foto.id)}>
        <img
          loading="lazy"
          decoding="async"
          src={`img/${foto.id}-1280.webp`}
          srcSet={`img/${foto.id}-1280.webp 1280w, img/${foto.id}-2560.webp 2560w`}
          sizes="(max-aspect-ratio: 1/1) 222vw, 100vw"
          alt={t[foto.alt]}
          onError={() => aoQuebrar(foto.id)}
        />
      </button>
    </figure>
  );
}

type PropsDaPrancha = {
  fotos: Fotos;
  id: string;
  olho: Chave;
  titulo: Chave;
  paragrafos: Chave[];
  fichas: Chave[];
  /** As fotos (e o vídeo) do palco. */
  palco: ReactNode;
  /** A frase curta e as ações, sobre o pé do palco. */
  frase: ReactNode;
  acoes: ReactNode;
  /** A legenda da foto do palco que está na tela. */
  legenda: Chave;
};

/**
 * Uma prancha de destino: a foto manda (palco de ponta a ponta, com o texto curto no pé) e a
 * ciência fica numa segunda camada logo abaixo: as outras fotos numa fileira e os parágrafos
 * e as fichas num `<details>`, no HTML desde o início.
 */
function Prancha({ fotos, id, olho, titulo, paragrafos, fichas, palco, frase, acoes, legenda }: PropsDaPrancha) {
  const { t, lingua } = fotos;
  const secundarias = FOTOS.filter((f) => f.capitulo === id && f.classe !== 'palco');
  return (
    <section className="capitulo prancha" id={id}>
      <div className="palco">
        <div className="tela">{palco}</div>
        <div className="texto">
          <div className="envelope">
            <p className="olho">{t[olho]}</p>
            <h2>{t[titulo]}</h2>
            {frase}
            <div className="acoes-texto">{acoes}</div>
          </div>
        </div>
      </div>
      <div className="envelope camada">
        <p className="legenda"><TextoComGlossario texto={t[legenda]} idioma={lingua} /></p>
        {secundarias.length > 0 && (
          <div className="fileira">
            {secundarias.map((f) => <Foto key={f.id} foto={f} {...fotos} />)}
          </div>
        )}
        <details className="ciencia">
          <summary>{t['prancha.ciencia']}</summary>
          <div className="corpo">
            {paragrafos.map((p) => <p key={p}><TextoComGlossario texto={t[p]} idioma={lingua} /></p>)}
            <ul className="fichas">
              {fichas.map((f) => <li key={f}><TextoComGlossario texto={t[f]} idioma={lingua} /></li>)}
            </ul>
          </div>
        </details>
      </div>
    </section>
  );
}

/** O Sol: o limbo com a proeminência e, por cima dele quando aparece, a cena do filme em movimento. */
export function PranchaDoSol(fotos: Fotos) {
  const { t, lingua } = fotos;
  const [tocando, setTocando] = useState(false);
  const foto = dados('S04-sol-limbo');
  const video = VIDEOS[0];
  return (
    <Prancha
      fotos={fotos}
      id="sol"
      olho="sol.olho"
      titulo="sol.titulo"
      paragrafos={['sol.p1', 'sol.p2']}
      fichas={['sol.f1', 'sol.f2', 'sol.f3']}
      legenda={foto.legenda}
      palco={(
        <>
          <Cena foto={foto} {...fotos} />
          {/* Sem pôster: o quadro dele é outro, e a foto fica até o vídeo tocar de verdade. */}
          <video
            className={tocando ? 'tocando' : undefined}
            muted
            loop
            playsInline
            preload="none"
            src={video.src}
            aria-hidden="true"
            onPlaying={() => setTocando(true)}
            onPause={() => setTocando(false)}
          />
        </>
      )}
      frase={<p className="frase"><TextoComGlossario texto={t['sol.frase']} idioma={lingua} /></p>}
      acoes={(
        <>
          <a href={linkDoApp('?filme=solar&play=1', lingua)}>{t['cta.filme']}</a>
          <a href={linkDoApp(VISTAS[foto.id], lingua)}>{t.ver}</a>
          <a className="discreta" href={linkDoApp(video.cena, lingua)}>{t['mov.ver']}</a>
        </>
      )}
    />
  );
}

/** Saturno, a descoberta: de longe os anéis parecem faixas; um toque e se vê que são blocos de gelo. */
export function PranchaDeSaturno(fotos: Fotos) {
  const { t, lingua } = fotos;
  const [dentro, setDentro] = useState(false);
  const longe = dados('S08-saturno');
  const perto = dados('S07-aneis-contraluz');
  const ativa = dentro ? perto : longe;
  return (
    <Prancha
      fotos={fotos}
      id="saturno"
      olho="saturno.olho"
      titulo="saturno.titulo"
      paragrafos={['saturno.p1', 'saturno.p2']}
      fichas={['saturno.f1', 'saturno.f2', 'saturno.f3']}
      legenda={ativa.legenda}
      palco={(
        <>
          <Cena foto={longe} ativa={!dentro} {...fotos} />
          <Cena foto={perto} ativa={dentro} {...fotos} />
        </>
      )}
      frase={<p className="frase" aria-live="polite">{t[dentro ? 'saturno.dentro' : 'saturno.longe']}</p>}
      acoes={(
        <>
          <button type="button" className="alternar" aria-pressed={dentro} onClick={() => setDentro((d) => !d)}>
            {t[dentro ? 'saturno.verLonge' : 'saturno.verDentro']}
          </button>
          <a href={linkDoApp(VISTAS[ativa.id], lingua)}>{t.ver}</a>
        </>
      )}
    />
  );
}
