// ============================================================
// OS HELPERS DO CARREGAMENTO — as construções do init que RETORNAM
// objetos. Moravam no director.ts (onda da arquitetura, Parte 1, corte
// 5); a semântica é a mesma, linha a linha. O SHELL do init fica na
// fachada: a ordem das etapas, os `stage()`, a disciplina do
// dispose-durante-carga (HMR) e os literais `expoM0: EXPO_M0` /
// `sigmaPx: SIGMA_PX` que os testes pinam POR TEXTO lá.
// ============================================================
import * as THREE from 'three';
import { Galaxy } from '../world/galaxy';
import { assarCarga } from '../world/cadeiaDaCarga';
import type {
  CargaAssada,
  EtapaDaCadeia,
} from '../world/cadeiaDaCarga';
import type {
  ErroDaCarga,
  PedidoDaCarga,
  RespostaDaCarga,
} from '../world/cargaEmWorker';
import { DUST_MAP_SIZE } from '../cartography/dustMap';
import type { GalacticAssets } from '../cartography/galacticAssets';
import { TerraResolvida } from '../world/corpos/terra';
import { LuaResolvida } from '../world/corpos/lua';
import type { OpcoesDeTextura } from '../world/corpos/texturas';
import type { PortaDosLadrilhosDaLua } from '../world/corpos/ladrilhosDaLua';
import { ROCHOSOS, RochosoResolvido } from '../world/corpos/rochoso';
import { GIGANTES, GiganteResolvido } from '../world/corpos/gigante';
import type { AtorDoPalco, PostoNoPalco } from './palco';
import type { CaminhoDaGalaxia, QualityLevel } from '../core/engine';
import { PRESETS } from '../core/engine';
import { CamadaWebgpu, webgpuFalhouNestaPagina } from '../world/galaxiaWebgpu/camadaWebgpu';
import { ORCAMENTO_DA_GALAXIA } from '../world/laboratorioDaGalaxia';

/**
 * O POSTO de um corpo no palco — os quatro traços que o distinguem no
 * laço e as digitais do quadro anterior. O contrato mora em
 * `director/palco.ts`, ao lado do laço que os consome; aqui só se
 * MONTA. `CorpoNoPalco` continua sendo o nome do tipo para quem só
 * precisa do par `{ corpo }` (a escada).
 */
export type CorpoNoPalco<T extends AtorDoPalco> = PostoNoPalco<T>;

function corpoNoPalco<T extends AtorDoPalco>(
  corpo: T,
  id: string,
  tracos: {
    temPonto: boolean;
    temRetrato: boolean;
    rotuloDeLua: boolean;
  },
  pinos: () => ReadonlyMap<string, THREE.Vector3>
): PostoNoPalco<T> {
  return {
    corpo,
    id,
    // o pino é do FILME EM CARTAZ, lido a cada quadro: o filme pode
    // trocar depois da montagem (`Director.escolherFilme`)
    get pinoNoFilme() {
      return pinos().get(id) ?? null;
    },
    temPonto: tracos.temPonto,
    temRetrato: tracos.temRetrato,
    rotuloDeLua: tracos.rotuloDeLua,
    emQuadroAntes: false,
    carregavaAntes: false,
    carregando: false,
    friaNoGate: false,
    aCaminho: false,
    subindo: false,
    passos: 0,
    faltam: 0,
  };
}

/** a semente da galáxia — um número, um dono (README: mulberry32) */
const SEMENTE_DA_GALAXIA = 20260730;

/**
 * A CARGA PESADA FORA DA THREAD (Ajustes B do NORTE): a cadeia inteira
 * — bake da poeira, campo acoplado e população — roda num Worker, para
 * os ~1,6 s dos dois mapas mais os ~3,3 s da população não congelarem o
 * carregamento. É o "conserto DEFINITIVO" que o stage() do director
 * prometia, agora pelas três etapas e não só pela última.
 *
 * O contrato de igualdade é bit a bit POR CONSTRUÇÃO: os dois lados
 * chamam a MESMA `assarCarga`, com a mesma entrada e o `search` da
 * página (os knobs `?tune`/`warpamp` valem lá dentro — ver
 * cargaEmWorker). O resultado volta por TRANSFERÊNCIA (os 122,7 MiB do
 * cinema e os dois RGBA de 1 MiB mudam de dono, não de lugar).
 *
 * Os catálogos vão por CÓPIA (~9,7 MiB de Float32): é o que mantém o
 * fallback inline sempre possível — worker que não sobe (file://, CSP
 * de embed) ou que morre no meio degrada para a conta na thread,
 * honesta e mais lenta — e o que deixa o palco (nuvens observadas,
 * forjas, nuvens-semente) com os MESMOS arrays intactos depois.
 *
 * O ABORTO (auditoria R3, M8): placa perdida, troca de tier cancelada e
 * desmontagem ENCERRAM o worker em vez de deixá-lo assar até o fim (três
 * cliques seguidos eram três assados vivos de 122,7 MiB). Abortada, a
 * carga rejeita com `AbortError` e nunca cai na reserva da thread.
 */
function assarCargaEmWorker(
  pedido: PedidoDaCarga,
  aoAvancar: (etapa: EtapaDaCadeia) => void,
  sinal?: AbortSignal
): Promise<CargaAssada> {
  const abortada = () => new DOMException('a carga foi abortada', 'AbortError');
  return new Promise((resolve, reject) => {
    if (sinal?.aborted) {
      reject(abortada());
      return;
    }
    let worker: Worker | null = null;
    const aoAbortar = () => {
      worker?.terminate();
      reject(abortada());
    };
    sinal?.addEventListener('abort', aoAbortar, { once: true });
    const soltar = () => sinal?.removeEventListener('abort', aoAbortar);
    // sem worker a thread congela como sempre congelou; o fôlego do
    // `setTimeout(0)` entre etapas é o mesmo que o `stage()` dá, para o
    // rótulo pintar antes do bloqueio seguinte — e é nele que o aborto
    // é conferido
    const inline = () => {
      worker = null;
      assarCarga(pedido, async (etapa) => {
        aoAvancar(etapa);
        await new Promise<void>((r) => setTimeout(r, 0));
        if (sinal?.aborted) throw abortada();
      })
        .then(resolve, reject)
        .finally(soltar);
    };
    try {
      worker = new Worker(
        new URL('../world/cargaEmWorker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      inline();
      return;
    }
    const w = worker;
    // a MESMA reserva para o worker que morre e para o que devolve erro;
    // depois do aborto, nenhuma das duas
    const reserva = () => {
      w.terminate();
      if (!sinal?.aborted) inline();
    };
    w.onmessage = (e: MessageEvent<RespostaDaCarga | ErroDaCarga>) => {
      if (sinal?.aborted) return;
      if ('etapa' in e.data) {
        aoAvancar(e.data.etapa);
        return;
      }
      if ('erro' in e.data) {
        console.warn('[carga] o worker falhou — segue na thread.', e.data.erro);
        reserva();
        return;
      }
      w.terminate();
      soltar();
      resolve(e.data);
    };
    w.onerror = reserva;
    w.postMessage(pedido);
  });
}

/**
 * Os dois mapas cartográficos viram textura AQUI, e não dentro dos
 * bakes: os bakes são CPU pura para poderem rodar no worker, e quem tem
 * GPU é a thread. Os dois copiavam o MESMO bloco de sete linhas —
 * mipmaps inclusive, sem os quais a minificação do mapa (vistas
 * afastadas e a LUT da faixa) cintila; o custo é 1/3 de memória extra,
 * uma vez.
 */
function texturaDoMapa(pixels: Uint8Array): THREE.DataTexture {
  const textura = new THREE.DataTexture(
    pixels,
    DUST_MAP_SIZE,
    DUST_MAP_SIZE,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.generateMipmaps = true;
  textura.wrapS = THREE.ClampToEdgeWrapping;
  textura.wrapT = THREE.ClampToEdgeWrapping;
  textura.needsUpdate = true;
  return textura;
}

/** o que a carga entrega ao init: a galáxia, os dois mapas e as coberturas */
export interface CargaDoMundo {
  galaxy: Galaxy;
  dustMapTexture: THREE.DataTexture;
  structureMapTexture: THREE.DataTexture;
  coberturaDaPoeira: number;
  coberturaDeGas: number;
  coberturaDeJovens: number;
}

/**
 * DESCARTA uma carga que não vai virar mundo — o `dispose()` dos três
 * objetos de GPU que ela criou. Dois caminhos precisam dele e por isso
 * ele tem nome: o `dispose()` do Director caindo dentro do `await` do
 * init, e a troca de tier CANCELADA (o visitante clicou noutro tier
 * enquanto o mundo assava). Quem esquecer um deles deixa 122,7 MiB de
 * partículas e dois RGBA na placa sem dono.
 */
export function descartarCarga(carga: CargaDoMundo) {
  carga.galaxy.dispose();
  carga.dustMapTexture.dispose();
  carga.structureMapTexture.dispose();
}

/**
 * A CARGA do init E da troca de tier viva (Ajustes C): os dois mapas
 * assados e a população por tier (cinema semeia 4,02 M, performance
 * 1,1 M). `catalogos` já chega decidido pelo `?cart` da página: o knob
 * que decide alocação lê-se ANTES de quem aloca — e é a MESMA regra que
 * faz o `tier` ser parâmetro daqui em vez de leitura do engine lá
 * dentro: quem troca de tier ao vivo pede o mundo NOVO por este mesmo
 * caminho, com o mundo velho ainda desenhando, e a única diferença
 * entre os dois é o número que entra aqui.
 */
export async function montarCarga(opts: {
  catalogos: GalacticAssets | null;
  tier: QualityLevel;
  /** a galáxia escolhida à mão (`?galaxia=`, Ajustes); `null` = a do preset */
  galaxia: CaminhoDaGalaxia | null;
  /** os sorteios do motor WebGPU escolhidos à mão (laboratório, `?sorteios=`); `null` = os do tier */
  sorteios: number | null;
  /** a camada WebGPU é querida já (`camadaWebgpuQuerida`); senão ela só
   *  nasce quando passar a ser (`seguirCamadaWebgpu`) */
  camadaQuerida: boolean;
  aoAvancar: (etapa: EtapaDaCadeia) => void;
  /** encerra TODOS os workers que saem daqui, inclusive os que a galáxia
   *  pede depois (`pedirWebgpu`): vale enquanto o mundo assado viver */
  sinal?: AbortSignal;
}): Promise<CargaDoMundo> {
  const { catalogos, tier, aoAvancar, sinal } = opts;
  // A CADEIA (12/11/2026): WebGPU → partículas no WebGL → clássica. O
  // primeiro degrau é o pedido; um WebGPU que já falhou nesta página não
  // é tentado de novo (a camada cai sozinha para o WebGL, `Galaxy`) — até
  // o visitante pedir o WebGPU outra vez (`Director.forcarGalaxia`).
  const pedidoDoCaminho = opts.galaxia ?? PRESETS[tier].galaxia;
  const caminho: CaminhoDaGalaxia =
    pedidoDoCaminho === 'webgpu' && webgpuFalhouNestaPagina() ? 'particulas' : pedidoDoCaminho;
  const orcamento = ORCAMENTO_DA_GALAXIA[tier];
  const sorteios = caminho === 'webgpu' ? (opts.sorteios ?? orcamento.sorteios) : 1;
  const pedido = {
    seed: SEMENTE_DA_GALAXIA,
    catalogos,
    populationScale: tier === 'performance' ? 0.28 : 1,
    soParticulas: caminho !== 'classica',
    search: window.location.search,
  };
  // A ORDEM DA CARGA (13/11/2026). A carga principal, os sorteios extras
  // do motor WebGPU (cada um no seu trabalhador, já no formato do motor) e
  // a camada WebGPU (dispositivo, shaders, sonda da ponte) começam JUNTOS.
  // Até aqui camada e sorteio vinham em fila depois da carga: ~11 s até a
  // imagem completa em cinema, contra ~5 da clássica. Medido neste M1: o
  // extra em paralelo atrasa a principal em ~0,5–1 s (dois trabalhadores
  // em quatro núcleos rápidos); depois dela, em fila, a vista de fora
  // passava de 12 s. Os sorteios entram no motor na ordem.
  // a camada querida já: a principal vem também empacotada para o motor
  // (no trabalhador; na thread eram ~0,7 s de quadro parado, 02/12/2026)
  const camadaJa = caminho === 'webgpu' && opts.camadaQuerida;
  // O PRIMEIRO `requestAdapter` da página para a tela por ~0,45 s, sozinho (27/12,
  // medido etapa por etapa; o resto do nascimento não aparece). A camada que
  // nasce depois o faria no meio da primeira viagem para longe: ele sai agora,
  // sob a cortina, e o adaptador é largado.
  if (caminho === 'webgpu' && !camadaJa) {
    void navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => {});
  }
  const principal = assarCargaEmWorker(
    { ...pedido, nuvens: pedido.soParticulas, paraOMotor: camadaJa ? 'principal' : undefined },
    aoAvancar,
    sinal
  );
  // A CAMADA SÓ QUANDO QUERIDA (19/11/2026, `camadaWebgpuQuerida`): a carga
  // em que ela não é querida não a cria nem assa os sorteios extras. Quando
  // passa a ser, a galáxia a pede por aqui de novo — a principal assada outra vez com a mesma semente (a galáxia
  // não guarda as partículas depois de subi-las), a mesma imagem.
  const pedirCamada = (prima: Promise<CargaAssada>) => {
    const extras = Array.from({ length: sorteios - 1 }, (_, i) =>
      assarCargaEmWorker(
        { ...pedido, seed: SEMENTE_DA_GALAXIA + (i + 1) * 7919, paraOMotor: 'extra', soOMotor: true },
        () => {},
        sinal
      ).then((c) => c.pacote!)
    );
    // a camada que cai antes da fila dos sorteios não os espera: o aborto
    // deles não pode virar rejeição sem dono
    for (const extra of extras) extra.catch(() => {});
    return CamadaWebgpu.criar(prima, sorteios, (s) => extras[s - 1]);
  };
  // abortado, o mundo morreu: a galáxia que ainda pede a camada não abre
  // forno (nem dispositivo) nenhum
  const pedirWebgpu =
    caminho === 'webgpu'
      ? () =>
          webgpuFalhouNestaPagina() || sinal?.aborted
            ? null
            : pedirCamada(
                assarCargaEmWorker(
                  { ...pedido, nuvens: true, paraOMotor: 'principal', soOMotor: true },
                  () => {},
                  sinal
                )
              )
      : null;
  const camada = camadaJa ? pedirCamada(principal) : null;
  const assar = async (soParticulas: boolean, pronta?: Promise<CargaAssada>) => {
    const carga = await (pronta ?? assarCargaEmWorker({ ...pedido, soParticulas }, aoAvancar, sinal));
    const dustMapTexture = texturaDoMapa(carga.poeira);
    const structureMapTexture = texturaDoMapa(carga.estrutura);
    try {
      const galaxy = new Galaxy(carga, dustMapTexture, structureMapTexture, {
        soParticulas,
        tetoLodMilhoes: orcamento.tetoLodMilhoes,
        pedirWebgpu: soParticulas ? pedirWebgpu : null,
      });
      return { carga, galaxy, dustMapTexture, structureMapTexture };
    } catch (e) {
      dustMapTexture.dispose();
      structureMapTexture.dispose();
      throw e;
    }
  };
  // o último degrau: se as partículas não montam, a clássica — e só ela
  const montado = await (
    pedido.soParticulas
      ? assar(true, principal).catch((e: unknown) => {
          // o aborto não é falha das partículas: não abre outra carga
          if (e instanceof DOMException && e.name === 'AbortError') throw e;
          console.warn('[galáxia] as partículas não montaram — segue a clássica.', e);
          return assar(false);
        })
      : assar(false, principal)
  ).catch((e: unknown) => {
    // nenhuma galáxia montou: a camada WebGPU em voo fica sem dono, e é
    // descartada quando chegar (ela segura o dispositivo e os buffers)
    void camada?.pronta.then((c) => c?.dispose(), () => {});
    throw e;
  });
  const { carga, galaxy, dustMapTexture, structureMapTexture } = montado;
  // O MOTOR WEBGPU: mais sorteios do MESMO modelo (outra semente cada um)
  if (camada) galaxy.ligarWebgpu(camada);
  return {
    galaxy,
    dustMapTexture,
    structureMapTexture,
    coberturaDaPoeira: carga.coberturaDaPoeira,
    coberturaDeGas: carga.coberturaDeGas,
    coberturaDeJovens: carga.coberturaDeJovens,
  };
}

/**
 * OS CORPOS DO PALCO (Onda 6): construtores baratos, sem geometria e
 * sem um byte de textura — a carga é preguiçosa por contrato (as
 * vistas oficiais não fazem fetch).
 *
 * O TETO DE TEXTURA congela aqui (é do aparelho, não muda). O TIER não:
 * ele entra como FUNÇÃO e é lido no instante da carga (Ajustes C). Até
 * 2026-08-20 congelava junto, e a troca de tier viva não alcançava
 * corpo nenhum; reconstruí-los para alcançar tirava o globo da tela por
 * ~2 s (o tempo da textura nova) — o véu que a letra C proíbe. Desde o
 * item 59 (31/08) a função é lida TAMBÉM por quem já carregou: o
 * double-buffer de `TexturasDoCorpo` compara o tier dos pixels que estão
 * na tela com o do seletor e troca o ponteiro quando o lote novo chega,
 * sem véu — inclusive quando quem acabou de trocar o tier foi o Auto do
 * seletor (o antigo auto-quality do engine morreu na letra D).
 */
export function montarCorposDoPalco(opts: {
  tier: () => QualityLevel;
  maxTextureSize: number | undefined;
  base: string;
  /** o sinal da SESSÃO (o do Director): corta os pedidos partilhados
   *  dos corpos (manifest, perfil do anel) na desistência e no dispose */
  sinal: AbortSignal;
  /** os pinos do filme em cartaz (`Filme.pinos`), pelo id do corpo */
  pinos: () => ReadonlyMap<string, THREE.Vector3>;
  /** o que a Lua precisa para o terreno medido (`ladrilhosDaLua.ts`) */
  ladrilhosDaLua?: PortaDosLadrilhosDaLua;
  /** o prazo do filme por corpo (`prazoDoRoteiro`) */
  prazo: NonNullable<OpcoesDeTextura['prazo']>;
}) {
  const { tier, maxTextureSize, base, sinal, pinos, ladrilhosDaLua, prazo } = opts;
  // OS PINOS SÃO DO FILME (E1 da viagem solar): no galáctico, a TERRA e
  // a LUA no instante das 16:00 (`TERRA_PC`/`LUA_PC`, journey.ts) — sem
  // eles a coda mira um globo a 1,7 milhão de km. A Lua
  // é a única do quarteto COM ponto fotométrico (item 108, 30/08) e SEM
  // retrato congelado — sem efeméride ela simplesmente não existe, e é
  // isso que o fallback frio precisa saber para não segurar a captura
  // para sempre. O par (temPonto true, temRetrato false) é também o que
  // manda o `palco.ts` publicar o centro DELA na camada de pontos.
  const terra = corpoNoPalco(new TerraResolvida({ tier, maxTextureSize, base, sinal, prazo }), 'earth', {
    temPonto: true,
    temRetrato: true,
    rotuloDeLua: false,
  }, pinos);
  const lua = corpoNoPalco(new LuaResolvida({ tier, maxTextureSize, base, sinal, prazo, ladrilhos: ladrilhosDaLua }), 'moon', {
    temPonto: true,
    temRetrato: false,
    rotuloDeLua: true,
  }, pinos);
  const rochosos = ROCHOSOS.map((config) => {
    const corpo = new RochosoResolvido({ config, tier, maxTextureSize, base, sinal, prazo });
    return corpoNoPalco(corpo, corpo.id, {
      // planeta cai no retrato e tem ponto; lua rochosa (Fobos, Io…)
      // não tem nem um nem outro, e é ela que ganha rótulo próprio
      temPonto: corpo.planeta,
      temRetrato: corpo.planeta,
      rotuloDeLua: !corpo.planeta,
    }, pinos);
  });
  const gigantes = GIGANTES.map(({ id }) =>
    corpoNoPalco(new GiganteResolvido({ id, tier, maxTextureSize, base, sinal, prazo }), id, {
      temPonto: true,
      temRetrato: true,
      rotuloDeLua: false,
    }, pinos)
  );
  // A LISTA ÚNICA do tick, na ORDEM de sempre — Terra, Lua, rochosos,
  // gigantes. Os mesmos objetos das listas acima: uma lista, duas
  // leituras (o laço do palco lê todas; a escada lê rochosos/gigantes).
  const noPalco: PostoNoPalco[] = [terra, lua, ...rochosos, ...gigantes];
  return { terra, lua, rochosos, gigantes, noPalco };
}

/**
 * A CENA DESCARTÁVEL do aquecimento de shaders. Os quads de pós
 * (nebulosa, BH) não estão na cena real — entram por aqui. A chave de
 * programa inclui a PRESENÇA do atributo normal (vertexNormals): o
 * quad da nebulosa é PlaneGeometry (tem normal), o FullScreenQuad do
 * BH é um triângulo só com position+uv — cada material compila contra
 * a geometria que vai usá-lo. Devolve a cena e o que o shell precisa
 * DESCARTAR no finally (o try/finally e o `this.warmup` que o dispose
 * espera ficam na fachada — são disciplina do teardown dela).
 */
export function montarCenaDeAquecimento(materiais: {
  comNormal: readonly THREE.Material[];
  semNormal: readonly THREE.Material[];
}) {
  const warm = new THREE.Scene();
  const warmGeo = new THREE.PlaneGeometry(2, 2);
  const warmGeoBH = new THREE.PlaneGeometry(2, 2);
  warmGeoBH.deleteAttribute('normal');
  for (const m of materiais.comNormal) {
    warm.add(new THREE.Mesh(warmGeo, m));
  }
  for (const m of materiais.semNormal) {
    warm.add(new THREE.Mesh(warmGeoBH, m));
  }
  const warmRt = new THREE.WebGLRenderTarget(2, 2);
  const descartar = () => {
    warmRt.dispose();
    warmGeo.dispose();
    warmGeoBH.dispose();
  };
  return { warm, warmRt, descartar };
}
