// Serve: lei — o registro de corpos resolvidos e a lei do palco julgando o Sol decidem near, gate e cessão
// ============================================================
// O ESQUELETO DO PALCO LOCAL (Onda 6, F0 — D1): o contrato do registro
// de corpos resolvidos, o getter que o near consome e a CONTA que torna
// a sobreposição Sol-ator × corpo impossível por construção.
//
// Não instancia Engine nem Director: tudo aqui é o contrato puro do
// módulo — o mesmo precedente de `stellarBody.test.ts`.
// ============================================================
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AU_KM } from '../../../lib/atlas/elementosOrbitais';
import { AU_PARA_PC } from '../../../lib/atlas/frameGalactico';
import { BODY_AXES } from '../../../lib/atlas/iauOrientation';
import { LIMIAR_SISTEMA_SOLAR_PC, RAIO_ARTISTICO_DO_SOL_PC, RAIO_DO_SOL_NA_CENA } from '../../escala';
import { SOL_PARAMS } from '../../director/estrelasNoQuadro';
import { repartir } from '../../estrela';
import { cessaoDoSol } from '../../director/solNoQuadro';
import { PISO_DO_NEAR_EM_RAIOS, nearPlanePc } from '../../core/engine';
import {
  SUBINDO_ACIMA_DE_PX,
  passoDoPalco,
  quadroDoPalcoVazio,
  type AtorDoPalco,
  type EstadoNoPalco,
  type PostoNoPalco,
} from '../../director/palco';
import {
  BUMP_DO_ALBEDO,
  BUMP_DO_ALBEDO_PADRAO,
  CORPOS_DEFAULT_ON,
  CUSHION_DO_GATE,
  CorposResolvidos,
  GLSL_BUMP_DO_ALBEDO,
  LIMIAR_DO_GATE_PX,
  diametroAparentePx,
  escalaDoBumpDoAlbedo,
  gateBinario,
} from './corpos';
// a tabela de quem tem relevo MEDIDO mora com os rochosos; aqui ela é a
// régua da regra "uma fonte de relevo por corpo" (itens 140/141)
import { NORMAL_MEDIDA } from './rochoso';
import { regiaoDoAnelCpu } from './descricaoDoAnel';

/** raio equatorial de Júpiter em pc, DERIVADO da fonte única (BODY_AXES
 *  em km → UA pelo `AU_KM` → pc pelo `AU_PARA_PC`) — nenhum literal
 *  novo de raio ou de conversão entra neste arquivo. */
const RAIO_JUPITER_PC = (BODY_AXES.jupiter[0] / AU_KM) * AU_PARA_PC;

/** a câmera da casa: fov 58° vertical (engine.ts), tela de 1080 px. */
const FOV_DEG = 58;
const SCREEN_H = 1080;

describe('o contrato do registro (F0)', () => {
  it('nasce vazio, desligado e com o grupo invisível — o Director liga', () => {
    const c = new CorposResolvidos();
    expect(c.tamanho).toBe(0);
    expect(c.group.children).toHaveLength(0);
    expect(c.ligado).toBe(false);
    expect(c.group.visible).toBe(false);
    c.ligado = true;
    expect(c.group.visible).toBe(true);
  });

  it('sem corpo registrado o getter devolve NaN/NaN — o near fica no vigente', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 0.0007));
    expect(Number.isNaN(s.dSuperficiePc)).toBe(true);
    expect(Number.isNaN(s.raioPc)).toBe(true);
  });

  it('com um corpo, d é a distância à SUPERFÍCIE (centro menos raio)', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    c.registrar('earth', 1e-8, new THREE.Vector3(0, 0, 1e-6));
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 0));
    expect(s.dSuperficiePc).toBeCloseTo(1e-6 - 1e-8, 20);
    expect(s.raioPc).toBe(1e-8);
  });

  it('com dois corpos ganha a superfície mais próxima, com o raio DO dono', () => {
    // Terra E Lua simultâneas em quadro (emenda T-E13): o near segue a
    // mais próxima das duas, nunca só o corpo "em foco"
    const c = new CorposResolvidos();
    c.ligado = true;
    c.registrar('earth', 2e-10, new THREE.Vector3(0, 0, 4e-6));
    c.registrar('moon', 5e-11, new THREE.Vector3(0, 0, 1e-6));
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 0));
    expect(s.dSuperficiePc).toBeCloseTo(1e-6 - 5e-11, 20);
    expect(s.raioPc).toBe(5e-11);
  });

  it('câmera DENTRO do corpo devolve d negativo — é o caso que o piso segura', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    c.registrar('earth', 1e-8, new THREE.Vector3(0, 0, 0));
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 1e-9));
    expect(s.dSuperficiePc).toBeLessThan(0);
    expect(s.raioPc).toBe(1e-8);
  });

  it('camada desligada tira os corpos do QUADRO: getter volta a NaN', () => {
    // é isto que faz o A/B de `?nocorpos` devolver a baseline bit a
    // bit — superfície fora do quadro não governa plano de corte
    const c = new CorposResolvidos();
    c.ligado = true;
    c.registrar('earth', 1e-8, new THREE.Vector3(0, 0, 1e-6));
    c.ligado = false;
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 0));
    expect(Number.isNaN(s.dSuperficiePc)).toBe(true);
    expect(Number.isNaN(s.raioPc)).toBe(true);
  });

  it('mesmo id atualiza em vez de duplicar; a posição registrada é CÓPIA', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    const pos = new THREE.Vector3(0, 0, 1e-6);
    c.registrar('earth', 1e-8, pos);
    pos.z = 999; // o chamador mexe no rascunho dele — o palco não vê
    c.registrar('earth', 2e-8, new THREE.Vector3(0, 0, 2e-6));
    expect(c.tamanho).toBe(1);
    const s = c.superficieMaisProxima(new THREE.Vector3(0, 0, 0));
    expect(s.dSuperficiePc).toBeCloseTo(2e-6 - 2e-8, 20);
    expect(s.raioPc).toBe(2e-8);
  });

  it('remover devolve o getter a NaN; dispose esvazia o registro', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    c.registrar('earth', 1e-8, new THREE.Vector3(0, 0, 1e-6));
    c.remover('earth');
    expect(Number.isNaN(c.superficieMaisProxima(new THREE.Vector3()).dSuperficiePc)).toBe(true);
    c.registrar('moon', 1e-8, new THREE.Vector3(0, 0, 1e-6));
    c.dispose();
    expect(c.tamanho).toBe(0);
    expect(Number.isNaN(c.superficieMaisProxima(new THREE.Vector3()).dSuperficiePc)).toBe(true);
  });

  it('raio ou posição envenenados são RECUSADOS alto — defeito de chamador', () => {
    const c = new CorposResolvidos();
    for (const ruim of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => c.registrar('x', ruim, new THREE.Vector3()), String(ruim)).toThrow();
    }
    expect(() => c.registrar('x', 1e-8, new THREE.Vector3(Number.NaN, 0, 0))).toThrow();
    expect(c.tamanho).toBe(0);
  });

  it('o getter reusa a MESMA saída — zero alocação por quadro (M4)', () => {
    const c = new CorposResolvidos();
    const a = c.superficieMaisProxima(new THREE.Vector3());
    const b = c.superficieMaisProxima(new THREE.Vector3(1, 2, 3));
    expect(a).toBe(b);
  });

  it('a chave nasce ligada — ?nocorpos é a volta (a irmã morreu no M4)', () => {
    expect(CORPOS_DEFAULT_ON).toBe(true);
  });
});

describe('Sol-ator × corpo resolvido: o conflito que a F3 dissolveu (D1)', () => {
  it('a conta do desenho: Júpiter só teria ≈0,2 px com a câmera a 4,125 UA DELE', () => {
    // o número da onda ("Júpiter ≈ 0,2 px") é o corpo mais largo visto
    // de 4,125 UA — já sub-pixel a 4 UA de distância
    const px = diametroAparentePx(RAIO_JUPITER_PC, 4.125 * AU_PARA_PC, SCREEN_H, FOV_DEG);
    expect(px).toBeGreaterThan(0.2);
    expect(px).toBeLessThan(0.25);
  });

  it('na janela de entrega a câmera está MIL vezes mais longe: ≤ ~2e-4 px', () => {
    // a mesma conta continua valendo, agora sobre a janela de ENTREGA
    // ponto↔clarão: entrando nela (d ≥ 0,02 pc do Sol) a câmera está a
    // ≥ 4.125 UA da origem, e todo corpo do retrato orbita a ≤ 40 UA
    // (Plutão, o mais distante, a 35,4 — planetas.ts). O corpo mais
    // largo fica então a ≥ 4.085 UA da câmera:
    const bordaUA = 0.02 / AU_PARA_PC; // 0,02 pc = 4.125,3 UA
    expect(bordaUA).toBeCloseTo(4125.3, 1);
    const dMinUA = bordaUA - 40;
    const px = diametroAparentePx(RAIO_JUPITER_PC, dMinUA * AU_PARA_PC, SCREEN_H, FOV_DEG);
    expect(px).toBeLessThan(1e-3); // três ordens abaixo de um pixel
    // e na borda de fora do crossfade (0,05 pc) é menor ainda
    const px005 = diametroAparentePx(
      RAIO_JUPITER_PC,
      LIMIAR_SISTEMA_SOLAR_PC - 40 * AU_PARA_PC,
      SCREEN_H,
      FOV_DEG
    );
    expect(px005).toBeLessThan(px);
  });
});

// ============================================================
// F2 (onda do Sol real) — O SOL SOB A LEI DO PALCO.
//
// A lei que era "a régua da Terra" (4 px de diâmetro, cushion 2×) virou a
// régua do palco e passou a julgar TAMBÉM o Sol. O que este bloco prova é
// a ARITMÉTICA que paga a fase: as duas representações do Sol — o corpo de
// raio físico e o disco artístico inflado — têm faixas de atividade a três
// ordens de grandeza uma da outra e NUNCA coexistem em quadro. É por isso
// que as 22 vistas oficiais sobrevivem sem uma medição nova.
// ============================================================
describe('a lei do palco julgando o Sol (F2)', () => {
  const RAIO_SOL_FISICO_PC = (696_340 / AU_KM) * AU_PARA_PC;
  /** o raio artístico de `config.ts` — declarado aqui como o número que é */
  const RAIO_SOL_ARTISTICO_PC = 0.011;
  /**
   * A tela do harness de captura: o buffer EFETIVO das vistas oficiais é
   * 1800×1713 (a janela pedida é 1800×1800; o chrome do headless come 87
   * px de altura, e é o buffer que o md5 carrega — a coluna `@1800x1713`
   * de `ab-identidade.mjs`). Lente de 58° ⇒ 1.545,1 px por radiano.
   */
  const H_HARNESS = 1713;

  /** a que distância (pc) um corpo de raio `r` mede `px` de diâmetro —
   *  a INVERSA exata de `diametroAparentePx`, não a de ângulo pequeno */
  const distanciaParaPx = (r: number, px: number, h: number) =>
    r / Math.tan((px * Math.tan((FOV_DEG * Math.PI) / 180 / 2)) / h);

  it('a lei mudou de casa sem virar cópia: terra.ts reexporta o MESMO símbolo', async () => {
    const daTerra = await import('./terra');
    expect(daTerra.gateBinario).toBe(gateBinario);
    expect(daTerra.LIMIAR_DO_GATE_PX).toBe(LIMIAR_DO_GATE_PX);
    expect(daTerra.CUSHION_DO_GATE).toBe(CUSHION_DO_GATE);
    // e o texto do arquivo velho não guarda uma segunda implementação
    const terraFonte = readFileSync(new URL('./terra.ts', import.meta.url), 'utf8');
    expect(terraFonte).not.toContain('export function gateBinario');
    expect(terraFonte).not.toContain('export const LIMIAR_DO_GATE_PX');
  });

  it('o corpo de raio REAL só arma abaixo de 3,60 UA e desarma acima de 7,19 UA', () => {
    const entraUA = distanciaParaPx(RAIO_SOL_FISICO_PC, LIMIAR_DO_GATE_PX, H_HARNESS) / AU_PARA_PC;
    const saiUA =
      distanciaParaPx(RAIO_SOL_FISICO_PC, LIMIAR_DO_GATE_PX / CUSHION_DO_GATE, H_HARNESS) /
      AU_PARA_PC;
    expect(entraUA).toBeCloseTo(3.6, 1);
    expect(saiUA).toBeCloseTo(7.19, 1);
    // e o gate obedece: armado dentro, desarmado fora, estado preservado no meio
    const px = (dUA: number) =>
      diametroAparentePx(RAIO_SOL_FISICO_PC, dUA * AU_PARA_PC, H_HARNESS, FOV_DEG);
    expect(gateBinario(false, px(3.0))).toBe(true);
    expect(gateBinario(true, px(9.0))).toBe(false);
    expect(gateBinario(true, px(5.0))).toBe(true); // dentro do cushion
    expect(gateBinario(false, px(5.0))).toBe(false); // …e não liga sozinho
  });

  it('A PROVA DA F2, mantida como registro: as duas faixas nunca se cruzavam', () => {
    // o disco artístico só existia acima de 0,02 pc = 4.125 UA, e o
    // corpo real só arma abaixo de 3,60 UA — 1.147× de separação. Foi
    // por causa desta distância que o gate do palco pôde entrar na F2
    // sem custar um pixel; a F3 apagou a faixa de cima e o gate virou o
    // único juiz do grupo do Sol.
    const bordaDoDiscoUA = 0.02 / AU_PARA_PC;
    const armaUA = distanciaParaPx(RAIO_SOL_FISICO_PC, LIMIAR_DO_GATE_PX, H_HARNESS) / AU_PARA_PC;
    expect(armaUA).toBeCloseTo(3.6, 1);
    expect(bordaDoDiscoUA / armaUA).toBeGreaterThan(1000);
    // e onde o disco artístico desenhava, o corpo real é sub-pixel
    expect(
      diametroAparentePx(RAIO_SOL_FISICO_PC, 0.02, H_HARNESS, FOV_DEG)
    ).toBeLessThan(0.01);
  });

  it('o raio ARTÍSTICO saiu da cena: nenhum caminho de runtime o constrói', () => {
    // com ele, este gate era INERTE — só desarmaria além de 8,50 pc,
    // 26× depois do corte duro de custo que já apagava o grupo. Era essa
    // inércia que pagava a F2. Hoje o número existe só como lápide, e a
    // guarda que importa é que ninguém o use para desenhar.
    const entraPc = distanciaParaPx(RAIO_ARTISTICO_DO_SOL_PC, LIMIAR_DO_GATE_PX, H_HARNESS);
    expect(entraPc).toBeCloseTo(8.5, 1);
    expect(RAIO_SOL_ARTISTICO_PC).toBe(RAIO_ARTISTICO_DO_SOL_PC);
    // o raio do Sol sai do registro dele pela lei de toda estrela (`SOL_PARAMS`): o físico
    expect(SOL_PARAMS.radiusPc).toBe(RAIO_DO_SOL_NA_CENA);
    expect(RAIO_DO_SOL_NA_CENA).not.toBe(RAIO_ARTISTICO_DO_SOL_PC);
    const stellarBody = readFileSync(new URL('../stellarBody.ts', import.meta.url), 'utf8');
    expect(stellarBody).not.toMatch(/radiusPc:\s*(WORLD\.sunRadius|0\.011)/);
  });
});

describe('a fiação do Sol no Director (F2 → M1)', () => {
  const RAIO_SOL_FISICO_PC = (696_340 / AU_KM) * AU_PARA_PC;
  const H_HARNESS = 1713;
  const TAN_HALF = Math.tan((FOV_DEG * Math.PI) / 360);
  /**
   * Chama a LEI DE VERDADE (`repartir`) com a geometria que põe o disco
   * do Sol em ~`discoPx` na tela do harness — inversa em ângulo pequeno,
   * então o disco devolvido difere do pedido por <1e-6 relativo; os
   * oráculos de valor EXATO usam pontos claramente dentro de cada lado
   * da rampa, nunca a fronteira em cima do float.
   */
  const repartirDoSol = (discoPx: number, janelaDoQuadro?: 'hoje') => {
    const dPc = (RAIO_SOL_FISICO_PC * H_HARNESS) / (TAN_HALF * discoPx);
    return repartir(
      {
        id: 'sol',
        semente: 1,
        posicaoPc: [0, 0, 0],
        raioPc: RAIO_SOL_FISICO_PC,
        teffK: 5772,
        tempo: 0,
        fase: 0,
        rotacao: { periodo: 1, eixo: [0, 1, 0] },
        atividade: { nivel: 1 },
      },
      { distPc: dPc, direcao: [0, 0, 1] },
      {
        alturaPx: H_HARNESS,
        tanHalfFov: TAN_HALF,
        expoM0: 3.5,
        sigmaPx: 0.85,
        beta: 300,
        trocaPx: LIMIAR_DO_GATE_PX,
        requisitoGeometrico: 1,
        janelaDoQuadro,
      }
    );
  };

  it('no armar do gate (4 px) o peso da malha é 0 — o liga/desliga fica invisível', () => {
    // o gate do palco continua BINÁRIO (custo), mas a lei entrega a malha
    // DO ZERO: wResolvido = smoothstep(4 px, 8 px, disco) é 0 no armar e
    // no desarmar (2 px) — sem pop nos dois sentidos da histerese.
    const r39 = repartirDoSol(3.9);
    expect(r39.wResolvido).toBe(0);
    expect(r39.wPonto).toBe(1);
    expect(repartirDoSol(LIMIAR_DO_GATE_PX / CUSHION_DO_GATE).wResolvido).toBe(0);
    // logo depois do armar a entrega ainda é imperceptível (C¹: a rampa
    // nasce com derivada zero)
    expect(repartirDoSol(4.05).wResolvido).toBeLessThan(2e-3);
    // e com o disco folgado além de 2 gates o ponto cedeu INTEIRO
    expect(repartirDoSol(8.1).wResolvido).toBe(1);
    // monotônica no meio — sem passo para trás
    let anterior = 0;
    for (let px = 3.9; px <= 8.1; px += 0.05) {
      const v = repartirDoSol(px).wResolvido;
      expect(v).toBeGreaterThanOrEqual(anterior);
      anterior = v;
    }
  });

  it('a 1 UA (tela do harness) o disco tem 14,4 px: ponto cedido, radiância verdadeira', () => {
    // ANTES do M1: cessão por max(dominância, gate) = 1 e filtro 0,9006 —
    // a fotosfera a ~2,6 mag do topo, com a costura medida em 5,2× no voo.
    // No M1 as duas saíram da MESMA régua de px (`?solquadro=hoje`): a
    // 14,4 px o ponto cedia E o filtro já devolvia a paleta autorada.
    // DESDE 09/10 o filtro lê a fração do quadro: a 14,4 de 1713 px
    // (0,8 %) o ponto cedeu (wResolvido = 1) e a lei manda a radiância
    // verdadeira (override = 1) — o filtro só entra com o disco em 1/20.
    const dPc = 4.8481e-6; // 1 UA
    const disco = diametroAparentePx(RAIO_SOL_FISICO_PC, dPc, H_HARNESS, FOV_DEG);
    expect(disco).toBeCloseTo(14.4, 1);
    const r = repartirDoSol(disco);
    expect(r.wResolvido).toBe(1);
    expect(r.overrideExpoente).toBe(1);
    expect(repartirDoSol(disco, 'hoje').overrideExpoente).toBe(0);
  });

  it('a troca disco→ponto é contínua: o ponto passa pelo mesmo filtro do disco (F4)', () => {
    // a luz do Sol (fração da plena) = disco filtrado + ponto: o disco
    // vale wResolvido/overrideFator; o ponto, 1 − cessão
    const luz = (px: number, regra?: 'hoje') => {
      const r = repartirDoSol(px, regra);
      return r.wResolvido / r.overrideFator + (1 - cessaoDoSol(r));
    };
    // fora da rampa a cessão é a de antes, bit a bit
    for (const px of [1, 3.9, 8.1, 14.4, 40]) {
      expect(cessaoDoSol(repartirDoSol(px))).toBe(repartirDoSol(px).wResolvido);
    }
    // dentro, a luz total é a que o filtro admite — e nenhum passo de
    // 0,01 px move mais de 0,05 década (antes: 3 décadas entre 8,00 e
    // 7,99 px, o ponto pleno entrando sobre o disco filtrado). A lei varre
    // a troca E o filtro inteiro (até 1/10 da altura); `hoje`, as duas
    // rampas de px que se sobrepunham
    for (const [regra, ate] of [
      [undefined, H_HARNESS / 10 + 0.1],
      ['hoje', 10.1],
    ] as const) {
      for (let px = 3.9; px <= ate; px += 0.01) {
        const r = repartirDoSol(px, regra);
        expect(luz(px, regra) * r.overrideFator).toBeCloseTo(1, 6);
        expect(Math.abs(Math.log10(luz(px + 0.01, regra) / luz(px, regra)))).toBeLessThan(0.05);
      }
    }
    // folga para a máquina do GitHub, que é várias vezes mais lenta (o padrão de 5 s derrubou publicações)
  }, 30_000);

  it('o override tem a janela própria da lei: 1 exato até 1/20 do quadro, 0 exato de 1/10 em diante', () => {
    // §5.7: a mesma discoPx do eixo óptico, lida como FRAÇÃO DO QUADRO
    // (09/10). Longe a lei manda radiância verdadeira; perto, a paleta
    // autorada em stops. `?solquadro=hoje` guarda a régua de px de antes
    // (1 exato até 4 px, 0 exato de 10 px em diante).
    const inicio = H_HARNESS / 20;
    const fim = H_HARNESS / 10;
    for (const [regra, a, b] of [
      [undefined, inicio, fim],
      ['hoje', 4, 10],
    ] as const) {
      // folgas relativas: a inversa de ângulo pequeno do `repartirDoSol`
      // erra ~0,1 % a 1/10 do quadro, e o oráculo exato fica fora da borda
      expect(repartirDoSol(1, regra).overrideExpoente).toBe(1);
      expect(repartirDoSol(a * 0.975, regra).overrideExpoente).toBe(1);
      expect(repartirDoSol(b * 1.01, regra).overrideExpoente).toBe(0);
      expect(repartirDoSol(4 * b, regra).overrideExpoente).toBe(0);
      // monotônico e C¹ no meio (smoothstep)
      let anterior = 1;
      for (let px = a * 0.975; px <= b * 1.01; px += 0.05) {
        const g = repartirDoSol(px, regra).overrideExpoente;
        expect(g).toBeLessThanOrEqual(anterior);
        anterior = g;
      }
    }
  });
});

// ------------------------------------------------------------
// O CHÃO DO ANEL COMO SUPERFÍCIE DO PALCO (item 139)
// ------------------------------------------------------------

/** km → pc pelos conversores únicos (nenhum literal novo de comprimento) */
const kmParaPc = (km: number) => (km / AU_KM) * AU_PARA_PC;
const pcParaKm = (pc: number) => (pc / AU_PARA_PC) * AU_KM;

const RAIO_SATURNO_PC = kmParaPc(BODY_AXES.saturn[0]);
/**
 * a meia-espessura MEDIDA da camada do anel a 110 000 km do centro (a mesma
 * conta do corpo: `regiaoDoAnelCpu(km).espessura / 2`), que é o "raio" do
 * chão do anel — metros, não os 12 km da lajota que este teste já usou
 */
const MEIA_ESPESSURA_KM = 0.5 * regiaoDoAnelCpu(110_000).espessura;
const MEIA_ESPESSURA_PC = kmParaPc(MEIA_ESPESSURA_KM);
/** Saturno a ~9,5 UA do Sol — o `distFromSun` do quadro */
const SATURNO_UA = 9.5;

describe('o chão do anel: a SEGUNDA superfície do mesmo corpo (item 139)', () => {
  /**
   * A CENA MEDIDA no item: câmera a 40 km do plano do anel, 110 000 km do
   * eixo. O globo está a 49 732 km dali (o raio equatorial subtraído), o
   * chão de gelo a 40 — e era o globo que mandava no near.
   */
  function palcoDaCena() {
    const c = new CorposResolvidos();
    c.ligado = true;
    // o centro de Saturno na origem, a câmera 110 000 km ao lado e 40 km
    // acima do plano (o eixo do anel é o z deste arranjo)
    const cam = new THREE.Vector3(kmParaPc(110_000), 0, kmParaPc(40));
    c.registrar('saturn', RAIO_SATURNO_PC, new THREE.Vector3(0, 0, 0));
    // o chão: a PROJEÇÃO da câmera no plano, com raio = meia-espessura
    c.registrar('saturn-anel', MEIA_ESPESSURA_PC, new THREE.Vector3(cam.x, cam.y, 0));
    return { c, cam };
  }

  it('com os dois registrados, a superfície mais próxima é a do ANEL', () => {
    const { c, cam } = palcoDaCena();
    const s = c.superficieMaisProxima(cam);
    // d = 40 km de altura menos a meia-espessura da camada
    expect(pcParaKm(s.dSuperficiePc)).toBeCloseTo(40 - MEIA_ESPESSURA_KM, 6);
    expect(s.raioPc).toBe(MEIA_ESPESSURA_PC);
  });

  it('e o near sai nos 0,4% DELA: ~0,16 km, não os 199 km do globo', () => {
    const { c, cam } = palcoDaCena();
    const s = c.superficieMaisProxima(cam);
    const near = nearPlanePc(SATURNO_UA * AU_PARA_PC, s.dSuperficiePc, s.raioPc);
    expect(pcParaKm(near)).toBeCloseTo(0.004 * (40 - MEIA_ESPESSURA_KM), 6);
    // é o REGIME proporcional, nunca o anteparo (meia-espessura × 1e-3)
    expect(near).toBeGreaterThan(s.raioPc * PISO_DO_NEAR_EM_RAIOS);
  });

  it('APAGADO o registro do anel, o near volta a 199 km — o defeito do item', () => {
    const { c, cam } = palcoDaCena();
    c.remover('saturn-anel');
    const s = c.superficieMaisProxima(cam);
    const near = nearPlanePc(SATURNO_UA * AU_PARA_PC, s.dSuperficiePc, s.raioPc);
    expect(pcParaKm(near)).toBeCloseTo(198.9, 1);
    // ...e é isso que cortava o chão de gelo: 1 700 vezes mais longe
    expect(pcParaKm(near) / (0.004 * (40 - MEIA_ESPESSURA_KM))).toBeGreaterThan(1000);
  });

  it('DENTRO da camada o anteparo é a meia-espessura × 1e-3 — e só ele segura', () => {
    const c = new CorposResolvidos();
    c.ligado = true;
    // a câmera a meia altura da meia-espessura: dentro da camada, d fica negativo
    const cam = new THREE.Vector3(kmParaPc(110_000), 0, kmParaPc(0.5 * MEIA_ESPESSURA_KM));
    c.registrar('saturn', RAIO_SATURNO_PC, new THREE.Vector3(0, 0, 0));
    c.registrar('saturn-anel', MEIA_ESPESSURA_PC, new THREE.Vector3(cam.x, cam.y, 0));
    const s = c.superficieMaisProxima(cam);
    expect(pcParaKm(s.dSuperficiePc)).toBeCloseTo(-0.5 * MEIA_ESPESSURA_KM, 9);
    const near = nearPlanePc(SATURNO_UA * AU_PARA_PC, s.dSuperficiePc, s.raioPc);
    expect(pcParaKm(near)).toBeCloseTo(MEIA_ESPESSURA_KM * PISO_DO_NEAR_EM_RAIOS, 9);
  });
});

describe('o passo do palco publica o chão do anel como `<id>-anel`', () => {
  /** um ator de mentira: devolve o estado que o teste mandar. */
  function ator(estado: EstadoNoPalco): AtorDoPalco {
    return { group: new THREE.Group(), atualizar: () => estado, dispose: () => {} };
  }

  function cenaDoPasso(superficieDoAnel: EstadoNoPalco['superficieDoAnel'], emQuadro = true) {
    const palco = new CorposResolvidos();
    palco.ligado = true;
    const estado: EstadoNoPalco = {
      emQuadro,
      carregando: false,
      gateArmado: true,
      raioPc: RAIO_SATURNO_PC,
      centroPc: new THREE.Vector3(0, 0, 0),
      superficieDoAnel,
    };
    const posto: PostoNoPalco = {
      corpo: ator(estado),
      id: 'saturn',
      pinoNoFilme: null,
      temPonto: false,
      temRetrato: true,
      rotuloDeLua: false,
      emQuadroAntes: false,
      carregavaAntes: false,
      carregando: false,
      friaNoGate: false,
      aCaminho: false,
      subindo: false,
      passos: 0, faltam: 0,
    };
    passoDoPalco([posto], quadroDoPalcoVazio(), {
      palco,
      planetas: null,
      rotulos: {} as never,
      efemeride: null,
      noFilme: false,
      noFoco: () => false,
      noRoteiro: () => false,
      noDestino: () => false,
      noVizinho: () => false,
      perturbar: () => {},
    });
    return palco;
  }

  const chao = () => ({
    raioPc: MEIA_ESPESSURA_PC,
    centroPc: new THREE.Vector3(kmParaPc(110_000), 0, 0),
  });

  it('com o chão devolvido pelo corpo, o posto `saturn-anel` entra no palco', () => {
    const palco = cenaDoPasso(chao());
    expect(palco.tamanho).toBe(2);
    const cam = new THREE.Vector3(kmParaPc(110_000), 0, kmParaPc(40));
    expect(pcParaKm(palco.superficieMaisProxima(cam).dSuperficiePc)).toBeCloseTo(40 - MEIA_ESPESSURA_KM, 6);
  });

  it('sem chão (`null`), só o globo entra — e o posto do anel SAI do palco', () => {
    const palco = cenaDoPasso(null);
    expect(palco.tamanho).toBe(1);
    const cam = new THREE.Vector3(kmParaPc(110_000), 0, kmParaPc(40));
    // sem o anel manda o globo: 49 732 km, os 199 km de near do defeito
    expect(pcParaKm(palco.superficieMaisProxima(cam).dSuperficiePc)).toBeCloseTo(49_732, 0);
  });

  it('corpo FORA de quadro não publica chão nenhum — chão invisível não corta', () => {
    const palco = cenaDoPasso(chao(), false);
    expect(palco.tamanho).toBe(0);
  });
});

// ------------------------------------------------------------
// O RELEVO INVENTADO, APOSENTADO (itens 140 e 141)
// ------------------------------------------------------------

describe('o bump por derivada do albedo: quem tem normal medida saiu (140/141)', () => {
  it('A REGRA: quem entra na normal MEDIDA sai do bump — uma fonte de relevo por corpo', () => {
    // Não é lista de nomes: é a lei que vale para o próximo corpo também.
    // Quem ganhar `NORMAL_MEDIDA` sem zerar o bump levaria as duas contas
    // ao mesmo tempo — a medida e a inventada por cima dela.
    const comNormalMedida = Object.keys(NORMAL_MEDIDA);
    expect(comNormalMedida.length).toBeGreaterThan(0);
    for (const id of comNormalMedida) {
      expect(BUMP_DO_ALBEDO[id], `${id} na tabela`).toBe(0);
      expect(escalaDoBumpDoAlbedo(id), `${id} na conta`).toBe(0);
    }
  });

  it('Europa e Io estão zeradas SEM normal medida — decisão dele, não troca de fonte', () => {
    // O outro lado da regra: zero também acontece por falta de dado (a
    // mancha das duas é cor, não forma). Se um dia entrarem em
    // `NORMAL_MEDIDA`, este teste avisa que a decisão mudou de natureza.
    for (const id of ['europa', 'io']) {
      expect(escalaDoBumpDoAlbedo(id), id).toBe(0);
      expect(id in NORMAL_MEDIDA, `${id} sem DEM global`).toBe(false);
    }
  });

  it('a LUA nem está na tabela: ela não consome este chunk (item 140)', () => {
    expect('moon' in BUMP_DO_ALBEDO).toBe(false);
    // e o shader da Lua não tem o bloco nem o uniform dele
    const luaFonte = readFileSync(new URL('./lua.ts', import.meta.url), 'utf8');
    expect(luaFonte).not.toContain('normalComBumpDoAlbedo');
    expect(luaFonte).not.toContain('uBumpAlbedo');
    expect(luaFonte).toContain('GLSL_NORMAL_DO_MAPA');
  });

  it('quem NÃO tem relevo medido continua com a aproximação declarada', () => {
    // Ganimedes e Calisto não têm DEM público na árvore: o padrão dele
    expect(escalaDoBumpDoAlbedo('ganymede')).toBe(BUMP_DO_ALBEDO_PADRAO);
    expect(BUMP_DO_ALBEDO_PADRAO).toBe(0.02);
  });

  it('os zeros de NUVEM seguem lá — Vênus e Titã, que não têm chão no mapa', () => {
    // Ceres saiu desta lista no item 141: o zero dele agora é o da regra
    // acima (tem normal medida da Dawn), não o da invenção do mapa.
    for (const id of ['venus', 'titan']) {
      expect(escalaDoBumpDoAlbedo(id), id).toBe(0);
      expect(id in NORMAL_MEDIDA, `${id} não tem DEM`).toBe(false);
    }
  });

  it('o chunk inteiro apaga com escala 0 — o zero DESLIGA, não atenua', () => {
    expect(GLSL_BUMP_DO_ALBEDO).toContain('if (uBumpAlbedo <= 0.0) return n;');
  });
});

describe('o passo do palco separa o corpo A CAMINHO do frio no gate', () => {
  function postoDoPasso(
    estado: Pick<EstadoNoPalco, 'emQuadro' | 'carregando' | 'gateArmado' | 'diametroPx' | 'chaoPorVir' | 'emRampa'>,
    efemeride: unknown = {},
    centroPc = new THREE.Vector3(0, 0, 0)
  ) {
    const palco = new CorposResolvidos();
    palco.ligado = true;
    const completo: EstadoNoPalco = {
      ...estado,
      raioPc: RAIO_SATURNO_PC,
      centroPc,
    };
    // a câmera na origem olhando −z, com meia diagonal de 0,5 rad
    const quadro = quadroDoPalcoVazio();
    quadro.direcaoDaCamera = new THREE.Vector3(0, 0, -1);
    quadro.meioConeDaTelaRad = 0.5;
    const posto: PostoNoPalco = {
      corpo: { group: new THREE.Group(), atualizar: () => completo, dispose: () => {} },
      id: 'moon',
      pinoNoFilme: null,
      temPonto: false,
      temRetrato: false,
      rotuloDeLua: false,
      emQuadroAntes: false,
      carregavaAntes: false,
      carregando: false,
      friaNoGate: false,
      aCaminho: false,
      subindo: false,
      passos: 0, faltam: 0,
    };
    passoDoPalco([posto], quadro, {
      palco,
      planetas: null,
      rotulos: {} as never,
      efemeride,
      noFilme: false,
      noFoco: () => false,
      noRoteiro: () => false,
      noDestino: () => false,
      noVizinho: () => false,
      perturbar: () => {},
    });
    return posto;
  }

  it.each([
    ['gate armado, fora de quadro, carregando: a caminho', { emQuadro: false, carregando: true, gateArmado: true }, {}, true, false],
    ['em quadro subindo de resolução: não é a caminho', { emQuadro: true, carregando: true, gateArmado: true }, {}, false, false],
    ['gate armado, fora de quadro, desistiu de carregar: frio', { emQuadro: false, carregando: false, gateArmado: true }, {}, false, true],
    ['carregando com gate desarmado (pedido do roteiro): não é a caminho', { emQuadro: false, carregando: true, gateArmado: false }, {}, false, false],
    ['sem retrato e SEM efeméride, gate armado e carregando: a caminho', { emQuadro: false, carregando: true, gateArmado: true }, null, true, false],
  ])('%s', (_nome, estado, efemeride, aCaminho, friaNoGate) => {
    const posto = postoDoPasso(estado, efemeride);
    expect(posto.aCaminho).toBe(aCaminho);
    expect(posto.friaNoGate).toBe(friaNoGate);
  });

  it('fora do cone da tela não é a caminho: a cortina não espera o corpo que a câmera não vê', () => {
    // a Terra de 21 px a 84° do eixo segurava 0,5 s de preto na abertura do "Endereço" (18/12)
    const estado = { emQuadro: false, carregando: true, gateArmado: true };
    const longe = 100 * RAIO_SATURNO_PC;
    expect(postoDoPasso(estado, {}, new THREE.Vector3(0, 0, -longe)).aCaminho).toBe(true);
    expect(postoDoPasso(estado, {}, new THREE.Vector3(longe, 0, 0)).aCaminho).toBe(false);
  });

  it('em quadro com o ponto de luz ainda cedendo ao globo: segue a caminho até a rampa acabar (29/12)', () => {
    // a Terra abria o filme como uma bola branca virando globo
    const rampa = (emRampa: boolean, centro = new THREE.Vector3(0, 0, -100 * RAIO_SATURNO_PC)) =>
      postoDoPasso({ emQuadro: true, carregando: false, gateArmado: true, emRampa }, {}, centro).aCaminho;
    expect(rampa(true)).toBe(true);
    expect(rampa(false)).toBe(false);
    expect(rampa(true, new THREE.Vector3(100 * RAIO_SATURNO_PC, 0, 0))).toBe(false);
  });

  it('em quadro e subindo de resolução: segura a cortina só acima de PISO/π px e no cone (19/12)', () => {
    const subindo = (diametroPx: number, carregando = true, centro = new THREE.Vector3(0, 0, -100 * RAIO_SATURNO_PC)) =>
      postoDoPasso({ emQuadro: true, carregando, gateArmado: true, diametroPx }, {}, centro).subindo;
    // a Lua do chão na abertura do `luz` segura; a Terra de 87 px, não
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1)).toBe(true);
    expect(subindo(87)).toBe(false);
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1, false)).toBe(false);
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1, true, new THREE.Vector3(100 * RAIO_SATURNO_PC, 0, 0))).toBe(false);
  });

  it('com a textura pronta e o chão de perto por acender, segura igual: só grande e no cone (22/12)', () => {
    const subindo = (diametroPx: number, chaoPorVir: boolean, centro = new THREE.Vector3(0, 0, -100 * RAIO_SATURNO_PC)) =>
      postoDoPasso({ emQuadro: true, carregando: false, gateArmado: true, diametroPx, chaoPorVir }, {}, centro).subindo;
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1, true)).toBe(true);
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1, false)).toBe(false);
    expect(subindo(87, true)).toBe(false);
    expect(subindo(SUBINDO_ACIMA_DE_PX + 1, true, new THREE.Vector3(100 * RAIO_SATURNO_PC, 0, 0))).toBe(false);
  });
});
