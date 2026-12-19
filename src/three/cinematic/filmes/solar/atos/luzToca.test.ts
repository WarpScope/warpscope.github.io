// Serve: dono — em "O que a luz toca" Júpiter fica parado, em disco cheio e aceso, enquanto a data corre a dez minutos por segundo e a Grande Mancha atravessa o disco acesa
// O ATO III do corte novo (`?filme=luz`): o plano de Júpiter, na câmera do
// JourneyRig, deitada e em pé, e no relógio do filme.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { IAU_ORIENTATIONS } = await import('../../../../../lib/atlas/iauOrientation');
const { GRM_NA_TEXTURA, RELOGIOS_SOLAR } = await import('../pinos');
const { JUPITER, SOL, naSuperficie } = await import('./geometria');
const { raiosDoGigantePc } = await import('../../../../world/corpos/gigante');
const { default: luzToca } = await import('../../../roteiros/solar/luz-toca.json');
const { DEZ_MINUTOS_POR_SEGUNDO, DURACAO_DE_JUPITER } = await import('./luzToca');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const i = filme.shots.findIndex((s) => s.nome === 'jupiterGirando');
const inicio = filme.starts[i];
const fim = inicio + filme.shots[i].dur;
const graus = THREE.MathUtils.radToDeg;

describe('o ato III de "O que a luz toca": Júpiter girando', () => {
  it('um plano de 15 s em corte, depois do mar da Terra, no relógio novo, a dez minutos por segundo, acompanhando Júpiter', () => {
    expect(filme.shots[i - 1].nome).toBe('terraBrilhoNoMar');
    expect(filme.planosPorAto[3]).toBe(1);
    expect(journey.abreNumCorte(i)).toBe(true);
    expect(filme.shots[i].dur).toBe(DURACAO_DE_JUPITER);
    expect(DEZ_MINUTOS_POR_SEGUNDO).toBeCloseTo(1 / 144, 15);
    expect(filme.shots[i].acompanha).toBe('jupiter');
    expect(filme.trocas[0]).toEqual({ t: inicio, duracao: 0, de: 'a', para: 'luzJupiter' });
    expect(filme.jdDoFilme(inicio)).toBe(RELOGIOS_SOLAR.luzJupiter);
    expect(filme.jdDoFilme(inicio + 6)).toBeCloseTo(RELOGIOS_SOLAR.luzJupiter + 6 / 144, 9);
  });

  it('a câmera não se move (em relação ao pino) e o disco enche o quadro com folga: 72–80% da altura deitado, 76–84% da largura em pé', () => {
    const p0 = journey.at(inicio).pos;
    for (let t = inicio; t < fim; t += 0.5) expect(journey.at(t).pos.distanceTo(p0)).toBeLessThan(1e-15);
    // deitado a altura é a do raio polar (as faixas correm deitadas), em pé a largura é a do equador
    const { a, c } = raiosDoGigantePc('jupiter');
    for (const [aspect, minimo, maximo] of [[16 / 9, 0.72, 0.8], [390 / 844, 0.76, 0.84]]) {
      const cam = new THREE.PerspectiveCamera(50, aspect);
      new JourneyRig(journey, filme.cima).apply(cam, inicio + 7, 0);
      const raio = Math.asin((aspect > 1 ? c : a) / cam.position.distanceTo(JUPITER));
      const meiaAltura = THREE.MathUtils.degToRad(cam.fov) / 2;
      // o disco na menor dimensão do quadro (a altura deitado, a largura em pé)
      const meia = aspect > 1 ? meiaAltura : Math.atan(Math.tan(meiaAltura) * aspect);
      const fracao = Math.tan(raio) / Math.tan(meia);
      expect(fracao, `aspect ${aspect.toFixed(2)}`).toBeGreaterThan(minimo);
      expect(fracao, `aspect ${aspect.toFixed(2)}`).toBeLessThan(maximo);
    }
  });

  it('o disco fora do meio: deitado, o canto de baixo à esquerda (onde a legenda mora) fica no céu; em pé, o disco cabe na largura', () => {
    const { a, c } = raiosDoGigantePc('jupiter');
    const borda = (aspect: number, t = inicio + 7) => {
      const cam = new THREE.PerspectiveCamera(50, aspect);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      // o contorno do disco no quadro, por pontos do limbo (equador × polo, aproximado pela elipse dos raios)
      const frente = JUPITER.clone().sub(cam.position).normalize();
      const x = new THREE.Vector3(1, 0, 0).transformDirection(cam.matrixWorld);
      const y = frente.clone().cross(x).negate();
      return Array.from({ length: 72 }, (_, k) => {
        const g = (k / 72) * 2 * Math.PI;
        return JUPITER.clone().addScaledVector(x, a * Math.cos(g)).addScaledVector(y, c * Math.sin(g)).project(cam);
      });
    };
    // deitado, num quadro de 1280×720 (medido nas fotos com a interface, filme tocando), as duas
    // legendas juntas: a 1ª linha da 2ª vai até x = 336 px (y de 451 a 490), daí até a 3ª linha da
    // 1ª até x = 384 (y de 501 a 581) e a última linha da 2ª até x = 416 (y de 601 a 640); folga de 20 px
    const px = (x: number, y: number) => [x / 640 - 1, 1 - y / 360];
    const dentro = (p: THREE.Vector3, [x, y]: number[]) => p.x < x && p.y < y;
    const legenda = (p: THREE.Vector3) => dentro(p, px(356, 431)) || dentro(p, px(404, 481)) || dentro(p, px(436, 581));
    // no meio de cada legenda (4 s e 10,5 s do plano) e entre elas
    for (const t of [inicio + 4, inicio + 7, inicio + 10.5]) expect(borda(16 / 9, t).some(legenda), `t ${t}`).toBe(false);
    for (const p of borda(390 / 844)) expect(Math.abs(p.x)).toBeLessThan(0.97);
  });

  it('fase de 25–35° e a Mancha atravessa acesa: da esquerda (≤ −40°) à direita (≥ +40°), sempre a menos de 75° do Sol', () => {
    const rumo = journey.at(inicio).pos.clone().sub(JUPITER).normalize();
    const sol = SOL.clone().sub(JUPITER).normalize();
    const fase = graus(rumo.angleTo(sol));
    expect(fase).toBeGreaterThanOrEqual(25);
    expect(fase).toBeLessThanOrEqual(35);
    // a longitude da Mancha a partir do ponto sob a câmera, com sinal (+ para a tarde)
    const sobACamera = (t: number) => {
      const mapa = naSuperficie(IAU_ORIENTATIONS.jupiter, filme.jdDoFilme(t));
      const mancha = mapa(GRM_NA_TEXTURA.lat, GRM_NA_TEXTURA.lonLeste);
      const polo = mapa(90, 0);
      const plano = (v: THREE.Vector3) => v.clone().addScaledVector(polo, -v.dot(polo)).normalize();
      const a = plano(rumo);
      const b = plano(mancha);
      return graus(Math.atan2(polo.dot(new THREE.Vector3().crossVectors(a, b)), a.dot(b)));
    };
    // medido −45,7° e +45,0°; do Sol, de 32,7° a 67,9° (o terminador a 90°)
    expect(sobACamera(inicio)).toBeLessThanOrEqual(-40);
    expect(sobACamera(fim - 1e-6)).toBeGreaterThanOrEqual(40);
    for (let t = inicio; t < fim; t += 0.5) {
      const mancha = naSuperficie(IAU_ORIENTATIONS.jupiter, filme.jdDoFilme(t))(GRM_NA_TEXTURA.lat, GRM_NA_TEXTURA.lonLeste);
      expect(graus(mancha.angleTo(sol)), `t=${(t - inicio).toFixed(1)}`).toBeLessThan(75);
    }
  });

  it('acompanhar corpo que não é gigante é erro na montagem, com o nome do plano e do corpo', () => {
    const io = { planos: luzToca.planos.map((p) => ({ ...p, camera: { ...p.camera, acompanha: 'io' } })) };
    expect(() => montarFilmeSolar([io], { ...CORTE_LUZ, relogioDoAto: ['a'] })).toThrow(/jupiterGirando.*io/);
  });
});
