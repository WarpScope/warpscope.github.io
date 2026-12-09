import type { RefObject } from 'react';
import type { Lingua, Textos } from './textos';
import { linkDoApp, VISTAS } from './vistas';

type Props = { t: Textos; lingua: Lingua; acoes: RefObject<HTMLDivElement | null> };

export function Abertura({ t, lingua, acoes }: Props) {
  return (
    <section className="abertura">
      <div className="fundo">
        <img
          src="img/S00-abertura-2560.webp"
          srcSet="img/S00-abertura-1280.webp 1280w, img/S00-abertura-2560.webp 2560w"
          sizes="100vw"
          alt={t['abertura.alt']}
          fetchPriority="high"
        />
      </div>
      <div className="envelope">
        <p className="olho">{t['abertura.olho']}</p>
        <h1>{t.marca}</h1>
        <p className="subtitulo">{t['abertura.titulo']}</p>
        <p className="lide">{t['abertura.lide']}</p>
        <div className="acoes" ref={acoes}>
          <a className="botao primario" href={linkDoApp('', lingua)}>{t['cta.embarcar']}</a>
          <a className="botao secundario" href={linkDoApp('?filme=solar&play=1', lingua)}>{t['cta.filme']}</a>
        </div>
      </div>
      <a className="vista-capa" href={linkDoApp(VISTAS['S01-terra-alvorecer'], lingua)}>{t['abertura.vista']}</a>
      {/* convite para rolar: ícones "mouse" e "pointer" do Lucide (ISC, ver LICENSE-lucide.txt) */}
      <div className="rolar" aria-hidden="true">
        <svg className="mouse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="7" /><path className="roda" d="M12 6v4" /></svg>
        <svg className="dedo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 14a8 8 0 0 1-8 8" /><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2" /><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1" /><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10" /><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></svg>
      </div>
    </section>
  );
}

export function Numeros({ t }: { t: Textos }) {
  return (
    <section className="numeros" aria-label={t['numeros.rotulo']}>
      <ul>
        <li className="surge"><strong>328.749</strong><span>{t['numeros.estrelas']}</span></li>
        <li className="surge"><strong>{t['numeros.particulas.n']}</strong><span>{t['numeros.particulas']}</span></li>
        <li className="surge"><strong>54</strong><span>{t['numeros.corpos']}</span></li>
        <li className="surge"><strong>408 km</strong><span>{t['numeros.terra']}</span></li>
        <li className="surge"><strong>{t['numeros.precisao.n']}</strong><span>{t['numeros.precisao']}</span></li>
      </ul>
    </section>
  );
}
