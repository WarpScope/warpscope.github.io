import type { Lingua, Textos } from './textos';
import { linkDoApp } from './vistas';

type Props = { t: Textos; lingua: Lingua; solido: boolean; aposCapa: boolean; aoEscolher: (lingua: Lingua) => void };

const SECOES = ['sol', 'terra', 'saturno', 'mundos', 'estrelas', 'galaxia', 'honestidade'] as const;

export default function Topo({ t, lingua, solido, aposCapa, aoEscolher }: Props) {
  const classe = ['topo', solido && 'solido', aposCapa && 'apos-capa'].filter(Boolean).join(' ');
  return (
    <header className={classe} id="topo">
      <a className="marca" href="#inicio">{t.marca}</a>
      <nav aria-label={t['nav.rotulo']}>
        {SECOES.map((s) => (
          <a key={s} href={`#${s}`}>{t[`nav.${s}` as const]}</a>
        ))}
      </nav>
      <div className="idioma" role="group" aria-label="Idioma / Language">
        <button type="button" aria-pressed={lingua === 'pt'} onClick={() => aoEscolher('pt')}>PT</button>
        <button type="button" aria-pressed={lingua === 'en'} onClick={() => aoEscolher('en')}>EN</button>
      </div>
      <a className="botao primario" href={linkDoApp('', lingua)}>{t['cta.abrir']}</a>
    </header>
  );
}
