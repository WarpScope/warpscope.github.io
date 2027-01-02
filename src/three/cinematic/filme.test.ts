// Serve: chão — o motor toca mais de um filme: sem id e com id desconhecido toca o galáctico de sempre, e um corte novo se mede pelos próprios planos
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChaveDeTexto } from '../../lib/idioma';
import { EN } from '../../lib/idioma/en';
import { PT } from '../../lib/idioma/pt';
import type { Shot } from './lerSequencia';
import legendasDaLuz from '../../assets/voz/legendas-luz.json';
import legendasDaVida from '../../assets/voz/legendas-vida.json';

// mesmo stub e mesma razão dos vizinhos (cameraRig.test.ts): journey.ts
// puxa world/galaxy.ts, que lê window.location.search no topo do módulo
(globalThis as unknown as { window: { location: { search: string } } }).window = {
  location: { search: '' },
};
const { FILME_PADRAO, FILMES, FILMES_EM_CARTAZ, filmeDe } = await import('./filme');
const { Journey, auditarRoteiro } = await import('./journey');
const { APOIOS_DO_FILME, REVEAL_T } = await import('./filmes/galactico/montar');
const { JD_DO_FILME_TDB, LUA_PC, TERRA_PC } = await import('./filmes/galactico/atos/volta');
const { EPOCA_JD_TDB } = await import('../world/planetas/retrato2026');
const { line, linear, still } = await import('./movimentos');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('o filme como objeto (E1 da viagem solar)', () => {
  it('sem id é o galáctico, com a duração e as peças de sempre', () => {
    const filme = filmeDe();
    expect(filme.id).toBe(FILME_PADRAO);
    expect(filme.journey.duration).toBe(auditarRoteiro().duration);
    expect(filme.apoios).toBe(APOIOS_DO_FILME);
    expect(filme.revealT).toBe(REVEAL_T);
    expect([...filme.pinos]).toEqual([
      ['earth', TERRA_PC],
      ['moon', LUA_PC],
    ]);
  });

  it('o giro do Sol pela data é do solar; o galáctico segue no giro de tela (F4)', () => {
    // a abertura do galáctico e a capa ficam com o giro que o dono aprovou:
    // o director só entrega a data ao Sol quando o filme pede
    expect(filmeDe().giroPeloRelogio).toBe(false);
    expect(filmeDe('solar').giroPeloRelogio).toBe(true);
  });

  it.each([
    ['luz', 299, legendasDaLuz],
    ['vida', 278, legendasDaVida],
  ] as const)('o filme narrado %s mostra cada fala do arquivo dele no tempo dela, nas duas línguas, sem perder nem sobrepor', (id, dura, falas) => {
    const { journey } = filmeDe(id);
    const { planos, duration } = journey;
    const { captions, overlaps } = auditarRoteiro(planos, planos.map((_, i) => journey.inicioDoPlano(i)));
    expect(duration).toBeCloseTo(dura, 6);
    expect(overlaps).toEqual([]);
    expect(captions.map((c) => c.text)).toEqual(falas.map(([, , , pt]) => pt));
    captions.forEach((c, i) => {
      expect(c.t0).toBeCloseTo(Number(falas[i][0]), 6);
      expect(c.t1).toBeCloseTo(Number(falas[i][1]), 6);
    });
    expect(planos.flatMap((p) => (p.captions ?? []).map((c) => c.en?.text))).toEqual(falas.map(([, , en]) => en));
  });

  it('os narrados seguram as ejeções de massa; os outros filmes ficam como estavam', () => {
    for (const id of ['luz', 'vida']) expect(filmeDe(id).ejecoes, id).toBe(false);
    expect(filmeDe('luz').narrado).toBe(true);
    for (const id of [undefined, 'solar', 'estelar']) {
      expect(filmeDe(id).ejecoes, String(id)).toBeUndefined();
    }
  });

  it('o céu do galáctico anda 16 anos no plano das estrelas S e volta ao dia do filme na revelação', () => {
    const filme = filmeDe();
    const j = filme.journey;
    const i = j.planos.findIndex((p) => p.nome === 'estrelasS');
    const de = j.inicioDoPlano(i);
    const ate = de + j.planos[i].dur;
    expect(j.planos[i].dur).toBe(16);
    expect(filme.jdDoFilme(de)).toBe(EPOCA_JD_TDB);
    expect(filme.jdDoFilme(de + 8)).toBeCloseTo(EPOCA_JD_TDB + 8 * 365.25, 6);
    // parado nos 16 anos até a revelação, e o degrau só nela
    expect(filme.jdDoFilme(ate)).toBeCloseTo(EPOCA_JD_TDB + 16 * 365.25, 6);
    expect(filme.jdDoFilme(REVEAL_T - 1e-6)).toBeCloseTo(EPOCA_JD_TDB + 16 * 365.25, 6);
    expect(filme.jdDoFilme(REVEAL_T)).toBe(JD_DO_FILME_TDB);
  });

  // a frase fica com a Lua: da metade do take em diante o Sol passa por cima do
  // texto (deitado, 224 s) e depois a Terra cresce sobre ele (em pé, 226,5 s)
  it('na volta, "Aqui, o céu volta a ser familiar." toca uma vez, na primeira metade do take', () => {
    const j = filmeDe().journey;
    const texto = 'Aqui, o céu volta a ser familiar.';
    const comFrase = j.planos.flatMap((p, i) => (p.captions ?? []).filter((c) => c.text === texto).map((c) => ({ i, c })));
    expect(comFrase).toHaveLength(1);
    const i = j.planos.findIndex((p) => p.nome === 'take');
    expect(comFrase[0].i).toBe(i);
    const { at, dur } = comFrase[0].c;
    const take = j.planos[i].dur;
    expect(at * take + (dur ?? 0)).toBeLessThan(take / 2);
  });

  it('um id desconhecido avisa no console e toca o galáctico', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(filmeDe('nao-existe')).toBe(filmeDe());
    expect(aviso).toHaveBeenCalledOnce();
  });

  it('o cartaz tem os filmes do registro, na ordem: galáctico, solar, estelar e documentário', () => {
    expect(FILMES_EM_CARTAZ).toEqual([...FILMES.keys()].filter((id) => !['solar', 'estelar', 'fora'].includes(id)));
    expect(FILMES_EM_CARTAZ).toEqual(['galactico', 'luz', 'vida', 'endereco']);
  });

  it('cada filme do cartaz tem nome, nota e tela final escritos nas duas línguas', () => {
    // o tipo já cobra a chave; aqui se cobra o TEXTO — o véu e os botões leem daí
    for (const id of FILMES_EM_CARTAZ) {
      const filme = filmeDe(id);
      const chaves = [filme.titulo, filme.nota, ...Object.values(filme.encerramento)].filter(
        (v): v is ChaveDeTexto => typeof v === 'string'
      );
      expect(chaves.length, id).toBeGreaterThanOrEqual(3);
      for (const chave of chaves) {
        expect(PT[chave]?.trim(), `${id}: ${chave} em pt`).toBeTruthy();
        expect(EN[chave]?.trim(), `${id}: ${chave} em en`).toBeTruthy();
      }
    }
  });

  it('a travessia das Três Marias mantém o trio nas duas composições', async () => {
    const { JourneyRig } = await import('./cameraRig');
    const { ESTRELAS_DO_FILME } = await import('./filmes/estelar/estrelas');
    const filme = filmeDe();
    for (const aspect of [16 / 9, 390 / 844]) {
      const rig = new JourneyRig(filme.journey);
      const cam = new THREE.PerspectiveCamera(50, aspect);
      for (const t of [0, 3, 6, 9, 12.9]) {
        rig.apply(cam, t, 1 / 60);
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        for (const nome of ['Alnitak', 'Alnilam', 'Mintaka']) {
          const p = ESTRELAS_DO_FILME[nome].clone().project(cam);
          expect(Math.abs(p.x), nome).toBeLessThan(0.94);
          expect(Math.abs(p.y), nome).toBeLessThan(0.75);
        }
      }
    }
  });

  it('o documentário prepara a Lua na abertura, os anéis e a Terra na volta', () => {
    const f = filmeDe('endereco');
    const anel = f.journey.planos.findIndex(p => p.nome === 'saturnoDentroDoAnel');
    expect(f.apoios.precisaEfemerides(0)).toBe(true);
    expect(f.apoios.preAquecerCorpo(0, 'moon')).toBe(true);
    expect(f.apoios.preAquecerCorpo(f.journey.inicioDoPlano(anel), 'saturn')).toBe(true);
    expect(f.apoios.preAquecerCorpo(f.journey.duration, 'earth')).toBe(true);
    expect(f.journey.at(f.revealT!).pos.length()).toBeGreaterThan(1000);
  });

  it('o documentário monta cada estrela na tomada anterior à dela e a solta depois', () => {
    const f = filmeDe('endereco');
    const inicio = (nome: string) => f.journey.inicioDoPlano(f.journey.planos.findIndex(p => p.nome === nome));
    expect(f.apoios.preAquecerCorpo(inicio('betelgeuseAbre') + 1, 'Proxima Centauri')).toBe(false);
    expect(f.apoios.preAquecerCorpo(inicio('bercario'), 'Proxima Centauri')).toBe(true);
    expect(f.apoios.preAquecerCorpo(inicio('aPequenaQueFica'), 'Proxima Centauri')).toBe(true);
    expect(f.apoios.preAquecerCorpo(inicio('espiral'), 'Proxima Centauri')).toBe(false);
    // Betelgeuse: da tomada anterior à dela (nunca sobre Saturno) até Órion
    expect(f.apoios.preAquecerCorpo(inicio('pontoAzulPalido') - 1, 'Betelgeuse')).toBe(false);
    expect(f.apoios.preAquecerCorpo(inicio('pontoAzulPalido'), 'Betelgeuse')).toBe(true);
    expect(f.apoios.preAquecerCorpo(inicio('betelgeuseAbre'), 'Betelgeuse')).toBe(true);
    expect(f.apoios.preAquecerCorpo(inicio('bercario') + 1, 'Betelgeuse')).toBe(false);
    // uma janela só por estrela: pedida, ela monta a qualquer distância
    for (const nome of ['Betelgeuse', 'Proxima Centauri']) {
      let janelas = 0;
      for (let t = 0, antes = false; t <= f.journey.duration; t += 0.25) {
        const pedida = f.apoios.preAquecerCorpo(t, nome);
        if (pedida && !antes) janelas++;
        antes = pedida;
      }
      expect(janelas, nome).toBe(1);
    }
  });

  it('um Journey de dois planos curtos se mede pelos próprios planos', () => {
    const A = new THREE.Vector3(0, 0, 0);
    const B = new THREE.Vector3(1, 0, 0);
    const C = new THREE.Vector3(1, 2, 0);
    const mira = still(new THREE.Vector3(0, 0, -1));
    const planos: Shot[] = [
      { dur: 2, pos: line(A, B), look: mira, fov0: 40, fov1: 50, ease: linear },
      { dur: 3, pos: line(B, C), look: mira, fov0: 50, fov1: 30, ease: linear },
    ];
    const j = new Journey(planos, [0, 2]);
    expect(j.duration).toBe(5);
    expect(j.inicioDoPlano(1)).toBe(2);
    const comeco = j.at(0);
    expect(comeco.plano).toBe(0);
    expect(comeco.pos.toArray()).toEqual([0, 0, 0]);
    expect(comeco.fov).toBe(40);
    // a junta é o primeiro quadro do plano seguinte
    const junta = j.at(2);
    expect(junta.plano).toBe(1);
    expect(junta.pos.toArray()).toEqual([1, 0, 0]);
    expect(junta.fov).toBe(50);
    const fim = j.at(5);
    expect(fim.plano).toBe(1);
    expect(fim.pos.toArray()).toEqual([1, 2, 0]);
    expect(fim.fov).toBe(30);
  });
});
