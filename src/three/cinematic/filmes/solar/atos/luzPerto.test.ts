// Serve: dono — em "O que a luz toca", depois do Sol, a luz toca a rocha nua de Mercúrio no terminador e o mar da Terra, com o brilho do Sol no meio do quadro
// O COMEÇO DO ATO III do corte novo (`?filme=luz`): Mercúrio e a Terra, na
// câmera do JourneyRig, deitada e em pé, e no relógio do filme.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { AU_KM } = await import('../../../../../lib/atlas/elementosOrbitais');
const { RELOGIOS_SOLAR } = await import('../pinos');
const { MERCURIO, R_MERCURIO, R_TERRA, SOL, TERRA, UA, ate } = await import('./geometria');
const { ALTURA_DA_ORBITA_KM, ALTURA_SOBRE_MERCURIO_KM, ARCO_DO_MAR, DURACAO_DE_MERCURIO, DURACAO_DO_MAR } = await import('./luzPerto');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const graus = THREE.MathUtils.radToDeg;
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};
const camera = (t: number, aspect: number) => {
  const cam = new THREE.PerspectiveCamera(50, aspect, 1e-12, 1);
  new JourneyRig(journey, filme.cima).apply(cam, t, 0);
  cam.updateMatrixWorld();
  return cam;
};
/** a fração da linha do meio (deitado) ou da coluna do meio (em pé) em que o chão passa do aceso ao escuro */
function terminadorNoQuadro(cam: THREE.PerspectiveCamera, centro: THREE.Vector3, raio: number, sol: THREE.Vector3) {
  const deitado = cam.aspect > 1;
  let antes: boolean | null = null;
  for (let k = 0; k <= 400; k++) {
    const f = k / 400;
    // o raio pela base da câmera (x à direita, y para cima, −z à frente)
    const meia = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const [x, y] = deitado ? [(2 * f - 1) * meia * cam.aspect, 0] : [0, (1 - 2 * f) * meia];
    const d = new THREE.Vector3(x, y, -1).transformDirection(cam.matrixWorld);
    const oc = cam.position.clone().sub(centro);
    const b = oc.dot(d);
    const disc = b * b - (oc.lengthSq() - raio * raio);
    if (disc < 0) return { espaco: true, f: null };
    const aceso = oc.addScaledVector(d, -b - Math.sqrt(disc)).dot(sol) > 0;
    if (antes !== null && aceso !== antes) return { espaco: false, f, acesoAntes: antes };
    antes = aceso;
  }
  return { espaco: false, f: null };
}

describe('o começo do ato III de "O que a luz toca": Mercúrio e a Terra', () => {
  it('dois planos em corte entre a fonte e Júpiter, no relógio da Terra, com a data parada', () => {
    const m = plano('mercurioTerminador');
    const t = plano('terraBrilhoNoMar');
    expect(filme.shots[m.i - 1].nome).toBe('solLimbo');
    expect(t.i).toBe(m.i + 1);
    expect(filme.shots[t.i + 1].nome).toBe('jupiterGirando');
    expect(filme.planosPorAto[2]).toBe(2);
    expect(journey.abreNumCorte(m.i) && journey.abreNumCorte(t.i)).toBe(true);
    expect(filme.shots[m.i].dur).toBe(DURACAO_DE_MERCURIO);
    expect(filme.shots[t.i].dur).toBe(DURACAO_DO_MAR);
    for (const p of [m, t]) {
      expect(filme.shots[p.i].acompanha).toBeUndefined();
      expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.a);
      expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.a);
    }
  });

  it('a legenda diz o tempo de luz do pino, arredondado: 4 min até Mercúrio, 8 até a Terra', () => {
    const minutos = (p: THREE.Vector3) => (p.distanceTo(SOL) / UA) * AU_KM / 299792.458 / 60;
    expect(Math.round(minutos(MERCURIO))).toBe(4);
    expect(Math.round(minutos(TERRA))).toBe(8);
    const legendas = filme.shots.flatMap((s) => (s.captions ?? []).map((c) => c.text));
    expect(legendas.some((l) => l.includes('Mercúrio') && l.includes('quatro minutos'))).toBe(true);
    expect(legendas.some((l) => l.includes('Terra') && l.includes('oito minutos'))).toBe(true);
  });

  it('Mercúrio: só chão (nada de espaço), a 1300 km, e o terminador entra e para a ~2/3 do quadro, deitado e em pé', () => {
    const { inicio, fim } = plano('mercurioTerminador');
    const sol = ate(MERCURIO, SOL);
    for (const aspect of [16 / 9, 390 / 844]) {
      const comeco = terminadorNoQuadro(camera(inicio, aspect), MERCURIO, R_MERCURIO, sol);
      const final = terminadorNoQuadro(camera(fim - 1e-6, aspect), MERCURIO, R_MERCURIO, sol);
      expect(comeco.espaco || final.espaco).toBe(false);
      // no começo o terminador não cruza o meio do quadro (deitado) ou mal toca a
      // borda de cima (em pé, o escuro em cima); no fim, o escuro é ~1/3
      expect(comeco.f === null || (comeco.f < 0.02 && comeco.acesoAntes === false), `aspect ${aspect.toFixed(2)}`).toBe(true);
      const alvo = aspect > 1 ? 2 / 3 : 1 / 3;
      expect(Math.abs((final.f ?? 0) - alvo), `aspect ${aspect.toFixed(2)}`).toBeLessThan(0.05);
    }
    const altura = (journey.at(inicio + 6).pos.distanceTo(MERCURIO) / R_MERCURIO - 1) * 2440.53;
    expect(altura).toBeCloseTo(ALTURA_SOBRE_MERCURIO_KM, 3);
  });

  it('a Terra: a 1200 km, a câmera anda o arco escolhido, o brilho no meio do quadro com o Sol a 30–40°, o limbo em cima e o Sol fora', () => {
    const { inicio, fim } = plano('terraBrilhoNoMar');
    const sol = ate(TERRA, SOL);
    const kmPorPc = 6378.1366 / R_TERRA;
    const de = journey.at(inicio).pos.clone().sub(TERRA);
    expect(graus(de.angleTo(journey.at(fim - 1e-6).pos.clone().sub(TERRA)))).toBeCloseTo(ARCO_DO_MAR, 3);
    for (const t of [inicio, inicio + 7.5, fim - 1e-6]) {
      const { pos, look } = journey.at(t);
      expect((pos.distanceTo(TERRA) * kmPorPc) - 6378.1366).toBeCloseTo(ALTURA_DA_ORBITA_KM, 3);
      const normal = look.clone().sub(TERRA).normalize();
      const altura = 90 - graus(normal.angleTo(sol));
      expect(altura).toBeGreaterThan(30);
      expect(altura).toBeLessThan(40);
      // o brilho: a normal divide ao meio o Sol e a câmera (no meio do plano a
      // mira, em reta entre os brilhos das pontas, fica a ~1e-3 rad dele)
      expect(Math.abs(normal.angleTo(sol) - normal.angleTo(pos.clone().sub(look)))).toBeLessThan(2e-3);
      for (const aspect of [16 / 9, 390 / 844]) {
        const cam = camera(t, aspect);
        const brilho = look.clone().project(cam);
        expect(Math.hypot(brilho.x, brilho.y)).toBeLessThan(1e-6);
        // o limbo na vertical do meio, no alto do quadro (o cima do quadro é a vertical do lugar)
        const vertical = pos.clone().sub(TERRA).normalize();
        const frente = look.clone().sub(pos).normalize();
        const horizonte = frente.clone().addScaledVector(vertical, -frente.dot(vertical)).normalize();
        const mergulho = Math.acos(R_TERRA / pos.distanceTo(TERRA));
        const limbo = pos.clone().add(horizonte.multiplyScalar(Math.cos(mergulho)).addScaledVector(vertical, -Math.sin(mergulho))).project(cam);
        // nas pontas do arco o cima do quadro sai ~1° da vertical: 2% da meia largura deitado, 5% em pé
        expect(Math.abs(limbo.x)).toBeLessThan(aspect > 1 ? 0.02 : 0.05);
        // em pé a lente é mais aberta (o brilho menor no quadro) e o limbo desce um pouco
        const [baixo, alto] = aspect > 1 ? [0.4, 0.7] : [0.3, 0.5];
        expect(limbo.y).toBeGreaterThan(baixo);
        expect(limbo.y).toBeLessThan(alto);
        const fora = graus(frente.angleTo(SOL.clone().sub(pos)));
        expect(fora).toBeGreaterThan(55);
      }
    }
  });
});
