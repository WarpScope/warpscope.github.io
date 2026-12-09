import type { RefObject } from 'react';
import type { Foto } from './listas';
import type { Lingua, Textos } from './textos';
import { linkDoApp, VISTAS } from './vistas';

type Props = {
  t: Textos;
  lingua: Lingua;
  dialogo: RefObject<HTMLDialogElement | null>;
  /** A foto na tela; `null` até a primeira abertura (sem `src`, nada baixa antes). */
  foto: Foto | null;
  aoPassar: (passo: number) => void;
};

// Lupa: clique numa foto abre em tela cheia; setas e Esc navegam; clique fora fecha.
export default function Lupa({ t, lingua, dialogo, foto, aoPassar }: Props) {
  const vista = foto ? VISTAS[foto.id] : undefined;
  return (
    <dialog
      className="lupa"
      id="lupa"
      aria-label={t['lupa.rotulo']}
      ref={dialogo}
      onClick={(e) => {
        const alvo = e.target as HTMLElement;
        if (alvo === e.currentTarget || alvo.classList.contains('palco')) e.currentTarget.close();
      }}
    >
      <div className="palco">
        <img alt={foto ? t[foto.alt] : ''} src={foto ? `img/${foto.id}-2560.webp` : undefined} />
        <p>{foto ? t[foto.legenda] : ''}</p>
        <a className="vista" href={vista ? linkDoApp(vista, lingua) : '#'} hidden={Boolean(foto) && !vista}>{t.ver}</a>
      </div>
      <button className="fechar" type="button" aria-label={t['lupa.fechar']} onClick={() => dialogo.current?.close()}>✕</button>
      <button className="antes" type="button" aria-label={t['lupa.antes']} onClick={() => aoPassar(-1)}>‹</button>
      <button className="depois" type="button" aria-label={t['lupa.depois']} onClick={() => aoPassar(1)}>›</button>
    </dialog>
  );
}
