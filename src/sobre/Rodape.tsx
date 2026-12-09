import { CREDITOS } from './listas';
import type { Lingua, Textos } from './textos';
import { linkDoApp } from './vistas';

export function Convite({ t, lingua }: { t: Textos; lingua: Lingua }) {
  return (
    <section className="convite">
      <img src="img/S16-via-lactea-angulo-1280.webp" alt="" loading="lazy" />
      <div className="surge">
        <h2>{t['fim.titulo']}</h2>
        <p>{t['fim.p']}</p>
        <div className="acoes">
          <a className="botao primario" href={linkDoApp('', lingua)}>{t['cta.embarcar']}</a>
          <a className="botao secundario" href={linkDoApp('?atlas=1', lingua)}>{t['cta.atlas']}</a>
        </div>
      </div>
    </section>
  );
}

export function Rodape({ t }: { t: Textos }) {
  return (
    <footer className="rodape">
      <div className="envelope colunas">
        <div>
          <h3>{t['rod.imagens.t']}</h3>
          <p>{t['rod.imagens']}</p>
        </div>
        <div>
          <h3>{t['rod.dados.t']}</h3>
          <ul>
            {CREDITOS.map((c) => (
              <li key={c.texto}><b>{c.fonte}</b> — <span>{t[c.texto]}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
