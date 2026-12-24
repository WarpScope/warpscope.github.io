// Serve: dono — em "O que a luz toca", depois de Europa, Saturno: a pluma de Encélado acesa por trás pelo Sol e a sombra do planeta deitada sobre o anel
// O ATO V do corte novo (`?filme=luz`): Encélado e a sombra no anel, na
// câmera do JourneyRig, deitada e em pé, e no relógio do filme.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

// journey puxa world/galaxy, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { CORTE_LUZ, montarFilmeSolar, RAIO_DOS_ANEIS } = await import('../montar');
const { Journey } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { RELOGIOS_SOLAR } = await import('../pinos');
const { ENCELADO, POLO_DE_SATURNO, R_ENCELADO, R_SATURNO, SATURNO, SOL, UA, emSaturno } = await import('./geometria');
const { DURACAO_DA_SOMBRA, DURACAO_DE_ENCELADO } = await import('./luzSaturno');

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
/** a direção do raio da câmera pela fração (x, y) do quadro (0..1, de cima à esquerda) */
const raio = (cam: THREE.PerspectiveCamera, x: number, y: number) => {
  const meia = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  return new THREE.Vector3((2 * x - 1) * meia * cam.aspect, (1 - 2 * y) * meia, -1).transformDirection(cam.matrixWorld);
};
/** a distância, pelo raio `d`, até a esfera, ou null */
function ateAEsfera(cam: THREE.PerspectiveCamera, d: THREE.Vector3, centro: THREE.Vector3, r: number) {
  const oc = cam.position.clone().sub(centro);
  const b = oc.dot(d);
  const disc = b * b - (oc.lengthSq() - r * r);
  return disc < 0 || -b - Math.sqrt(disc) < 0 ? null : -b - Math.sqrt(disc);
}
/** o raio toca o anel desenhado (o disco de 1,1 a `RAIO_DOS_ANEIS` raios no plano do equador)? */
function tocaOAnel(cam: THREE.PerspectiveCamera, d: THREE.Vector3) {
  const k = SATURNO.clone().sub(cam.position).dot(POLO_DE_SATURNO) / d.dot(POLO_DE_SATURNO);
  if (!(k > 0)) return false;
  const r = cam.position.clone().addScaledVector(d, k).distanceTo(SATURNO) / R_SATURNO;
  return r > 1.1 && r < RAIO_DOS_ANEIS;
}
const noQuadro = (p: THREE.Vector3, cam: THREE.PerspectiveCamera) => {
  const q = p.clone().project(cam);
  return { x: (q.x + 1) / 2, y: (1 - q.y) / 2, frente: q.z < 1 };
};
const dentro = (q: { x: number; y: number; frente: boolean }, margem = 0.02) =>
  q.frente && q.x > margem && q.x < 1 - margem && q.y > margem && q.y < 1 - margem;
/** o canto da legenda deitada (embaixo à esquerda) e a faixa da legenda em pé (embaixo, a largura toda) */
const naLegenda = (q: { x: number; y: number }, aspect: number) =>
  aspect > 1 ? q.x > 0.06 && q.x < 0.36 && q.y > 0.66 : q.y > 0.78;
const TELAS = [[16 / 9, 720], [390 / 844, 844]] as const;
const instantes = (p: { inicio: number; fim: number }) => [p.inicio, (p.inicio + p.fim) / 2, p.fim - 1e-6];

describe('o ato V de "O que a luz toca": Encélado e a sombra no anel', () => {
  it('Encélado e a sombra no anel em corte depois de Europa, no relógio de JD2 (degrau no corte), com a data parada e sem acompanhar', () => {
    const en = plano('enceladoContraluz');
    const sa = plano('saturnoSombraNoAnel');
    expect(filme.shots[en.i - 1].nome).toBe('europaGelo');
    expect(sa.i).toBe(en.i + 1);
    expect(filme.planosPorAto[5]).toBe(6);
    expect(journey.abreNumCorte(en.i) && journey.abreNumCorte(sa.i)).toBe(true);
    expect(filme.shots[en.i].dur).toBe(DURACAO_DE_ENCELADO);
    expect(filme.shots[sa.i].dur).toBe(DURACAO_DA_SOMBRA);
    expect(filme.trocas.find((x) => x.para === 'fora')).toEqual({ t: en.inicio, duracao: 0, de: 'jupiter', para: 'fora' });
    for (const p of [en, sa]) {
      expect(filme.shots[p.i].acompanha).toBeUndefined();
      expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.fora);
      expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.fora);
    }
    // "quase 80 minutos": a luz do Sol a Saturno, nos pinos (499,005 s por UA)
    const minutos = (SATURNO.distanceTo(SOL) / UA) * 499.005 / 60;
    expect(minutos).toBeGreaterThan(77);
    expect(minutos).toBeLessThan(80);
    const legendas = (p: { i: number }) => (filme.shots[p.i].captions ?? []).map((c) => c.text);
    expect(legendas(en).some((l) => l.includes('Encélado'))).toBe(true);
    expect(legendas(sa).some((l) => l.includes('quase 80 minutos'))).toBe(true);
  });

  it('os seis planos do ato na ordem do roteiro, do perfil do anel ao gelo: só o gelo entra sem corte, na câmera e na data em que a descida chega', () => {
    const { i } = plano('enceladoContraluz');
    expect(filme.shots.slice(i, i + 7).map((s, k) => [s.nome, journey.abreNumCorte(i + k)])).toEqual([
      ['enceladoContraluz', true],
      ['saturnoSombraNoAnel', true],
      ['anelDePerfil', true],
      ['anelFaixas', true],
      ['anelPorDentro', true],
      ['anelGelo', false],
      ['plutaoSolEstrela', true],
    ]);
    // o perfil e as faixas na data parada do ato; por dentro do anel a câmera acompanha Saturno
    for (const nome of ['anelDePerfil', 'anelFaixas']) {
      const p = plano(nome);
      expect(filme.shots[p.i].acompanha).toBeUndefined();
      expect(filme.jdDoFilme(p.inicio)).toBe(RELOGIOS_SOLAR.fora);
      expect(filme.jdDoFilme(p.fim - 1e-6)).toBe(RELOGIOS_SOLAR.fora);
    }
    for (const nome of ['anelPorDentro', 'anelGelo']) expect(filme.shots[plano(nome).i].acompanha).toBe('saturn');
    // a junta sem corte: menos de 1 mm, mesmo olhar, inclinação e lente, na data do ato
    const t = plano('anelGelo').inicio;
    const [antes, depois] = [journey.at(t - 1e-9), journey.at(t)];
    expect((antes.pos.distanceTo(depois.pos) / R_SATURNO) * 60268e6).toBeLessThan(1);
    expect(graus(antes.look.clone().sub(antes.pos).angleTo(depois.look.clone().sub(depois.pos)))).toBeLessThan(1e-3);
    expect(Math.abs(antes.roll - depois.roll)).toBeLessThan(1e-6);
    expect(antes.fov).toBe(depois.fov);
    expect(Math.abs(filme.jdDoFilme(t - 1e-9) - RELOGIOS_SOLAR.fora) * 86400).toBeLessThan(1e-3);
    expect(filme.jdDoFilme(t)).toBe(RELOGIOS_SOLAR.fora);
  });

  it('Encélado em contraluz, fora da sombra de Saturno, a pluma do polo sul no quadro e longe da legenda, o Sol fora do quadro', () => {
    const p = plano('enceladoContraluz');
    // fora da sombra: Encélado do lado de lá do eixo Sol–Saturno a mais de um raio dele
    const eixo = SATURNO.clone().sub(SOL).normalize();
    const rel = ENCELADO.clone().sub(SATURNO);
    expect(rel.clone().addScaledVector(eixo, -rel.dot(eixo)).length() / R_SATURNO).toBeGreaterThan(3);
    // a pluma: um ponto 4 raios abaixo do polo sul de Encélado (o polo dele é o de Saturno)
    const pluma = ENCELADO.clone().addScaledVector(POLO_DE_SATURNO, -4 * R_ENCELADO);
    for (const t of instantes(p)) {
      for (const [aspect, linhas] of TELAS) {
        const cam = camera(t, aspect);
        const fase = graus(cam.position.clone().sub(ENCELADO).angleTo(SOL.clone().sub(ENCELADO)));
        // a revelação: de 125° a 152° de fase, o Sol indo para trás
        expect(fase).toBeGreaterThan(124);
        expect(fase).toBeLessThan(153);
        const q = noQuadro(pluma, cam);
        expect(dentro(q), `aspect ${aspect.toFixed(2)}`).toBe(true);
        expect(naLegenda(q, aspect), `aspect ${aspect.toFixed(2)}`).toBe(false);
        // os reflexos de lente nascem do Sol perto do quadro: ele fica fora, com
        // folga (medida por foto: em pé, a 0,24 da borda, eles ainda entravam)
        const sol = noQuadro(SOL, cam);
        const folga = aspect > 1 ? 0.2 : 0.35;
        expect(sol.x < -folga || sol.x > 1 + folga || sol.y < -folga || sol.y > 1 + folga, `aspect ${aspect.toFixed(2)}`).toBe(true);
        // a nitidez: o mapa tem 4096 pontos na volta
        const chao = cam.position.distanceTo(ENCELADO) - R_ENCELADO;
        expect(((2 * Math.PI * R_ENCELADO) / 4096) / ((2 * chao * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / linhas))
          .toBeLessThan(1.5);
        if (aspect < 1) continue;
        for (let x = 0.06; x <= 0.36; x += 0.05) {
          for (let y = 0.66; y <= 0.92; y += 0.04) {
            expect(ateAEsfera(cam, raio(cam, x, y), ENCELADO, R_ENCELADO), `(${x}, ${y})`).toBeNull();
          }
        }
      }
    }
  });

  it('a sombra do planeta no anel, à vista ao lado do globo, o anel inteiro no quadro e o canto da legenda no céu (deitado)', () => {
    const p = plano('saturnoSombraNoAnel');
    // o meio da sombra no anel B, do lado de lá do planeta para quem vem do Sol
    const sombra = emSaturno(1.8, 180, 0);
    for (const t of instantes(p)) {
      for (const [aspect] of TELAS) {
        const cam = camera(t, aspect);
        // a câmera pela face acesa (sul) do anel
        expect(cam.position.clone().sub(SATURNO).dot(POLO_DE_SATURNO)).toBeLessThan(0);
        const q = noQuadro(sombra, cam);
        expect(dentro(q, 0.1), `aspect ${aspect.toFixed(2)}`).toBe(true);
        // à vista: o globo não fica na frente dela
        const d = sombra.clone().sub(cam.position);
        const ate = ateAEsfera(cam, d.clone().normalize(), SATURNO, R_SATURNO);
        expect(ate === null || ate > d.length(), `aspect ${aspect.toFixed(2)}`).toBe(true);
        // a borda de fora do anel inteira no quadro, e o alto dela abaixo da faixa do menu (deitado)
        for (let az = 0; az < 360; az += 15) {
          const b = noQuadro(emSaturno(RAIO_DOS_ANEIS, az, 0), cam);
          expect(dentro(b), `az ${az}, aspect ${aspect.toFixed(2)}`).toBe(true);
          if (aspect > 1) expect(b.y).toBeGreaterThan(0.16);
        }
        if (aspect < 1) continue;
        for (let x = 0.06; x <= 0.36; x += 0.05) {
          for (let y = 0.66; y <= 0.92; y += 0.04) {
            const r = raio(cam, x, y);
            expect(ateAEsfera(cam, r, SATURNO, R_SATURNO) === null && !tocaOAnel(cam, r), `(${x}, ${y})`).toBe(true);
          }
        }
      }
    }
  });

  it('o anel de perfil fecha o ato em corte, com a câmera pela face acesa e sempre acima de 40 km do plano (abaixo dela vira laje lisa)', () => {
    const p = plano('anelDePerfil');
    expect(p.i).toBe(plano('saturnoSombraNoAnel').i + 1);
    expect(journey.abreNumCorte(p.i)).toBe(true);
    for (let k = 0; k <= 40; k++) {
      const cam = camera(p.inicio + (k / 40) * (p.fim - 1e-6 - p.inicio), 16 / 9);
      const alturaKm = (cam.position.clone().sub(SATURNO).dot(POLO_DE_SATURNO) / R_SATURNO) * 60268;
      expect(alturaKm, `k ${k}`).toBeLessThan(-40);
    }
  });

  it('as legendas do anel dizem o que se vê, uma por vez, com folga entre elas e antes do fim', () => {
    const p = plano('anelDePerfil');
    const s = filme.shots[p.i];
    const legendas = s.captions ?? [];
    expect(legendas.map((c) => c.text).join(' ')).toMatch(/anéis.*270 mil/);
    // [entrada, saída] em segundos do plano
    const janelas = legendas.map((c) => [c.at * s.dur, c.at * s.dur + (c.dur ?? Infinity)]);
    for (let i = 1; i < janelas.length; i++) expect(janelas[i][0] - janelas[i - 1][1]).toBeGreaterThanOrEqual(0.6);
    expect(s.dur - (janelas.at(-1)?.[1] ?? Infinity)).toBeGreaterThanOrEqual(0.4);
  });
});
