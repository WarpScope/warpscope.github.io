import { useEffect, useRef, useState } from 'react';
import { MarcaPipo } from '../components/MarcaPipo';
import { EMAIL_DE_APOIO } from '../lib/apoio';
import Botao from './Botao';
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
          <Botao tipo="primario" href={linkDoApp('', lingua)}>{t['cta.embarcar']}</Botao>
          <Botao tipo="secundario" href={linkDoApp('?atlas=1', lingua)}>{t['cta.atlas']}</Botao>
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
      <Pipo t={t} />
    </footer>
  );
}

/** A marca da Pipo Studio Labs, que toca a cena uma vez quando o rodapé aparece, e o convite para apoiar. */
function Pipo({ t }: { t: Textos }) {
  const palco = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    // A cena dura 7 s: entrar pelo pé da tela enquanto a pessoa ainda lê os créditos a gastava sem ninguém ver.
    // Ela começa com a rolagem parada e a marca inteira na tela, acima do quarto de baixo dela — ou no fim
    // da página, que em tela alta não deixa a marca subir tanto.
    let espera = 0;
    const olhar = () => {
      const { top, bottom } = el.getBoundingClientRect();
      const noFim = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      if (top < 0 || bottom > innerHeight || (bottom > innerHeight * 0.75 && !noFim)) return;
      setVisto(true);
      parar();
    };
    const armar = () => { clearTimeout(espera); espera = window.setTimeout(olhar, 400); };
    const parar = () => { removeEventListener('scroll', armar); removeEventListener('resize', armar); clearTimeout(espera); };
    addEventListener('scroll', armar, { passive: true });
    addEventListener('resize', armar);
    armar();
    return parar;
  }, []);
  const email = `mailto:${EMAIL_DE_APOIO}?subject=${encodeURIComponent(t['rod.apoio.assunto'])}`;
  return (
    <div className="envelope pipo">
      {/* a cena só monta ao aparecer, para tocar do começo diante de quem chegou */}
      <div className="pipo-palco" ref={palco}>{visto && <MarcaPipo tamanho={84} />}</div>
      <p className="pipo-autoria">{t['rod.autoria']}</p>
      <div className="pipo-apoio">
        <h3>{t['rod.apoio.t']}</h3>
        <p>{t['rod.apoio']}</p>
        <a href={email}>{EMAIL_DE_APOIO}</a>
      </div>
    </div>
  );
}
