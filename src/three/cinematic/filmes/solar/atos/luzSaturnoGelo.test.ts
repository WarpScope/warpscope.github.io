// ENSAIO (só na cópia fonte-anel-2112h, 21/12): por dentro do anel A e o gelo com o relógio correndo.
// Mede a descida (a 1×, chegando na data do gelo), a junta sem corte, a câmera na órbita do material, a data das
// pedras e a colisão.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

(globalThis as unknown as { window: { location: { search: string } } }).window = { location: { search: '' } };
const { CORTE_LUZ, montarFilmeSolar } = await import('../montar');
const { Journey, auditarRoteiro } = await import('../../../journey');
const { JourneyRig } = await import('../../../cameraRig');
const { CIMA_DA_ECLIPTICA, POLO_DE_SATURNO, R_SATURNO, SATURNO, inclinacaoPara } = await import('./geometria');
const { DURACAO_DO_GELO, GELO_N, OMEGA_DO_GELO, RAIO_DO_GELO_KM, TAXA_DA_DESCIDA } = await import('./luzSaturno');
const { baseCorpoEquatorial } = await import('../../../../../lib/atlas/orientacao');
const { IAU_ORIENTATIONS } = await import('../../../../../lib/atlas/iauOrientation');
const { JD2_SOLAR_TDB } = await import('../pinos');
const P = await import('../../../../world/corpos/pedrasDoAnel');

const filme = montarFilmeSolar(CORTE_LUZ.roteiros, CORTE_LUZ);
const journey = new Journey(filme.shots, filme.starts);
const plano = (nome: string) => {
  const i = filme.shots.findIndex((s) => s.nome === nome);
  return { i, inicio: filme.starts[i], fim: filme.starts[i] + filme.shots[i].dur };
};
const KM_R = 60268;
const base = baseCorpoEquatorial(IAU_ORIENTATIONS.saturn, JD2_SOLAR_TDB);
const BX = new THREE.Vector3(...base.nodoQ);
const BZ = new THREE.Vector3(...base.polo);
const BY = new THREE.Vector3().crossVectors(BZ, BX);
/** (ρ km, θ rad, z km) da câmera no frame do anel, como o motor (camLocal) */
const noAnel = (p: THREE.Vector3) => {
  const c = p.clone().sub(SATURNO).divideScalar(R_SATURNO).multiplyScalar(KM_R);
  let theta = Math.atan2(c.dot(BY), c.dot(BX));
  if (theta < 0) theta += 2 * Math.PI;
  return { rhoKm: Math.hypot(c.dot(BX), c.dot(BY)), theta, zKm: c.dot(BZ) };
};
/** os segundos de data que as pedras leem no instante `t` (desde JD2 = a data do ato V) */
const tS = (t: number) => P.segundosDaEpoca(filme.jdDoFilme(t));
/** a câmera no referencial que gira com a data das pedras: θ − Ω·tS */
const girando = (t: number) => {
  const c = noAnel(journey.at(t).pos);
  return { ...c, thetaGirando: c.theta - OMEGA_DO_GELO * tS(t) };
};
const altM = (t: number) => (journey.at(t).pos.sub(SATURNO).dot(POLO_DE_SATURNO) / R_SATURNO) * KM_R * 1000;
const log = (...a: unknown[]) => console.log('[gelo]', ...a);

describe('ensaio: por dentro do anel e o gelo', () => {
  const C = plano('anelPorDentro');
  const D = plano('anelGelo');

  it('a ordem dos planos e as durações', () => {
    log('planos', filme.shots.slice(C.i - 1, D.i + 2).map((s, k) => `${s.nome}@${filme.starts[C.i - 1 + k].toFixed(2)}`).join(' '));
    log('GELO_N', GELO_N, 'Ω', OMEGA_DO_GELO, 'ρ km', RAIO_DO_GELO_KM, 'taxa', TAXA_DA_DESCIDA, 'meia-vida', Math.LN2 / TAXA_DA_DESCIDA);
    expect(filme.shots[C.i - 1].nome).toBe('anelFaixas');
    expect(D.i).toBe(C.i + 1);
    expect(journey.abreNumCorte(C.i)).toBe(true);
    expect(journey.abreNumCorte(D.i)).toBe(false);
  });

  it('a descida: altura, meia-vida, os últimos 100 m e a parada', () => {
    const passo = 1 / 120;
    const h: [number, number][] = [];
    for (let t = C.inicio; t <= C.fim - 1e-6; t += passo) h.push([t - C.inicio, altM(t)]);
    h.push([C.fim - C.inicio, altM(C.fim - 1e-6)]);
    const em = (alvo: number) => h.find(([, a]) => a <= alvo)?.[0] ?? NaN;
    // a menor meia-vida abaixo de 1 km (tempo para a altura cair à metade)
    let menor = Infinity;
    for (const [t0, a0] of h) {
      if (a0 > 1000 || a0 < 8) continue;
      const t1 = h.find(([t, a]) => t > t0 && a <= a0 / 2)?.[0];
      if (t1 !== undefined) menor = Math.min(menor, t1 - t0);
    }
    // no referencial que gira com a data (no inercial a câmera anda a ~17 km/s com o material); base de 10 ms, porque a
    // posição em pc tem passo de ~0,2 mm
    const g1 = girando(C.fim - 1e-3);
    const g2 = girando(C.fim - 11e-3);
    const vFim = Math.hypot((g1.rhoKm - g2.rhoKm) * 1000, (g1.zKm - g2.zKm) * 1000, (g1.thetaGirando - g2.thetaGirando) * g1.rhoKm * 1000) / 1e-2;
    log('alturas (m) em t=0,1.5,3,6,9,12,15,18,19.5:', [0, 1.5, 3, 6, 9, 12, 15, 18, 19.49].map((t) => altM(C.inicio + t).toFixed(1)).join(' '));
    log('t(2km,1km,400m,150m,100m,50m,10m,4m,2.1m)=', [2000, 1000, 400, 150, 100, 50, 10, 4, 2.1].map((a) => em(a).toFixed(2)).join(' '));
    log('menor meia-vida <1km (s)', menor.toFixed(3), '100m→4m (s)', (em(4) - em(100)).toFixed(2), 'velocidade final (m/s)', vFim.toExponential(2));
    expect(menor).toBeGreaterThan(1.45);
    expect(em(4) - em(100)).toBeGreaterThanOrEqual(5);
    expect(Math.abs(altM(C.fim - 1e-6) - 2)).toBeLessThan(0.01);
    expect(vFim).toBeLessThan(0.01);
  });

  it('a junta sem corte: posição, olhar, inclinação e lente iguais', () => {
    const a = journey.at(D.inicio - 1e-9);
    const b = journey.at(D.inicio);
    const dm = a.pos.distanceTo(b.pos) / R_SATURNO * KM_R * 1e6; // mm
    const ang = THREE.MathUtils.radToDeg(a.look.clone().sub(a.pos).angleTo(b.look.clone().sub(b.pos)));
    log('junta: Δpos mm', dm.toFixed(3), 'Δolhar °', ang.toExponential(2), 'Δroll °', THREE.MathUtils.radToDeg(a.roll - b.roll).toExponential(2), 'Δlente', a.fov - b.fov);
    expect(dm).toBeLessThan(1);
    expect(ang).toBeLessThan(1e-3);
    expect(Math.abs(a.roll - b.roll)).toBeLessThan(1e-6);
    expect(a.fov).toBe(b.fov);
  });

  it('a data: a descida anda a 1× e chega na do gelo; o gelo a N×; nunca volta', () => {
    const casos: [number, number][] = [
      [C.inicio, -19.5], [C.inicio + 9.75, -9.75], [D.inicio - 1e-6, -1e-6], [D.inicio, 0],
      [D.inicio + 5, 5 * GELO_N], [D.fim - 1e-6, (D.fim - 1e-6 - D.inicio) * GELO_N],
    ];
    log('tempos', C.inicio, D.inicio, D.fim, 'duração do filme', filme.duracao);
    log('tS em 208 · 217,75 · 227,5−1e-6 · 227,5 · 232,5 · 236−1e-6:', casos.map(([t]) => tS(t)).join(' · '));
    expect(D.inicio).toBe(227.5);
    expect(D.fim).toBe(236);
    for (const [t, esperado] of casos) expect(Math.abs(tS(t) - esperado)).toBeLessThan(1e-4);
    expect(tS(D.inicio)).toBe(0);
    let antes = -Infinity;
    let parados = 0;
    for (let t = C.inicio; t < D.fim; t += 1 / 240) {
      const v = tS(t);
      expect(v).toBeGreaterThanOrEqual(antes);
      if (v === antes) parados++;
      antes = v;
    }
    log('amostras a 1/240 s com a data igual à anterior', parados);
    log('1º instante de Plutão: tS', tS(D.fim));
  });

  it('as legendas: a da descida no lugar de hoje; a da aceleração na troca de velocidade, apagada antes de Plutão', () => {
    const a = auditarRoteiro(filme.shots, filme.starts);
    const nossas = a.captions.filter((c) => c.shotIndex === C.i || c.shotIndex === D.i);
    log('legendas', nossas.map((c) => `${c.text} [${c.t0.toFixed(3)}, ${c.t1.toFixed(3)})`).join(' | '));
    expect(a.crossings.filter((c) => c.shotIndex === C.i || c.shotIndex === D.i)).toEqual([]);
    const gelo = nossas.find((c) => c.shotIndex === D.i)!;
    expect(gelo.t0).toBe(D.inicio);
    expect(gelo.t1).toBeLessThan(D.fim);
    expect(journey.captionAt(D.fim).index).toBe(-1);
    expect(journey.captionAt(D.fim - 1e-6).index).toBe(-1);
    log('opacidade da aceleração em 235,0 · 235,4 · 235,6 · 235,89:', [235, 235.4, 235.6, 235.89].map((t) => journey.captionAt(t).opacidade.toFixed(2)).join(' '));
    log('entrada em 227,5 · 228,2 · 228,9:', [227.5, 228.2, 228.9].map((t) => journey.captionAt(t).entrada.toFixed(2)).join(' '));
  });

  it('a descida no referencial que gira com a data: a reta de hoje (θ fixo), a mira no eixo, o polo para cima', () => {
    const c0 = noAnel(journey.at(D.inicio).pos);
    let pior = 0;
    let piorMira = 0;
    for (let t = C.inicio; t < D.inicio; t += 1 / 120) {
      const g = girando(t);
      pior = Math.max(pior, Math.abs((g.thetaGirando - c0.theta) * g.rhoKm * 1000));
      const v = journey.at(t).look.sub(SATURNO);
      piorMira = Math.max(piorMira, v.addScaledVector(POLO_DE_SATURNO, -v.dot(POLO_DE_SATURNO)).length() / R_SATURNO * KM_R * 1000);
    }
    for (const t of [C.inicio + 0.5, C.inicio + 9.75, D.inicio - 1e-6]) {
      const g = girando(t);
      log('t', t, 'ρ km', g.rhoKm.toFixed(3), 'z m', (g.zKm * 1000).toFixed(3), 'tS', tS(t).toFixed(6),
        'ao longo da órbita desde a reta de hoje (m)', ((noAnel(journey.at(t).pos).theta - c0.theta) * g.rhoKm * 1000).toFixed(2));
    }
    let piorPolo = 0;
    for (const t of [C.inicio, C.inicio + 9.75, D.inicio - 1e-6]) {
      const cam = new THREE.PerspectiveCamera(50, 16 / 9, 1e-15, 1);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      const cima = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      const frente = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
      const quer = POLO_DE_SATURNO.clone().addScaledVector(frente, -POLO_DE_SATURNO.dot(frente)).normalize();
      const e = THREE.MathUtils.radToDeg(cima.angleTo(quer));
      log('erro do polo no quadro, descida, t', t, '(°)', e.toExponential(3));
      if (t !== C.inicio + 9.75) piorPolo = Math.max(piorPolo, e);
    }
    log('descida: θ − Ω·tS − θ0 pior (m)', pior.toExponential(2), '· mira fora do eixo pior (m)', piorMira.toExponential(2));
    log('inclinação somada pelo giro (°) em 208 · 217,75:', [C.inicio, C.inicio + 9.75].map((t) => {
      const s = journey.at(t);
      const q = new THREE.Quaternion().setFromAxisAngle(POLO_DE_SATURNO, OMEGA_DO_GELO * tS(t));
      return THREE.MathUtils.radToDeg(inclinacaoPara(s.pos, s.look, CIMA_DA_ECLIPTICA.clone().applyQuaternion(q))).toFixed(5);
    }).join(' · '));
    expect(pior).toBeLessThan(0.002); // o passo da posição em pc é ~0,2 mm
    expect(piorMira).toBeLessThan(0.01);
    expect(piorPolo).toBeLessThan(0.01);
    expect(Math.abs(girando(C.inicio + 0.5).rhoKm - 128374.21)).toBeLessThan(0.5);
    expect(Math.abs(girando(D.inicio - 1e-6).rhoKm - 128370.818)).toBeLessThan(0.01);
  });

  it('o gelo: a câmera anda com o material (θ = θ0 + Ω·N·t, ρ e z parados) e a data anda N/86400 d/s', () => {
    const c0 = noAnel(journey.at(D.inicio).pos);
    let pior = 0;
    let piorRho = 0;
    let piorZ = 0;
    let piorTs = 0;
    for (let k = 0; k <= 200; k++) {
      const t = D.inicio + (k / 200) * (D.fim - 1e-6 - D.inicio);
      const c = noAnel(journey.at(t).pos);
      const esperado = OMEGA_DO_GELO * P.segundosDaEpoca(filme.jdDoFilme(t)); // a data arredondada que as pedras leem
      pior = Math.max(pior, Math.abs((c.theta - c0.theta - esperado) * c.rhoKm * 1000)); // m ao longo da órbita
      piorRho = Math.max(piorRho, Math.abs(c.rhoKm - c0.rhoKm) * 1000);
      piorZ = Math.max(piorZ, Math.abs(c.zKm - c0.zKm) * 1000);
      const tS = P.segundosDaEpoca(filme.jdDoFilme(t));
      piorTs = Math.max(piorTs, Math.abs(tS - GELO_N * (t - D.inicio)));
    }
    log('câmera no anel: ρ km', c0.rhoKm.toFixed(4), 'θ0', c0.theta.toFixed(6), 'z m', (c0.zKm * 1000).toFixed(3));
    log('desvio da órbita (m)', pior.toExponential(2), 'Δρ (m)', piorRho.toExponential(2), 'Δz (m)', piorZ.toExponential(2));
    log('erro da data das pedras (s)', piorTs.toExponential(2), '→ ao longo da órbita (m)', (piorTs * OMEGA_DO_GELO * c0.rhoKm * 1000).toFixed(3));
    expect(pior).toBeLessThan(0.001);
  });

  it('a inclinação no meio do gelo: o polo para cima (erro medido)', () => {
    let pior = 0;
    for (const f of [0, 0.25, 0.5, 0.75, 1 - 1e-9]) {
      const t = D.inicio + f * (D.fim - D.inicio);
      const cam = new THREE.PerspectiveCamera(50, 16 / 9, 1e-15, 1);
      new JourneyRig(journey, filme.cima).apply(cam, t, 0);
      cam.updateMatrixWorld();
      const cima = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      const frente = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
      const quer = POLO_DE_SATURNO.clone().addScaledVector(frente, -POLO_DE_SATURNO.dot(frente)).normalize();
      pior = Math.max(pior, THREE.MathUtils.radToDeg(cima.angleTo(quer)));
    }
    log('erro do polo no quadro, gelo (°)', pior.toExponential(2));
    expect(pior).toBeLessThan(0.5);
  });

  it('colisão: a menor distância da câmera a pedaço, as pedras na data de cada instante', () => {
    const R1 = 1 / Math.sqrt(0.61); // o corpo desenhado passa do raio a
    const fisico = (p: { rhoKm: number; sKm: number; zKm: number }, c: { rhoKm: number; theta: number; zKm: number }) => {
      let dphi = p.sKm / P.R0_KM - c.theta;
      dphi -= 2 * Math.PI * Math.round(dphi / (2 * Math.PI));
      const dx = p.rhoKm * Math.cos(dphi) - c.rhoKm;
      const dy = p.rhoKm * Math.sin(dphi);
      return Math.hypot(dx, dy, p.zKm - c.zKm) * 1000;
    };
    const N = P.PEDRAS_POR_TIER.cinema;
    const relatorio = (nome: string, cams: { rhoKm: number; theta: number; zKm: number; tS: number }[], oitavas: number[], raioMinM: number) => {
      let melhor = { sup: Infinity, centro: 0, o: -1, i: -1, raioM: 0, k: -1 };
      // pré-filtro radial pela primeira câmera (o raio do pedaço não depende de tS além da esteira, ≤ 7 m)
      const ref = cams[0];
      const vivos: [number, number, readonly [number, number]][] = [];
      const alcance = Math.max(...cams.map((c) => Math.abs(c.rhoKm - ref.rhoKm))) * 1000 + 60;
      for (const o of oitavas) {
        for (let i = 0; i < N; i++) {
          for (const img of P.IMAGENS) {
            const p = P.lugarDaPedra(o, i, ref, ref.tS, img);
            if (p.raioKm * 1000 < raioMinM) continue;
            if (Math.abs(p.rhoKm - ref.rhoKm) * 1000 > alcance) continue;
            if (Math.abs(p.zKm) * 1000 > 40) continue;
            vivos.push([o, i, img]);
          }
        }
      }
      cams.forEach((c, k) => {
        for (const [o, i, img] of vivos) {
          const p = P.lugarDaPedra(o, i, c, c.tS, img);
          const d = fisico(p, c);
          const sup = d - R1 * p.raioKm * 1000;
          if (sup < melhor.sup) melhor = { sup, centro: d, o, i, raioM: p.raioKm * 1000, k };
        }
      });
      log(nome, 'pedaços vivos', vivos.length, 'menor distância à superfície (m)', melhor.sup.toFixed(2), 'ao centro', melhor.centro.toFixed(2),
        'pedaço oitava', melhor.o, 'i', melhor.i, 'raio (m)', melhor.raioM.toFixed(2), 'amostra', melhor.k, cams[melhor.k]);
      return melhor;
    };
    // C: a reta de descida abaixo de 40 m, as pedras na data do instante (tS de ~−6 a 0)
    const camsC: { rhoKm: number; theta: number; zKm: number; tS: number }[] = [];
    for (let t = C.inicio; t <= C.fim; t += 1 / 30) {
      const tt = Math.min(t, C.fim - 1e-6);
      if (altM(tt) > 40) continue;
      camsC.push({ ...noAnel(journey.at(tt).pos), tS: tS(tt) });
    }
    // D a 60×: a câmera do filme a cada 1/30 s até o corte para Plutão, as pedras na data de cada quadro
    const camsD60: { rhoKm: number; theta: number; zKm: number; tS: number }[] = [];
    for (let t = D.inicio; t < D.fim; t += 1 / 30) camsD60.push({ ...noAnel(journey.at(t).pos), tS: tS(t) });
    camsD60.push({ ...noAnel(journey.at(D.fim - 1e-6).pos), tS: tS(D.fim - 1e-6) });
    // D a 600× (só variante de teste): o arco pela conta, tS de 0 a 600·8,5
    const c0 = noAnel(journey.at(D.inicio).pos);
    const camsD = Array.from({ length: 103 }, (_, k) => {
      const tS = Math.min(k * 50, 600 * DURACAO_DO_GELO);
      return { rhoKm: c0.rhoKm, theta: c0.theta + OMEGA_DO_GELO * tS, zKm: c0.zKm, tS };
    });
    const grandes = [0, 1, 2, 3, 4, 5];
    const mc = relatorio('C (≥30 cm de raio)', camsC, grandes, 0.3);
    const md60 = relatorio(`D a ${GELO_N}× (≥30 cm de raio, até o corte)`, camsD60, grandes, 0.3);
    const md = relatorio('D a 600× (≥30 cm de raio, tS 0–5100)', camsD, grandes, 0.3);
    relatorio('C (todos)', camsC.slice(-6), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0);
    relatorio('D tS 0–100 (todos)', camsD.slice(0, 3), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0);
    expect(mc.sup).toBeGreaterThan(0.6);
    expect(md60.sup).toBeGreaterThan(0.6);
    expect(md.sup).toBeGreaterThan(0.4); // 600×: 0,43 m medido
  }, 900_000);
});
