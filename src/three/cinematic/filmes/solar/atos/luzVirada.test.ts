// Serve: dono — em "O que a luz toca", depois de Júpiter, a virada: Io acesa na frente das faixas de Júpiter e o gelo riscado de Europa com Júpiter nascendo atrás dele
// O ATO IV do corte novo (`?filme=luz`): Io e Europa, na câmera do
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
const { RELOGIOS_SOLAR } = await import('../pinos');
const { EUROPA, IO, JUPITER, R_EUROPA, R_IO, R_JUPITER, SOL } = await import('./geometria');
const { DURACAO_DE_EUROPA, DURACAO_DE_IO } = await import('./luzVirada');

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
/** onde o raio da câmera pela fração (x, y) do quadro (0..1, de cima à esquerda) toca a esfera, ou null */
function toque(cam: THREE.PerspectiveCamera, x: number, y: number, centro: THREE.Vector3, raio: number) {
  const meia = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  const d = new THREE.Vector3((2 * x - 1) * meia * cam.aspect, (1 - 2 * y) * meia, -1).transformDirection(cam.matrixWorld);
  const oc = cam.position.clone().sub(centro);
  const b = oc.dot(d);
  const disc = b * b - (oc.lengthSq() - raio * raio);
  return disc < 0 || -b - Math.sqrt(disc) < 0 ? null : cam.position.clone().addScaledVector(d, -b - Math.sqrt(disc));
}
const noQuadro = (p: THREE.Vector3, cam: THREE.PerspectiveCamera) => {
  const q = p.clone().project(cam);
  return { x: (q.x + 1) / 2, y: (1 - q.y) / 2 };
};
/** pontos de tela (CSS) por ponto do mapa (`largura` pontos na volta), no chão a `distancia` */
const pontosPorPontoDoMapa = (cam: THREE.PerspectiveCamera, raio: number, largura: number, distancia: number, linhas: number) =>
  ((2 * Math.PI * raio) / largura) / ((2 * distancia * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / linhas);
const TELAS = [[16 / 9, 720], [390 / 844, 844]] as const;

describe('o ato IV de "O que a luz toca": Io e Europa', () => {
  it('dois planos em corte depois de Júpiter, no relógio de JD_J (degrau no corte), com a data parada e sem acompanhar', () => {
    const io = plano('ioNaFrente');
    const eu = plano('europaGelo');
    expect(filme.shots[io.i - 1].nome).toBe('jupiterGirando');
    expect(eu.i).toBe(io.i + 1);
    expect(filme.planosPorAto[4]).toBe(2);
    expect(journey.abreNumCorte(io.i) && journey.abreNumCorte(eu.i)).toBe(true);
    expect(filme.shots[io.i].dur).toBe(DURACAO_DE_IO);
    expect(filme.shots[eu.i].dur).toBe(DURACAO_DE_EUROPA);
    expect(filme.trocas.find((x) => x.para === 'jupiter')).toEqual({ t: io.inicio, duracao: 0, de: 'luzJupiter', para: 'jupiter' });
    for (const p of [io, eu]) {
      expect(filme.shots[p.i].acompanha).toBeUndefined();
      expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.jupiter);
      expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.jupiter);
    }
    const legendas = (p: { i: number }) => (filme.shots[p.i].captions ?? []).map((c) => c.text);
    expect(legendas(io).some((l) => l.includes('Io'))).toBe(true);
    expect(legendas(eu).some((l) => l.includes('Europa'))).toBe(true);
  });

  it('Io inteira na frente do disco aceso de Júpiter, acesa (fase 55–70°), à direita do centro, nítida, com o canto da legenda no céu', () => {
    const { inicio, fim } = plano('ioNaFrente');
    const solEmJupiter = SOL.clone().sub(JUPITER).normalize();
    expect(graus(solEmJupiter.angleTo(IO.clone().sub(JUPITER)))).toBeCloseTo(60.1, 1);
    for (const t of [inicio, (inicio + fim) / 2, fim - 1e-6]) {
      for (const [aspect, linhas] of TELAS) {
        const cam = camera(t, aspect);
        const fase = graus(cam.position.clone().sub(IO).angleTo(SOL.clone().sub(IO)));
        expect(fase).toBeGreaterThan(55);
        expect(fase).toBeLessThan(70);
        // o disco de Io cabe no de Júpiter, e o pedaço de Júpiter atrás do centro de Io está aceso
        const ate = (p: THREE.Vector3) => p.clone().sub(cam.position).normalize();
        const raioDe = (c: THREE.Vector3, r: number) => Math.asin(r / cam.position.distanceTo(c));
        expect(ate(IO).angleTo(ate(JUPITER)) + raioDe(IO, R_IO)).toBeLessThan(raioDe(JUPITER, R_JUPITER));
        const q = noQuadro(IO, cam);
        const atras = toque(cam, q.x, q.y, JUPITER, R_JUPITER);
        expect(atras!.clone().sub(JUPITER).dot(solEmJupiter)).toBeGreaterThan(0);
        expect(q.x, `aspect ${aspect.toFixed(2)}`).toBeGreaterThan(0.55);
        // Io inteira no quadro: a borda direita do disco antes da borda da tela
        const meiaLargura = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * aspect);
        expect(q.x + raioDe(IO, R_IO) / meiaLargura / 2, `aspect ${aspect.toFixed(2)}`).toBeLessThan(0.97);
        // e o alto de Io fora da faixa do menu (deitado, ~110 px de 720)
        expect(q.y - raioDe(IO, R_IO) / THREE.MathUtils.degToRad(cam.fov), `aspect ${aspect.toFixed(2)}`)
          .toBeGreaterThan(aspect > 1 ? 0.16 : 0.03);
        const pontos = pontosPorPontoDoMapa(cam, R_IO, 1440, cam.position.distanceTo(IO) - R_IO, linhas);
        expect(pontos).toBeLessThan(1.5);
        if (aspect < 1) continue;
        // deitado, o canto da legenda (embaixo à esquerda) fica no céu
        for (let x = 0.06; x <= 0.36; x += 0.05) {
          for (let y = 0.6; y <= 0.92; y += 0.04) expect(toque(cam, x, y, JUPITER, R_JUPITER), `(${x}, ${y})`).toBeNull();
        }
      }
    }
  });

  it('Europa: Júpiter cheio nasce atrás do limbo, o canto da legenda fica no céu (deitado) e o chão mais perto é nítido', () => {
    const { inicio, fim } = plano('europaGelo');
    // Júpiter quase anti-Sol, visto de Europa: cheio
    expect(graus(SOL.clone().sub(EUROPA).angleTo(JUPITER.clone().sub(EUROPA)))).toBeGreaterThan(175);
    // a altura do centro de Júpiter sobre o limbo de Europa (graus, positivo: à vista)
    const sobreOLimbo = (t: number) => {
      const c = journey.at(t).pos;
      return 180 - graus(Math.asin(R_EUROPA / c.distanceTo(EUROPA))) - graus(c.clone().sub(EUROPA).angleTo(JUPITER.clone().sub(c)));
    };
    // o centro do disco (6,1° de raio) passa o limbo: medido de −1,3° a +4,6°
    expect(sobreOLimbo(inicio)).toBeLessThan(0);
    expect(sobreOLimbo(fim - 1e-6)).toBeGreaterThan(4);
    for (const t of [inicio, (inicio + fim) / 2, fim - 1e-6]) {
      for (const [aspect, linhas] of TELAS) {
        const cam = camera(t, aspect);
        const j = noQuadro(JUPITER, cam);
        expect(j.x > 0.2 && j.x < 0.8 && j.y > 0.2 && j.y < 0.6, `aspect ${aspect.toFixed(2)}`).toBe(true);
        // o chão mais perto (embaixo da câmera) não passa de 1,5 ponto de tela por ponto do mapa
        const pontos = pontosPorPontoDoMapa(cam, R_EUROPA, 4096, cam.position.distanceTo(EUROPA) - R_EUROPA, linhas);
        expect(pontos).toBeLessThan(1.55);
        if (aspect < 1) continue;
        for (let x = 0.06; x <= 0.36; x += 0.05) {
          for (let y = 0.6; y <= 0.92; y += 0.04) expect(toque(cam, x, y, EUROPA, R_EUROPA), `(${x}, ${y})`).toBeNull();
        }
      }
    }
  });
});
