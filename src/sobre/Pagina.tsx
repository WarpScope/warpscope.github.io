import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Abertura, Numeros } from './Abertura';
import { Capitulos, CapitulosDoFim } from './Capitulos';
import { FOTOS } from './listas';
import Fundo from './Fundo';
import Lupa from './Lupa';
import Movimento from './Movimento';
import { Convite, Rodape } from './Rodape';
import { textosDe, type Lingua } from './textos';
import Topo from './Topo';
import { useCapituloAtual } from './useCapituloAtual';

const CHAVE_DA_LINGUA = 'mde-landing-lingua';

/** A escada da própria página (não a do app): `?lang=`, a escolha guardada, a língua do navegador. */
function linguaInicial(): Lingua {
  const pedida = new URLSearchParams(window.location.search).get('lang');
  let salva = null;
  try { salva = window.localStorage.getItem(CHAVE_DA_LINGUA); } catch { /* sem armazenamento */ }
  return pedida ? (pedida.startsWith('en') ? 'en' : 'pt') : (salva as Lingua | null) || (navigator.language.startsWith('pt') ? 'pt' : 'en');
}

function guardarLingua(lingua: Lingua) {
  try { window.localStorage.setItem(CHAVE_DA_LINGUA, lingua); } catch { /* sem armazenamento */ }
}

export default function Pagina() {
  // O HTML nasce em português; a língua de verdade só se lê no navegador, depois de montar.
  const [lingua, setLingua] = useState<Lingua>('pt');
  const [solido, setSolido] = useState(false);
  const [aposCapa, setAposCapa] = useState(false);
  const [quebradas, setQuebradas] = useState<ReadonlySet<string>>(() => new Set());
  const [lupa, setLupa] = useState<{ indice: number; id: string } | null>(null);
  const acoes = useRef<HTMLDivElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const t = textosDe(lingua);
  const capitulo = useCapituloAtual();

  useLayoutEffect(() => {
    const inicial = linguaInicial();
    guardarLingua(inicial);
    // Antes de pintar, para o visitante em inglês nunca ver o português piscar. A língua mora
    // em `location`, `localStorage` e `navigator`, que o render não pode ler (a página vai ser
    // montada também fora do navegador), então o acerto tem de ser aqui.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLingua(inicial);
  }, []);

  const escolherLingua = (nova: Lingua) => {
    guardarLingua(nova);
    setLingua(nova);
  };

  useEffect(() => {
    document.documentElement.lang = lingua === 'en' ? 'en' : 'pt-BR';
    document.title = textosDe(lingua)['doc.titulo'];
  }, [lingua]);

  useEffect(() => {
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

    // Vídeos: tocam só quando aparecem na tela (e nunca com movimento reduzido).
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const olhoVideo = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting && !calmo) v.play().catch(() => {}); else v.pause();
    }), { threshold: 0.35 });
    document.querySelectorAll<HTMLVideoElement>('.videos video').forEach((v) => { if (calmo) v.controls = true; olhoVideo.observe(v); });

    return () => {
      window.removeEventListener('scroll', aoRolar);
      capa.disconnect();
      olho.disconnect();
      olhoVideo.disconnect();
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
    aoQuebrar: (id: string) => setQuebradas((q) => new Set(q).add(id)),
  };

  return (
    <>
      <Fundo capitulo={capitulo} />
      <Topo t={t} lingua={lingua} solido={solido} aposCapa={aposCapa} capitulo={capitulo} aoEscolher={escolherLingua} />
      <main id="inicio">
        <Abertura t={t} lingua={lingua} acoes={acoes} />
        <Numeros t={t} />
        <Capitulos {...fotos} />
        <Movimento t={t} lingua={lingua} />
        <CapitulosDoFim {...fotos} />
        <Convite t={t} lingua={lingua} />
      </main>
      <Rodape t={t} />
      <Lupa t={t} lingua={lingua} dialogo={dialogo} foto={FOTOS.find((f) => f.id === lupa?.id) ?? null} aoPassar={passar} />
    </>
  );
}
