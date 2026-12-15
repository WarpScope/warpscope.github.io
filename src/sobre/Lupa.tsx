import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { Foto } from './listas';
import type { Lingua, Textos } from './textos';
import { linkDoApp, VISTAS } from './vistas';
import './fundo.css';

type Props = {
  t: Textos;
  lingua: Lingua;
  dialogo: RefObject<HTMLDialogElement | null>;
  /** A foto na tela; `null` até a primeira abertura (sem `src`, nada baixa antes). */
  foto: Foto | null;
  aoPassar: (passo: number) => void;
};

/** A mesma foto na página, se já carregou: segura o lugar até a versão grande chegar. */
function fotoDaPagina(id: string) {
  const img = document.querySelector<HTMLImageElement>(`figure[data-id="${id}"] img`);
  return img?.complete && img.naturalWidth ? img.currentSrc : null;
}

/**
 * Deixa a imagem `velha` no véu, por cima da `nova`, até a nova poder ser desenhada, e então
 * apaga o véu devagar: a troca nunca mostra o fundo vazio nem a foto nova pela metade. Devolve
 * o cancelamento, que diz se a velha ainda estava inteira na tela (a nova não tinha chegado).
 */
function cruzar(veu: HTMLImageElement, nova: HTMLImageElement, velha: string) {
  let animacao: Animation | null = null;
  let vivo = true;
  const apagar = () => {
    if (!vivo || animacao) return;
    veu.style.opacity = '0';
    animacao = veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
    animacao.onfinish = () => veu.removeAttribute('src');
  };
  veu.src = velha;
  veu.style.opacity = '1';
  const limite = setTimeout(apagar, 2500); // rede lenta: depois disso a nova aparece enquanto chega
  nova.decode().then(apagar, apagar).finally(() => clearTimeout(limite));
  return () => {
    vivo = false;
    clearTimeout(limite);
    if (!animacao) return true;
    animacao.cancel();
    veu.style.opacity = '0';
    return false;
  };
}

// Lupa: clique numa foto abre em tela cheia; setas e Esc navegam; clique fora fecha.
export default function Lupa({ t, lingua, dialogo, foto, aoPassar }: Props) {
  const vista = foto ? VISTAS[foto.id] : undefined;
  const src = foto ? `img/${foto.id}-2560.webp` : undefined;
  const imagem = useRef<HTMLImageElement>(null);
  const veu = useRef<HTMLImageElement>(null);
  /** O que a lupa aberta mostra; `null` com ela fechada, para a próxima abertura não cruzar com a foto antiga. */
  const naTela = useRef<string | null>(null);
  const cancelar = useRef<(() => boolean) | null>(null);

  // Sem lista de dependências: abrir sempre redesenha a lupa, e o `showModal` já rodou quando
  // o efeito roda; só aqui se sabe se a troca é uma passagem (cruza com a anterior) ou uma abertura.
  useLayoutEffect(() => {
    const d = dialogo.current;
    const nova = imagem.current;
    const v = veu.current;
    if (!d?.open || !nova || !v || !foto || !src || naTela.current === src) return;
    const anterior = naTela.current;
    naTela.current = src;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const segurando = cancelar.current?.() ?? false;
    cancelar.current = null;
    const velha = segurando ? v.src : anterior ?? fotoDaPagina(foto.id);
    if (velha && velha !== nova.src) cancelar.current = cruzar(v, nova, velha);
  });

  // A grande não veio: a 1280 da mesma foto (a da página) a substitui; se nem ela vem, a lupa fecha
  // (sem foto, o quadro ficaria vazio).
  const semFoto = () => {
    const img = imagem.current;
    if (!img || !foto) return;
    const menor = `img/${foto.id}-1280.webp`;
    if (img.getAttribute('src') === menor) dialogo.current?.close();
    else img.src = menor;
  };

  const fechou = () => {
    cancelar.current?.();
    cancelar.current = null;
    naTela.current = null;
    const v = veu.current;
    if (!v) return;
    v.style.opacity = '0';
    v.removeAttribute('src');
  };

  return (
    <dialog
      className="lupa"
      id="lupa"
      aria-label={t['lupa.rotulo']}
      ref={dialogo}
      onClose={fechou}
      onClick={(e) => {
        const alvo = e.target as HTMLElement;
        if (alvo === e.currentTarget || alvo.classList.contains('palco')) e.currentTarget.close();
      }}
    >
      <div className="palco">
        <img ref={imagem} alt={foto ? t[foto.alt] : ''} src={src} onError={semFoto} />
        <img ref={veu} className="veu" alt="" aria-hidden="true" />
        <p>{foto ? t[foto.legenda] : ''}</p>
        <a className="vista" href={vista ? linkDoApp(vista, lingua) : '#'} hidden={Boolean(foto) && !vista}>{t.ver}</a>
      </div>
      <button className="fechar" type="button" aria-label={t['lupa.fechar']} onClick={() => dialogo.current?.close()}>✕</button>
      <button className="antes" type="button" aria-label={t['lupa.antes']} onClick={() => aoPassar(-1)}>‹</button>
      <button className="depois" type="button" aria-label={t['lupa.depois']} onClick={() => aoPassar(1)}>›</button>
    </dialog>
  );
}
