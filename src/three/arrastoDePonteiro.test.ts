// Serve: chão — o segundo dedo não contamina o gesto, cancelar solta a cena, só o botão principal arrasta, e o clique curto distingue dedo de mouse
// ============================================================
// OS QUATRO DEFEITOS DE PONTEIRO, um oráculo cada. Todos confirmados
// por auditoria em 2026-08-12 e fechados em 2026-08-13.
//
// O arquivo tem TRÊS camadas, e as três precisam existir:
//
//  1. A MÁQUINA (`ArrastoDePonteiro`) — a decisão pura, sem DOM. É onde
//     as regras moram e onde elas são exercidas nos casos difíceis.
//  2. A FIAÇÃO DO VOO LIVRE — o `FreeRoam` de verdade, construído sobre
//     canvas/window/document de mentira que guardam os listeners. Aqui
//     os eventos são DISPARADOS e quem responde é a CÂMERA: conserto
//     arrancado da máquina OU da fiação derruba estes testes. Sem esta
//     camada, "a máquina está certa" não provaria que alguém a chama.
//
// NENHUM destes consertos toca as 22 vistas oficiais: elas são
// capturadas sem toque, sem botão direito e sem gesto cancelado, e o
// cursor não entra em captura de tela nem ocupa espaço de layout.
// ============================================================
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ArrastoDePonteiro,
  BOTAO_PRINCIPAL,
  CLIQUE_MS,
  CLIQUE_MS_DEDO,
  CLIQUE_PX,
  CLIQUE_PX_DEDO,
  janelaDeClique,
  limiarDeClique,
  aindaEhToque,
} from './arrastoDePonteiro';
import type { ToqueDePonteiro } from './arrastoDePonteiro';

/** um evento de ponteiro com o mínimo que a decisão lê */
const toque = (
  pointerId: number,
  clientX: number,
  clientY: number,
  button = BOTAO_PRINCIPAL,
  pointerType?: string
): ToqueDePonteiro => ({ pointerId, button, clientX, clientY, pointerType });

// ------------------------------------------------------------
// 1. A MÁQUINA
// ------------------------------------------------------------
describe('ArrastoDePonteiro — o dono do gesto (defeito 1: multitoque)', () => {
  it('o segundo dedo NÃO move: o passo dele vem null', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.mover(toque(1, 110, 100), 1)).toEqual({ dx: 10, dy: 0 });
    // 200 px de separação × 0,0022 rad/px = 0,44 rad = 25° num evento
    // só, e 25° cabem no grampo de ±70° do Atlas: nada segurava
    expect(a.mover(toque(2, 310, 100), 1)).toBeNull();
  });

  it('e não contamina nem o passo SEGUINTE do dedo dono', () => {
    // a armadilha sutil: bastaria o intruso atualizar a última posição
    // para o próximo dx do dono sair com os 600 px do intruso dentro
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    a.mover(toque(2, 700, 700), 1);
    // 10 px, que é o primeiro passo do dono a cruzar a janela do toque:
    // contaminado, este dx sairia −590 em vez de 10
    expect(a.mover(toque(1, 110, 100), 1)).toEqual({ dx: 10, dy: 0 });
  });

  it('o segundo dedo NÃO rearma o relógio do clique curto', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    a.mover(toque(1, 400, 400), 1); // 600 px: isto é arrasto, não clique
    // sem o dono, este `comecar` zerava `andou` e `desde` — e o soltar
    // seguinte virava "clique curto", que no Atlas foca outro nome,
    // desce um degrau da escada e reescreve o `?foco=`
    expect(a.comecar(toque(2, 100, 100), 10)).toBe(false);
    expect(a.percorrido).toBe(600);
    expect(a.soltar(toque(1, 400, 400), 20)).toBe(false);
  });

  it('levantar o segundo dedo não encerra o arrasto do primeiro', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.soltar(toque(2, 100, 100), 10)).toBe(false);
    expect(a.ativo).toBe(true);
    expect(a.mover(toque(1, 130, 100), 1)).toEqual({ dx: 30, dy: 0 });
  });

  it('só o dono encerra — e depois dele o gesto acabou para todos', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.soltar(toque(1, 100, 100), 10)).toBe(true);
    expect(a.ativo).toBe(false);
    expect(a.mover(toque(1, 900, 900), 1)).toBeNull();
  });
});

describe('ArrastoDePonteiro — gesto cancelado (defeito 2)', () => {
  it('cancelar encerra: o ponteiro solto para de girar a cena', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.cancelar(toque(1, 100, 100))).toBe(true);
    expect(a.ativo).toBe(false);
    // sem este tratador o `pointerup` NUNCA chegava (gesto do iOS, palma
    // rejeitada, janela trocada com o botão preso) e a cena seguia
    // girando com o ponteiro solto até a página ser recarregada
    expect(a.mover(toque(1, 900, 900), 1)).toBeNull();
  });

  it('cancelar NÃO é clique: gesto abortado pelo sistema não foca nada', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    a.cancelar(toque(1, 100, 100)); // curto no espaço e no tempo…
    // …e mesmo assim o `soltar` que vier depois não devolve clique:
    // não há mais dono, e o cancelar já consumiu o gesto
    expect(a.soltar(toque(1, 100, 100), 1)).toBe(false);
  });

  it('cancelamento de OUTRO ponteiro não mata o gesto do dono', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.cancelar(toque(2, 100, 100))).toBe(false);
    expect(a.ativo).toBe(true);
  });

  it('esquecer larga o gesto sem evento — troca de modo, teardown, HMR', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    a.esquecer();
    expect(a.ativo).toBe(false);
    expect(a.mover(toque(1, 900, 900), 1)).toBeNull();
  });
});

describe('ArrastoDePonteiro — botão principal (defeito 3)', () => {
  it('o botão direito não abre gesto nenhum', () => {
    const a = new ArrastoDePonteiro();
    expect(a.comecar(toque(1, 100, 100, 2), 0)).toBe(false);
    expect(a.ativo).toBe(false);
    expect(a.mover(toque(1, 400, 100), 1)).toBeNull();
  });

  it('nem o do meio, nem os dois laterais', () => {
    for (const botao of [1, 3, 4]) {
      const a = new ArrastoDePonteiro();
      expect(a.comecar(toque(1, 0, 0, botao), 0), `botão ${botao}`).toBe(false);
    }
  });

  it('o principal (mouse esquerdo, toque e caneta em contato) abre', () => {
    const a = new ArrastoDePonteiro();
    expect(a.comecar(toque(1, 0, 0, BOTAO_PRINCIPAL), 0)).toBe(true);
  });
});

describe('ArrastoDePonteiro — o clique curto continua o de sempre', () => {
  it('curto no espaço E no tempo', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 1000);
    a.mover(toque(1, 102, 101), 1001); // 3 px < 6
    expect(a.soltar(toque(1, 102, 101), 1000 + CLIQUE_MS - 1)).toBe(true);
  });

  it('andou demais: é arrasto', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    a.mover(toque(1, 100 + CLIQUE_PX, 100), 1);
    expect(a.soltar(toque(1, 100 + CLIQUE_PX, 100), 1)).toBe(false);
  });

  it('demorou demais: é segurar', () => {
    const a = new ArrastoDePonteiro();
    a.comecar(toque(1, 100, 100), 0);
    expect(a.soltar(toque(1, 100, 100), CLIQUE_MS)).toBe(false);
  });

  it('os limiares são os dois de sempre — 6 px e 400 ms', () => {
    expect(CLIQUE_PX).toBe(6);
    expect(CLIQUE_MS).toBe(400);
  });

  it('...mas o DEDO não é o mouse: 16 px de quarteirão e 500 ms', () => {
    // 6 px é tolerância de MÃO SOBRE BOTÃO; um dedo apoia e escorrega
    // muito mais que isso, e com a régua de mouse tocar num nome no
    // telefone virava arrasto — o céu não respondia ao toque. 16 são os
    // 8 px de `touchSlop` do Chrome em CADA eixo, na régua de
    // quarteirão que esta classe usa; 500 ms é o long-press das DUAS
    // plataformas (Android e iOS), e 400 é o número do mouse.
    expect(limiarDeClique('touch')).toBe(CLIQUE_PX_DEDO);
    expect(janelaDeClique('touch')).toBe(CLIQUE_MS_DEDO);
    expect(CLIQUE_PX_DEDO).toBe(16);
    expect(CLIQUE_MS_DEDO).toBe(500);
    // mouse, caneta e evento sem tipo ficam com os de sempre — a caneta
    // apoia numa ponta, como o mouse num botão
    for (const tipo of ['mouse', 'pen', undefined]) {
      expect(limiarDeClique(tipo)).toBe(CLIQUE_PX);
      expect(janelaDeClique(tipo)).toBe(CLIQUE_MS);
    }

    // e os limiares são os do GESTO: quem decide é o `pointerType` do
    // `pointerdown`, guardado no dono
    const dedo = new ArrastoDePonteiro();
    dedo.comecar(toque(1, 100, 100, BOTAO_PRINCIPAL, 'touch'), 0);
    dedo.mover(toque(1, 106, 106, BOTAO_PRINCIPAL, 'touch'), 1); // 12 de quarteirão
    expect(dedo.soltar(toque(1, 106, 106, BOTAO_PRINCIPAL, 'touch'), CLIQUE_MS)).toBe(true);
    // o MESMO gesto com o mouse é arrasto, e continua sendo
    const mouse = new ArrastoDePonteiro();
    mouse.comecar(toque(1, 100, 100), 0);
    mouse.mover(toque(1, 106, 106), 1);
    expect(mouse.soltar(toque(1, 106, 106), 1)).toBe(false);
    // 16 já é arrasto até para o dedo — o limiar é estrito nos dois
    const longe = new ArrastoDePonteiro();
    longe.comecar(toque(1, 100, 100, BOTAO_PRINCIPAL, 'touch'), 0);
    longe.mover(toque(1, 100 + CLIQUE_PX_DEDO, 100, BOTAO_PRINCIPAL, 'touch'), 1);
    expect(longe.soltar(toque(1, 116, 100, BOTAO_PRINCIPAL, 'touch'), 1)).toBe(false);
    // ...e 500 ms já é segurar
    const demorou = new ArrastoDePonteiro();
    demorou.comecar(toque(1, 100, 100, BOTAO_PRINCIPAL, 'touch'), 0);
    expect(demorou.soltar(toque(1, 100, 100, BOTAO_PRINCIPAL, 'touch'), CLIQUE_MS_DEDO))
      .toBe(false);
  });

  it('A JANELA DO TOQUE: enquanto o gesto ainda pode ser clique, a cena não anda', () => {
    // MEDIDO a 390×844 em 2026-08-23: sem ela, 12 px de tremor de dedo
    // arrastavam os rótulos até 21,5 px na tela ANTES de a soltura
    // decidir que aquilo era um toque — o dedo pousava num nome e
    // soltava em cima de outro. Escolher o objeto errado é pior que não
    // escolher.
    //
    // UM LIMIAR SÓ para as duas perguntas (item 102, P2): «isto move a
    // cena?» é «isto ainda pode ser um clique?» ao contrário. Dois
    // números abririam a faixa em que o gesto faz as DUAS coisas.
    expect(aindaEhToque(CLIQUE_PX_DEDO - 1, CLIQUE_MS_DEDO - 1, 'touch')).toBe(true);
    expect(aindaEhToque(CLIQUE_PX_DEDO, 0, 'touch')).toBe(false);
    expect(aindaEhToque(0, CLIQUE_MS_DEDO, 'touch')).toBe(false);
    for (const tipo of ['mouse', 'pen', undefined]) {
      expect(aindaEhToque(CLIQUE_PX - 1, CLIQUE_MS - 1, tipo)).toBe(true);
      expect(aindaEhToque(CLIQUE_PX, 0, tipo)).toBe(false);
      expect(aindaEhToque(0, CLIQUE_MS, tipo)).toBe(false);
    }

    const dedo = new ArrastoDePonteiro();
    dedo.comecar(toque(1, 100, 100, BOTAO_PRINCIPAL, 'touch'), 0);
    // dentro da janela: o percurso conta, o passo não sai
    expect(dedo.mover(toque(1, 104, 104, BOTAO_PRINCIPAL, 'touch'), 1)).toBeNull(); // 8
    expect(dedo.mover(toque(1, 106, 106, BOTAO_PRINCIPAL, 'touch'), 1)).toBeNull(); // 12
    expect(dedo.percorrido).toBe(12);
    // o passo que ATRAVESSA a janela sai com o que ELE andou, e os 12 que
    // ela comeu são descartados: o trecho abaixo do limiar pertence ao
    // TOQUE, e despejá-lo de uma vez seria o arranco que o P2 mata
    expect(dedo.mover(toque(1, 116, 106, BOTAO_PRINCIPAL, 'touch'), 1)).toEqual({ dx: 10, dy: 0 });
    expect(dedo.soltar(toque(1, 116, 106, BOTAO_PRINCIPAL, 'touch'), 1)).toBe(false);
  });

  it('...e no MOUSE, desde 26/08, o primeiro pixel também não dá tranco', () => {
    // ERA O DEFEITO 4 do item 102: no NASA Eyes o delta é zero à força
    // enquanto o gesto cabe na janela, para QUALQUER ponteiro; aqui a
    // mesa andava desde o primeiro pixel, e o mesmo gesto podia mover a
    // cena E ainda virar clique que re-mira a câmera.
    const mouse = new ArrastoDePonteiro();
    mouse.comecar(toque(1, 100, 100), 0);
    expect(mouse.mover(toque(1, 101, 100), 1)).toBeNull();
    expect(mouse.mover(toque(1, 103, 100), 2)).toBeNull(); // 3 de quarteirão
    // ...e o gesto que desiste aqui continua sendo um clique
    expect(mouse.soltar(toque(1, 103, 100), 3)).toBe(true);

    // o que CRUZA entrega o próprio passo, não o acumulado: 3 px comidos
    // + 5 px andados devolvem 5, e é isso que sai liso
    const cruza = new ArrastoDePonteiro();
    cruza.comecar(toque(1, 100, 100), 0);
    expect(cruza.mover(toque(1, 103, 100), 1)).toBeNull();
    expect(cruza.mover(toque(1, 108, 100), 2)).toEqual({ dx: 5, dy: 0 });
    expect(cruza.percorrido).toBe(8);
  });

  it('a metade TEMPO da janela: segurar para girar devagar continua existindo', () => {
    // sem ela, um gesto que ficasse para sempre abaixo do limiar nunca
    // moveria a cena — e girar devagar é gesto legítimo, não tremor
    const devagar = new ArrastoDePonteiro();
    devagar.comecar(toque(1, 100, 100), 0);
    expect(devagar.mover(toque(1, 102, 100), CLIQUE_MS - 1)).toBeNull();
    // passada a janela, o gesto já não é clique de ninguém e move a cena
    // por menos de um pixel
    expect(devagar.mover(toque(1, 103, 100), CLIQUE_MS)).toEqual({ dx: 1, dy: 0 });
    expect(devagar.soltar(toque(1, 103, 100), CLIQUE_MS + 1)).toBe(false);
  });
});

// ------------------------------------------------------------
// 2. A FIAÇÃO DO VOO LIVRE — eventos de verdade, câmera de verdade
// ------------------------------------------------------------

/** alvo de eventos de mentira: guarda os listeners e os dispara */
class Barramento {
  private ouvintes = new Map<string, Set<(e: unknown) => void>>();
  addEventListener(tipo: string, fn: (e: unknown) => void) {
    let s = this.ouvintes.get(tipo);
    if (!s) this.ouvintes.set(tipo, (s = new Set()));
    s.add(fn);
  }
  removeEventListener(tipo: string, fn: (e: unknown) => void) {
    this.ouvintes.get(tipo)?.delete(fn);
  }
  /** quantos ouvintes deste tipo — é como se confere o `dispose` */
  quantos(tipo: string): number {
    return this.ouvintes.get(tipo)?.size ?? 0;
  }
  emitir(tipo: string, evento: unknown) {
    for (const fn of [...(this.ouvintes.get(tipo) ?? [])]) fn(evento);
  }
}

const janela = Object.assign(new Barramento(), {
  // `world/galaxy.ts` lê `window.location.search` NO TOPO do módulo (os
  // knobs de `?tune=`) — mesmo stub de `cameraRig.test.ts`. Busca vazia
  // é o que o app carrega sem parâmetro nenhum.
  location: { search: '' },
  // 1000×800 para o clique curto cair em (0,5 · 0,5) com números redondos
  innerWidth: 1000,
  innerHeight: 800,
});
const documento = Object.assign(new Barramento(), { pointerLockElement: null });
Object.assign(globalThis, { window: janela, document: documento });

// dinâmico: import estático é içado e rodaria ANTES dos stubs acima
const { FreeRoam } = await import('./cinematic/cameraRig');

type Rig = InstanceType<typeof FreeRoam>;

/**
 * Toda bancada viva. Os listeners do rig moram na `janela` COMPARTILHADA
 * (é o que o `FreeRoam` faz no app), então uma bancada que sobrevivesse
 * ao próprio teste ouviria os eventos do teste seguinte — e um oráculo
 * que depende de quem está ouvindo não é oráculo.
 */
const bancadas: Rig[] = [];
afterEach(() => {
  while (bancadas.length) bancadas.pop()?.dispose();
});

/**
 * Voo livre pronto para receber eventos: câmera parada, sem visita, sem
 * tecla, com o slerp de entrada JÁ dissolvido (`snapCanonical`). Assim o
 * único movimento possível da câmera entre dois `update` é o que o
 * ponteiro mandar — qualquer giro medido abaixo é do gesto, e só dele.
 */
function bancada() {
  const canvas = new Barramento();
  const cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 1000);
  cam.position.set(10, 0, 0);
  const rig = new FreeRoam(canvas as unknown as HTMLCanvasElement, cam);
  bancadas.push(rig);
  rig.enabled = true;
  rig.syncFromCamera();
  rig.snapCanonical();
  const toques: [number, number][] = [];
  rig.onTap = (x, y) => toques.push([x, y]);
  /** para onde a câmera olha depois de aplicar um quadro */
  const mira = () => {
    rig.update(1 / 60);
    return cam.getWorldDirection(new THREE.Vector3());
  };
  return {
    rig,
    cam,
    toques,
    mira,
    roda: (deltaY: number) => canvas.emitir('wheel', { deltaY, deltaMode: 0 }),
    down: (e: ToqueDePonteiro) => canvas.emitir('pointerdown', e),
    move: (e: ToqueDePonteiro) => janela.emitir('pointermove', e),
    up: (e: ToqueDePonteiro) => janela.emitir('pointerup', e),
    cancel: (e: ToqueDePonteiro) => janela.emitir('pointercancel', e),
    perdeuCaptura: (e: ToqueDePonteiro) => janela.emitir('lostpointercapture', e),
  };
}

/**
 * A MIRA NÃO SE MEXEU — bit a bit, não "quase". Com o gesto filtrado,
 * `update` recomputa a orientação dos MESMOS yaw/pitch, da MESMA
 * posição: o resultado tem de ser o double idêntico. Um `angleTo` com
 * tolerância aceitaria erro de arredondamento como "não girou", e é
 * justamente aí que um filtro meio feito se esconderia.
 */
const imovel = (a: THREE.Vector3, b: THREE.Vector3) =>
  Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);

/** o ganho do olhar, o de sempre: 0,0022 rad por pixel (`girar()`) */
const RAD_POR_PX = 0.0022;

/**
 * O ORÁCULO DO GIRO, fechado. A câmera da bancada nasce em (10,0,0)
 * olhando para −Z, então no referencial galáctico o pitch dela é
 * asin(−Nz) — Nz é a componente do polo galáctico, os mesmos três
 * literais do `cameraRig.ts`, normalizados como lá.
 *
 * Um giro de YAW de Δ nessa latitude não abre Δ na esfera: abre
 * acos(cos²p·cosΔ + sin²p), que a pequenos ângulos vale Δ·cos(p) ≈
 * 0,890·Δ e já foge disso em 8e-5 rad aos 100 px. Por isso a conta vai
 * inteira, e não pela aproximação linear.
 *
 * Medir o valor EXATO (a 5e-10 rad), e não só "girou alguma coisa", é o
 * que prova que os 200 px do intruso não vazaram NEM PARCIALMENTE para
 * dentro do passo do dono — um filtro meio feito passaria por um
 * `toBeGreaterThan`.
 */
const POLO_Z = 0.4559837762 / Math.hypot(-0.867666149, -0.1980763734, 0.4559837762);
const SEN2_PITCH = POLO_Z ** 2;
const giroDe = (px: number) =>
  Math.acos(
    THREE.MathUtils.clamp(
      (1 - SEN2_PITCH) * Math.cos(px * RAD_POR_PX) + SEN2_PITCH,
      -1,
      1
    )
  );

describe('FreeRoam — a fiação: dois dedos não trocam o enquadramento', () => {
  it('o pointermove do 2º dedo gira ZERO (antes: 0,44 rad num evento só)', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    const inicio = b.mira();
    b.move(toque(1, 510, 400)); // o dono gira: 10 px × 0,0022 = 0,022 rad
    const doDono = b.mira();
    expect(inicio.angleTo(doDono)).toBeCloseTo(giroDe(10), 9);
    b.move(toque(2, 710, 400)); // o intruso, 200 px ao lado
    expect(imovel(doDono, b.mira())).toBe(true);
  });

  it('o 2º dedo pousando e saindo não dispara visita nenhuma', () => {
    const b = bancada();
    b.down(toque(1, 100, 100));
    b.move(toque(1, 400, 400)); // 600 px de arrasto: ninguém clicou
    b.down(toque(2, 100, 100));
    b.up(toque(2, 100, 100));
    // sem o dono, `andou` e `desde` tinham acabado de ser zerados pelo
    // 2º dedo, e este `up` virava clique curto → mini-viagem sem pedido
    expect(b.toques).toEqual([]);
  });

  it('e o dedo que ficou continua arrastando depois disso', () => {
    const b = bancada();
    b.down(toque(1, 100, 100));
    b.down(toque(2, 700, 700));
    b.up(toque(2, 700, 700)); // antes: matava o arrasto do dedo 1
    const antes = b.mira();
    b.move(toque(1, 200, 100));
    expect(antes.angleTo(b.mira())).toBeCloseTo(giroDe(100), 9);
  });
});

describe('FreeRoam — a fiação: gesto cancelado não fica preso', () => {
  it('pointercancel encerra: o ponteiro solto para de girar a cena', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    const antes = b.mira();
    b.move(toque(1, 520, 400));
    const girado = b.mira();
    expect(antes.angleTo(girado)).toBeCloseTo(giroDe(20), 9);
    b.cancel(toque(1, 520, 400));
    b.move(toque(1, 900, 400)); // 380 px com o ponteiro solto
    expect(imovel(girado, b.mira())).toBe(true);
  });

  it('lostpointercapture faz o mesmo — é o único aviso do toque com captura implícita', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    const antes = b.mira();
    b.perdeuCaptura(toque(1, 500, 400));
    b.move(toque(1, 900, 400));
    expect(imovel(antes, b.mira())).toBe(true);
  });

  it('gesto cancelado não vira clique curto', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    b.cancel(toque(1, 500, 400));
    b.up(toque(1, 500, 400));
    expect(b.toques).toEqual([]);
  });
});

describe('FreeRoam — a fiação: só o botão principal voa', () => {
  it('arrastar com o botão direito não gira a cena', () => {
    const b = bancada();
    b.down(toque(1, 100, 100, 2));
    const antes = b.mira();
    b.move(toque(1, 400, 100)); // 300 px com o direito apertado
    expect(imovel(antes, b.mira())).toBe(true);
  });

  it('e soltar o direito não dispara visita', () => {
    const b = bancada();
    b.down(toque(1, 100, 100, 2));
    b.up(toque(1, 100, 100, 2));
    expect(b.toques).toEqual([]);
  });

  it('o esquerdo continua girando como sempre', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    const antes = b.mira();
    b.move(toque(1, 600, 400));
    expect(antes.angleTo(b.mira())).toBeCloseTo(giroDe(100), 9);
  });

  it('e o clique curto do esquerdo continua virando visita', () => {
    const b = bancada();
    b.down(toque(1, 500, 400));
    b.up(toque(1, 500, 400));
    // a mira vai em FRAÇÃO de tela: 500/1000 e 400/800
    expect(b.toques).toEqual([[0.5, 0.5]]);
  });
});

describe('FreeRoam — o teardown leva TODOS os listeners do gesto', () => {
  it('as duas saídas novas saem no dispose (o HMR do vite chama isto por salvamento)', () => {
    const antesCancel = janela.quantos('pointercancel');
    const antesPerda = janela.quantos('lostpointercapture');
    const b = bancada();
    expect(janela.quantos('pointercancel')).toBe(antesCancel + 1);
    expect(janela.quantos('lostpointercapture')).toBe(antesPerda + 1);
    b.rig.dispose();
    expect(janela.quantos('pointercancel')).toBe(antesCancel);
    expect(janela.quantos('lostpointercapture')).toBe(antesPerda);
  });
});

describe('FreeRoam — a velocidade (29/12)', () => {
  it('a roda conta o tamanho do giro: 30 eventos miúdos de touchpad valem um estalo e pouco', () => {
    const { rig, roda } = bancada();
    const antes = rig.velocidade;
    for (let i = 0; i < 30; i++) roda(-4);
    expect(rig.velocidade / antes).toBeCloseTo(1.18 ** 1.2, 9);
    for (let i = 0; i < 30; i++) roda(4);
    expect(rig.velocidade).toBeCloseTo(antes, 9);
  });

  it('quem chega acelerado a um mundo freia com a altura e não o atravessa', () => {
    const { rig, cam, roda } = bancada();
    const centro = cam.position.clone().add(cam.getWorldDirection(new THREE.Vector3()));
    rig.alturaSobreOMundo = (p) => Math.abs(p.distanceTo(centro) - 0.1);
    roda(-1500);
    janela.emitir('keydown', { code: 'KeyW', target: null });
    for (let i = 0; i < 600; i++) {
      rig.update(1 / 60);
      expect(cam.position.distanceTo(centro)).toBeGreaterThan(0.1 - 1e-9);
    }
    expect(cam.position.distanceTo(centro)).toBeCloseTo(0.1, 3);
  });
});

describe('FreeRoam — tecla presa não sobrevive', () => {
  // `target: null`: a tecla não veio de um controle (o canvas tem o foco)
  const tecla = (code: string) => ({ code, target: null });
  /** a câmera nasceu parada em (10,0,0): sem tecla segurada, ela fica lá */
  const parada = (cam: THREE.PerspectiveCamera) => cam.position.equals(new THREE.Vector3(10, 0, 0));

  it('a janela perde o foco com W segurado: a nave não sai voando sozinha', () => {
    const b = bancada();
    janela.emitir('keydown', tecla('KeyW'));
    janela.emitir('blur', {});
    b.mira();
    expect(parada(b.cam)).toBe(true);
    b.rig.dispose();
    expect(janela.quantos('blur')).toBe(0);
  });

  it('W apertado com o voo desligado não fica guardado para quando ele religar', () => {
    const b = bancada();
    b.rig.enabled = false;
    janela.emitir('keydown', tecla('KeyW'));
    b.rig.enabled = true;
    b.mira();
    expect(parada(b.cam)).toBe(true);
  });
});

describe('FreeRoam — pilotar com os dedos (30/12)', () => {
  const dedo = (pointerId: number, clientX: number, clientY = 400) => ({
    pointerId, button: 0, clientX, clientY, pointerType: 'touch',
  });
  /** dois dedos pousam a 100 px um do outro e vão até `px` de distância */
  const alavanca = (b: ReturnType<typeof bancada>, px: number) => {
    b.down(dedo(1, 450));
    b.down(dedo(2, 550));
    b.move(dedo(1, 500 - px / 2));
    b.move(dedo(2, 500 + px / 2));
  };
  const voar = (b: ReturnType<typeof bancada>, quadros: number) => {
    for (let i = 0; i < quadros; i++) b.rig.update(1 / 60);
  };
  const frente = (b: ReturnType<typeof bancada>) => {
    const de = b.cam.position.clone();
    const mira = b.cam.getWorldDirection(new THREE.Vector3());
    return () => b.cam.position.clone().sub(de).dot(mira);
  };

  it('abrir avança, fechar recua, e quanto maior o gesto mais rápido', () => {
    const andou = [130, 200, 280].map((px) => {
      const b = bancada();
      const quanto = frente(b);
      alavanca(b, px);
      voar(b, 30);
      return quanto();
    });
    expect(andou[0]).toBeGreaterThan(0);
    expect(andou[1]).toBeGreaterThan(andou[0] * 5);
    expect(andou[2]).toBeGreaterThan(andou[1] * 5);
    const b = bancada();
    const quanto = frente(b);
    alavanca(b, 40);
    voar(b, 30);
    expect(quanto()).toBeLessThan(0);
    expect(b.toques).toEqual([]);
  });

  it('os dedos parados seguem voando; dentro da folga do toque nada anda', () => {
    const b = bancada();
    alavanca(b, 112);
    voar(b, 60);
    expect(b.cam.position.x).toBe(10);
    expect(b.rig.animando).toBe(false);
    b.move(dedo(2, 650));
    voar(b, 60);
    expect(b.rig.pilotagem?.avanca).toBe(true);
    janela.emitir('resize', {}); // a barra do navegador: a largura é a mesma
    voar(b, 60);
    expect(b.rig.pilotagem).not.toBeNull();
    expect(b.rig.animando).toBe(true);
  });

  it.each([
    ['levantar um dedo', (b: ReturnType<typeof bancada>) => b.up(dedo(2, 640))],
    ['o sistema cancelar um dedo', (b: ReturnType<typeof bancada>) => b.cancel(dedo(1, 360))],
    ['a captura cair', (b: ReturnType<typeof bancada>) => b.perdeuCaptura(dedo(1, 360))],
    ['a janela perder o foco', () => janela.emitir('blur', {})],
    ['virar o aparelho', () => {
      janela.innerWidth = 800;
      janela.emitir('resize', {});
      janela.innerWidth = 1000;
    }],
    ['a aba sumir', () => documento.emitir('visibilitychange', {})],
    ['um terceiro dedo', (b: ReturnType<typeof bancada>) => b.down(dedo(3, 500))],
  ])('para de vez ao %s', (_nome, solta) => {
    const b = bancada();
    alavanca(b, 280);
    voar(b, 30);
    solta(b);
    voar(b, 90);
    const parou = b.cam.position.clone();
    voar(b, 30);
    expect(b.cam.position.equals(parou)).toBe(true);
    expect(b.rig.animando).toBe(false);
    expect(b.toques).toEqual([]);
  });

  it('sair do voo com os dedos na tela não deixa movimento guardado para a volta', () => {
    const b = bancada();
    alavanca(b, 280);
    voar(b, 30);
    b.rig.enabled = false;
    b.rig.syncFromCamera();
    b.rig.enabled = true;
    const volta = b.cam.position.clone();
    b.move(dedo(2, 700));
    voar(b, 60);
    expect(b.cam.position.equals(volta)).toBe(true);
  });

  it('descendo com tudo, freia com a altura, para no chão e sabe subir de volta', () => {
    const b = bancada();
    const centro = b.cam.position.clone().addScaledVector(b.cam.getWorldDirection(new THREE.Vector3()), 1);
    b.rig.alturaSobreOMundo = (p) => Math.abs(p.distanceTo(centro) - 0.1);
    alavanca(b, 700);
    let menor = Infinity;
    for (let i = 0; i < 900; i++) {
      b.rig.update(1 / 20);
      menor = Math.min(menor, b.cam.position.distanceTo(centro) - 0.1);
    }
    expect(menor).toBeGreaterThan(0);
    expect(menor).toBeLessThan(1e-9);
    b.move(dedo(1, 495));
    b.move(dedo(2, 505));
    for (let i = 0; i < 900; i++) b.rig.update(1 / 20);
    expect(b.cam.position.distanceTo(centro) - 0.1).toBeGreaterThan(menor * 1000);
  });

  it('um dedo leva o céu junto, do tamanho do gesto; os dois juntos olham sem parar de voar', () => {
    const b = bancada();
    b.cam.updateMatrixWorld();
    const estrela = b.cam.position.clone().addScaledVector(b.cam.getWorldDirection(new THREE.Vector3()), 100);
    const naTela = () => {
      b.rig.update(1 / 60);
      b.cam.updateMatrixWorld();
      const p = estrela.clone().project(b.cam);
      return { x: (p.x * 1000 * (b.cam.aspect * 800)) / 1000 / 2, y: (-p.y * 800) / 2 };
    };
    const antes = naTela();
    b.down(dedo(1, 300, 300));
    b.move(dedo(1, 320, 300)); // a folga do toque
    b.move(dedo(1, 360, 330));
    const depois = naTela();
    expect(depois.x - antes.x).toBeCloseTo(60, -1);
    expect(depois.y - antes.y).toBeCloseTo(30, -1);
    b.up(dedo(1, 360, 330));

    alavanca(b, 200);
    const mira = b.mira();
    b.move(dedo(1, 440));
    expect(b.mira().angleTo(mira)).toBeLessThan(1e-6); // só um andou: ninguém virou
    b.move(dedo(2, 640));
    expect(b.mira().angleTo(mira)).toBeGreaterThan(0.02);
    expect(b.rig.pilotagem?.avanca).toBe(true);
  });

  it('dois dedos tomam a câmera da visita e já pilotam no mesmo gesto', () => {
    const b = bancada();
    b.rig.startVisit({ pos: new THREE.Vector3(500, 0, 0), arriveDist: 1 });
    voar(b, 10);
    alavanca(b, 105);
    voar(b, 1);
    expect(b.rig.pilotagem).toBeNull(); // na folga a visita segue
    b.move(dedo(2, 700));
    voar(b, 30);
    expect(b.rig.pilotagem?.avanca).toBe(true);
    b.up(dedo(2, 700));
    voar(b, 90);
    expect(b.rig.animando).toBe(false);
  });
});
