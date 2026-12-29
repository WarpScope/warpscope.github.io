// Serve: chão — os três furos das quatro cópias antigas (canal solto, anel sem mapa, manifest repetido) não voltam
// ============================================================
// O PIPELINE ÚNICO DE TEXTURAS — os três furos que quatro cópias
// tinham, cada um com o seu oráculo e um fetch FALSO (nada de rede).
//
// Estes testes existem porque o defeito das quatro cópias não era o
// código repetido: era que cada cópia repetia o que era igual e
// divergia no que importava. O que se cobra aqui é a TRANSAÇÃO — se a
// carga não pode ser publicada inteira, nenhum texel fica residente — e
// o pedido ÚNICO do manifest.
// ============================================================
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  CANAL_HORIZONTE,
  CANAL_HORIZONTE2,
  CANAL_MAP,
  CANAL_NORMAL,
  CARENCIA_DA_DESCARGA_S,
  ESPERA_PELO_DESTINO_S,
  PRAZO_SEM_BYTES_S,
  RECARGAS_ATE_DESISTIR,
  ESPERA_DA_NOVA_TENTATIVA_S,
  LIMIAR_DA_IMAGEM_PX,
  MARGEM_DO_LIMIAR,
  MARGEM_DO_QUADRO_RAD,
  PISO_DA_TELA_PX,
  TexturasDoCorpo,
  VezDaImagem,
  alvoDePixels,
  novaTentativa,
  SUBIDA_ANTES_DA_VISTA_S,
  vezDoCarregador,
  buscarManifestUmaVez,
  carregarCanaisDoCorpo,
  descartarTextura,
  escolherVariante,
  diametroPedidoPelaTela,
  meioConeDaTela,
  tetoDoAparelho,
} from './texturas';
import type {
  CanalPedido,
  ManifestDeTexturas,
  OpcoesDeTextura,
  PrazoDoFilme,
  Seguradores,
} from './texturas';
import { filmeDe } from '../../cinematic/filme';
import { prazoDoRoteiro } from '../../director/preAquecimento';
import type { QualityLevel } from '../../core/engine';

const DATA_DIR = fileURLToPath(new URL('../../../../public/data/atlas/', import.meta.url));
const MANIFEST = JSON.parse(
  readFileSync(join(DATA_DIR, 'texturas.json'), 'utf8')
) as ManifestDeTexturas;

/** uma textura que CONTA o próprio descarte — o three dispara o evento
 *  'dispose' de dentro de `Texture.dispose()`, então a contagem é a do
 *  three e não uma imitação nossa. */
function texturaContada(descartadas: string[], nome: string): THREE.Texture {
  const t = new THREE.Texture();
  t.addEventListener('dispose', () => descartadas.push(nome));
  return t;
}

const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};

const nunca = () => false;

// ------------------------------------------------------------
// FURO (a): um canal que cai não pode abandonar os outros
// ------------------------------------------------------------

describe('furo (a): a carga é TRANSAÇÃO — cai um canal, não sobra nenhum', () => {
  const CINCO: readonly CanalPedido[] = [
    { canal: 'map', cor: true, repetirEmU: true },
    { canal: 'night', cor: true, repetirEmU: true },
    { canal: 'clouds', cor: true, repetirEmU: true },
    { canal: 'normal', cor: false, repetirEmU: true },
    { canal: 'roughness', cor: false, repetirEmU: true },
  ];

  /** o `night` cai; os outros quatro chegam — e o `night` cai DEPOIS,
   *  que é o caso em que o `Promise.all` antigo já tinha ido embora. */
  function opcoesComUmCanalQueCai(descartadas: string[]): OpcoesDeTextura {
    return {
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => MANIFEST,
      carregarTextura: async (url) => {
        if (url.includes('/night')) throw new Error('HTTP 500');
        await flush();
        return texturaContada(descartadas, url);
      },
    };
  }

  it('os quatro que chegaram são DESCARTADOS, não abandonados', async () => {
    const descartadas: string[] = [];
    await expect(
      carregarCanaisDoCorpo('earth', CINCO, opcoesComUmCanalQueCai(descartadas), 'cinema', nunca)
    ).rejects.toThrow();
    // 5 canais, 1 caiu: os 4 que baixaram têm de ter sido descartados.
    // Com `Promise.all` este número era ZERO — a espera terminava no
    // primeiro erro e os outros quatro terminavam para lugar nenhum.
    expect(descartadas).toHaveLength(4);
  });

  it('três tentativas não deixam 12 imagens penduradas', async () => {
    const descartadas: string[] = [];
    const opcoes = opcoesComUmCanalQueCai(descartadas);
    for (let i = 0; i < 3; i++) {
      await carregarCanaisDoCorpo('earth', CINCO, opcoes, 'cinema', nunca).catch(() => undefined);
    }
    expect(descartadas).toHaveLength(12);
  });

  it('canal SEM variante no manifest também descarta o lote', async () => {
    const descartadas: string[] = [];
    const comCanalInexistente: readonly CanalPedido[] = [
      CANAL_MAP,
      { canal: 'canal-que-nao-existe', cor: true, repetirEmU: true },
    ];
    await expect(
      carregarCanaisDoCorpo('mars', comCanalInexistente, {
        tier: () => 'cinema',
        maxTextureSize: 16384,
        base: '',
        buscarManifest: async () => MANIFEST,
        carregarTextura: async (url) => texturaContada(descartadas, url),
      }, 'cinema', nunca)
    ).rejects.toThrow(/sem variante/);
    expect(descartadas).toHaveLength(1);
  });

  it('cancelada no caminho: devolve null e descarta TUDO', async () => {
    const descartadas: string[] = [];
    const fora = await carregarCanaisDoCorpo(
      'earth',
      CINCO,
      {
        tier: () => 'cinema',
        maxTextureSize: 16384,
        base: '',
        buscarManifest: async () => MANIFEST,
        carregarTextura: async (url) => texturaContada(descartadas, url),
      },
      'cinema',
      () => true
    );
    expect(fora).toBeNull();
    expect(descartadas).toHaveLength(5);
  });
});

// ------------------------------------------------------------
// FURO (c): 33 pedidos do MESMO arquivo de 3,44 MiB
// ------------------------------------------------------------

describe('furo (c): o manifest desce UMA vez', () => {
  function opcoesQueContam() {
    const pedidos: string[] = [];
    const opcoes: OpcoesDeTextura = {
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async (url) => {
        pedidos.push(url);
        await flush();
        return MANIFEST;
      },
      carregarTextura: async () => new THREE.Texture(),
    };
    return { pedidos, opcoes };
  }

  it('treze corpos ao mesmo tempo, um pedido só', async () => {
    const { pedidos, opcoes } = opcoesQueContam();
    const corpos = [
      'earth', 'moon', 'mercury', 'venus', 'mars', 'jupiter',
      'saturn', 'uranus', 'neptune', 'io', 'europa', 'titan', 'phobos',
    ];
    await Promise.all(
      corpos.map((c) => carregarCanaisDoCorpo(c, [CANAL_MAP], opcoes, 'cinema', nunca))
    );
    expect(pedidos).toEqual(['data/atlas/texturas.json']);
  });

  // auditoria R3, B8: a desistência corta o manifest partilhado pelo sinal
  // da SESSÃO; o do lote é de um corpo só e não pode derrubá-lo
  it('o manifest leva o sinal da SESSÃO, não o do lote', async () => {
    const sessao = new AbortController();
    const lote = new AbortController();
    const sinais: (AbortSignal | undefined)[] = [];
    const opcoes: OpcoesDeTextura = {
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      sinal: sessao.signal,
      buscarManifest: async (_url, sinal) => {
        sinais.push(sinal);
        return MANIFEST;
      },
      carregarTextura: async () => new THREE.Texture(),
    };
    await carregarCanaisDoCorpo('mars', [CANAL_MAP], opcoes, 'cinema', nunca, lote.signal);
    expect(sinais).toHaveLength(1);
    expect(sinais[0]).toBe(sessao.signal);
  });

  it('e nas cargas seguintes também — a promessa fica em cache', async () => {
    const { pedidos, opcoes } = opcoesQueContam();
    await carregarCanaisDoCorpo('mars', [CANAL_MAP], opcoes, 'cinema', nunca);
    await carregarCanaisDoCorpo('venus', [CANAL_MAP], opcoes, 'cinema', nunca);
    expect(pedidos).toHaveLength(1);
  });

  it('cada buscador tem o SEU cache — dois testes nunca se leem', async () => {
    const a = opcoesQueContam();
    const b = opcoesQueContam();
    await carregarCanaisDoCorpo('mars', [CANAL_MAP], a.opcoes, 'cinema', nunca);
    await carregarCanaisDoCorpo('mars', [CANAL_MAP], b.opcoes, 'cinema', nunca);
    expect(a.pedidos).toHaveLength(1);
    expect(b.pedidos).toHaveLength(1);
  });

  it('manifest que FALHA não fica no cache — a recarga contada tem de tentar', async () => {
    const pedidos: string[] = [];
    let caindo = true;
    const buscar = async (url: string) => {
      pedidos.push(url);
      if (caindo) throw new Error('HTTP 500');
      return MANIFEST;
    };
    await expect(buscarManifestUmaVez(buscar, 'x.json')).rejects.toThrow();
    caindo = false;
    await expect(buscarManifestUmaVez(buscar, 'x.json')).resolves.toBe(MANIFEST);
    expect(pedidos).toHaveLength(2);
  });
});

// ------------------------------------------------------------
// O DOUBLE-BUFFER DA TROCA DE TIER (item 59)
// ------------------------------------------------------------

/**
 * A bancada da troca: o `carregarTextura` NÃO resolve sozinho — cada
 * pedido fica pendurado até `entregar()`. É o que deixa o teste olhar o
 * corpo COM um lote em voo, que é o instante inteiro do item 59: o
 * visitante trocou de qualidade e o globo tem de continuar na tela.
 */
function bancadaDaTroca(tierInicial: QualityLevel = 'alta', sinalDaSessao?: AbortSignal) {
  let tier = tierInicial;
  const pedidos: string[] = [];
  /** o `AbortSignal` de CADA pedido, na ordem — a régua da peça 3 */
  const sinais: (AbortSignal | undefined)[] = [];
  const descartadas: string[] = [];
  const publicados: string[][] = [];
  let pendentes: (() => void)[] = [];
  let caindo = false;
  const rede: OpcoesDeTextura = {
    tier: () => tier,
    maxTextureSize: 16384,
    base: '',
    sinal: sinalDaSessao,
    buscarManifest: async () => MANIFEST,
    carregarTextura: (url, sinal) =>
      new Promise((resolver, rejeitar) => {
        pedidos.push(url);
        sinais.push(sinal);
        pendentes.push(() =>
          caindo ? rejeitar(new Error('HTTP 500')) : resolver(texturaContada(descartadas, url))
        );
      }),
  };
  const soltas: number[] = [];
  const casa = new TexturasDoCorpo({
    corpo: 'earth',
    canais: [CANAL_MAP],
    rede,
    etiqueta: 'terra',
    oQueNaoNasce: 'o globo não nasce',
    publicar: (porCanal) => publicados.push([...porCanal.keys()]),
    soltar: () => soltas.push(publicados.length),
  });
  /** o relógio de PAREDE da bancada — quem testa a carência o anda */
  let relogio = 0;
  const tick = (seguram: Partial<Seguradores> = {}, avancarS = 0) => {
    relogio += avancarS;
    casa.aoTick({ tela: false, foco: false, filme: false, ...seguram }, relogio);
  };
  const entregar = async () => {
    await flush();
    const agora = pendentes;
    pendentes = [];
    for (const f of agora) f();
    await flush();
  };
  return {
    casa,
    pedidos,
    sinais,
    descartadas,
    publicados,
    soltas,
    /** os três seguradores, um de cada vez ou juntos */
    tick,
    /** o corpo frio ASSENTA no teto: o piso pousa, e a subida também */
    assentar: async (seguram: Partial<Seguradores>) => {
      tick(seguram);
      await entregar();
      tick(seguram);
      await entregar();
    },
    escolher: (t: QualityLevel) => {
      tier = t;
    },
    derrubarARede: (v: boolean) => {
      caindo = v;
    },
    /** deixa o manifest e os `then` andarem, SEM entregar imagem
     *  nenhuma — é assim que o teste fica com o lote em voo na mão */
    respirar: flush,
    /** entrega os lotes pendurados e roda os microtasks */
    entregar,
  };
}

/** a variante que o manifest REAL dá para o `map` da Terra num tier. */
const mapaDaTerraEm = (tier: QualityLevel) =>
  escolherVariante(MANIFEST.entradas, 'earth', 'map', alvoDePixels(tier, 'map', 16384))!.arquivo;
/** a do PISO — a primeira carga de todo corpo, em qualquer tier */
const PISO = escolherVariante(MANIFEST.entradas, 'earth', 'map', PISO_DA_TELA_PX)!.arquivo;

describe('o double-buffer por corpo: trocar de tier não tira o globo da tela', () => {
  it('carregado em alta, o pedido de cinema nasce em SEGUNDO PLANO', async () => {
    const b = bancadaDaTroca('alta');
    await b.assentar({ tela: true });
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.tierNaTela).toBe('alta');
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('alta')]);

    // o visitante escolhe Cinema: o tick seguinte PEDE, porque o
    // gatilho continua armado — o corpo está NA TELA, e é por isso que
    // ele precisa dos pixels certos
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('alta'), mapaDaTerraEm('cinema')]);

    // ---- COM O LOTE EM VOO: o globo continua na tela ----------------
    // é o critério inteiro do item 59. `pronta` é o que faz `emQuadro`
    // nos quatro corpos; se ele caísse aqui, a Terra viraria ponto.
    for (let i = 0; i < 5; i++) {
      b.tick({ tela: true });
      expect(b.casa.pronta, `tick ${i} sem globo`).toBe(true);
    }
    // e o ponteiro NÃO trocou: quem desenha ainda é o mapa de alta
    expect(b.publicados).toHaveLength(2);
    expect(b.casa.tierNaTela).toBe('alta');
    // a carga em voo se declara — o `captura` do Director espera por ela
    expect(b.casa.carregando).toBe(true);
    // e cinco ticks com o mesmo tier não abrem cinco pedidos
    expect(b.pedidos).toHaveLength(3);

    // ---- o lote chega: a troca é de UM passo ------------------------
    await b.entregar();
    expect(b.publicados).toHaveLength(3);
    expect(b.casa.tierNaTela).toBe('cinema');
    expect(b.casa.carregando).toBe(false);
    expect(b.casa.pronta).toBe(true);
    // e os texels velhos foram devolvidos — trocar de tier não pode
    // empilhar um mapa de 42,7 MiB por clique
    expect(b.descartadas).toEqual([PISO, mapaDaTerraEm('alta')]);
  });

  it('o caminho de volta também: cinema → performance', async () => {
    const b = bancadaDaTroca('cinema');
    await b.assentar({ tela: true });
    b.escolher('performance');
    b.tick({ tela: true });
    expect(b.casa.pronta).toBe(true);
    await b.entregar();
    expect(b.casa.tierNaTela).toBe('performance');
    // o mapa de performance da Terra É o do piso: descartado na subida,
    // desce de novo na volta
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('cinema'), mapaDaTerraEm('performance')]);
    expect(b.descartadas).toEqual([PISO, mapaDaTerraEm('cinema')]);
  });

  it('três tiers seguidos: só o ÚLTIMO vira pixel, o do meio é descartado', async () => {
    const b = bancadaDaTroca('alta');
    await b.assentar({ tela: true });
    // clique 1: cinema (fica em voo)
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    // clique 2: performance ANTES de o de cinema chegar
    b.escolher('performance');
    b.tick({ tela: true });
    await b.respirar();
    expect(b.pedidos).toHaveLength(4);
    // os dois chegam juntos; a GERAÇÃO é quem decide qual vale
    await b.entregar();
    expect(b.publicados).toHaveLength(3);
    expect(b.casa.tierNaTela).toBe('performance');
    // o lote de cinema não ficou pendurado: veio e foi descartado, com
    // o de alta que saiu da tela (e o piso, na subida)
    expect(b.descartadas.sort()).toEqual(
      [PISO, mapaDaTerraEm('alta'), mapaDaTerraEm('cinema')].sort()
    );
  });

  it('voltar ao tier que JÁ está na tela CANCELA, não abre pedido novo', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    b.escolher('alta'); // arrependeu-se antes de o lote chegar
    // e SEM gatilho: cancelar não toca a rede, então o corpo que saiu
    // da tela no meio do arrependimento também larga o lote em voo
    b.tick();
    // nada a buscar: o mapa de alta nunca saiu da tela
    expect(b.pedidos).toHaveLength(2);
    expect(b.casa.carregando).toBe(false);
    await b.entregar();
    // o lote de cinema chegou depois do arrependimento: descartado, e o
    // mapa de alta que está na tela continua sendo o mesmo objeto
    expect(b.casa.tierNaTela).toBe('alta');
    expect(b.publicados).toHaveLength(1);
    expect(b.descartadas).toEqual([mapaDaTerraEm('cinema')]);
  });

  it('o corpo descartado no meio da troca não deixa texel sem dono', async () => {
    const b = bancadaDaTroca('alta');
    await b.assentar({ tela: true });
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    b.casa.dispose(); // o Director morre com o lote no ar
    await b.entregar();
    // o que estava na tela E o que chegou depois: os dois devolvidos
    expect(b.descartadas.sort()).toEqual(
      [PISO, mapaDaTerraEm('alta'), mapaDaTerraEm('cinema')].sort()
    );
    expect(b.publicados).toHaveLength(2);
  });

  it('a troca que CAI deixa o globo no tier de antes, e desiste com aviso', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.derrubarARede(true);
    b.escolher('cinema');
    const avisos: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => avisos.push(m);
    try {
      // 1 carga + RECARGAS_ATE_DESISTIR recargas, como na primeira vez
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ tela: true });
        await b.entregar();
        // a cada queda o globo CONTINUA na tela, com os pixels de alta
        expect(b.casa.pronta).toBe(true);
        expect(b.casa.tierNaTela).toBe('alta');
      }
    } finally {
      console.warn = warn;
    }
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain('[terra]');
    expect(avisos[0]).toContain("segue no tier 'alta'");
    // e depois de desistir ele PARA de pedir — 60 pedidos por segundo
    // contra uma rede que já disse não três vezes é o defeito, não a cura
    const antes = b.pedidos.length;
    for (let i = 0; i < 5; i++) b.tick({ tela: true });
    expect(b.pedidos).toHaveLength(antes);
  });

  it('FORA DA TELA a troca não nasce; e nasce no tick em que o corpo VOLTA', async () => {
    const b = bancadaDaTroca('alta');
    // visitado: o gatilho armou e o lote de alta desceu (o piso e a subida)
    await b.assentar({ tela: true });
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('alta')]);

    // o visitante foi embora (gate desarmado, o Atlas focando outro
    // corpo) e mexe no seletor. É o estado dos 38 corpos do palco:
    // 'pronta' quer dizer "carregou alguma vez", não "está na tela" —
    // sem a condição do gatilho, cada clique re-baixava o lote de todos
    // eles (34,4 MiB de variante de cinema por leva, item 59/auditoria).
    b.escolher('cinema');
    for (let i = 0; i < 5; i++) b.tick();
    await b.respirar();
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('alta')]);
    expect(b.casa.carregando).toBe(false);
    expect(b.casa.tierNaTela).toBe('alta');

    // e ele VOLTA a ser olhado: o pedido nasce neste tick, pela mesma
    // comparação com `tierVivo` que já estava aqui — nada precisou
    // guardar o clique perdido
    b.tick({ tela: true });
    await b.respirar();
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('alta'), mapaDaTerraEm('cinema')]);
    await b.entregar();
    expect(b.casa.tierNaTela).toBe('cinema');
  });

  it('corpo PROCEDURAL (sem canais) nasce pronto e nenhuma troca o alcança', async () => {
    const pedidos: string[] = [];
    let soltou = 0;
    let tier: QualityLevel = 'alta';
    const casa = new TexturasDoCorpo({
      corpo: 'pallas',
      canais: [],
      rede: {
        tier: () => tier,
        base: '',
        buscarManifest: async (url) => {
          pedidos.push(url);
          return MANIFEST;
        },
        carregarTextura: async (url) => {
          pedidos.push(url);
          return new THREE.Texture();
        },
      },
      oQueNaoNasce: 'o corpo não nasce',
      publicar: () => undefined,
      soltar: () => soltou++,
    });
    const segura = { tela: true, foco: false, filme: false };
    casa.aoTick(segura, 0);
    expect(casa.pronta).toBe(true);
    tier = 'cinema';
    casa.aoTick(segura, 0);
    await flush();
    expect(pedidos).toEqual([]);
    // e NINGUÉM SEGURANDO por muito mais que a carência não o descarrega:
    // não há texel de arquivo para devolver, e voltar a 'fria' só faria
    // o corpo republicar a casca a cada ida e volta
    casa.aoTick({ tela: false, foco: false, filme: false }, 1000);
    expect(soltou).toBe(0);
    expect(casa.pronta).toBe(true);
  });
});

describe('"falhou" não é sentença: um segurador que sai e VOLTA ressuscita (item 225)', () => {
  it('a rede volta a ser tentada só na BORDA de um segurador que volta, nunca a cada tick', async () => {
    const b = bancadaDaTroca('cinema');
    b.derrubarARede(true);
    const avisos: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => avisos.push(m);
    try {
      // 1 carga + RECARGAS_ATE_DESISTIR recargas — a PRIMEIRA carga
      // nunca chega a 'pronta', então este é o ramo terminal de verdade
      // ("a troca que CAI", acima, nunca passa por 'falhou').
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ tela: true });
        await b.entregar();
      }
    } finally {
      console.warn = warn;
    }
    expect(b.casa.pronta).toBe(false);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain('[terra]');
    expect(avisos[0]).toContain('carga de textura falhou');

    // continua segurado, sem sair e voltar e com o relógio parado:
    // NENHUM pedido novo — martelar a rede a cada tick contra quem já
    // disse não três vezes é o defeito que a ressurreição não repete
    const antesDeSoltar = b.pedidos.length;
    for (let i = 0; i < 5; i++) b.tick({ tela: true });
    expect(b.pedidos).toHaveLength(antesDeSoltar);

    // o segurador SAI e VOLTA — é o evento que ressuscita
    b.tick();
    b.derrubarARede(false);
    b.tick({ tela: true });
    await b.respirar();
    expect(b.pedidos.length, 'a volta pediu de novo').toBe(antesDeSoltar + 1);
    await b.entregar();
    expect(b.casa.pronta).toBe(true);
  });

  it('SEGURADO SEM PARAR (a janela do filme): uma tentativa calada por espera, e a rede que volta traz o corpo', async () => {
    const b = bancadaDaTroca('cinema');
    b.derrubarARede(true);
    const avisos: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => avisos.push(m);
    try {
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ filme: true });
        await b.entregar();
      }
      const aoDesistir = b.pedidos.length;
      b.tick({ filme: true }); // o primeiro tick segurado marca a desistência
      b.tick({ filme: true }, ESPERA_DA_NOVA_TENTATIVA_S - 1);
      expect(b.pedidos, 'antes da espera, nada').toHaveLength(aoDesistir);
      // a espera venceu com a rede ainda fora: UMA tentativa, que cai...
      b.tick({ filme: true }, 1);
      await b.entregar();
      expect(b.pedidos).toHaveLength(aoDesistir + 1);
      // ...e não vira martelo: a seguinte espera a espera inteira de novo
      for (let i = 0; i < 5; i++) b.tick({ filme: true });
      expect(b.pedidos).toHaveLength(aoDesistir + 1);
      // a rede volta, o filme nunca soltou: a tentativa seguinte traz o corpo
      b.derrubarARede(false);
      b.tick({ filme: true }, ESPERA_DA_NOVA_TENTATIVA_S);
      await b.entregar();
    } finally {
      console.warn = warn;
    }
    expect(b.casa.pronta).toBe(true);
    expect(avisos, 'o aviso é um só, as tentativas espaçadas caem caladas').toHaveLength(1);
  });

  // auditoria R3, 1b.4: soltar no meio da tentativa deixava a sequência
  // velha viva, e a visita seguinte esperava 10 s ou mais, não 5
  it('soltar no MEIO de uma tentativa zera o relógio e as recargas, como soltar em "falhou"', async () => {
    const b = bancadaDaTroca('cinema');
    b.derrubarARede(true);
    const warn = console.warn;
    console.warn = () => {};
    try {
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ filme: true });
        await b.entregar();
      }
      b.tick({ filme: true }); // marca a desistência
      // passado o minuto, a tentativa sai e fica em voo...
      b.tick({ filme: true }, 61);
      await b.respirar();
      const naTentativa = b.pedidos.length;
      // ...e o filme solta o corpo no meio dela
      b.tick();
      // a volta recomeça do zero: as recargas rápidas de uma visita nova
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ filme: true });
        await b.entregar();
      }
      expect(b.pedidos, 'as recargas da visita nova').toHaveLength(
        naTentativa + 1 + RECARGAS_ATE_DESISTIR
      );
      const aoDesistir = b.pedidos.length;
      b.tick({ filme: true }); // marca a desistência nova
      b.tick({ filme: true }, ESPERA_DA_NOVA_TENTATIVA_S - 1);
      expect(b.pedidos).toHaveLength(aoDesistir);
      b.tick({ filme: true }, 1);
      await b.respirar();
      expect(b.pedidos, 'a tentativa seguinte sai em 5 s').toHaveLength(aoDesistir + 1);
    } finally {
      console.warn = warn;
    }
  });

  it('a política de nova tentativa: 5 s no primeiro minuto desde a primeira falha, depois dobra até 60; sem rede não tenta, e a rede que volta tenta na hora', () => {
    // o primeiro minuto conta da PRIMEIRA falha: a tentativa não o zera
    expect(novaTentativa(4, 0, 0, 5, false, false)).toEqual({ tentarAgora: false, esperaS: 5 });
    expect(novaTentativa(5, 0, 0, 5, false, false).tentarAgora).toBe(true);
    expect(novaTentativa(59, 0, 55, 5, false, false).esperaS).toBe(5);
    // depois do minuto a espera dobra até o teto
    let espera = ESPERA_DA_NOVA_TENTATIVA_S;
    const esperas: number[] = [];
    for (const falha of [60, 70, 90, 130, 190]) {
      espera = novaTentativa(falha, 0, falha, espera, false, false).esperaS;
      esperas.push(espera);
    }
    expect(esperas).toEqual([10, 20, 40, 60, 60]);
    // sem rede não tenta, nem com a espera vencida
    expect(novaTentativa(100, 0, 0, 5, true, false).tentarAgora).toBe(false);
    // a BORDA da rede que volta tenta antes da espera
    expect(novaTentativa(1, 0, 0, 5, false, true).tentarAgora).toBe(true);
  });

  it('a SUBIDA RECUSADA volta a ser tentada com o corpo segurado, calada, e sobe quando a rede volta', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.derrubarARede(true);
    b.escolher('cinema');
    const avisos: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => avisos.push(m);
    try {
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ tela: true });
        await b.entregar();
      }
      const aoRecusar = b.pedidos.length;
      b.tick({ tela: true }); // o primeiro tick segurado marca a recusa
      b.tick({ tela: true }, ESPERA_DA_NOVA_TENTATIVA_S - 1);
      expect(b.pedidos, 'antes da espera, nada').toHaveLength(aoRecusar);
      // a espera venceu com a rede fora: UMA tentativa, que cai recusada na hora
      b.tick({ tela: true }, 1);
      await b.entregar();
      expect(b.pedidos).toHaveLength(aoRecusar + 1);
      expect(b.casa.tierNaTela).toBe('alta');
      for (let i = 0; i < 5; i++) b.tick({ tela: true });
      expect(b.pedidos).toHaveLength(aoRecusar + 1);
      // a rede volta, o corpo nunca saiu: a tentativa seguinte sobe
      b.derrubarARede(false);
      b.tick({ tela: true }, ESPERA_DA_NOVA_TENTATIVA_S);
      await b.entregar();
    } finally {
      console.warn = warn;
    }
    expect(b.casa.tierNaTela).toBe('cinema');
    expect(avisos, 'o aviso é o da primeira recusa, a recaída cai calada').toHaveLength(1);
  });
});

describe('a descarga adiada: os três que seguram e a carência de 15 s', () => {
  it('BASTA UM: o foco solta, a TELA continua segurando, e nada é devolvido', async () => {
    const b = bancadaDaTroca('cinema');
    // os dois juntos — é o estado de quem está focado E perto
    b.tick({ tela: true, foco: true });
    await b.entregar();
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.segurando).toBe(2);

    // o visitante troca o foco, mas o corpo continua grande na tela:
    // com um FLAG no lugar da contagem, isto soltaria a imagem que o
    // olho está lendo
    for (let i = 0; i < 40; i++) b.tick({ tela: true }, 1);
    expect(b.casa.segurando).toBe(1);
    expect(b.casa.pronta).toBe(true);
    expect(b.soltas).toEqual([]);
    expect(b.descartadas).toEqual([]);
  });

  it('o FILME segura sozinho: 60 s sem tela nem foco e o globo continua', async () => {
    const b = bancadaDaTroca('cinema');
    b.tick({ filme: true });
    await b.entregar();
    for (let i = 0; i < 60; i++) b.tick({ filme: true }, 1);
    expect(b.casa.segurando).toBe(1);
    expect(b.casa.pronta).toBe(true);
    expect(b.descartadas).toEqual([]);
  });

  it('NINGUÉM segura: a carência corre e SÓ depois dela os texels voltam', async () => {
    const b = bancadaDaTroca('cinema');
    await b.assentar({ tela: true });
    const arquivo = mapaDaTerraEm('cinema');

    // o relógio começa a contar no primeiro tick sem segurador
    b.tick();
    expect(b.casa.segurando).toBe(0);
    // um cabelo ANTES do prazo: ainda tudo de pé (só o piso saiu, na subida)
    b.tick({}, CARENCIA_DA_DESCARGA_S - 0.01);
    expect(b.casa.pronta, 'descarregou antes da carência').toBe(true);
    expect(b.descartadas).toEqual([PISO]);
    // e no prazo: o corpo solta os uniforms ANTES de os texels sumirem
    b.tick({}, 0.02);
    expect(b.soltas).toHaveLength(1);
    expect(b.descartadas).toEqual([PISO, arquivo]);
    expect(b.casa.pronta).toBe(false);
    expect(b.casa.tierNaTela).toBe(null);
  });

  it('a VOLTA DENTRO da carência não toca a rede — e a volta DEPOIS toca', async () => {
    const b = bancadaDaTroca('cinema');
    await b.assentar({ foco: true });
    expect(b.pedidos).toHaveLength(2);

    // saiu do foco por 10 s e voltou: o relógio zera, nada recarrega
    b.tick();
    b.tick({}, 10);
    b.tick({ foco: true });
    await b.entregar();
    expect(b.pedidos, 'a volta rápida pagou rede').toHaveLength(2);
    expect(b.casa.pronta).toBe(true);
    expect(b.descartadas).toEqual([PISO]);

    // ...e a ressurreição zerou MESMO o relógio: outros 10 s soltos
    // (20 s desde a primeira saída) ainda não descarregam
    b.tick();
    b.tick({}, 10);
    expect(b.casa.pronta, 'o relógio da carência não zerou na volta').toBe(true);

    // agora sim, além do prazo — e a volta seguinte recarrega
    b.tick({}, CARENCIA_DA_DESCARGA_S);
    expect(b.casa.pronta).toBe(false);
    await b.assentar({ foco: true });
    expect(b.pedidos).toHaveLength(4);
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.tierNaTela).toBe('cinema');
  });

  it('PRIMEIRA CARGA em voo sem ninguém segurando: cancela na hora, sem carência', async () => {
    const b = bancadaDaTroca('cinema');
    b.tick({ foco: true });
    await b.respirar();
    expect(b.casa.carregando).toBe(true);

    // o visitante saiu antes de a imagem chegar: não há pixel a
    // preservar, então a espera de 15 s só serviria para os bytes
    // continuarem descendo para ninguém
    b.tick();
    expect(b.casa.carregando).toBe(false);
    // e o lote que chega depois não fica sem dono
    await b.entregar();
    expect(b.publicados).toEqual([]);
    expect(b.descartadas).toEqual([PISO]);
    expect(b.casa.pronta).toBe(false);
  });

  it('a TROCA de tier em voo perde o dono, e os pixels VELHOS ficam a carência inteira', async () => {
    const b = bancadaDaTroca('alta');
    await b.assentar({ tela: true });
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    expect(b.casa.carregando).toBe(true);

    // ninguém mais segura: o lote NOVO é descartado ao chegar, mas o
    // VELHO continua na tela até a carência fechar
    b.tick();
    expect(b.casa.carregando).toBe(false);
    await b.entregar();
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.tierNaTela).toBe('alta');
    expect(b.descartadas).toEqual([PISO, mapaDaTerraEm('cinema')]);

    b.tick({}, CARENCIA_DA_DESCARGA_S);
    expect(b.descartadas).toEqual([PISO, mapaDaTerraEm('cinema'), mapaDaTerraEm('alta')]);
    expect(b.casa.pronta).toBe(false);
  });
});

describe('a carga sai da thread principal: fetch + createImageBitmap (peça 2)', () => {
  /**
   * A bancada substitui `fetch` e `createImageBitmap` no global — é o
   * que faz este teste medir o CARREGADOR DE PRODUÇÃO
   * (`carregarPelaRede`, o default de `carregarCanaisDoCorpo`) e não
   * uma cópia dele. Em Node os dois não existem com esta forma, e é
   * justamente por isso que a peça precisava de um juiz próprio.
   */
  function bancadaDoBitmap() {
    const chamadas: { url: string; opcoes: unknown }[] = [];
    const fechados: unknown[] = [];
    const buscados: string[] = [];
    const prioridades: (string | undefined)[] = [];
    /** o maior número de bitmaps abertos ao mesmo tempo */
    let pico = 0;
    const blobs = new Map<string, object>();
    const falso = globalThis as unknown as Record<string, unknown>;
    const antes = { fetch: falso.fetch, cib: falso.createImageBitmap, IB: falso.ImageBitmap };
    class BitmapDeTeste {
      width = 8;
      height = 4;
      fechado = false;
      close() {
        this.fechado = true;
        fechados.push(this);
      }
    }
    falso.ImageBitmap = BitmapDeTeste;
    falso.fetch = async (url: string, init?: RequestInit) => {
      buscados.push(url);
      prioridades.push(init?.priority);
      const blob = { url };
      blobs.set(url, blob);
      return { ok: true, blob: async () => blob };
    };
    falso.createImageBitmap = async (blob: { url: string }, opcoes: unknown) => {
      chamadas.push({ url: blob.url, opcoes });
      pico = Math.max(pico, chamadas.length - fechados.length);
      return new BitmapDeTeste();
    };
    return {
      chamadas,
      fechados,
      buscados,
      prioridades,
      pico: () => pico,
      restaurar: () => {
        falso.fetch = antes.fetch;
        falso.createImageBitmap = antes.cib;
        falso.ImageBitmap = antes.IB;
      },
    };
  }

  it('decodifica pelo bitmap, com as três opções que preservam o pixel', async () => {
    const b = bancadaDoBitmap();
    try {
      const lote = await carregarCanaisDoCorpo(
        'earth',
        [CANAL_MAP],
        { tier: () => 'alta', maxTextureSize: 16384, base: '',
          buscarManifest: async () => MANIFEST },
        'alta',
        () => false
      );
      // o pedido passou pelo caminho novo — e com as opções literais
      expect(b.chamadas).toHaveLength(1);
      expect(b.prioridades).toEqual(['low']); // atrás do som do filme
      expect(b.chamadas[0].url).toBe(mapaDaTerraEm('alta'));
      expect(b.chamadas[0].opcoes).toEqual({
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      // O PAR QUE SALVA O PIXEL: o bitmap já vem virado, então o three
      // NÃO pode virar de novo. Tirar `flipY = false` põe todo globo da
      // casa de cabeça para baixo, e nenhum teste de unidade veria.
      const tex = lote!.get('map')!;
      expect(tex.flipY).toBe(false);
      // `needsUpdate` é só escrita no three; o que ele MOVE é a versão,
      // e é a versão que faz o renderer subir os texels
      expect(tex.version).toBeGreaterThan(0);
      expect(tex.image).toBeInstanceOf(
        (globalThis as unknown as { ImageBitmap: new () => object }).ImageBitmap
      );
    } finally {
      b.restaurar();
    }
  });

  it('o descarte FECHA o bitmap além de devolver a textura à GPU', async () => {
    const b = bancadaDoBitmap();
    try {
      const lote = await carregarCanaisDoCorpo(
        'earth',
        [CANAL_MAP],
        { tier: () => 'alta', maxTextureSize: 16384, base: '',
          buscarManifest: async () => MANIFEST },
        'alta',
        () => false
      );
      const tex = lote!.get('map')!;
      let devolvida = false;
      tex.addEventListener('dispose', () => {
        devolvida = true;
      });
      descartarTextura(tex);
      // as DUAS metades: `dispose()` é a GPU, `close()` é a memória de
      // CPU do bitmap decodificado — que o GC não recolhe sozinho
      expect(devolvida).toBe(true);
      expect(b.fechados).toEqual([tex.image]);
    } finally {
      b.restaurar();
    }
  });

  it('o lote que CAI no meio fecha os bitmaps que já tinham chegado', async () => {
    const b = bancadaDoBitmap();
    try {
      await expect(
        carregarCanaisDoCorpo(
          'earth',
          [CANAL_MAP, { canal: 'nao-existe', cor: true, repetirEmU: false }],
          { tier: () => 'alta', maxTextureSize: 16384, base: '',
            buscarManifest: async () => MANIFEST },
          'alta',
          () => false
        )
      ).rejects.toThrow(/sem variante/);
      // o canal que chegou não pode ficar com o bitmap aberto — é o
      // vazamento de CPU que o `dispose()` sozinho não fecha
      expect(b.fechados).toHaveLength(1);
    } finally {
      b.restaurar();
    }
  });

  it('a vez da imagem: bytes em paralelo, UM bitmap aberto por vez, configurado antes de subir', async () => {
    const b = bancadaDoBitmap();
    const vez = vezDoCarregador();
    const subidas: { colorSpace: string; largura: unknown; abertos: number }[] = [];
    // o renderer de mentira faz o que o three faz: sobe e chama `onUpdate`
    const placa = {
      initTexture: (tex: THREE.Texture) => {
        subidas.push({
          colorSpace: tex.colorSpace,
          largura: tex.userData.largura,
          abertos: b.chamadas.length - b.fechados.length,
        });
        tex.onUpdate?.(tex);
      },
    };
    vez.ligar(placa);
    try {
      let lote: Map<string, THREE.Texture> | null | undefined;
      void carregarCanaisDoCorpo(
        'earth',
        [CANAL_MAP, CANAL_NORMAL, { canal: 'night', cor: true, repetirEmU: true }],
        { tier: () => 'alta', maxTextureSize: 16384, base: '',
          buscarManifest: async () => MANIFEST },
        'alta',
        nunca,
        undefined,
        undefined,
        vez
      ).then((l) => {
        lote = l;
      });
      await flush();
      // os três `fetch` saíram juntos; só UM bitmap nasceu
      expect(b.buscados).toHaveLength(3);
      expect(b.chamadas).toHaveLength(1);
      for (let quadro = 1; quadro <= 3; quadro++) {
        expect(lote, `entregue antes do quadro ${quadro}`).toBeUndefined();
        vez.aoQuadro();
        // um quadro, uma subida — e o bitmap dela fechou no `onUpdate`
        expect(subidas).toHaveLength(quadro);
        expect(b.fechados).toHaveLength(quadro);
        await flush();
      }
      expect(b.pico()).toBe(1);
      expect(subidas.every((s) => s.abertos === 1 && s.largura === 8)).toBe(true);
      // o `map` subiu em sRGB e a normal, DADO, linear — o espaço de cor
      // entra no upload e não pode ser trocado depois dele
      expect(subidas[0]!.colorSpace).toBe(THREE.SRGBColorSpace);
      expect(subidas[1]!.colorSpace).toBe(THREE.NoColorSpace);
      expect([...lote!.keys()]).toEqual(['map', 'normal', 'night']);
      expect(lote!.get('map')!.userData.altura).toBe(4);
    } finally {
      vez.desligar(placa);
      b.restaurar();
    }
  });

  it('a imagem grande sobe em faixas: um pedaço por quadro, mipmaps e `onUpdate` só no fim', async () => {
    const vez = new VezDaImagem();
    const faixas: { de: number; ate: number; para: number; mipmaps: boolean }[] = [];
    let reservas = 0;
    let fechados = 0;
    vez.ligar({
      initTexture: (t) => {
        reservas++;
        expect(t.source.dataReady, 'a reserva não envia pixel').toBe(false);
        t.onUpdate?.(t);
      },
      copyTextureToTexture: (de, para, regiao, posicao) => {
        expect(de.image).toBe(para.image);
        const r = regiao as THREE.Box2;
        expect([r.min.x, r.max.x]).toEqual([0, 8192]);
        faixas.push({ de: r.min.y, ate: r.max.y, para: posicao!.y, mipmaps: para.generateMipmaps });
      },
    });
    const grande = () => {
      const t = new THREE.Texture({ width: 8192, height: 4096 } as HTMLImageElement);
      t.onUpdate = () => fechados++;
      return t;
    };
    let subiu = false;
    const tex = grande();
    void vez.subir(tex).then(() => (subiu = true));
    for (let quadro = 0; quadro <= 8; quadro++) {
      expect(subiu, `entregue no quadro ${quadro}`).toBe(false);
      expect(fechados).toBe(0);
      vez.aoQuadro();
      expect(vez.subiuNesteQuadro).toBe(true);
      await flush();
    }
    expect(subiu).toBe(true);
    expect([reservas, fechados]).toEqual([1, 1]);
    expect(faixas.map((f) => [f.de, f.ate, f.para, f.mipmaps])).toEqual(
      Array.from({ length: 8 }, (_, i) => [i * 512, (i + 1) * 512, i * 512, i === 7])
    );
    expect([tex.generateMipmaps, tex.source.dataReady]).toEqual([true, true]);

    // cancelada no meio, a subida para na hora e a seguinte começa da primeira linha
    const corte = new AbortController();
    const caiu = vez.subir(grande(), corte.signal).catch(() => 'caiu');
    vez.aoQuadro();
    vez.aoQuadro();
    corte.abort();
    expect(await caiu).toBe('caiu');
    vez.aoQuadro();
    expect(faixas).toHaveLength(9);
    void vez.subir(grande());
    vez.aoQuadro();
    vez.aoQuadro();
    expect(faixas[9]!.de).toBe(0);
    expect(fechados).toBe(1);
  });

  it('atrás da cortina a imagem grande sobe inteira, num quadro', () => {
    const vez = new VezDaImagem();
    const prontas: boolean[] = [];
    let faixas = 0;
    vez.ligar({
      initTexture: (t) => prontas.push(t.source.dataReady),
      copyTextureToTexture: () => faixas++,
    });
    void vez.subir(new THREE.Texture({ width: 8192, height: 4096 } as HTMLImageElement));
    vez.aoQuadro(true);
    vez.aoQuadro(true);
    expect([prontas, faixas]).toEqual([[true], 0]);
  });

  it('o trabalhador: o bitmap que chega depois do aborto fecha; o que cai devolve à linha principal', async () => {
    const b = bancadaDoBitmap();
    const falso = globalThis as unknown as Record<string, unknown>;
    const antesW = falso.Worker;
    type Pedido = { id: number; opcoes: unknown };
    const nascidos: TrabalhadorDeTeste[] = [];
    class TrabalhadorDeTeste {
      onmessage: ((e: { data: unknown }) => void) | null = null;
      onerror: (() => void) | null = null;
      onmessageerror: (() => void) | null = null;
      pedidos: Pedido[] = [];
      terminado = false;
      constructor() {
        nascidos.push(this);
      }
      postMessage(p: Pedido) {
        this.pedidos.push(p);
      }
      terminate() {
        this.terminado = true;
      }
    }
    falso.Worker = TrabalhadorDeTeste;
    const ate = async (pronto: () => boolean) => {
      for (let i = 0; i < 20 && !pronto(); i++) await flush();
    };
    const carregar = (sinal?: AbortSignal) =>
      carregarCanaisDoCorpo(
        'earth',
        [CANAL_MAP],
        { tier: () => 'alta', maxTextureSize: 16384, base: '',
          buscarManifest: async () => MANIFEST },
        'alta',
        nunca,
        sinal
      );
    try {
      // 1) aborto durante a decodificação: o bitmap que chega tarde fecha
      const ctl = new AbortController();
      const primeira = carregar(ctl.signal).catch(() => null);
      await ate(() => (nascidos[0]?.pedidos.length ?? 0) > 0);
      const w = nascidos[0]!;
      expect(w.pedidos[0]!.opcoes).toEqual({
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      expect(b.chamadas, 'decodificou na linha principal').toHaveLength(0);
      ctl.abort();
      let fechado = false;
      w.onmessage!({ data: { id: w.pedidos[0]!.id, bitmap: { close: () => (fechado = true) } } });
      expect(await primeira).toBeNull();
      expect(fechado).toBe(true);

      // 2) o trabalhador cai no meio: a mesma imagem sai pela linha
      // principal, com as mesmas opções, e a casa não cria outro
      const segunda = carregar();
      await ate(() => w.pedidos.length > 1);
      w.onerror!();
      const lote = await segunda;
      expect(w.terminado).toBe(true);
      expect(b.chamadas).toHaveLength(1);
      expect(b.chamadas[0]!.opcoes).toEqual(w.pedidos[0]!.opcoes);
      expect(lote!.get('map')!.image).toBeInstanceOf(falso.ImageBitmap as new () => object);
      await carregar();
      expect(nascidos).toHaveLength(1);
      expect(b.chamadas).toHaveLength(2);
    } finally {
      falso.Worker = antesW;
      b.restaurar();
    }
  });
});

describe('o abort: pedido sem dono para de descer (peça 3)', () => {
  it('trocar de tier no meio da carga ABORTA o lote velho', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    expect(b.pedidos).toHaveLength(2);
    expect(b.sinais[1]!.aborted).toBe(false);

    // um terceiro tier: o de cinema perde o dono. A geração já o
    // invalidava — invalidar é decidir que os bytes não servem, não
    // parar de recebê-los; um `map` de cinema descia INTEIRO para ser
    // descartado na chegada.
    b.escolher('performance');
    b.tick({ tela: true });
    expect(b.sinais[1]!.aborted, 'o lote de cinema continuou descendo').toBe(true);
    // e o pedido NOVO nasce vivo (o `carregar` só é chamado depois do
    // manifest, então o sinal dele só existe no microtask seguinte)
    await b.respirar();
    expect(b.sinais[2]!.aborted).toBe(false);
  });

  it('VOLTAR ao tier que já está na tela aborta o lote do meio do caminho', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    b.escolher('alta');
    b.tick({ tela: true });
    expect(b.sinais[1]!.aborted).toBe(true);
  });

  it('perder o ÚLTIMO segurador em voo aborta na hora, sem esperar a carência', async () => {
    const b = bancadaDaTroca('cinema');
    b.tick({ foco: true });
    await b.respirar();
    expect(b.sinais[0]!.aborted).toBe(false);
    b.tick();
    expect(b.sinais[0]!.aborted).toBe(true);
  });

  it('a DESCARGA e o `dispose` abortam o que ainda estava descendo', async () => {
    const b = bancadaDaTroca('alta');
    b.tick({ tela: true });
    await b.entregar();
    b.escolher('cinema');
    b.tick({ tela: true });
    await b.respirar();
    // ninguém segura: o lote novo é abortado já, e os velhos ficam a
    // carência inteira — e a descarga não tem mais nada a abortar
    b.tick();
    expect(b.sinais[1]!.aborted).toBe(true);
    b.tick({}, CARENCIA_DA_DESCARGA_S);
    expect(b.casa.pronta).toBe(false);

    // e o teardown da cena corta uma carga viva
    const c = bancadaDaTroca('cinema');
    c.tick({ tela: true });
    await c.respirar();
    expect(c.sinais[0]!.aborted).toBe(false);
    c.casa.dispose();
    expect(c.sinais[0]!.aborted).toBe(true);
  });

  // auditoria R3, B8: o que cai porque a SESSÃO desistiu não é recarga
  // perdida nem aviso
  it('a carga que a SESSÃO abortou cai calada, sem contar recarga', async () => {
    const sessao = new AbortController();
    const b = bancadaDaTroca('cinema', sessao.signal);
    b.derrubarARede(true);
    sessao.abort();
    const avisos: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => avisos.push(m);
    try {
      for (let i = 0; i < 1 + RECARGAS_ATE_DESISTIR; i++) {
        b.tick({ tela: true });
        await b.entregar();
      }
    } finally {
      console.warn = warn;
    }
    expect(avisos).toHaveLength(0);
  });
});

describe('a vez da imagem: o lote só é entregue depois de TODAS subirem, uma por quadro', () => {
  it('cancelado no meio, nada é publicado, tudo é descartado — e a vez passa adiante', async () => {
    const descartadas: string[] = [];
    const publicados: string[][] = [];
    const subidas: string[] = [];
    const carregarTextura = async (url: string) => {
      const tex = texturaContada(descartadas, url);
      tex.userData.url = url;
      return tex;
    };
    const vez = vezDoCarregador(carregarTextura);
    const placa = {
      initTexture: (tex: THREE.Texture) => {
        subidas.push(tex.userData.url as string);
      },
    };
    vez.ligar(placa);
    const casa = new TexturasDoCorpo({
      corpo: 'earth',
      canais: [CANAL_MAP, CANAL_NORMAL, { canal: 'night', cor: true, repetirEmU: true }],
      rede: {
        tier: () => 'alta',
        maxTextureSize: 16384,
        base: '',
        buscarManifest: async () => MANIFEST,
        carregarTextura,
      },
      oQueNaoNasce: 'o globo não nasce',
      publicar: (porCanal) => publicados.push([...porCanal.keys()]),
      soltar: () => {},
    });
    try {
      casa.aoTick({ tela: true, foco: false, filme: false }, 0);
      await flush();
      vez.aoQuadro();
      await flush();
      // a primeira subiu, a segunda espera o quadro, a terceira a vez
      expect(subidas).toHaveLength(1);
      expect(publicados).toEqual([]);

      // ninguém segura: o lote em voo é cancelado na hora
      casa.aoTick({ tela: false, foco: false, filme: false }, 1);
      await flush();
      vez.aoQuadro();
      expect(subidas, 'subiu textura de lote cancelado').toHaveLength(1);
      expect(publicados).toEqual([]);
      // as três: a que JÁ SUBIU, a que esperava o quadro e a que esperava a vez
      expect(descartadas).toHaveLength(3);

      // a vez não ficou presa: o lote seguinte anda, um quadro por textura
      casa.aoTick({ tela: true, foco: false, filme: false }, 2);
      await flush();
      for (let quadro = 1; quadro <= 3; quadro++) {
        expect(publicados, `entregue antes do quadro ${quadro}`).toEqual([]);
        vez.aoQuadro();
        expect(subidas).toHaveLength(1 + quadro);
        await flush();
      }
      expect(publicados).toEqual([['map', 'normal', 'night']]);
      expect(casa.pronta).toBe(true);
    } finally {
      vez.desligar(placa);
      casa.dispose();
    }
  });
});

describe('o aquecimento dos programas: a primeira entrega só fica pronta com os programas compilados', () => {
  const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  /** um corpo de um canal com a vez ligada a uma placa que compila (ou não) */
  function bancada(placaCompila: 'sim' | 'cai' | 'nao') {
    const material = new THREE.ShaderMaterial();
    const publicados: number[] = [];
    let programaPronto = false;
    let olhadas = 0;
    const carregarTextura = async (url: string) => texturaContada([], url);
    const vez = vezDoCarregador(carregarTextura);
    const placa = {
      initTexture: () => {},
      ...(placaCompila === 'nao'
        ? {}
        : {
          compile: () => {
            if (placaCompila === 'cai') throw new Error('a placa recusou');
            return new Set<THREE.Material>([material]);
          },
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          properties: {
            get: () => ({
              currentProgram: {
                isReady: () => {
                  olhadas++;
                  return programaPronto;
                },
              },
            }),
          },
        }),
    };
    vez.ligar(placa);
    const casa = new TexturasDoCorpo({
      corpo: 'earth',
      canais: [CANAL_MAP],
      rede: {
        tier: () => 'alta',
        maxTextureSize: 16384,
        base: '',
        buscarManifest: async () => MANIFEST,
        carregarTextura,
      },
      oQueNaoNasce: 'o globo não nasce',
      aquecer: () => new THREE.Mesh(new THREE.BufferGeometry(), material),
      publicar: () => publicados.push(publicados.length),
      soltar: () => {},
    });
    /** um tick com quem segura e os quadros até o lote ser publicado */
    const entregar = async (tS = 0) => {
      const antes = publicados.length;
      casa.aoTick({ tela: true, foco: false, filme: false }, tS);
      for (let i = 0; i < 4 && publicados.length === antes; i++) {
        await flush();
        vez.aoQuadro();
        await flush();
      }
      expect(publicados).toHaveLength(antes + 1);
    };
    const fechar = () => {
      vez.desligar(placa);
      casa.dispose();
    };
    return {
      casa,
      entregar,
      fechar,
      ficarPronto: () => {
        programaPronto = true;
      },
      olhadas: () => olhadas,
    };
  }

  it('com quem compila, só vira pronta depois do aquecimento, e segue carregando até lá', async () => {
    const b = bancada('sim');
    try {
      await b.entregar();
      expect([b.casa.pronta, b.casa.carregando]).toEqual([false, true]);
      await espera(30);
      expect(b.casa.pronta, 'pronta com o programa ainda compilando').toBe(false);
      b.ficarPronto();
      await espera(30);
      expect(b.casa.pronta).toBe(true);
    } finally {
      b.fechar();
    }
  });

  it('o aquecimento que falha não prende o corpo', async () => {
    const b = bancada('cai');
    try {
      await b.entregar();
      await flush();
      expect(b.casa.pronta).toBe(true);
    } finally {
      b.fechar();
    }
  });

  it('soltar ou descartar durante a espera não deixa o corpo pronto nem a espera pendurada', async () => {
    const b = bancada('sim');
    try {
      await b.entregar(0);
      // ninguém segura: a espera perde o dono, e o corpo volta a frio
      b.casa.aoTick({ tela: false, foco: false, filme: false }, 1);
      b.ficarPronto();
      await espera(30);
      expect(b.casa.pronta, 'a espera vencida virou pronta').toBe(false);
      // quem volta pede de novo: os programas já estão prontos
      await b.entregar(2);
      await flush();
      expect(b.casa.pronta).toBe(true);
    } finally {
      b.fechar();
    }
    const c = bancada('sim');
    await c.entregar();
    c.fechar();
    c.ficarPronto();
    await espera(30);
    expect(c.casa.pronta).toBe(false);
    const olhadas = c.olhadas();
    await espera(40);
    expect(c.olhadas(), 'a espera seguiu olhando depois de resolver').toBe(olhadas);
  });

  it('sem quem compile, a primeira entrega fica pronta no mesmo passo do publicar, como antes', async () => {
    const b = bancada('nao');
    try {
      await b.entregar();
      expect(b.casa.pronta).toBe(true);
    } finally {
      b.fechar();
    }
  });
});

describe('os canais do horizonte são DADO de apoio, como a normal', () => {
  it('lineares, repetem em U e recebem a mesma dose de VRAM do `normal` em todo tier', () => {
    for (const pedido of [CANAL_HORIZONTE, CANAL_HORIZONTE2]) {
      expect(pedido.cor, pedido.canal).toBe(false);
      expect(pedido.repetirEmU, pedido.canal).toBe(true);
      for (const tier of ['performance', 'alta', 'cinema'] as const) {
        expect(alvoDePixels(tier, pedido.canal, 16384), `${pedido.canal} ${tier}`).toBe(
          alvoDePixels(tier, CANAL_NORMAL.canal, 16384)
        );
      }
    }
    expect([CANAL_HORIZONTE.canal, CANAL_HORIZONTE2.canal]).toEqual(['horizon', 'horizon2']);
  });
});

// ------------------------------------------------------------
// O DEGRAU DA TELA (peso de rede, 18/10/2026)
// ------------------------------------------------------------

describe('o degrau da tela: imagem igual; pequeno ou fora do quadro baixa o piso', () => {
  const R = 1e-10;
  /** câmera na origem olhando −z, quadro 16:9 de 58° */
  const vista = (extra = {}) => ({
    camPosPc: new THREE.Vector3(),
    pedidoDoRoteiro: false,
    direcaoDaCamera: new THREE.Vector3(0, 0, -1),
    meioConeDaTelaRad: meioConeDaTela(58, 16 / 9),
    ...extra,
  });

  it('no quadro pede o diâmetro; atrás da câmera, o piso; a margem da borda conta', () => {
    expect(diametroPedidoPelaTela(40, R, new THREE.Vector3(0, 0, -1000 * R), vista())).toBe(40);
    expect(diametroPedidoPelaTela(40, R, new THREE.Vector3(0, 0, 10 * R), vista())).toBe(0);
    const borda = meioConeDaTela(58, 16 / 9) + MARGEM_DO_QUADRO_RAD / 2;
    const naMargem = new THREE.Vector3(Math.sin(borda), 0, -Math.cos(borda));
    naMargem.multiplyScalar(1000 * R);
    expect(diametroPedidoPelaTela(40, R, naMargem, vista())).toBe(40);
    const alem = meioConeDaTela(58, 16 / 9) + 2 * MARGEM_DO_QUADRO_RAD;
    const fora = new THREE.Vector3(Math.sin(alem), 0, -Math.cos(alem)).multiplyScalar(1000 * R);
    expect(diametroPedidoPelaTela(40, R, fora, vista())).toBe(0);
  });

  it('destino do Atlas e roteiro do filme pedem o teto, mesmo atrás da câmera', () => {
    const atras = new THREE.Vector3(0, 0, 10 * R);
    expect(diametroPedidoPelaTela(1, R, atras, vista({ destinoDoAtlas: true }))).toBe(Infinity);
    expect(diametroPedidoPelaTela(1, R, atras, vista({ pedidoDoRoteiro: true }))).toBe(Infinity);
    // sem posição não há tela a pedir; dentro do raio, o teto
    expect(diametroPedidoPelaTela(1, R, new THREE.Vector3(NaN, 0, 0), vista())).toBe(0);
    expect(diametroPedidoPelaTela(1, R, new THREE.Vector3(0, 0, -R / 2), vista())).toBe(Infinity);
  });

  it('o telefone teta em 4096; o computador fica com a sonda', () => {
    expect(tetoDoAparelho(16384, true)).toBe(4096);
    expect(tetoDoAparelho(2048, true)).toBe(2048);
    expect(tetoDoAparelho(undefined, true)).toBe(4096);
    expect(tetoDoAparelho(16384, false)).toBe(16384);
    expect(alvoDePixels('cinema', 'map', tetoDoAparelho(16384, true))).toBe(4096);
  });

  it('dois degraus: o piso abaixo de T/margem, o teto do tier acima — e só sobe', async () => {
    const b = bancadaDaTroca('cinema');
    const tela = { tela: true, foco: false, filme: false };
    const mapa = (sufixo: string) => `textures/atlas/earth/map${sufixo}.webp`;
    const pedeOTeto = LIMIAR_DA_IMAGEM_PX / MARGEM_DO_LIMIAR;
    // pequeno: o piso
    b.casa.aoTick(tela, 0, pedeOTeto * 0.9);
    await b.entregar();
    expect(b.pedidos).toEqual([mapa('_1024')]);
    expect(b.casa.degrauNaTela).toBe(1024);
    expect(b.casa.degrauPrecisoNaTela).toBe(1024);
    // passou de T/margem: o teto, em segundo plano, antes de a imagem precisar
    b.casa.aoTick(tela, 0, pedeOTeto);
    await b.respirar();
    expect(b.pedidos.at(-1)).toBe(mapa(''));
    expect(b.casa.degrauPrecisoNaTela).toBe(1024);
    // cruzou T com o teto no ar: nenhum pedido novo, o piso desenha
    b.casa.aoTick(tela, 0, LIMIAR_DA_IMAGEM_PX);
    await b.respirar();
    expect(b.pedidos).toHaveLength(2);
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.degrauPrecisoNaTela).toBe(8192);
    await b.entregar();
    expect(b.casa.degrauNaTela).toBe(8192);
    // encolher ou sair do quadro não troca pixel; virar destino também não
    b.casa.aoTick(tela, 0, 0);
    b.casa.aoTick({ ...tela, foco: true }, 0, Infinity);
    await b.entregar();
    expect(b.pedidos).toHaveLength(2);
    expect(b.descartadas).toEqual([mapa('_1024')]);
  });
});

// ------------------------------------------------------------
// A FILA DAS CARGAS (peso de rede, 18/10/2026)
// ------------------------------------------------------------

/**
 * Várias casas no MESMO carregador — a mesma fila. Cada imagem fica
 * pendurada até `entregar(corpo)`, e o abort a derruba, como o fetch. A
 * de um corpo `mudo` nunca responde, nem ao abort.
 */
function bancadaDaFila(mudos: string[] = []) {
  const pedidos: string[] = [];
  const abortados: string[] = [];
  const pendentes = new Map<string, () => void>();
  const prazos = new Map<string, PrazoDoFilme>();
  const rede: OpcoesDeTextura = {
    tier: () => 'cinema',
    maxTextureSize: 16384,
    base: '',
    buscarManifest: async () => MANIFEST,
    prazo: (corpo) => prazos.get(corpo) ?? null,
    carregarTextura: (url, sinal, aoChegar) =>
      new Promise((resolver, rejeitar) => {
        pedidos.push(url);
        if (mudos.some((c) => url.includes(`/${c}/`))) return;
        aoChegar?.();
        sinal?.addEventListener('abort', () => {
          abortados.push(url);
          rejeitar(new Error('abortado'));
        });
        pendentes.set(url, () => resolver(new THREE.Texture()));
      }),
  };
  const casa = (corpo: string) =>
    new TexturasDoCorpo({
      corpo,
      canais: [CANAL_MAP],
      rede,
      oQueNaoNasce: 'nada',
      publicar: () => {},
      soltar: () => {},
    });
  return {
    pedidos,
    abortados,
    prazos,
    casa,
    respirar: flush,
    /** entrega o que este corpo tem pendurado */
    entregar: async (corpo: string) => {
      await flush();
      for (const [url, f] of [...pendentes]) {
        if (!url.includes(`/${corpo}/`)) continue;
        pendentes.delete(url);
        f();
      }
      await flush();
    },
  };
}

describe('no foco do Atlas, subindo de degrau, o que já desceu aparece antes do resto (27/12)', () => {
  /** a Terra com o piso na tela e o teto pedido: `chega`/`cai` resolvem um arquivo do teto */
  const subindo = async (seguram: Seguradores) => {
    const pendentes = new Map<string, { ok: (t: THREE.Texture) => void; cair: (e: Error) => void }>();
    const publicados: Record<string, string>[] = [];
    const mortas: string[] = [];
    const casa = new TexturasDoCorpo({
      corpo: 'earth',
      canais: [CANAL_MAP, CANAL_NORMAL],
      rede: {
        tier: () => 'cinema', maxTextureSize: 16384, base: '', buscarManifest: async () => MANIFEST,
        carregarTextura: (url) => new Promise((ok, cair) => { pendentes.set(url, { ok, cair }); }),
      },
      oQueNaoNasce: 'nada',
      publicar: (m) => publicados.push(Object.fromEntries([...m].map(([k, t]) => [k, t.name]))),
      soltar: () => {},
    });
    const chega = async (url: string) => {
      const t = new THREE.Texture();
      t.name = url;
      t.addEventListener('dispose', () => mortas.push(url));
      pendentes.get(url)!.ok(t);
      await flush();
    };
    const tick = () => casa.aoTick(seguram, 0, Infinity);
    tick();
    await flush();
    const piso = [...pendentes.keys()];
    for (const url of piso) await chega(url);
    tick();
    await flush();
    const teto = [...pendentes.keys()].filter((u) => !piso.includes(u));
    expect([piso.length, teto.length, publicados.length]).toEqual([2, 2, 1]);
    return { casa, chega, cai: async (u: string) => { pendentes.get(u)!.cair(new Error('caiu')); await flush(); }, piso, teto, publicados, mortas };
  };
  const foco = { tela: true, foco: true, filme: false };

  it('cada imagem troca só a sua, com o conjunto inteiro publicado, e a que sai é devolvida na hora', async () => {
    const { casa, chega, piso, teto, publicados, mortas } = await subindo(foco);
    await chega(teto[0]!);
    expect(publicados.at(-1)).toEqual({ map: teto[0], normal: piso[1] });
    expect([mortas, casa.carregando]).toEqual([[piso[0]], true]);
    await chega(teto[1]!);
    expect(publicados.at(-1)).toEqual({ map: teto[0], normal: teto[1] });
    expect([mortas, casa.carregando]).toEqual([piso, false]);
    casa.dispose();
    expect(mortas).toEqual([...piso, ...teto]);
  });

  it('o lote que cai no meio não leva a imagem que já está na tela', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { casa, chega, cai, piso, teto, publicados, mortas } = await subindo(foco);
    await chega(teto[0]!);
    await cai(teto[1]!);
    expect(publicados.at(-1)).toEqual({ map: teto[0], normal: piso[1] });
    expect(mortas).toEqual([piso[0]]);
    casa.dispose();
    aviso.mockRestore();
  });

  it('no filme o lote segue trocando de uma vez só', async () => {
    const { chega, teto, publicados, mortas } = await subindo({ ...foco, filme: true });
    await chega(teto[0]!);
    expect([publicados.length, mortas]).toEqual([1, []]);
    await chega(teto[1]!);
    expect(publicados).toHaveLength(2);
  });
});

describe('a fila das cargas: o destino primeiro, a tela pelo tamanho, a vizinhança por último', () => {
  const armado = { tela: true, foco: false, filme: false };
  const mapa = (corpo: string, sufixo = '') => `textures/atlas/${corpo}/map${sufixo}.webp`;

  it('a tela espera o destino e desce pelo maior disco, dois lotes de cada vez', async () => {
    const f = bancadaDaFila();
    const [lua, marte, venus, mercurio] = ['moon', 'mars', 'venus', 'mercury'].map(f.casa);
    const ticks = () => {
      marte.aoTick(armado, 0, 40);
      lua.aoTick({ ...armado, foco: true }, 0, Infinity);
      venus.aoTick(armado, 0, 80);
      mercurio.aoTick(armado, 0, 10);
    };
    ticks();
    await f.respirar();
    // o destino desce sozinho — e a espera conta como carga para a captura
    expect(f.pedidos).toEqual([mapa('moon', '_1024')]);
    expect(marte.carregando).toBe(true);
    // o piso dele pousa e a fila anda antes do tick da subida: a tela
    // começa pelo maior disco...
    await f.entregar('moon');
    expect(f.pedidos.slice(1)).toEqual([mapa('venus', '_1024'), mapa('mars', '_1024')]);
    // ...e a subida do destino, no tick seguinte, volta a segurar o resto
    ticks();
    await f.respirar();
    expect(f.pedidos.at(-1)).toBe(mapa('moon'));
    await f.entregar('venus');
    expect(f.pedidos.at(-1)).toBe(mapa('moon'));
    await f.entregar('moon');
    expect(f.pedidos.at(-1)).toBe(mapa('mercury', '_1024'));
    expect(lua.degrauNaTela).toBe(8192);
  });

  it('o PRIMEIRO entre os destinos desce sozinho; os outros esperam ele pousar, ou parar', async () => {
    for (const mudo of [false, true]) {
      const f = bancadaDaFila(mudo ? ['moon'] : []);
      const [terra, lua] = ['earth', 'moon'].map(f.casa);
      lua.primeiroNaFila = true;
      const ticks = (tS: number) => {
        terra.aoTick({ ...armado, foco: true }, tS, Infinity);
        lua.aoTick({ ...armado, foco: true }, tS, Infinity);
      };
      ticks(0);
      await f.respirar();
      expect(f.pedidos).toEqual([mapa('moon', '_1024')]);
      if (mudo) {
        ticks(1);
        ticks(1 + ESPERA_PELO_DESTINO_S);
      } else await f.entregar('moon');
      await f.respirar();
      expect(f.pedidos.at(1)).toBe(mapa('earth', '_1024'));
      lua.dispose();
      terra.dispose();
    }
  });

  it('o teto do PRIMEIRO não segura o piso de outro destino: a Terra que nasce atrás da Lua não fica um ponto', async () => {
    const f = bancadaDaFila();
    const [terra, lua] = ['earth', 'moon'].map(f.casa);
    lua.primeiroNaFila = true;
    lua.aoTick({ ...armado, foco: true }, 0, Infinity);
    await f.entregar('moon');
    lua.aoTick({ ...armado, foco: true }, 0, Infinity);
    await f.respirar();
    terra.aoTick({ ...armado, foco: true }, 0, Infinity);
    await f.respirar();
    expect(f.pedidos.slice(1)).toEqual([mapa('moon'), mapa('earth', '_1024')]);
  });

  it('com o terreno da Lua descendo só começa o piso dos outros; o teto espera ele passar', async () => {
    const f = bancadaDaFila();
    const [terra, lua, marte] = ['earth', 'moon', 'mars'].map(f.casa);
    const ticks = () => {
      terra.aoTick({ ...armado, foco: true }, 0, Infinity);
      marte.aoTick(armado, 0, 40, true);
    };
    lua.darPassagemAoTerreno(true);
    ticks();
    await f.entregar('earth');
    await f.entregar('mars');
    let doAr = 0;
    const vestida = terra.foraDoLote(async () => { doAr += 1; });
    expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('mars', '_1024')]);
    ticks();
    await f.respirar();
    expect(f.pedidos).toHaveLength(2);
    expect(doAr).toBe(0);
    lua.darPassagemAoTerreno(false);
    await f.entregar('earth');
    await vestida;
    expect(f.pedidos.slice(2)).toEqual([mapa('earth'), mapa('mars')]);
  });

  it('com o terreno do foco na tela, o refino dos outros desce um arquivo por vez, só com ele quieto, e o clique solta tudo', async () => {
    const f = bancadaDaFila();
    const [terra, lua, marte] = ['earth', 'moon', 'mars'].map(f.casa);
    // a Terra no quadro, Marte fora dele: o teto dos dois é refino
    const vizinhos = () => {
      terra.aoTick(armado, 0, 22, true);
      marte.aoTick(armado, 0, 0, true);
    };
    vizinhos();
    await f.entregar('earth');
    await f.entregar('mars');
    lua.avisarDoTerreno('descendo');
    vizinhos();
    let chegarOAr = () => {};
    let doAr = 0;
    // o de Marte, fora do quadro, é o último, mesmo tendo chegado antes
    let deMarte = 0;
    const avulso = marte.foraDoLote(async () => { deMarte += 1; });
    const ar = () => new Promise<void>((ok) => { doAr += 1; chegarOAr = ok; });
    const vestida = terra.foraDoLote(ar);
    await f.respirar();
    expect([f.pedidos.length, doAr]).toEqual([2, 0]);
    // quieto: o ar na frente do teto
    lua.avisarDoTerreno('quieto');
    await f.respirar();
    expect([f.pedidos.length, doAr]).toEqual([2, 1]);
    // o arrasto não corta o que já desce, e segura o seguinte
    lua.avisarDoTerreno('descendo');
    chegarOAr();
    await vestida;
    await f.respirar();
    expect(f.pedidos).toHaveLength(2);
    lua.avisarDoTerreno('quieto');
    await f.respirar();
    expect([f.pedidos.slice(2), deMarte]).toEqual([[mapa('earth')], 0]);
    // o visitante vai a Marte com o terreno descendo: o teto dele não espera ninguém, e o avulso só o teto
    lua.avisarDoTerreno('descendo');
    marte.aoTick({ ...armado, foco: true }, 0, Infinity);
    await f.respirar();
    expect([f.pedidos.at(-1), deMarte]).toEqual([mapa('mars'), 0]);
    await f.entregar('mars');
    await avulso;
    expect(deMarte).toBe(1);
  });

  it('no foco do Atlas o ar do corpo espera os tetos dele saírem da rede; no filme, ou com eles parados, não', async () => {
    const chegada = async (seguram: Seguradores, comLua: boolean) => {
      const f = bancadaDaFila();
      const [terra, lua] = ['earth', 'moon'].map(f.casa);
      const tick = (naLua: boolean, tS = 0) => {
        lua.avisarDoTerreno(naLua ? 'descendo' : null);
        terra.aoTick(naLua ? armado : seguram, tS, naLua ? 0 : Infinity, true);
      };
      tick(comLua);
      await f.entregar('earth');
      tick(comLua);
      let doAr = 0;
      const vestida = terra.foraDoLote(async () => { doAr += 1; });
      await f.respirar();
      tick(false);
      await f.respirar();
      expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('earth')]);
      return { doAr: () => doAr, vestida, f, tick };
    };
    for (const comLua of [true, false]) {
      const foco = await chegada({ ...armado, foco: true }, comLua);
      expect(foco.doAr()).toBe(0);
      await foco.f.entregar('earth');
      await foco.vestida;
      const mudo = await chegada({ ...armado, foco: true }, comLua);
      mudo.tick(false, 1);
      mudo.tick(false, 1 + ESPERA_PELO_DESTINO_S);
      await mudo.vestida;
      expect((await chegada({ ...armado, filme: true }, comLua)).doAr()).toBe(1);
    }
  });

  it('quem saiu da Terra não puxa o ar dela na frente do novo destino: ele desce com a linha parada (27/12)', async () => {
    const f = bancadaDaFila();
    const [terra, saturno, lua] = ['earth', 'mars', 'moon'].map(f.casa);
    const [ninguem, foco] = [{ tela: false, foco: false, filme: false }, { ...armado, foco: true }];
    // a Lua relê a fila a cada tick, como no app
    const tick = async (naTerra: boolean) => {
      terra.aoTick(naTerra ? foco : ninguem, 0, Infinity);
      saturno.aoTick(naTerra ? ninguem : foco, 0, Infinity);
      lua.avisarDoTerreno(null);
      await f.respirar();
    };
    await tick(true);
    await f.entregar('earth');
    await tick(true);
    let doAr = 0;
    const vestida = terra.foraDoLote(async () => { doAr += 1; });
    await tick(true);
    expect(doAr).toBe(0);
    await tick(false);
    await f.entregar('mars');
    await tick(false);
    expect([f.pedidos.at(-1), doAr]).toEqual([mapa('mars'), 0]);
    await f.entregar('mars');
    await tick(false);
    await tick(false);
    await vestida;
    expect(doAr).toBe(1);
  });

  it('o lote que esperou a vez no fundo não mede a linha: o filme aberto depois a leria lenta', async () => {
    const relogio = vi.spyOn(performance, 'now').mockReturnValue(0);
    const medida = async (comTerreno: boolean) => {
      const f = bancadaDaFila();
      const [terra, lua] = ['earth', 'moon'].map(f.casa);
      terra.aoTick(armado, 0, 2000, true);
      await f.entregar('earth');
      if (comTerreno) lua.avisarDoTerreno('quieto');
      relogio.mockReturnValue(0);
      terra.aoTick(armado, 0, 2000, true);
      await f.respirar();
      expect(f.pedidos.at(-1)).toBe(mapa('earth'));
      relogio.mockReturnValue(1000);
      await f.entregar('earth');
      return (terra as unknown as { fila: { bytesPorMs: number } }).fila.bytesPorMs;
    };
    expect(await medida(false)).toBeGreaterThan(0);
    expect(await medida(true)).toBe(0);
    relogio.mockRestore();
  });

  it('a vizinhança sobe ao teto com a fila quieta; o destino a interrompe, e o clique nela a herda', async () => {
    const f = bancadaDaFila();
    const [terra, lua, marte] = ['earth', 'moon', 'mars'].map(f.casa);
    const ticks = (luaPx: number) => {
      terra.aoTick({ ...armado, foco: true }, 0, Infinity);
      lua.aoTick(armado, 0, luaPx, true);
    };
    // a Lua armada fora do quadro: primeiro o piso, e só depois da Terra
    ticks(0);
    await f.entregar('earth');
    await f.entregar('moon');
    expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('moon', '_1024')]);
    expect(lua.degrauNaTela).toBe(1024);
    // o destino sobe ao teto primeiro; com a fila quieta, a vizinha também
    ticks(0);
    await f.respirar();
    expect(f.pedidos.at(-1)).toBe(mapa('earth'));
    await f.entregar('earth');
    expect(f.pedidos.at(-1)).toBe(mapa('moon'));
    // um destino novo interrompe o lote dela, que volta a esperar
    marte.aoTick({ ...armado, foco: true }, 0, Infinity);
    await f.respirar();
    expect(f.abortados).toEqual([mapa('moon')]);
    expect(lua.carregando).toBe(true);
    await f.entregar('mars');
    expect(f.pedidos.slice(-2)).toEqual([mapa('mars', '_1024'), mapa('moon')]);
    // o visitante clica na Lua com o teto no ar: o mesmo lote, sem pedido novo
    lua.aoTick({ ...armado, foco: true }, 0, Infinity, false);
    await f.respirar();
    expect(f.pedidos).toHaveLength(6);
    expect(f.abortados).toHaveLength(1);
    await f.entregar('moon');
    expect(lua.degrauNaTela).toBe(8192);
    expect(lua.carregando).toBe(false);
  });

  it('entre os destinos os pisos urgentes descem juntos, e os tetos um a um, o de prazo mais curto primeiro', async () => {
    const f = bancadaDaFila();
    const [terra, mercurio] = ['earth', 'mercury'].map(f.casa);
    const ticks = () => {
      terra.aoTick({ ...armado, filme: true }, 0, Infinity);
      mercurio.aoTick({ ...armado, filme: true }, 0, Infinity);
    };
    f.prazos.set('earth', { faltaS: 9, tetoS: 15, fimS: 30 });
    f.prazos.set('mercury', { faltaS: 2, tetoS: 2, fimS: 15 });
    ticks();
    await f.respirar();
    expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('mercury', '_1024')]);
    await f.entregar('earth');
    await f.entregar('mercury');
    ticks();
    await f.respirar();
    expect(f.pedidos.slice(2)).toEqual([mapa('mercury')]);
    await f.entregar('mercury');
    expect(f.pedidos.slice(3)).toEqual([mapa('earth')]);
  });

  /**
   * O filme `luz` até o corte dos 115 s na linha do site: um byte de cada vez,
   * por ordem de chegada; o piso urgente passa à frente. Com `mexida`, aos
   * `emS` de filme o visitante salta para `saltaPara` ou pausa por `pausaS`.
   */
  const assistirEmLinhaLenta = async (
    bytesPorS: number, mexida?: { emS: number; saltaPara?: number; pausaS?: number }
  ) => {
    const { apoios } = filmeDe('luz');
    const bytes = new Map(MANIFEST.entradas.map((e) => [e.arquivo, e.bytes]));
    type Descida = { url: string; falta: number; urgente: boolean; chegou?: () => void; pronta: () => void };
    const linha: Descida[] = [];
    let cortados = 0;
    let relogioS = 0;
    let filmeS = 0;
    let pausaS = 0;
    let porMexer = mexida;
    const agora = vi.spyOn(performance, 'now').mockImplementation(() => relogioS * 1000);
    const rede: OpcoesDeTextura = {
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => MANIFEST,
      prazo: (id) => prazoDoRoteiro('journey', filmeS, id, apoios, pausaS > 0 ? 0 : 1),
      carregarTextura: (url, sinal, chegou, _vez, urgente = false) =>
        new Promise((resolver, rejeitar) => {
          const d = { url, falta: bytes.get(url)!, urgente, chegou, pronta: () => resolver(new THREE.Texture()) };
          linha.push(d);
          sinal?.addEventListener('abort', () => {
            const i = linha.indexOf(d);
            if (i < 0) return;
            linha.splice(i, 1);
            if (d.falta < bytes.get(url)!) cortados += 1;
            rejeitar(new Error('abortado'));
          });
        }),
    };
    const cor = { canal: 'map', cor: true, repetirEmU: true };
    const canaisDe = (id: string) =>
      id === 'earth' ? ['map', 'clouds', 'night', 'normal', 'roughness', 'horizon', 'horizon2']
        : id === 'mercury' || id === 'moon' ? ['map', 'normal'] : ['map'];
    const ids = ['earth', 'moon', 'mercury', 'jupiter', 'io', 'europa', 'ganymede', 'callisto'];
    const casas = ids.map((corpo) => [corpo, new TexturasDoCorpo({
      corpo,
      canais: canaisDe(corpo).map((canal) => ({ ...cor, canal, assunto: corpo === 'earth' && /clouds|normal/.test(canal) })),
      rede,
      oQueNaoNasce: 'nada',
      publicar: () => {},
      soltar: () => {},
    })] as const);
    const naEntrada = new Map<string, number>();
    const PASSO_S = 0.25;
    // 12 s de cortina antes de o filme andar
    for (; filmeS < 115; relogioS += PASSO_S) {
      if (pausaS > 0) pausaS -= PASSO_S;
      else if (relogioS > 12) filmeS += PASSO_S;
      if (porMexer && filmeS >= porMexer.emS) {
        filmeS = porMexer.saltaPara ?? filmeS;
        pausaS = porMexer.pausaS ?? 0;
        porMexer = undefined;
      }
      for (const [id, casa] of casas) {
        const filme = apoios.preAquecerCorpo(filmeS, id);
        casa.aoTick({ tela: apoios.emVista(filmeS, id), foco: false, filme }, relogioS, filme ? Infinity : 0);
        for (const corte of [72, 85, 100, 104]) if (filmeS === corte) naEntrada.set(`${id}@${corte}`, casa.degrauNaTela);
      }
      await flush();
      for (let sobra = bytesPorS * PASSO_S; sobra > 0 && linha.length > 0;) {
        const d = linha.find((x) => x.urgente) ?? linha[0];
        const agoraDesce = Math.min(sobra, d.falta);
        d.falta -= agoraDesce;
        sobra -= agoraDesce;
        d.chegou?.();
        if (d.falta > 0) continue;
        linha.splice(linha.indexOf(d), 1);
        d.pronta();
      }
      await flush();
    }
    agora.mockRestore();
    for (const [, casa] of casas) casa.dispose();
    return { naEntrada, cortados };
  };

  // parado, o filme não corre contra ninguém: os mesmos cortes, com mais tempo
  it.each([[0.37e6, 0], [0.72e6, 0], [0.37e6, 40], [0.72e6, 40]])(
    'a %d B/s, com pausa de %d s, quem entra em cada corte já passou do piso, e nada é baixado para ser cortado',
    async (bytesPorS, pausaS) => {
      const { naEntrada, cortados } = await assistirEmLinhaLenta(bytesPorS, { emS: 20, pausaS });
      expect(naEntrada.get('mercury@72')).toBeGreaterThan(PISO_DA_TELA_PX);
      expect(naEntrada.get('earth@85')).toBeGreaterThan(PISO_DA_TELA_PX);
      for (const id of ['jupiter', 'io', 'europa']) expect(naEntrada.get(`${id}@100`)).toBeGreaterThan(PISO_DA_TELA_PX);
      // o disco que nunca fica grande não gasta a linha: o piso basta
      for (const id of ['ganymede', 'callisto']) expect(naEntrada.get(`${id}@100`)).toBe(PISO_DA_TELA_PX);
      expect(cortados).toBe(0);
    }
  );

  it.each([0.37e6, 0.72e6])('a %d B/s, o salto para perto de Júpiter o põe nítido em até 4 s do corte', async (bytesPorS) => {
    const { naEntrada } = await assistirEmLinhaLenta(bytesPorS, { emS: 5, saltaPara: 95 });
    expect(naEntrada.get('jupiter@104')).toBe(8192);
  });

  it('a imagem grande que o filme baixou cedo só sobe à placa perto da cena; com o filme parado, sobe logo', async () => {
    for (const mexer of ['chega perto', 'para'] as const) {
      let prazo: PrazoDoFilme = { faltaS: 15, tetoS: 15, fimS: 35 };
      const baixadas: string[] = [];
      const abertas: string[] = [];
      const carregarTextura: NonNullable<OpcoesDeTextura['carregarTextura']> = async (url, _sinal, aoChegar, vez) => {
        aoChegar?.();
        baixadas.push(url);
        await vez?.(() => {});
        abertas.push(url);
        return new THREE.Texture();
      };
      const vez = vezDoCarregador(carregarTextura);
      vez.ligar({ initTexture: () => {} });
      const casa = new TexturasDoCorpo({
        corpo: 'mercury',
        canais: [CANAL_MAP],
        rede: {
          tier: () => 'cinema',
          maxTextureSize: 16384,
          base: '',
          buscarManifest: async () => MANIFEST,
          prazo: () => prazo,
          carregarTextura,
        },
        oQueNaoNasce: 'nada',
        publicar: () => {},
        soltar: () => {},
      });
      const tick = async (tS: number) => {
        casa.aoTick({ ...armado, filme: true }, tS, Infinity);
        for (let quadro = 0; quadro < 4; quadro += 1) {
          vez.aoQuadro(true);
          await flush();
        }
      };
      for (const tS of [0, 1]) await tick(tS);
      expect(baixadas).toEqual([mapa('mercury', '_1024'), mapa('mercury')]);
      expect(abertas).toEqual([mapa('mercury', '_1024')]);
      prazo = mexer === 'para'
        ? { ...prazo, fimS: Infinity }
        : { faltaS: SUBIDA_ANTES_DA_VISTA_S, tetoS: SUBIDA_ANTES_DA_VISTA_S, fimS: 28 };
      await tick(8);
      await tick(9);
      expect(abertas).toEqual(baixadas);
      expect(casa.degrauNaTela).toBe(8192);
      casa.dispose();
    }
  });

  it('o piso sem byte espera, e não cai, enquanto outro lote desce; com a linha calada ele cai no prazo', async () => {
    let bytesDaTerra = () => {};
    const abortados: string[] = [];
    const rede: OpcoesDeTextura = {
      tier: () => 'cinema',
      maxTextureSize: 16384,
      base: '',
      buscarManifest: async () => MANIFEST,
      carregarTextura: (url, sinal, chegou) =>
        new Promise((_, rejeitar) => {
          if (url.includes('/earth/')) bytesDaTerra = () => chegou?.();
          sinal?.addEventListener('abort', () => {
            abortados.push(url);
            rejeitar(new Error('abortado'));
          });
        }),
    };
    const casas = ['earth', 'jupiter'].map((corpo) => new TexturasDoCorpo({
      corpo,
      canais: [{ canal: 'map', cor: true, repetirEmU: true }],
      rede,
      oQueNaoNasce: 'nada',
      publicar: () => {},
      soltar: () => {},
    }));
    for (let tS = 0; tS < 90; tS += 1) {
      if (tS < 40) bytesDaTerra();
      for (const casa of casas) casa.aoTick({ ...armado, filme: true }, tS, Infinity);
      await flush();
      if (tS === 39 + PRAZO_SEM_BYTES_S - 1) expect(abortados).toEqual([]);
      if (tS === 39 + PRAZO_SEM_BYTES_S + 1) break;
    }
    expect(abortados).toContain(mapa('jupiter', '_1024'));
    for (const casa of casas) casa.dispose();
  });

  it('o destino mudo não segura a tela: ela desce depois da espera, e ele cai e rearma no prazo', async () => {
    const f = bancadaDaFila(['earth']);
    const [terra, lua] = ['earth', 'moon'].map(f.casa);
    const ticks = (tS: number) => {
      terra.aoTick({ ...armado, foco: true }, tS, Infinity);
      lua.aoTick(armado, tS, 0);
    };
    ticks(0);
    await f.respirar();
    // o relógio do destino começa no tick seguinte às imagens no ar
    ticks(0);
    ticks(ESPERA_PELO_DESTINO_S - 0.01);
    await f.respirar();
    expect(f.pedidos).toEqual([mapa('earth', '_1024')]);
    // sem imagem pousada na espera inteira, a tela anda sem ele
    ticks(ESPERA_PELO_DESTINO_S);
    await f.entregar('moon');
    expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('moon', '_1024')]);
    expect(lua.pronta).toBe(true);
    expect(terra.carregando).toBe(true);
    // sem byte nenhum no prazo, ele cai pelo caminho de toda falha e o
    // gatilho o rearma no tick seguinte, de novo na frente
    ticks(PRAZO_SEM_BYTES_S);
    await f.respirar();
    expect(terra.carregando).toBe(false);
    ticks(PRAZO_SEM_BYTES_S);
    await f.respirar();
    expect(f.pedidos).toEqual([
      mapa('earth', '_1024'),
      mapa('moon', '_1024'),
      mapa('earth', '_1024'),
    ]);
    expect(terra.carregando).toBe(true);
  });

  it('sem estar armada, a vizinha não adianta nada', async () => {
    const f = bancadaDaFila();
    const lua = f.casa('moon');
    lua.aoTick({ tela: false, foco: true, filme: false }, 0, 0, true);
    await f.entregar('moon');
    lua.aoTick({ tela: false, foco: true, filme: false }, 0, 0, true);
    await f.respirar();
    expect(f.pedidos).toEqual([mapa('moon', '_1024')]);
    expect(lua.carregando).toBe(false);
  });
});

// ------------------------------------------------------------
// A PRIMEIRA CARGA NO PISO (08/12): o globo na tela antes da câmera chegar
// ------------------------------------------------------------

describe('a primeira carga é o piso, e a subida ao teto vem logo depois', () => {
  const foco = { tela: true, foco: true, filme: false };
  const mapa = (corpo: string, sufixo = '') => `textures/atlas/${corpo}/map${sufixo}.webp`;

  it('o destino frio pousa no piso e, sem sair e voltar, termina no teto', async () => {
    const b = bancadaDaTroca('cinema');
    b.tick({ foco: true });
    await b.entregar();
    expect(b.pedidos).toEqual([PISO]);
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.degrauNaTela).toBe(PISO_DA_TELA_PX);
    b.tick({ foco: true });
    await b.entregar();
    expect(b.pedidos).toEqual([PISO, mapaDaTerraEm('cinema')]);
    expect(b.casa.degrauNaTela).toBe(8192);
    expect(b.descartadas).toEqual([PISO]);
  });

  it('`carregando` não cai entre o pouso do piso e a subida — a captura não fotografa o piso', async () => {
    const b = bancadaDaTroca('cinema');
    b.tick({ foco: true });
    expect(b.casa.carregando).toBe(true);
    await b.entregar();
    // o piso pousou e o tick da subida ainda não veio
    expect(b.casa.pronta).toBe(true);
    expect(b.casa.carregando).toBe(true);
    b.tick({ foco: true });
    expect(b.casa.carregando).toBe(true);
    await b.entregar();
    expect(b.casa.degrauNaTela).toBe(8192);
    expect(b.casa.carregando).toBe(false);
  });

  it('na fila sem descer, a primeira carga segue o piso e não volta ao teto', async () => {
    const f = bancadaDaFila();
    const [terra, lua] = ['earth', 'moon'].map(f.casa);
    terra.aoTick(foco, 0, Infinity);
    lua.aoTick({ ...foco, foco: false }, 0, 5000);
    await f.respirar();
    expect(f.pedidos).toEqual([mapa('earth', '_1024')]);
    // a Lua grande na tela continua esperando o destino, e pede o teto
    lua.aoTick({ ...foco, foco: false }, 0, 5000);
    await f.entregar('earth');
    expect(f.pedidos).toEqual([mapa('earth', '_1024'), mapa('moon', '_1024')]);
  });

  it('piso e teto nos MESMOS arquivos (Titã: o maior mapa cabe no piso): um lote só', async () => {
    const larguras = MANIFEST.entradas
      .filter((e) => e.corpo === 'titan' && e.canal === 'map')
      .map((e) => e.larguraPx);
    expect(Math.max(...larguras)).toBeLessThanOrEqual(PISO_DA_TELA_PX);
    const f = bancadaDaFila();
    const tita = f.casa('titan');
    tita.aoTick(foco, 0, Infinity);
    await f.entregar('titan');
    // o pouso já é o teto: nada a subir, nada carregando
    expect(tita.pronta).toBe(true);
    expect(tita.degrauNaTela).toBe(8192);
    expect(tita.carregando).toBe(false);
    for (let i = 0; i < 5; i++) tita.aoTick(foco, 0, Infinity);
    await f.respirar();
    expect(f.pedidos).toHaveLength(1);
  });
});
