import { useLayoutEffect, useRef } from 'react';
import Botao from './Botao';
import { useBotao } from './botoes';
import { usePreBusca } from './preBusca';
import type { Lingua, Textos } from './textos';
import { ENTRADA, linkDoApp } from './vistas';
import './capa.css';

type Props = { t: Textos; lingua: Lingua; solido: boolean; aposCapa: boolean; capitulo: string | null; aoEscolher: (lingua: Lingua) => void };

const SECOES = ['sol', 'saturno', 'terra', 'mundos', 'estrelas', 'galaxia', 'honestidade'] as const;

export default function Topo({ t, lingua, solido, aposCapa, capitulo, aoEscolher }: Props) {
  const nav = useRef<HTMLElement>(null);
  const idioma = useRef<HTMLDivElement>(null);
  const ativo = SECOES.find((s) => s === capitulo) ?? null;
  const classe = ['topo', solido && 'solido', aposCapa && 'apos-capa'].filter(Boolean).join(' ');

  useBotao(idioma, 'discretas');
  usePreBusca();

  // A pílula da navegação vai para trás do link do capítulo na tela. As medidas vão direto
  // para o estilo; o observador refaz a conta quando a navegação muda de tamanho (janela,
  // língua, a fonte que chega) e a esconde quando ela some (telas estreitas).
  useLayoutEffect(() => {
    const n = nav.current;
    if (!n) return;
    const medir = () => {
      const link = ativo ? n.querySelector<HTMLElement>(`a[href="#${ativo}"]`) : null;
      const visivel = !!link && link.offsetWidth > 0;
      n.style.setProperty('--pilula-o', visivel ? '1' : '0');
      if (!visivel) return;
      n.style.setProperty('--pilula-x', `${link.offsetLeft}px`);
      n.style.setProperty('--pilula-w', `${link.offsetWidth}px`);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(n);
    return () => observador.disconnect();
  }, [ativo, lingua]);

  return (
    <header className={classe} id="topo">
      <a className="marca" href="#inicio">{t.marca}</a>
      <nav aria-label={t['nav.rotulo']} ref={nav}>
        <span className="pilula" aria-hidden="true" />
        {SECOES.map((s) => (
          <a key={s} href={`#${s}`} aria-current={s === ativo ? 'true' : undefined}>{t[`nav.${s}` as const]}</a>
        ))}
      </nav>
      <div className="idioma" role="group" aria-label="Idioma / Language" ref={idioma}>
        <span className={lingua === 'en' ? 'pilula en' : 'pilula'} aria-hidden="true" />
        <button type="button" aria-pressed={lingua === 'pt'} onClick={() => aoEscolher('pt')}>PT</button>
        <button type="button" aria-pressed={lingua === 'en'} onClick={() => aoEscolher('en')}>EN</button>
      </div>
      <Botao tipo="primario" href={linkDoApp(ENTRADA, lingua)}>{t['cta.abrir']}</Botao>
    </header>
  );
}
