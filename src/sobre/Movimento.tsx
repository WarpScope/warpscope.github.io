import { TextoComGlossario } from '../components/TextoComGlossario';
import { VIDEOS } from './listas';
import type { Lingua, Textos } from './textos';
import { linkDoApp } from './vistas';

// O estilo do título fica no elemento, como estava no HTML: mesma cascata.
const TITULO = { fontSize: 'clamp(34px, 4.6vw, 62px)', lineHeight: '1.06', marginTop: '12px' };

export default function Movimento({ t, lingua }: { t: Textos; lingua: Lingua }) {
  return (
    <section className="movimento" id="movimento">
      <div className="envelope">
        <header className="surge">
          <p className="olho">{t['mov.olho']}</p>
          <h2 className="titulo-mov" style={TITULO}>{t['mov.titulo']}</h2>
        </header>
        <div className="videos">
          {/* O primeiro (o Sol) toca no palco da prancha dele. */}
          {VIDEOS.slice(1).map((v) => (
            <figure key={v.src} className="surge">
              <video muted loop playsInline preload="none" poster={v.poster} src={v.src} />
              <figcaption>
                <span><TextoComGlossario texto={t[v.legenda]} idioma={lingua} /></span>
                <a href={linkDoApp(v.cena, lingua)}>{t['mov.ver']}</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
