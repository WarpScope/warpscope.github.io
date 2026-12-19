// Serve: dono — o filme cumpre o corte editorial e a composição que ele aprovou, do arranque ao pouso em casa
// ============================================================
// Oráculo do VOO NO DOMÍNIO PROFUNDO (Onda 4, fase 2 — decisão D6) e
// da varredura do ROTEIRO INTEIRO.
//
// Duas afirmações:
//  1. acima do limiar do sistema solar a velocidade de entrada do voo
//     livre é o MESMO double de antes da Onda 4 (oráculo: a fórmula
//     antiga reescrita aqui, do commit em que ela vivia inline no
//     `syncFromCamera`);
//  2. o filme, DEPOIS DA ABERTURA, fica acima desse limiar — e por isso
//     os planos de corte e a velocidade saem bit a bit idênticos em
//     cada instante dele.
//
// A SEGUNDA AFIRMAÇÃO MUDOU NA F3, e a mudança é a fase. Até
// 2026-08-13 o filme INTEIRO ficava acima do limiar, porque a abertura
// era filmada a 13.027 UA de um Sol 487.441× maior. Agora ela é filmada
// a 5,74 raios solares do Sol de verdade, e os primeiros ~20 s do filme
// atravessam o domínio profundo de ponta a ponta — 6,65 décadas de
// distância. O que este arquivo ganhou junto é O JUIZ DA TRAJETÓRIA:
// a prova de que essa descida não tem salto, medida no tamanho aparente
// do Sol entre quadros consecutivos.
//
// A varredura do roteiro mora AQUI, e não em `lodStellar.test.ts`,
// porque quem sabe as posições é o `Journey`, o vizinho deste arquivo.
// Não se instancia `FreeRoam` (o construtor pede canvas e `window`): o
// que se testa é a conta, que é pura — mesmo precedente de
// `stellarBody.test.ts`.
// ============================================================
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIMIAR_SISTEMA_SOLAR_PC, RAIO_SOL_PC } from '../escala';
import { diametroAparentePx } from '../world/corpos/corpos';
import { farPlanePc, nearPlanePc } from '../core/engine';
import type { Shot } from './lerSequencia';

// STUB MÍNIMO DE `window`: `journey.ts` importa `world/galaxy.ts`, que lê
// `window.location.search` NO TOPO do módulo (os knobs de `?tune=`), e o
// vitest roda em `node`. Por isso os três imports abaixo são DINÂMICOS —
// import estático é içado e rodaria ANTES do stub, e `cameraRig.ts`
// também cai nessa rede (ele importa o `Journey`). Nada aqui depende dos
// knobs: busca vazia é o que o app carrega sem parâmetro nenhum.
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const {
  ERROS_ATE_DESISTIR,
  EstadoDaCaptura,
  JourneyRig,
  RODA_MIN_PC_POR_S,
  VOO_MIN_PC_POR_S,
  cimaDoFilme,
  galacticUp,
  pisoDaRoda,
  velocidadeDeVoo,
} = await import('./cameraRig');
const {
  Journey,
  SAIDA_DA_LEGENDA_S,
  ENTRADA_DA_LEGENDA_S,
  auditarRoteiro,
} = await import('./journey');
const { CAPTURE_T, REVEAL_T, T_DO_TAKE } = await import('./filmes/galactico/montar');
const {
  D_ABERTURA_PC,
  D_SAIDA_PC,
  DECADAS_DA_ABERTURA,
  distanciaDaAbertura,
} = await import('./filmes/galactico/atos/abertura');
const { TERRA_PC, LUA_PC } = await import('./filmes/galactico/atos/volta');
const { GAL } = await import('../world/galaxy');
const { still } = await import('./movimentos');

/** A fórmula ANTIGA, verbatim da linha que vivia no `syncFromCamera`. */
const velocidadeAntiga = (d: number) => THREE.MathUtils.clamp(d * 0.02, 2, 600);
const nearAntigo = (d: number) => THREE.MathUtils.clamp(d * 0.004, 0.001, 40);
const farAntigo = (d: number) => THREE.MathUtils.clamp(d * 12, 60000, 400000);

/** As onze vistas por `?pos=` do `ab-identidade`, |pos| em pc. */
const VISTAS_POS: readonly (readonly [string, number])[] = [
  ['soldisco', 0.1],
  ['solrampa', 0.25],
  ['solestouro', 0.32],
  ['solestrela', 0.5],
  ['hero200', 352.67182647915047],
  ['hero600', 752.6718049107726],
  ['hero950', 1102.671756611173],
  ['hero8', 144.67177658942327],
  ['ua500', 0.0024241],
  ['ua150', 0.00072722],
  ['ua40', 0.00019393],
];

/** 0,05 → 40.000 pc */
const ACIMA: number[] = [];
for (let i = 0; i <= 2000; i++) ACIMA.push(LIMIAR_SISTEMA_SOLAR_PC + i * 0.0001);
for (let i = 1; i <= 1000; i++) ACIMA.push(i * 0.05);
for (let i = 1; i <= 1000; i++) ACIMA.push(i * 40);

const UA_POR_PC = 206264.80624548031;

describe('velocidadeDeVoo — acima do limiar é a de sempre (D6)', () => {
  it('bate o oráculo antigo em toda a faixa de 0,05 a 40.000 pc', () => {
    for (const d of ACIMA) {
      expect(Object.is(velocidadeDeVoo(d), velocidadeAntiga(d))).toBe(true);
    }
  });

  it('nas oito vistas por `?pos=` que ficam fora do domínio profundo', () => {
    for (const [nome, d] of VISTAS_POS.filter(([, d]) => d >= LIMIAR_SISTEMA_SOLAR_PC)) {
      expect(Object.is(velocidadeDeVoo(d), velocidadeAntiga(d)), nome).toBe(true);
    }
  });

  it('os três regimes do clamp antigo seguem inteiros: piso, proporção, teto', () => {
    expect(velocidadeDeVoo(LIMIAR_SISTEMA_SOLAR_PC)).toBe(2); // piso
    expect(velocidadeDeVoo(1)).toBe(2); // piso ainda
    expect(velocidadeDeVoo(500)).toBe(10); // proporção
    expect(velocidadeDeVoo(30000)).toBe(600); // teto
  });
});

describe('velocidadeDeVoo — abaixo do limiar o piso de 2 pc/s SAI', () => {
  it('nas três vistas do domínio profundo a escala é a do lugar', () => {
    for (const [nome, d] of VISTAS_POS.filter(([, d]) => d < LIMIAR_SISTEMA_SOLAR_PC)) {
      expect(velocidadeDeVoo(d), nome).toBe(d * 0.02);
      expect(velocidadeDeVoo(d), nome).toBeLessThan(velocidadeAntiga(d));
    }
    // em UA/s, para leitura humana: a 150 UA de casa o voo entra a 3 UA/s
    // (o antigo entrava a 2 pc/s = 412.530 UA/s — o sistema solar inteiro
    // atravessado em menos de 1 ms)
    // (as vistas cravam a distância arredondada, daí a 5ª casa)
    expect(velocidadeDeVoo(0.00072722) * UA_POR_PC).toBeCloseTo(3, 5);
    expect(velocidadeDeVoo(0.00019393) * UA_POR_PC).toBeCloseTo(0.8, 4);
    expect(velocidadeAntiga(0.00072722) * UA_POR_PC).toBeCloseTo(412529.6, 1);
  });

  it('é a MESMA lei de 2% da distância por segundo, agora sem interrupção', () => {
    for (let i = 1; i <= 4999; i++) {
      const d = i * 1e-5; // 1e-5 → 0,04999 pc
      expect(velocidadeDeVoo(d)).toBe(d * 0.02);
    }
    // e a lei é contínua ATRAVÉS do limiar quando lida como proporção:
    // o degrau é do PISO, não dela
    expect(velocidadeDeVoo(LIMIAR_SISTEMA_SOLAR_PC - 1e-15)).toBeCloseTo(0.001, 12);
    expect(velocidadeDeVoo(LIMIAR_SISTEMA_SOLAR_PC)).toBe(2);
  });

  it('a guarda mínima é 1e-9 pc/s e só age praticamente na origem', () => {
    expect(VOO_MIN_PC_POR_S).toBe(1e-9);
    expect(velocidadeDeVoo(0)).toBe(VOO_MIN_PC_POR_S);
    expect(velocidadeDeVoo(1e-9)).toBe(VOO_MIN_PC_POR_S);
    // fronteira: 1e-9/0,02 = 5e-8 pc = 0,0103 UA (1,5 milhão de km)
    expect(velocidadeDeVoo(0.01 / UA_POR_PC)).toBe(VOO_MIN_PC_POR_S);
    expect(velocidadeDeVoo(1 / UA_POR_PC)).toBe((1 / UA_POR_PC) * 0.02);
    expect(velocidadeDeVoo(0)).toBeGreaterThan(0); // nunca trava
  });

  it('é monotônica: chegar mais perto nunca acelera o voo', () => {
    let anterior = 0;
    for (let i = 1; i <= 20000; i++) {
      const v = velocidadeDeVoo(i * 1e-5);
      expect(v).toBeGreaterThanOrEqual(anterior);
      anterior = v;
    }
  });
});

describe('pisoDaRoda — o OUTRO grampo de velocidade (D6)', () => {
  it('fora do domínio profundo é o 0,01 pc/s de sempre', () => {
    expect(RODA_MIN_PC_POR_S).toBe(0.01);
    expect(pisoDaRoda(LIMIAR_SISTEMA_SOLAR_PC)).toBe(0.01);
    expect(pisoDaRoda(0.1)).toBe(0.01);
    expect(pisoDaRoda(8000)).toBe(0.01);
  });

  it('dentro dele cede à guarda: sem isso a D6 seria letra morta', () => {
    // 0,01 pc/s são 2.063 UA/s — a roda devolveria num tique tudo o que
    // a velocidade proporcional tinha acabado de dar
    expect(RODA_MIN_PC_POR_S * UA_POR_PC).toBeCloseTo(2062.6, 1);
    expect(pisoDaRoda(0.00072722)).toBe(VOO_MIN_PC_POR_S);
    expect(pisoDaRoda(0.049)).toBe(VOO_MIN_PC_POR_S);
    // e a roda continua podendo desacelerar até parar de fato: 0,85^n
    let v = velocidadeDeVoo(0.00072722);
    for (let i = 0; i < 50; i++) v = Math.max(v * 0.85, pisoDaRoda(0.00072722));
    expect(v).toBeLessThan(velocidadeDeVoo(0.00072722) * 1e-3);
  });
});

describe('O ROTEIRO INTEIRO — onde o filme encosta no domínio profundo', () => {
  // A varredura que o desenho da onda pede: o filme INTEIRO em passos
  // de 0,01 s, e em cada instante as consequências julgadas contra os
  // oráculos antigos. O `updateClip` recebe `min(dHome, dGC)`
  // (director.ts) e a velocidade recebe `dHome` (|posição|).
  const j = new Journey();
  const AMOSTRAS: { t: number; dHome: number; dClip: number }[] = [];
  for (let i = 0; i <= Math.round(j.duration * 100); i++) {
    const t = i * 0.01;
    const s = j.at(t);
    const dHome = s.pos.length();
    AMOSTRAS.push({ t, dHome, dClip: Math.min(dHome, s.pos.distanceTo(GAL.GC_POS)) });
  }
  /** o instante em que a hélice cruza o limiar do sistema solar. */
  const T_SAIDA = AMOSTRAS.find((a) => a.dHome >= LIMIAR_SISTEMA_SOLAR_PC)?.t ?? -1;

  it('a duração é 202 s e o piso do filme é a abertura refilmada, em t=0', () => {
    expect(j.duration).toBe(202);
    // a PAREDE (t<6) devolve a constante bit a bit; a hélice em k=0
    // devolve o mesmo ponto a 1 ULP, porque ela normaliza a direção e
    // reescala (`v · (d/|v|)`). É 1,7e-23 pc — 5e-10 metro.
    expect(j.at(0).pos.length()).toBe(D_ABERTURA_PC);
    expect(j.at(5.999).pos.length()).toBe(D_ABERTURA_PC);
    const piso = AMOSTRAS.reduce((m, a) => Math.min(m, a.dHome), Infinity);
    expect(Math.abs(piso / D_ABERTURA_PC - 1)).toBeLessThan(1e-15);
    expect(AMOSTRAS.find((a) => a.dHome === piso)?.t).toBeLessThanOrEqual(6);
    // 3,998 milhões de km, 5,741 raios solares — e o piso ANTIGO era
    // 0,0631506 pc, 487.441× mais longe
    expect(piso / RAIO_SOL_PC).toBeCloseTo(5.741, 3);
    expect(0.06315061361538779 / piso).toBeCloseTo(487440.81, 1);
  });

  /** o instante em que a CODA volta a cruzar o limiar, mergulhando. */
  const T_VOLTA = AMOSTRAS.find(
    (a) => a.t >= T_SAIDA && a.dHome < LIMIAR_SISTEMA_SOLAR_PC
  )?.t ?? Infinity;

  it('o domínio profundo é a abertura e a coda — e nada no meio', () => {
    expect(T_SAIDA).toBeCloseTo(26.17, 2); // 6 s de parede + 20,17 s de hélice
    // o mergulho de volta cruza o limiar a meio caminho das 11,5 décadas,
    // 2,48 s antes do take Lua→Terra
    expect(T_VOLTA).toBeCloseTo(T_DO_TAKE - 2.48, 1);
    for (const a of AMOSTRAS) {
      expect(a.dHome < LIMIAR_SISTEMA_SOLAR_PC, `t=${a.t}`).toBe(
        a.t < T_SAIDA || a.t >= T_VOLTA
      );
    }
  });

  it('entre a saída e a volta, dHome nunca desce do limiar, e min(dHome, dGC) só no mirante das estrelas S', () => {
    // no centro quem alimenta o near é o centro galáctico, não o Sol. Até
    // 18/12/2026 o mínimo era 1,5 pc (a rasante, ~30× o limiar); desde o
    // ato do centro a câmera desce a 0,02 pc de Sagittarius A* para ver as
    // estrelas S — o domínio profundo pelo CENTRO, e só da descida ao
    // rasante. Pelo Sol, o meio do filme continua fora dele.
    const meio = AMOSTRAS.filter((a) => a.t >= T_SAIDA && a.t < T_VOLTA);
    const pisoHome = meio.reduce((m, a) => Math.min(m, a.dHome), Infinity);
    expect(pisoHome).toBeGreaterThanOrEqual(LIMIAR_SISTEMA_SOLAR_PC);
    const plano = (nome: string) => j.planos.findIndex((s) => s.nome === nome);
    const de = j.inicioDoPlano(plano('descida'));
    const ate = j.inicioDoPlano(plano('rasante')) + j.planos[plano('rasante')].dur;
    for (const a of meio.filter((x) => x.dClip < LIMIAR_SISTEMA_SOLAR_PC)) {
      expect(a.t, `t=${a.t}`).toBeGreaterThan(de);
      expect(a.t, `t=${a.t}`).toBeLessThan(ate);
    }
    const pisoGC = AMOSTRAS.reduce(
      (m, a) => Math.min(m, j.at(a.t).pos.distanceTo(GAL.GC_POS)),
      Infinity
    );
    expect(pisoGC).toBeCloseTo(0.02, 6);
  });

  it('fora do domínio profundo: o par (near, far) é o de antes, bit a bit', () => {
    for (const a of AMOSTRAS.filter((x) => x.dClip >= LIMIAR_SISTEMA_SOLAR_PC)) {
      expect(Object.is(nearPlanePc(a.dClip), nearAntigo(a.dClip))).toBe(true);
      expect(Object.is(farPlanePc(a.dClip), farAntigo(a.dClip))).toBe(true);
    }
  });

  it('fora do domínio profundo: a velocidade de voo é a de antes, bit a bit', () => {
    for (const a of AMOSTRAS.filter((x) => x.dHome >= LIMIAR_SISTEMA_SOLAR_PC)) {
      expect(Object.is(velocidadeDeVoo(a.dHome), velocidadeAntiga(a.dHome))).toBe(true);
    }
  });

  it('a hélice pousa onde sempre pousou, e os holds seguram o quadro exato de medição', () => {
    // A abertura é intocável (composição aprovada pelo dono): a hélice
    // pousa em `ORBIT_EXIT` como sempre. E o corte de 19/08 moveu os
    // INSTANTES dos holds, nunca os QUADROS: posição, mira, fov e roll
    // de perfil e face-on continuam os das rodadas 16–25 — é o que
    // mantém as capturas oficiais comparáveis entre cortes.
    const p = j.at(30).pos;
    expect(p.length()).toBeCloseTo(D_SAIDA_PC, 12);
    expect(j.at(CAPTURE_T.edge).pos.length()).toBeCloseTo(15904.56497361685, 4);
    expect(j.at(CAPTURE_T.face).pos.length()).toBeCloseTo(32790.153293328774, 4);
  });
});

describe('a auditoria editorial do filme', () => {
  const auditoria = auditarRoteiro();
  const journey = new Journey();

  // 25 → 27 PLANOS em 31/08 (item 108 v2): o dolly zoom do arremate
  // entrou como DOIS planos no fim da coda — o recuo, com a lente
  // ancorada, e a parada final, que é o que mantém a promessa de o
  // filme acabar congelado. A duração total NÃO mudou: os 3 s vieram do
  // take, que foi de 12 s para 9 s.
  // 32 → 28 planos e 231 → 202 s em 19/12/2026: o passeio por Órion (4
  // planos, 25 s) e a travessia até Antares (8 s) saíram; o caminho ao
  // centro abre num corte, já na chegada a Antares (4 s).
  it('o corte de 19/12: 28 planos, 202 s e os dois holds de medição', () => {
    expect(auditoria.shotCount).toBe(28);
    expect(auditoria.duration).toBe(202);
    expect(journey.duration).toBe(202);
    expect(CAPTURE_T).toEqual({ edge: 141, face: 155 });
  });

  // A ponte "A Terra" (60 s, do dolly zoom) saiu em 19/12: a volta tem
  // uma frase só, que nasce e acaba dentro do take. Restam o SOL e a
  // frase do lançamento, que só entra depois que a estrela azul vizinha
  // de Antares sai de cima do texto (em pé ela o atravessava) e por isso
  // acaba 1 s dentro do plano de Sagitário — as duas com o passe
  // DECLARADO no roteiro (`"ponte": true`).
  it('nenhuma legenda se sobrepõe e só duas atravessam uma junta, com passe explícito', () => {
    const coracao = 'Aquele brilho é o coração da galáxia.';
    expect(auditoria.overlaps).toEqual([]);
    expect(auditoria.crossings.filter((caption) => !caption.bridge)).toEqual([]);
    expect(auditoria.crossings[0]).toEqual(
      { text: 'Sol', shotIndex: 0, shotEnd: 6, t1: 10.8, bridge: true },
    );
    expect(auditoria.crossings.map((caption) => caption.text)).toEqual(['Sol', coracao]);
    expect(auditoria.crossings[1]!.t1 - auditoria.crossings[1]!.shotEnd).toBeCloseTo(1, 6);
    expect(auditoria.captions.filter((caption) => caption.bridge).map((caption) => caption.text))
      .toEqual(['Sol', coracao]);
  });

  it('a saída de Sirius não vaza para o plano seguinte', () => {
    const fim = (text: string) => auditoria.captions.find((caption) => caption.text === text)?.t1;
    expect(fim('Sirius')).toBeCloseTo(36.03, 10);
    expect(journey.captionAt(36.02).key.caption).toBe('Sirius');
    expect(journey.captionAt(36.04).key.caption).toBe('');
  });

  it('a legenda esmaece no último meio segundo da janela, em tempo de filme, e some onde sumia', () => {
    const sirius = auditoria.captions.find((caption) => caption.text === 'Sirius')!;
    expect(journey.captionAt(sirius.t0).opacidade).toBe(1);
    expect(journey.captionAt(sirius.t1 - SAIDA_DA_LEGENDA_S).opacidade).toBeCloseTo(1, 10);
    expect(journey.captionAt(sirius.t1 - SAIDA_DA_LEGENDA_S / 2).opacidade).toBeCloseTo(0.5, 10);
    expect(journey.captionAt(sirius.t1 - 1e-6).opacidade).toBeLessThan(1e-5);
    expect(journey.captionAt(sirius.t1).key.caption).toBe('');
    expect(journey.captionAt(sirius.t1).opacidade).toBe(0);
  });

  it('a legenda entra em tempo de filme, na curva cubic-bezier(0.22, 1, 0.36, 1) que o CSS usava', () => {
    // a curva calculada à parte: bisseção pura em x(s) = p, depois y(s)
    const bz = (s: number, a: number, b: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
    const css = (p: number) => {
      let lo = 0;
      let hi = 1;
      for (let n = 0; n < 60; n++) {
        const m = (lo + hi) / 2;
        if (bz(m, 0.22, 0.36) < p) lo = m;
        else hi = m;
      }
      return bz((lo + hi) / 2, 1, 1);
    };
    const sirius = auditoria.captions.find((caption) => caption.text === 'Sirius')!;
    expect(ENTRADA_DA_LEGENDA_S).toBe(1.4);
    expect(journey.captionAt(sirius.t0).entrada).toBe(0);
    expect(journey.captionAt(sirius.t0 + 0.7).entrada).toBeCloseTo(css(0.5), 3);
    expect(journey.captionAt(sirius.t0 + 1.4).entrada).toBeCloseTo(1, 10);
    expect(journey.captionAt(sirius.t0 + 3).entrada).toBe(1);
  });

  it('a última legenda do filme é a da volta e fecha antes do arremate', () => {
    const ultima = auditoria.captions.at(-1)!;
    expect(ultima.text).toBe('Aqui, o céu volta a ser familiar.');
    expect(ultima.t1).toBeLessThanOrEqual(journey.duration - 3);
    expect(journey.captionAt(journey.duration - SAIDA_DA_LEGENDA_S / 2).key.caption).toBe('');
  });

  it('o buraco negro é nomeado só no plano das estrelas S', () => {
    const texto = 'Estrelas giram em volta de um buraco negro.';
    const sgr = auditoria.captions.filter((caption) => caption.text === texto);
    const inicio = journey.inicioDoPlano(journey.planos.findIndex((s) => s.nome === 'estrelasS'));
    expect(sgr).toHaveLength(1);
    expect(sgr[0].t0).toBeCloseTo(inicio + 0.96, 10);
    expect(sgr[0].t1).toBeCloseTo(inicio + 5.46, 10);
    expect(journey.captionAt(inicio + 0.5).key.caption).toBe('');
    expect(journey.captionAt(inicio + 0.95).key.caption).toBe('');
    expect(journey.captionAt(inicio + 0.97).key.caption).toBe(texto);
  });

  it('o roteiro final tem as 25 janelas editoriais do corte', () => {
    expect(auditoria.captions).toHaveLength(25);
  });

  it('o play contínuo chega na Lua olhando para casa — pular o tempo não é o único caminho', () => {
    // o defeito que o dono viu: seek no ato da Lua funciona; o filme
    // chegando sozinho, não. A mira interpolava PONTOS (FINAL_LOOK a
    // milhares de pc → TERRA) e o lerp+normalize atolhava a 180°.
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera();
    const dt = 1 / 60;
    const dir = new THREE.Vector3();
    const angCasa = () => {
      cam.getWorldDirection(dir);
      const paraTerra = TERRA_PC.clone().sub(cam.position).normalize();
      const paraLua = LUA_PC.clone().sub(cam.position).normalize();
      return Math.min(
        THREE.MathUtils.radToDeg(dir.angleTo(paraTerra)),
        THREE.MathUtils.radToDeg(dir.angleTo(paraLua))
      );
    };
    rig.reset();
    rig.apply(cam, T_DO_TAKE - 11, dt);
    for (let t = T_DO_TAKE - 11 + dt; t <= T_DO_TAKE; t += dt) rig.apply(cam, t, dt);
    expect(angCasa(), 'entrada do take').toBeLessThan(20);
    let dMin = Infinity;
    let angLuaJoelho = 180;
    for (let t = T_DO_TAKE + dt; t <= T_DO_TAKE + 5; t += dt) {
      rig.apply(cam, t, dt);
      const d = cam.position.distanceTo(LUA_PC);
      cam.getWorldDirection(dir);
      const angLua = THREE.MathUtils.radToDeg(
        dir.angleTo(LUA_PC.clone().sub(cam.position).normalize())
      );
      if (d < dMin) {
        dMin = d;
        angLuaJoelho = angLua;
      }
    }
    expect(angCasa(), 'raspão da Lua').toBeLessThan(25);
    expect(angLuaJoelho, 'no joelho a Lua toma o quadro').toBeLessThan(15);
    for (let t = T_DO_TAKE + 5 + dt; t <= T_DO_TAKE + 10; t += dt) rig.apply(cam, t, dt);
    expect(angCasa(), 'pouso nas Américas').toBeLessThan(15);
  });

  it('o play contínuo vira para Sirius sem borrar o começo do plano', () => {
    // t≈31: o lerp de pontos SOL→Sirius×2,4 girava 445 °/s; o rig
    // atrasava 90° e ~1 s do farol saía borrado. Pan por direção.
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 1e6);
    const dt = 1 / 60;
    const dir = new THREE.Vector3();
    const want = new THREE.Vector3();
    const j = new Journey();
    const erro = (t: number) => {
      const s = j.at(t);
      want.copy(s.look).sub(s.pos).normalize();
      cam.getWorldDirection(dir);
      return THREE.MathUtils.radToDeg(dir.angleTo(want));
    };
    rig.reset();
    rig.apply(cam, 26, dt);
    let pior = 0;
    for (let t = 26 + dt; t <= 34; t += dt) {
      rig.apply(cam, t, dt);
      pior = Math.max(pior, erro(t));
    }
    // a virada é ~148° (Sol → Sirius). O amortecedor de 0,4 s de antes
    // colava a ~32° dela; o operador que segue o roteiro cola no farol.
    expect(pior).toBeLessThan(1);
  });

  it('o play contínuo mantém Sagittarius A* no quadro na fuga — o clímax não some', () => {
    // t=135 (hoje REVEAL_T, o estilingue): o C1 dele atravessava o centro;
    // a mira girava 650 °/s e o buraco saía do quadro (~102°). O
    // espectador perde o adeus. Meia lente da fuga é ~26°.
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 1e6);
    const dt = 1 / 60;
    const dir = new THREE.Vector3();
    const gc = GAL.GC_POS;
    const erro = () => {
      cam.getWorldDirection(dir);
      return THREE.MathUtils.radToDeg(dir.angleTo(gc.clone().sub(cam.position).normalize()));
    };
    rig.reset();
    rig.apply(cam, REVEAL_T - 7, dt);
    let pior = 0;
    for (let t = REVEAL_T - 7 + dt; t <= REVEAL_T + 5; t += dt) {
      rig.apply(cam, t, dt);
      pior = Math.max(pior, erro());
    }
    expect(pior).toBeLessThan(25);
  });

  it('o play contínuo É o roteiro do começo ao fim — só a junta entre planos amacia', () => {
    // O defeito do MOTOR que o dono viu no fim do filme (item 225, 24/09):
    // um amortecedor em todo quadro deixava o play atrasado em todo
    // movimento rápido — Rigel quase uma tela fora do quadro planejado, a
    // Terra do retrato escorregando no dolly zoom. Longe de uma junta, a
    // câmera tocando tem de ser a do roteiro, mira E lente; perto dela, o
    // desvio é o de um giro que começa (o corte da volta não tem mola).
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera();
    const dt = 1 / 60;
    const dir = new THREE.Vector3();
    const want = new THREE.Vector3();
    const j = new Journey();
    const JANELA_DA_JUNTA_S = 1.5;
    rig.reset();
    rig.apply(cam, 0, dt);
    let piorLonge = 0;
    let piorLente = 0;
    let piorNaJunta = 0;
    let inicioDoPlano = 0;
    let plano = j.at(0).plano;
    for (let t = dt; t <= j.duration; t += dt) {
      rig.apply(cam, t, dt);
      const s = j.at(t);
      if (s.plano !== plano) {
        plano = s.plano;
        inicioDoPlano = t;
      }
      want.copy(s.look).sub(s.pos);
      if (want.lengthSq() < 1e-30) continue;
      want.normalize();
      cam.getWorldDirection(dir);
      const erro = THREE.MathUtils.radToDeg(dir.angleTo(want));
      if (t - inicioDoPlano < JANELA_DA_JUNTA_S) piorNaJunta = Math.max(piorNaJunta, erro);
      else {
        piorLonge = Math.max(piorLonge, erro);
        const lente = THREE.MathUtils.clamp(s.fov + s.warp * 3.5, 8, 75);
        piorLente = Math.max(piorLente, Math.abs(cam.fov - lente));
      }
    }
    expect(piorLonge, 'mira longe das juntas (°)').toBeLessThan(0.05);
    expect(piorLente, 'lente longe das juntas (°)').toBeLessThan(0.02);
    expect(piorNaJunta, 'mira na junta (°)').toBeLessThan(5);
  });

  it('a volta para casa abre num corte: o 1º quadro dela já é o roteiro, sem mola', () => {
    // Até 18/12/2026 a deriva entregava à volta com um salto de mira de
    // 4,8° que a mola amaciava. Com as vizinhas no meio a volta salta de
    // Andrômeda de volta ao ponto da deriva — um CORTE declarado no roteiro
    // (provisório: o ato da volta será redesenhado).
    const j = new Journey();
    const rig = new JourneyRig(j);
    const cam = new THREE.PerspectiveCamera();
    const dir = new THREE.Vector3();
    const dt = 1 / 60;
    const tCorte = j.duration - 17;
    rig.reset();
    let erroNoCorte = Infinity;
    for (let t = tCorte - 2; t <= tCorte + 0.5; t += dt) {
      if (!rig.apply(cam, t, dt).corte) continue;
      const s = j.at(t);
      cam.getWorldDirection(dir);
      erroNoCorte = THREE.MathUtils.radToDeg(dir.angleTo(s.look.clone().sub(s.pos).normalize()));
    }
    expect(erroNoCorte, 'mira no 1º quadro da volta (°)').toBeLessThan(1e-9);
  });

  it('em pé, a lente de retrato anda com o plano e não salta nas juntas; deitado, a lente é a do roteiro', () => {
    // A Via Láctea de frente e Andrômeda no corte (19/12/2026): só a tela em
    // pé troca de lente, da travessia ao fim de Andrômeda. O par anda com o
    // progresso da lente deitada; a junta sem corte não pode virar zoom.
    const j = new Journey();
    const plano = (nome: string) => j.planos.findIndex((s) => s.nome === nome);
    const meio = (i: number) => j.inicioDoPlano(i) + j.planos[i].dur / 2;
    const t0 = j.inicioDoPlano(plano('espiral'));
    const iFim = plano('andromeda');
    const t1 = j.inicioDoPlano(iFim) + j.planos[iFim].dur;
    const dt = 1 / 60;
    for (const aspect of [390 / 844, 16 / 9]) {
      const rig = new JourneyRig(j);
      const cam = new THREE.PerspectiveCamera(50, aspect);
      const emPe = aspect < 1;
      rig.reset();
      rig.apply(cam, t0 - 1, dt);
      let antes = cam.fov;
      let piorPasso = 0;
      const lentes: Record<number, number> = {};
      const marcas = [t0 + 1e-3, meio(plano('espiral')), meio(plano('espiral') + 1), meio(plano('anguloDeAndromeda'))];
      for (let t = t0 - 1 + dt; t < t1 - 1e-6; t += dt) {
        const { corte } = rig.apply(cam, t, dt);
        if (!corte) piorPasso = Math.max(piorPasso, Math.abs(cam.fov - antes));
        antes = cam.fov;
        for (const m of marcas) if (Math.abs(t - m) < dt / 2) lentes[m] = cam.fov;
      }
      const s = (m: number) => j.at(m);
      const roteiro = (m: number) => THREE.MathUtils.clamp(s(m).fov + s(m).warp * 3.5, 8, 75);
      const [inicio, espiral, face, angulo] = marcas.map((m) => lentes[m]);
      if (emPe) {
        expect(inicio, 'espiral começa na lente do perfil').toBeCloseTo(58, 0);
        expect(espiral, 'o par anda com a lente do plano').toBeCloseTo(
          Math.min(75, THREE.MathUtils.lerp(58, 75, s(marcas[1]).kLente) + s(marcas[1]).warp * 3.5), 1);
        expect(face).toBeCloseTo(75, 3);
        expect(angulo).toBeCloseTo(66, 3);
      } else {
        for (const [m, l] of [[marcas[1], espiral], [marcas[2], face], [marcas[3], angulo]]) {
          expect(l, `t=${m}`).toBeCloseTo(roteiro(m), 2);
        }
      }
      expect(piorPasso, `maior passo de lente por quadro, aspecto ${aspect.toFixed(2)} (°)`).toBeLessThan(0.5);
    }
  });

  it('o retrato escrito em TS (as Três Marias do corte) segue: em pé 12° e 0,68 rad, deitado 8°', async () => {
    const { corteGalactico } = await import('./filmes/cinema');
    const j = corteGalactico(new Journey());
    const quadro = (aspect: number) => {
      const cam = new THREE.PerspectiveCamera(50, aspect);
      const rig = new JourneyRig(j);
      rig.reset();
      rig.apply(cam, 6, 1 / 60);
      return cam;
    };
    const emPe = quadro(390 / 844);
    const deitado = quadro(16 / 9);
    expect(emPe.fov).toBeCloseTo(12, 6);
    expect(deitado.fov).toBeCloseTo(8, 6);
    expect(emPe.quaternion.angleTo(deitado.quaternion)).toBeCloseTo(0.68, 6);
  });

  it('as vizinhas não giram o quadro: a orientação inteira anda a menos de 45°/s', () => {
    // O arco Nuvens → Andrômeda cruzava a faixa em que o "cima" troca o polo
    // pelo eixo centro→Sol (`cimaDoFilme`) e a imagem girava ~145° em 0,3 s
    // (646°/s em 206,7 s, medido em 18/12/2026). Mede o quaternion, não só a
    // mira: o giro era do quadro em volta dela. O quadro do corte declarado
    // salta de propósito e fica de fora.
    const j = new Journey();
    const rig = new JourneyRig(j);
    const cam = new THREE.PerspectiveCamera(50, 16 / 9);
    const dt = 1 / 60;
    const plano = (nome: string) => j.planos.findIndex((s) => s.nome === nome);
    const t0 = j.inicioDoPlano(plano('nuvens'));
    const iFim = plano('andromeda');
    const t1 = j.inicioDoPlano(iFim) + j.planos[iFim].dur;
    const antes = new THREE.Quaternion();
    let pior = 0;
    rig.reset();
    rig.apply(cam, t0 - 1, dt);
    for (let t = t0 - 1 + dt; t < t1 - 1e-6; t += dt) {
      antes.copy(cam.quaternion);
      const { corte } = rig.apply(cam, t, dt);
      if (t < t0 || corte) continue;
      pior = Math.max(pior, THREE.MathUtils.radToDeg(antes.angleTo(cam.quaternion)) / dt);
    }
    expect(pior, 'giro do quadro (°/s)').toBeLessThan(45);
  });

  it('nenhuma junta de plano salta posição, mira, lente ou roll', () => {
    // o microtravamento que o dono viu no play contínuo: posição
    // copiada sem amortecer (cameraRig.apply). 2° a 120 pc eram 4 pc.
    // o plano que abre num CORTE declarado salta de propósito: fica de fora
    const juncao = new Journey();
    for (const [i, s] of auditoria.shots.entries()) {
      if (i === 0 || juncao.abreNumCorte(i)) continue;
      const a = juncao.at(s.t0 - 1e-6);
      const b = juncao.at(s.t0);
      const rel = a.pos.distanceTo(b.pos) / Math.max(a.pos.length(), 1e-12);
      const dLook = THREE.MathUtils.radToDeg(
        a.look.clone().sub(a.pos).normalize().angleTo(b.look.clone().sub(b.pos).normalize())
      );
      expect(rel, `pos t=${s.t0}`).toBeLessThan(1e-5);
      // o olhar cola a 0,6° — a folga de 6° que a junta da coda tinha
      // (4,8°) morreu quando ela virou corte, em 18/12/2026
      expect(dLook, `look t=${s.t0}`).toBeLessThan(0.6);
      expect(Math.abs(b.fov - a.fov), `fov t=${s.t0}`).toBeLessThan(0.6);
      expect(Math.abs(b.roll - a.roll), `roll t=${s.t0}`).toBeLessThan(0.02);
    }
  });
});

// ============================================================
// O JUIZ DA TRAJETÓRIA (F3) — a descida não pode saltar.
//
// POR QUE ELE EXISTE, e a razão é uma armadilha que quase passou. A
// primitiva `orbit()` do roteiro interpola raio, ângulo e altura
// LINEARMENTE. Enquanto a abertura ia de 0,0631506 a 0,5757 pc isso era
// inofensivo — 0,96 década, um fator 9 na distância inteira. Com o
// ponto de partida a 1,2956e-7 pc a mesma interpolação linear poria a
// câmera 1.000× mais longe no primeiro CENTÉSIMO de segundo: o Sol
// sairia de 75% da altura do quadro para um ponto antes do segundo
// quadro, e sobrariam 23,99 s de estrela parada. O plano de abertura
// existiria no papel e não na tela.
//
// O QUE O JUIZ MEDE, e é de propósito que não é a distância: é o TAMANHO
// APARENTE do Sol em pixels, quadro a quadro a 60 fps, com a lente viva
// do plano (26°→56°) — que é o que o espectador vê. A régua é a mesma
// `diametroAparentePx` do palco, não uma reescrita.
// ============================================================
describe('a MESMA COMPOSIÇÃO — a promessa que o dono aprovou', () => {
  // A F3 tinha três saídas na mesa e o dono escolheu uma: "mesma
  // composição, lugar real". Este bloco é a cobrança dessa escolha, e
  // ela é aritmética e não estética — composição, aqui, é o ângulo que
  // o Sol subtende, e ângulo é `r/d`. Se o raio e a distância forem
  // divididos pelo MESMO fator, o ângulo não se mexe um bit.
  const j = new Journey();
  const R_ART = 0.011; // o raio que a casa desenhava até 2026-08-13
  const D_ANTIGA = 0.06315061361538779; // e a distância de onde filmava

  it('o Sol subtende 19,762° — o MESMO ângulo do plano antigo, a 1 ULP', () => {
    const anguloNovo = 2 * Math.atan(RAIO_SOL_PC / D_ABERTURA_PC);
    const anguloAntigo = 2 * Math.atan(R_ART / D_ANTIGA);
    expect((anguloNovo * 180) / Math.PI).toBeCloseTo(19.762, 3);
    // A DISTÂNCIA nova é a antiga vezes R☉/R_artístico, e a fase a
    // construiu ESCALANDO O VETOR (não recalculando a hélice com
    // números novos) justamente para essa razão ser a única conta que
    // separa os dois planos.
    expect(D_ABERTURA_PC / D_ANTIGA).toBeCloseTo(RAIO_SOL_PC / R_ART, 20);
    // o que sobra é o arredondamento — do escalar componente a
    // componente e das DUAS divisões: 1,6e-16 relativo, 0,72 ULP de
    // double, 3e-15 grau.
    // Chamar isso de "mesma composição" não é licença poética — é menos
    // de um bilionésimo de pixel em qualquer tela que exista.
    const relativo = Math.abs(anguloNovo - anguloAntigo) / anguloAntigo;
    expect(relativo).toBeLessThan(Number.EPSILON);
    expect(relativo).toBeCloseTo(1.6094e-16, 20);
  });

  it('e isso é 76,0% da altura do quadro na lente de 26° do plano', () => {
    // a fração que o desenho da fase prometeu, lida como razão de
    // ângulos (é assim que o bastão a escreve)
    const anguloDeg = (2 * Math.atan(RAIO_SOL_PC / D_ABERTURA_PC) * 180) / Math.PI;
    expect(anguloDeg / 26).toBeCloseTo(0.76, 3);
    expect(j.at(0).fov).toBe(26);
  });

  it('o lugar EXISTE: 3,998 milhões de km, 5,741 raios solares', () => {
    const km = D_ABERTURA_PC * 206264.80624548031 * 149597870.7;
    expect(km / 1e6).toBeCloseTo(3.998, 3);
    expect(D_ABERTURA_PC / RAIO_SOL_PC).toBeCloseTo(5.741, 3);
    // a Parker Solar Probe chega a 9,86 raios — a abertura é 1,7× mais
    // perto, mas é uma distância que se pode conferir
    expect(D_ABERTURA_PC / RAIO_SOL_PC).toBeLessThan(9.86);
  });

  it('SABOTAGEM: mudar o fator de escala quebra a composição na hora', () => {
    // se o ponto de partida não sair da razão dos dois raios, o ângulo
    // muda — e é isso que este teste existe para pegar
    const dErrada = D_ABERTURA_PC * 1.01;
    const anguloErrado = 2 * Math.atan(RAIO_SOL_PC / dErrada);
    expect(Object.is(anguloErrado, 2 * Math.atan(R_ART / D_ANTIGA))).toBe(false);
  });
});

describe('o juiz da trajetória — o Sol encolhe sem saltar', () => {
  const j = new Journey();
  const H_PX = 1713; // a altura de buffer do harness de captura
  /** quadros a 60 fps da hélice inteira (t = 6 → 30 s). */
  const QUADROS: { t: number; dPc: number; px: number }[] = [];
  for (let i = 0; i <= 24 * 60; i++) {
    const t = 6 + i / 60;
    const s = j.at(t);
    const dPc = s.pos.length();
    QUADROS.push({ t, dPc, px: diametroAparentePx(RAIO_SOL_PC, dPc, H_PX, s.fov) });
  }

  it('a distância é MONOTÔNICA e a taxa é constante: 0,277 década/s', () => {
    for (let i = 1; i < QUADROS.length; i++) {
      expect(QUADROS[i].dPc, `t=${QUADROS[i].t}`).toBeGreaterThan(QUADROS[i - 1].dPc);
    }
    expect(DECADAS_DA_ABERTURA).toBeCloseTo(6.6477, 4);
    expect(DECADAS_DA_ABERTURA / 24).toBeCloseTo(0.27699, 5);
    // taxa constante = razão constante entre quadros consecutivos
    const razoes = QUADROS.slice(1).map((q, i) => q.dPc / QUADROS[i].dPc);
    const min = Math.min(...razoes);
    const max = Math.max(...razoes);
    expect(max / min - 1).toBeLessThan(1e-9);
    expect(min).toBeCloseTo(Math.pow(10, DECADAS_DA_ABERTURA / 24 / 60), 12);
  });

  it('REPROVA A LINHA RETA: a lei antiga saltaria 1.000× no 1º centésimo', () => {
    // o juiz tem de ser capaz de reprovar, senão é decoração. O oráculo
    // abaixo é a `orbit()` de sempre com o raio novo — a versão que a F3
    // NÃO embarcou — e ela falha o mesmo critério que a curva boa passa.
    const linear = (k: number) =>
      D_ABERTURA_PC + (D_SAIDA_PC - D_ABERTURA_PC) * k;
    const kUmCentesimo = 0.01 / 24;
    expect(linear(kUmCentesimo) / D_ABERTURA_PC).toBeGreaterThan(1000);
    // a curva boa cresce 0,64% no mesmo centésimo de segundo — quatro
    // ordens de grandeza de diferença entre as duas leis
    expect(distanciaDaAbertura(kUmCentesimo) / D_ABERTURA_PC).toBeCloseTo(1.0064, 4);
    expect(distanciaDaAbertura(kUmCentesimo) / D_ABERTURA_PC).toBeLessThan(1.01);
  });

  it('nenhum quadro perde mais de 3% do diâmetro aparente do anterior', () => {
    // 3% por quadro a 60 fps são 84% por segundo — folgado para a taxa
    // real (a queda é 3,05% por quadro no trecho de lente parada e menos
    // onde a lente abre), e apertado o bastante para um salto de escala
    // reprovar. O teto é do JUIZ, não da curva: ele é a promessa que a
    // fase faz ao espectador.
    for (let i = 1; i < QUADROS.length; i++) {
      const razao = QUADROS[i].px / QUADROS[i - 1].px;
      expect(razao, `t=${QUADROS[i].t}`).toBeGreaterThan(0.97);
      expect(razao, `t=${QUADROS[i].t}`).toBeLessThanOrEqual(1);
    }
  });

  it('e o filme mostra a escada inteira: corpo → ponto, sem buraco', () => {
    // os degraus, com o instante de cada troca medido:
    //  · CORPO enquanto o disco tem ≥ 4 px (a régua do palco);
    //  · PONTO fotométrico da camada dos dez dali em diante — desde o M1
    //    da Lei da Estrela ele é o dono do Sol em TODA distância de
    //    ponto (a entrega ao SunStar morreu), então "o Sol tem dono" é
    //    por construção: aCede = wResolvido zera fora do corpo resolvido
    //    e os pesos da repartição somam 1 (pinado em estrela.test.ts).
    const tGate = QUADROS.find((q) => q.px < 4)?.t ?? -1;
    expect(tGate - 6).toBeCloseTo(8.583, 2); // 8,58 s de hélice
    expect(QUADROS[0].px / H_PX).toBeCloseTo(0.747, 3); // 74,7% da altura
    // a órbita da Terra é cruzada em t≈5,68 s de hélice
    const tUA = QUADROS.find((q) => q.dPc >= 1 / UA_POR_PC)?.t ?? -1;
    expect(tUA - 6).toBeCloseTo(5.68, 1);
  });

  it('a lente segue a curva de sempre: 26° no início, 56° no fim', () => {
    // o `fovEase` foi criado para isto — a posição precisa do parâmetro
    // cru, o zoom não. Se alguém tirar o campo, o fov vira linear em t e
    // esta comparação com o smoothstep quebra.
    const glide = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
    for (const q of QUADROS) {
      const k = (q.t - 6) / 24;
      expect(j.at(q.t).fov, `t=${q.t}`).toBeCloseTo(THREE.MathUtils.lerp(26, 56, glide(k)), 12);
    }
  });

  it('a parede de fogo dos 6 s iniciais está PARADA no ponto de partida', () => {
    for (const t of [0, 1, 3, 5, 5.999]) {
      expect(j.at(t).pos.length(), `t=${t}`).toBe(D_ABERTURA_PC);
      expect(j.at(t).fov, `t=${t}`).toBe(26);
    }
  });
});

// ============================================================
// O BACKOFF DA CAPTURA DE PONTEIRO (Onda 5, F5).
//
// A defesa 1 das quatro: um navegador que NEGA a captura (política de
// permissão, sandbox, gesto que não conta) negaria para sempre, e o
// botão do opt-in ficaria oferecendo o que não pode entregar. A regra
// mora num estado sem DOM justamente para caber aqui — o vitest da casa
// roda em `node`, e regra que só se conferisse com um `document` na mesa
// não seria conferida.
// ============================================================
describe('EstadoDaCaptura — o backoff das três negativas', () => {
  it('nasce oferecendo: sem erro e sem lock, vale pedir', () => {
    const e = new EstadoDaCaptura();
    expect(e.ativa).toBe(false);
    expect(e.desistiu).toBe(false);
    expect(e.podePedir).toBe(true);
  });

  it('DUAS negativas ainda deixam pedir; a TERCEIRA desiste', () => {
    const e = new EstadoDaCaptura();
    for (let i = 1; i < ERROS_ATE_DESISTIR; i++) {
      e.errou();
      expect(e.desistiu).toBe(false);
      expect(e.podePedir).toBe(true);
    }
    e.errou();
    expect(e.erros).toBe(ERROS_ATE_DESISTIR);
    expect(e.desistiu).toBe(true);
    expect(e.podePedir).toBe(false);
  });

  it('desistiu até SAIR DO MODO: erro a mais não reabre, soltar não reabre, sair do modo reabre', () => {
    const e = new EstadoDaCaptura();
    for (let i = 0; i < ERROS_ATE_DESISTIR + 4; i++) e.errou();
    expect(e.podePedir).toBe(false);
    // soltar o ponteiro NÃO reabre: soltar acontece o tempo todo (Esc,
    // alt-tab), e reabrir ali devolveria o pedido por clique para sempre
    e.soltou();
    expect(e.podePedir).toBe(false);
    // sair do modo, sim — é o escopo do doador (`surfaceModeActive`
    // virando falso). O `pointerlockerror` dispara em negativas
    // TRANSITÓRIAS, e sem esta volta três ciclos de Esc-e-clicar
    // matavam o opt-in até a recarga, num navegador que suporta tudo.
    e.saiuDoModo();
    expect(e.erros).toBe(0);
    expect(e.desistiu).toBe(false);
    expect(e.podePedir).toBe(true);
  });

  it('um lock que dá certo ZERA a conta — negativas são SEGUIDAS', () => {
    const e = new EstadoDaCaptura();
    e.errou();
    e.errou();
    e.trancou();
    expect(e.erros).toBe(0);
    expect(e.ativa).toBe(true);
    // capturado, não se pede de novo: o pedido duplicado é o que o
    // navegador contaria como erro
    expect(e.podePedir).toBe(false);
    e.soltou();
    expect(e.podePedir).toBe(true);
    // e as duas negativas de antes não somam com as de agora
    e.errou();
    e.errou();
    expect(e.desistiu).toBe(false);
  });
});

describe('a lente do modo fotografia (item 100, fase 2 — a variante (a) dele)', () => {
  const T_MARIAS = 46; // meio do plano fixo "As Três Marias"

  // dt GRANDE converge o amortecimento do fov num apply só (kFov≈1);
  // com dt=0 o k é zero e o apply não escreve fov nenhum — pegadinha
  // medida na primeira rodada destes testes. Na pausa não há decaimento,
  // então o dt grande é inofensivo.
  const DT_CONVERGE = 5;

  function noPausado() {
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera(58, 1.6, 0.001, 100);
    rig.paused = true;
    rig.apply(cam, T_MARIAS, 0); // 1º quadro: snap exato para o instante
    return { rig, cam, fovDoRoteiro: cam.fov };
  }

  it('na PAUSA a roda fecha e abre a lente, com paredes', () => {
    const { rig, cam, fovDoRoteiro } = noPausado();
    // roda para cima (deltaY negativo) FECHA — como o zoom do Atlas
    rig.ajustarLente(-600);
    rig.apply(cam, T_MARIAS, DT_CONVERGE);
    expect(cam.fov).toBeLessThan(fovDoRoteiro);
    // a parede de baixo: nem mil voltas passam do fator 0,2 / fov 8°
    for (let i = 0; i < 50; i++) rig.ajustarLente(-600);
    rig.apply(cam, T_MARIAS, DT_CONVERGE);
    expect(cam.fov).toBeGreaterThanOrEqual(8);
    expect(cam.fov).toBeCloseTo(Math.max(8, fovDoRoteiro * 0.2), 3);
    // e a de cima
    for (let i = 0; i < 100; i++) rig.ajustarLente(600);
    rig.apply(cam, T_MARIAS, DT_CONVERGE);
    expect(cam.fov).toBeLessThanOrEqual(75);
    expect(cam.fov).toBeCloseTo(Math.min(75, fovDoRoteiro * 1.4), 3);
  });

  it('no PLAY a lente decai sozinha para a do roteiro — sem salto', () => {
    const { rig, cam, fovDoRoteiro } = noPausado();
    rig.ajustarLente(-600);
    rig.apply(cam, T_MARIAS, DT_CONVERGE);
    const fechada = cam.fov;
    rig.paused = false;
    // quatro segundos de quadros a 60 Hz: o decaimento de 0,5 s esvazia
    for (let i = 0; i < 240; i++) rig.apply(cam, T_MARIAS, 1 / 60);
    expect(Math.abs(cam.fov - fovDoRoteiro)).toBeLessThan(0.05);
    expect(fechada).toBeLessThan(fovDoRoteiro); // e o teste mediu algo
  });

  it('FORA da pausa a roda não mexe; e o reset (seek/portal) zera a lente', () => {
    const rig = new JourneyRig();
    const cam = new THREE.PerspectiveCamera(58, 1.6, 0.001, 100);
    rig.paused = false;
    rig.apply(cam, T_MARIAS, 0); // 1º quadro: snap exato
    const doRoteiro = cam.fov;
    rig.ajustarLente(-600); // ignorado: o roteiro está dirigindo
    rig.apply(cam, T_MARIAS, 5);
    expect(cam.fov).toBeCloseTo(doRoteiro, 10);
    // pausado fecha; o reset devolve o script bit a bit (links e fotos)
    rig.paused = true;
    rig.ajustarLente(-600);
    rig.apply(cam, T_MARIAS, 5);
    expect(cam.fov).toBeLessThan(doRoteiro);
    rig.reset();
    rig.apply(cam, T_MARIAS, 0); // snap pós-reset: o fov do script, exato
    expect(cam.fov).toBe(doRoteiro);
  });

  it('o desvio da junta não leva a lente além da parede de 75°', () => {
    // um plano que abre a lente a 67°/s até `teto` e outro parado nela: a
    // mola herda a velocidade e passa do alvo
    const origem = still(new THREE.Vector3());
    const mira = still(new THREE.Vector3(1, 0, 0));
    const maiorLente = (teto: number) => {
      const journey = new Journey([
        { dur: 1, pos: origem, look: mira, fov0: teto - 67, fov1: teto, fovEase: (x: number) => x },
        { dur: 2, pos: origem, look: mira, fov0: teto, fov1: teto },
      ] satisfies Shot[], [0, 1]);
      const rig = new JourneyRig(journey);
      const cam = new THREE.PerspectiveCamera();
      let maior = 0;
      for (let q = 0; q <= 90; q++) {
        rig.apply(cam, q / 30, 1 / 30);
        maior = Math.max(maior, cam.fov);
      }
      return maior;
    };
    expect(maiorLente(70)).toBeGreaterThan(71); // longe da parede, a mola passa
    expect(maiorLente(75)).toBe(75);
  });
});

describe('o "cima" do filme — cada filme pode declarar o seu polo (viagem solar)', () => {
  /** o polo norte da eclíptica no referencial da cena (equatorial), arredondado */
  const POLO_DA_ECLIPTICA = new THREE.Vector3(0, -0.3978, 0.9175);

  it('cimaDoFilme: o polo na visada ⊥ a ele, o substituto na visada pelo polo', () => {
    const polo = new THREE.Vector3(0.3, -0.8, 0.52).normalize();
    const faceOn = new THREE.Vector3().crossVectors(polo, new THREE.Vector3(1, 0, 0)).normalize();
    const deLado = new THREE.Vector3().crossVectors(polo, faceOn);
    const up = new THREE.Vector3();
    expect(cimaDoFilme(polo, faceOn, deLado, up).distanceTo(polo)).toBeLessThan(1e-12);
    expect(cimaDoFilme(polo, faceOn, polo, up).distanceTo(faceOn)).toBeLessThan(1e-12);
  });

  it('galacticUp dá os MESMOS doubles de antes nas três faixas da mistura', () => {
    // pinados em 04/10 com a função de ANTES da generalização: visada
    // longe do polo, no meio do smoothstep (|cos| 0,914) e quase face-on
    const casos: [THREE.Vector3, number[]][] = [
      [new THREE.Vector3(1, 2, 3), [-0.8676661490098055, -0.19807637340223846, 0.45598377620515307]],
      [new THREE.Vector3(-0.6, -0.5, 0.4), [-0.7018392657134266, -0.7111690597262665, 0.04074571868179844]],
      [new THREE.Vector3(-0.86, -0.21, 0.46), [-0.05487556040301422, -0.873437090247977, -0.4838350155265766]],
    ];
    for (const [visada, esperado] of casos) {
      expect(galacticUp(visada.normalize(), new THREE.Vector3()).toArray()).toEqual(esperado);
    }
  });

  it('o rig com cima põe o alto da tela no polo do filme; recarregado sem cima, o galáctico', () => {
    const polo = POLO_DA_ECLIPTICA.clone().normalize();
    const origem = still(new THREE.Vector3());
    // 0–10 s ao longo da eclíptica (o equinócio, +X: ⊥ ao polo); 10–20 s pelo polo
    const planos: Shot[] = [
      { dur: 10, pos: origem, look: still(new THREE.Vector3(1, 0, 0)), fov0: 50, fov1: 50 },
      { dur: 10, pos: origem, look: still(polo), fov0: 50, fov1: 50 },
    ];
    const journey = new Journey(planos, [0, 10]);
    const cam = new THREE.PerspectiveCamera();
    const altoDaTela = () => new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);

    const rig = new JourneyRig(journey, POLO_DA_ECLIPTICA);
    rig.apply(cam, 5, 1 / 60);
    expect(cam.up.dot(polo)).toBeGreaterThan(0.99);
    expect(altoDaTela().dot(polo)).toBeGreaterThan(0.99);
    // pelo polo, o alto cede a um vetor fixo ⊥ a ele: sem flip do lookAt
    rig.reset();
    rig.apply(cam, 15, 1 / 60);
    expect(Math.abs(altoDaTela().dot(polo))).toBeLessThan(1e-9);

    rig.carregar(journey);
    rig.apply(cam, 5, 1 / 60);
    expect(cam.up.toArray()).toEqual(
      galacticUp(new THREE.Vector3(1, 0, 0), new THREE.Vector3()).toArray()
    );
  });
});

describe('o corte seco (F4) — o plano que abre num corte não herda a junta', () => {
  // dois planos parados no mesmo lugar: o primeiro gira a mira a ~20°/s
  // e termina a 20° do eixo X; o segundo começa 90° ao lado, com outra lente
  const origem = still(new THREE.Vector3());
  const giro = (k: number, out: THREE.Vector3) => out.set(Math.cos(k * 0.35), Math.sin(k * 0.35), 0);
  const filme = (corte?: boolean) => new Journey([
    { dur: 1, pos: origem, look: giro, fov0: 40, fov1: 40 },
    { dur: 2, pos: origem, look: still(new THREE.Vector3(0, 0, 1)), fov0: 60, fov1: 60, corte },
  ] satisfies Shot[], [0, 1]);
  /** o play a 30 fps até `t0 + n/30`; devolve o erro de mira (°) e as lentes do rig e do roteiro */
  const tocar = (journey: InstanceType<typeof Journey>, n: number) => {
    const rig = new JourneyRig(journey);
    const cam = new THREE.PerspectiveCamera();
    rig.reset();
    for (let q = 0; q <= 30 + n; q++) rig.apply(cam, q / 30, 1 / 30);
    const dir = cam.getWorldDirection(new THREE.Vector3());
    const erro = THREE.MathUtils.radToDeg(dir.angleTo(new THREE.Vector3(0, 0, 1)));
    return { erro, fov: cam.fov, fovDoRoteiro: journey.at((30 + n) / 30).fov };
  };

  it('com `corte`, o 1º quadro depois da junta já é o plano novo: mira e lente, sem resíduo', () => {
    for (const n of [0, 1]) {
      const { erro, fov, fovDoRoteiro } = tocar(filme(true), n);
      expect(erro, `mira em t0 + ${n}/30 s (°)`).toBeLessThan(1e-9);
      expect(fov, `lente em t0 + ${n}/30 s`).toBe(fovDoRoteiro);
    }
    // sem o campo, a mola de sempre: o mesmo quadro ainda carrega o plano velho
    const { erro, fov } = tocar(filme(), 1);
    expect(erro).toBeGreaterThan(45);
    expect(fov).toBeLessThan(45);
    // o filme galáctico declara três cortes: a chegada a Antares, que abre
    // o caminho ao centro; o ângulo de Andrômeda, que salta das Nuvens para
    // o lado oposto a M31; e a volta para casa, que salta de Andrômeda de
    // volta ao ponto da deriva
    const galactico = new Journey();
    const cortes = auditarRoteiro().shots.flatMap((_, i) => (galactico.abreNumCorte(i) ? [i] : []));
    const n = galactico.planos.length;
    expect(cortes).toEqual([galactico.planos.findIndex((s) => s.nome === 'antares'), n - 6, n - 4]);
    expect(galactico.planos[cortes[1]!]!.nome).toBe('anguloDeAndromeda');
  });

  it('a chegada a Antares abre num corte e entrega o lançamento sem salto', () => {
    const galactico = new Journey();
    const i = galactico.planos.findIndex((s) => s.nome === 'antares');
    const chegada = galactico.planos[i]!;
    const lancamento = galactico.planos[i + 1]!;
    expect(galactico.abreNumCorte(i)).toBe(true);
    expect(lancamento.qa?.lancamento).toBeDefined();
    const fim = chegada.pos(1, new THREE.Vector3());
    expect(fim.distanceTo(lancamento.pos(0, new THREE.Vector3())), 'posição (pc)').toBeLessThan(1e-6);
    expect(chegada.fov1, 'lente').toBe(lancamento.fov0);
  });

  it('o `apply` devolve `corte` no 1º quadro do plano novo, e só nele — é o aviso que o director passa aos corpos', () => {
    /** os quadros de um play a 30 fps (junta em t = 1 s, o quadro 30) em que o rig avisou o corte */
    const avisos = (journey: InstanceType<typeof Journey>) => {
      const rig = new JourneyRig(journey);
      const cam = new THREE.PerspectiveCamera();
      const quadros: number[] = [];
      for (let q = 0; q <= 40; q++) if (rig.apply(cam, q / 30, 1 / 30).corte) quadros.push(q);
      return quadros;
    };
    expect(avisos(filme(true))).toEqual([30]);
    // a junta sem o campo é mola, não salto: nenhum aviso
    expect(avisos(filme())).toEqual([]);
  });

  it('pausado logo depois da junta, a mola espera o play: a câmera não gira com o filme parado', () => {
    const rig = new JourneyRig(filme());
    const cam = new THREE.PerspectiveCamera();
    for (let q = 0; q <= 33; q++) rig.apply(cam, q / 30, 1 / 30);
    const parada = cam.getWorldDirection(new THREE.Vector3());
    // o director pausa assim: o mesmo t, o dt de parede correndo
    rig.paused = true;
    for (let q = 0; q < 60; q++) rig.apply(cam, 33 / 30, 1 / 30);
    expect(cam.getWorldDirection(new THREE.Vector3()).toArray()).toEqual(parada.toArray());
    // e a junta segue de onde estava no play
    rig.paused = false;
    rig.apply(cam, 34 / 30, 1 / 30);
    const giro = cam.getWorldDirection(new THREE.Vector3()).angleTo(parada);
    expect(THREE.MathUtils.radToDeg(giro)).toBeGreaterThan(1);
  });

  it('a 4× a junta é a mesma: em cada instante do filme a câmera não depende da velocidade do play', () => {
    /** a mira em cada quadro de filme (1/30 s) depois da junta, tocando com `dt` de parede por quadro */
    const miras = (dtDeParede: number) => {
      const rig = new JourneyRig(filme());
      const cam = new THREE.PerspectiveCamera();
      const saida: number[][] = [];
      for (let q = 0; q <= 60; q++) {
        rig.apply(cam, q / 30, dtDeParede);
        if (q >= 30) saida.push(cam.getWorldDirection(new THREE.Vector3()).toArray());
      }
      return saida;
    };
    // a 4× o filme anda 1/30 s enquanto a parede anda 1/120 s
    expect(miras(1 / 120)).toEqual(miras(1 / 30));
  });
});
