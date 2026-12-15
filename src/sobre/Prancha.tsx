import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { TextoComGlossario } from '../components/TextoComGlossario';
import Botao from './Botao';
import { Foto, type Fotos } from './Capitulo';
import { FOTOS, VIDEOS, type Editorial, type Foto as DadosDaFoto } from './listas';
import type { Chave } from './textos';
import { linkDoApp, VISTAS } from './vistas';
import './prancha.css';

type Video = (typeof VIDEOS)[number];

function dados(id: string): DadosDaFoto {
  const foto = FOTOS.find((f) => f.id === id);
  if (!foto) throw new Error(`a foto ${id} não está em FOTOS`);
  return foto;
}

const palcoDe = (capitulo: string) => FOTOS.filter((f) => f.capitulo === capitulo && f.classe === 'palco');

// A largura da caixa de cada foto do palco (`sizes`), não a da foto que passa dela: em pé a caixa
// 4/5 corta a 16:9 pelos lados e só a faixa do meio aparece; a 1280 basta para ela até DPR 3
// (prova lado a lado em capturas/landing-1214/final/nitidez-1280-2560-v2.png). Saturno de longe
// passa da caixa (prancha.css); no computador, a largura da janela.
const LARGURA: Record<string, string> = {
  padrao: '100vw',
  'S08-saturno': '((max-aspect-ratio: 1/1) or (max-width: 759px)) 130vw, 100vw',
};

/** As fotos do palco do capítulo que não falharam, na ordem dos botões. */
const vivasDe = (capitulo: string, quebradas: ReadonlySet<string>) => palcoDe(capitulo).filter((f) => !quebradas.has(f.id));

/**
 * Verdadeiro depois que o elemento chega perto da tela (uma altura de janela antes), e fica: a
 * cena escondida só pede a foto aí, para o toque não mostrar preto e o carregamento inicial não
 * baixar o que não se vê.
 */
function usePerto(ref: RefObject<HTMLElement | null>) {
  const [perto, setPerto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || perto) return;
    const olho = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setPerto(true);
    }, { rootMargin: '100% 0px' });
    olho.observe(el);
    return () => olho.disconnect();
  }, [ref, perto]);
  return perto;
}

/**
 * Uma foto do palco, de ponta a ponta: a mesma anatomia das outras para a lupa (figure[data-id] >
 * button > img). As inativas (Saturno tem duas, a Terra três) ficam por baixo, apagadas, fora do
 * leitor e do Tab, e só pedem a foto quando o palco chega perto; a troca é uma fusão de opacidade.
 */
function Cena({ foto, ativa = true, t, quebradas, aoAbrir, aoQuebrar }: Fotos & { foto: DadosDaFoto; ativa?: boolean }) {
  const quadro = useRef<HTMLElement>(null);
  const carregar = usePerto(quadro) || ativa;
  return (
    <figure ref={quadro} className={ativa ? 'cena ativa' : 'cena'} data-id={foto.id} hidden={quebradas.has(foto.id)} aria-hidden={ativa ? undefined : true} inert={!ativa}>
      <button type="button" onClick={() => aoAbrir(foto.id)}>
        <img
          loading="lazy"
          decoding="async"
          src={carregar ? `img/${foto.id}-1280.webp` : undefined}
          srcSet={carregar ? `img/${foto.id}-1280.webp 1280w, img/${foto.id}-2560.webp 2560w` : undefined}
          sizes={LARGURA[foto.id] ?? LARGURA.padrao}
          width={1280}
          height={720}
          alt={t[foto.alt]}
          onError={() => aoQuebrar(foto.id)}
        />
      </button>
    </figure>
  );
}

/** A foto do palco e, por cima dela quando aparece, a cena do filme em movimento (o Sol, a galáxia). */
function CenaComVideo({ foto, video, ...fotos }: Fotos & { foto: DadosDaFoto; video: Video }) {
  const [tocando, setTocando] = useState(false);
  // O arquivo do trecho não veio (erro de rede ou de formato, não a recusa de tocar sozinho): o
  // palco fica como foto, sem o botão. Entra nas quebradas pelo endereço, como as fotos (a falha
  // de antes da hidratação, `Pagina` lê no próprio elemento).
  const falhou = fotos.quebradas.has(video.src);
  const filme = useRef<HTMLVideoElement>(null);
  // Tocar e pausar pelo visitante: com menos movimento é o único jeito de ver o trecho; a pausa
  // fica marcada, e o observador de `Pagina` não o retoma ao voltar à tela.
  const alternar = () => {
    const v = filme.current;
    if (!v) return;
    if (v.paused) {
      delete v.dataset.pausado;
      v.play().catch(() => {});
    } else {
      v.dataset.pausado = '1';
      v.pause();
    }
  };
  return (
    <>
      <Cena foto={foto} {...fotos} />
      {!falhou && (
        <button type="button" className="tocar-filme" aria-pressed={tocando} aria-label={fotos.t[tocando ? 'mov.pausar' : 'mov.tocar']} onClick={alternar}>
          <span aria-hidden="true">{tocando ? '❚❚' : '▶'}</span>
        </button>
      )}
      {/* Sem pôster: o quadro dele é outro, e a foto fica até o vídeo tocar de verdade. */}
      <video
        ref={filme}
        className={tocando ? 'tocando' : undefined}
        muted
        loop
        playsInline
        preload="none"
        src={video.src}
        aria-hidden="true"
        onPlaying={() => setTocando(true)}
        onPause={() => setTocando(false)}
        onError={() => fotos.aoQuebrar(video.src)}
      />
    </>
  );
}

/**
 * Um trecho de filme na fileira: mudo, em laço, tocando só na tela (o observador mora em `Pagina`).
 * O do momento editorial leva a legenda no nome, porque no computador largo ela some.
 */
function FotoEmMovimento({ video, t, lingua }: Fotos & { video: Video }) {
  return (
    <figure className="foto surge">
      <video muted loop playsInline preload="none" width={1280} height={720} poster={video.poster} src={video.src} aria-label={video.editorial && video.legenda ? t[video.legenda] : undefined} />
      <figcaption>
        {video.legenda && <span><TextoComGlossario texto={t[video.legenda]} idioma={lingua} /></span>}
        <a href={linkDoApp(video.cena, lingua)}>{t['mov.ver']}</a>
      </figcaption>
    </figure>
  );
}

/** Onde o momento editorial tem duas colunas: o mesmo limiar de `prancha.css` (`.fileira.editorial`). */
const DUAS_COLUNAS = '(min-width: 1000px) and (min-aspect-ratio: 1/1) and (min-height: 521px)';
// A foto do momento editorial ocupa 56% do envelope (até 1240 px, menos as margens de 5vw): 50vw,
// e 623 px daí para cima; abaixo do limiar, no computador, a caixa centrada de `prancha.css` (760 px,
// o envelope de 90vw ou o que a altura da janela deixa); no telefone, o mesmo das outras fotos.
const LARGURA_EDITORIAL = `${DUAS_COLUNAS} and (max-width: 1240px) 50vw, ${DUAS_COLUNAS} 623px, `
  + '(min-width: 760px) and (min-aspect-ratio: 1/1) min(760px, 90vw, calc((100vh - 140px) * 16 / 9)), 84vw';

/**
 * O texto do momento editorial, ao lado da foto (ou do vídeo) no computador: olho, título, um
 * parágrafo e o mesmo destino do link da legenda. Abaixo do limiar ele some e a figura fica como as
 * outras, com a legenda.
 */
function TextoEditorial({ href, editorial, t, lingua }: Fotos & { href?: string; editorial: Editorial }) {
  return (
    <div className="editorial-texto surge">
      <p className="olho">{t[editorial.olho]}</p>
      <h3>{t[editorial.titulo]}</h3>
      <p><TextoComGlossario texto={t[editorial.texto]} idioma={lingua} /></p>
      {href && <a href={href}>{t[editorial.ver]}</a>}
    </div>
  );
}

/** A figura e o texto do momento editorial, na ordem da leitura (e do Tab): o texto antes quando a figura fica à direita. */
function ComTexto({ editorial, texto, children }: { editorial?: Editorial; texto: ReactNode; children: ReactNode }) {
  const direita = editorial?.lado === 'direita';
  return (
    <>
      {direita && texto}
      {children}
      {!direita && texto}
    </>
  );
}

type PropsDaPrancha = {
  fotos: Fotos;
  id: string;
  olho: Chave;
  /** O olho de onde o texto editorial da fileira não aparece (telefone, janela estreita): ali é ele que guarda a ideia que o texto leva no computador largo. */
  olhoEstreito?: Chave;
  titulo: Chave;
  paragrafos: Chave[];
  fichas?: Chave[];
  /** Os parágrafos à mostra, sem `<details>` (o Selo: ali o texto é o assunto). */
  aberta?: boolean;
  /** As fotos (e o vídeo) do palco. */
  palco: ReactNode;
  /** A frase curta e as ações, sobre o pé do palco. */
  frase?: ReactNode;
  acoes?: ReactNode;
  /** A linha da legenda da foto do palco que está na tela (a Terra não tem: a frase já é a legenda). */
  legenda?: ReactNode;
  /** Trechos de filme que entram na fileira depois das fotos. */
  videos?: Video[];
};

/**
 * Uma prancha de destino: a foto manda (palco de ponta a ponta, com o texto curto no pé) e a
 * ciência fica numa segunda camada logo abaixo: as outras fotos e os trechos de filme numa
 * fileira e os parágrafos e as fichas num `<details>`, no HTML desde o início.
 */
function Prancha({ fotos, id, olho, olhoEstreito, titulo, paragrafos, fichas = [], aberta, palco, frase, acoes, legenda, videos = [] }: PropsDaPrancha) {
  const { t, lingua } = fotos;
  const secundarias = FOTOS.filter((f) => f.capitulo === id && f.classe !== 'palco');
  const texto = paragrafos.map((p) => <p key={p}><TextoComGlossario texto={t[p]} idioma={lingua} /></p>);
  // Nenhuma foto do palco carregou: o palco encolhe e fica só o texto, sem a legenda da foto.
  const vazio = vivasDe(id, fotos.quebradas).length === 0;
  // A foto do momento editorial que não carregou leva o texto junto: a fileira volta a ser a de sempre.
  const editorial = secundarias.find((f) => f.editorial && !fotos.quebradas.has(f.id))?.editorial ?? videos.find((v) => v.editorial)?.editorial;
  return (
    <section className="capitulo prancha" id={id}>
      <div className={vazio ? 'palco vazio' : 'palco'}>
        <div className="tela">{palco}</div>
        <div className="texto">
          <div className="envelope">
            <p className="olho">{olhoEstreito ? <><span className="olho-largo">{t[olho]}</span><span className="olho-estreito">{t[olhoEstreito]}</span></> : t[olho]}</p>
            <h2>{t[titulo]}</h2>
            {frase}
            {acoes && <div className="acoes-texto">{acoes}</div>}
          </div>
        </div>
      </div>
      <div className="envelope camada">
        {legenda && !vazio && <p className="legenda">{legenda}</p>}
        {aberta && <div className="aberta">{texto}</div>}
        {secundarias.length + videos.length > 0 && (
          <div className={editorial ? `fileira editorial${editorial.lado === 'direita' ? ' foto-a-direita' : ''}` : 'fileira'}>
            {secundarias.map((f) => {
              const vista = VISTAS[f.id];
              const texto = f.editorial && !fotos.quebradas.has(f.id) && <TextoEditorial href={vista && linkDoApp(vista, lingua)} editorial={f.editorial} {...fotos} />;
              return (
                <ComTexto key={f.id} editorial={f.editorial} texto={texto}>
                  <Foto foto={f} sizes={f.editorial && LARGURA_EDITORIAL} {...fotos} />
                </ComTexto>
              );
            })}
            {videos.map((v) => (
              <ComTexto key={v.src} editorial={v.editorial} texto={v.editorial && <TextoEditorial href={linkDoApp(v.cena, lingua)} editorial={v.editorial} {...fotos} />}>
                <FotoEmMovimento video={v} {...fotos} />
              </ComTexto>
            ))}
          </div>
        )}
        {!aberta && (
          <details className="ciencia">
            <summary>{t['prancha.ciencia']}</summary>
            <div className="corpo">
              {texto}
              {fichas.length > 0 && (
                <ul className="fichas">
                  {fichas.map((f) => <li key={f}><TextoComGlossario texto={t[f]} idioma={lingua} /></li>)}
                </ul>
              )}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

/** A frase curta de uma prancha, com os termos do glossário. */
function Frase({ chave, fotos }: { chave: Chave; fotos: Fotos }) {
  return <p className="frase"><TextoComGlossario texto={fotos.t[chave]} idioma={fotos.lingua} /></p>;
}

/** A legenda da foto do palco, com o link da cena do filme quando há um tocando sobre ela. */
function Legenda({ foto, video, fotos }: { foto: DadosDaFoto; video?: Video; fotos: Fotos }) {
  const { t, lingua } = fotos;
  return (
    <>
      <TextoComGlossario texto={t[foto.legenda]} idioma={lingua} />
      {video && <> <a className="cena-ao-vivo" href={linkDoApp(video.cena, lingua)}>{t['mov.ver']}</a></>}
    </>
  );
}

/** O "explorar em 3D" da foto do palco; a que não tem vista (a captura do Selo) fica sem ele. */
function VerAoVivo({ foto, fotos, rotulo = 'ver' }: { foto: DadosDaFoto; fotos: Fotos; rotulo?: Chave }) {
  const vista = VISTAS[foto.id];
  return vista ? <a href={linkDoApp(vista, fotos.lingua)}>{fotos.t[rotulo]}</a> : null;
}

/** O Sol: o limbo com a proeminência e, por cima dele quando aparece, a cena do filme em movimento. */
export function PranchaDoSol(fotos: Fotos) {
  const { t, lingua } = fotos;
  const foto = dados('S04-sol-limbo');
  return (
    <Prancha
      fotos={fotos}
      id="sol"
      olho="sol.olho"
      titulo="sol.titulo"
      paragrafos={['sol.p1', 'sol.p2']}
      fichas={['sol.f1', 'sol.f2', 'sol.f3']}
      legenda={<Legenda foto={foto} video={VIDEOS[0]} fotos={fotos} />}
      palco={<CenaComVideo foto={foto} video={VIDEOS[0]} {...fotos} />}
      frase={<Frase chave="sol.frase" fotos={fotos} />}
      acoes={(
        <>
          <Botao tipo="secundario" href={linkDoApp('?filme=solar&play=1', lingua)}>{t['cta.filme']}</Botao>
          <VerAoVivo foto={foto} fotos={fotos} rotulo="ver.sol" />
        </>
      )}
    />
  );
}

/** Saturno, a descoberta: de longe os anéis parecem faixas; um toque e se vê que são blocos de gelo. */
export function PranchaDeSaturno(fotos: Fotos) {
  const { t } = fotos;
  const [dentro, setDentro] = useState(false);
  const [longe, perto] = palcoDe('saturno');
  // Se uma das duas falhou, o palco fica com a outra e a troca some.
  const vivas = vivasDe('saturno', fotos.quebradas);
  const ativa = vivas.length === 2 ? (dentro ? perto : longe) : (vivas[0] ?? longe);
  const ehDentro = ativa === perto;
  return (
    <Prancha
      fotos={fotos}
      id="saturno"
      olho="saturno.olho"
      titulo="saturno.titulo"
      paragrafos={['saturno.p1', 'saturno.p2']}
      fichas={['saturno.f1', 'saturno.f2', 'saturno.f3']}
      legenda={<Legenda foto={ativa} fotos={fotos} />}
      videos={[VIDEOS[2]]}
      palco={(
        <>
          <Cena foto={longe} ativa={!ehDentro} {...fotos} />
          <Cena foto={perto} ativa={ehDentro} {...fotos} />
        </>
      )}
      frase={<p className="frase" aria-live="polite">{t[ehDentro ? 'saturno.dentro' : 'saturno.longe']}</p>}
      acoes={(
        <>
          {vivas.length === 2 && (
            <button type="button" className="alternar" aria-pressed={dentro} onClick={() => setDentro((d) => !d)}>
              {t[dentro ? 'saturno.verLonge' : 'saturno.verDentro']}
            </button>
          )}
          <VerAoVivo foto={ativa} fotos={fotos} />
        </>
      )}
    />
  );
}

/** Uma prancha de uma foto só no palco, com a frase e o "explorar em 3D" (Mundos, Estrelas). */
function PranchaSimples({ fotos, id, fichas }: { fotos: Fotos; id: 'mundos' | 'estrelas'; fichas: Chave[] }) {
  const [foto] = palcoDe(id);
  return (
    <Prancha
      fotos={fotos}
      id={id}
      olho={`${id}.olho`}
      titulo={`${id}.titulo`}
      paragrafos={[`${id}.p1`, `${id}.p2`]}
      fichas={fichas}
      legenda={<Legenda foto={foto} fotos={fotos} />}
      palco={<Cena foto={foto} {...fotos} />}
      frase={<Frase chave={`${id}.frase`} fotos={fotos} />}
      acoes={<VerAoVivo foto={foto} fotos={fotos} />}
    />
  );
}

export const PranchaDosMundos = (fotos: Fotos) => (
  <PranchaSimples fotos={fotos} id="mundos" fichas={['mundos.f1', 'mundos.f2', 'mundos.f3', 'mundos.f4', 'mundos.f5', 'mundos.f6']} />
);

export const PranchaDasEstrelas = (fotos: Fotos) => (
  <PranchaSimples fotos={fotos} id="estrelas" fichas={['estrelas.f1', 'estrelas.f2', 'estrelas.f3', 'estrelas.f4']} />
);

/** A galáxia: a espiral vista de fora e, por cima dela quando aparece, o trecho da Viagem galáctica. */
export function PranchaDaGalaxia(fotos: Fotos) {
  const [foto] = palcoDe('galaxia');
  return (
    <Prancha
      fotos={fotos}
      id="galaxia"
      olho="galaxia.olho"
      titulo="galaxia.titulo"
      paragrafos={['galaxia.p1', 'galaxia.p2']}
      fichas={['galaxia.f1', 'galaxia.f2', 'galaxia.f3']}
      legenda={<Legenda foto={foto} video={VIDEOS[3]} fotos={fotos} />}
      palco={<CenaComVideo foto={foto} video={VIDEOS[3]} {...fotos} />}
      frase={<Frase chave="galaxia.frase" fotos={fotos} />}
      acoes={<VerAoVivo foto={foto} fotos={fotos} />}
    />
  );
}

const MOMENTOS = ['terra.dia', 'terra.alvorada', 'terra.noite'] as const;

/** A Terra, a volta para casa: a mesma altitude de dia, na alvorada e à noite, trocadas no palco. */
export function PranchaDaTerra(fotos: Fotos) {
  const { t } = fotos;
  const [momento, setMomento] = useState(1); // a alvorada
  const cenas = palcoDe('terra');
  // A cena escolhida que falhou dá lugar à primeira que carregou, e o botão dela some.
  const vivas = vivasDe('terra', fotos.quebradas);
  const ativa = vivas.includes(cenas[momento]) ? cenas[momento] : (vivas[0] ?? cenas[momento]);
  return (
    <Prancha
      fotos={fotos}
      id="terra"
      olho="terra.olho"
      olhoEstreito="terra.olho.estreito"
      titulo="terra.titulo"
      paragrafos={['terra.p1', 'terra.p2']}
      fichas={['terra.f1', 'terra.f2', 'terra.f3', 'terra.f4']}
      videos={[VIDEOS[1]]}
      palco={cenas.map((f) => <Cena key={f.id} foto={f} ativa={f === ativa} {...fotos} />)}
      frase={(
        <>
          {vivas.length > 1 && (
            <div className="momentos" role="group" aria-label={t['terra.momento']}>
              {cenas.map((f, i) => vivas.includes(f) && (
                <button key={f.id} type="button" aria-pressed={f === ativa} onClick={() => setMomento(i)}>{t[MOMENTOS[i]]}</button>
              ))}
            </div>
          )}
          <p className="frase" aria-live="polite"><TextoComGlossario texto={t[ativa.legenda]} idioma={fotos.lingua} /></p>
        </>
      )}
      acoes={<VerAoVivo foto={ativa} fotos={fotos} />}
    />
  );
}

/** O Selo: a ficha aberta sobre a cena e, logo abaixo, os dois parágrafos à mostra. */
export function PranchaDoSelo(fotos: Fotos) {
  const [foto] = palcoDe('honestidade');
  return (
    <Prancha
      fotos={fotos}
      id="honestidade"
      olho="selo.olho"
      titulo="selo.titulo"
      paragrafos={['selo.p1', 'selo.p2']}
      aberta
      legenda={<Legenda foto={foto} fotos={fotos} />}
      palco={<Cena foto={foto} {...fotos} />}
    />
  );
}
