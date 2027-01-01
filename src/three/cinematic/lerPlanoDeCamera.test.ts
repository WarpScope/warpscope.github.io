// Serve: dono — o roteiro deve dirigir a câmera, não só passar no parser (item 75).
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { lerPlanoDeCamera } from './lerPlanoDeCamera';
import {
  easeOut, glide, launch, line, linear, lookEvento, lookPan,
  orbit, panLook, panThenHold, quadratic, settle, settleFreeze, smooth, still,
} from './movimentos';
import { EX, EY, EZ } from '../world/baseGalactica';
import cinturao from './roteiros/galactico/cinturao.json';
import mergulho from './roteiros/galactico/mergulho.json';
import abertura from './roteiros/galactico/abertura.json';

const passoAoLado = cinturao.planos.find((p) => p.legendas[0].texto === 'Um passo ao lado')!.camera;

const a = new THREE.Vector3(2, 5, -3);
const b = new THREE.Vector3(-1, 6, 2);
const c = new THREE.Vector3(9, -2, 5);
const d = new THREE.Vector3(-7, 3, 11);
const base = {
  duracao: 12,
  movimento: { tipo: 'reta', de: a.toArray(), para: b.toArray() },
  mira: { tipo: 'fixo', ponto: c.toArray() },
  lente: [24, 72],
};
const fases = [0, 0.2, 0.6, 0.9, 1];

describe('lerPlanoDeCamera — item 75', () => {
  it('liga cada trajetória à primitiva existente e respeita o vetor de saída', () => {
    const curva = new THREE.CubicBezierCurve3(a, c, d, b);
    const orbitaEmGraus = (k: number, out: THREE.Vector3) => {
      const raio = THREE.MathUtils.lerp(2, 5, k);
      const angulo = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(30, 38, k));
      return out.copy(a)
        .addScaledVector(EX, Math.cos(angulo) * raio)
        .addScaledVector(EY, Math.sin(angulo) * raio)
        .addScaledVector(EZ, THREE.MathUtils.lerp(-1, 4, k));
    };
    const trajetorias = [
      [{ tipo: 'fixo', ponto: a.toArray() }, still(a)],
      [base.movimento, line(a, b)],
      [{ tipo: 'curva', de: a.toArray(), controle1: c.toArray(), controle2: d.toArray(), para: b.toArray() }, curva.getPoint.bind(curva)],
      [{ tipo: 'orbita', centro: a.toArray(), raio: [2, 5], angulo: [-0.3, 1.7], altura: [-1, 4] }, orbit(a, 2, 5, -0.3, 1.7, -1, 4)],
      [{ tipo: 'orbita', centro: a.toArray(), raio: [2, 5], angulo: [30, 38], altura: [-1, 4], unidadeDoAngulo: 'graus' }, orbitaEmGraus],
    ] as const;
    for (const [movimento, esperado] of trajetorias) {
      const plano = lerPlanoDeCamera({ ...base, movimento });
      for (const k of fases) {
        const out = new THREE.Vector3();
        expect(plano.pos(k, out)).toBe(out);
        expect(out.toArray()).toEqual(esperado(k, new THREE.Vector3()).toArray());
      }
    }
  });

  it('atravessa os pontos pela curva nativa, copia as âncoras e permite buscar para trás', () => {
    const dado = { ...base, movimento: { tipo: 'trajeto', pontos: ['inicio', c.toArray(), 'fim'] } };
    const pontos = { inicio: a.clone(), fim: b.clone() };
    const antes = JSON.stringify(dado);
    const plano = lerPlanoDeCamera(dado, pontos);
    const nativa = new THREE.CatmullRomCurve3([a, c, b]);
    expect(JSON.stringify(dado)).toBe(antes);
    pontos.inicio.set(99, 99, 99);
    pontos.fim.set(99, 99, 99);
    dado.movimento.pontos[1] = [99, 99, 99];
    for (const k of [...fases, 0.2, 0.9, 0]) {
      const out = new THREE.Vector3();
      expect(plano.pos(k, out)).toBe(out);
      expect(out.distanceTo(nativa.getPointAt(k))).toBeLessThan(1e-10);
    }
    expect(plano.pos(0, new THREE.Vector3()).toArray()).toEqual(a.toArray());
    expect(plano.pos(1, new THREE.Vector3()).toArray()).toEqual(b.toArray());
    expect(plano.pos(0.5, new THREE.Vector3()).distanceTo(a.clone().lerp(b, 0.5))).toBeGreaterThan(1);
  });

  it('avança por distância, sem disparar entre pontos desiguais nem perder a escala solar', () => {
    for (const escala of [1, 1e-10, 1e5]) {
      const plano = lerPlanoDeCamera({
        ...base,
        movimento: { tipo: 'trajeto', pontos: [0, 0.1, 10, 11].map((x) => [x * escala, 0, 0]) },
      });
      for (const k of fases) {
        const p = plano.pos(k, new THREE.Vector3()).divideScalar(escala);
        // Em linha reta o comprimento é conhecido, independente da biblioteca.
        expect(p.x).toBeCloseTo(11 * k, 3);
        expect([p.y, p.z]).toEqual([0, 0]);
      }
    }
  });

  it('a hélice atravessa escalas por razão constante, com centro e giro independentes', () => {
    const forma = { tipo: 'helice', raio: [2, 5], angulo: [-0.3, 1.7], altura: [-1, 4] };
    const direcao = orbit(new THREE.Vector3(), 2, 5, -0.3, 1.7, -1, 4);
    for (const centro of [new THREE.Vector3(), a]) {
      for (const distancia of [[1.3e-7, 0.576], [0.576, 1.3e-7], [2, 200]]) {
        for (const ritmo of [undefined, 'linear', 'smooth']) {
          const plano = lerPlanoDeCamera({
            ...base, ritmo: 'linear',
            movimento: { ...forma, centro: centro.toArray(), distancia, ritmoDaDirecao: ritmo },
          });
          const ease = ritmo === 'linear' ? linear : ritmo === 'smooth' ? smooth : glide;
          for (const k of [...fases, 0.2, 0.9, 0]) {
            const out = new THREE.Vector3();
            expect(plano.pos(k, out)).toBe(out);
            const radial = out.sub(centro);
            const d = Math.exp(Math.log(distancia[0]) * (1 - k) + Math.log(distancia[1]) * k);
            // A origem deslocada perde alguns bits ao subtrair distâncias solares.
            expect(Math.abs(radial.length() - d)).toBeLessThan(Math.max(d, 1) * 1e-12);
            expect(radial.normalize().distanceTo(direcao(ease(k), new THREE.Vector3()).normalize()))
              .toBeLessThan(1e-8);
          }
        }
      }
    }
    for (const [campo, valor] of [
      ['raio', [0, 1]], ['raio', [-1, 1]],
      ['distancia', [0, 1]], ['distancia', [-1, 1]], ['distancia', [1, Infinity]],
      ['distancia', [Number.MIN_VALUE, Number.MAX_VALUE]],
      ['distancia', [Number.MAX_VALUE, Number.MIN_VALUE]],
      ['ritmoDaDirecao', 'constructor'],
    ] as const) {
      expect(() => lerPlanoDeCamera({
        ...base, movimento: { ...forma, centro: [0, 0, 0], distancia: [1, 10], [campo]: valor },
      })).toThrow(`movimento.${campo}`);
    }
  });

  it('recorta, aproxima, raspa, encadeia e contorna sem código no roteiro', () => {
    const recorte = lerPlanoDeCamera({
      ...base,
      movimento: { tipo: 'reta', de: [0, 0, 0], para: [10, 0, 0], intervalo: [0.2, 0.7] },
    });
    expect(recorte.pos(0, new THREE.Vector3()).toArray()).toEqual([2, 0, 0]);
    expect(recorte.pos(1, new THREE.Vector3()).toArray()).toEqual([7, 0, 0]);

    const aproximacao = lerPlanoDeCamera({
      ...base, ritmo: 'linear',
      movimento: {
        tipo: 'aproximacao', centro: [0, 0, 0], de: [100, 0, 0], para: [0, 0, 1],
        ritmoDaDirecao: 'linear',
      },
    });
    expect(aproximacao.pos(0, new THREE.Vector3()).toArray()).toEqual([100, 0, 0]);
    expect(aproximacao.pos(1, new THREE.Vector3()).toArray()).toEqual([0, 0, 1]);
    expect(aproximacao.pos(0.5, new THREE.Vector3()).length()).toBeCloseTo(10, 12);

    const formaDoRaspao = {
      tipo: 'raspao', centro: [0, 0, 0], de: [10, 0, 0], direcaoNoJoelho: [0, 1, 0],
      para: [-4, 0, 0], distanciaMinima: 1, joelho: 0.5, sigma: 0.16,
      alongamento: 0.64, chao: 0.18, expoentes: [1.6, 1.45],
    };
    const take = lerPlanoDeCamera({
      ...base, ritmo: 'linear',
      movimento: {
        tipo: 'sequencia', trechos: [
          { ate: 0.4, movimento: formaDoRaspao },
          { ate: 1, movimento: {
            tipo: 'arco', centro: [0, 0, 0], direcaoDe: [-1, 0, 0],
            direcaoPara: [0, -1, 0], raio: [4, 2],
            progresso: { tipo: 'pouso', para: 1, pousaEm: 0.88, expoente: 1.55 },
          } },
        ],
      },
      mira: {
        tipo: 'raspao', principal: [0, 0, 0], assunto: [0, 1, 0], ate: 0.4,
        joelho: 0.5, sigma: 0.16, alongamento: 0.64, pesoMaximo: 0.83, alcance: 0.1,
      },
    });
    expect(take.pos(0, new THREE.Vector3()).toArray()).toEqual([10, 0, 0]);
    expect(take.pos(0.4, new THREE.Vector3()).toArray()).toEqual([-4, 0, 0]);
    expect(take.pos(1, new THREE.Vector3()).distanceTo(new THREE.Vector3(0, -2, 0)))
      .toBeLessThan(1e-12);
    const menorDistancia = Math.min(...Array.from({ length: 201 }, (_, i) =>
      take.pos(0.4 * i / 200, new THREE.Vector3()).length()));
    expect(menorDistancia).toBeGreaterThanOrEqual(1);
    expect(menorDistancia).toBeLessThan(1.02);
    expect(take.look(0, new THREE.Vector3()).toArray()).toEqual([0, 0, 0]);
    expect(take.look(0.2, new THREE.Vector3()).distanceTo(new THREE.Vector3(0, 0, 0)))
      .toBeGreaterThan(0);
    expect(take.look(0.4, new THREE.Vector3()).toArray()).toEqual([0, 0, 0]);
  });

  it('com progresso e intervalo juntos, intervalo recorta a fatia e progresso retempera dentro dela', () => {
    const combinado = lerPlanoDeCamera({
      ...base,
      movimento: {
        tipo: 'reta', de: [0, 0, 0], para: [10, 0, 0], intervalo: [0.2, 0.7],
        progresso: { tipo: 'rampa', de: 0, para: 1, ritmo: 'quadratic' },
      },
    });
    // k' = de + (ate - de) * progresso(k): a curva nunca vê o progresso fora da fatia [de, ate].
    const esperado = (k: number) => 10 * (0.2 + (0.7 - 0.2) * quadratic(k));
    for (const k of fases) {
      const out = combinado.pos(k, new THREE.Vector3());
      expect(out.x).toBeCloseTo(esperado(k), 10);
      expect([out.y, out.z]).toEqual([0, 0]);
    }
    // as pontas do intervalo DECLARADO são alcançadas de fato — não a sub-janela do progresso.
    expect(combinado.pos(0, new THREE.Vector3()).toArray()).toEqual([2, 0, 0]);
    expect(combinado.pos(1, new THREE.Vector3()).toArray()).toEqual([7, 0, 0]);
    // em k=0.5 o progresso (quadratic, parte devagar) ainda não teria avançado metade da
    // fatia: abaixo do meio-termo linear (4.5) que o intervalo sozinho daria — prova que o
    // retempero age DENTRO da fatia, não sobre o [0,1] cru do plano inteiro.
    expect(combinado.pos(0.5, new THREE.Vector3()).x).toBeCloseTo(3.25, 10);
    expect(combinado.pos(0.5, new THREE.Vector3()).x).toBeLessThan(4.5);
  });

  it('resolve números nomeados uma vez e mantém a validação dos campos', () => {
    const numeros = { duracao: 12, lente: 24, raio: 2, angulo: -0.3, altura: -1, entrada: 0.3,
      saida: 0.7, amplitude: 0.4, base: 0, frequencia: 0.9 };
    const dado = {
      ...base, duracao: 'duracao', lente: ['lente', 72],
      movimento: { tipo: 'orbita', centro: a.toArray(), raio: ['raio', 5], angulo: ['angulo', 1.7], altura: ['altura', 4] },
      mira: { tipo: 'passagem', de: c.toArray(), assunto: d.toArray(), rumo: a.toArray(), entrada: 'entrada', saida: 'saida' },
      inclinacao: { tipo: 'rampa', de: 'altura', para: 'amplitude' },
      efeitoDeVelocidade: { tipo: 'pulso', amplitude: 'amplitude', base: 'base', frequencia: 'frequencia' },
    };
    const literal = JSON.parse(JSON.stringify(dado), (_chave, valor) =>
      typeof valor === 'string' && Object.hasOwn(numeros, valor) ? numeros[valor as keyof typeof numeros] : valor);
    const antes = JSON.stringify(dado);
    const plano = lerPlanoDeCamera(dado, {}, numeros);
    const esperado = lerPlanoDeCamera(literal);
    expect(JSON.stringify(dado)).toBe(antes);
    for (const chave of Object.keys(numeros) as (keyof typeof numeros)[]) numeros[chave] = 99;
    expect([plano.dur, plano.fov0, plano.fov1]).toEqual([12, 24, 72]);
    for (const k of fases) {
      expect(plano.pos(k, new THREE.Vector3())).toEqual(esperado.pos(k, new THREE.Vector3()));
      expect(plano.look(k, new THREE.Vector3())).toEqual(esperado.look(k, new THREE.Vector3()));
      expect(plano.roll?.(k)).toBe(esperado.roll?.(k));
      expect(plano.warp?.(k)).toBe(esperado.warp?.(k));
    }
    for (const nome of ['ausente', 'constructor', '2 + 2']) {
      expect(() => lerPlanoDeCamera({ ...base, duracao: nome })).toThrow('duracao');
    }
    for (const invalido of [NaN, Infinity, 0, -1]) {
      expect(() => lerPlanoDeCamera({ ...base, duracao: 'tempo' }, {}, { tempo: invalido })).toThrow('duracao');
    }
    expect(() => lerPlanoDeCamera({ ...base, lente: ['lente', 72] }, {}, { lente: 180 })).toThrow('lente');
  });

  it('liga cada mira ao movimento do próprio plano, inclusive na passagem', () => {
    const pos = line(a, b);
    const miras = [
      [base.mira, still(c)],
      [{ tipo: 'pan', de: c.toArray(), para: d.toArray() }, panLook(c, d)],
      [{ tipo: 'pan', de: c.toArray(), para: d.toArray(), ritmo: 'linear' }, panLook(c, d, linear)],
      [{ tipo: 'pan-cedo', de: c.toArray(), para: d.toArray(), ate: 0.4 }, panThenHold(c, d, 0.4)],
      [{ tipo: 'pan-direcao', de: c.toArray(), para: d.toArray(), ate: 0.4 }, lookPan(pos, c, d, 0.4)],
      [{ tipo: 'passagem', de: c.toArray(), assunto: d.toArray(), rumo: a.toArray(), entrada: 0.3, saida: 0.7 }, lookEvento(pos, c, d, a, 0.3, 0.7)],
    ] as const;
    for (const [mira, esperado] of miras) {
      const plano = lerPlanoDeCamera({ ...base, mira });
      for (const k of fases) {
        expect(plano.look(k, new THREE.Vector3()).toArray())
          .toEqual(esperado(k, new THREE.Vector3()).toArray());
      }
    }
  });

  it('lê duração, lente e ritmos independentes sem inventar outro padrão', () => {
    const padrao = lerPlanoDeCamera(base);
    expect([padrao.dur, padrao.fov0, padrao.fov1]).toEqual([12, 24, 72]);
    expect(padrao.ease).toBeUndefined();
    expect(padrao.fovEase).toBeUndefined();
    for (const [nome, funcao] of Object.entries({ linear, quadratic, smooth, easeOut, glide, launch, settle, settleFreeze })) {
      const plano = lerPlanoDeCamera({ ...base, ritmo: nome, ritmoDaLente: 'linear' });
      for (const k of fases) {
        expect(plano.ease?.(k)).toBe(funcao(k));
        expect(plano.fovEase?.(k)).toBe(k);
      }
      const soLente = lerPlanoDeCamera({ ...base, ritmoDaLente: nome });
      expect(soLente.fovEase?.(0.2)).toBe(funcao(0.2));
    }
  });

  /**
   * A LENTE ANCORADA — a primitiva genérica do dolly zoom (item 108 v2).
   * Ela não interpola graus: devolve uma FUNÇÃO DA POSIÇÃO que segura
   * `d · tan(fov/2)` no valor da referência, isto é, mantém do mesmo
   * tamanho aparente um corpo parado em `centro`. Aqui se cobra a LEI,
   * não o número: em quatro distâncias diferentes o produto tem de sair
   * o MESMO, e o tamanho aparente de um corpo de raio arbitrário tem de
   * ficar parado no quadro. Se alguém trocar isto por uma interpolação
   * de graus, o produto deixa de ser constante e este teste reprova.
   */
  it('a lente ancorada segura o tamanho aparente do alvo em qualquer distância', () => {
    const centro = new THREE.Vector3(3, -4, 12);
    const plano = lerPlanoDeCamera({
      ...base,
      lente: { tipo: 'ancorada', centro: 'alvo', distancia: 'refDist', angulo: 'refFov' },
    }, { alvo: centro }, { refDist: 10, refFov: 40 });
    // o par publicado é o da referência, para quem só quer a ordem de grandeza
    expect([plano.fov0, plano.fov1]).toEqual([40, 40]);
    const constante = 10 * Math.tan(THREE.MathUtils.degToRad(20));
    const raio = 0.37; // um corpo qualquer parado no centro
    const alturaNoQuadro: number[] = [];
    for (const d of [10, 14, 19, 31.5]) {
      const pos = centro.clone().add(new THREE.Vector3(1, -2, 2).normalize().multiplyScalar(d));
      const fov = plano.fovDe!(pos);
      expect(d * Math.tan(THREE.MathUtils.degToRad(fov / 2))).toBeCloseTo(constante, 12);
      alturaNoQuadro.push(
        Math.tan(Math.atan(raio / d)) / Math.tan(THREE.MathUtils.degToRad(fov / 2))
      );
    }
    for (const h of alturaNoQuadro) expect(h).toBeCloseTo(alturaNoQuadro[0], 12);
    // na referência ela devolve exatamente a lente declarada
    const naReferencia = centro.clone().add(new THREE.Vector3(0, 0, 10));
    expect(plano.fovDe!(naReferencia)).toBeCloseTo(40, 12);
    // e a câmera EM CIMA do alvo não faz a lente explodir
    expect(plano.fovDe!(centro.clone())).toBe(40);
    // sem `ancorada`, nada muda: o plano de sempre não ganha função
    expect(lerPlanoDeCamera(base).fovDe).toBeUndefined();
  });

  it('lê o JSON de exemplo, resolve nomes e copia os dados sem os modificar', () => {
    const dado = JSON.parse(JSON.stringify(passoAoLado));
    const cru = JSON.stringify(dado);
    const pontos = { mirante: a.clone(), curvaDoDesvio: d.clone(), desvio: b.clone(), Alnilam: c.clone() };
    const plano = lerPlanoDeCamera(dado, pontos);
    expect(JSON.stringify(dado)).toBe(cru);
    expect(pontos.mirante.toArray()).toEqual(a.toArray());
    pontos.mirante.set(99, 99, 99);
    pontos.Alnilam.set(99, 99, 99);
    expect(plano.pos(0, new THREE.Vector3()).toArray()).toEqual(a.toArray());
    expect(plano.look(0.8, new THREE.Vector3()).toArray()).toEqual(c.toArray());
    const literal = structuredClone(base);
    const outro = lerPlanoDeCamera(literal);
    literal.movimento.de.fill(99);
    expect(outro.pos(0, new THREE.Vector3()).toArray()).toEqual(a.toArray());
  });

  it('lê inclinação e efeito fixos ou pulsantes, copiando os valores em tempo de relógio', () => {
    const padrao = lerPlanoDeCamera(base);
    expect([padrao.roll, padrao.warp]).toEqual([undefined, undefined]);
    for (const tipo of ['fixo', 'pulso']) {
      const chave = tipo === 'fixo' ? 'valor' : 'amplitude';
      const dado = {
        ...base, ritmo: 'launch',
        inclinacao: { tipo, [chave]: -0.12 },
        efeitoDeVelocidade: { tipo, [chave]: 0.7 },
      };
      const antes = JSON.stringify(dado);
      const plano = lerPlanoDeCamera(dado);
      expect(JSON.stringify(dado)).toBe(antes);
      dado.inclinacao[chave] = 0.9;
      dado.efeitoDeVelocidade[chave] = 0;
      for (const k of fases) {
        const fator = tipo === 'fixo' ? 1 : Math.sin(Math.PI * k);
        expect(plano.roll?.(k)).toBe(-0.12 * fator);
        expect(plano.warp?.(k)).toBe(0.7 * fator);
      }
    }
  });

  it('lê a luz do roteiro (F2b) no vocabulário do efeito, entre 0 e 1, e sem ela o relógio entrega 0', async () => {
    const semLuz = lerPlanoDeCamera(base);
    expect(semLuz.luz).toBeUndefined();
    const comLuz = lerPlanoDeCamera({ ...base, luz: { tipo: 'pulso', amplitude: 1 } });
    for (const k of fases) expect(comLuz.luz?.(k)).toBe(Math.sin(Math.PI * k));
    const recusas: [unknown, RegExp][] = [
      [{ tipo: 'pulso', amplitude: 1.2 }, /Roteiro: luz\.amplitude/],
      [{ tipo: 'fixo', valor: -0.1 }, /Roteiro: luz\.valor/],
      // cada parcela cabe, a soma não: a curva inteira é conferida
      [{ tipo: 'soma', curvas: [{ tipo: 'fixo', valor: 0.6 }, { tipo: 'pulso', amplitude: 0.6 }] },
        /Roteiro: luz deve permanecer entre 0 e 1/],
    ];
    for (const [luz, erro] of recusas) expect(() => lerPlanoDeCamera({ ...base, luz })).toThrow(erro);
    // o relógio só repassa: o plano sem a curva dá 0, o com ela dá a curva
    const { Journey } = await import('./journey');
    const filme = new Journey([semLuz, comLuz], [0, base.duracao]);
    expect(filme.at(base.duracao / 2).luz).toBe(0);
    expect(filme.at(base.duracao * 1.5).luz).toBe(1);
  });

  it('lê o corte seco (F4) como true ou false, recusa outro tipo, e o relógio diz qual plano abre num corte', async () => {
    const semCorte = lerPlanoDeCamera(base);
    expect(semCorte.corte).toBeUndefined();
    const comCorte = lerPlanoDeCamera({ ...base, corte: true });
    expect(comCorte.corte).toBe(true);
    expect(lerPlanoDeCamera({ ...base, corte: false }).corte).toBe(false);
    for (const corte of ['sim', 1, null]) {
      expect(() => lerPlanoDeCamera({ ...base, corte })).toThrow(/Roteiro: corte deve ser true ou false/);
    }
    const { Journey } = await import('./journey');
    const filme = new Journey([semCorte, comCorte], [0, base.duracao]);
    expect([filme.abreNumCorte(0), filme.abreNumCorte(1)]).toEqual([false, true]);
  });

  it('lê a câmera em pé: lente em número, nome ou par, inclinação, cada parte opcional e validada', () => {
    expect(lerPlanoDeCamera(base).retrato).toBeUndefined();
    const numeros = { aberta: 75, giro: 0.4 };
    expect(lerPlanoDeCamera({ ...base, retrato: { lente: ['aberta', 60] } }, {}, numeros).retrato)
      .toEqual({ fov: [75, 60], roll: undefined });
    const giro = lerPlanoDeCamera({ ...base, retrato: { lente: 66, inclinacao: 'giro' } }, {}, numeros).retrato!;
    expect([giro.fov, giro.roll!(0), giro.roll!(1)]).toEqual([66, 0.4, 0.4]);
    expect(lerPlanoDeCamera({ ...base, retrato: { inclinacao: -0.2 } }).retrato!.roll!(0.5)).toBe(-0.2);
    const alto = new THREE.Vector3(0, 1, 0);
    const fixa = lerPlanoDeCamera({ ...base, retrato: { mira: 'alto' } }, { alto }).retrato!;
    expect(fixa.look!(0.7, new THREE.Vector3())).toEqual(alto);
    expect(() => lerPlanoDeCamera({ ...base, retrato: { mira: 'ausente' } })).toThrow(/retrato\.mira/);
    for (const lente of [0, 180, [24, 180], [24], 'ausente']) {
      expect(() => lerPlanoDeCamera({ ...base, retrato: { lente } })).toThrow(/retrato\.lente/);
    }
    expect(() => lerPlanoDeCamera({ ...base, retrato: 60 })).toThrow(/retrato/);
  });

  it('em pé a mira e a inclinação também andam, com o progresso e o tempo do plano', async () => {
    const pontos = { a: new THREE.Vector3(0, 0, -1), b: new THREE.Vector3(1, 0, -1) };
    const retrato = {
      mira: { tipo: 'pan', de: 'a', para: 'b', ritmo: 'linear' },
      inclinacao: { tipo: 'rampa', de: 0.2, para: 0.4 },
    };
    const plano = lerPlanoDeCamera({ ...base, movimento: { tipo: 'fixo', ponto: [0, 0, 0] }, ritmo: 'glide', retrato }, pontos);
    expect(plano.retrato!.look!(0.25, new THREE.Vector3()).x).toBeCloseTo(0.25, 12);
    const { Journey } = await import('./journey');
    const { JourneyRig } = await import('./cameraRig');
    const cam = new THREE.PerspectiveCamera(50, 0.5);
    new JourneyRig(new Journey([plano], [0])).apply(cam, plano.dur / 4, 0);
    // no quarto do plano o `glide` andou 0,15625
    const mira = cam.getWorldDirection(new THREE.Vector3());
    expect(mira.x / -mira.z).toBeCloseTo(0.15625, 6);
    expect(() => lerPlanoDeCamera({ ...base, retrato: { mira: { tipo: 'pan', de: 'a', para: 'ausente' } } }, pontos))
      .toThrow(/retrato\.mira\.para/);
  });

  it('recusa dados inválidos antes de entregá-los à câmera, com o campo no erro', () => {
    const casos: [unknown, RegExp][] = [
      [null, /plano/],
      [{ ...base, duracao: 0 }, /duracao/],
      [{ ...base, duracao: Infinity }, /duracao/],
      [{ ...base, lente: [0, 72] }, /lente/],
      [{ ...base, lente: [24, 180] }, /lente/],
      [{ ...base, lente: [24] }, /lente/],
      [{ ...base, lente: [24, '72'] }, /lente/],
      [{ ...base, lente: { tipo: 'telefoto' } }, /lente.tipo/],
      [{ ...base, lente: { tipo: 'ancorada', centro: [0, 0, 0], distancia: 0, angulo: 40 } }, /lente.distancia/],
      [{ ...base, lente: { tipo: 'ancorada', centro: [0, 0, 0], distancia: 10, angulo: 0 } }, /lente.angulo/],
      [{ ...base, lente: { tipo: 'ancorada', centro: [0, 0, 0], distancia: 10, angulo: 180 } }, /lente.angulo/],
      [{ ...base, lente: { tipo: 'ancorada', centro: 'ausente', distancia: 10, angulo: 40 } }, /lente.centro/],
      [{ ...base, ritmo: 'constructor' }, /ritmo/],
      [{ ...base, ritmoDaLente: 'inexistente' }, /ritmoDaLente/],
      [{ ...base, movimento: { tipo: 'voar' } }, /movimento.tipo/],
      [{ ...base, movimento: { tipo: 'fixo', ponto: 'constructor' } }, /movimento.ponto/],
      [{ ...base, movimento: { tipo: 'fixo', ponto: [1, NaN, 3] } }, /movimento.ponto/],
      [{ ...base, movimento: { tipo: 'fixo', ponto: [1, 2] } }, /movimento.ponto/],
      [{ ...base, movimento: { tipo: 'fixo', ponto: new Array(3) } }, /movimento.ponto/],
      ...[null, [], [[0, 0, 0]], ['ausente', [1, 0, 0]], [[0, 0, 0], [0, 0, 0]],
        [[0, 0, 0], [NaN, 1, 2]], [[0, 0, 0], [1e308, 0, 0]]].map((pontos): [unknown, RegExp] => [
        { ...base, movimento: { tipo: 'trajeto', pontos } }, /movimento.pontos/,
      ]),
      [{ ...base, movimento: { tipo: 'orbita', centro: [0, 0, 0], raio: [-1, 2], angulo: [0, 1], altura: [0, 1] } }, /movimento.raio/],
      [{ ...base, movimento: { tipo: 'orbita', centro: [0, 0, 0], raio: [1, 2], angulo: [0, 1], altura: [0, 1], unidadeDoAngulo: 'voltas' } }, /movimento.unidadeDoAngulo/],
      [{ ...base, mira: { tipo: 'espiar' } }, /mira.tipo/],
      [{ ...base, mira: { tipo: 'pan-cedo', de: [1, 2, 3], para: [4, 5, 6], ate: 0 } }, /mira.ate/],
      [{ ...base, mira: { tipo: 'pan-direcao', de: [1, 2, 3], para: [4, 5, 6], ate: 1.1 } }, /mira.ate/],
      [{ ...base, mira: { tipo: 'passagem', de: a.toArray(), assunto: b.toArray(), rumo: c.toArray(), entrada: 0.8, saida: 0.3 } }, /mira.saida/],
      [{ ...base, inclinacao: null }, /inclinacao/],
      [{ ...base, inclinacao: { tipo: 'formula', valor: 1 } }, /inclinacao.tipo/],
      [{ ...base, inclinacao: { tipo: 'fixo', valor: NaN } }, /inclinacao.valor/],
      [{ ...base, inclinacao: { tipo: 'pulso' } }, /inclinacao.amplitude/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'fixo', valor: -0.1 } }, /efeitoDeVelocidade.valor/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'pulso', amplitude: 1.1 } }, /efeitoDeVelocidade.amplitude/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'pulso', amplitude: '0.5' } }, /efeitoDeVelocidade.amplitude/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'rampa', de: -0.1, para: 0.5 } }, /efeitoDeVelocidade.de/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'rampa', de: 0, para: 1.1 } }, /efeitoDeVelocidade.para/],
      [{ ...base, inclinacao: { tipo: 'rampa', de: 0, para: NaN } }, /inclinacao.para/],
      [{ ...base, inclinacao: { tipo: 'rampa', de: 0, para: 1, ritmo: 'constructor' } }, /inclinacao.ritmo/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'frenagem', amplitude: -1 } }, /efeitoDeVelocidade.amplitude/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'pulso', amplitude: 0.5, base: 0.6 } }, /efeitoDeVelocidade.base/],
      [{ ...base, efeitoDeVelocidade: { tipo: 'pulso', amplitude: 0.5, base: -0.1 } }, /efeitoDeVelocidade.base/],
      [{ ...base, inclinacao: { tipo: 'pulso', amplitude: 1e308, base: 1e308 } }, /inclinacao.base/],
      ...[0, 1.1, null].map((frequencia): [unknown, RegExp] => [
        { ...base, inclinacao: { tipo: 'pulso', amplitude: 0.1, frequencia } }, /inclinacao.frequencia/,
      ]),
    ];
    for (const [dado, erro] of casos) expect(() => lerPlanoDeCamera(dado)).toThrow(erro);
  });

  it('interpola rampas, freia e sobrepõe pulsos sem acompanhar mutações do dado', () => {
    const casos: [Record<string, unknown>, (k: number) => number][] = [
      [{ tipo: 'rampa', de: 0.8, para: 0.2 }, (k) => THREE.MathUtils.lerp(0.8, 0.2, k)],
      [{ tipo: 'rampa', de: 0.1, para: 0.7, ritmo: 'quadratic' }, (k) => THREE.MathUtils.lerp(0.1, 0.7, k * k)],
      [{ tipo: 'rampa', de: 0.2, para: 0.8, ritmo: 'smooth' }, (k) => THREE.MathUtils.lerp(0.2, 0.8, smooth(k))],
      [{ tipo: 'frenagem', amplitude: 0.9 }, (k) => 0.9 * (1 - k) * (1 - k)],
      [{ tipo: 'pulso', amplitude: 0.4, base: 0.3 }, (k) => 0.3 + 0.4 * Math.sin(Math.PI * k)],
      [{ tipo: 'pulso', amplitude: 0.4, base: 0.3, frequencia: 0.9 }, (k) => 0.3 + 0.4 * Math.sin(Math.PI * k * 0.9)],
      [{ tipo: 'decaimento', amplitude: 0.8, ate: 0.5 }, (k) => 0.8 * (1 - Math.min(k / 0.5, 1))],
      [{ tipo: 'decaimento', amplitude: 0.8, ate: 0.5, expoente: 2 },
        (k) => 0.8 * (1 - Math.min(k / 0.5, 1)) ** 2],
      [{ tipo: 'pulso-limitado', amplitude: 0.4, velocidade: 1.6 },
        (k) => 0.4 * Math.sin(Math.PI * Math.min(k * 1.6, 1))],
      [{ tipo: 'pulso-frenado', amplitude: 0.4, velocidade: 1.6 },
        (k) => 0.4 * Math.sin(Math.PI * Math.min(k * 1.6, 1)) * (1 - k)],
      [{ tipo: 'soma', curvas: [
        { tipo: 'pulso-frenado', amplitude: 0.2 },
        { tipo: 'rampa', de: 0, para: 0.3, ritmo: 'smooth' },
      ] }, (k) => 0.2 * Math.sin(Math.PI * k) * (1 - k) + 0.3 * smooth(k)],
      [{ tipo: 'pouso', para: 0.5, inicio: 0.4, pousaEm: 0.88, expoente: 1.55 },
        (k) => k <= 0.4 ? 0 : 0.5 * (1 - Math.pow(
          1 - Math.min(((k - 0.4) / 0.6) / 0.88, 1), 1.55
        ))],
    ];
    for (const [curva, esperado] of casos) {
      const dado = { ...base, ritmo: 'launch', inclinacao: curva, efeitoDeVelocidade: curva };
      const antes = JSON.stringify(dado);
      const plano = lerPlanoDeCamera(dado);
      expect(JSON.stringify(dado)).toBe(antes);
      Object.assign(curva, { de: 0, para: 0, amplitude: 0, base: 0, frequencia: 1, ritmo: 'linear' });
      for (const k of fases) {
        expect(plano.roll?.(k)).toBe(esperado(k));
        expect(plano.warp?.(k)).toBe(esperado(k));
      }
    }
    expect(lerPlanoDeCamera({ ...base, inclinacao: { tipo: 'rampa', de: -0.4, para: 0.4 } }).roll?.(0.25))
      .toBeCloseTo(-0.2, 15);
  });

  it('o passo lateral real faz um arco, entra e sai suavemente e mantém o assunto no quadro', async () => {
    const { Journey, auditarRoteiro } = await import('./journey');
    const { JourneyRig } = await import('./cameraRig');
    const audit = auditarRoteiro();
    const legenda = audit.captions.find((c) => c.text === 'Um passo ao lado')!;
    const { t0, dur } = audit.shots[legenda.shotIndex];
    const filme = new Journey();
    const inicio = filme.at(t0).pos;
    // o plano seguinte (a chegada a Antares) abre num corte: o fim é lido
    // no último instante deste plano, não no 1º do outro
    const fim = filme.at(t0 + dur - 1e-9).pos;
    const meio = filme.at(t0 + dur / 2).pos;
    expect(inicio.distanceTo(filme.at(t0 - 1e-6).pos)).toBe(0);
    expect(fim.distanceTo(filme.at(t0 + dur - 1e-6).pos)).toBeLessThan(1e-9);
    expect(meio.distanceTo(inicio.clone().lerp(fim, 0.5))).toBeGreaterThan(0.1);
    const dt = 1 / 60;
    const passoCentral = meio.distanceTo(filme.at(t0 + dur / 2 + dt).pos);
    expect(inicio.distanceTo(filme.at(t0 + dt).pos)).toBeLessThan(passoCentral / 10);
    expect(fim.distanceTo(filme.at(t0 + dur - dt).pos)).toBeLessThan(passoCentral / 10);
    const rig = new JourneyRig();
    const camera = new THREE.PerspectiveCamera();
    for (let i = 0; i <= dur * 60; i++) {
      const t = t0 + i / 60;
      rig.apply(camera, t, dt);
      const direcao = filme.at(t).look.sub(camera.position).normalize();
      expect(camera.getWorldDirection(new THREE.Vector3()).angleTo(direcao) * THREE.MathUtils.RAD2DEG)
        .toBeLessThan(1);
    }
  });

  it('mudar o JSON dirige posição, mira, lente, duração, inclinação e pulso no filme real', async () => {
    vi.resetModules();
    vi.doMock('./roteiros/galactico/cinturao.json', () => ({
      default: {
        planos: cinturao.planos.map((plano) => plano.camera !== passoAoLado ? plano : {
          ...plano,
          camera: {
            ...plano.camera,
            duracao: 9,
            movimento: { tipo: 'trajeto', pontos: [[13, 17, 19], [20, 25, 12], [27, 17, 19]] },
            mira: { tipo: 'fixo', ponto: [29, 31, 37] },
            lente: [23, 23],
            inclinacao: { tipo: 'pulso', amplitude: 0.3 },
            efeitoDeVelocidade: { tipo: 'pulso', amplitude: 0.7 },
          },
        }),
      },
    }));
    try {
      const { Journey, auditarRoteiro } = await import('./journey');
      const { JourneyRig, galacticUp } = await import('./cameraRig');
      const audit = auditarRoteiro();
      const legenda = audit.captions.find((c) => c.text === 'Um passo ao lado')!;
      const plano = audit.shots[legenda.shotIndex];
      expect(plano.dur).toBe(9);
      const t = plano.t0 + plano.dur / 4;
      const pose = new Journey().at(t);
      const nativa = new THREE.CatmullRomCurve3([
        new THREE.Vector3(13, 17, 19), new THREE.Vector3(20, 25, 12), new THREE.Vector3(27, 17, 19),
      ]);
      const posEsperada = nativa.getPointAt(0.25 ** 2 * (3 - 2 * 0.25));
      expect(pose.pos.distanceTo(posEsperada)).toBeLessThan(1e-12);
      expect(pose.look.toArray()).toEqual([29, 31, 37]);
      const pulso = 0.7 * Math.sin(Math.PI / 4);
      const inclinacao = 0.3 * Math.sin(Math.PI / 4);
      expect(pose.warp).toBe(pulso);
      expect(pose.roll).toBe(inclinacao);
      const camera = new THREE.PerspectiveCamera();
      const efeito = new JourneyRig().apply(camera, t, 1 / 60);
      expect(camera.position.distanceTo(posEsperada)).toBeLessThan(1e-12);
      expect(camera.fov).toBe(23 + pulso * 3.5);
      expect(efeito.warp).toBe(pulso);
      const direcao = new THREE.Vector3(29, 31, 37).sub(posEsperada).normalize();
      expect(camera.getWorldDirection(new THREE.Vector3()).distanceTo(direcao)).toBeLessThan(1e-14);
      const esperada = new THREE.PerspectiveCamera();
      esperada.position.copy(pose.pos);
      galacticUp(direcao, esperada.up);
      esperada.lookAt(pose.look);
      esperada.rotateZ(inclinacao);
      expect(camera.quaternion.angleTo(esperada.quaternion)).toBeLessThan(1e-7);
    } finally {
      vi.doUnmock('./roteiros/galactico/cinturao.json');
      vi.resetModules();
    }
  });

  it('as cinco cenas do mergulho respondem ao JSON, incluindo rampas no giro e no pós-processamento', async () => {
    const { auditarRoteiro: auditarAntes, Journey: JourneyAntes } = await import('./journey');
    const antes = auditarAntes();
    const indice = new JourneyAntes().planos.findIndex((s) => s.nome === 'antares');
    const inicio = antes.shots[indice].t0;
    const efeitos = [
      { tipo: 'fixo', valor: 0.5 },
      { tipo: 'rampa', de: 0.1, para: 0.9, ritmo: 'quadratic' },
      { tipo: 'pulso', amplitude: 0.4, base: 0.2 },
      { tipo: 'pulso', amplitude: 0.3, base: 0.15, frequencia: 0.9 },
      { tipo: 'frenagem', amplitude: 0.7 },
    ];
    const dados = {
      planos: mergulho.planos.map((plano, i) => i >= efeitos.length ? plano : ({
        ...plano,
        camera: {
          ...plano.camera, duracao: i === 0 ? plano.camera.duracao + 1 : plano.camera.duracao,
          movimento: { tipo: 'fixo', ponto: [13 + i, 17, 19] },
          mira: { tipo: 'fixo', ponto: [29, 31, 37] }, lente: [23, 23], ritmo: 'launch',
          inclinacao: { tipo: 'rampa', de: -0.2, para: 0.4, ritmo: 'smooth' },
          efeitoDeVelocidade: efeitos[i],
        },
      })),
    };
    vi.resetModules();
    vi.doMock('./roteiros/galactico/mergulho.json', () => ({ default: dados }));
    try {
      const { Journey, auditarRoteiro } = await import('./journey');
      const { JourneyRig, galacticUp } = await import('./cameraRig');
      const depois = auditarRoteiro();
      expect(depois.shotCount).toBe(antes.shotCount);
      expect(depois.duration).toBe(antes.duration + 1);
      const k = 0.25;
      const esperados = [
        0.5,
        THREE.MathUtils.lerp(0.1, 0.9, k * k),
        0.2 + 0.4 * Math.sin(Math.PI * k),
        0.15 + 0.3 * Math.sin(Math.PI * k * 0.9),
        0.7 * (1 - k) * (1 - k),
      ];
      let t0 = inicio;
      for (const [i, plano] of dados.planos.slice(0, efeitos.length).entries()) {
        const t = t0 + plano.camera.duracao * k;
        const pose = new Journey().at(t);
        expect(pose.pos.toArray()).toEqual([13 + i, 17, 19]);
        expect(pose.warp).toBe(esperados[i]);
        const inclinacao = THREE.MathUtils.lerp(-0.2, 0.4, smooth(k));
        expect(pose.roll).toBe(inclinacao);
        const camera = new THREE.PerspectiveCamera();
        expect(new JourneyRig().apply(camera, t, 1 / 60).warp).toBe(esperados[i]);
        expect(camera.fov).toBe(23 + esperados[i] * 3.5);
        const esperada = new THREE.PerspectiveCamera();
        esperada.position.copy(pose.pos);
        galacticUp(pose.look.clone().sub(pose.pos).normalize(), esperada.up);
        esperada.lookAt(pose.look);
        esperada.rotateZ(inclinacao);
        expect(camera.quaternion.angleTo(esperada.quaternion)).toBeLessThan(1e-7);
        t0 += plano.camera.duracao;
      }
    } finally {
      vi.doUnmock('./roteiros/galactico/mergulho.json');
      vi.resetModules();
    }
  });

  it('a abertura e Sirius usam o JSON e as distâncias calculadas no filme real', async () => {
    const { auditarRoteiro: auditarAntes } = await import('./journey');
    const antes = auditarAntes();
    const dados = {
      planos: abertura.planos.map((plano, i) => ({
        ...plano,
        camera: {
          ...plano.camera, duracao: i === 0 ? 8 : plano.camera.duracao,
          movimento: i === 1 ? {
            tipo: 'helice', centro: [0, 0, 0], raio: [2, 5], angulo: [-0.3, 1.7], altura: [-1, 4],
            distancia: ['distanciaFinal', 'distanciaInicial'], ritmoDaDirecao: 'linear',
          } : { tipo: 'fixo', ponto: [13 + i, 17, 19] },
          mira: { tipo: 'fixo', ponto: [29, 31, 37] },
          lente: [23, 43], ritmo: 'linear', ritmoDaLente: 'smooth',
          inclinacao: { tipo: 'fixo', valor: -0.2 },
          efeitoDeVelocidade: { tipo: 'pulso', amplitude: 0.7 },
        },
        legendas: [{ em: 0.1, texto: `abertura pelo roteiro ${i}`, duracao: 1 }],
      })),
    };
    vi.resetModules();
    vi.doMock('./roteiros/galactico/abertura.json', () => ({ default: dados }));
    try {
      const { Journey, auditarRoteiro } = await import('./journey');
      const { D_ABERTURA_PC, D_SAIDA_PC } = await import('./filmes/galactico/atos/abertura');
      const { JourneyRig, galacticUp } = await import('./cameraRig');
      const depois = auditarRoteiro();
      expect(depois.shotCount).toBe(antes.shotCount);
      expect(depois.duration).toBe(antes.duration + 2);
      const filme = new Journey();
      const k = 0.25;
      let t0 = 0;
      for (const [i, plano] of dados.planos.entries()) {
        const t = t0 + plano.camera.duracao * k;
        const pose = filme.at(t);
        const pos = i === 1 ? orbit(new THREE.Vector3(), 2, 5, -0.3, 1.7, -1, 4)(k, new THREE.Vector3())
          .normalize().multiplyScalar(D_SAIDA_PC * (D_ABERTURA_PC / D_SAIDA_PC) ** k)
          : new THREE.Vector3(13 + i, 17, 19);
        expect(pose.pos.distanceTo(pos)).toBeLessThan(1e-14);
        expect(pose.look.toArray()).toEqual([29, 31, 37]);
        const pulso = 0.7 * Math.sin(Math.PI * k);
        expect(pose.warp).toBe(pulso);
        expect(pose.roll).toBe(-0.2);
        expect(pose.fov).toBe(THREE.MathUtils.lerp(23, 43, smooth(k)));
        const camera = new THREE.PerspectiveCamera();
        expect(new JourneyRig().apply(camera, t, 1 / 60).warp).toBe(pulso);
        expect(camera.position.distanceTo(pos)).toBeLessThan(1e-14);
        expect(camera.fov).toBe(pose.fov + pulso * 3.5);
        const esperada = new THREE.PerspectiveCamera();
        esperada.position.copy(pos);
        galacticUp(pose.look.clone().sub(pos).normalize(), esperada.up);
        esperada.lookAt(pose.look);
        esperada.rotateZ(-0.2);
        expect(camera.quaternion.angleTo(esperada.quaternion)).toBeLessThan(1e-7);
        expect(depois.captions.find((c) => c.text === plano.legendas[0].texto)?.t0)
          .toBe(t0 + plano.camera.duracao * 0.1);
        t0 += plano.camera.duracao;
      }
      expect(depois.shots[3].t0).toBe(t0);
    } finally {
      vi.doUnmock('./roteiros/galactico/abertura.json');
      vi.resetModules();
    }
  });

  it('a passagem rente a 180° vira pelo lado do plano, sem salto, e o galáctico sai bit a bit igual', async () => {
    // O ORÁCULO é o `lookEvento` de ANTES (bdb832e9), verbatim, com o ramo
    // que trocava o eixo em dot < −0,9995; os filmes são montados duas
    // vezes, com ele e com o de agora
    const slerpAntigo = (u: THREE.Vector3, v: THREE.Vector3, t: number, out: THREE.Vector3) => {
      const dot = THREE.MathUtils.clamp(u.dot(v), -1, 1);
      if (dot > 0.9995) return out.copy(u).lerp(v, t).normalize();
      if (dot < -0.9995) {
        const eixo = new THREE.Vector3(Math.abs(u.x) < 0.9 ? 1 : 0, Math.abs(u.x) < 0.9 ? 0 : 1, 0);
        eixo.cross(u).normalize();
        return out.copy(u).applyAxisAngle(eixo, Math.PI * t);
      }
      const omega = Math.acos(dot);
      const so = Math.sin(omega);
      return out.copy(u).multiplyScalar(Math.sin((1 - t) * omega) / so).addScaledVector(v, Math.sin(t * omega) / so);
    };
    const lookEventoAntigo = (
      posDe: (k: number, out: THREE.Vector3) => THREE.Vector3,
      de0: THREE.Vector3, assunto: THREE.Vector3, rumo: THREE.Vector3, k1: number, k2: number
    ) => {
      const p = new THREE.Vector3();
      const dirA = new THREE.Vector3();
      const dirB = new THREE.Vector3();
      const dir = new THREE.Vector3();
      return (k: number, out: THREE.Vector3) => {
        posDe(k, p);
        const [de, para, t] = k <= k1 ? [de0, assunto, glide(k / k1)]
          : k <= k2 ? [assunto, assunto, 1] : [assunto, rumo, glide((k - k2) / (1 - k2))];
        dirA.copy(de).sub(p);
        const la = dirA.length();
        if (la > 1e-20) dirA.multiplyScalar(1 / la);
        dirB.copy(para).sub(p);
        const lb = dirB.length();
        if (lb > 1e-20) dirB.multiplyScalar(1 / lb);
        slerpAntigo(dirA, dirB, t, dir);
        return out.copy(p).addScaledVector(dir, 1);
      };
    };
    type Filmes = typeof import('./filme')['FILMES'];
    const montar = (filmes: Filmes, id: string) => filmes.get(id)!().journey;
    vi.resetModules();
    vi.doMock('./movimentos', async (original) => ({
      ...(await original<typeof import('./movimentos')>()),
      lookEvento: lookEventoAntigo,
      lookPan: (posDe: (k: number, out: THREE.Vector3) => THREE.Vector3, de: THREE.Vector3, para: THREE.Vector3, fim: number) =>
        lookEventoAntigo(posDe, de, para, para, fim, 1),
    }));
    let antigos: Filmes;
    try {
      antigos = (await import('./filme')).FILMES;
    } finally {
      vi.doUnmock('./movimentos');
      vi.resetModules();
    }
    const { FILMES } = await import('./filme');
    const campos = (s: ReturnType<ReturnType<typeof montar>['at']>) =>
      [...s.pos.toArray(), ...s.look.toArray(), s.fov, s.warp, s.roll];
    const mira = (j: ReturnType<typeof montar>, t: number) => {
      const s = j.at(t);
      return s.look.sub(s.pos).normalize();
    };
    /** o maior giro da mira entre amostras de 1 ms em [t0, t1], em graus */
    const maiorPasso = (j: ReturnType<typeof montar>, t0: number, t1: number) => {
      let maior = 0;
      let antes = mira(j, t0);
      for (let i = 1; t0 + i / 1000 <= t1; i++) {
        const agora = mira(j, t0 + i / 1000);
        maior = Math.max(maior, THREE.MathUtils.radToDeg(antes.angleTo(agora)));
        antes = agora;
      }
      return maior;
    };

    // o galáctico aprovado: os MESMOS doubles a 60 quadros/s, do 0 ao fim
    const galAntigo = montar(antigos, 'galactico');
    const galNovo = montar(FILMES, 'galactico');
    const quadros = Math.floor(galNovo.duration * 60);
    let iguais = 0;
    for (let i = 0; i <= quadros; i++) {
      const velho = campos(galAntigo.at(i / 60));
      const novo = campos(galNovo.at(i / 60));
      if (velho.every((x, n) => Object.is(x, novo[n]))) iguais++;
    }
    expect(iguais).toBe(quadros + 1);

    // os saltos medidos na auditoria (estelar `volta`; solar Marte e
    // Titã): o de antes salta num milissegundo, o de agora desliza
    const antes = { estelar: montar(antigos, 'estelar'), solar: montar(antigos, 'solar') };
    const agora = { estelar: montar(FILMES, 'estelar'), solar: montar(FILMES, 'solar') };
    const casos = [['estelar', 205.944, 100], ['solar', 130.868, 15], ['solar', 279.482, 8]] as const;
    for (const [id, t, saltoAntigo] of casos) {
      expect(maiorPasso(antes[id], t - 0.05, t + 0.05), `${id} t=${t} antes`).toBeGreaterThan(saltoAntigo);
      expect(maiorPasso(agora[id], t - 0.05, t + 0.05), `${id} t=${t} agora`).toBeLessThan(0.15);
    }

    // seek = play: o lado é do plano — a volta lida de trás para frente
    // num filme recém-montado dá os mesmos doubles que lida em ordem
    const aoContrario = montar(FILMES, 'estelar');
    const instantes = Array.from({ length: 121 }, (_, i) => 205.5 + i / 60);
    const lidos = instantes.map((t) => campos(agora.estelar.at(t)));
    for (let i = instantes.length - 1; i >= 0; i--) {
      expect(campos(aoContrario.at(instantes[i]))).toEqual(lidos[i]);
    }
    // folga para a máquina do GitHub, que é várias vezes mais lenta (o padrão de 5 s derrubou publicações)
  }, 30_000);
});
