import { lerPortaGrao, lerPortaRotulos3d, lerPortaToque } from '../lib/beta';
// ============================================================
// A URL COMO ESPELHO — o estado de gosto que nasce dela e os sete
// escritores que a mantêm fiel (a decisão do dono: a URL espelha, não
// é painel). Morava no App.tsx (onda da arquitetura, corte 6); a
// semântica é a MESMA, linha a linha — só mudou de endereço. Este
// arquivo é GOVERNADO pelo selo (lê portas de URL).
// ============================================================
import { useLayoutEffect, useState } from 'react';
import type { Director, EstadoDaQualidade, Phase } from '../three/director';
import {
  ENTRADA_NA_TERRA,
  chegadaDaVisita,
  enderecoDaEntrada,
  entradaPedida,
  semPortaDaEntrada,
} from '../three/director/abertura';
import type {
  EscolhaDeQualidade,
  GasVolumetrico,
  NivelDaNebulosa,
  ParticulasDaGalaxia,
  CaminhoDaGalaxia,
  DesenhoDasEstrelas,
  RelevoDaTerra,
  TipoDePoeira,
  ModoDaLente,
  ToneMapMode,
  VarianteDaTerra,
} from '../three/core/engine';
import {
  DESENHO_PADRAO_DAS_ESTRELAS,
  escolhaAMao,
  escreverPortaDaBarra,
  FORCA_DA_LENTE,
  lerPortaDaBarra,
  lerPortaEstrelas,
  lerPortaExposicao,
  lerPortaLente,
  lerPortaTom,
  SUJEIRA_DA_LENTE,
  TOM_PADRAO,
} from '../three/core/engine';
import { chaveDeLinkDoAlvo, construirIndice } from '../lib/buscaEstrelas';
import { chaveDoAlvo } from '../lib/alvoEmFoco';
import type { AlvoEmFoco } from '../lib/alvoEmFoco';
import { CAMADAS } from '../three/atlasConfig';
import { FILME_PADRAO } from '../three/cinematic/filme';
import { estadoDoSelo, formatarPortaAnel, formatarPortaCam } from '../three/selo';
import type { ChaveForcada } from '../three/selo';
import { ESCALA_PADRAO, aplicarEscalaDaUi, lerEscalaDaUi } from '../lib/uiScale';
import {
  CONTROLES_DO_LABORATORIO,
  LABORATORIO_PADRAO,
  escreverLaboratorio,
} from '../three/world/laboratorioDaGalaxia';
import type { IdDoLaboratorio } from '../three/world/laboratorioDaGalaxia';

/** a exposição de referência da casa — o 1,02 da vista interna */
export const EXPOSICAO_PADRAO = 1.02;

/**
 * Como o clique na linha BRILHO solta cada controle escolhido à mão — as
 * chaves são as de `FORCADOS_QUE_O_CLIQUE_SOLTA` (selo.ts), e o tipo
 * cobra as duas listas iguais.
 */
const SOLTAR_DO_DIRECTOR: { readonly [K in ChaveForcada]: (d: Director) => void } = {
  msaa: (d) => d.forcarAmostras(null),
  nebula: (d) => d.forcarNebulosa(null),
  escala: (d) => d.forcarEscala(null),
  gas: (d) => d.forcarGas(null),
  terra: (d) => d.forcarTerra(null),
  particulas: (d) => d.forcarParticulas(null),
  galaxia: (d) => d.forcarGalaxia(null),
  // desarma TAMBÉM `poeiraTeste` (dentro de `forcarPoeira`): sem isto um
  // `?poeira=teste` de bancada continuaria no ar depois do clique
  poeira: (d) => d.forcarPoeira(null),
};

/**
 * Reescreve a query preservando tudo que não é o parâmetro tocado.
 * Estava dentro do painel de Ajustes enquanto ele era o único a escrever
 * na URL; com a gaveta do Atlas e o selo mexendo nos mesmos parâmetros,
 * subiu para o dono do estado.
 */
/**
 * o valor da chave (`?ladrilhos=`, `?nuvens=`, `?ar=`) que espelha a escolha
 * guardada (`escolhaAMao`): `null` = do preset, sem chave
 */
function portaDaEscolha(escolha: boolean | null, liga: string, desliga: string): string | null {
  return escolha === null ? null : escolha ? liga : desliga;
}

/** o céu limpo da chegada pela Terra (ver `ceuDaChegada`) */
type CeuDaChegada =
  | { estado: 'espera' }
  | { estado: 'ligado'; flags: readonly string[]; alvo: string | null }
  | { estado: 'fim'; soltas: readonly string[] };

function comParam(chave: string, valor: string | null) {
  const q = new URLSearchParams(window.location.search);
  if (valor === null) q.delete(chave);
  else q.set(chave, valor);
  const s = q.toString();
  return `${window.location.pathname}${s ? `?${s}` : ''}`;
}

export function useEspelhoDaUrl(dep: {
  directorRef: React.MutableRefObject<Director | null>;
  phase: Phase;
  alvo: AlvoEmFoco | null;
  indice: ReturnType<typeof construirIndice> | null;
  quality: EstadoDaQualidade;
}) {
  const { directorRef, phase, alvo, indice, quality } = dep;
  // O ESTADO DE GOSTO, com um dono só (F2). Ele nasce da URL — que segue
  // sendo a fonte de verdade — e é lido por três hospedeiros: o painel de
  // Ajustes, a gaveta do Atlas e o selo de honestidade. Enquanto morava
  // dentro do painel, o segundo hospedeiro nascia mentindo.
  // ...pela MESMA lei que o engine aplica (`lerPortaTom`/`lerPortaExposicao`
  // em core/engine): antes o inicializador lia cru e só o caminho do
  // Director validava, então `?tone=foo` deixava os quatro rádios
  // desmarcados e `?exp=abc` pintava "Exposição · NaN" num slider com
  // `value={NaN}` — o HUD mentindo sobre o que o instrumento faz.
  // A BETA DOS RÓTULOS 3D (item 109) — decisão dele em 29/08. A porta
  // `?r3d=1` mora em lib/beta.ts, FORA do catálogo do selo, por
  // doutrina dele: rotulagem é ponto de vista, não desvio de
  // honestidade. O espelho escreve a chave para o link reproduzir.
  const [rotulos3d, setRotulos3d] = useState(
    () => lerPortaRotulos3d(new URLSearchParams(window.location.search))
  );
  const trocarRotulos3d = (ligado: boolean) => {
    setRotulos3d(ligado);
    directorRef.current?.setRotulos3d(ligado);
    window.history.replaceState(null, '', comParam('r3d', ligado ? '1' : null));
  };
  const [toqueNovo, setToqueNovo] = useState(
    () => lerPortaToque(new URLSearchParams(window.location.search))
  );
  const trocarToqueNovo = (ligado: boolean) => {
    setToqueNovo(ligado);
    directorRef.current?.setToqueNovo(ligado);
    window.history.replaceState(null, '', comParam('toque', ligado ? null : 'anterior'));
  };
  const [grao, setGrao] = useState(() => lerPortaGrao(new URLSearchParams(window.location.search)));
  const trocarGrao = (ligado: boolean) => {
    setGrao(ligado);
    directorRef.current?.definirGrao(ligado);
    window.history.replaceState(null, '', comParam('grao', ligado ? null : '0'));
  };

  const [tom, setTom] = useState<ToneMapMode>(
    () => lerPortaTom(new URLSearchParams(window.location.search).get('tone')) ?? TOM_PADRAO
  );
  // a lente ESCOLHIDA (`null` = a do tier, que o painel resolve com o tier vivo)
  const [lente, setLente] = useState<ModoDaLente | null>(() =>
    lerPortaLente(new URLSearchParams(window.location.search).get('lente'))
  );
  const [desenhoDasEstrelas, setDesenhoDasEstrelas] = useState(() =>
    lerPortaEstrelas(new URLSearchParams(window.location.search).get('estrelas'))
  );
  const [forcaDaLente, setForcaDaLente] = useState(() =>
    lerPortaDaBarra(FORCA_DA_LENTE, new URLSearchParams(window.location.search).get('forcadalente'))
  );
  const [sujeiraDaLente, setSujeiraDaLente] = useState(() =>
    lerPortaDaBarra(SUJEIRA_DA_LENTE, new URLSearchParams(window.location.search).get('sujeiradalente'))
  );
  const [exposicao, setExposicao] = useState(
    () =>
      lerPortaExposicao(new URLSearchParams(window.location.search).get('exp')) ??
      EXPOSICAO_PADRAO
  );
  const [escondidas, setEscondidas] = useState<Set<string>>(() => {
    const q = new URLSearchParams(window.location.search);
    return new Set(CAMADAS.filter((c) => q.has(c.flag)).map((c) => c.flag));
  });
  /**
   * O TAMANHO DO TEXTO DO HUD (`?ui=`, F6). Nasce da URL como todo
   * gosto da casa e NUNCA vai ao storage — quem quiser o texto maior
   * leva o tamanho no link, junto do instante da viagem.
   */
  const [escalaUi, setEscalaUi] = useState(() =>
    lerEscalaDaUi(new URLSearchParams(window.location.search).get('ui'))
  );

  /**
   * O CARIMBO DO REDESENHO — e ele existe por uma mentira MEDIDA em
   * 22/08. A política de luz é estado do DIRECTOR (`definirLuz`) e não
   * tem espelho em React, ao contrário do tom, da exposição e das
   * camadas. Resultado: quando o único desvio era `luz`, o clique na
   * linha BRILHO do selo trocava a luz de verdade e escrevia `?luz=real`
   * na URL — e o SELO continuava dizendo BRILHO ASSISTIDO na tela, até
   * um redesenho por outro motivo passar por ali. É a doença do item 10
   * ("o selo só atualiza quando a interface redesenha") por outra porta,
   * e ela passava calada porque o juiz de a11y só clicava em BRILHO
   * DEPOIS de desligar uma camada, que redesenha por conta própria.
   *
   * NÃO É SEGUNDA VERDADE: ninguém lê este número. Ele só faz o React
   * repintar, e quem repinta relê `director.selo`, que é a fonte única.
   */
  const [, carimbar] = useState(0);
  const redesenhar = () => carimbar((n) => n + 1);

  // ANTES DE PINTAR, e antes do Director existir: o `--ui` da raiz é o
  // que move os `rem` do HUD e o termo `vw` dos `clamp`, e o número
  // vivo é o que o retângulo útil do Atlas lê a cada quadro. Efeito de
  // layout (não `useEffect`) para não haver um quadro com o tamanho
  // errado quando o link já chega com `?ui=`.
  useLayoutEffect(() => {
    aplicarEscalaDaUi(escalaUi);
  }, [escalaUi]);

  /**
   * O CÉU LIMPO DA CHEGADA PELA TERRA (`?entrada=terra`, pedido do dono em
   * 13/12: "sem linhas de órbita e sem rótulos astronômicos desnecessários
   * [...] especificamente para esta experiência de chegada"). As camadas de
   * `ENTRADA_NA_TERRA.camadasQuietas` que o endereço não escondeu já saem
   * escondidas, pelo MESMO caminho das camadas (`setLayerHidden` + o espelho
   * que a gaveta lê), mas SEM escrever na URL — a URL é a preferência do
   * visitante e não muda por causa da abertura. Acaba, devolvendo o que a
   * URL diz, quando o visitante deixa a chegada: outro alvo (busca, clique,
   * subir a escada) ou outra fase (Início, Voo livre, Filmes). Mexer numa
   * dessas camadas na gaveta (ou no selo) tira a camada daqui: dali em
   * diante vale a escolha dele, gravada na URL como sempre. Girar e
   * aproximar em volta da Terra não acabam nada.
   */
  const [ceuDaChegada, setCeuDaChegada] = useState<CeuDaChegada>(() =>
    entradaPedida(window.location.search) ? { estado: 'espera' } : { estado: 'fim', soltas: [] }
  );
  const alvoAgora = alvo ? chaveDoAlvo(alvo) : null;
  if (ceuDaChegada.estado === 'espera' && phase === 'atlas') {
    const flags = ENTRADA_NA_TERRA.camadasQuietas.filter((f) => !escondidas.has(f));
    setCeuDaChegada({ estado: 'ligado', flags, alvo: alvoAgora });
    setEscondidas((prev) => new Set([...prev, ...flags]));
  } else if (ceuDaChegada.estado === 'ligado') {
    const { flags, alvo: alvoDaChegada } = ceuDaChegada;
    if (phase !== 'atlas' || (alvoDaChegada !== null && alvoAgora !== alvoDaChegada)) {
      setCeuDaChegada({ estado: 'fim', soltas: flags });
      setEscondidas((prev) => {
        const s = new Set(prev);
        for (const f of flags) s.delete(f);
        return s;
      });
    } else if (alvoDaChegada === null && alvoAgora !== null) {
      // o foco da chegada pousa depois da fase: é ele que conta como "a Terra"
      setCeuDaChegada({ estado: 'ligado', flags, alvo: alvoAgora });
    }
  }
  /** a escolha do visitante numa camada da chegada vence o céu limpo */
  const soltarDoCeuDaChegada = (flag: string) => {
    // forma funcional: o "voltar ao real" do selo solta várias de uma vez
    setCeuDaChegada((c) =>
      c.estado === 'ligado' && c.flags.includes(flag) ? { ...c, flags: c.flags.filter((f) => f !== flag) } : c
    );
  };
  useLayoutEffect(() => {
    const d = directorRef.current;
    if (!d) return;
    if (ceuDaChegada.estado === 'ligado') for (const f of ceuDaChegada.flags) d.setLayerHidden(f, true);
    else if (ceuDaChegada.estado === 'fim') for (const f of ceuDaChegada.soltas) d.setLayerHidden(f, false);
  }, [ceuDaChegada, directorRef]);
  /**
   * A CHEGADA NÃO MODIFICADA é a vida deste céu limpo: aberta pela porta da
   * entrada, acaba ao sair do Atlas ou trocar de alvo. É nela, e só nela, que
   * `?entrada=terra` vale — o link copiado não a leva para fora, o recomeço
   * da placa a devolve, e ao acabar ela sai do endereço (o F5 de quem já foi
   * ao Início ou ao Voo livre não volta à Terra a 408 km).
   */
  const naChegada = ceuDaChegada.estado !== 'fim';
  useLayoutEffect(() => {
    const limpo = ceuDaChegada.estado === 'fim' ? semPortaDaEntrada(window.location.search) : null;
    if (limpo === null) return;
    const { pathname, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${limpo}${hash}`);
  }, [ceuDaChegada]);

  /**
   * A URL de agora, com o MOMENTO da viagem dentro. Era o buraco comum de
   * três incômodos: trocar a qualidade recarregava e devolvia o espectador à
   * tela de título, "copiar link" copiava a configuração sem o instante, e
   * quem recarregava perdia onde estava. `play=1` acompanha o `t=` para a
   * viagem voltar ANDANDO — `?t=` sozinho congela, e assim continua, porque
   * é o contrato das capturas headless.
   *
   * O primeiro dos três morreu de vez nos Ajustes C: a qualidade não
   * recarrega mais. Este texto continua sendo o que ela escreve no
   * espelho — e agora ele serve a quem der F5 por conta própria, não a
   * um reload forçado pelo app.
   */
  const urlComMomento = () => {
    const url = new URL(window.location.href);
    // ferramenta de captura NÃO viaja no link copiado (auditoria item
    // 4): `?loader=` numa URL compartilhada prenderia o véu na tela de
    // quem a abrisse com ?shot= — e sem ?shot= seria porta morta.
    url.searchParams.delete('loader');
    const d = directorRef.current;
    // NA CARGA O ENDEREÇO É O PEDIDO (auditoria rodada 2, item 4.3): o
    // Director existe antes de o boot ler a URL, e espelhar o estado dele
    // apagava `?filme=`, `?atlas`, `?foco`, `?ver` e `?d` — a placa que
    // caía na carga recomeçava na tela de título. Ninguém mudou nada ainda.
    if (!d || phase === 'loading') return url;
    // PORTAS DE CAPTURA E INSPEÇÃO não viajam (item 12.2): o app não as
    // escreve, e um link copiado de quem chegou por `?pos=` reabriria a
    // câmera velha por cima de tudo (ela tem precedência no boot)
    for (const porta of ['pos', 'look', 'fov', 'freeze']) url.searchParams.delete(porta);
    // a porta da entrada só viaja dentro da chegada não modificada (`naChegada`)
    if (!naChegada) url.searchParams.delete('entrada');
    // O FILME ESCOLHIDO viaja junto, e só quando não é o padrão: a URL
    // espelha a ESCOLHA, nunca o padrão (um `?filme=` desconhecido já
    // caiu no galáctico e sai daqui)
    if (d.filmeEscolhido !== FILME_PADRAO) url.searchParams.set('filme', d.filmeEscolhido);
    else url.searchParams.delete('filme');
    // de dentro do Atlas o link volta PARA o Atlas, com o momento que o
    // portal guardou pendurado — quem abrir o link e clicar em "Partir"
    // cai no mesmo instante de quem o copiou
    const instante =
      phase === 'atlas'
        ? d.momentoGuardado
        : phase === 'journey' || phase === 'end'
          ? d.currentTime
          : null;
    if (phase === 'atlas') url.searchParams.set('atlas', '1');
    else url.searchParams.delete('atlas');
    // O ALVO EM QUADRO (F3) viaja junto, e só de dentro do Atlas: é lá
    // que "foco" quer dizer alguma coisa. A chave é a canônica da lib
    // (hd/hip quando existem), achada pelo ALVO e não pelo nome (fase
    // 3.1), e ela some da URL quando o que está em quadro é o sistema —
    // que é o enquadramento de abertura, o padrão.
    const emQuadro = phase === 'atlas' && alvo !== null && indice ? chaveDeLinkDoAlvo(alvo, indice) : null;
    if (phase === 'atlas' && emQuadro) url.searchParams.set('foco', emQuadro);
    else url.searchParams.delete('foco');
    // `?ver=` ESPELHA O DEGRAU DE NOVO (auditoria rodada 2, item 12.1,
    // 20/11). O item 73 (22/08) o tinha feito só leitura, achando que o
    // `?d=` bastava para dizer a vista; não bastava. Depois do "Aproximar"
    // sem mexer na roda não há pino, e o link saía só com `?foco=` — o
    // alvo reabria visto da órbita. E com pino o `?d=` é medido na RÉGUA
    // do degrau (o raio do corpo no degrau do corpo, o do enquadramento
    // da órbita no outro): sem o degrau junto, o leitor aplicava os raios
    // do corpo sobre a régua da órbita e a câmera reabria longe. A regra
    // agora é a do dono: o link reproduz o que o visitante vê. O degrau
    // diz em que vista e em que régua; o `?d=`, a distância nela — não
    // são duas portas para a mesma grandeza. A órbita é o padrão e sai da
    // URL; a vista dos anéis (16/11) é o terceiro valor.
    const ver = phase === 'atlas' && emQuadro ? d.verDaEscada : 'orbita';
    if (ver !== 'orbita') url.searchParams.set('ver', ver);
    else url.searchParams.delete('ver');
    // A DISTÂNCIA AO ALVO, em RAIOS dele — 4 algarismos significativos.
    // Ela entra SÓ quando o visitante pinou (mexeu na roda ou chegou com
    // `?d=`): sem pino a vista É o enquadramento, e um link que
    // escrevesse a distância calculada congelaria no endereço um número
    // que anda com `?ui=` e com o tamanho da janela.
    const emRaios = phase === 'atlas' ? directorRef.current?.distanciaEmRaios : null;
    if (emRaios !== null && emRaios !== undefined && Number.isFinite(emRaios)) {
      url.searchParams.set('d', String(Number(emRaios.toPrecision(4))));
    } else url.searchParams.delete('d');
    // DE QUE LADO se olha (08/12): o giro, a inclinação e a lente — só no
    // Atlas e só fora do repouso (sem eles o link reabria o alvo certo
    // visto de outro lado). Na vista dos anéis, o ponto do anel A no
    // instante do `?jd=` logo abaixo.
    const cam = phase === 'atlas' ? d.camDoLink : null;
    if (cam) url.searchParams.set('cam', formatarPortaCam(cam));
    else url.searchParams.delete('cam');
    const anel = ver === 'aneis' ? d.anelDoLink : null;
    if (anel !== null) url.searchParams.set('anel', formatarPortaAnel(anel));
    else url.searchParams.delete('anel');
    // A LENTE QUE A ENTRADA PÔS (sem `?lente=` no endereço, a da pose): o
    // link diz a lente que a cena desenha. A do visitante já está escrita.
    if (lente === null) {
      const daEntrada = d.lenteDaEntradaEmUso;
      if (daEntrada) url.searchParams.set('lente', daEntrada);
      else url.searchParams.delete('lente');
    }
    // O INSTANTE DO CÉU (F4) viaja junto — pelo mesmo motivo do `t=`: o
    // "voltar ao brilho real" ainda pode RECARREGAR a página por esta
    // URL (e o F5 de quem trocou de tier a relê), e sem esta linha o
    // visitante que viajou no tempo perderia a data sem ter pedido. No
    // Atlas ela vai sempre, o retrato de 2026 inclusive: sem `jd` ele abre
    // AO VIVO. Fora dele o padrão é a época, e nela a porta sai da URL.
    //
    // LIDO DO DIRECTOR NA HORA, como o `?d=` logo acima — não do estado
    // empurrado. O mostrador só publica quando o que o relógio ESCREVE muda
    // (ver `mesmoMostrador`: o segundo ao vivo, o minuto na viagem rápida),
    // e um `?jd=` que viesse do último empurrão ficaria até esse passo atrás. Este
    // texto é escrito em GESTO — copiar link, trocar de tier, voltar ao
    // brilho real —, nunca num relógio, então "na hora" é sempre a hora
    // certa. De quebra o link ficou EXATO: antes ele saía com o instante
    // de até 250 ms atrás.
    const agora = d.tempo;
    if (phase === 'atlas' || !agora.naEpoca) url.searchParams.set('jd', String(agora.jd));
    else url.searchParams.delete('jd');
    if (instante !== null && instante > 0.5) {
      url.searchParams.set('t', instante.toFixed(1));
      // O FILME PAUSADO VOLTA PAUSADO (arremates da rodada 2, 20/11): o
      // `?t=` sem `play` já é a porta que o boot abre congelada
      if (phase === 'journey' && d.pausado) url.searchParams.delete('play');
      else url.searchParams.set('play', '1');
    } else {
      // sem instante a escrever, o `?t=` de quem chegou por um link do
      // filme e foi ao voo livre ou à capa é VELHO (item 12.2); na carga
      // ele sobrevive pelo retorno antecipado lá em cima
      url.searchParams.delete('t');
      url.searchParams.delete('play');
    }
    return url;
  };

  /**
   * A QUALIDADE TROCA AO VIVO (Ajustes C do NORTE — a régua do dono:
   * nada recarrega). Metade dela sempre foi viva (pixelRatio, passos do
   * raymarch); a outra metade é ALOCAÇÃO — a população da galáxia, o
   * tier do Sol, o alvo de textura dos corpos —, e até 2026-08-20 o
   * único jeito de refazê-la era gravar `?q=` na URL e RECARREGAR, o
   * que devolvia o espectador à tela de título. Agora o Director assa o
   * mundo novo em segundo plano e troca os ponteiros num quadro só
   * (`Director.setQuality`); daqui sai só o pedido e o espelho.
   *
   * A URL É ESPELHO, NÃO PAINEL: ela continua sendo reescrita — e pelo
   * `urlComMomento`, que é o mesmo texto do botão "copiar link" —, mas
   * com `replaceState` em vez de `assign`. Quem der F5 depois de trocar
   * de tier volta ao mesmo instante, no mesmo modo, com o mesmo alvo em
   * quadro; quem não der não perde nada.
   *
   * O QUE VAI À URL É A ESCOLHA, NÃO O TIER VIVO (Ajustes D). Em `auto`
   * o tier anda sozinho, e gravar o tier de agora congelaria no link uma
   * decisão que o visitante não tomou — quem abrisse o link cairia num
   * tier fixo em vez do Auto que o dono do link escolheu.
   *
   * O `?q=` É SEMPRE ESCRITO, cinema inclusive — mesmo agora que cinema
   * é o padrão de produto. Tom e exposição omitem o valor padrão porque
   * o estado deles é só gosto; este é ALOCAÇÃO, e um link que cala sobre
   * o tier não diz o que a tela mostra.
   */
  const changeQuality = (escolha: EscolhaDeQualidade) => {
    if (escolha === quality.escolha) return;
    directorRef.current?.setQuality(escolha);
    const url = urlComMomento();
    url.searchParams.set('q', escolha);
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  };

  /**
   * A SUAVIZAÇÃO DE BORDAS, AO VIVO (item 145) — o primeiro controle da
   * gaveta AVANÇADO. Palavras do dono: *"porque não deixamos isso como
   * um toggle então... se a pessoa quiser ela desliga isso, mas como eu
   * não tenho hoje o toggle não consigo nem entender direito em tempo
   * real qual é o impacto em performance e em qualidade visual"*.
   *
   * NÃO HÁ ESTADO EM REACT AQUI, e é de propósito: o valor vivo mora no
   * `Post`, o Director o publica dentro do `EstadoDaQualidade` (é o
   * mesmo assunto na tela), e o painel lê de lá. Uma cópia local seria a
   * segunda verdade que a F2 da Onda 5 tirou do tom e da exposição.
   *
   * A URL É ESPELHO: `?msaa=` já existia como porta de bancada e vira o
   * reflexo do controle — escrita só quando o visitante saiu do preset,
   * apagada quando ele volta, porque "do preset" é o padrão e a URL
   * desta casa descreve a vista, não é painel.
   */
  const trocarAmostras = (amostras: number | null) => {
    directorRef.current?.forcarAmostras(amostras);
    window.history.replaceState(
      null,
      '',
      comParam('msaa', amostras === null ? null : String(amostras))
    );
  };

  /**
   * A NEBULOSA E A ESCALA DE RESOLUÇÃO, AO VIVO (item 145) — os outros
   * dois controles da gaveta Avançado, no molde exato do de cima:
   * nenhum estado em React (a verdade mora no Director e no Engine, e o
   * painel a lê pelo `EstadoDaQualidade`), e a URL como ESPELHO —
   * escrita só fora do preset, apagada na volta a ele.
   *
   * `?nebsteps=` NÃO passa por aqui: é bancada, vence tudo dentro da
   * própria `Nebula` e continua declarada como porta no selo.
   */
  const trocarNebulosa = (nivel: NivelDaNebulosa | null) => {
    directorRef.current?.forcarNebulosa(nivel);
    window.history.replaceState(null, '', comParam('nebula', nivel));
  };

  const trocarEscala = (fator: number | null) => {
    directorRef.current?.forcarEscala(fator);
    window.history.replaceState(
      null,
      '',
      comParam('escala', fator === null ? null : String(fator))
    );
  };

  /**
   * O GÁS VOLUMÉTRICO, AO VIVO (item 145b) — o quarto controle da
   * gaveta Avançado, no mesmo molde exato dos três de cima.
   */
  const trocarGas = (variante: GasVolumetrico | null) => {
    directorRef.current?.forcarGas(variante);
    window.history.replaceState(null, '', comParam('gas', variante));
  };

  /**
   * A TERRA, AO VIVO (rodada das nuvens, 07/10) — a variante do globo,
   * no mesmo molde exato do gás.
   */
  const trocarTerra = (variante: VarianteDaTerra | null) => {
    directorRef.current?.forcarTerra(variante);
    window.history.replaceState(null, '', comParam('terra', variante));
  };

  /**
   * O RELEVO DA TERRA, AO VIVO (item 232) — no molde da Terra, com o
   * `real` (o padrão) como AUSÊNCIA da chave: a URL espelha o desvio.
   */
  const trocarRelevo = (relevo: RelevoDaTerra) => {
    directorRef.current?.definirRelevo(relevo);
    window.history.replaceState(null, '', comParam('relevo', relevo === 'real' ? null : relevo));
  };

  /**
   * OS LADRILHOS DA TERRA, AO VIVO — no molde da Terra: a chave só aparece
   * quando a escolha difere do preset vivo (`0` no cinema, `1` nos outros),
   * e a troca de preset não a toca, como a de `?terra=`. O `?alturas=` fica
   * como está: ele só diz de onde vêm as alturas.
   */
  const trocarLadrilhos = (ativo: boolean) => {
    const d = directorRef.current;
    if (!d) return;
    window.history.replaceState(null, '', comParam('ladrilhos', portaDaEscolha(d.definirLadrilhos(ativo), '1', '0')));
  };

  /**
   * A NUVEM COM VOLUME E O AR TABELADO DA TERRA, AO VIVO — no molde dos
   * ladrilhos: a chave só aparece quando a escolha difere do preset vivo
   * (`?nuvens=planas`/`?ar=padrao` no cinema, `volume`/`tabela` nos outros).
   */
  const trocarNuvensComVolume = (ativo: boolean) => {
    const d = directorRef.current;
    if (!d) return;
    window.history.replaceState(null, '', comParam('nuvens', portaDaEscolha(d.definirNuvensComVolume(ativo), 'volume', 'planas')));
  };

  const trocarArTabelado = (ativo: boolean) => {
    const d = directorRef.current;
    if (!d) return;
    window.history.replaceState(null, '', comParam('ar', portaDaEscolha(d.definirArTabelado(ativo), 'tabela', 'padrao')));
  };

  /**
   * AS PARTÍCULAS DA GALÁXIA, AO VIVO (item 149) — o quinto controle da
   * gaveta Avançado, no mesmo molde exato dos quatro de cima.
   */
  const trocarParticulas = (nivel: ParticulasDaGalaxia | null) => {
    directorRef.current?.forcarParticulas(nivel);
    window.history.replaceState(null, '', comParam('particulas', nivel));
  };

  /**
   * A GALÁXIA DE FORA, AO VIVO (12/11/2026) — no molde das partículas; o
   * Director reassa o mundo por trás, sem recarregar.
   */
  const trocarGalaxia = (caminho: CaminhoDaGalaxia | null) => {
    directorRef.current?.forcarGalaxia(caminho);
    window.history.replaceState(null, '', comParam('galaxia', caminho));
  };

  /**
   * O LABORATÓRIO DA GALÁXIA, AO VIVO (13/11/2026) — um controle por vez
   * (`null` volta ao padrão), no molde das partículas: a verdade mora no
   * Director (o painel a lê no `EstadoDaQualidade`), e a URL espelha a
   * ESCOLHA — a porta do controle só existe fora do padrão. "Voltar ao
   * padrão" zera todos e apaga todas as portas de uma vez.
   */
  const trocarLaboratorio = (id: IdDoLaboratorio, valor: number | null) => {
    directorRef.current?.forcarLaboratorio(id, valor);
    window.history.replaceState(null, '', comParam(id, valor === null ? null : String(valor)));
  };

  const zerarLaboratorio = () => {
    directorRef.current?.zerarLaboratorio();
    const q = new URLSearchParams(window.location.search);
    escreverLaboratorio(q, LABORATORIO_PADRAO);
    const s = q.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${s ? `?${s}` : ''}`);
  };

  /**
   * A POEIRA PERTO DE CASA, AO VIVO (pedido do dono, 27/09) — o sexto
   * controle da gaveta Avançado, no mesmo molde exato dos cinco de cima.
   */
  const trocarPoeira = (variante: TipoDePoeira | null) => {
    directorRef.current?.forcarPoeira(variante);
    window.history.replaceState(null, '', comParam('poeira', variante));
  };

  // ---- o gosto, escrito num lugar só (estado + Director + URL) -------
  const trocarTom = (t: ToneMapMode) => {
    setTom(t);
    directorRef.current?.engine.setToneMapping(t);
    window.history.replaceState(null, '', comParam('tone', t === TOM_PADRAO ? null : t));
  };

  /** tocar numa lente a FORÇA (vale em qualquer tier); a URL espelha a escolha — `?lente=nenhuma` também */
  const trocarLente = (modo: ModoDaLente) => {
    setLente(modo);
    directorRef.current?.definirLente(modo);
    window.history.replaceState(null, '', comParam('lente', modo));
  };

  /** o desenho das estrelas (o dono, 31/12: as opções todas em Ajustes): a URL espelha só fora do padrão */
  const trocarDesenhoDasEstrelas = (desenho: DesenhoDasEstrelas) => {
    setDesenhoDasEstrelas(desenho);
    directorRef.current?.definirDesenhoDasEstrelas(desenho);
    window.history.replaceState(null, '', comParam('estrelas', desenho === DESENHO_PADRAO_DAS_ESTRELAS ? null : desenho));
  };

  /** a força da lente (decisão do dono, 09/10): no molde da lente, a URL espelha só fora do padrão (45) */
  const trocarForcaDaLente = (forca: number) => {
    setForcaDaLente(forca);
    directorRef.current?.definirForcaDaLente(forca);
    window.history.replaceState(null, '', comParam('forcadalente', escreverPortaDaBarra(FORCA_DA_LENTE, forca)));
  };

  /** a sujeira da lente (decisão do dono, 08/12): no molde da força, a URL espelha só fora do padrão (15) */
  const trocarSujeiraDaLente = (sujeira: number) => {
    setSujeiraDaLente(sujeira);
    directorRef.current?.definirSujeiraDaLente(sujeira);
    window.history.replaceState(null, '', comParam('sujeiradalente', escreverPortaDaBarra(SUJEIRA_DA_LENTE, sujeira)));
  };

  /**
   * O SLIDER DE VOLTA AO PADRÃO DESARMA O LATCH. `setExposure` LIGA o
   * `expOverride` do Director (é o que faz o valor escolhido sobreviver
   * ao quadro seguinte), e o slider o armava até no 1,02 — a tela ficava
   * em 1,02 fixo enquanto a URL, já sem `?exp=`, recarregava na
   * auto-exposição 1,02+0,03·galaxyFade (1,05 na vista externa). Duas
   * telas para a mesma URL. No padrão o caminho é o de volta, o mesmo que
   * a linha BRILHO do selo usa.
   */
  const trocarExposicao = (v: number) => {
    setExposicao(v);
    const d = directorRef.current;
    if (v === EXPOSICAO_PADRAO) d?.limparExposicaoManual();
    else d?.setExposure(v);
    window.history.replaceState(
      null,
      '',
      comParam('exp', v === EXPOSICAO_PADRAO ? null : String(v))
    );
  };

  /**
   * A LINHA BRILHO DO SELO É UMA PORTA DE DUAS VIAS (decisão 3 do dono,
   * 25/08). Até então ela só tinha ida: o clique desfazia a assistência e
   * NÃO havia caminho de volta sem editar a URL e recarregar — a linha em
   * BRILHO REAL ficava desabilitada, e quem quisesse a foto de novo
   * precisava saber que existe uma porta `?luz=` para apagar à mão.
   *
   * A REGRA, em uma frase: **enquanto sobrar algo a desfazer, o clique
   * desfaz; quando não sobra mais nada, o clique devolve a assistência.**
   *
   * Ela não tem lista própria de coisas a desfazer: pergunta ao registro
   * quais caminhos estão ativos AGORA e desfaz os que têm volta. Os de
   * volta 'vivo' são desfeitos no lugar; se houver algum que só o boot lê
   * (`?nobloom=`, `?knee=`, as camadas do bake), o caminho é o mesmo que
   * a troca de qualidade já usa: reescrever a URL sem eles e recarregar —
   * e a URL sai do `urlComMomento`, que carrega o `atlas=1` e o instante
   * guardado, para o visitante voltar exatamente para onde estava. O que
   * não tem volta (o tier) fica, e o selo segue dizendo.
   *
   * A VOLTA É AO VIVO, SEM RECARGA: `definirLuz('assistida')` e o tick
   * seguinte já entrega o escalar novo ao material. E a URL espelha o
   * gesto nos DOIS sentidos — indo, escreve `?luz=real`; voltando, APAGA
   * a chave, porque `assistida` é o padrão e a URL desta casa é espelho
   * da vista, nunca painel de controle.
   */
  const voltarAoBrilhoReal = () => {
    const d = directorRef.current;
    if (!d) return;
    const veredito = estadoDoSelo(d.selo);
    const desvios = veredito.desvios.filter((c) => c.volta !== 'nenhuma');
    // A SEGUNDA VIA arma pelo QUE RESTA A DESFAZER — a mesma guarda de
    // `aoClicarEmBrilho`, que é o oráculo puro deste gesto. Ela lia o
    // VEREDITO até o item 103, e por isso um desvio indesfazível (o tier
    // abaixo de cinema, a dose do arranque) trancava a luz em `real` para
    // sempre: o veredito nunca esvaziava, a volta nunca armava. Sem nada a
    // desfazer, `luz` já está em `real` — a `assistida` é sempre desvio.
    if (desvios.length === 0) {
      d.definirLuz('assistida');
      redesenhar();
      const volta = urlComMomento();
      // `assistida` é o PADRÃO: o espelho da volta é a AUSÊNCIA da chave,
      // nunca `?luz=assistida`. A URL desta casa descreve a vista, e uma
      // chave que só repete o default seria painel, não espelho.
      volta.searchParams.delete('luz');
      window.history.replaceState(null, '', `${volta.pathname}${volta.search}`);
      return;
    }
    const url = urlComMomento();
    // `alturas` é a linha do chão em 3D, mas a chave dela só diz de onde vêm
    // as alturas: quem a desfaz é tirar `ladrilhos`, abaixo
    for (const c of desvios) if (c.chave !== 'alturas') url.searchParams.delete(c.chave);
    // A LUZ (Onda 6, D2): o padrão é `assistida`,
    // então apagar a chave da URL a ressuscitaria na recarga. A volta
    // escreve `?luz=real` — a URL vira espelho do estado escolhido.
    if (desvios.some((c) => c.chave === 'luz')) url.searchParams.set('luz', 'real');
    // A LENTE: idem — sem `?lente=` quem manda é a lente do tier, e a volta
    // ao real a desliga; sem `?lente=nenhuma` a recarga a ligaria de novo.
    if (desvios.some((c) => c.chave === 'lente')) url.searchParams.set('lente', 'nenhuma');
    // OS LADRILHOS: idem no cinema, que os liga pelo preset — a volta escreve
    // `?ladrilhos=0`; nos outros desligado é o preset e a chave sai. A mesma
    // regra de `trocarLadrilhos(false)`, que o ramo abaixo aplica ao vivo.
    // A NUVEM COM VOLUME E O AR TABELADO: a mesma regra (`?nuvens=planas`,
    // `?ar=padrao` no cinema). `arFalhou` é a linha do ar pedido que não
    // pôde ser montado: a chave que o pede é `ar`, e é ela que se escreve.
    const desligadas: [chave: string, sai: boolean, doPreset: boolean, liga: string, desliga: string][] = [
      ['ladrilhos', desvios.some((c) => c.chave === 'ladrilhos' || c.chave === 'alturas'), d.engine.preset.ladrilhos, '1', '0'],
      ['nuvens', desvios.some((c) => c.chave === 'nuvens'), d.engine.preset.nuvensComVolume, 'volume', 'planas'],
      ['ar', desvios.some((c) => c.chave === 'ar' || c.chave === 'arFalhou'), d.engine.preset.arTabelado, 'tabela', 'padrao'],
    ];
    for (const [chave, sai, doPreset, liga, desliga] of desligadas) {
      if (!sai) continue;
      const porta = portaDaEscolha(escolhaAMao(false, doPreset), liga, desliga);
      if (porta === null) url.searchParams.delete(chave);
      else url.searchParams.set(chave, porta);
    }
    if (desvios.some((c) => c.volta === 'recarregar')) {
      window.location.assign(url.toString());
      return;
    }
    for (const c of desvios) {
      if (c.chave === 'exp') {
        d.limparExposicaoManual();
        setExposicao(EXPOSICAO_PADRAO);
      } else if (c.chave === 'tone') {
        d.engine.setToneMapping(TOM_PADRAO);
        setTom(TOM_PADRAO);
      } else if (c.chave === 'lente') {
        d.definirLente('nenhuma');
        setLente('nenhuma');
      } else if (Object.hasOwn(SOLTAR_DO_DIRECTOR, c.chave)) {
        // os controles escolhidos à mão voltam ao preset — e sem este
        // ramo cairiam no `setLayerHidden` lá embaixo, que não os
        // conhece: o selo apagaria a linha da URL e a cena continuaria
        // com o valor forçado
        SOLTAR_DO_DIRECTOR[c.chave as ChaveForcada](d);
      } else if (c.chave === 'relevo') {
        d.definirRelevo('real');
      } else if (c.chave === 'ladrilhos' || c.chave === 'alturas') {
        // no menu as duas linhas são uma opção só: qualquer uma a desliga
        // (a chave da URL já foi escrita acima)
        d.definirLadrilhos(false);
      } else if (c.chave === 'nuvens') {
        d.definirNuvensComVolume(false);
      } else if (c.chave === 'ar' || c.chave === 'arFalhou') {
        d.definirArTabelado(false);
      } else if (CONTROLES_DO_LABORATORIO.some((l) => l.id === c.chave)) {
        d.forcarLaboratorio(c.chave as IdDoLaboratorio, null);
      } else if (c.chave === 'luz') {
        // volta ao 1/d² cru no próximo quadro (D2 — volta 'vivo'), e o
        // carimbo porque esta é a única linha sem espelho em React: sem
        // ele o selo ficava dizendo ASSISTIDO sobre uma cena já real
        d.definirLuz('real');
        redesenhar();
      } else {
        soltarDoCeuDaChegada(c.chave);
        d.setLayerHidden(c.chave, false);
        setEscondidas((prev) => {
          const s = new Set(prev);
          s.delete(c.chave);
          return s;
        });
      }
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  };

  /**
   * O INTERRUPTOR DA LUZ DO FILME `luz` (20/12) — o selo junto dos
   * controles troca SÓ a política de luz, nos dois sentidos, e por isso
   * não passa por `voltarAoBrilhoReal`: aquela é a restauração geral do
   * Atlas, e no filme ela desligaria lente, ladrilhos e nuvens e nunca
   * voltaria, porque a lente do roteiro conta como desvio desfazível.
   * A URL espelha só a chave `luz` (real escreve, assistida apaga), sem
   * `urlComMomento`: o instante e as outras portas são do filme.
   */
  const alternarLuzDoFilme = () => {
    const d = directorRef.current;
    if (!d) return;
    const real = d.selo.luz !== 'real';
    d.definirLuz(real ? 'real' : 'assistida');
    redesenhar();
    const url = new URL(window.location.href);
    if (real) url.searchParams.set('luz', 'real');
    else url.searchParams.delete('luz');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };

  /**
   * O tamanho do texto do HUD. Muda ao vivo (o `--ui` é lido pelo CSS a
   * cada pintura) e conta como troca de ENQUADRAMENTO para o Atlas: o
   * HUD cresceu, o retângulo útil encolheu, a câmera recua.
   */
  const trocarEscalaUi = (v: number) => {
    setEscalaUi(v);
    directorRef.current?.escalaDaUiMudou();
    window.history.replaceState(
      null,
      '',
      comParam('ui', v === ESCALA_PADRAO ? null : String(v))
    );
  };

  /**
   * A ESCOLHA DO FILME VAI AO ENDEREÇO (capa, "Mais" e Atlas): o gesto de
   * escolher escreve `?filme=`, e SÓ quando o filme não é o padrão — a URL
   * espelha a escolha, nunca o padrão, e voltar ao galáctico apaga a chave.
   * O resto da query fica como está (`comParam`).
   */
  const espelharFilme = () => {
    const escolhido = directorRef.current?.filmeEscolhido;
    if (escolhido === undefined) return;
    window.history.replaceState(
      null,
      '',
      comParam('filme', escolhido === FILME_PADRAO ? null : escolhido)
    );
  };

  const alternarCamada = (flag: string, ligar: boolean) => {
    const camada = CAMADAS.find((c) => c.flag === flag);
    if (!camada) return;
    soltarDoCeuDaChegada(flag);
    directorRef.current?.setLayerHidden(flag, !ligar);
    setEscondidas((prev) => {
      const s = new Set(prev);
      if (ligar) s.delete(flag);
      else s.add(flag);
      return s;
    });
    window.history.replaceState(null, '', comParam(flag, ligar ? null : '1'));
  };

  /**
   * ONDE O VISITANTE ESTÁ, no que `urlComMomento` deixa de fora (12.2): no
   * voo livre `pos`/`look` (unidade da cena, precisão cheia, o formato que
   * o boot lê); nos primeiros 0,5 s do filme `play=1` (tocando) ou `t=0`
   * (pausado). `fov` fica de fora de propósito: o selo o declararia como
   * lente forçada que o visitante não pediu.
   */
  const escreverALocalizacao = (url: URL, d: Director) => {
    if (phase === 'free') {
      const camera = d.engine.camera;
      const p = camera.position;
      const dir = camera.getWorldDirection(p.clone());
      url.searchParams.set('pos', `${p.x},${p.y},${p.z}`);
      url.searchParams.set('look', `${p.x + dir.x},${p.y + dir.y},${p.z + dir.z}`);
    } else if (phase === 'journey' && d.currentTime <= 0.5) {
      if (d.pausado) url.searchParams.set('t', '0');
      else url.searchParams.set('play', '1');
    }
  };

  /**
   * A CHEGADA AINDA NA DATA DA FOTO reabre pela porta da entrada com a
   * câmera do visitante (`d`/`cam`), quieta e de céu limpo como estava;
   * `null` fora dela.
   */
  const pelaPortaDaEntrada = (url: URL, d: Director): URL | null => {
    const { jd, aoVivo, sentido } = d.tempo;
    const naFoto = !aoVivo && sentido === 0 && Math.abs(jd - ENTRADA_NA_TERRA.jd) < 1e-5;
    if (!naChegada || !naFoto || d.verDaEscada !== ENTRADA_NA_TERRA.portas.ver) return null;
    const daEntrada = enderecoDaEntrada(url);
    for (const porta of ['d', 'cam']) {
      const valor = url.searchParams.get(porta);
      if (valor !== null) daEntrada.searchParams.set(porta, valor);
    }
    return daEntrada;
  };

  /**
   * O ENDEREÇO DO F5 E DO VOLTAR (`useHistorico`): o lugar exato onde o
   * visitante está, para reabrir igual. O "copiar link" é `urlParaCopiar`.
   */
  const urlDoLugar = () => {
    const url = urlComMomento();
    const d = directorRef.current;
    if (!d || phase === 'loading') return url;
    if (d.lenteDaEntradaEmUso) url.searchParams.delete('lente');
    if (phase !== 'atlas') {
      escreverALocalizacao(url, d);
      // na capa a data é a que o último filme deixou: com ela o Atlas
      // reabriria ali, e não ao vivo. Só fica a que o endereço já trazia
      if (phase === 'intro') {
        const pedida = new URLSearchParams(window.location.search).get('jd');
        if (pedida === null) url.searchParams.delete('jd');
        else url.searchParams.set('jd', pedida);
      }
      return url;
    }
    const daEntrada = pelaPortaDaEntrada(url, d);
    if (daEntrada) return daEntrada;
    // AO VIVO não é uma data: sem `jd` o Atlas reabre ao vivo. Com um filme
    // guardado (`t`) ele reabriria na época, então ali a data fica
    if (d.tempo.aoVivo && !url.searchParams.has('t')) url.searchParams.delete('jd');
    return url;
  };

  /**
   * O LINK COPIADO: `urlComMomento`, e na chegada a porta da entrada, que é
   * a única que reabre sem linhas nem nomes. Quem ligou uma dessas camadas
   * leva o lugar explícito: a porta a esconderia de novo. A lente da entrada
   * não vai junto (a pose do nível de quem abre diz a dela).
   */
  const urlParaCopiar = () => {
    const url = urlComMomento();
    const d = directorRef.current;
    if (!d || !ENTRADA_NA_TERRA.camadasQuietas.every((f) => escondidas.has(f))) return url;
    const daEntrada = pelaPortaDaEntrada(url, d);
    if (daEntrada && d.lenteDaEntradaEmUso) daEntrada.searchParams.delete('lente');
    return daEntrada ?? url;
  };

  /**
   * O ENDEREÇO DO "TENTAR NOVAMENTE" (auditoria rodada 3, M11): irmã de
   * `urlComMomento`, com o lugar (`escreverALocalizacao`).
   *
   * O lugar vai com a marca `recomeco=1` (1b.3): só com ela o boot o tira
   * do endereço na chegada. A página que já nasceu de um recomeço com
   * lugar volta ao começo: o mesmo lugar cairia de novo, em laço.
   */
  const urlDoRecomeco = () => {
    const url = urlComMomento();
    const d = directorRef.current;
    if (!d || phase === 'loading') return url;
    // a lente que a entrada pôs vai no link, não no recomeço: no degrau de
    // baixo ela viraria escolha do visitante (a pose de lá diz a dela)
    if (d.lenteDaEntradaEmUso) url.searchParams.delete('lente');
    // na chegada não modificada o recomeço é a ENTRADA de novo (a pose do
    // nível de baixo), não o lugar a 408 km que o espelho escreveu
    if (naChegada) return enderecoDaEntrada(url);
    if (phase === 'free') {
      if (chegadaDaVisita().comLugarDoRecomeco) return url;
      url.searchParams.set('recomeco', '1');
    }
    escreverALocalizacao(url, d);
    return url;
  };

  return {
    tom,
    // a escolhida; sem escolha, a que a entrada na Terra pôs (o painel marca a
    // lente que a cena desenha); sem as duas, `null` = a do tier
    lente: lente ?? quality.lenteDaEntrada,
    desenhoDasEstrelas,
    forcaDaLente,
    sujeiraDaLente,
    exposicao,
    escondidas,
    escalaUi,
    setEscondidas,
    urlParaCopiar,
    urlDoLugar,
    urlDoRecomeco,
    changeQuality,
    trocarAmostras,
    trocarNebulosa,
    trocarEscala,
    trocarGas,
    trocarTerra,
    trocarRelevo,
    trocarLadrilhos,
    trocarNuvensComVolume,
    trocarArTabelado,
    trocarParticulas,
    trocarGalaxia,
    trocarLaboratorio,
    zerarLaboratorio,
    trocarPoeira,
    trocarTom,
    trocarLente,
    trocarDesenhoDasEstrelas,
    trocarForcaDaLente,
    trocarSujeiraDaLente,
    trocarExposicao,
    voltarAoBrilhoReal,
    alternarLuzDoFilme,
    trocarEscalaUi,
    rotulos3d,
    trocarRotulos3d,
    toqueNovo,
    trocarToqueNovo,
    grao,
    trocarGrao,
    alternarCamada,
    espelharFilme,
  };
}
