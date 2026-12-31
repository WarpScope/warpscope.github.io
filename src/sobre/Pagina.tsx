import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Abertura, Numeros } from './Abertura';
import { PorDentro } from './Capitulo';
import { FOTOS } from './listas';
import Fundo from './Fundo';
import Lupa from './Lupa';
import { PranchaDaGalaxia, PranchaDasEstrelas, PranchaDaTerra, PranchaDeSaturno, PranchaDoSelo, PranchaDosMundos, PranchaDoSol } from './Prancha';
import { Convite, Rodape } from './Rodape';
import { textosDe, type Lingua } from './textos';
import Topo from './Topo';
import { useCapituloAtual } from './useCapituloAtual';

// A escada do <head> de `sobre/index.html` lê a mesma chave.
const CHAVE_DA_LINGUA = 'mde-landing-lingua';

function guardarLingua(lingua: Lingua) {
  try { window.localStorage.setItem(CHAVE_DA_LINGUA, lingua); } catch { /* sem armazenamento */ }
}

/** O conjunto das fotos (e dos trechos de filme do palco, pelo endereço) quebradas com mais esta (o mesmo, se ela já estava: nada se redesenha). */
const comMais = (id: string) => (q: ReadonlySet<string>) => (q.has(id) ? q : new Set(q).add(id));

/**
 * `linguaInicial` vem de fora: no build, da língua do arquivo (`index.html` em inglês,
 * `pt.html` em português, os dois já desenhados); no dev, da escada do `<head>` de `sobre/index.html`.
 */
export default function Pagina({ linguaInicial }: { linguaInicial: Lingua }) {
  const [lingua, setLingua] = useState<Lingua>(linguaInicial);
  const [solido, setSolido] = useState(false);
  const [aposCapa, setAposCapa] = useState(false);
  const [quebradas, setQuebradas] = useState<ReadonlySet<string>>(() => new Set());
  const [lupa, setLupa] = useState<{ indice: number; id: string } | null>(null);
  const acoes = useRef<HTMLDivElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const t = textosDe(lingua);
  const capitulo = useCapituloAtual();

  useEffect(() => {
    // A língua que vale fica guardada: a de entrada e cada escolha no PT|EN.
    guardarLingua(lingua);
    document.documentElement.lang = lingua === 'en' ? 'en' : 'pt-BR';
    document.title = textosDe(lingua)['doc.titulo'];
    // o canônico é o endereço que o Chrome do Android manda ao compartilhar: segue a língua
    const daLingua = document.querySelector<HTMLLinkElement>(`link[hreflang="${lingua === 'en' ? 'en' : 'pt-BR'}"]`);
    if (daLingua) document.querySelector('link[rel="canonical"]')?.setAttribute('href', daLingua.href);
    // No site montado cada língua tem o seu arquivo: a barra de endereço acompanha a escolha, para
    // quem copia o link levar a língua aberta (no dev só existe `index.html`).
    if (import.meta.env.PROD) {
      const busca = new URLSearchParams(location.search);
      if (busca.has('lang')) busca.set('lang', lingua);
      const consulta = busca.toString();
      history.replaceState(history.state, '', `${lingua === 'en' ? './' : 'pt.html'}${consulta ? `?${consulta}` : ''}${location.hash}`);
    }
  }, [lingua]);

  useEffect(() => {
    // A foto que falhou antes da hidratação: o `onError` dela chegou antes do React e se perdeu.
    // Sem `currentSrc`, a imagem ainda não pediu nada (não é falha).
    document.querySelectorAll<HTMLImageElement>('figure[data-id] img').forEach((img) => {
      const id = img.closest<HTMLElement>('figure')?.dataset.id;
      if (id && img.complete && !img.naturalWidth && img.currentSrc) setQuebradas(comMais(id));
    });

    // Topo fica sólido depois da abertura.
    const aoRolar = () => setSolido(window.scrollY > 40);
    window.addEventListener('scroll', aoRolar, { passive: true });
    const capa = new IntersectionObserver(([e]) => setAposCapa(!e.isIntersecting && e.boundingClientRect.top < 0));
    if (acoes.current) capa.observe(acoes.current);

    // Surgir ao rolar.
    const olho = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); olho.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.surge').forEach((el) => olho.observe(el));

    // Vídeos (os das fileiras e os dos palcos do Sol e da galáxia): tocam só quando aparecem na
    // tela, nunca com movimento reduzido e nunca depois que o visitante pausou; aí os das fileiras
    // ganham os controles, e os do palco mostram a foto com o botão de tocar (`CenaComVideo`). Se
    // o navegador recusa tocar sozinho, o da fileira também ganha os controles. O da fileira cujo
    // arquivo não veio (antes ou depois da hidratação) fica só com o pôster, sem controles que não
    // tocam nada.
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const semArquivo = (v: HTMLVideoElement) => !!v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
    const olhoVideo = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting && !calmo && !v.dataset.pausado) {
        v.play().catch((erro: unknown) => {
          if (erro instanceof DOMException && erro.name === 'NotAllowedError' && v.closest('.fileira') && !semArquivo(v)) v.controls = true;
        });
      } else v.pause();
    }), { threshold: 0.35 });
    const aoFalhar = (e: Event) => { (e.target as HTMLVideoElement).controls = false; };
    const fileira = [...document.querySelectorAll<HTMLVideoElement>('.fileira video')];
    fileira.forEach((v) => {
      v.addEventListener('error', aoFalhar);
      if (calmo && !semArquivo(v)) v.controls = true;
    });
    document.querySelectorAll<HTMLVideoElement>('main video').forEach((v) => {
      // o do palco que falhou antes da hidratação: o `onError` dele chegou antes do React
      const src = v.getAttribute('src');
      if (src && v.closest('.palco') && semArquivo(v)) setQuebradas(comMais(src));
      olhoVideo.observe(v);
    });

    return () => {
      window.removeEventListener('scroll', aoRolar);
      capa.disconnect();
      olho.disconnect();
      olhoVideo.disconnect();
      fileira.forEach((v) => v.removeEventListener('error', aoFalhar));
    };
  }, []);

  // A lupa anda pelas fotos que carregaram, na ordem da página, dando a volta nas pontas.
  const visiveis = useMemo(() => FOTOS.filter((f) => !quebradas.has(f.id)), [quebradas]);
  const mostrar = useCallback((i: number) => {
    const indice = (i + visiveis.length) % visiveis.length;
    setLupa({ indice, id: visiveis[indice].id });
  }, [visiveis]);

  const abrirFoto = (id: string) => {
    mostrar(visiveis.findIndex((f) => f.id === id));
    const d = dialogo.current;
    if (!d) return;
    d.showModal();
    d.querySelector<HTMLButtonElement>('.fechar')?.focus();
  };
  const passar = (passo: number) => {
    if (lupa) mostrar(lupa.indice + passo);
  };

  useEffect(() => {
    const teclar = (e: KeyboardEvent) => {
      if (!dialogo.current?.open || !lupa) return;
      if (e.key === 'ArrowLeft') mostrar(lupa.indice - 1);
      if (e.key === 'ArrowRight') mostrar(lupa.indice + 1);
    };
    document.addEventListener('keydown', teclar);
    return () => document.removeEventListener('keydown', teclar);
  }, [lupa, mostrar]);

  const fotos = {
    t,
    lingua,
    quebradas,
    aoAbrir: abrirFoto,
    aoQuebrar: (id: string) => setQuebradas(comMais(id)),
  };

  return (
    <>
      <Fundo capitulo={capitulo} />
      <Topo t={t} lingua={lingua} solido={solido} aposCapa={aposCapa} capitulo={capitulo} aoEscolher={setLingua} />
      <main id="inicio">
        <Abertura t={t} lingua={lingua} acoes={acoes} />
        <PranchaDoSol {...fotos} />
        <PranchaDeSaturno {...fotos} />
        <PranchaDosMundos {...fotos} />
        <PranchaDasEstrelas {...fotos} />
        <PranchaDaGalaxia {...fotos} />
        <PranchaDaTerra {...fotos} />
        <Numeros t={t} />
        <PranchaDoSelo {...fotos} />
        <PorDentro t={t} lingua={lingua} prefixo="dif" />
        <PorDentro t={t} lingua={lingua} prefixo="tec" />
        <Convite t={t} lingua={lingua} />
      </main>
      <Rodape t={t} lingua={lingua} />
      <Lupa t={t} lingua={lingua} dialogo={dialogo} foto={FOTOS.find((f) => f.id === lupa?.id) ?? null} aoPassar={passar} />
    </>
  );
}
