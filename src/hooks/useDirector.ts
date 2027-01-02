// ============================================================
// O BOOT do Director — sonda de GL, LabelCanvas, os 13 fios de evento
// e a leitura das portas de URL do init (?filme, ?q, ?tone, ?exp, ?pos, ?look,
// ?fov, ?atlas, ?foco, ?ver, ?d, ?t, ?play, ?freeze). Morava no App.tsx
// (onda da arquitetura, corte 6) — a semântica é a mesma, linha a
// linha, e este arquivo é GOVERNADO pelo selo (lê portas de URL).
// ============================================================
import { useEffect } from 'react';
import type { EstadoDaBussola } from '../three/cinematic/atlasRig';
import { Director } from '../three/director';
import type { EstadoDaEscada, EstadoDaQualidade, LoadStage, Phase } from '../three/director';
import type { NamedStar } from '../three/config';
import { lerPortaGrao, lerPortaRotulos3d, lerPortaToque } from '../lib/beta';
import {
  FORCA_DA_LENTE,
  lerPortaDaBarra,
  lerPortaEstrelas,
  lerPortaExposicao,
  lerPortaLente,
  lerPortaQualidade,
  lerPortaTom,
  SUJEIRA_DA_LENTE,
} from '../three/core/engine';
import { assinarIdioma, t } from '../lib/idioma';
import { LabelCanvas } from '../components/LabelCanvas';
import { sondarGl } from '../lib/glProbe';
import type { EstadoDoTempo } from '../three/tempoDoAtlas';
import { construirIndice, resolverFoco } from '../lib/buscaEstrelas';
import type { EntradaDaBusca } from '../lib/buscaEstrelas';
import type { CameraDaFicha } from '../lib/atlas/ficha';
import { LUGARES_DA_BUSCA } from '../three/world/lugaresDoCeu';
import { ID_DO_PONTO_DO_ANEL, PLANETA_DO_PONTO_DO_ANEL } from '../three/world/pontoDoAnel';
import { lerPortaAnel, lerPortaCam, lerPortaVer } from '../three/selo';
import { ENTRADA_NA_TERRA, chegadaDaVisita, entradaPedida, partidaTocaOFilme } from '../three/director/abertura';
import type { EstadoDaPoeira, VerDaEscada } from '../three/selo';
import { RAIO_SOL_PC } from '../three/escala';
import { FOV_DA_CASA } from '../three/luzDaCasa';

/** os lugares do céu moram no lado three (`world/lugaresDoCeu.ts`): a
 *  geometria deles depende das constantes da galáxia */
export { LUGARES_DA_BUSCA };

export function escolherAlvo(
  entrada: EntradaDaBusca,
  alvo: Director | null,
  ver: VerDaEscada = 'orbita',
  /** a distância em raios do corpo (a mesma régua do `?d=`) — o cartão de
   *  destino a pede para chegar onde a prévia dele foi tirada */
  raios?: number
) {
  if (!alvo) return;
  if (entrada.tipo === 'estrela') {
    alvo.visitarEstrela(entrada.estrela);
    // a estrela COM LUGAR (piloto de 12/11) tem o degrau do corpo; nas
    // outras `aproximarDoCorpo` é no-op e o `?ver=corpo` cai na órbita
    if (ver === 'corpo') {
      alvo.aproximarDoCorpo();
      if (raios) alvo.pinarEmRaios(raios);
    }
    return;
  }
  // UM LUGAR vai pela porta dele, que leva o id junto do nome: com lei
  // própria (céu profundo, 12/11), raio e vista dele (`poseDoLugar`); sem
  // raio (Sgr A✱), a porta das estrelas, bit a bit — no voo livre VOA até
  // lá, no Atlas ENQUADRA (ver `escada.irAte`).
  if (entrada.tipo === 'lugar') {
    alvo.visitarLugar(entrada.lugar);
    // `?ver=corpo` é o degrau de perto do lugar (o "Aproximar" da ficha),
    // onde ele existe — o link reproduz a vista de quem o copiou; e
    // `?foco=sagittarius-a&ver=corpo` desce ao buraco negro em escala real
    if (ver === 'corpo' && (entrada.lugar.raioPc || entrada.lugar.id === 'sagittarius-a')) alvo.aproximarDoCorpo();
    return;
  }
  // UM CORPO É DO ATLAS (item 129: a busca é uma só, e "focar é coisa
  // que só existe no Atlas"). Escolhido de FORA dele — a paleta do voo
  // livre —, a escolha ENTRA no Atlas pelo véu e enquadra ao chegar: o
  // mesmo destino que o `?foco=` já dava por URL. Voar até a Terra pela
  // lei das estrelas pararia a 0,8 pc dela — por isso o corpo nunca voa.
  const focar = () => {
    alvo.focarNoCorpo(entrada.corpo.id, ver);
    if (raios) alvo.pinarEmRaios(raios);
  };
  if (alvo.fase === 'atlas') focar();
  else alvo.entrarNoAtlas({ aoChegar: focar });
}

/** Tudo que o boot escreve — os fios do App, por nome. */
export interface FiosDoDirector {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  labelCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  rootRef: React.RefObject<HTMLDivElement | null>;
  progressRef: React.RefObject<HTMLDivElement | null>;
  directorRef: React.MutableRefObject<Director | null>;
  labelsRef: React.MutableRefObject<LabelCanvas | null>;
  setPhase: (v: Phase) => void;
  setCaption: (v: { idx: number; text: string; sub?: string }) => void;
  /** a luz do roteiro entrou (k > 0) ou saiu do ar — só na virada */
  setLuzDoRoteiro: (v: boolean) => void;
  setAberturaPorVir: (v: boolean) => void;
  setTicks: (v: { t: number; text: string; plano: number }[]) => void;
  /** o filme em cartaz depois do boot (`?filme=`) — o HUD o relê quando ele troca */
  setFilme: (v: string) => void;
  setDest: (v: string) => void;
  setSol: (v: string) => void;
  lenteRef: React.RefObject<HTMLDivElement | null>;
  setCamera: (v: CameraDaFicha | null) => void;
  setQuality: (v: EstadoDaQualidade) => void;
  mostrarOpcional: (pular: (() => void) | null) => void;
  setLoadStage: (v: LoadStage) => void;
  setLoadError: (v: string) => void;
  /** a placa desistiu (contexto WebGL perdido) — o retry recomeça mais leve */
  contextoPerdido: () => void;
  setNomeadas: (v: readonly NamedStar[]) => void;
  setEstadoDaPoeira: (v: EstadoDaPoeira) => void;
  setCatalogoJovemACaminho: (v: boolean) => void;
  setTempo: (v: EstadoDoTempo | null) => void;
  setEscada: (v: EstadoDaEscada) => void;
  /** o primeiro arrasto dentro do Atlas — apaga a dica dos gestos */
  girou: () => void;
  /** a bússola do Atlas acendeu ou apagou (item 102) — só na virada */
  orientacao: (estado: EstadoDaBussola) => void;
  /** o toque no céu com uma folha aberta — a terceira saída (item 62) */
  fecharGavetas: () => void;
}

/** o voo livre começa no mínimo a esta distância do Sol: ele inteiro na tela
 *  do telefone em pé (58° de lente, proporção 0,46), com folga */
export const PERTO_DO_SOL_NO_VOO_PC = 5 * RAIO_SOL_PC;

/** o voo livre não escreve a lente: herdaria a fechada do filme, que ali
 *  ninguém troca (na saída do Atlas é o `soltarLuneta`). A mais aberta, que
 *  no telefone em pé faz a galáxia caber, fica */
function abrirALente({ engine: { camera } }: Director) {
  if (camera.fov >= FOV_DA_CASA) return;
  camera.fov = FOV_DA_CASA;
  camera.updateProjectionMatrix();
}

/**
 * SAIR PARA O VOO LIVRE sem perder o que se via.
 *
 * O filme passa rente ao Sol, e o voo começaria dentro dele ou com a
 * superfície tapando a tela: ali a câmera recua, na mesma direção, e olha
 * para ele.
 *
 * E a data da foto da chegada volta à época quando o Atlas acaba, com a
 * câmera já solta: a Terra saltava para fora do quadro. A data volta ANTES,
 * ainda no Atlas, onde a câmera acompanha o alvo; o quadro seguinte é o voo.
 */
export function sairParaOVoo(d: Director, naDataDaChegada: boolean) {
  if (d.fase === 'atlas') {
    if (!naDataDaChegada) return d.enterFreeRoam();
    d.voltarAEpoca();
    requestAnimationFrame(() => requestAnimationFrame(() => d.enterFreeRoam()));
    return;
  }
  abrirALente(d);
  const p = d.engine.camera.position;
  const longe = p.length();
  if (!(longe > 0) || longe >= PERTO_DO_SOL_NO_VOO_PC) return d.enterFreeRoam();
  const k = PERTO_DO_SOL_NO_VOO_PC / longe;
  d.placeCamera([p.x * k, p.y * k, p.z * k], [0, 0, 0]);
}

/** o instante do filme que o endereço pede (`?t=`); ausente, zero ou inválido, nenhum */
function momentoDoEndereco(query: URLSearchParams): number | undefined {
  const time = Number.parseFloat(query.get('t') ?? '0');
  return Number.isFinite(time) && time > 0 ? time : undefined;
}

/**
 * `?pos=x,y,z[&look=x,y,z]` — câmera livre determinística em qualquer ponto
 * da galáxia (screenshots, inspeção, o F5 e o Voltar do voo livre). Responde
 * se havia uma posição válida.
 */
function irAoVooLivre(d: Director, query: URLSearchParams): boolean {
  const ponto = (s: string | null) => {
    const v = (s ?? '').split(',').map(Number);
    return v.length === 3 && v.every(Number.isFinite) ? (v as [number, number, number]) : null;
  };
  const pos = ponto(query.get('pos'));
  if (pos) {
    abrirALente(d);
    d.placeCamera(pos, ponto(query.get('look')) ?? undefined);
  } else if (query.get('pos')) console.warn('?pos= inválido:', query.get('pos'));
  return pos !== null;
}

/**
 * O LUGAR DO ATLAS que o endereço descreve: o alvo, o degrau, a distância e o
 * lado. Quem vem de fora entra no modo (com a data `jd`, se houver); quem já
 * está nele troca só o lugar, e o relógio segue como está. O foco vem depois
 * da entrada porque enquadra a partir da vista de abertura, pelo mesmo
 * caminho do clique num nome.
 */
function irAoAtlas(d: Director, query: URLSearchParams, jd?: number) {
  // já no Atlas a entrada é no-op, e escolher de novo o corpo em foco desceria
  // um degrau: partir da vista de abertura serve aos dois
  if (d.fase === 'atlas') d.focarNoSistema();
  d.entrarNoAtlas({ instantaneo: true, momento: momentoDoEndereco(query), jd });
  const foco = query.get('foco');
  if (foco) {
    // o índice local não duplica o da paleta: no boot aquele nasce num
    // `useMemo` que ainda não rodou (o estado das nomeadas está sendo
    // publicado naquele mesmo tick), e este morre na linha seguinte. A
    // conta é uma passada nas 1.726.
    //
    // O LINK JÁ ENTREGUE `?foco=aneis-de-saturno` (15/11) é atalho
    // para `?foco=saturn&ver=aneis`: o anel não é um lugar, é Saturno
    const atalhoDosAneis = foco === ID_DO_PONTO_DO_ANEL;
    const achado = resolverFoco(
      atalhoDosAneis ? PLANETA_DO_PONTO_DO_ANEL : foco,
      construirIndice(d.nomeadas, d.corpos, LUGARES_DA_BUSCA)
    );
    // `?ver=corpo` (F2b/D7) desce ao degrau do corpo — a lei
    // única da porta (`lerPortaVer`); inválido cai no default
    // `orbita`, a semântica de sempre do `?foco=`
    if (achado) {
      const ver = atalhoDosAneis ? 'aneis' : (lerPortaVer(query.get('ver')) ?? 'orbita');
      escolherAlvo(achado.entrada, d, ver);
      // `?anel=` — o ponto da vista dos anéis (08/12), antes do
      // `?d=`: o alvo do pino é esse ponto
      const anel = lerPortaAnel(query.get('anel'));
      if (ver === 'aneis' && anel !== null) d.aplicarAnelDoLink(anel);
      else if (query.get('anel')) console.warn('?anel= inválido:', query.get('anel'));
    }
    // sem palpite: a linha de contexto vai mostrar o sistema, que
    // é o que ficou de fato em quadro (precedente do `?pos=`)
    else console.warn('?foco= não encontrou alvo:', foco);
  }
  // `?d=` — A DISTÂNCIA AO ALVO, em raios dele (item 73). Vem
  // DEPOIS do `?foco=`/`?ver=` porque é sobre o alvo deles que
  // ela se mede: a régua é o raio de enquadramento do alvo vivo,
  // e trocar o alvo depois de pinar apagaria o pino por lei
  // (alvo novo nasce no enquadramento). Ausente = a conta de
  // sempre, bit a bit — é o que faz todo link já copiado
  // reproduzir a vista sem mudar um pixel.
  const raios = Number(query.get('d'));
  if (query.has('d') && Number.isFinite(raios) && raios > 0) {
    d.pinarEmRaios(raios);
  } else if (query.get('d')) console.warn('?d= inválido:', query.get('d'));
  // `?cam=` — DE QUE LADO se olha o alvo (08/12): o giro, a
  // inclinação e a lente do visitante, sobre o foco e a distância
  // já feitos (a lente e o teto da inclinação dependem do pino).
  // Ausente = o repouso de sempre, bit a bit.
  const cam = lerPortaCam(query.get('cam'));
  if (cam) d.aplicarCamDoLink(cam);
  else if (query.get('cam')) console.warn('?cam= inválido:', query.get('cam'));
}

/** O FILME ESCOLHIDO, no instante que o endereço diz. */
function irAoFilme(d: Director, query: URLSearchParams) {
  d.play();
  const momento = momentoDoEndereco(query);
  if (momento !== undefined) d.seek(momento);
  // ?t= sozinho continua CONGELANDO, e o filme que abre em cena sem
  // `play` também abre parado (contrato das capturas: o
  // harness usa ?t=…&shot=2, sem play). Com &play=1 o mesmo ?t= vira
  // retomada viva — é assim que a troca de qualidade e o link
  // compartilhado devolvem o espectador ao momento em que estava.
  d.freezeJourney = !query.has('play') || query.has('freeze');
}

/**
 * O VOLTAR DO NAVEGADOR (`useHistorico`): leva o Director vivo ao lugar que
 * um endereço desta visita descreve, sem recarregar, pelas mesmas três portas
 * do boot e na mesma precedência. Endereço sem lugar nenhum é a capa.
 */
export function voltarAoLugar(d: Director, search: string) {
  const query = new URLSearchParams(search);
  d.escolherFilme(query.get('filme'));
  const naTerra = entradaPedida(search) !== null;
  if (naTerra) {
    query.set('foco', ENTRADA_NA_TERRA.portas.foco);
    query.set('ver', ENTRADA_NA_TERRA.portas.ver);
  }
  if (irAoVooLivre(d, query)) return;
  if (query.has('atlas') || query.get('foco')) {
    const jd = naTerra ? ENTRADA_NA_TERRA.jd : Number(query.get('jd') ?? NaN);
    // direto do filme, o Atlas pousaria onde ele estava e o guardaria para a volta
    if (d.fase !== 'atlas') d.enterFreeRoam();
    irAoAtlas(d, query, Number.isFinite(jd) ? jd : undefined);
  } else if (partidaTocaOFilme(search, search)) irAoFilme(d, query);
  else if (d.fase !== 'intro') {
    // o Director só chega à capa partindo de um Atlas sem filme guardado
    d.enterFreeRoam();
    d.entrarNoAtlas({ instantaneo: true });
    d.partirDoAtlas();
  }
}

export function useDirector(fios: FiosDoDirector) {
  const {
    canvasRef,
    labelCanvasRef,
    rootRef,
    progressRef,
    directorRef,
    labelsRef,
    setPhase,
    setCaption,
    setLuzDoRoteiro,
    setAberturaPorVir,
    setTicks,
    setFilme,
    setDest,
    setSol,
    lenteRef,
    setCamera,
    setQuality,
    setLoadStage,
    setLoadError,
    contextoPerdido,
    setNomeadas,
    setEstadoDaPoeira,
    setCatalogoJovemACaminho,
    setTempo,
    setEscada,
    girou,
    orientacao,
    fecharGavetas,
  } = fios;
  useEffect(() => {
    // ANTES de tudo o que pode falhar (auditoria rodada 3, 1b.3): o
    // lugar do "Tentar novamente" sai do endereço já na chegada
    const chegada = chegadaDaVisita();
    if (!canvasRef.current || !labelCanvasRef.current) return;
    // sem WebGL2 (veredito da sonda, já no estado inicial): não há
    // Director a construir — o véu de erro com retry já está na tela
    if (!sondarGl().webgl2) return;
    let cancelled = false;
    const labels = new LabelCanvas(labelCanvasRef.current);
    labelsRef.current = labels;
    let d: Director;
    try {
      d = new Director(canvasRef.current, {
      onPhase: setPhase,
      onCaption: (idx, text, sub) => setCaption({ idx, text, sub }),
      onCaptionOpacity: (opacidade, subidaPx) => {
        rootRef.current?.style.setProperty('--legenda-opacidade', `${opacidade}`);
        rootRef.current?.style.setProperty('--legenda-subida', `${subidaPx}px`);
      },
      onProgress: (progress) => {
        progressRef.current?.style.setProperty('--journey-progress', `${progress}`);
      },
      onLabels: (nextLabels) => labels.draw(nextLabels),
      onMarcas: (marcas) => labels.porMarcas(marcas),
      onWarp: (warp) => {
        rootRef.current?.style.setProperty('--warp', `${warp}`);
      },
      onQuality: setQuality,
      onReverterQualidade: (escolha) => {
        const url = new URL(window.location.href);
        url.searchParams.set('q', escolha);
        window.history.replaceState(window.history.state, '', url);
      },
      onPoeira: setEstadoDaPoeira,
      onCatalogoJovem: setCatalogoJovemACaminho,
      onDest: setDest,
      onSol: setSol,
      onLente: (texto) => {
        // O rótulo do Sol usa a câmera deste quadro; o indicador também.
        // Os spans são permanentes para a escrita chegar antes da pintura.
        const linha = lenteRef.current;
        if (!linha) return;
        for (const span of linha.children) span.textContent = texto;
        linha.hidden = texto === '';
      },
      onCamera: setCamera,
      onEsperaOpcional: fios.mostrarOpcional,
      onStage: setLoadStage,
      // custom property, como o warp: o véu do Atlas anda a 60 Hz e um
      // setState por quadro re-renderizaria o HUD inteiro à toa
      onVeu: (k) => {
        rootRef.current?.style.setProperty('--veu-atlas', `${k}`);
        rootRef.current?.classList.toggle('veu-atlas-em-curso', k > 0);
      },
      onTempo: setTempo,
      onEscada: setEscada,
      onGirou: girou,
      onOrientacao: orientacao,
      onLuzDoRoteiro: setLuzDoRoteiro,
      onAberturaPorVir: setAberturaPorVir,
      onParteDaAbertura: (parte) => rootRef.current?.style.setProperty('--abertura-parte', `${parte}`),
      onFecharGavetas: fecharGavetas,
      // a falha DEPOIS do boot (contexto perdido, exceção em quadro) cai
      // no MESMO véu das três falhas de carga — o App decide a copy pela
      // fase, que é o que separa "não pôde começar" de "parou no meio"
      onErro: setLoadError,
      });
    } catch (error) {
      // a sonda passou mas a criação real falhou (contexto despejado,
      // driver caindo): mesmo véu de erro, mesmo retry. O microtask tira
      // o setState do corpo síncrono do effect (regra do lint).
      console.error(error);
      queueMicrotask(() =>
        setLoadError(
          error instanceof Error ? error.message : t('erro.renderizador')
        )
      );
      return () => labels.clear();
    }
    directorRef.current = d;
    // ouvido DEPOIS do do Director (o véu já recebeu a mensagem): só marca
    // que a falha foi a placa, para o "Tentar novamente" descer um degrau
    d.engine.onContextoPerdido(contextoPerdido);
    // gancho de inspeção (só dev): estado da câmera/fase no console
    if (import.meta.env.DEV) {
      (window as unknown as { __director?: Director }).__director = d;
    }
    void d
      .init()
      .then(() => {
        // a placa desistiu na carga (item 4.1): nada de escolher filme,
        // entrar no Atlas ou dar play num Director morto — o véu fica, e
        // o "Tentar novamente" relê o endereço como ele chegou
        if (cancelled || d.desistiuDaSessao) return;
        const query = new URLSearchParams(window.location.search);
        // `?entrada=terra` — a porta semântica (abertura.ts): a pose dela
        // entra nas MESMAS portas que um link com foco usaria (lente,
        // foco, ver, d, cam, logo abaixo), nesta cópia local do endereço;
        // a data vai pela entrada no Atlas, e só nesta entrada
        const entrada = entradaPedida(window.location.search);
        // ?filme= — QUAL FILME o play toca. Vem antes das marcas, que são
        // do filme escolhido; ausente é o galáctico, e um id desconhecido
        // avisa no console e também cai nele. A capa lê a duração de cada
        // filme do próprio filme, então daqui só saem o filme e as marcas.
        d.escolherFilme(query.get('filme'));
        setFilme(d.filmeEscolhido);
        setTicks(d.progressTicks);
        setNomeadas(d.nomeadas);
        // `?q=` — a lei da porta mora no engine (`lerPortaQualidade`), que
        // é quem a lê primeiro, no construtor. Aqui ela volta a passar
        // porque o `auto` é POLÍTICA e o engine não a conhece: o boot com
        // `?q=auto` nasce no tier de produto e é esta linha que entrega a
        // escolha ao Director. Para um tier explícito a chamada é a
        // reconciliação de sempre — o engine já o aplicou, e o
        // `setQuality` reconhece o no-op.
        // SEM `?q=` VALE O AUTO (31/12/2026, escolha dele: até aqui quem chegava
        // ficava preso em Cinema): começa no máximo e só desce onde o aparelho
        // não aguenta. A foto (`?shot=`) não: a mesma URL dá sempre a mesma tela.
        const escolha =
          lerPortaQualidade(query.get('q')) ?? (query.has('shot') ? null : 'auto');
        if (escolha) d.setQuality(escolha);
        // a pose da entrada pela proporção da tela e pelo nível já resolvido
        // (fatia 4) — antes da lente, logo abaixo, que é a primeira a lê-la
        if (entrada) {
          const pose = d.escolherPoseDaEntrada();
          // o `d` no endereço é de quem já tinha mexido na câmera da chegada
          // (`urlDoLugar`): a distância e o giro dele ficam
          const daVisita = query.has('d');
          for (const [chave, valor] of Object.entries(pose)) {
            if (!daVisita || (chave !== 'd' && chave !== 'cam')) query.set(chave, valor);
          }
        }

        // ?tone= e ?exp= — os ajustes de gosto também são URL, para que uma
        // configuração vire link e a captura headless veja o mesmo que a tela.
        const tone = lerPortaTom(query.get('tone'));
        if (tone) d.engine.setToneMapping(tone);
        const exposure = lerPortaExposicao(query.get('exp'));
        if (exposure !== null) d.setExposure(exposure);
        d.definirLente(lerPortaLente(query.get('lente')));
        d.definirDesenhoDasEstrelas(lerPortaEstrelas(query.get('estrelas')));
        d.definirForcaDaLente(lerPortaDaBarra(FORCA_DA_LENTE, query.get('forcadalente')));
        d.definirSujeiraDaLente(lerPortaDaBarra(SUJEIRA_DA_LENTE, query.get('sujeiradalente')));

        // ?r3d=1 — a beta dos rótulos 3D (item 109; porta catalogada em
        // lib/beta.ts, fora do selo por doutrina dele)
        if (lerPortaRotulos3d(query)) d.setRotulos3d(true);
        d.setToqueNovo(lerPortaToque(query));
        d.definirGrao(lerPortaGrao(query));

        // o lugar vem do endereço COMO CHEGOU: o do recomeço já saiu da
        // barra na primeira linha deste efeito (`chegadaDaVisita`)
        //
        // PRECEDÊNCIA DECLARADA: `?pos=` > `?atlas=1`/`?foco=` > `?t=`/`?play=`.
        // `?pos=` é a régua das capturas e não cede a ninguém; `?atlas=1`
        // ganha do instante porque o Atlas é MODO, e o instante que
        // vier junto vira só o momento de volta do "Partir" (é assim que
        // o link copiado de dentro do Atlas fecha o círculo).
        //
        // `?foco=` ENTRA NO ATLAS SOZINHA (F3), e é decisão: focar é
        // coisa que só existe no Atlas — um link de foco que caísse no
        // meio do filme não teria onde pousar.
        if (irAoVooLivre(d, new URLSearchParams(chegada.search))) {
          // o fov só faz sentido aqui — na viagem o roteiro comanda a lente
          const fov = Number(query.get('fov'));
          if (Number.isFinite(fov) && fov >= 15 && fov <= 140) {
            d.engine.camera.fov = fov;
            d.engine.camera.updateProjectionMatrix();
          }
        } else if (query.has('atlas') || query.get('foco')) {
          irAoAtlas(d, query, entrada ? ENTRADA_NA_TERRA.jd : undefined);
        } else if (partidaTocaOFilme(query.toString(), chegada.search)) {
          irAoFilme(d, query);
        }
      })
      .catch((error: unknown) => {
        // a sessão que desistiu já pôs a mensagem certa no véu; o que o
        // boot rejeitar depois (o aborto das buscas, um passo que estoura
        // no contexto morto) é consequência e não a troca (item 4.2)
        if (
          cancelled ||
          d.desistiuDaSessao ||
          (error instanceof DOMException && error.name === 'AbortError')
        )
          return;
        console.error(error);
        // a tela de erro fica; o contexto WebGL e os render targets já
        // criados no construtor, não — a sessão morta não renderiza mais
        d.dispose();
        setLoadError(error instanceof Error ? error.message : t('erro.iniciar'));
      });
    return () => {
      cancelled = true;
      labels.clear();
      labelsRef.current = null;
      d.dispose();
    };
    // refs e setters de useState são estáveis; o boot roda UMA vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // OS NOMES DOS CAPÍTULOS SEGUEM A LÍNGUA (item 130/F3). A lista das
  // marcas da barra é lida UMA vez, quando o Director termina de subir,
  // e cada marca leva o título da legenda junto — que agora troca com o
  // idioma. Sem esta assinatura, quem trocasse de língua no meio da
  // sessão ouviria o capítulo anunciado na língua de quando o app
  // subiu (o título das marcas só aparece no `aria-valuetext` da barra).
  // `assinarIdioma` devolve o cancelamento, que é o que o efeito quer.
  useEffect(
    () =>
      assinarIdioma(() => {
        const d = directorRef.current;
        if (!d) return;
        setTicks(d.progressTicks);
        // o nome do alvo na barra do topo é texto JÁ traduzido na hora em
        // que foi publicado: sem repetir, a barra ficava "The Milky Way ›
        // Solar System › Terra" (auditoria de 20/11/2026, item 12.3)
        d.reemitirFoco();
      }),
    [directorRef, setTicks]
  );
}
