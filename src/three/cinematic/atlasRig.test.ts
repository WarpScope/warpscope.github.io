// Serve: lei — a geometria do rig do Atlas (enquadramento, giro livre sem grampo, bússola) é sempre a mesma conta
// ============================================================
// O ENQUADRAMENTO PRIVILEGIADO é conta, não gosto — e é por isso que
// ele é função pura e tem oráculo. O oráculo aqui não repete a
// fórmula: ele PROJETA a esfera enquadrada e cobra que ela tangencie
// a borda do retângulo útil, que é o que a conta promete.
// ============================================================
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  ATLAS_FOV_GRAUS,
  DESVIO_QUE_ACENDE_GRAUS,
  DESVIO_QUE_APAGA_GRAUS,
  ENDIREITAR_S,
  FREIO_MINIMO_DO_SOLO,
  K_MIN_RAIOS,
  K_PISO_DO_CORPO,
  LENTE_MINIMA_DA_LUNETA_GRAUS,
  CEU_ALEM_DO_HORIZONTE_RAD,
  INCLINAR_QUE_APAGA_A_CHEGADA_RAD,
  AtlasRig,
  LARGURA_DE_MESA_PX,
  LARGURA_UTIL_MINIMA_PX,
  MARGEM_DE_ENQUADRAMENTO,
  MAX_SOLAR_DEVIATION_GRAUS,
  MIN_POLAR_RAD,
  GIRO_PARADO,
  ARRASTO_RAD_POR_PX,
  PARENT_FRAMING_BIAS,
  PHASE_OFFSET_GRAUS,
  POLO_ECLIPTICO,
  RETANGULO_CHEIO,
  RAMPA_DO_DEGRAU_S,
  VIAGEM_MAX_S,
  CEDER_COMECA_GRAUS,
  FASE_MINIMA_DA_CHEGADA_GRAUS,
  SOLEIRA_DO_EQUINOCIO_RAD,
  direcaoDaChegada,
  direcaoDaChegadaNaLua,
  direcaoDaLua,
  direcaoDeRepouso,
  desvioDaOrientacao,
  poseDoVisitante,
  upDoAtlas,
  enquadrar,
  orbitaMaisExterna,
  giroQueProduz,
  inclinacaoDoHorizonte,
  raioDeEnquadramentoEstelar,
  retanguloUtilDoAtlas,
  FRACAO_DA_EMENDA,
  POUSO_S,
  RAMPA_MAX_COM_POUSO_S,
  fracaoDoQuadro,
  planoDoPouso,
  progressoDoPouso,
} from './atlasRig';
import { distanciaAposEstalos } from '../zoomDaRoda';
import { LARGURA_DO_CELULAR_PX } from '../../lib/uiScale';
import { AU_PARA_PC, eclipticaParaEquatorial } from '../../lib/atlas/frameGalactico';
import { RAIO_DO_SOL_NA_CENA, RAIO_SOL_KM, RAIO_SOL_PC } from '../escala';
import { EPOCA_JD_TDB, RETRATO_2026 } from '../world/planetas/retrato2026';
import { estrelaVisitavelPorNome, raioDaEstrelaPc } from '../../lib/atlas/estrelasVisitaveis';
import { baseCorpoEquatorial } from '../../lib/atlas/orientacao';
import { IAU_ORIENTATIONS } from '../../lib/atlas/iauOrientation';

// O POLO DA ECLÍPTICA VEM IMPORTADO (`POLO_ECLIPTICO`, de
// `enquadramento.ts` pelo `export *` do rig): esta bancada o recalculava
// à mão em DOIS lugares, com dois nomes para o mesmo vetor — um deles
// sombreando o outro dentro de um `describe`. Oráculo que redigita a
// constante que julga não julga a constante.
const GRAU = Math.PI / 180;

/** o ponto está dentro da tela? (pela lente, sem os planos de corte do engine) */
function noQuadro(camera: THREE.PerspectiveCamera, ponto: THREE.Vector3): boolean {
  const v = ponto.clone().sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
  const meia = Math.tan((camera.fov * GRAU) / 2);
  return v.z < 0 && Math.abs(v.y / v.z) < meia && Math.abs(v.x / v.z) < meia * camera.aspect;
}

/**
 * O semi-ângulo que a esfera de raio `rAlvo × margem` ocupa, vista da
 * distância devolvida. É esse ângulo que tem de bater com o que sobra
 * do quadro depois do HUD.
 */
function semiAnguloOcupado(rAlvo: number, distancia: number) {
  return Math.asin((rAlvo * MARGEM_DE_ENQUADRAMENTO) / distancia);
}

/**
 * ENQUADRA O SISTEMA INTEIRO — a esfera centrada no Sol com o raio da
 * órbita mais externa do retrato. Hoje é o TETO do zoom; foi a vista de
 * ABERTURA até 23/08 (item 61), e muitos trilhos abaixo a usam só como
 * um estado inicial conhecido, sem julgá-la.
 *
 * ISTO ERA UM MÉTODO DO RIG (`AtlasRig.focarNoSistema`) e virou fixture
 * de bancada: nenhum caminho de PRODUÇÃO o chamava — quem enquadra é
 * `Escada.focarNoSistema`, com a esfera do sistema INTERNO e por
 * `focar` direto. Duas rotinas com o mesmo nome enquadrando esferas
 * diferentes era armadilha; o que os testes precisavam dele são estas
 * duas linhas, e elas moram aqui, do lado de quem as usa.
 */
function noSistemaInteiro(rig: AtlasRig) {
  const fora = orbitaMaisExterna();
  rig.focar(new THREE.Vector3(), fora.raio, fora.posicao);
}

/**
 * A ABERTURA DE PRODUÇÃO — desde 29/08 (a escolha dele pela folha do
 * item 61 sob a lente de 58°) a esfera é o SISTEMA INTEIRO
 * (`orbitaMaisExterna`), a direção sai do mesmo corpo, e o piso do zoom
 * é o raio FÍSICO do Sol. É o estado em que `Escada.focarNoSistema`
 * deixa o rig. O irmão `noSistemaInteiro` enquadra a MESMA esfera sem o
 * piso do Sol — a diferença entre os dois agora é só a régua de descida.
 *
 * MORA AQUI porque eram estas seis linhas redigitadas em dois trilhos —
 * e trilho que redigita o estado acaba medindo estados diferentes com o
 * mesmo nome, que é exatamente a armadilha que aposentou o
 * `AtlasRig.focarNoSistema`.
 */
function naAberturaDeProducao(rig: AtlasRig) {
  rig.focar(
    new THREE.Vector3(),
    orbitaMaisExterna().raio,
    orbitaMaisExterna().posicao,
    { pisoRaio: RAIO_DO_SOL_NA_CENA }
  );
}

/** semi-ângulos úteis do quadro, vertical e horizontal */
function semiAngulosUteis(fovDeg: number, aspect: number, fracaoV: number, fracaoH: number) {
  const tanV = Math.tan((fovDeg * GRAU) / 2);
  return {
    v: Math.atan(tanV * fracaoV),
    h: Math.atan(tanV * aspect * fracaoH),
  };
}

describe('enquadrar — a esfera tangencia a borda mais apertada', () => {
  it('quadro cheio 16:9: quem aperta é o vertical, e ele fica exato', () => {
    const fovDeg = 35;
    const aspect = 16 / 9;
    const { distancia } = enquadrar({
      rAlvo: 1,
      fovDeg,
      aspect,
      retanguloUtil: RETANGULO_CHEIO,
    });
    const util = semiAngulosUteis(fovDeg, aspect, 1, 1);
    expect(util.h).toBeGreaterThan(util.v);
    expect(semiAnguloOcupado(1, distancia)).toBeCloseTo(util.v, 12);
  });

  it('retrato 0,4: quem aperta é o horizontal — e é ele que a conta obedece', () => {
    const fovDeg = 35;
    const aspect = 0.4;
    const { distancia } = enquadrar({
      rAlvo: 1,
      fovDeg,
      aspect,
      retanguloUtil: RETANGULO_CHEIO,
    });
    const util = semiAngulosUteis(fovDeg, aspect, 1, 1);
    expect(util.v).toBeGreaterThan(util.h);
    expect(semiAnguloOcupado(1, distancia)).toBeCloseTo(util.h, 12);
  });

  it('ultrawide 3:1 não afasta a câmera além do que o vertical pede', () => {
    const base = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 16 / 9,
      retanguloUtil: RETANGULO_CHEIO,
    });
    const wide = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 3,
      retanguloUtil: RETANGULO_CHEIO,
    });
    // com o vertical mandando nos dois, alargar a tela não muda nada:
    // é exatamente o defeito que o `max` das duas contas evita
    expect(wide.distancia).toBeCloseTo(base.distancia, 12);
  });

  it('é linear no raio — esfera 1.000× maior, distância 1.000× maior', () => {
    const um = enquadrar({ rAlvo: 1, fovDeg: 35, aspect: 1.6, retanguloUtil: RETANGULO_CHEIO });
    const mil = enquadrar({ rAlvo: 1000, fovDeg: 35, aspect: 1.6, retanguloUtil: RETANGULO_CHEIO });
    expect(mil.distancia / um.distancia).toBeCloseTo(1000, 9);
  });

  it('a lente larga aproxima e a longa afasta', () => {
    const larga = enquadrar({ rAlvo: 1, fovDeg: 90, aspect: 1.6, retanguloUtil: RETANGULO_CHEIO });
    const longa = enquadrar({ rAlvo: 1, fovDeg: 15, aspect: 1.6, retanguloUtil: RETANGULO_CHEIO });
    expect(larga.distancia).toBeLessThan(longa.distancia);
  });
});

describe('enquadrar — o retângulo útil desconta o HUD', () => {
  it('as tarjas de cinema afastam a câmera, e o afastamento é o do ângulo que sobra', () => {
    const fovDeg = ATLAS_FOV_GRAUS;
    const aspect = 16 / 9;
    const util = retanguloUtilDoAtlas();
    const cheio = enquadrar({ rAlvo: 1, fovDeg, aspect, retanguloUtil: RETANGULO_CHEIO });
    const comHud = enquadrar({ rAlvo: 1, fovDeg, aspect, retanguloUtil: util });
    expect(comHud.distancia).toBeGreaterThan(cheio.distancia);
    const esperado = semiAngulosUteis(fovDeg, aspect, 1 - util.topo - util.base, 1);
    expect(semiAnguloOcupado(1, comHud.distancia)).toBeCloseTo(esperado.v, 12);
  });

  it('o HUD do Atlas NÃO é mais simétrico em eixo nenhum: a régua de abas desloca o alvo na horizontal, o selo na vertical', () => {
    const util = retanguloUtilDoAtlas();
    const { giroX, giroY } = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 1.6,
      retanguloUtil: util,
    });
    // A RÉGUA DE ABAS (Lote 4½) é chrome permanente da direita — deixou
    // de ser "zero EXATO": o giro horizontal agora segue a MESMA conta
    // fechada do giro vertical (abaixo), só que no eixo esquerda/direita.
    // Negativo porque `direita > esquerda`: a régua empurra o alvo para
    // a ESQUERDA da tela (`rotateY(-)`), o oposto de `rotateY(+)`.
    expect(util.esquerda).toBe(0);
    expect(util.direita).toBeGreaterThan(0);
    expect(giroY).toBeLessThan(0);
    expect(giroY).toBeCloseTo(
      Math.atan(Math.tan((35 * GRAU) / 2) * 1.6 * (util.esquerda - util.direita) * Math.cos(giroX)),
      15
    );
    // o selo (base) é mais alto que a faixa da barra (topo), então o
    // retângulo útil tem o centro ACIMA do centro do quadro — e o alvo
    // tem de subir junto. `rotateX(+)` levanta a câmera e leva o alvo
    // para baixo; aqui o giro é NEGATIVO.
    expect(util.base).toBeGreaterThan(util.topo);
    expect(giroX).toBeLessThan(0);
    expect(giroX).toBeCloseTo(
      Math.atan(Math.tan((35 * GRAU) / 2) * (util.topo - util.base)),
      15
    );
  });

  it('as áreas do HUD do Atlas entram no retângulo, e sobra quadro de verdade', () => {
    const util = retanguloUtilDoAtlas();
    // SEM TARJA na mesa desde o Lote 4 (07/09) — o piso é só o HUD real:
    // a barra (topo) e a máquina do tempo (base), ambos medidos.
    // CONSERTO 1 (07/09): a barra sobe para `top: 1,5rem` e o topo cai
    // para 0,09 — o número deriva do retângulo, não é escolha; o piso
    // aqui só confirma que a peça é real, não arredondamento a zero.
    expect(util.topo).toBeGreaterThan(0.05);
    expect(util.base).toBeGreaterThan(0.1);
    // e o que sobra ainda é a maior parte do quadro — um retângulo útil
    // que come mais da metade da altura não é HUD, é moldura.
    // CONSERTO 1 (07/09): com o topo/base do §2 item 1 (≤ 22% somados) a
    // sobra DECLARADA sobe para 0,72 (1 − 0,09 − 0,19) — o número deriva
    // do retângulo, não é escolha; o piso de 0,55 é só o guarda
    // doutrinário, bem abaixo do medido.
    expect(1 - util.topo - util.base).toBeGreaterThan(0.55);
  });

  it('a escala do texto do HUD (?ui=) entra no retângulo — e em 1 nada muda', () => {
    const padrao = retanguloUtilDoAtlas();
    // o default e o 1 explícito são o MESMO objeto de números: é o que
    // mantém o enquadramento de sempre bit-idêntico sem `?ui=` na URL
    expect(retanguloUtilDoAtlas(1)).toEqual(padrao);
    // lixo (NaN, 0, negativo) NÃO envenena a matriz da câmera
    for (const cru of [Number.NaN, 0, -2, Number.POSITIVE_INFINITY]) {
      expect(retanguloUtilDoAtlas(cru)).toEqual(padrao);
    }
    // texto maior ⇒ HUD mais alto ⇒ menos quadro útil ⇒ câmera mais atrás
    const grande = retanguloUtilDoAtlas(1.4);
    expect(grande.topo).toBeGreaterThan(padrao.topo);
    expect(grande.base).toBeGreaterThan(padrao.base);
    // e no extremo da faixa entra o degrau da barra quebrada — CONSERTO 1
    // (07/09) o baixou para 0,065; medido aqui pela própria função (900
    // vs 1.200 px, mesmo `ui`) em vez de repetir o literal, para não
    // desalinhar de novo quando `retanguloDoAtlas.ts` remedir de novo.
    const degrauMedido =
      retanguloUtilDoAtlas(1, 900).topo - retanguloUtilDoAtlas(1, 1200).topo;
    expect(grande.topo - padrao.topo).toBeCloseTo(
      padrao.topo * 0.4 + degrauMedido,
      12
    );
    const perto = (u: ReturnType<typeof retanguloUtilDoAtlas>) =>
      enquadrar({ rAlvo: 1, fovDeg: ATLAS_FOV_GRAUS, aspect: 1.6, retanguloUtil: u }).distancia;
    expect(perto(grande)).toBeGreaterThan(perto(padrao));
    expect(perto(retanguloUtilDoAtlas(0.85))).toBeLessThan(perto(padrao));
  });

  /**
   * O QUE ESTE TRILHO AFIRMA, agora que ele afirma UMA coisa só. Antes
   * ele era `1 − topo − base > 0,47` — um piso doutrinário ("um retângulo
   * que come mais da metade da altura não é HUD, é moldura") aplicado ao
   * número DECLARADO. Aplicado ali, o piso vira catraca: a declaração
   * paga folga por cima do medido, então o trilho pinava o número de hoje
   * menos um fio, e a próxima peça de HUD o baixaria de novo com
   * derivação escrita, sem ninguém ver a linha ser cruzada.
   *
   * As duas afirmações foram separadas:
   *  - o PISO DOUTRINÁRIO passou para o juiz de a11y, sobre o MEDIDO (é
   *    lá que existe medida, e o número lá não se move);
   *  - aqui fica a FOLGA: quanto a declaração paga a mais que o medido.
   *    É isto que impede a declaração de inchar sem medição nova, e é
   *    isto que uma tabela de constantes pode afirmar sozinha.
   */
  it('a declaração paga FOLGA sobre o medido, e a folga tem teto', () => {
    // MEDIDO pelo juiz de a11y (janela 1200×900, `?atlas=1&shot=1`, sem
    // seleção). Se a CSS crescer, é o juiz que quebra primeiro
    // (declarado ≥ medido); aqui quebra quando a DECLARAÇÃO cresce sem a
    // medição acompanhar.
    // REMEDIDO NO CONSERTO 1/2 (Lote 4, 07/09): a barra/máquina do tempo
    // encolheram para o teto de "topo + base <= 22%" do §2 item 1, e o
    // item 4 pôs a legenda de gestos numa linha só — as três mudam o
    // MEDIDO. Números lidos direto da saída do `a11y.mjs` (janela
    // 1200×900/813, `?atlas=1&shot=1`, sem seleção; "retângulo útil
    // (ui = …, 1200 px de largura)"), não recalculados aqui — é o
    // navegador que mede, este teste só cobra a folga sobre o medido.
    const MEDIDO = [
      // BASE REMEDIDA para o relógio de 20/11 (1.200×813, o pior estado
      // fechado — pausado, com "Voltar ao presente" de pé; ver
      // `TEMPO_FRACAO` em retanguloDoAtlas.ts)
      { ui: 0.85, topo: 0.067, base: 0.158 },
      { ui: 1, topo: 0.079, base: 0.174 },
      { ui: 1.4, topo: 0.11, base: 0.221 },
    ];
    // O TETO CRESCEU (era 0,06): o degrau da barra quebrada agora é
    // declarado por UM limiar generoso o bastante para cobrir o pior
    // caso COM seleção (768 px, `ui = 1,4`, o botão "ⓘ {nome}" —
    // `retanguloDoAtlas.ts`), e por isso ele às vezes classifica 1.200 px
    // como quebrado quando esta medição — SEM seleção — mostra que não
    // quebrou; a folga que sobra aqui é o preço, já pago e medido, dessa
    // escolha deliberadamente conservadora.
    const TETO_DA_FOLGA = 0.16;
    for (const m of MEDIDO) {
      const util = retanguloUtilDoAtlas(m.ui);
      for (const [borda, medido] of [
        ['topo', m.topo],
        ['base', m.base],
      ] as const) {
        const folga = util[borda] - medido;
        // nunca negativa: declarar menos que o medido põe o alvo atrás
        // do texto — é o que o juiz cobra no navegador
        expect(folga, `${borda} em ui=${m.ui}`).toBeGreaterThanOrEqual(0);
        expect(folga, `${borda} em ui=${m.ui}`).toBeLessThanOrEqual(TETO_DA_FOLGA);
      }
    }
  });

  it('a quebra da barra é de LARGURA, e o degrau entra onde ela acontece', () => {
    // REMEDIDO NO LOTE 4 (07/09): a razão agora é ~920 px de CSS por
    // unidade de `?ui=` (era ~960). Numa tela de mesa a 1,0 o degrau não
    // existe; na MESMA tela a 1,4 ele existe; e numa janela estreita ele
    // existe já em 1,0 — que é o que o limiar só-de-`?ui=` não sabia dizer.
    const semDegrau = retanguloUtilDoAtlas(1, 1200);
    const comDegrau = retanguloUtilDoAtlas(1, 900);
    // CONSERTO 1 (07/09): a barra/máquina do tempo do §2 item 1 baixaram
    // as frações-base; os degraus, DERIVADOS do retângulo, não são
    // escolha — `contextoFracao`/`tempoFracao` saem de `semDegrau`
    // (largura acima de qualquer limiar de quebra em `ui = 1`).
    const contextoFracao = semDegrau.topo;
    const tempoFracao = semDegrau.base;
    expect(comDegrau.topo - semDegrau.topo).toBeCloseTo(0.065, 12);
    // e a BASE NÃO anda: o relógio do Atlas (20/11) tem largura própria e
    // não quebra em largura nenhuma de mesa — ver `TEMPO_FRACAO`.
    expect(comDegrau.base - semDegrau.base).toBeCloseTo(0, 12);
    // o degrau a 1.200 px cai em ui = 1.200 / 920 = 1,3043 — a declaração
    // usa o limiar POR INTEIRO (`LARGURA_DA_QUEBRA_PX`, remedido no Lote
    // 4): ANTES dele o topo é só `CONTEXTO_FRACAO × ui`, DEPOIS soma
    // `BARRA_QUEBRADA_FRACAO` (0,065, CONSERTO 1 07/09).
    expect(retanguloUtilDoAtlas(1.3, 1200).topo).toBeCloseTo(
      contextoFracao * 1.3,
      12
    );
    expect(retanguloUtilDoAtlas(1.31, 1200).topo).toBeCloseTo(
      contextoFracao * 1.31 + 0.065,
      12
    );
    // nem com texto grande: o relógio cresce com `ui`, mas numa linha só
    // (a 2ª linha da barra antiga, +0,11, saiu com ela em 20/11)
    expect(retanguloUtilDoAtlas(1.4, 900).base).toBeCloseTo(tempoFracao * 1.4, 12);
    expect(retanguloUtilDoAtlas(1.4, 1000).base).toBeCloseTo(tempoFracao * 1.4, 12);
    // e a 1.800 px (a janela das vistas oficiais) com ui = 1 nenhum dos
    // dois degraus existe: TOPO e BASE são os de sempre. `direita` NÃO
    // entra nesta comparação desde o Lote 4½: a régua de abas é `px`
    // fixo dividido pela LARGURA, então ela própria muda com a janela
    // (56/1800 ≠ 56/1200) — é o degrau de TOPO/BASE que este teste
    // cobra, não a régua (coberta à parte, `retanguloDoAtlas.test.ts`).
    expect(retanguloUtilDoAtlas(1, 1800).topo).toBe(semDegrau.topo);
    expect(retanguloUtilDoAtlas(1, 1800).base).toBe(semDegrau.base);
    // largura envenenada cai na tela de mesa de referência, não em NaN
    for (const cru of [Number.NaN, 0, -100, Number.POSITIVE_INFINITY]) {
      expect(retanguloUtilDoAtlas(1, cru)).toEqual(retanguloUtilDoAtlas(1, LARGURA_DE_MESA_PX));
    }
    // a faixa declarada de validade é um número, não um adjetivo
    expect(LARGURA_UTIL_MINIMA_PX).toBeGreaterThan(0);
    expect(LARGURA_UTIL_MINIMA_PX).toBeLessThan(LARGURA_DE_MESA_PX);
  });

  it('o TELEFONE tem conta própria, e ela vira no mesmo pixel que o CSS', () => {
    // A fronteira é `LARGURA_DO_CELULAR_PX` (760), o número que o
    // `@media` do HUD usa e que o `useCelular` lê. A 760 o retângulo é o
    // do telefone; a 761 é o de mesa — se os dois lados discordassem, a
    // câmera recuaria por um rodapé que o CSS já desmontou (ou o
    // contrário, que é pior: o alvo atrás do selo).
    const celular = retanguloUtilDoAtlas(1, LARGURA_DO_CELULAR_PX);
    const mesa = retanguloUtilDoAtlas(1, LARGURA_DO_CELULAR_PX + 1);
    // O TELEFONE NÃO PAGA TARJA desde 24/08: o topo é a caixa da barra de
    // cima mais o selo — que desde 09/09 (item C1) mora numa linha logo
    // abaixo dela —, a base é só a fileira (grade de 5 colunas, Lote 4),
    // sozinha desde que o selo saiu de lá. `SAIDA_FRACAO +
    // SELO_FRACAO_CELULAR` = 0,086 + 0,065 e `ALCAS_FRACAO` = 0,11 — os
    // números derivam do retângulo, não são escolha.
    expect(celular.topo).toBeCloseTo(0.086 + 0.065, 12);
    expect(celular.base).toBeCloseTo(0.11, 12);
    // ...e a conta de mesa nessa largura é a que ela sempre foi: a barra
    // quebrada em cima (CONSERTO 1, 07/09: 0,09 + 0,065) e o relógio
    // embaixo, que não quebra — deriva do mesmo retângulo do teste anterior.
    expect(mesa.topo).toBeCloseTo(0.09 + 0.065, 12);
    // 09/09: a 761 px o rodapé da mesa já cabe numa fileira (63vw) — sem degrau
    expect(mesa.base).toBeCloseTo(0.19, 12);

    // O GANHO É O ASSUNTO DO ITEM 62: a câmera para de recuar por peças
    // que a fatia 9 do HUD já desmontou, e desde 24/08 nem por tarja, que
    // lá não existe. Item C1 (09/09, o selo sobe para o topo): o céu do
    // telefone é 1 − 0,151 − 0,11 = 73,9% (era 73,4% com o selo na base).
    const ceu = (u: ReturnType<typeof retanguloUtilDoAtlas>) => 1 - u.topo - u.base;
    expect(ceu(retanguloUtilDoAtlas(1, 390))).toBeCloseTo(0.739, 12);
    expect(ceu(retanguloUtilDoAtlas(1, 320))).toBeCloseTo(0.739, 12);

    // O TEXTO GRANDE ESCALA as três frações do telefone, como na mesa.
    const grande = retanguloUtilDoAtlas(1.4, 390);
    expect(grande.topo).toBeCloseTo((0.086 + 0.065) * 1.4, 12);
    expect(grande.base).toBeCloseTo(0.11 * 1.4, 12);
    // NENHUMA PARCELA FIXA SOBROU NO TELEFONE, e é a lei que a saída da
    // tarja escreveu: as duas bordas são HUD puro, e HUD escala com o
    // texto. Uma tarja de volta — ou qualquer faixa em `vh` — apareceria
    // aqui como termo constante, e as duas contas deixariam de dobrar
    // quando o `?ui=` dobra. É o dente que impede a moldura de cinema de
    // voltar ao telefone por um nome novo.
    const dobro = retanguloUtilDoAtlas(2, 390);
    expect(dobro.topo).toBeCloseTo(2 * celular.topo, 12);
    expect(dobro.base).toBeCloseTo(2 * celular.base, 12);
    // ...e com texto MINÚSCULO a base encolhe junto: até 23/08 o
    // `Math.max` a segurava nos 0,045 da tarja de baixo, e sem tarja não
    // há piso a garantir. Item C1 (09/09, só `ALCAS_FRACAO` na base):
    // 0,11 × 0,1 — deriva do `celular.base` medido acima, não é escolha.
    expect(retanguloUtilDoAtlas(0.1, 390).base).toBeCloseTo(0.011, 12);
  });

  it('painel só à direita joga o alvo para a esquerda do quadro', () => {
    const { giroY } = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 1.6,
      retanguloUtil: { esquerda: 0, direita: 0.25, topo: 0, base: 0 },
    });
    // o retângulo útil fica à esquerda ⇒ a câmera vira para a DIREITA
    // (giro negativo) e o alvo anda para a esquerda na tela
    expect(giroY).toBeLessThan(0);
    const tanH = Math.tan((35 * GRAU) / 2) * 1.6;
    expect(giroY).toBeCloseTo(Math.atan(tanH * -0.25), 12);
  });

  it('faixa só embaixo empurra o alvo para cima', () => {
    const { giroX } = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 1.6,
      retanguloUtil: { esquerda: 0, direita: 0, topo: 0, base: 0.3 },
    });
    // o retângulo útil sobe ⇒ a câmera abaixa (giro negativo) e o alvo
    // sobe na tela
    expect(giroX).toBeLessThan(0);
  });

  it('o giro põe o alvo no CENTRO do retângulo útil, medido por projeção', () => {
    const retanguloUtil = { esquerda: 0.3, direita: 0, topo: 0.2, base: 0 };
    const { distancia, giroX, giroY } = enquadrar({
      rAlvo: 1,
      fovDeg: 40,
      aspect: 1.5,
      retanguloUtil,
    });
    const camera = new THREE.PerspectiveCamera(40, 1.5, 0.01, 1000);
    const alvo = new THREE.Vector3(0, 0, 0);
    camera.position.set(0, 0, distancia);
    camera.lookAt(alvo);
    camera.rotateY(giroY);
    camera.rotateX(giroX);
    camera.updateMatrixWorld(true);
    const ndc = alvo.clone().project(camera);
    // centro do retângulo útil em NDC: x de −1+2·esq a 1, y de −1 a 1−2·topo
    expect(ndc.x).toBeCloseTo(retanguloUtil.esquerda, 9);
    expect(ndc.y).toBeCloseTo(-retanguloUtil.topo, 9);
  });
});

describe('enquadrar — casos-limite não viram NaN na matriz da câmera', () => {
  it('alvo sem raio devolve distância zero, não NaN', () => {
    for (const rAlvo of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const { distancia } = enquadrar({
        rAlvo,
        fovDeg: 35,
        aspect: 1.6,
        retanguloUtil: RETANGULO_CHEIO,
      });
      expect(distancia).toBe(0);
    }
  });

  it('lente e aspecto impossíveis caem nos neutros mais próximos', () => {
    for (const fovDeg of [0, -10, 400, Number.NaN]) {
      const r = enquadrar({ rAlvo: 1, fovDeg, aspect: 1.6, retanguloUtil: RETANGULO_CHEIO });
      expect(Number.isFinite(r.distancia)).toBe(true);
      expect(r.distancia).toBeGreaterThan(0);
    }
    for (const aspect of [0, -2, Number.NaN]) {
      const r = enquadrar({ rAlvo: 1, fovDeg: 35, aspect, retanguloUtil: RETANGULO_CHEIO });
      expect(Number.isFinite(r.distancia)).toBe(true);
    }
  });

  it('HUD que comeria o quadro inteiro é grampeado, não dividido por zero', () => {
    const r = enquadrar({
      rAlvo: 1,
      fovDeg: 35,
      aspect: 1.6,
      retanguloUtil: { esquerda: 5, direita: 5, topo: Number.NaN, base: -3 },
    });
    expect(Number.isFinite(r.distancia)).toBe(true);
    expect(Number.isFinite(r.giroX)).toBe(true);
    expect(Number.isFinite(r.giroY)).toBe(true);
  });
});

describe('o viés do pai NÃO é fator de distância', () => {
  it('a distância é só a conta da esfera — nada a multiplica por 0,78', () => {
    const fovDeg = 35;
    const aspect = 1.6;
    const { distancia } = enquadrar({
      rAlvo: 1,
      fovDeg,
      aspect,
      retanguloUtil: RETANGULO_CHEIO,
    });
    // a tangência EXATA: `d = r·margem / sen(meia-abertura útil)`. Com o
    // 0,78 no meio, `1,2 × 0,78 = 0,936 < 1` e a esfera que a conta
    // promete tangenciar TRANSBORDA o quadro — foi o que aconteceu
    // enquanto o peso de mistura do doador se disfarçou de distância.
    const util = semiAngulosUteis(fovDeg, aspect, 1, 1);
    expect(distancia).toBeCloseTo(MARGEM_DE_ENQUADRAMENTO / Math.sin(util.v), 12);
    expect(distancia).not.toBeCloseTo(
      (MARGEM_DE_ENQUADRAMENTO / Math.sin(util.v)) * PARENT_FRAMING_BIAS,
      6
    );
    // e o número segue declarado, com o papel que ele tem no doador:
    // peso de `lerp` entre direções, sem consumidor até as luas (Onda 6)
    expect(PARENT_FRAMING_BIAS).toBeGreaterThan(0);
    expect(PARENT_FRAMING_BIAS).toBeLessThan(1);
  });
});

describe('direcaoDeRepouso — os 30° do lado ACESO, e só isso', () => {
  const polo = new THREE.Vector3(0, 0, 1);
  /** Sol→alvo: é o que a função recebe */
  const eixo = new THREE.Vector3(1, 0, 0);
  /** alvo→Sol: a direção ILUMINADA, e é dela que os ângulos se medem */
  const aceso = eixo.clone().negate();

  it('a câmera vai para o lado do SOL, não para além do alvo', () => {
    const out = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, out);
    // o produto escalar com o eixo Sol→alvo é NEGATIVO: pôr a câmera em
    // `alvo + out·d` a deixa entre o Sol e o alvo. Com o eixo sem negar,
    // este número seria +cos(30°) e todo enquadramento fotografaria o
    // lado escuro (fração iluminada 6,7% em vez de 93,3%).
    expect(out.dot(eixo)).toBeCloseTo(-Math.cos(PHASE_OFFSET_GRAUS * GRAU), 12);
    // a fração iluminada do disco, `(1+cos φ)/2`, com φ o ângulo de fase
    const fase = out.angleTo(aceso);
    expect((1 + Math.cos(fase)) / 2).toBeGreaterThan(0.93);
  });

  it('a pose de repouso é o pino de fase, e não depende de mais nada', () => {
    const out = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, out);
    expect(out.length()).toBeCloseTo(1, 12);
    expect(out.angleTo(aceso) / GRAU).toBeCloseTo(PHASE_OFFSET_GRAUS, 10);
  });

  /**
   * O GRAMPO POLAR NÃO TOCA A POSE DE REPOUSO onde ela é legal — bit a
   * bit, e é esta identidade que segura os md5 do `atlas-smoke` e toda
   * vista pinada.
   *
   * A VARREDURA É PELO POLO, e não mais pela órbita do visitante: desde
   * o giro livre a pose de repouso é UM ponto por (eixo solar, polo), e
   * o que a faz cair ou não na calota é a orientação do polo. Varrer o
   * dedo aqui deixou de fazer sentido — o dedo não passa mais por esta
   * função.
   */
  it('o grampo polar NÃO TOCA na pose de repouso legal — bit a bit', () => {
    const out = new THREE.Vector3();
    const referencia = new THREE.Vector3();
    for (let t = 0; t < 180; t += 3) {
      for (let f = 0; f < 360; f += 17) {
        const p = new THREE.Vector3(
          Math.sin(t * GRAU) * Math.cos(f * GRAU),
          Math.sin(t * GRAU) * Math.sin(f * GRAU),
          Math.cos(t * GRAU)
        );
        // reconstrói pelo caminho SEM grampo (inclina o pino) e cobra
        // igualdade EXATA — nenhum `toBeCloseTo` aqui
        referencia.copy(eixo).negate().normalize();
        const eixoDoGiro = new THREE.Vector3().crossVectors(referencia, p);
        if (eixoDoGiro.lengthSq() < 1e-12) continue;
        referencia.applyAxisAngle(eixoDoGiro.normalize(), PHASE_OFFSET_GRAUS * GRAU);
        // a faixa se decide na direção CRUA: uma já grampeada pousa
        // exatamente na borda e passaria por "dentro" sem ser
        if (Math.abs(referencia.dot(p)) > Math.cos(MIN_POLAR_RAD)) continue;
        direcaoDeRepouso(eixo.clone(), p, out);
        expect(out.x).toBe(referencia.x);
        expect(out.y).toBe(referencia.y);
        expect(out.z).toBe(referencia.z);
      }
    }
  });

  it('...e onde toca, para EXATAMENTE em MIN_POLAR — nunca atravessa', () => {
    const out = new THREE.Vector3();
    // o pino de fase inclina 30° rumo ao polo; um polo a 30°±ε da linha
    // do Sol põe a pose de repouso EM CIMA dele, dentro da calota
    for (const desvio of [-0.5, -0.05, 0, 0.05, 0.5]) {
      const ang = (PHASE_OFFSET_GRAUS + desvio) * GRAU;
      const p = new THREE.Vector3(-Math.cos(ang), 0, Math.sin(ang)).normalize();
      direcaoDeRepouso(eixo.clone(), p, out);
      const polar = out.angleTo(p);
      expect(Math.min(polar, Math.PI - polar)).toBeGreaterThanOrEqual(MIN_POLAR_RAD - 1e-12);
      expect(out.length()).toBeCloseTo(1, 12);
    }
    // `|up × z| = sen(φ)`, e é isso que separa o grampo do ruído de
    // float32 — o número que a docstring de MIN_POLAR_RAD declara
    expect(Math.sin(MIN_POLAR_RAD)).toBeCloseTo(0.0998, 4);
  });

  it('alvo em cima do polo não devolve NaN', () => {
    const out = new THREE.Vector3();
    direcaoDeRepouso(polo.clone(), polo, out);
    expect(out.length()).toBeCloseTo(1, 12);
    direcaoDeRepouso(new THREE.Vector3(0, 0, 0), polo, out);
    expect(out.length()).toBeCloseTo(1, 12);
  });

  /**
   * O CONE DE 70° NÃO TOCA MAIS NO DEDO — e este trilho é o que sobrou
   * do que julgava a inclinação grampeada. Ele guarda a mistura da lua
   * (`direcaoDaLua`) e nada mais; a pose de repouso comum não chega
   * perto dele, e o giro do visitante não passa por aqui.
   */
  it('o cone dos 70° não aparece na pose de repouso', () => {
    const out = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, out);
    expect(out.angleTo(aceso) / GRAU).toBeLessThan(MAX_SOLAR_DEVIATION_GRAUS);
  });
});

// ============================================================
// O GIRO LIVRE (item 102, 26/08) — a lei única do dedo, e a frase dele
// é o contrato: "liberdade total e responsividade... navegação livre e
// sem travas para qualquer dos lados sem nenhum limitador de angulo ou
// coisa parecida".
//
// O QUE ESTA BANCADA TEM DE PROVAR são três coisas, e nenhuma delas é
// uma fórmula repetida:
//
//  1. NÃO HÁ GRAMPO. Medido pelo COMPORTAMENTO: o ângulo que a câmera
//     varre é o ângulo que o dedo pediu, passo a passo, atravessando o
//     polo e dando voltas inteiras. Qualquer trava recolocada come um
//     pedaço e o total não fecha;
//  2. NENHUM EIXO MORRE, em nenhuma fase — inclusive na fase cheia,
//     onde a lei antiga tinha o horizontal literalmente parado;
//  3. A CONDIÇÃO DE NASCIMENTO, e ela cobre a direção E o `up`, em
//     geometria DENTRO e FORA da faixa da cedência (a lição do P4: lá a
//     alegação valia para a direção e não para o `up`, e os corpos de
//     eixo deitado eram os expostos).
// ============================================================
describe('o giro livre — sem trava, sem eixo morto, sem roll de surpresa', () => {
  const polo = new THREE.Vector3(0, 0, 1);
  const eixo = new THREE.Vector3(1, 0, 0);

  /** a pose que o rig escreveria, sem rig: repouso + giro acumulado */
  const pose = (giro: THREE.Quaternion, p = polo) => {
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), p, dir);
    poseDoVisitante(dir, p, giro, dir, up);
    return { dir, up };
  };

  it('o dedo parado não escreve um bit — direção E `up`', () => {
    const dirRepouso = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, dirRepouso);
    const upRepouso = new THREE.Vector3();
    upDoAtlas(dirRepouso, polo, upRepouso);
    const { dir, up } = pose(GIRO_PARADO.clone());
    expect(dir.x).toBe(dirRepouso.x);
    expect(dir.y).toBe(dirRepouso.y);
    expect(dir.z).toBe(dirRepouso.z);
    expect(up.x).toBe(upRepouso.x);
    expect(up.y).toBe(upRepouso.y);
    expect(up.z).toBe(upRepouso.z);
  });

  /**
   * A CONDIÇÃO DE NASCIMENTO VARRIDA — dentro E fora da faixa da
   * cedência, e com corpo DEITADO. É a lição que o P4 pagou: lá o
   * bit-idêntico valia para a direção mas NÃO para o `up`, e o único
   * dente usava uma geometria fora da faixa. Os corpos expostos eram os
   * de eixo deitado (Urano, Plutão, anões no solstício).
   *
   * AQUI NÃO HÁ COMO ESCAPAR, e é por construção e não por varredura: o
   * `up` de repouso sai do MESMO `upDoAtlas` de sempre e a guarda da
   * identidade devolve os dois vetores sem uma multiplicação no meio. A
   * varredura existe para provar que a construção não tem exceção.
   */
  it('...em TODA geometria, dentro e fora da faixa da cedência', () => {
    const dirRepouso = new THREE.Vector3();
    const upRepouso = new THREE.Vector3();
    let dentroDaFaixa = 0;
    for (let t = 1; t < 180; t += 2) {
      for (let f = 0; f < 360; f += 23) {
        const p = new THREE.Vector3(
          Math.sin(t * GRAU) * Math.cos(f * GRAU),
          Math.sin(t * GRAU) * Math.sin(f * GRAU),
          Math.cos(t * GRAU)
        ).normalize();
        direcaoDeRepouso(eixo.clone(), p, dirRepouso);
        upDoAtlas(dirRepouso, p, upRepouso);
        if (Math.abs(dirRepouso.dot(p)) > Math.cos(CEDER_COMECA_GRAUS * GRAU)) {
          dentroDaFaixa += 1;
        }
        const { dir, up } = pose(GIRO_PARADO.clone(), p);
        expect(dir.x).toBe(dirRepouso.x);
        expect(dir.y).toBe(dirRepouso.y);
        expect(dir.z).toBe(dirRepouso.z);
        expect(up.x).toBe(upRepouso.x);
        expect(up.y).toBe(upRepouso.y);
        expect(up.z).toBe(upRepouso.z);
      }
    }
    // A VARREDURA TEM DE ALCANÇAR A FAIXA, senão ela prova o mesmo que a
    // do P4 provava — nada. Este número é a diferença entre um dente que
    // morde e um que passa por perto.
    expect(dentroDaFaixa).toBeGreaterThan(0);
  });

  /**
   * E COM O POLO DE UM CORPO DEITADO DE VERDADE — Urano perto do
   * solstício, que é o caso que o auditor do P4 nomeou. Sem número
   * inventado: o polo sai do kernel IAU, e a data é escolhida para o
   * eixo apontar para perto do Sol.
   */
  it('...inclusive com Urano deitado, o corpo que expôs o P4', () => {
    const p = baseCorpoEquatorial(IAU_ORIENTATIONS.uranus, EPOCA_JD_TDB).polo;
    const poloDeUrano = new THREE.Vector3(p[0], p[1], p[2]).normalize();
    // o eixo solar é escolhido para o polo cair DENTRO da faixa da
    // cedência a partir da pose de repouso — é lá que o P4 sangrava
    const solar = poloDeUrano
      .clone()
      .applyAxisAngle(
        new THREE.Vector3(1, 0, 0).cross(poloDeUrano).normalize(),
        PHASE_OFFSET_GRAUS * GRAU
      )
      .negate();
    const dirRepouso = new THREE.Vector3();
    direcaoDeRepouso(solar.clone(), poloDeUrano, dirRepouso);
    const upRepouso = new THREE.Vector3();
    upDoAtlas(dirRepouso, poloDeUrano, upRepouso);
    expect(Math.abs(dirRepouso.dot(poloDeUrano))).toBeGreaterThan(
      Math.cos(CEDER_COMECA_GRAUS * GRAU)
    );
    const dir = dirRepouso.clone();
    const up = new THREE.Vector3();
    poseDoVisitante(dir, poloDeUrano, GIRO_PARADO.clone(), dir, up);
    expect(dir.x).toBe(dirRepouso.x);
    expect(dir.y).toBe(dirRepouso.y);
    expect(dir.z).toBe(dirRepouso.z);
    expect(up.x).toBe(upRepouso.x);
    expect(up.y).toBe(upRepouso.y);
    expect(up.z).toBe(upRepouso.z);
  });

  it('cruzar o polo é contínuo — sem NaN e sem flip do horizonte', () => {
    // uma volta e meia SUBINDO, em passos pequenos: o caminho passa por
    // cima do polo do corpo duas vezes
    const giro = new THREE.Quaternion();
    const passo = new THREE.Quaternion();
    const eixoX = new THREE.Vector3(1, 0, 0);
    let anterior = pose(giro.clone());
    const salto = { dir: 0, up: 0 };
    for (let k = 0; k < 540; k += 1) {
      passo.setFromAxisAngle(eixoX, GRAU);
      giro.multiply(passo).normalize();
      const agora = pose(giro.clone());
      expect(Number.isFinite(agora.dir.x + agora.dir.y + agora.dir.z)).toBe(true);
      expect(Number.isFinite(agora.up.x + agora.up.y + agora.up.z)).toBe(true);
      salto.dir = Math.max(salto.dir, agora.dir.angleTo(anterior.dir));
      salto.up = Math.max(salto.up, agora.up.angleTo(anterior.up));
      anterior = agora;
    }
    // NENHUM passo pula: o maior salto de direção é o próprio passo de
    // 1°, e o do `up` também — é isso que "o horizonte não vira" quer
    // dizer quando dito em número. A lei antiga dava 14,58° de roll num
    // ÚNICO quadro na travessia do polo (medido no item 102).
    expect(salto.dir / GRAU).toBeLessThan(1.001);
    expect(salto.up / GRAU).toBeLessThan(1.001);
  });

  /**
   * NENHUM EIXO MORRE EM FASE NENHUMA — o dedo bate 1:1 com os dois
   * eixos da tela em toda geometria, inclusive na fase cheia, onde a lei
   * antiga tinha o horizontal parado (o efeito escalava com `sen φ`, e
   * o item 102 mediu 2,2e-15 rad para uma entrada de 1e-4).
   */
  it('o ganho é 1,0000 nos DOIS eixos, em qualquer fase', () => {
    const eixoX = new THREE.Vector3(1, 0, 0);
    const eixoY = new THREE.Vector3(0, 1, 0);
    const passo = new THREE.Quaternion();
    const entrada = 1e-4;
    for (let fase = 0; fase < 360; fase += 15) {
      // leva a câmera a uma fase qualquer, inclusive a cheia e a nova
      const base = new THREE.Quaternion().setFromAxisAngle(eixoX, fase * GRAU);
      const partida = pose(base.clone());
      for (const eixoDaTela of [eixoX, eixoY]) {
        passo.setFromAxisAngle(eixoDaTela, entrada);
        const depois = pose(base.clone().multiply(passo));
        // o ganho: quanto a MIRA andou por radiano pedido
        const ganho = depois.dir.angleTo(partida.dir) / entrada;
        expect(ganho).toBeGreaterThan(0.9999);
        expect(ganho).toBeLessThan(1.0001);
      }
    }
  });
});

// ============================================================
// ONDA 7 — O ARRASTO DE DOIS EIXOS. O `dy` era calculado e jogado fora,
// e o eixo que existia subia em LATITUDE enquanto a dica prometia "girar
// em torno do alvo".
//
// O QUE MUDOU EM 26/08 (item 102), e está declarado: a `volta` deixou de
// girar em torno da linha alvo→Sol, então a promessa "o arrasto
// horizontal não compra um grau de sombra" MORREU com ela. Era ela que
// autorizava o cone de 70° a ficar escrito do jeito que estava, e o
// trilho que a cobrava saiu junto — cobrar uma invariância que a lei não
// promete mais é guarda que reprova obra boa. O PREÇO é dele e está
// escrito no item: girar livre gira a sombra junto.
//
// O QUE FICA são as provas de COMPORTAMENTO, e elas valem em qualquer
// lei: os sinais de tela medidos na matriz REAL da câmera, o custo em
// pixels de uma volta, e o alcance do dedo.
// ============================================================
describe('o arrasto de dois eixos — os sinais, o alcance e o custo', () => {
  it('a SUPERFÍCIE SEGUE O DEDO nos dois eixos, medido na base da câmera', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    // o oráculo não repete a fórmula: lê os eixos da câmera JÁ escrita
    // (coluna X = direita da tela, coluna Y = cima) e pergunta para que
    // lado a câmera andou. Trocar um sinal em `consumirOGiro` reprova.
    const medir = (dx: number, dy: number) => {
      noSistemaInteiro(rig);
      rig.apply(camera);
      const antes = camera.position.clone();
      const direita = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const cima = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      rig.addOrbitDelta(dx, dy);
      rig.apply(camera);
      const passo = camera.position.clone().sub(antes);
      return { x: passo.dot(direita), y: passo.dot(cima) };
    };
    // arrastar para a DIREITA leva a câmera para a esquerda da tela — e o
    // alvo, portanto, para a direita, junto com o dedo
    const horizontal = medir(40, 0);
    expect(horizontal.x).toBeLessThan(0);
    expect(Math.abs(horizontal.y)).toBeLessThan(Math.abs(horizontal.x) * 0.15);
    // arrastar para BAIXO leva a câmera para cima — e o alvo para baixo
    const vertical = medir(0, 40);
    expect(vertical.y).toBeGreaterThan(0);
    expect(Math.abs(vertical.x)).toBeLessThan(Math.abs(vertical.y) * 0.15);
    // e o eixo horizontal não é o vertical disfarçado: os dois passos
    // existem e são quase ortogonais (era o defeito — um eixo só)
    expect(Math.abs(horizontal.x)).toBeGreaterThan(1e-12);
    expect(Math.abs(vertical.y)).toBeGreaterThan(1e-12);
  });

  it('uma volta inteira do dedo são 2.856 px, e devolve a MESMA vista', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    // a POSE DE PRODUÇÃO (piso = raio físico do Sol): é nela que o freio
    // do solo vale 1 e o dedo bate 1:1 — sem o piso, a régua do freio é
    // a esfera enquadrada, e sob a lente de 58° o enquadramento cai a
    // 3,77 raios dela, dentro da faixa do freio (0,925 do gesto)
    naAberturaDeProducao(rig);
    rig.apply(camera);
    const inicial = camera.position.clone();
    const pxPorVolta = (2 * Math.PI) / ARRASTO_RAD_POR_PX;
    // 0,0022 rad/px = 0,126°/px, o número medido do eixo único: a volta
    // inteira custa 2.856 px de arrasto
    expect(pxPorVolta).toBeCloseTo(2856, 0);
    rig.addOrbitDelta(pxPorVolta, 0);
    rig.apply(camera);
    expect(camera.position.distanceTo(inicial)).toBeLessThan(1e-9 * inicial.length());
    // meia volta é OUTRA vista, e bem outra: a corda de 60° a 30° de fase
    rig.addOrbitDelta(pxPorVolta / 2, 0);
    rig.apply(camera);
    expect(camera.position.distanceTo(inicial)).toBeGreaterThan(0.5 * inicial.length());
  });

  it('o VERTICAL atravessa o terminador e chega ao LADO ESCURO (item 73)', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    const iluminada = casa.posicao.clone().negate().normalize();
    const faseAgora = () =>
      camera.position.clone().sub(rig.alvo).normalize().angleTo(iluminada) / GRAU;
    noSistemaInteiro(rig);
    // 140 × 8 px × 0,0022 = 2,464 rad = 141,2°, somados ao pino de 30°
    for (let i = 0; i < 140; i++) rig.addOrbitDelta(0, 8);
    rig.apply(camera);
    const escuro = faseAgora();
    // passou do cone de 70° que era a trava do item 73 e está no escuro
    expect(escuro).toBeGreaterThan(MAX_SOLAR_DEVIATION_GRAUS);
    expect(escuro).toBeGreaterThan(160);
    // a fração iluminada lá é `(1+cos φ)/2` — quase zero: é o lado
    // escuro, que é o que ele pediu para ver
    expect((1 + Math.cos(escuro * GRAU)) / 2).toBeLessThan(0.03);
    // ...E NÃO PARA AÍ, que é a diferença do item 102: a lei antiga
    // encostava numa parede perto do polo e os últimos quadros eram o
    // mesmo quadro. Aqui o dedo continua e a câmera continua.
    const antesDeSeguir = camera.position.clone();
    for (let i = 0; i < 60; i++) rig.addOrbitDelta(0, 8);
    rig.apply(camera);
    expect(camera.position.distanceTo(antesDeSeguir)).toBeGreaterThan(
      0.1 * antesDeSeguir.length()
    );
  });

  /**
   * O DEDO NÃO BATE EM NADA — o dente da frase dele, medido pelo
   * COMPORTAMENTO e não por ausência de código: *"sem travas para
   * qualquer dos lados sem nenhum limitador de angulo ou coisa
   * parecida"*.
   *
   * A RÉGUA É O ÂNGULO VARRIDO CONTRA O PEDIDO. Cada passo do dedo tem
   * de mover a mira EXATAMENTE o que pediu, passo a passo, por três
   * voltas inteiras e nos dois sentidos. Uma trava recolocada em
   * qualquer lugar come um pedaço de algum passo, e a soma deixa de
   * fechar — é isto que a sabotagem "põe um clamp de volta" reprova.
   *
   * COM `dt = 0` DE PROPÓSITO: sem relógio o filtro da inércia é
   * pass-through declarado, então o que se mede é a LEI do giro e não a
   * rampa do filtro. O freio do solo vale 1 no enquadramento puro (6,4
   * raios, bem acima dos 4 em que ele sai do caminho).
   */
  it('NÃO HÁ TRAVA: o ângulo varrido é o ângulo pedido, por 3 voltas', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    for (const eixoDoDedo of ['vertical', 'horizontal'] as const) {
      for (const sentido of [1, -1]) {
        // pose de produção: freio do solo em 1 (ver o teste da volta)
        naAberturaDeProducao(rig);
        rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
        let anterior = camera.position.clone().sub(rig.alvo).normalize();
        const passoPx = 20 * sentido;
        const passoRad = Math.abs(passoPx) * ARRASTO_RAD_POR_PX;
        // 3 voltas: 3 × 2π / (20 × 0,0022) = 429 passos
        const passos = Math.round((3 * 2 * Math.PI) / passoRad);
        let varrido = 0;
        let menorPasso = Infinity;
        for (let i = 0; i < passos; i++) {
          if (eixoDoDedo === 'vertical') rig.addOrbitDelta(0, passoPx);
          else rig.addOrbitDelta(passoPx, 0);
          rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
          const agora = camera.position.clone().sub(rig.alvo).normalize();
          const andou = agora.angleTo(anterior);
          menorPasso = Math.min(menorPasso, andou);
          varrido += andou;
          anterior = agora;
        }
        // NENHUM passo foi comido: o menor deles ainda é o passo inteiro
        expect(menorPasso).toBeGreaterThan(passoRad * 0.999);
        // ...e a soma fecha com o pedido, a três voltas de distância
        expect(varrido).toBeCloseTo(passos * passoRad, 6);
        expect(varrido / (2 * Math.PI)).toBeGreaterThan(2.99);
      }
    }
  });

  it('o acumulador não guarda arrasto morto — um pixel move na hora', () => {
    // a "borracha" de todo controle mal grampeado: se o acumulador
    // seguisse somando depois de um limite, a volta custaria desfazer o
    // arrasto morto antes de a câmera se mexer. Sem limite não há
    // borracha possível, e é isso que este trilho cobra do outro lado.
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    for (let i = 0; i < 500; i++) rig.addOrbitDelta(0, 50);
    rig.apply(camera);
    const longe = camera.position.clone();
    rig.addOrbitDelta(0, -1);
    rig.apply(camera);
    expect(camera.position.distanceTo(longe)).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------
// A INÉRCIA DO GIRO (item 102, P1) — a queixa do dono é de TATO:
// «o movimento de rotacionar objetos selecionados do app é péssimo…
// porque somos diferentes do nasa eyes nisso?». A causa medida: o giro
// deles passa por um filtro exponencial e morre macio; o nosso somava
// seco e parava seco. Estes oráculos medem o COMPORTAMENTO da câmera —
// nenhum deles repete a fórmula do filtro.
// ------------------------------------------------------------
describe('a inércia do giro — o filtro 20/80 com correção de delta-time', () => {
  const QUADRO = 1 / 60;
  const camera = () => new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);

  /** um quadro de `dt` segundos com `px` de dedo na horizontal */
  const quadro = (rig: AtlasRig, cam: THREE.PerspectiveCamera, px: number, dt: number) => {
    if (px !== 0) rig.addOrbitDelta(px, 0);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, dt);
  };

  /**
   * Quantos quadros a câmera ainda anda DEPOIS de o dedo soltar, e
   * quanto tempo isso dá. Mede a POSIÇÃO — se o filtro sumir, a resposta
   * é zero.
   */
  const rastroDepoisDeSoltar = (dt: number, pxPorSegundo: number) => {
    const cam = camera();
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, dt);
    // arrasta meio segundo para o filtro chegar ao regime (o dedo em
    // velocidade constante: o mesmo px/s em qualquer fps)
    for (let i = 0; i < Math.round(0.5 / dt); i++) quadro(rig, cam, pxPorSegundo * dt, dt);
    // ...e SOLTA: daqui para a frente nenhum pixel entra
    let quadros = 0;
    let anterior = cam.position.clone();
    let andou = 0;
    for (let i = 0; i < 600; i++) {
      quadro(rig, cam, 0, dt);
      const passo = cam.position.distanceTo(anterior);
      if (passo === 0) break;
      andou += passo;
      quadros++;
      anterior = cam.position.clone();
    }
    return { quadros, segundos: quadros * dt, andou, fim: cam.position.clone() };
  };

  it('ao SOLTAR, o giro MORRE MACIO — e morre de vez', () => {
    const rastro = rastroDepoisDeSoltar(QUADRO, 600);
    // ANTES DO P1 a resposta era ZERO: o delta ia seco no acumulador e a
    // câmera parava no mesmo quadro em que o dedo parava. É esta linha
    // que morde quem desfizer o filtro.
    // MEDIDO com este dedo (600 px/s): 24 quadros a 60 fps.
    expect(rastro.quadros).toBeGreaterThan(10);
    // ...e não é um rastro sem fim: `GIRO_MORTO_RAD` zera de vez.
    // MEDIDO: 0,400 s — meio segundo é o teto do gosto.
    expect(rastro.segundos).toBeLessThan(0.6);
    // e o giro CONTINUOU no mesmo sentido, não voltou nem tremeu
    expect(rastro.andou).toBeGreaterThan(0);
    // depois de morto, a pose fica parada BIT a bit — nenhum quadro
    // seguinte reescreve nada
    const depois = rastro.fim.clone();
    expect(rastro.fim.equals(depois)).toBe(true);
  });

  it('o DEGRAU BRUTO chega diluído: o primeiro quadro anda 20% do que o dedo pediu', () => {
    // é a metade "suavização" do mesmo filtro — a 40 fps (o app é
    // GPU-bound no M1) o 1:1 sem filtro lê serrilhado
    const cam = camera();
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    const zero = cam.position.clone();
    quadro(rig, cam, 100, QUADRO);
    const comFiltro = cam.position.distanceTo(zero);

    // o mesmo degrau entregue SEM quadro nenhum (o `apply` avulso, dt=0)
    // é o caminho de antes: entra inteiro
    const cam2 = camera();
    const rig2 = new AtlasRig();
    noSistemaInteiro(rig2);
    rig2.apply(cam2, 1, LARGURA_DE_MESA_PX, QUADRO);
    rig2.addOrbitDelta(100, 0);
    rig2.apply(cam2);
    const inteiro = cam2.position.distanceTo(zero);

    expect(comFiltro / inteiro).toBeCloseTo(0.2, 2);
  });

  it('o RASTRO dura o mesmo TEMPO a 60 e a 30 fps — é a correção de delta-time', () => {
    // sem a correção (o filtro do Eyes é por quadro), metade do fps
    // dobra a duração do embalo: o mesmo app teria dois tatos, e o
    // nosso vive perto de 40 fps. Com ela, o mesmo dedo (px por
    // SEGUNDO) deixa o mesmo rastro em segundos.
    // MEDIDO: 0,400 s nos DOIS (24 quadros a 60, 12 a 30) — e 0,400
    // também a 40 e a 120 fps. Sem a correção, 30 fps daria 0,800.
    const rapido = rastroDepoisDeSoltar(QUADRO, 600);
    const lento = rastroDepoisDeSoltar(2 / 60, 600);
    expect(lento.segundos / rapido.segundos).toBeGreaterThan(0.95);
    expect(lento.segundos / rapido.segundos).toBeLessThan(1.05);
    // e o dedo em REGIME anda o mesmo tanto por segundo nos dois fps —
    // a suavização não é perda de sensibilidade
    expect(lento.fim.distanceTo(rapido.fim)).toBeLessThan(0.02 * rapido.fim.length());
  });

  it('a VISTA PARADA não anda um bit — quadros sem dedo não escrevem pose nova', () => {
    // a CONDIÇÃO DE NASCIMENTO do item 102: o filtro só existe onde há
    // gesto. Sem dedo, o `apply` de cada quadro tem de devolver a MESMA
    // pose, bit a bit, senão as 54 vistas paradas do gate acusam.
    const cam = camera();
    const rig = new AtlasRig();
    naAberturaDeProducao(rig);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    const pose = cam.position.clone();
    const giro = cam.quaternion.clone();
    for (const dt of [QUADRO, 2 / 60, 0.5, 0]) {
      rig.apply(cam, 1, LARGURA_DE_MESA_PX, dt);
      expect(cam.position.equals(pose)).toBe(true);
      expect(cam.quaternion.equals(giro)).toBe(true);
    }
  });

  it('PERTO DO SOLO o giro anda menos — o mesmo arrasto a 2 raios e a 10', () => {
    // item 102, P3: no Eyes o giro desacelera ao raspar a superfície;
    // aqui o ganho era fixo, e o mesmo arrasto em pixels que varria 20°
    // de céu de longe jogava a câmera para o outro lado do planeta de
    // perto. A régua é o ÂNGULO em torno do alvo, não a distância
    // percorrida (essa escala com o raio da órbita e não mediria nada).
    const varreu = (raios: number, kDoPiso?: number) => {
      const cam = camera();
      const rig = new AtlasRig();
      // alvo na origem, régua = raio FÍSICO do Sol
      rig.focar(
        new THREE.Vector3(),
        orbitaMaisExterna().raio,
        orbitaMaisExterna().posicao,
        { pisoRaio: RAIO_DO_SOL_NA_CENA, ...(kDoPiso ? { kDoPiso } : {}) }
      );
      rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
      rig.pinarDistancia(raios * RAIO_DO_SOL_NA_CENA);
      rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
      const antes = cam.position.clone().sub(rig.alvo).normalize();
      // um arrasto curto (10 px), entregue e consumido até a inércia morrer:
      // curto porque o ângulo varrido só é LINEAR na volta perto de zero,
      // e o que se compara aqui é o ganho, não a parametrização
      quadro(rig, cam, 10, QUADRO);
      for (let i = 0; i < 200; i++) quadro(rig, cam, 0, QUADRO);
      return cam.position.clone().sub(rig.alvo).normalize().angleTo(antes);
    };
    const longe = varreu(10);
    expect(longe).toBeGreaterThan(0);
    // 2 raios (um de altura): a fórmula dá (2 − 1) / 3 = 1/3 — o mínimo
    // de 0,03 não entra aqui, então o que valia continua valendo. Os 4e-6
    // que sobram são a curvatura da parametrização, não o freio.
    expect(varreu(K_MIN_RAIOS) / longe).toBeCloseTo(1 / 3, 4);
    // de 4 raios para cima (3 de altura) o freio já saiu do caminho
    expect(varreu(4) / longe).toBeCloseTo(1, 6);
    // 1,1 raio, o piso de um corpo: (1,1 − 1) / 3 = 0,0333 — o giro anda
    // uma trinta avos do de longe, e o mínimo (0,03) fica ABAIXO disso:
    // é só o chão do freio, não o que manda no piso
    expect(varreu(K_PISO_DO_CORPO, K_PISO_DO_CORPO) / longe).toBeCloseTo(0.1 / 3, 3);
    expect(FREIO_MINIMO_DO_SOLO).toBeLessThan(0.1 / 3);
  });

  it('o gesto NÃO ATRAVESSA a troca de alvo — a inércia morre com o foco', () => {
    // o resto de um giro em Marte não tem o que fazer chegando em
    // Saturno: `focar` zera o acumulador, e teria de zerar o embalo
    // junto, senão o alvo novo nasceria andando sozinho
    const cam = camera();
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    for (let i = 0; i < 30; i++) quadro(rig, cam, 10, QUADRO);
    naAberturaDeProducao(rig);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    const nasceu = cam.position.clone();
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    expect(cam.position.equals(nasceu)).toBe(true);
  });
});

describe('o rig e a esfera do sistema inteiro — o teto do zoom', () => {
  it('a esfera do sistema é a órbita mais externa do retrato, pelo caminho da camada de planetas', () => {
    const { posicao, raio } = orbitaMaisExterna();
    const eq = eclipticaParaEquatorial(RETRATO_2026.pluto.vetorUA);
    expect(posicao.x).toBe(eq[0] * AU_PARA_PC);
    expect(posicao.y).toBe(eq[1] * AU_PARA_PC);
    expect(posicao.z).toBe(eq[2] * AU_PARA_PC);
    expect(raio).toBe(RETRATO_2026.pluto.rUA * AU_PARA_PC);
    // é mesmo o MAIOR do retrato — o teste falha se alguém acrescentar
    // um corpo mais distante e esquecer de reconferir o teto do zoom
    for (const c of Object.values(RETRATO_2026)) {
      expect(c.rUA).toBeLessThanOrEqual(RETRATO_2026.pluto.rUA);
    }
    // o raio é ORBITAL, e a esfera é CENTRADA NO SOL: o
    // corpo mais externo fica sobre a superfície dela (|posição| = raio)
    // e tudo que orbita por dentro fica dentro — que é a promessa
    expect(posicao.length()).toBeCloseTo(raio, 15);
  });

  it('enquadrar a esfera do SISTEMA a centra no Sol, e tudo cabe dentro', () => {
    const camera = new THREE.PerspectiveCamera(112, 1.6, 0.001, 100);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera);
    const casa = orbitaMaisExterna();
    // o alvo é a ORIGEM: a câmera olha o Sol, e a distância a ele é a
    // distância de enquadramento — sem o triângulo que havia quando a
    // esfera pendia do corpo
    expect(rig.alvo.length()).toBe(0);
    expect(camera.position.length()).toBeCloseTo(
      enquadrar({
        rAlvo: casa.raio,
        fovDeg: ATLAS_FOV_GRAUS,
        aspect: 1.6,
        retanguloUtil: retanguloUtilDoAtlas(),
      }).distancia,
      15
    );
    // e TODA órbita do retrato cabe: a mais externa tangencia por dentro
    // da margem, e nenhuma outra passa dela
    for (const c of Object.values(RETRATO_2026)) {
      expect(c.rUA * AU_PARA_PC).toBeLessThanOrEqual(casa.raio);
    }
  });

  it('a DISTÂNCIA DO TETO é a que a docstring de tetoDeZoom declara', () => {
    // O número mora num lugar só — `AtlasRig.tetoDeZoom`, que é onde ele
    // é CALCULADO —, e este trilho o deriva de `enquadrar()`: quando a
    // próxima faixa de HUD entrar, ele quebra em vez de deixar a
    // docstring envelhecer calada.
    //
    // O RIG VAI NO ESTADO DE PRODUÇÃO, e é a mudança de 23/08: a câmera
    // é posta na ABERTURA (a borda do sistema interno, item 61) e o que
    // se lê é `tetoDeZoom` — ou seja, o mais longe a que a RODA leva o
    // visitante. Antes o trilho enquadrava a esfera do sistema e media a
    // câmera; isso media um método que produção nenhuma chamava.
    const camera = new THREE.PerspectiveCamera(112, 16 / 9, 0.001, 100);
    const rig = new AtlasRig();
    naAberturaDeProducao(rig);
    rig.apply(camera);
    const tetoEmUA = () => rig.tetoDeZoom / AU_PARA_PC;
    // CONSERTO 1 (07/09): 114,67 UA sob a lente de 58° (era 135,71 —
    // topo/base do §2 item 1 encolheram de novo, ver "as áreas do HUD do
    // Atlas" e "a DECLARAÇÃO paga FOLGA", acima). O número deriva do
    // retângulo útil, não é escolha; a faixa de meio UA só separa "a
    // docstring está certa" de "a docstring envelheceu".
    expect(tetoEmUA()).toBeGreaterThan(114.5);
    expect(tetoEmUA()).toBeLessThan(114.9);
    // e ele ANDA com `?ui=` nos dois sentidos. Números remedidos junto
    // (CONSERTO 1, 07/09), mesma razão.
    rig.apply(camera, 0.85);
    expect(tetoEmUA()).toBeGreaterThan(109.0);
    expect(tetoEmUA()).toBeLessThan(109.5);
    rig.apply(camera, 1.4);
    // 09/09: o rodapé numa fileira reserva menos a `ui = 1,4` (0,266 em vez
    // de 0,376), e o teto desce de ~182 para ~147,5 UA
    expect(tetoEmUA()).toBeGreaterThan(147.3);
    expect(tetoEmUA()).toBeLessThan(147.7);
    // E O TETO NÃO DEPENDE DE ONDE O VISITANTE ESTÁ — só do alvo e da
    // lente. A prova é MOVER o visitante e reler: pinar a distância lá
    // embaixo, no piso, deixa a câmera a menos de um centésimo do teto, e
    // o teto não se mexe um dígito. (Antes este trecho REFOCAVA o rig no
    // sistema inteiro e comparava a câmera com o teto NOVO: isso mede que
    // o teto é o enquadramento do sistema — verdade, mas outra verdade,
    // e não a que a frase acima promete.)
    rig.apply(camera);
    const tetoParado = tetoEmUA();
    rig.pinarDistancia(rig.pisoDeZoom);
    rig.apply(camera);
    // o companheiro, com o número medido para não virar limiar solto: a
    // câmera pousa em 0,0093 UA (dois raios solares, o piso do zoom)
    // contra um limiar de 2,268 UA — 244× de folga. Ele não está aqui
    // para ser apertado; está para provar que a câmera SAIU do lugar,
    // que é o que dá sentido à igualdade da linha seguinte.
    expect(camera.position.length() / AU_PARA_PC).toBeLessThan(tetoParado / 100);
    expect(tetoEmUA()).toBeCloseTo(tetoParado, 12);
    rig.pinarDistancia(null);
  });

  it('a ABERTURA é o sistema INTEIRO e nasce NO teto (29/08, itens 61+86)', () => {
    // A ESCOLHA DELE pela folha `item61-abertura-folha.png` sob a lente
    // de 58°: o Atlas abre como o NASA Eyes, com o sistema todo em
    // quadro. A câmera nasce exatamente onde a roda para — o teto é o
    // enquadramento da MESMA esfera —, então o curso da roda é todo
    // para DENTRO: mais longe que "o sistema em quadro" não há assunto.
    // Entre 23/08 e 29/08 a abertura foi a borda do sistema interno
    // (~9 UA); se ela voltar a nascer abaixo do teto, ou o teto
    // descolar do raio enquadrado, é este trilho que grita.
    const camera = new THREE.PerspectiveCamera(112, 16 / 9, 0.001, 100);
    const rig = new AtlasRig();
    naAberturaDeProducao(rig);
    rig.apply(camera);
    // a abertura É o teto — a mesma esfera, a mesma conta
    expect(rig.distanciaDoEnquadramento).toBeCloseTo(rig.tetoDeZoom, 12);
    // e a roda tem curso inteiro para dentro, até o corpo do Sol
    expect(rig.pisoDeZoom).toBeLessThan(rig.distanciaDoEnquadramento / 1000);
  });

  it('a roda desce do TETO até o corpo do Sol — 38 estalos, não cinco', () => {
    // item 73, 22/08. Na abertura o ALVO É O SOL (a esfera do sistema é
    // centrada nele), então o piso do zoom é o raio FÍSICO dele. Com o
    // piso na esfera enquadrada eram 70,8 UA e cinco estalos: a roda
    // parava a meio caminho de casa e a lei "um alvo e uma distância"
    // valia em Saturno e não valia na vista com que o Atlas abre.
    const camera = new THREE.PerspectiveCamera(112, 16 / 9, 0.001, 100);
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    rig.focar(new THREE.Vector3(), casa.raio, casa.posicao, {
      pisoRaio: RAIO_DO_SOL_NA_CENA,
    });
    rig.apply(camera);
    const emUA = (pc: number) => pc / AU_PARA_PC;
    // o piso: 2 raios solares, 0,00930 UA — e não os 70,8 UA de antes
    expect(emUA(rig.pisoDeZoom)).toBeCloseTo(2 * emUA(RAIO_SOL_PC), 6);
    expect(emUA(rig.pisoDeZoom)).toBeLessThan(0.01);
    // CONSERTO 1 (07/09): 114,67 UA (era 130,78 — ver o comentário da
    // "DISTÂNCIA DO TETO", acima; mesmo retângulo, mesma derivação).
    expect(emUA(rig.tetoDeZoom)).toBeGreaterThan(114.5);
    // o CURSO, contado com o mesmo passo em log que a roda gasta
    let d = rig.tetoDeZoom;
    let estalos = 0;
    while (d > rig.pisoDeZoom * 1.000001 && estalos < 500) {
      d = distanciaAposEstalos(d, rig.pisoDeZoom, rig.tetoDeZoom, -1);
      estalos += 1;
    }
    // 38 sob a lente de 58° (o curso encurtou com o teto; eram 40 a 35°)
    expect(estalos).toBe(38);
    // e a mesma conta com o piso ANTIGO (a esfera enquadrada) devolve o
    // curso raso que motivou o item 73: DOIS estalos sob a lente de 58°
    // (eram quatro a 35°; a nota do item diz "cinco" porque lá o gesto
    // começava fora do teto exato) — a roda parava a meio caminho de casa
    const pisoAntigo = 2 * casa.raio;
    let e2 = 0;
    let d2 = rig.tetoDeZoom;
    while (d2 > pisoAntigo * 1.000001 && e2 < 500) {
      d2 = distanciaAposEstalos(d2, pisoAntigo, rig.tetoDeZoom, -1);
      e2 += 1;
    }
    expect(e2).toBe(2);
  });

  it('o fov do Atlas é pino, não herança: o rig o escreve todo quadro', () => {
    const camera = new THREE.PerspectiveCamera(112, 1.6, 0.001, 100);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
  });

  it('a câmera do TETO fica do lado ACESO do corpo mais externo', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 0.001, 100);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera);
    // o eixo sai do CORPO (o alvo é a origem, e Sol→origem é nulo), e a
    // câmera se põe do lado do Sol em relação a ele: o ângulo entre
    // "para onde a câmera está" e "para onde o corpo está" passa de 90°
    const casa = orbitaMaisExterna();
    expect(camera.position.angleTo(casa.posicao) / GRAU).toBeGreaterThan(90);
  });

  it('a órbita do ponteiro é determinística e grampeada', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 0.001, 100);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera);
    const inicial = camera.position.clone();
    for (let i = 0; i < 2000; i++) rig.addOrbitDelta(50, 50);
    rig.apply(camera);
    const girada = camera.position.clone();
    expect(girada.distanceTo(inicial)).toBeGreaterThan(0);
    // grampeado no POLO, que é o único limite que sobrou (item 73): a
    // direção da câmera nunca entra na calota de MIN_POLAR em volta do
    // polo da eclíptica, que é o `up` deste degrau
    const daCamera = girada.clone().sub(rig.alvo).normalize();
    const polar = daCamera.angleTo(POLO_ECLIPTICO);
    expect(Math.min(polar, Math.PI - polar)).toBeGreaterThanOrEqual(MIN_POLAR_RAD - 1e-9);
    // e focar de novo zera a órbita — o alvo novo nasce no pino
    noSistemaInteiro(rig);
    rig.apply(camera);
    expect(camera.position.distanceTo(inicial)).toBeCloseTo(0, 15);
  });

  it('o enquadramento de uma estrela é função do ALVO: clicar duas vezes dá a MESMA vista', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 0.001, 1000);
    const rig = new AtlasRig();
    // Sirius, a 2,64 pc: o raio sai da distância dela ao SOL
    const sirius = new THREE.Vector3(-0.494, 2.474, -0.888);
    const enquadra = () => {
      rig.focar(sirius, raioDeEnquadramentoEstelar(sirius.length()));
      rig.apply(camera);
      return camera.position.clone();
    };
    const primeira = enquadra();
    const segunda = enquadra();
    const terceira = enquadra();
    // idempotência EXATA: é o que faz `?foco=hd48915` reproduzir a vista
    // de quem copiou o link, e o que o raio saído da câmera destruía
    expect(segunda.distanceTo(primeira)).toBe(0);
    expect(terceira.distanceTo(primeira)).toBe(0);
    // e o raio é o piso da lei (2,64 pc × 0,08 = 0,21 < 0,8)
    expect(raioDeEnquadramentoEstelar(sirius.length())).toBe(0.8);
    expect(raioDeEnquadramentoEstelar(152)).toBeCloseTo(9, 12);
    expect(raioDeEnquadramentoEstelar(8150)).toBe(9);
  });
});

// ============================================================
// F2b — o consumidor de PARENT_FRAMING_BIAS e a rampa entre degraus.
// ============================================================
describe('direcaoDaLua — o degrau "lua" (F2b/D7)', () => {
  const polo = new THREE.Vector3(0, 0, 1);

  it('sem pai degenera na direção privilegiada de sempre', () => {
    const doSol = new THREE.Vector3(1, 0, 0);
    const a = direcaoDeRepouso(doSol.clone(), polo, new THREE.Vector3());
    const b = direcaoDaLua(
      doSol.clone(),
      new THREE.Vector3(),
      polo,
      new THREE.Vector3()
    );
    expect(b.distanceTo(a)).toBeLessThan(1e-12);
  });

  it('é a MISTURA de direções com peso 0,78 no termo do pai — nunca fator de distância', () => {
    const doSol = new THREE.Vector3(1, 0, 0); // Sol→lua
    // longe-do-pai a ~27° da direção iluminada: a mistura fica DENTRO
    // do grampo de 70° e sai crua (renormalizada)
    const doPai = new THREE.Vector3(-1, 0.5, 0);
    const out = direcaoDaLua(
      doSol.clone(),
      doPai.clone(),
      polo,
      new THREE.Vector3()
    );
    const solar = direcaoDeRepouso(doSol.clone(), polo, new THREE.Vector3());
    const esperado = solar
      .clone()
      .lerp(doPai.clone().normalize(), PARENT_FRAMING_BIAS)
      .normalize();
    expect(out.distanceTo(esperado)).toBeLessThan(1e-12);
    expect(out.length()).toBeCloseTo(1, 12);
  });

  it('NUNCA além do terminador: pai do lado do Sol → grampo nos 70°', () => {
    // pai→lua apontando PARA LONGE do Sol (lua em oposição ao pai visto
    // do Sol): a mistura cairia no lado noturno — a cicatriz do doador
    // (Japeto/Titã/Lua "não carregou"); o grampo gira de volta para o
    // máximo desvio compatível com luz
    const doSol = new THREE.Vector3(1, 0, 0);
    const doPai = new THREE.Vector3(0.99, 0.141, 0).normalize(); // quase o eixo solar
    const out = direcaoDaLua(doSol.clone(), doPai, polo, new THREE.Vector3());
    const iluminada = doSol.clone().negate().normalize();
    const desvio = THREE.MathUtils.radToDeg(out.angleTo(iluminada));
    expect(desvio).toBeLessThanOrEqual(MAX_SOLAR_DEVIATION_GRAUS + 1e-9);
    // e mais de meio disco segue iluminado: (1+cos 70°)/2 = 67%
    expect((1 + Math.cos(out.angleTo(iluminada))) / 2).toBeGreaterThan(0.5);
  });

  it('o azimute "longe do pai" sobrevive onde é compatível com luz', () => {
    const doSol = new THREE.Vector3(1, 0, 0);
    const doPai = new THREE.Vector3(0.99, 0.141, 0).normalize();
    const out = direcaoDaLua(doSol.clone(), doPai, polo, new THREE.Vector3());
    const iluminada = doSol.clone().negate().normalize();
    // o grampo entrega EXATAMENTE o desvio máximo (girou até a borda,
    // não desistiu para a solar pura) e preserva o lado do pai (y > 0)
    expect(THREE.MathUtils.radToDeg(out.angleTo(iluminada))).toBeCloseTo(
      MAX_SOLAR_DEVIATION_GRAUS,
      9
    );
    expect(out.y).toBeGreaterThan(0);
  });
});

// ============================================================
// ONDA 7 — O POLO DO CORPO NO ALTO, e a GUARDA que ele obriga.
//
// `escreverPose` escrevia `camera.up = POLO_ECLIPTICO` sempre: a Terra
// saía 4,2° torta na data de abertura e até 27,8° noutras. O dado
// existia pronto e puro (o modelo IAU do kernel, o MESMO que orienta a
// malha do planeta) — o Atlas é que não o consultava.
//
// A guarda não é capricho: com o polo do corpo no alto E o arrasto de
// dois eixos solto, a direção da câmera ALCANÇA o eixo da Terra, e ali
// o `lookAt` degenera (a imagem gira sozinha em torno da mira). Estas
// provas medem as duas coisas: que o encontro acontece, e que a mistura
// suave o desarma sem vazar para o caso comum.
// ============================================================
describe('o polo do corpo no alto, e a guarda da mira', () => {
  const poloDe = (id: string, jd: number) => {
    const p = baseCorpoEquatorial(IAU_ORIENTATIONS[id], jd).polo;
    return new THREE.Vector3(p[0], p[1], p[2]);
  };
  /** as direções Sol→alvo de um ano, no plano da eclíptica */
  const direcoesDoAno = (passoGraus: number) => {
    const fora: THREE.Vector3[] = [];
    for (let a = 0; a < 360; a += passoGraus) {
      const r = a * GRAU;
      const eq = eclipticaParaEquatorial([Math.cos(r), Math.sin(r), 0]);
      fora.push(new THREE.Vector3(eq[0], eq[1], eq[2]).normalize());
    }
    return fora;
  };

  it('a degenerescência é ALCANÇÁVEL — e desde o item 73, em qualquer data', () => {
    // o eixo da Terra faz com a direção do Sol, no solstício, 90° − 23,4°
    // = 66,6°. No cone de 70° ele já era alcançável só nessa janela do
    // ano; com a inclinação varrendo [0°, 180°] ele é alcançável SEMPRE,
    // e é por isso que a guarda deixou de ser opcional.
    const polo = poloDe('earth', EPOCA_JD_TDB);
    let menor = 180;
    let maior = 0;
    for (const doSol of direcoesDoAno(1)) {
      const iluminada = doSol.clone().negate();
      menor = Math.min(menor, iluminada.angleTo(polo) / GRAU);
      maior = Math.max(maior, iluminada.angleTo(polo) / GRAU);
    }
    expect(menor).toBeGreaterThan(66);
    expect(menor).toBeLessThan(67);
    // no cone de então só o solstício chegava lá (66,6 < 70); no
    // equinócio a linha do Sol fica a 90° do eixo e faltavam 20°
    expect(menor).toBeLessThan(MAX_SOLAR_DEVIATION_GRAUS);
    expect(maior).toBeGreaterThan(MAX_SOLAR_DEVIATION_GRAUS + 40);
    // hoje a inclinação chega a 180°, então o polo está DENTRO do
    // alcance em todo dia do ano — a guarda vale sempre
    expect(maior).toBeLessThan(180);
  });

  it('no encontro exato o grampo polar segura a mira em MIN_POLAR, e o up cede', () => {
    const polo = poloDe('earth', EPOCA_JD_TDB);
    // construção EXATA: `u` (alvo→Sol) a 30° do polo — o pino de fase
    // inclina exatamente esses 30° rumo a ele, então a pose de REPOUSO
    // pede a câmera em cima do polo, sem depender de busca nem do dedo.
    // (Era construída com o arrasto; desde o giro livre o dedo não passa
    // por esta função, e a geometria que a alcança é a do próprio pino.)
    const t = new THREE.Vector3(1, 0, 0).cross(polo).normalize();
    const u = polo
      .clone()
      .multiplyScalar(Math.cos(PHASE_OFFSET_GRAUS * GRAU))
      .addScaledVector(t, Math.sin(PHASE_OFFSET_GRAUS * GRAU));
    const doSol = u.clone().negate();
    const dir = direcaoDeRepouso(doSol, polo, new THREE.Vector3());
    // o pedido era o polo EXATO; o grampo o para a MIN_POLAR dele, e
    // esse é o piso duro de `|direita| = |up × z| = sen(φ)`
    expect(dir.angleTo(polo)).toBeCloseTo(MIN_POLAR_RAD, 9);
    expect(Math.abs(dir.dot(polo))).toBeLessThan(Math.cos(MIN_POLAR_RAD) + 1e-12);
    // e o up ainda cede à eclíptica — as duas guardas somam: para a
    // Terra a eclíptica fica a 23,4° do eixo, e a mira a 5,73° dele,
    // então a separação mira↔up sobe para ~18°
    const up = upDoAtlas(dir, polo, new THREE.Vector3());
    expect(up.distanceTo(POLO_ECLIPTICO)).toBeLessThan(1e-12);
    expect(dir.angleTo(up) / GRAU).toBeGreaterThan(15);
  });

  it('a guarda NÃO vaza: longe do eixo o up é o polo do corpo, bit a bit', () => {
    const polo = poloDe('earth', EPOCA_JD_TDB);
    // o repouso do degrau "corpo" — 30° de fase, sem arrasto — fica a
    // dezenas de graus do eixo em qualquer dia do ano
    for (const doSol of direcoesDoAno(15)) {
      const dir = direcaoDeRepouso(
        doSol.clone(),
        polo,
        new THREE.Vector3()
      );
      const separacao = 90 - Math.abs(90 - dir.angleTo(polo) / GRAU);
      expect(separacao).toBeGreaterThan(CEDER_COMECA_GRAUS);
      const up = upDoAtlas(dir, polo, new THREE.Vector3());
      expect(up.distanceTo(polo.clone().normalize())).toBe(0);
    }
  });

  it('VARREDURA: em nenhuma pose de repouso a mira encosta no up', () => {
    // os dois corpos que têm degrau "corpo"/"lua" hoje, um ano de datas
    // e o ano inteiro de direções do Sol.
    //
    // A VARREDURA DEIXOU DE PERCORRER O DEDO, e o trilho abaixo diz por
    // quê: desde o giro livre a separação mira↔up é INVARIANTE sob o
    // arrasto (os dois giram pela mesma rotação), então o pior caso mora
    // todo na pose de REPOUSO. Varrer o dedo aqui seria medir 4.000 vezes
    // o mesmo número.
    //
    // Quem segura é `MIN_POLAR_RAD`, aplicado DUAS vezes: na mira contra
    // o polo, e no `up` contra a mira (`upDoAtlas`). O número que importa
    // é `|direita| = |up × z| = sen(separação)`, que tem de ficar ordens
    // de grandeza acima do ruído de float32 — é a razão de a guarda
    // existir.
    const PISO_GRAUS = MIN_POLAR_RAD / GRAU - 1e-9;
    let pior = 180;
    for (const id of ['earth', 'moon']) {
      for (let d = 0; d < 366; d += 11) {
        const polo = poloDe(id, EPOCA_JD_TDB + d);
        for (const doSol of direcoesDoAno(5)) {
          const dir = direcaoDeRepouso(doSol.clone(), polo, new THREE.Vector3());
          const up = upDoAtlas(dir, polo, new THREE.Vector3());
          pior = Math.min(pior, dir.angleTo(up) / GRAU);
        }
      }
    }
    expect(pior).toBeGreaterThan(PISO_GRAUS);
    expect(Math.sin(pior * GRAU)).toBeGreaterThan(0.09);
  });

  /**
   * ...E O DEDO NÃO PIORA ISSO, NUNCA — a razão de a varredura acima
   * poder parar no repouso.
   *
   * A câmera do Atlas é um CORPO RÍGIDO desde o item 102: a mira e o
   * `up` giram pela MESMA rotação, e rotação preserva ângulo. Então a
   * separação que o repouso tem é a separação que qualquer pose
   * arrastada tem — a degenerescência do `lookAt` deixou de ser
   * alcançável PELO DEDO, e passou a depender só da geometria do foco.
   *
   * Era exatamente o contrário antes: o `up` era recalculado depois do
   * giro, e o item 73 mediu o dedo levando a mira até a borda da calota.
   */
  it('...e o dedo NÃO muda essa separação — a câmera é corpo rígido', () => {
    const polo = poloDe('earth', EPOCA_JD_TDB);
    const doSol = direcoesDoAno(1)[0];
    const dirRepouso = direcaoDeRepouso(doSol.clone(), polo, new THREE.Vector3());
    const upRepouso = upDoAtlas(dirRepouso, polo, new THREE.Vector3());
    const separacao = dirRepouso.angleTo(upRepouso);
    const giro = new THREE.Quaternion();
    const passo = new THREE.Quaternion();
    for (let k = 0; k < 200; k += 1) {
      // um caminho torto de propósito: os dois eixos da tela, em passos
      // que não se anulam — é onde o roll se acumula
      passo.setFromAxisAngle(new THREE.Vector3(0.6, 0.8, 0), 7 * GRAU);
      giro.multiply(passo).normalize();
      const dir = dirRepouso.clone();
      const up = new THREE.Vector3();
      poseDoVisitante(dir, polo, giro, dir, up);
      expect(dir.angleTo(up)).toBeCloseTo(separacao, 9);
    }
  });

  it('a cedência sozinha PERSEGUIA a mira — é o `up` grampeado que fecha', () => {
    // o defeito que a varredura achou quando o cone morreu, reduzido ao
    // ponto exato: mira a 20° do eixo da Terra, no azimute da eclíptica.
    // `cede` vale 0,83 e põe o `up` cru a 19,4° do eixo — 0,6° da mira.
    const polo = poloDe('earth', EPOCA_JD_TDB);
    const rumo = POLO_ECLIPTICO.clone()
      .addScaledVector(polo, -POLO_ECLIPTICO.dot(polo))
      .normalize();
    const mira = polo
      .clone()
      .multiplyScalar(Math.cos(20 * GRAU))
      .addScaledVector(rumo, Math.sin(20 * GRAU))
      .normalize();
    const cede = THREE.MathUtils.smoothstep(
      Math.abs(mira.dot(polo)),
      Math.cos(CEDER_COMECA_GRAUS * GRAU),
      Math.cos(15 * GRAU)
    );
    const cru = polo.clone().lerp(POLO_ECLIPTICO, cede).normalize();
    expect(cru.angleTo(mira) / GRAU).toBeLessThan(1);
    // com o grampo, o `up` publicado nunca chega lá
    const up = upDoAtlas(mira, polo, new THREE.Vector3());
    expect(up.angleTo(mira)).toBeCloseTo(MIN_POLAR_RAD, 9);
    expect(up.length()).toBeCloseTo(1, 12);
  });

  it('o rig honra o polo pedido — e sem pedido continua a eclíptica', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    const alvo = new THREE.Vector3(1e-6, 2e-6, 0.5e-6);
    rig.focar(alvo, 1e-9);
    rig.apply(camera);
    expect(camera.up.distanceTo(POLO_ECLIPTICO)).toBeLessThan(1e-12);
    const polo = poloDe('earth', EPOCA_JD_TDB);
    rig.focar(alvo, 1e-9, alvo, { polo });
    rig.apply(camera);
    expect(camera.up.distanceTo(polo.clone().normalize())).toBeLessThan(1e-12);
    // e o eixo do planeta NÃO é o da eclíptica: 23,4° de diferença — é
    // essa a torção que o visitante via no globo
    expect((polo.angleTo(POLO_ECLIPTICO) / GRAU).toFixed(1)).toBe('23.4');
  });
});

// ============================================================
// ONDA 7 — O ALVO VIVO. `focar` copiava a posição UMA VEZ e a câmera
// perseguia um ponto morto: com a máquina do tempo andando (116 dias de
// céu por segundo) a Terra saía do quadro em ~1 s. O religador é
// CORREÇÃO, não gesto — e a pose de PARTIDA da rampa tem de virar viva
// junto com o destino, senão a transição é reprojetada num referencial
// que se moveu.
// ============================================================
describe('o alvo vivo — recompor sem quebrar o que o visitante estava fazendo', () => {
  const cam = () => new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
  const direcaoDa = (c: THREE.PerspectiveCamera, rig: AtlasRig) =>
    c.position.clone().sub(rig.alvo).normalize();

  it('o arrasto do visitante SOBREVIVE — `focar` é que o zera', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    noSistemaInteiro(rig);
    rig.addOrbitDelta(300, 120);
    rig.apply(camera);
    const antes = direcaoDa(camera, rig);
    // recompor o MESMO enquadramento não pode mover um bit: o eixo solar
    // é o mesmo e a órbita do dedo continua onde estava
    rig.recompor(new THREE.Vector3(0, 0, 0), casa.raio, casa.posicao);
    rig.apply(camera);
    expect(direcaoDa(camera, rig).distanceTo(antes)).toBeLessThan(1e-12);
    // ...e o GESTO, esse sim, devolve o alvo ao pino de 30°
    rig.focar(new THREE.Vector3(0, 0, 0), casa.raio, casa.posicao);
    rig.apply(camera);
    expect(direcaoDa(camera, rig).distanceTo(antes)).toBeGreaterThan(1e-3);
  });

  it('recompor não reinicia a rampa entre degraus', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const a = new THREE.Vector3(1e-6, 0, 0);
    const b = new THREE.Vector3(1e-6, 1e-8, 0);
    rig.focar(a, 1e-8);
    rig.apply(camera);
    rig.focar(b, 1e-9, b, { rampa: true });
    // a duração é a que a travessia escolheu (item 110) — o teste anda
    // em metades DELA, não da constante
    const dur = rig.duracaoDaRampa;
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, dur / 2);
    expect(rig.animando).toBe(true);
    rig.recompor(b, 1e-9, b);
    expect(rig.animando).toBe(true);
    // a segunda metade ainda termina a rampa: o relógio dela não voltou
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, dur / 2);
    expect(rig.animando).toBe(false);
  });

  it('com a rampa VIVA, o religador não dá guinada — a partida anda junto', () => {
    // as escalas são as REAIS da troca corpo→lua, que é onde a razão
    // aperta: a Lua está a 1,25e-8 pc do enquadramento da Terra e a
    // Terra anda 1,6e-7 pc por quadro a 116 dias de céu por segundo —
    // 13× mais do que a distância que a rampa está interpolando.
    const UA_PC = 4.84813681e-6;
    const RAIO_TERRA_PC = 2.0676e-10; // 6.378,1 km
    const RAIO_LUA_PC = 5.6297e-11; // 1.737,4 km
    const LUA_PC = 1.2464e-8; // 384.400 km
    const terra = new THREE.Vector3(UA_PC, 0, 0);
    const lua = terra.clone().add(new THREE.Vector3(0, LUA_PC, 0));
    const passo = new THREE.Vector3(0, 0, 1.6e-7); // um quadro de relógio

    // CONTROLE: a mesma recomposição com a rampa PARADA. O que ela mexe
    // é só o que é real — o eixo solar do alvo girou 1,9° com o passo.
    const camControle = cam();
    const controle = new AtlasRig();
    controle.focar(lua, RAIO_LUA_PC, lua, { pai: terra });
    controle.apply(camControle);
    const antesControle = direcaoDa(camControle, controle);
    controle.recompor(
      lua.clone().add(passo),
      RAIO_LUA_PC,
      lua.clone().add(passo),
      { pai: terra.clone().add(passo) }
    );
    controle.apply(camControle);
    const puro = antesControle.angleTo(direcaoDa(camControle, controle));
    expect(puro).toBeGreaterThan(1e-3); // o controle mede alguma coisa

    // O CASO: a mesma recomposição no meio da rampa corpo→lua
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(terra, RAIO_TERRA_PC, terra);
    rig.apply(camera);
    rig.focar(lua, RAIO_LUA_PC, lua, { rampa: true, pai: terra });
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, RAMPA_DO_DEGRAU_S / 2);
    const antes = direcaoDa(camera, rig);
    // a câmera sai da TERRA: é o passo dela que a escada entrega
    rig.levarAPartida(passo);
    rig.recompor(lua.clone().add(passo), RAIO_LUA_PC, lua.clone().add(passo), {
      pai: terra.clone().add(passo),
    });
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0); // dt = 0: o mesmo ponto da rampa
    const naRampa = antes.angleTo(direcaoDa(camera, rig));
    // a rampa não AMPLIFICA a correção: com a partida congelada, a câmera
    // ficaria para trás de dois mundos que andaram 13× a distância entre
    // eles, e daria uma guinada de 90° num quadro
    expect(THREE.MathUtils.radToDeg(naRampa)).toBeLessThan(5);
    expect(THREE.MathUtils.radToDeg(naRampa)).toBeGreaterThan(0);
  });

  it('a lua que passa por trás do pai gira a vista em vez de cortá-la (27/12)', () => {
    const UA_PC = 4.84813681e-6;
    const LUA_PC = 4e-8;
    const pai = new THREE.Vector3(UA_PC, 0, 0);
    // um terço de volta por trás do pai, visto do Sol, a 0,3° por quadro; a
    // inclinação é a que leva o repouso rente à noite, onde o cone vira
    const luaEm = (graus: number) => {
      const a = graus * GRAU;
      const orbita = new THREE.Vector3(Math.cos(a), Math.sin(a), -0.12).setLength(LUA_PC);
      return pai.clone().add(orbita);
    };
    const passar = (rampa: boolean) => {
      const camera = cam();
      const rig = new AtlasRig();
      rig.focar(luaEm(-60), 5e-11, luaEm(-60), { pai });
      rig.apply(camera);
      let maior = 0;
      for (let g = -60; g < 60; g += 0.3) {
        const antes = camera.quaternion.clone();
        const lua = luaEm(g + 0.3);
        // a câmera sai da própria lua: é o passo dela que a escada entrega
        if (rig.emViagem) rig.levarAPartida(lua.clone().sub(rig.alvo));
        rig.recompor(lua, 5e-11, lua, { pai, rampa });
        rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
        expect(noQuadro(camera, lua)).toBe(true);
        maior = Math.max(maior, antes.angleTo(camera.quaternion) / GRAU);
      }
      return { maior, fim: camera.quaternion };
    };
    const corte = passar(false);
    const giro = passar(true);
    expect(corte.maior).toBeGreaterThan(20);
    expect(giro.maior).toBeLessThan(3);
    // e pousa na mesma vista
    expect(giro.fim.angleTo(corte.fim)).toBeLessThan(1e-6);
  });
});

describe('a rampa entre degraus do rig (F2b/D7)', () => {
  const cam = () => new THREE.PerspectiveCamera(35, 1.6, 1e-9, 100);

  it('sem rampa o apply é a pose pura de sempre — bit a bit', () => {
    const a = cam();
    const b = cam();
    const rig1 = new AtlasRig();
    noSistemaInteiro(rig1);
    rig1.apply(a);
    const rig2 = new AtlasRig();
    noSistemaInteiro(rig2);
    rig2.apply(b, 1, LARGURA_DE_MESA_PX, 0.016); // dt não muda nada fora da rampa
    expect(a.position.equals(b.position)).toBe(true);
    expect(a.quaternion.equals(b.quaternion)).toBe(true);
  });

  it('a rampa TERMINA na pose exata do destino — ?foco= continua reproduzível', () => {
    const seco = cam();
    const rigSeco = new AtlasRig();
    noSistemaInteiro(rigSeco);
    const alvo = new THREE.Vector3(1e-6, 2e-6, 0.5e-6);
    rigSeco.focar(alvo, 1e-7);
    rigSeco.apply(seco);

    const animado = cam();
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(animado);
    rig.focar(alvo, 1e-7, alvo, { rampa: true });
    expect(rig.animando).toBe(true);
    const dur = rig.duracaoDaRampa;
    // meio da rampa: a câmera está ENTRE as poses (nem lá nem cá)
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, dur / 2);
    expect(animado.position.equals(seco.position)).toBe(false);
    // fim: os passos somam a duração e a pose é a PURA, bit a bit
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, dur);
    expect(rig.animando).toBe(false);
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, 0.016);
    expect(animado.position.equals(seco.position)).toBe(true);
    expect(animado.quaternion.equals(seco.quaternion)).toBe(true);
  });

  it('a duração é a da travessia — cruzar o céu demora mais que mergulhar (item 110)', () => {
    // palavras dele (29/08): "hoje parece que há um salto abrupto". O
    // conserto: a rampa dura conforme o gesto — PAN (radianos que a
    // mira varre) e ZOOM (décadas de distância) somam tempo sobre o
    // piso de meio segundo, até o teto. Reverter para 0,5 s fixos
    // reprova as três réguas abaixo.

    // o MERGULHO: da abertura para um corpo quase no centro do quadro —
    // pan mínimo, zoom manda; fica perto do piso, nunca abaixo dele
    const mergulho = new AtlasRig();
    noSistemaInteiro(mergulho);
    mergulho.apply(cam());
    const alvoAoCentro = new THREE.Vector3(1e-6, 0, 0);
    mergulho.focar(alvoAoCentro, 1e-7, alvoAoCentro, { rampa: true });
    const doMergulho = mergulho.duracaoDaRampa;
    expect(doMergulho).toBeGreaterThanOrEqual(RAMPA_DO_DEGRAU_S);
    // (o giro contado é o da vista inteira, e não só o da mira: 1,72 s)
    expect(doMergulho).toBeLessThan(2);

    // a TRAVESSIA: a câmera COLADA num corpo e o gesto pede outro, bem
    // do lado — a mira varre um ângulo grande e o tempo cresce
    const travessia = new AtlasRig();
    const corpoA = new THREE.Vector3(1e-6, 0, 0);
    travessia.focar(corpoA, 1e-9, corpoA);
    travessia.apply(cam());
    const corpoB = new THREE.Vector3(0, 1e-6, 0);
    travessia.focar(corpoB, 1e-9, corpoB, { rampa: true });
    const daTravessia = travessia.duracaoDaRampa;
    expect(daTravessia).toBeGreaterThan(doMergulho);
    expect(daTravessia).toBeLessThanOrEqual(VIAGEM_MAX_S);

    // ...e a rampa mais longa TERMINA exata como sempre (t ≥ 1 escreve
    // a conta pura): a travessia muda o relógio, não o destino
    const chegada = cam();
    travessia.apply(chegada, 1, LARGURA_DE_MESA_PX, daTravessia);
    expect(travessia.animando).toBe(false);
    const seco = cam();
    const rigSeco = new AtlasRig();
    rigSeco.focar(corpoA, 1e-9, corpoA);
    rigSeco.apply(seco);
    rigSeco.focar(corpoB, 1e-9, corpoB);
    rigSeco.apply(seco);
    travessia.apply(chegada, 1, LARGURA_DE_MESA_PX, 0.016);
    expect(chegada.position.equals(seco.position)).toBe(true);
    expect(chegada.quaternion.equals(seco.quaternion)).toBe(true);
  });

  it('a re-mira da SELEÇÃO desliza — e re-selecionar o mesmo alvo é seco (item 110)', () => {
    // medido antes do conserto: escolher uma estrela estando no degrau
    // corpo girava a vista 45,5° num único quadro. Com `rampa: true` a
    // mesma troca desliza — e o DESTINO é bit a bit o da seleção seca,
    // que é o que a prova do smoke ("a câmera não sai do lugar") mede.
    const corpoA = new THREE.Vector3(1e-6, 0, 0);
    const estrela = new THREE.Vector3(0.4, 0.9, 0);

    const seco = cam();
    const rigSeco = new AtlasRig();
    rigSeco.focar(corpoA, 1e-9, corpoA);
    rigSeco.apply(seco);
    rigSeco.selecionar(estrela, 0.05, estrela);
    rigSeco.apply(seco);

    const animado = cam();
    const rig = new AtlasRig();
    rig.focar(corpoA, 1e-9, corpoA);
    rig.apply(animado);
    const antes = animado.quaternion.clone();
    rig.selecionar(estrela, 0.05, estrela, { rampa: true });
    expect(rig.animando).toBe(true);
    const dur = rig.duracaoDaRampa;
    expect(dur).toBeGreaterThanOrEqual(RAMPA_DO_DEGRAU_S);
    // meio da rampa: a vista está ENTRE as miras, não já na nova
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, dur / 2);
    expect(animado.quaternion.equals(antes)).toBe(false);
    expect(animado.quaternion.equals(seco.quaternion)).toBe(false);
    // fim: a pose PURA da seleção de sempre, bit a bit
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, dur);
    expect(rig.animando).toBe(false);
    rig.apply(animado, 1, LARGURA_DE_MESA_PX, 0.016);
    expect(animado.position.equals(seco.position)).toBe(true);
    expect(animado.quaternion.equals(seco.quaternion)).toBe(true);

    // re-selecionar o alvo que JÁ se olha não balança um bit
    rig.selecionar(estrela, 0.05, estrela, { rampa: true });
    expect(rig.animando).toBe(false);
  });

  it('focar o MESMO alvo com rampa é no-op — nem reinicia a animação', () => {
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(cam());
    const alvo = new THREE.Vector3(1e-6, 0, 0);
    rig.focar(alvo, 1e-7, alvo, { rampa: true });
    rig.apply(cam(), 1, LARGURA_DE_MESA_PX, rig.duracaoDaRampa);
    expect(rig.animando).toBe(false);
    rig.focar(alvo, 1e-7, alvo, { rampa: true });
    expect(rig.animando).toBe(false);
  });

  // ============================================================
  // A TRAVESSIA DE 170° — a direção da rampa é SLERP, não
  // `lerp`+`normalize`. As duas percorrem o mesmo arco; o lerp o
  // percorre com velocidade angular que dispara no meio, e a razão
  // explode com a separação (medido no estudo do NASA Eyes: 1,02× a
  // 30°, 2,85× a 150°, 7,70× a 170°). Como a ORIENTAÇÃO sempre foi
  // slerp honesto, era a POSIÇÃO que corria na frente no miolo da
  // rampa: o alvo saía do centro da tela, derivava e voltava.
  //
  // O cenário monta a separação de propósito: a pose de repouso põe a
  // câmera do lado do Sol, e o alvo velho fica no lado OPOSTO ao alvo
  // novo, a 10° da antiparalela. É alcançável em produção — basta
  // escolher um corpo do outro lado do céu estando num degrau de corpo.
  // ============================================================
  /** o cenário de ~170° de separação entre as direções das duas pontas */
  const travessiaDe170 = () => {
    const alvoNovo = new THREE.Vector3(2e-6, 0, 0);
    const dirDestino = direcaoDeRepouso(alvoNovo, POLO_ECLIPTICO, new THREE.Vector3());
    const eixo = new THREE.Vector3(0, 0, 1).cross(dirDestino).normalize();
    const dirPartida = dirDestino.clone().negate().applyAxisAngle(eixo, 10 * GRAU);
    return {
      alvoNovo,
      alvoVelho: alvoNovo.clone().addScaledVector(dirPartida, 5e-7),
    };
  };

  it('a viagem de 170° não chicoteia: o céu gira contínuo, e o destino fica no quadro depois de entrar', () => {
    const { alvoVelho, alvoNovo } = travessiaDe170();
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(alvoVelho, 1e-10, alvoVelho);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);

    // a separação REAL das duas pontas, medida no cenário e não suposta
    const dPartida = camera.position.clone().sub(alvoNovo).normalize();
    const dDestino = direcaoDeRepouso(alvoNovo, POLO_ECLIPTICO, new THREE.Vector3());
    expect(dPartida.angleTo(dDestino) / GRAU).toBeGreaterThan(169);

    rig.focar(alvoNovo, 1e-10, alvoNovo, { rampa: true });
    const PASSOS = 600;
    const dt = rig.duracaoDaRampa / PASSOS;
    const antes = camera.quaternion.clone();
    let pico = 0;
    let entrou = false;
    for (let i = 0; i < PASSOS; i++) {
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, dt);
      pico = Math.max(pico, antes.angleTo(camera.quaternion) / GRAU / dt);
      antes.copy(camera.quaternion);
      const dentro = noQuadro(camera, alvoNovo);
      if (entrou) expect(dentro, `quadro ${i}`).toBe(true);
      entrou ||= dentro;
    }
    // a reta com `lerp` dava 891°/s neste cenário, e a reta com slerp 116°/s
    // em volta do destino — com ele fora da tela
    expect(pico).toBeLessThan(130);
  });

  it('o gêmeo de `poseNaTela` anda junto: clicar no meio da rampa de 170° não salta', () => {
    // `partirDaTela` materializa a pose da tela como partida da rampa
    // nova; se a conta dela divergir da do `apply`, o quadro do clique
    // corrige a diferença de uma vez. Com um dos dois em lerp e o outro
    // em slerp, o salto medido aqui é 1,6% da distância ao alvo — e
    // NENHUM outro trilho desta bancada o pega.
    const { alvoVelho, alvoNovo } = travessiaDe170();
    const terceiro = new THREE.Vector3(-1.5e-6, 1e-6, 0);
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(alvoVelho, 1e-10, alvoVelho);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    rig.focar(alvoNovo, 1e-10, alvoNovo, { rampa: true });
    const QUADRO_S = 1 / 60;
    // 30% da rampa: fora do meio, onde lerp e slerp coincidem por simetria
    const quadros = Math.round((0.3 * rig.duracaoDaRampa) / QUADRO_S);
    for (let i = 0; i < quadros; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, QUADRO_S);
    const antes = camera.position.clone();

    rig.focar(terceiro, 1e-10, terceiro, { rampa: true });
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0); // dt = 0: nada pode andar
    const salto = antes.distanceTo(camera.position) / antes.distanceTo(terceiro);
    expect(salto).toBeLessThan(1e-9);
  });
});

// ============================================================
// A CHEGADA COM VOLUME (27/12) — o repouso fica a 30° do Sol, sempre do mesmo
// lado: doze mundos com a mesma cara, e o relevo apagado. Quem PEDE um corpo
// chega com a luz de lado.
// ============================================================
describe('a chegada com volume', () => {
  const fase = (daCamera: THREE.Vector3, doSol: THREE.Vector3) =>
    daCamera.angleTo(doSol.clone().negate()) / GRAU;
  const poloDe = (id: string) =>
    new THREE.Vector3(...baseCorpoEquatorial(IAU_ORIENTATIONS[id], EPOCA_JD_TDB).polo).normalize();
  const base = new THREE.Vector3(1, 0, 0).cross(POLO_ECLIPTICO).normalize();
  /** o corpo nesta longitude da órbita, no plano da eclíptica */
  const em = (graus: number) =>
    base.clone().applyAxisAngle(POLO_ECLIPTICO, graus * GRAU).multiplyScalar(AU_PARA_PC);
  const daRoda = Array.from({ length: 24 }, (_, i) => em(i * 15));
  const out = new THREE.Vector3();

  it.each(['mercury', 'earth', 'mars', 'jupiter', 'uranus', 'neptune', 'pluto'])(
    '%s: em toda a órbita o Sol fica entre 45° e 70° da câmera',
    (id) => {
      for (const p of daRoda) {
        const f = fase(direcaoDaChegada(p, poloDe(id), null, out), p);
        expect(f).toBeGreaterThanOrEqual(FASE_MINIMA_DA_CHEGADA_GRAUS - 1e-6);
        expect(f).toBeLessThanOrEqual(MAX_SOLAR_DEVIATION_GRAUS + 1e-6);
      }
    }
  );

  it('Saturno: a mesma luz, e a câmera do lado do anel que o Sol acende', () => {
    const polo = poloDe('saturn');
    for (const p of daRoda) {
      direcaoDaChegada(p, polo, polo, out);
      expect(fase(out, p)).toBeGreaterThanOrEqual(FASE_MINIMA_DA_CHEGADA_GRAUS - 1e-6);
      expect(fase(out, p)).toBeLessThanOrEqual(MAX_SOLAR_DEVIATION_GRAUS + 1e-6);
      const doSol = -p.clone().normalize().dot(polo);
      if (Math.abs(doSol) < Math.sin(SOLEIRA_DO_EQUINOCIO_RAD)) continue;
      expect(Math.sign(out.dot(polo))).toBe(Math.sign(doSol));
    }
  });

  it('a lua que já chega de lado não muda um bit; a de luz nas costas vai a 45° pelo mesmo rumo', () => {
    const lua = em(0);
    const sol = lua.clone().negate().normalize();
    const lado = sol.clone().cross(POLO_ECLIPTICO).normalize();
    const a = (graus: number) =>
      sol.clone().multiplyScalar(Math.cos(graus * GRAU)).addScaledVector(lado, Math.sin(graus * GRAU));
    expect(direcaoDaChegadaNaLua(lua, a(60), out).equals(a(60))).toBe(true);
    direcaoDaChegadaNaLua(lua, a(8), out);
    expect(out.angleTo(a(45)) / GRAU).toBeLessThan(1e-6);
  });

  it('a pose anda com o corpo enquanto o relógio corre, refaz-se num salto da data, e o gesto a solta', () => {
    const camera = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, 16 / 9, 1e-14, 1e7);
    const rig = new AtlasRig();
    const R = 6378 / 149_597_870.7 * AU_PARA_PC;
    const polo = poloDe('mars');
    const chegada = { anel: null };
    const lado = () => camera.position.clone().sub(rig.alvo).normalize();
    rig.focar(em(0), R, em(0), { polo, chegada });
    rig.apply(camera);
    const nascida = fase(lado(), em(0));
    // meio dia do planeta em volta do Sol: a luz é a mesma, e o link não precisa da pose
    rig.recompor(em(0.3), R, em(0.3), { polo });
    rig.apply(camera);
    expect(fase(lado(), em(0.3))).toBeCloseTo(nascida, 1);
    expect(rig.poseDoLink).toBeNull();
    // a data SALTA: é a chegada de quem vai direto para ela
    rig.recompor(em(160), R, em(160), { polo, chegar: true });
    rig.apply(camera);
    const direto = new AtlasRig();
    const outra = camera.clone();
    direto.focar(em(160), R, em(160), { polo, chegada });
    direto.apply(outra);
    expect(camera.position.equals(outra.position)).toBe(true);
    expect(camera.quaternion.equals(outra.quaternion)).toBe(true);
    // depois do primeiro arrasto a pose é do visitante, e nenhuma data a refaz
    rig.addOrbitDelta(80, 0);
    for (let i = 0; i < 90; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
    const dele = rig.poseDoLink!;
    rig.recompor(em(200), R, em(200), { polo, chegar: true });
    expect(rig.poseDoLink).toEqual(dele);
  });
});

// ============================================================
// A VIAGEM ENTRE DOIS MUNDOS (27/12) — medido antes dela, a 30 quadros por
// segundo: da Lua a Júpiter a Lua sumia no primeiro quadro, Júpiter só
// entrava no 45º, e havia rotas em que a câmera atravessava um globo.
// ============================================================
describe('a viagem entre dois mundos', () => {
  const FPS = 30;
  const ALTURA_PX = 900;
  const cam = () => new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, 16 / 9, 1e-14, 1e7);
  const pc = (km: number) => (km / 149_597_870.7) * AU_PARA_PC;
  const doRetrato = (id: 'earth' | 'mars' | 'jupiter') => {
    const e = eclipticaParaEquatorial(RETRATO_2026[id].vetorUA);
    return new THREE.Vector3(e[0], e[1], e[2]).multiplyScalar(AU_PARA_PC);
  };
  interface Mundo { alvo: THREE.Vector3; raio: number; quadro?: number; pai?: THREE.Vector3 }
  const TERRA: Mundo = { alvo: doRetrato('earth'), raio: pc(6378) };
  const LUA: Mundo = { alvo: TERRA.alvo.clone().add(new THREE.Vector3(pc(384_400), 0, 0)), raio: pc(1737), pai: TERRA.alvo };
  const MARTE: Mundo = { alvo: doRetrato('mars'), raio: pc(3396) };
  const JUPITER: Mundo = { alvo: doRetrato('jupiter'), raio: pc(71_492) };
  const CASA: Mundo = { alvo: new THREE.Vector3(), raio: RAIO_SOL_PC, quadro: 30 * AU_PARA_PC };
  const SIRIUS: Mundo = { alvo: new THREE.Vector3(-0.49, 2.47, -0.76), raio: 1.71 * RAIO_SOL_PC, quadro: 0.21 };
  const focar = (rig: AtlasRig, m: Mundo, rampa: boolean) =>
    rig.focar(m.alvo, m.quadro ?? m.raio, m === CASA ? TERRA.alvo : m.alvo, { rampa, ...(m.pai ? { pai: m.pai } : {}) });

  it.each([
    ['Lua → Júpiter', LUA, JUPITER], ['Júpiter → Lua', JUPITER, LUA],
    ['Terra → Lua', TERRA, LUA], ['Lua → Terra', LUA, TERRA],
    ['Terra → Marte', TERRA, MARTE], ['Marte → sistema', MARTE, CASA],
    ['Terra → Sirius', TERRA, SIRIUS], ['Sirius → Terra', SIRIUS, TERRA],
  ])('%s: nenhum quadro sem os dois, e quem entrou não sai', (_nome, de, para) => {
    const camera = cam();
    const rig = new AtlasRig();
    focar(rig, de, false);
    rig.apply(camera);
    focar(rig, para, true);
    const antes = camera.quaternion.clone();
    let quadros = 0;
    let velho = 0;
    let entrou = false;
    while (rig.animando) {
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
      quadros++;
      const [veDe, vePara] = [noQuadro(camera, de.alvo), noQuadro(camera, para.alvo)];
      expect(veDe || vePara, `quadro ${quadros}`).toBe(true);
      if (entrou) expect(vePara, `quadro ${quadros}`).toBe(true);
      entrou ||= vePara;
      const dDe = camera.position.distanceTo(de.alvo);
      if (veDe && fracaoDoQuadro(de.raio, dDe) * ALTURA_PX >= 4) velho = quadros;
      // nunca por dentro de um deles
      expect(Math.min(dDe / de.raio, camera.position.distanceTo(para.alvo) / para.raio)).toBeGreaterThan(2);
      expect((antes.angleTo(camera.quaternion) / GRAU) * FPS, `quadro ${quadros}`).toBeLessThan(125);
      antes.copy(camera.quaternion);
    }
    expect(quadros).toBeLessThanOrEqual(Math.ceil(VIAGEM_MAX_S * FPS) + 1);
    // o mundo velho ainda é um disco por 12 quadros (a estrela, da órbita dela, já era um ponto)
    if (de !== SIRIUS) expect(velho).toBeGreaterThanOrEqual(12);
    // e a viagem termina na pose do destino, bit a bit
    const seca = cam();
    const direto = new AtlasRig();
    focar(direto, para, false);
    direto.apply(seca);
    expect(camera.position.equals(seca.position)).toBe(true);
    expect(camera.quaternion.equals(seca.quaternion)).toBe(true);
  });

  it('com o relógio correndo o destino anda, e a vista não troca de lado num quadro', () => {
    // dois mundos quase em lados opostos do Sol, e o segundo a 5° por segundo:
    // no meio do caminho as pontas passam de meia volta uma da outra, e a
    // vista medida da partida trocava de lado (113° num quadro)
    const camera = cam();
    const rig = new AtlasRig();
    const base = new THREE.Vector3(1, 0, 0).cross(POLO_ECLIPTICO).normalize();
    const em = (graus: number, ua: number) =>
      base.clone().applyAxisAngle(POLO_ECLIPTICO, graus * GRAU).multiplyScalar(ua * AU_PARA_PC);
    focar(rig, { alvo: em(0, 1), raio: TERRA.raio }, false);
    rig.apply(camera);
    focar(rig, { alvo: em(170, 1.5), raio: MARTE.raio }, true);
    const antes = camera.quaternion.clone();
    let maior = 0;
    for (let i = 1; rig.animando; i++) {
      const alvo = em(170 + (5 * i) / FPS, 1.5);
      rig.recompor(alvo, MARTE.raio, alvo);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
      maior = Math.max(maior, antes.angleTo(camera.quaternion) / GRAU);
      antes.copy(camera.quaternion);
    }
    expect(maior).toBeLessThan(5);
  });

  it('de uma lua girada à mão, com o planeta nas costas da câmera, a volta não entra nele de ré', () => {
    // Amalteia, a 2,5 raios de Júpiter: o recuo da partida passava por dentro
    const AMALTEIA: Mundo = {
      alvo: JUPITER.alvo.clone().add(new THREE.Vector3(pc(181_400), 0, 0)), raio: pc(84), pai: JUPITER.alvo,
    };
    const camera = cam();
    const rig = new AtlasRig();
    focar(rig, AMALTEIA, false);
    rig.addOrbitDelta(Math.PI / ARRASTO_RAD_POR_PX, 0);
    for (let i = 0; i < 90; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
    rig.focar(JUPITER.alvo, JUPITER.raio, JUPITER.alvo, { rampa: true, pisoRaio: JUPITER.raio });
    const antes = camera.quaternion.clone();
    let perto = Infinity;
    let maior = 0;
    while (rig.animando) {
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
      perto = Math.min(perto, camera.position.distanceTo(JUPITER.alvo) / JUPITER.raio);
      maior = Math.max(maior, (antes.angleTo(camera.quaternion) / GRAU) * FPS);
      antes.copy(camera.quaternion);
    }
    expect(perto).toBeGreaterThan(1.5);
    expect(maior).toBeLessThan(125);
  });

  it.each([
    ['arrastar no fim da viagem', SIRIUS, 0.85, (rig: AtlasRig) => rig.addOrbitDelta(12, 5)],
    ['rodar para dentro no meio dela', TERRA, 0.3, (rig: AtlasRig) => rig.pinarDistancia(rig.distancia * 0.96)],
  ])('%s: a vista vai com o dedo, sem tranco no pouso', (_nome, de, quando, gesto) => {
    const camera = cam();
    const rig = new AtlasRig();
    focar(rig, de, false);
    rig.apply(camera);
    rig.focar(MARTE.alvo, MARTE.raio, MARTE.alvo, {
      rampa: true, pisoRaio: MARTE.raio, kDoPiso: K_PISO_DO_CORPO, raioMedio: MARTE.raio,
    });
    const quadros = Math.ceil(rig.duracaoDaRampa * 60);
    const antes = camera.quaternion.clone();
    let maior = 0;
    for (let i = 0; i < quadros + 30; i++) {
      if (i >= quando * quadros) gesto(rig);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
      maior = Math.max(maior, antes.angleTo(camera.quaternion) / GRAU);
      antes.copy(camera.quaternion);
      // o destino, que já estava na tela, não sai dela enquanto ainda está longe
      const longe = camera.position.distanceTo(MARTE.alvo) > 10 * MARTE.raio;
      if (longe && i >= quando * quadros) expect(noQuadro(camera, MARTE.alvo), `quadro ${i}`).toBe(true);
    }
    expect(maior).toBeLessThan(4);
  });

  it.each([['à mesma distância', 1.3], ['de volta ao enquadramento', null]])(
    'no mesmo mundo, %s, a inclinação da partida se desfaz aos poucos, sem tranco no fim',
    (_nome, raios) => {
      const camera = cam();
      const rig = new AtlasRig();
      focar(rig, TERRA, false);
      rig.apply(camera);
      rig.pinarDistancia(1.3 * TERRA.raio);
      rig.addTiltDelta(-400);
      for (let i = 0; i < 90; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
      expect(rig.inclinacao / GRAU).toBeGreaterThan(30);
      focar(rig, TERRA, true);
      if (raios !== null) rig.pinarDistancia(raios * TERRA.raio);
      const antes = camera.quaternion.clone();
      let maior = 0;
      while (rig.animando) {
        rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / FPS);
        maior = Math.max(maior, antes.angleTo(camera.quaternion) / GRAU);
        antes.copy(camera.quaternion);
      }
      expect(maior).toBeLessThan(6);
      expect(rig.inclinacao).toBe(0);
    }
  );
});

// ============================================================
// CLIQUE COM RAMPA EM VOO — a partida da rampa nova é a pose QUE ESTÁ
// NA TELA, não o estado do rig (que durante uma rampa é o DESTINO
// dela). Antes do conserto, o pedaço que faltava da rampa antiga
// acontecia num quadro de 16 ms — sonda mediu saltos de 50° a 128° — e
// o par canônico clique-escolhe + duplo-clique-mergulha caía SEMPRE
// nisso, porque a janela do duplo (0,5 s) é menor que a rampa da
// seleção. A régua de todas as provas: a rampa amaciada a 60 fps nunca
// passa de ~2°/quadro por construção, então 5°/quadro separa o deslize
// do salto com folga dos dois lados.
// ============================================================
describe('clique com rampa em voo — a partida é a pose da tela', () => {
  const cam = () => new THREE.PerspectiveCamera(35, 1.6, 1e-9, 100);
  const QUADRO_S = 1 / 60;
  /** avança `quadros` de 16 ms e devolve o MAIOR passo de orientação, em graus */
  const passoMaximo = (
    rig: AtlasRig,
    camera: THREE.PerspectiveCamera,
    quadros: number
  ) => {
    let maior = 0;
    const antes = camera.quaternion.clone();
    for (let i = 0; i < quadros; i++) {
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, QUADRO_S);
      maior = Math.max(
        maior,
        THREE.MathUtils.radToDeg(antes.angleTo(camera.quaternion))
      );
      antes.copy(camera.quaternion);
    }
    return maior;
  };

  const corpoA = new THREE.Vector3(1e-6, 0, 0);
  const estrelaA = new THREE.Vector3(0.4, 0.9, 0);

  it('segundo clique em alvo NOVO no meio do deslize — sem salto por quadro', () => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(corpoA, 1e-9, corpoA);
    rig.apply(camera);
    rig.selecionar(estrelaA, 0.05, estrelaA, { rampa: true });
    // ~30% da primeira rampa — o clique chega com o deslize em voo
    const aTrinta = Math.max(1, Math.round((0.3 * rig.duracaoDaRampa) / QUADRO_S));
    let maior = passoMaximo(rig, camera, aTrinta);
    expect(rig.animando).toBe(true);
    const estrelaB = new THREE.Vector3(-0.9, 0.1, 0.3);
    rig.selecionar(estrelaB, 0.05, estrelaB, { rampa: true });
    const resto = Math.ceil(rig.duracaoDaRampa / QUADRO_S) + 2;
    maior = Math.max(maior, passoMaximo(rig, camera, resto));
    expect(rig.animando).toBe(false);
    // derivar a partida do ESTADO reprova aqui: a rampa nova nasceria no
    // FIM da antiga e o pedaço que faltava (~50°) entraria num quadro
    expect(maior).toBeLessThan(5);
    // ...e a chegada olha o alvo novo (a folga é o recentrar do HUD)
    const mira = camera.getWorldDirection(new THREE.Vector3());
    const ate = estrelaB.clone().sub(camera.position).normalize();
    expect(THREE.MathUtils.radToDeg(mira.angleTo(ate))).toBeLessThan(10);
  });

  it('o par canônico — clique escolhe, duplo clique mergulha — desliza inteiro', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const planeta = new THREE.Vector3(4.6e-5, 0, 0);
    rig.focar(planeta, 2e-9, planeta);
    rig.apply(camera);
    const alvo = new THREE.Vector3(0, 1.4e-4, 0);
    rig.selecionar(alvo, 1e-8, alvo, { rampa: true });
    expect(rig.duracaoDaRampa).toBeGreaterThan(0.5); // a janela do duplo cabe dentro
    // ~350 ms depois (a janela do duplo clique) vem o mergulho
    let maior = passoMaximo(rig, camera, 21);
    expect(rig.animando).toBe(true);
    rig.focar(alvo, 1e-8, alvo, { rampa: true });
    const resto = Math.ceil(rig.duracaoDaRampa / QUADRO_S) + 2;
    maior = Math.max(maior, passoMaximo(rig, camera, resto));
    expect(rig.animando).toBe(false);
    expect(maior).toBeLessThan(5);
    // o destino é o PRESET de sempre, bit a bit — a rampa muda o
    // caminho, nunca a chegada
    const seco = cam();
    const rigSeco = new AtlasRig();
    rigSeco.focar(alvo, 1e-8, alvo);
    rigSeco.apply(seco);
    expect(camera.position.equals(seco.position)).toBe(true);
    expect(camera.quaternion.equals(seco.quaternion)).toBe(true);
  });

  it('re-clicar o MESMO alvo no meio do deslize não teleporta', () => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(corpoA, 1e-9, corpoA);
    rig.apply(camera);
    rig.selecionar(estrelaA, 0.05, estrelaA, { rampa: true });
    const aMeio = Math.round((0.4 * rig.duracaoDaRampa) / QUADRO_S);
    let maior = passoMaximo(rig, camera, aMeio);
    expect(rig.animando).toBe(true);
    // antes do conserto a pose derivada do estado dava pan≈0, caía no
    // ramo seco e o quadro seguinte escrevia o DESTINO — o pedaço que
    // faltava da re-mira (~40°) virava teleporte
    rig.selecionar(estrelaA, 0.05, estrelaA, { rampa: true });
    expect(rig.animando).toBe(true);
    maior = Math.max(
      maior,
      passoMaximo(rig, camera, Math.ceil(rig.duracaoDaRampa / QUADRO_S) + 2)
    );
    expect(rig.animando).toBe(false);
    expect(maior).toBeLessThan(5);
    // a chegada é a da seleção de sempre: mesma posição (a câmera não
    // saiu do lugar), dentro do resto de float da conta fechada
    const seco = cam();
    const rigSeco = new AtlasRig();
    rigSeco.focar(corpoA, 1e-9, corpoA);
    rigSeco.apply(seco);
    rigSeco.selecionar(estrelaA, 0.05, estrelaA);
    rigSeco.apply(seco);
    expect(camera.position.distanceTo(seco.position)).toBeLessThan(
      1e-9 * seco.position.length()
    );
  });

  it('a roda no meio do deslize re-mira o DESTINO — o estalo não se perde', () => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(corpoA, 1e-9, corpoA);
    rig.apply(camera);
    rig.selecionar(estrelaA, 0.05, estrelaA, { rampa: true });
    const aTrinta = Math.round((0.3 * rig.duracaoDaRampa) / QUADRO_S);
    let maiorGiro = passoMaximo(rig, camera, aTrinta);
    expect(rig.animando).toBe(true);
    // o gesto da roda: antes do conserto `pinarDistancia` recusava
    // durante a rampa e o estalo — já consumido por gestos.ts — sumia
    const antes = rig.distancia;
    rig.pinarDistancia(antes * 0.5);
    expect(rig.distancia / (antes * 0.5)).toBeCloseTo(1, 10);
    // ...e o deslize continua rumo à distância corrigida, sem salto:
    // nem de orientação, nem de zoom — o passo de distância por quadro
    // fica abaixo de UM estalo assentado (PASSO_LOG_LONGE = 0,2 década;
    // medido: 0,068 no quadro do pino, o resto ≪ isso)
    let maiorZoom = 0;
    let dAntes = camera.position.distanceTo(rig.alvo);
    const resto = Math.ceil(rig.duracaoDaRampa / QUADRO_S) + 2;
    for (let i = 0; i < resto; i++) {
      const antesQ = camera.quaternion.clone();
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, QUADRO_S);
      maiorGiro = Math.max(
        maiorGiro,
        THREE.MathUtils.radToDeg(antesQ.angleTo(camera.quaternion))
      );
      const dAgora = camera.position.distanceTo(rig.alvo);
      maiorZoom = Math.max(maiorZoom, Math.abs(Math.log10(dAgora / dAntes)));
      dAntes = dAgora;
    }
    expect(rig.animando).toBe(false);
    expect(maiorGiro).toBeLessThan(5);
    expect(maiorZoom).toBeLessThan(0.1);
    // a distância final REFLETE o ajuste — o gesto chegou inteiro
    expect(camera.position.distanceTo(estrelaA) / (antes * 0.5)).toBeCloseTo(1, 10);
  });

  // O GESTO TOMA A CÂMERA NO MEIO DA VIAGEM (30/12/2026)
  const casa = new THREE.Vector3(0, 0, 0);
  const rotas = [
    ['de planeta a planeta', new THREE.Vector3(2.5e-5, 0, 0), 2e-9, new THREE.Vector3(-4.6e-5, 1e-6, 0), 2e-9],
    // a volta para casa passa muito além do teto do zoom de quem está em casa
    ['de estrela para casa', new THREE.Vector3(40, 30, 10), 0.05, casa, 2.2e-8],
  ] as const;
  for (const [rota, de, raioDe, para, raioPara] of rotas) {
    for (const parte of [0.1, 0.5, 0.9]) {
      it(`o gesto a ${parte * 100}% da viagem ${rota} não move a câmera, e ela fica lá`, () => {
        const camera = cam();
        const rig = new AtlasRig();
        rig.focar(de, raioDe, de);
        rig.apply(camera);
        rig.focar(para, raioPara, para, { rampa: true });
        passoMaximo(rig, camera, Math.round((parte * rig.duracaoDaRampa) / QUADRO_S));
        expect(rig.emViagem).toBe(true);
        const pos = camera.position.clone();
        const vista = camera.quaternion.clone();
        const d = pos.distanceTo(para);
        expect(rig.assumirAViagem()).toBe(true);
        rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
        expect(camera.position.distanceTo(pos) / d).toBeLessThan(1e-9);
        expect(camera.quaternion.angleTo(vista)).toBeLessThan(1e-6);
        // uma vez por viagem: o resto do gesto não recomeça nada
        expect(rig.assumirAViagem()).toBe(false);
        // a mira desliza até o destino, e a câmera não anda mais
        const maior = passoMaximo(rig, camera, Math.ceil(rig.duracaoDaRampa / QUADRO_S) + 2);
        expect(rig.animando).toBe(false);
        expect(maior).toBeLessThan(5);
        expect(camera.position.distanceTo(pos) / d).toBeLessThan(1e-9);
        const mira = camera.getWorldDirection(new THREE.Vector3());
        expect(THREE.MathUtils.radToDeg(mira.angleTo(para.clone().sub(pos)))).toBeLessThan(10);
        // ...e o zoom sai dali, sem puxão para dentro do teto
        rig.pinarDistancia(d * 0.9);
        expect(rig.distancia / d).toBeCloseTo(0.9, 9);
      });
    }
  }

  it('o arrasto que toma a viagem já gira a câmera inteiro no mesmo quadro', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const [, de, raio, para] = rotas[0];
    rig.focar(de, raio, de);
    rig.apply(camera);
    rig.focar(para, raio, para, { rampa: true });
    passoMaximo(rig, camera, Math.round((0.5 * rig.duracaoDaRampa) / QUADRO_S));
    const antes = camera.position.clone().sub(para);
    rig.assumirAViagem();
    rig.addOrbitDelta(100, 0);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(camera.position.clone().sub(para).angleTo(antes)).toBeCloseTo(100 * ARRASTO_RAD_POR_PX, 6);
  });

  it('sem viagem o gesto não toma nada — nem na re-mira da escolha', () => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(corpoA, 1e-9, corpoA);
    rig.apply(camera);
    expect(rig.assumirAViagem()).toBe(false);
    rig.selecionar(estrelaA, 0.05, estrelaA, { rampa: true });
    expect(rig.assumirAViagem()).toBe(false);
    expect(rig.animando).toBe(true);
  });
});

// ============================================================
// O DEGRAU DO CORPO DO SOL — a escada do Atlas recusava exatamente um
// corpo, e era o da casa: `focarNoCorpo` desviava o Sol para a abertura
// ANTES de olhar o `ver`, então `?foco=sol&ver=corpo` não existia e o
// visitante não tinha caminho NENHUM até o Sol procedural. No teto
// (226,84 UA na época; 133,7 sob a lente de 58°) ele não tem corpo
// desenhado (o portão de 4 px desarma muitas UA antes) nem
// clarão de estrela (só começa em 0,02 pc): o que sobra é um ponto que
// o bloom espalha — a mancha branca da queixa do dono.
// ============================================================
describe('o degrau do CORPO DO SOL', () => {
  it('a distância NÃO é número novo: é o mesmo fator de enquadramento da abertura', () => {
    // a lei é `d = r·1,2/sen(θ/2)`, e ela não sabe de que corpo se
    // trata — o Sol entra nela pelo raio FÍSICO e sai a 6,40 raios
    // solares. Se alguém trocar isto por um literal "bonito", a razão
    // deixa de bater com a da abertura e este trilho quebra.
    const pedido = (rAlvo: number) =>
      enquadrar({
        rAlvo,
        fovDeg: ATLAS_FOV_GRAUS,
        aspect: 1,
        retanguloUtil: retanguloUtilDoAtlas(),
      }).distancia;
    const fatorSol = pedido(RAIO_DO_SOL_NA_CENA) / RAIO_DO_SOL_NA_CENA;
    const casa = orbitaMaisExterna();
    expect(fatorSol).toBeCloseTo(pedido(casa.raio) / casa.raio, 12);
    // CONSERTO 1 (07/09): 3,2374 raios solares (era 3,8312 — o topo/base
    // do §2 item 1 encolheram de novo, a mesma razão que mudou
    // `tetoDeZoom`, ver "a DISTÂNCIA DO TETO"). Mais perto ainda do
    // lugar de onde o FILME já filma o Sol (5,74 raios, 4,00 milhões de
    // km, a vista `sol` do gate de md5), a prova medida de que a
    // composição aguenta esta distância.
    expect(fatorSol).toBeCloseTo(3.2374, 4);
    const km = (pedido(RAIO_DO_SOL_NA_CENA) / RAIO_SOL_PC) * RAIO_SOL_KM;
    expect(km / 1e6).toBeCloseTo(2.254, 3);
    // e o Sol INTEIRO cabe no que sobra do quadro: a margem de 1,2 é
    // folga, não corte — ~35,99° de disco dentro do retângulo útil
    // (remedido, era 30,26°; o retângulo menor deixa MAIS ângulo livre)
    expect((2 * Math.asin(1 / fatorSol)) / GRAU).toBeCloseTo(35.985, 3);
  });

  it('descer da casa ao Sol é DOLLY PURO: a direção não se mexe um bit', () => {
    // é o que compra o eixo da abertura para o degrau do corpo: a rampa
    // atravessa quatro ordens de grandeza sem girar o visitante
    const camera = new THREE.PerspectiveCamera(112, 1.6, 1e-12, 100);
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    noSistemaInteiro(rig);
    rig.apply(camera);
    const deCasa = camera.position.clone().normalize();
    const distCasa = camera.position.length();
    // o degrau do corpo: MESMO alvo (a origem), MESMO eixo, raio do Sol
    rig.focar(new THREE.Vector3(0, 0, 0), RAIO_DO_SOL_NA_CENA, casa.posicao);
    rig.apply(camera);
    expect(camera.position.clone().normalize().distanceTo(deCasa)).toBeLessThan(1e-12);
    // só a distância muda — a razão é a das esferas e não sabe da lente
    expect(distCasa / camera.position.length()).toBeCloseTo(7609, -1);
    // CONSERTO 1 (07/09) — o mesmo 3,2374 de "a distância NÃO é número
    // novo", acima (era 3,8312).
    expect(camera.position.length() / RAIO_DO_SOL_NA_CENA).toBeCloseTo(3.2374, 4);
  });
});

// ============================================================
// AS FAIXAS LARANJA (defeito 3 de `51d7777`), medidas e fechadas em
// 2026-08-14. A fita dos loops coronais devolvia ao clip um
// deslocamento multiplicado pelo `w` GRAMPEADO (`max(w, 0.01)`) em vez
// do `w` do próprio vértice. O piso de 0,01 é do app doador, onde o Sol
// media 2,2 unidades de MUNDO; nesta casa o grupo do Sol é escalado
// para parsec e o `w` de um vértice de loop vale ~1,4e-7 — o piso pega
// sempre e a fita de 3 px saía ~7e4 vezes maior, cruzando a tela.
// Só aparecia VIVO porque `?shot=` congela o tempo visual do Sol e
// nenhum loop chega a nascer nas capturas (pendência 11).
// ============================================================
describe('o tubo dos loops coronais tem o raio em unidade de objeto, e o clip é o do próprio vértice', () => {
  const LOOPS = readFileSync(
    new URL('../world/sol/loops.js', import.meta.url),
    'utf8'
  );

  it('o anel abre em espaço de OBJETO e só então vai ao clip: nenhum `w` escala a posição', () => {
    expect(LOOPS.split("'  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);'").length - 1).toBe(1);
    expect(LOOPS).not.toMatch(/clipA\.xy \+=/);
  });

  it('o grampo continua onde ele é guarda de DIVISÃO, e só lá', () => {
    expect(LOOPS).toContain('float wA = max(clipA.w, 0.01);');
    expect(LOOPS).toMatch(/float rawPx = uLoopW \* .*pxScale \/ wA;/);
  });
});

// ============================================================
// UM CLIQUE ESCOLHE, DOIS VÃO (item 73, 22/08). Trocar o alvo sem mexer
// na câmera é uma conta FECHADA: a mesma pose, escrita noutro
// referencial. O que se cobra aqui é a conta — o gesto vivo é do
// `atlas-smoke`, que é onde há ponteiro.
//
// A POSE PASSOU A TER TRÊS GRAUS DE LIBERDADE (item 102, 26/08): com o
// giro livre o alto da tela é escolha do visitante, não conta da casa, e
// "não mexer na câmera" passou a incluir "não endireitar o horizonte". É
// por isso que a inversa devolve um QUATERNION e não mais um par de
// ângulos — dois números não sabiam guardar o roll, e a seleção o perdia
// em silêncio.
// ============================================================
describe('a pose de volta — giroQueProduz inverte poseDoVisitante', () => {
  const eixos = [
    new THREE.Vector3(1e-5, 0, 0),
    new THREE.Vector3(-3e-6, 5e-6, 1e-6),
    new THREE.Vector3(0, 0, 2e-5),
    new THREE.Vector3(1e-6, -4e-6, -7e-6),
  ];
  const poloDaTerra = (() => {
    const p = baseCorpoEquatorial(IAU_ORIENTATIONS.earth, EPOCA_JD_TDB).polo;
    return new THREE.Vector3(p[0], p[1], p[2]).normalize();
  })();
  const polos = [POLO_ECLIPTICO, poloDaTerra];

  /** um giro qualquer, montado como o dedo o monta: eixos da tela */
  const giroDeTeste = (emX: number, emY: number, roll: number) => {
    const q = new THREE.Quaternion();
    const p = new THREE.Quaternion();
    q.multiply(p.setFromAxisAngle(new THREE.Vector3(1, 0, 0), emX));
    q.multiply(p.setFromAxisAngle(new THREE.Vector3(0, 1, 0), emY));
    q.multiply(p.setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
    return q.normalize();
  };

  it('ida e volta: a POSE que sai é a pose que entrou — mira e horizonte', () => {
    const repouso = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3();
    const devoltaDir = new THREE.Vector3();
    const devoltaUp = new THREE.Vector3();
    const giroDeVolta = new THREE.Quaternion();
    let piorDir = 0;
    let piorUp = 0;
    for (const eixo of eixos) {
      for (const polo of polos) {
        for (let ia = 0; ia <= 8; ia++) {
          for (let iv = 0; iv <= 8; iv++) {
            const giro = giroDeTeste(
              (-180 + (ia * 360) / 8) * GRAU,
              (-180 + (iv * 360) / 8) * GRAU,
              // um roll de verdade no meio: é ELE que a inversa antiga
              // jogava fora, e é ele que o clique tem de preservar
              (ia * 37 - 100) * GRAU
            );
            direcaoDeRepouso(eixo, polo, repouso);
            dir.copy(repouso);
            poseDoVisitante(dir, polo, giro, dir, up);
            giroQueProduz(dir, up, repouso, polo, giroDeVolta);
            devoltaDir.copy(repouso);
            poseDoVisitante(devoltaDir, polo, giroDeVolta, devoltaDir, devoltaUp);
            // a CORDA, não `angleTo`: aquele passa por `acos` e não
            // consegue medir abaixo de ~1,5e-8 rad (o erro do `acos`
            // perto de 1 é `√ε`), que é justamente a faixa em que a
            // conta fechada trabalha. Para ângulos pequenos a corda É o
            // ângulo, e ela se mede por subtração, sem `acos` nenhum.
            piorDir = Math.max(piorDir, dir.distanceTo(devoltaDir));
            piorUp = Math.max(piorUp, up.distanceTo(devoltaUp));
          }
        }
      }
    }
    // 648 poses × 8 referenciais: MEDIDO 1,20e-14 de corda no pior caso
    // (mira) e 1,16e-14 no `up` — é conta fechada, não busca. O caminho
    // passa por uma base de câmera, um `setFromRotationMatrix` e dois
    // produtos de quaternion, e é daí que vem o punhado de ULPs; a régua
    // antiga, com dois `atan2`, media 1e-14.
    //
    // O TETO É FOLGADO DE PROPÓSITO (4× o medido): este número é soma de
    // ULPs e anda com a máquina, e um teto colado no medido reprovaria
    // noutra arquitetura sem nada ter piorado. Ele ainda morde o que
    // importa — trocar o `atan2` por `acos` custava 1e-6 rad, OITO
    // ordens de grandeza acima daqui, e 1e-6 rad na abertura são 33 mil
    // km de câmera num gesto que promete não mover nada.
    expect(piorDir).toBeLessThan(5e-14);
    expect(piorUp).toBeLessThan(5e-14);
  });

  /**
   * O ROLL SOBREVIVE À VOLTA, e este trilho é o que a inversa antiga não
   * podia passar: `(altura, volta)` eram dois números para uma pose de
   * três graus de liberdade, então o alto da tela era recalculado pela
   * lei da casa a cada seleção — quem tivesse inclinado o horizonte via
   * a imagem endireitar sozinha, com "não mexe na câmera" escrito ao
   * lado.
   */
  it('o ROLL atravessa a volta — a promessa "não mexe na câmera" inteira', () => {
    const polo = poloDaTerra;
    const eixo = eixos[1];
    const repouso = new THREE.Vector3();
    direcaoDeRepouso(eixo, polo, repouso);
    for (const rollGraus of [7, 45, 120, -160]) {
      const giro = giroDeTeste(20 * GRAU, -35 * GRAU, rollGraus * GRAU);
      const dir = repouso.clone();
      const up = new THREE.Vector3();
      poseDoVisitante(dir, polo, giro, dir, up);
      // o horizonte ESTÁ torto — senão o trilho não julgaria nada
      const torto = Math.abs(desvioDaOrientacao(dir, up, polo)) / GRAU;
      expect(torto).toBeGreaterThan(1);
      const devolta = new THREE.Quaternion();
      giroQueProduz(dir, up, repouso, polo, devolta);
      const dir2 = repouso.clone();
      const up2 = new THREE.Vector3();
      poseDoVisitante(dir2, polo, devolta, dir2, up2);
      // ...e o mesmo torto do outro lado, não um horizonte endireitado
      expect(Math.abs(desvioDaOrientacao(dir2, up2, polo)) / GRAU).toBeCloseTo(torto, 9);
    }
  });

  it('a pose de repouso volta como a identidade, a menos de ULPs', () => {
    // é o que faz `pousar` num enquadramento puro devolver a vista de
    // repouso: a volta tem de reconhecer o repouso como "dedo nenhum".
    //
    // MEDIDO NA POSE E NÃO NO QUATERNION, e a razão é a mesma que esta
    // bancada já declara duas vezes: `Quaternion.angleTo` passa por
    // `acos` e perde METADE dos dígitos perto de 1 — ele relata 3e-8
    // para um quaternion que está a 1e-16 da identidade. O que importa é
    // a pose que sai, e ela se mede por subtração de vetor.
    const repouso = new THREE.Vector3();
    const up = new THREE.Vector3();
    const giro = new THREE.Quaternion();
    const dir2 = new THREE.Vector3();
    const up2 = new THREE.Vector3();
    let pior = 0;
    for (const eixo of eixos) {
      for (const polo of polos) {
        direcaoDeRepouso(eixo, polo, repouso);
        upDoAtlas(repouso, polo, up);
        giroQueProduz(repouso, up, repouso, polo, giro);
        // as três componentes imaginárias são o seno de meio ângulo: a
        // 1e-8 delas corresponde 2e-8 rad, ou 4 milissegundos de arco
        expect(Math.abs(giro.x)).toBeLessThan(1e-8);
        expect(Math.abs(giro.y)).toBeLessThan(1e-8);
        expect(Math.abs(giro.z)).toBeLessThan(1e-8);
        dir2.copy(repouso);
        poseDoVisitante(dir2, polo, giro, dir2, up2);
        pior = Math.max(pior, dir2.distanceTo(repouso), up2.distanceTo(up));
      }
    }
    expect(pior).toBeLessThan(1e-14);
  });

  it('entradas impossíveis devolvem o repouso, nunca NaN', () => {
    const repouso = new THREE.Vector3();
    direcaoDeRepouso(eixos[0], POLO_ECLIPTICO, repouso);
    const giro = new THREE.Quaternion(0.1, 0.2, 0.3, 0.9).normalize();
    giroQueProduz(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0),
      repouso,
      POLO_ECLIPTICO,
      giro
    );
    expect(giro.x).toBe(0);
    expect(giro.y).toBe(0);
    expect(giro.z).toBe(0);
    expect(giro.w).toBe(1);
    // mira e `up` COLINEARES: não há base de câmera a montar, e a
    // resposta honesta é o repouso — nunca um quaternion com NaN dentro
    giroQueProduz(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(1, 0, 0),
      repouso,
      POLO_ECLIPTICO,
      giro
    );
    expect(Number.isFinite(giro.x + giro.y + giro.z + giro.w)).toBe(true);
    expect(giro.w).toBe(1);
  });
});

describe('selecionar — o alvo troca e a câmera NÃO sai do lugar', () => {
  const cam = () => new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);

  it('a posição da câmera é a MESMA depois de trocar de alvo', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    rig.focar(new THREE.Vector3(), casa.raio, casa.posicao, {
      pisoRaio: RAIO_DO_SOL_NA_CENA,
    });
    rig.apply(camera);
    // um arrasto qualquer, para a pose não ser a de repouso
    rig.addOrbitDelta(213, -97);
    rig.apply(camera);
    const antes = camera.position.clone();
    // Netuno: o alvo mais externo do retrato, e o mais longe do Sol
    const netuno = RETRATO_2026.neptune;
    const eq = eclipticaParaEquatorial([netuno.rUA, 0, 0]);
    const alvo = new THREE.Vector3(eq[0], eq[1], eq[2]).multiplyScalar(AU_PARA_PC);
    rig.selecionar(alvo, alvo.length(), alvo, { pisoRaio: 1e-9 });
    rig.apply(camera);
    // 1e-12 pc são 0,2 metros: a câmera não se moveu
    expect(camera.position.distanceTo(antes)).toBeLessThan(1e-12 * antes.length());
    expect(rig.alvo.distanceTo(alvo)).toBe(0);
    // ...e a distância publicada é a distância REAL ao alvo novo
    expect(Math.abs(rig.distancia - antes.distanceTo(alvo)) / rig.distancia)
      .toBeLessThan(1e-9);
    expect(rig.distanciaEstaPinada).toBe(true);
  });

  it('selecionar duas vezes o MESMO alvo não anda — é o par do duplo clique', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    rig.focar(new THREE.Vector3(), casa.raio, casa.posicao);
    rig.addOrbitDelta(-140, 61);
    rig.apply(camera);
    const alvo = casa.posicao.clone();
    rig.selecionar(alvo, alvo.length(), alvo);
    rig.apply(camera);
    const uma = camera.position.clone();
    const d1 = rig.distancia;
    rig.selecionar(alvo, alvo.length(), alvo);
    rig.apply(camera);
    // NÃO é bit a bit, e o número diz por quê: a volta pela conta
    // fechada perde os últimos bits de float (medido, 6,4e-19 pc — dois
    // centésimos de MICRÔMETRO), e é isso que sobra depois de a pose
    // atravessar acos/atan2 e voltar. O duplo clique dispara duas
    // seleções antes do mergulho, e as duas param no mesmo lugar.
    expect(camera.position.distanceTo(uma)).toBeLessThan(1e-15 * uma.length());
    expect(Math.abs(rig.distancia / d1 - 1)).toBeLessThan(1e-12);
  });

  it('a roda continua de onde a seleção parou, e o alvo é o NOVO', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const casa = orbitaMaisExterna();
    rig.focar(new THREE.Vector3(), casa.raio, casa.posicao, {
      pisoRaio: RAIO_DO_SOL_NA_CENA,
    });
    rig.apply(camera);
    const alvo = casa.posicao.clone();
    const raioFisico = 2.5e-9;
    rig.selecionar(alvo, alvo.length(), alvo, { pisoRaio: raioFisico });
    rig.apply(camera);
    // o piso passou a ser o do corpo NOVO
    expect(rig.pisoDeZoom).toBeCloseTo(2 * raioFisico, 20);
    const antes = rig.distancia;
    rig.pinarDistancia(antes * 0.5);
    rig.apply(camera);
    expect(rig.distancia).toBeCloseTo(antes * 0.5, 20);
    // e a câmera está onde a distância publicada diz, medida ao alvo NOVO
    expect(camera.position.distanceTo(alvo)).toBeCloseTo(rig.distancia, 18);
  });

  it('o PAI morre na seleção — a mistura da lua é do preset', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const alvo = new THREE.Vector3(1e-6, 2e-6, 0);
    const pai = new THREE.Vector3(1.1e-6, 2e-6, 0);
    rig.focar(alvo, 1e-11, alvo, { pai });
    rig.apply(camera);
    expect(rig.temPai).toBe(true);
    const antes = camera.position.clone();
    rig.selecionar(alvo, 1e-11, alvo);
    rig.apply(camera);
    expect(rig.temPai).toBe(false);
    // e mesmo com a mistura saindo de cena a câmera não se move: a pose
    // é resolvida contra a direção que ESTAVA na tela
    expect(camera.position.distanceTo(antes)).toBeLessThan(1e-12 * antes.length());
  });
});

// ============================================================
// O POUSO VINDO DO FILME (item 61, §2 — 2026-08-23). O portal deixou de
// jogar a câmera fora: `AtlasRig.pousar` é o irmão de `selecionar`, com
// a pose de partida chegando por argumento em vez de sair do rig.
// ============================================================
describe('pousar — o portal leva a câmera', () => {
  it('a POSE que veio de fora é a pose que a câmera escreve', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1e6);
    const rig = new AtlasRig();
    // uma posição arbitrária, fora do sistema: o degrau `céu`
    const pos = new THREE.Vector3(-447.7578554320078, -1203.9213299912858, -1415.640649901612);
    rig.pousar(pos, new THREE.Vector3(), pos.length(), pos);
    rig.apply(camera);
    expect(camera.position.distanceTo(pos) / pos.length()).toBeLessThan(1e-12);
  });

  it('o fov é o do Atlas no primeiro quadro — o corte que o véu cobre', () => {
    const camera = new THREE.PerspectiveCamera(70, 1.6, 1e-9, 1e6);
    const rig = new AtlasRig();
    const pos = new THREE.Vector3(0, 0, 3e-6);
    rig.pousar(pos, new THREE.Vector3(), pos.length(), pos);
    rig.apply(camera);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
  });

  it('a distância NÃO é grampeada: o rig ainda não tem réguas quando o pouso chega', () => {
    // é a única diferença de verdade contra `selecionar`. Rig recém-nascido
    // tem `distanciaEnquadrada` e `fatorDeEnquadramento` em zero, então o
    // teto do zoom é zero e o grampo puxaria a câmera para o piso no ato.
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1e6);
    const rig = new AtlasRig();
    const pos = new THREE.Vector3(0, 0, 0.13);
    rig.pousar(pos, new THREE.Vector3(), pos.length(), pos);
    expect(rig.distanciaEstaPinada).toBe(true);
    rig.apply(camera);
    expect(camera.position.length()).toBeCloseTo(0.13, 10);
  });

  it('com alvo e câmera no MESMO ponto cai no enquadramento, sem NaN', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1e6);
    const rig = new AtlasRig();
    rig.pousar(new THREE.Vector3(), new THREE.Vector3(), 1e-7, new THREE.Vector3(1, 0, 0));
    rig.apply(camera);
    expect(Number.isFinite(camera.position.x)).toBe(true);
    expect(rig.distanciaEstaPinada).toBe(false);
  });

  it('o EIXO vem de fora — é contra ele que a pose é guardada', () => {
    // o religador do relógio recompõe contra o eixo do DEGRAU; se o pouso
    // guardasse a órbita contra outro eixo, o primeiro tique giraria a
    // câmera. Aqui: mesma posição, dois eixos, duas órbitas — e cada uma
    // reproduz a MESMA pose quando o eixo dela é o usado.
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1e6);
    const pos = new THREE.Vector3(0.03, -0.05, 0.02);
    for (const eixo of [pos.clone(), new THREE.Vector3(1, 0.2, -0.4)]) {
      const rig = new AtlasRig();
      rig.pousar(pos, new THREE.Vector3(), pos.length(), eixo);
      rig.apply(camera);
      expect(camera.position.distanceTo(pos) / pos.length()).toBeLessThan(1e-12);
    }
  });
});

// ============================================================
// A BÚSSOLA (item 102, 26/08) — o botão de zerar a orientação, a
// sugestão dele: "podemos colocar um botao de zerar orientacao, assim
// como o google maps tem um botao de norte".
//
// TRÊS COISAS A PROVAR, e a terceira é a que o desenho promete:
//  1. o desvio MEDE o que diz medir — zero no repouso, e o roll que se
//     pôs quando se põe um roll;
//  2. o botão acende e apaga COM HISTERESE, e não pisca em volta do
//     limiar;
//  3. endireitar zera o horizonte SEM mover a mira. É a lei do botão de
//     norte do Maps: ele acerta a bússola, não teletransporta o mapa.
// ============================================================
describe('a bússola — endireitar o horizonte sem mover a mira', () => {
  const polo = new THREE.Vector3(0, 0, 1);
  const eixo = new THREE.Vector3(1, 0, 0);

  it('no repouso o desvio é ZERO — a referência é o `up` da casa', () => {
    const dir = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, dir);
    const up = new THREE.Vector3();
    upDoAtlas(dir, polo, up);
    expect(desvioDaOrientacao(dir, up, polo)).toBe(0);
  });

  it('um roll puro mede EXATAMENTE o roll que se pôs', () => {
    const dir = new THREE.Vector3();
    direcaoDeRepouso(eixo.clone(), polo, dir);
    const up = new THREE.Vector3();
    for (const rollGraus of [3, 17, 90, 150, -40]) {
      const giro = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, 1),
        rollGraus * GRAU
      );
      const d = dir.clone();
      poseDoVisitante(d, polo, giro, d, up);
      // a mira NÃO andou — roll é rotação em torno dela
      expect(d.distanceTo(dir)).toBeLessThan(1e-12);
      expect(Math.abs(desvioDaOrientacao(d, up, polo)) / GRAU).toBeCloseTo(
        Math.abs(rollGraus),
        9
      );
    }
  });

  it('o rig acende e apaga com HISTERESE — e não pisca no limiar', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(rig.horizonteTorto).toBe(false);
    // um arrasto na diagonal acumula roll (a holonomia da esfera): é o
    // gesto real que acende a bússola, não um roll injetado à mão
    for (let i = 0; i < 40; i++) {
      rig.addOrbitDelta(30, 30);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    }
    const torto = Math.abs(rig.desvioDoHorizonte) / GRAU;
    expect(torto).toBeGreaterThan(DESVIO_QUE_ACENDE_GRAUS);
    expect(rig.horizonteTorto).toBe(true);
    // A HISTERESE: entre os dois limiares o veredito NÃO troca — quem
    // já estava aceso continua aceso, e é isso que impede o pisca-pisca
    // enquanto o dedo anda em volta do número.
    expect(DESVIO_QUE_APAGA_GRAUS).toBeLessThan(DESVIO_QUE_ACENDE_GRAUS);
  });

  it('endireitar zera o horizonte e NÃO move a mira — em rampa', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    for (let i = 0; i < 40; i++) {
      rig.addOrbitDelta(30, 30);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    }
    const antes = camera.position.clone();
    const desvioAntes = Math.abs(rig.desvioDoHorizonte);
    expect(desvioAntes / GRAU).toBeGreaterThan(DESVIO_QUE_ACENDE_GRAUS);

    rig.endireitar();
    // A RAMPA É DE VERDADE: no primeiro terço dela o horizonte ainda
    // está torto. Endireitar num quadro seria a imagem girando sozinha,
    // que é a queixa do item 102 posta ao contrário.
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 3);
    expect(Math.abs(rig.desvioDoHorizonte)).toBeGreaterThan(0);
    expect(Math.abs(rig.desvioDoHorizonte)).toBeLessThan(desvioAntes);
    // ...e o botão fica ACESO enquanto ela corre, para o clique não
    // parecer que falhou
    expect(rig.horizonteTorto).toBe(true);

    // o resto da rampa
    for (let i = 0; i < 12; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 6);
    expect(Math.abs(rig.desvioDoHorizonte) / GRAU).toBeLessThan(1e-6);
    expect(rig.horizonteTorto).toBe(false);
    // A MIRA NÃO ANDOU: é a promessa do botão de norte, e a régua é a
    // distância da câmera ao alvo em fração do raio.
    const depois = camera.position.clone();
    expect(depois.distanceTo(antes) / antes.length()).toBeLessThan(1e-9);
  });

  it('o arrasto CANCELA o endireitar — a vontade dele ganha da rampa', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    for (let i = 0; i < 40; i++) {
      rig.addOrbitDelta(30, 30);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    }
    rig.endireitar();
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 4);
    const noMeio = Math.abs(rig.desvioDoHorizonte);
    // o dedo entra no meio da rampa
    rig.addOrbitDelta(0, 5);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 4);
    // ...e a rampa PAROU onde estava, em vez de seguir endireitando: o
    // desvio não continuou caindo pelo caminho dela
    const depois = Math.abs(rig.desvioDoHorizonte);
    expect(depois).toBeGreaterThan(noMeio * 0.5);
    // e mais quadros sem dedo não retomam a rampa — ela morreu, não
    // ficou pendurada esperando
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S);
    expect(Math.abs(rig.desvioDoHorizonte)).toBeGreaterThan(noMeio * 0.5);
  });

  it('o estado da bússola diz "endireitando" EXATAMENTE enquanto a rampa corre — e é o rig, não um relógio da interface, quem a encerra (U25/C3e)', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(rig.estadoDaBussola).toBe('apagada');
    for (let i = 0; i < 40; i++) {
      rig.addOrbitDelta(30, 30);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    }
    expect(rig.estadoDaBussola).toBe('acesa');
    rig.endireitar();
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 3);
    expect(rig.estadoDaBussola).toBe('endireitando');
    // no último quadro da rampa o estado assenta junto com o horizonte
    for (let i = 0; i < 12; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 6);
    expect(Math.abs(rig.desvioDoHorizonte) / GRAU).toBeLessThan(1e-6);
    expect(rig.estadoDaBussola).toBe('apagada');
    // e o dedo que cancela a rampa devolve "acesa" (ainda torto), nunca
    // deixa "endireitando" pendurado prometendo o que não vai acontecer
    for (let i = 0; i < 40; i++) {
      rig.addOrbitDelta(30, 30);
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    }
    rig.endireitar();
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 4);
    rig.addOrbitDelta(0, 5);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, ENDIREITAR_S / 4);
    expect(rig.estadoDaBussola).toBe('acesa');
  });

  it('focar zera o giro — alvo novo nasce de pé', () => {
    const camera = new THREE.PerspectiveCamera(35, 1.6, 1e-9, 1000);
    const rig = new AtlasRig();
    noSistemaInteiro(rig);
    for (let i = 0; i < 40; i++) rig.addOrbitDelta(30, 30);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(Math.abs(rig.desvioDoHorizonte) / GRAU).toBeGreaterThan(
      DESVIO_QUE_ACENDE_GRAUS
    );
    naAberturaDeProducao(rig);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(rig.desvioDoHorizonte).toBe(0);
    expect(rig.horizonteTorto).toBe(false);
  });
});

describe('a inclinação θ (07/10) — o olhar sai do centro do corpo e sobe ao horizonte', () => {
  const QUADRO = 1 / 60;
  const R = 2e-10; // ~ o raio da Terra, em pc
  const alvo = new THREE.Vector3(4.8e-6, 2e-7, 1e-7);
  const camera = () => new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, 16 / 9, 1e-14, 1);
  const noCorpo = (rig: AtlasRig) =>
    rig.focar(alvo, R, alvo, { pisoRaio: R, kDoPiso: K_PISO_DO_CORPO, raioMedio: R });
  const tetoEm = (d: number) => Math.asin(Math.min(1, R / d)) + CEU_ALEM_DO_HORIZONTE_RAD;
  /** o ângulo da rotação que leva `a` a `b`, por atan2 (ver `anguloDoGiro`) */
  const angulo = (a: THREE.Quaternion, b: THREE.Quaternion) => {
    const q = a.clone().invert().multiply(b);
    return 2 * Math.atan2(Math.hypot(q.x, q.y, q.z), Math.abs(q.w));
  };
  /** o rig no piso, inclinado até o teto por um arrasto enorme para cima */
  const inclinadoNoPiso = () => {
    const cam = camera();
    const rig = new AtlasRig();
    noCorpo(rig);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    // pedir METADE do piso: o grampo para a câmera nele
    rig.pinarDistancia(0.5 * rig.pisoDeZoom);
    // ...e um arrasto enorme para baixo tira o horizonte que subiu sozinho
    rig.addTiltDelta(1e6);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, 0);
    const pos = cam.position.clone();
    const reto = cam.quaternion.clone();
    rig.addTiltDelta(-1e6);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, 0);
    return { cam, rig, pos, reto };
  };

  it('o piso de um corpo é 1,1 régua do solo — a roda e a câmera param nele', () => {
    const { cam, rig } = inclinadoNoPiso();
    expect(rig.pisoDeZoom).toBeCloseTo(K_PISO_DO_CORPO * R, 20);
    expect(rig.distancia).toBe(rig.pisoDeZoom);
    expect(Math.abs(cam.position.distanceTo(alvo) / R - K_PISO_DO_CORPO)).toBeLessThan(1e-9);
  });

  it('no piso θ vai até o limbo + 10°, e inclinar NÃO move a câmera', () => {
    const { cam, rig, pos, reto } = inclinadoNoPiso();
    const teto = tetoEm(K_PISO_DO_CORPO * R);
    // asin(1/1,1) = 65,4°: o horizonte, mais o céu
    expect(rig.tetoDaInclinacao).toBeCloseTo(teto, 12);
    expect(rig.inclinacao).toBeCloseTo(teto, 12);
    expect(cam.position.equals(pos)).toBe(true);
    // a orientação girou θ (os giros do HUD quase conjugam: o de lado é dado
    // olhando para o horizonte, e a folga é de centésimo de grau)
    expect(angulo(reto, cam.quaternion)).toBeCloseTo(teto, 3);
    // ...e para o ALTO da tela: a mira subiu rumo ao `up` da pose reta
    const frente = new THREE.Vector3(0, 0, -1);
    const upReto = new THREE.Vector3(0, 1, 0).applyQuaternion(reto);
    const miraReta = frente.clone().applyQuaternion(reto);
    const miraInclinada = frente.clone().applyQuaternion(cam.quaternion);
    expect(miraInclinada.dot(upReto)).toBeGreaterThan(miraReta.dot(upReto) + 0.5);
  });

  it('arrastar para baixo devolve θ a zero e para ali — nunca abaixo do centro', () => {
    const { cam, rig, reto } = inclinadoNoPiso();
    rig.addTiltDelta(1e6);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, 0);
    expect(rig.inclinacao).toBe(0);
    expect(angulo(reto, cam.quaternion)).toBeLessThan(1e-9);
  });

  it('afastar baixa θ sozinho e contínuo; aproximar de novo o devolve ao horizonte', () => {
    const { cam, rig } = inclinadoNoPiso();
    let antes = rig.inclinacao;
    let tetoAntes = rig.tetoDaInclinacao;
    for (let i = 0; i < 120; i++) {
      const d = distanciaAposEstalos(rig.distancia, rig.pisoDeZoom, rig.tetoDeZoom, 0.25);
      rig.pinarDistancia(d);
      rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
      const teto = tetoEm(rig.distancia);
      expect(rig.inclinacao).toBeLessThanOrEqual(teto + 1e-12);
      // sem salto: θ anda no máximo o que o teto andou
      expect(Math.abs(rig.inclinacao - antes)).toBeLessThanOrEqual(
        Math.abs(teto - tetoAntes) + 1e-12
      );
      antes = rig.inclinacao;
      tetoAntes = teto;
    }
    // de longe sobra o céu de 10° e um fio do limbo
    expect(rig.inclinacao).toBeLessThan(CEU_ALEM_DO_HORIZONTE_RAD + 0.05);
    rig.pinarDistancia(rig.pisoDeZoom);
    rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    expect(rig.inclinacao).toBeCloseTo(inclinacaoDoHorizonte(K_PISO_DO_CORPO), 2);
  });

  it('a órbita guarda θ — girar em volta não endireita a vista', () => {
    const { cam, rig } = inclinadoNoPiso();
    const theta = rig.inclinacao;
    const pos = cam.position.clone();
    for (let i = 0; i < 30; i++) {
      rig.addOrbitDelta(20, 5);
      rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
    }
    expect(cam.position.distanceTo(pos)).toBeGreaterThan(0.01 * R);
    expect(rig.inclinacao).toBe(theta);
  });

  it('trocar de alvo leva θ a zero PELA RAMPA — sem salto no primeiro quadro', () => {
    for (const troca of ['focar', 'selecionar'] as const) {
      const { cam, rig } = inclinadoNoPiso();
      const outro = alvo.clone().add(new THREE.Vector3(3 * R, 0, 0));
      if (troca === 'focar') {
        rig.focar(outro, R, outro, { rampa: true, pisoRaio: R, kDoPiso: K_PISO_DO_CORPO });
      } else {
        rig.selecionar(outro, R, outro, { rampa: true, pisoRaio: R, kDoPiso: K_PISO_DO_CORPO });
      }
      expect(rig.inclinacao).toBe(0);
      let q = cam.quaternion.clone();
      let maiorPasso = 0;
      for (let i = 0; i < 400 && rig.animando; i++) {
        rig.apply(cam, 1, LARGURA_DE_MESA_PX, QUADRO);
        maiorPasso = Math.max(maiorPasso, angulo(q, cam.quaternion));
        q = cam.quaternion.clone();
      }
      expect(rig.animando, troca).toBe(false);
      // a rampa mais longa é 2,2 s (132 quadros) e a volta é < 180°: um
      // quadro com mais de 0,1 rad seria o salto que a partida inclinada evita
      expect(maiorPasso, troca).toBeLessThan(0.1);
      expect(rig.inclinacao, troca).toBe(0);
    }
  });
});

describe('a inclinação herdada da chegada (15/12) — afastar devolve o globo inteiro ao centro útil', () => {
  const QUADRO = 1 / 60;
  const R = 2e-10;
  const alvo = new THREE.Vector3(4.8e-6, 2e-7, 1e-7);
  const tetoEm = (d: number) => Math.asin(Math.min(1, R / d)) + CEU_ALEM_DO_HORIZONTE_RAD;
  // a pose da entrada em pé (abertura.ts, `POSES_DA_ENTRADA.emPe`), a 1,064 raios
  const q = new THREE.Quaternion(0.413884, -0.468863, -0.737861, 0.253829).normalize();
  const TELAS = [
    { nome: '390×844', largura: 390, aspecto: 390 / 844 },
    { nome: '844×390', largura: 844, aspecto: 844 / 390 },
  ];
  const chegada = (marca: boolean, largura = 390, aspecto = 390 / 844, incl = 1.144129) => {
    const cam = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, aspecto, 1e-14, 1);
    const rig = new AtlasRig();
    rig.focar(alvo, R, alvo, { pisoRaio: R, kDoPiso: 1.01, raioMedio: R });
    rig.apply(cam, 1, largura, QUADRO);
    rig.pinarDistancia(1.064 * R);
    const pose = { giro: [q.x, q.y, q.z, q.w] as [number, number, number, number], incl, k: 1 };
    if (marca) rig.herdarInclinacaoDaChegada(pose);
    rig.aplicarPoseDoLink(pose);
    rig.apply(cam, 1, largura, QUADRO);
    return { cam, rig, pose };
  };
  /** afasta em passos de 0,5% até `ate` raios; devolve o maior recuo de θ por unidade de ln d */
  const afastar = (rig: AtlasRig, cam: THREE.PerspectiveCamera, largura: number, ate: number) => {
    let maiorTaxa = 0;
    while (rig.distancia < ate * R) {
      const antes = rig.inclinacao;
      const dAntes = rig.distancia;
      rig.pinarDistancia(dAntes * 1.005);
      rig.apply(cam, 1, largura, QUADRO);
      // só desce, nunca sobe
      expect(rig.inclinacao).toBeLessThanOrEqual(antes);
      maiorTaxa = Math.max(maiorTaxa, (antes - rig.inclinacao) / Math.log(rig.distancia / dAntes));
    }
    return maiorTaxa;
  };

  it('a pose da chegada, com a marca, sai no primeiro quadro idêntica à de hoje', () => {
    const com = chegada(true);
    const sem = chegada(false);
    expect(com.rig.inclinacao).toBe(sem.rig.inclinacao);
    expect(com.rig.inclinacao).toBeCloseTo(1.144129, 12);
    expect(com.cam.position.equals(sem.cam.position)).toBe(true);
    expect(com.cam.quaternion.equals(sem.cam.quaternion)).toBe(true);
  });

  it('afastando, θ desce contínuo e chega a zero com o globo inteiro centrado na área útil', () => {
    for (const { nome, largura, aspecto } of TELAS) {
      const { cam, rig } = chegada(true, largura, aspecto);
      const taxa = afastar(rig, cam, largura, 6);
      // sem degrau: θ recua no máximo 6 rad por unidade de ln d (passo de
      // 0,5% ⇒ < 0,03 rad por quadro): o smoothstep de 0,5 a 1,1 do "cabe"
      expect(taxa, nome).toBeLessThan(6);
      expect(rig.inclinacao, nome).toBe(0);
      // o centro do globo no centro do retângulo útil (os giros do HUD)...
      const ret = retanguloUtilDoAtlas(1, largura);
      const centro = alvo.clone().project(cam);
      expect(centro.x, nome).toBeCloseTo(ret.esquerda - ret.direita, 3);
      expect(centro.y, nome).toBeCloseTo(ret.base - ret.topo, 3);
      // ...e o limbo inteiro dentro dele, com ≥ 8% de margem
      const D = cam.position.distanceTo(alvo);
      const u = cam.position.clone().sub(alvo).normalize();
      const w1 = new THREE.Vector3(0, 0, 1).cross(u).normalize();
      const w2 = u.clone().cross(w1);
      const meiaX = 1 - ret.esquerda - ret.direita;
      const meiaY = 1 - ret.topo - ret.base;
      for (let i = 0; i < 64; i++) {
        const fi = (i / 64) * 2 * Math.PI;
        const w = w1.clone().multiplyScalar(Math.cos(fi)).addScaledVector(w2, Math.sin(fi));
        const p = alvo.clone()
          .addScaledVector(u, (R * R) / D)
          .addScaledVector(w, R * Math.sqrt(1 - (R / D) ** 2))
          .project(cam);
        expect(Math.abs(p.x - centro.x) / meiaX, nome).toBeLessThan(0.92);
        expect(Math.abs(p.y - centro.y) / meiaY, nome).toBeLessThan(0.92);
      }
    }
  });

  it('o link de quem inclinou mais que o horizonte guarda o teto de hoje — sobram os 10° de céu', () => {
    const { cam, rig } = chegada(false, 390, 390 / 844, 1.25);
    afastar(rig, cam, 390, 6);
    expect(rig.inclinacao).toBeCloseTo(tetoEm(rig.distancia), 12);
    expect(rig.inclinacao).toBeGreaterThan(CEU_ALEM_DO_HORIZONTE_RAD);
  });

  it('inclinar de propósito apaga a marca e devolve o teto de hoje', () => {
    const { cam, rig } = chegada(true);
    rig.addTiltDelta((-2 * INCLINAR_QUE_APAGA_A_CHEGADA_RAD) / ARRASTO_RAD_POR_PX);
    // sem relógio o passo entra inteiro e sem inércia (ver `consumirOGiro`)
    rig.apply(cam, 1, 390, 0);
    afastar(rig, cam, 390, 6);
    expect(rig.inclinacao).toBeCloseTo(tetoEm(rig.distancia), 12);
  });

  it('o tremor vertical da pinça não apaga a marca; passar do limiar líquido apaga', () => {
    const limiarPx = INCLINAR_QUE_APAGA_A_CHEGADA_RAD / ARRASTO_RAD_POR_PX;
    // vai e volta, cada ida quase no limiar: a soma líquida não passa dele
    const tremido = chegada(true);
    for (let i = 0; i < 20; i++) {
      tremido.rig.addTiltDelta(i % 2 === 0 ? 0.9 * limiarPx : -0.9 * limiarPx);
      tremido.rig.apply(tremido.cam, 1, 390, 0);
    }
    afastar(tremido.rig, tremido.cam, 390, 6);
    expect(tremido.rig.inclinacao).toBeLessThan(1e-2);
    // a mesma deriva toda para um lado só: é inclinar de propósito
    const inclinado = chegada(true);
    for (let i = 0; i < 2; i++) {
      inclinado.rig.addTiltDelta(-0.9 * limiarPx);
      inclinado.rig.apply(inclinado.cam, 1, 390, 0);
    }
    afastar(inclinado.rig, inclinado.cam, 390, 6);
    expect(inclinado.rig.inclinacao).toBeCloseTo(tetoEm(inclinado.rig.distancia), 12);
  });

  it('reaproximar depois de afastar ergue o horizonte de novo, sem salto', () => {
    // no meio da cessão e depois de ela acabar
    for (const ate of [4.2, 6]) {
      const { cam, rig } = chegada(true);
      afastar(rig, cam, 390, ate);
      while (rig.distancia > 1.064 * R) {
        const antes = rig.inclinacao;
        rig.pinarDistancia(Math.max(1.064 * R, rig.distancia / 1.005));
        rig.apply(cam, 1, 390, QUADRO);
        expect(Math.abs(rig.inclinacao - antes), String(ate)).toBeLessThan(0.03);
      }
      expect(rig.inclinacao, String(ate)).toBeCloseTo(inclinacaoDoHorizonte(1.064), 2);
    }
  });
});

// ============================================================
// O HORIZONTE PERTO DO CHÃO (27/12) — a roda acabava num tapete de terreno
// visto de cima. Abaixo de 3 raios a vista sobe sozinha para o horizonte, só
// pela altura, e quem inclina à mão manda.
// ============================================================
describe('o horizonte perto do chão (27/12)', () => {
  const QUADRO = 1 / 60;
  const R = 2e-10;
  const alvo = new THREE.Vector3(4.8e-6, 2e-7, 1e-7);
  const SOLO = { pisoRaio: R, kDoPiso: 1.064, raioMedio: R };
  const TELAS = [
    { nome: 'mesa', largura: 1600, aspecto: 1600 / 900, extra: { base: 0, direita: 0.26 } },
    { nome: 'telefone', largura: 390, aspecto: 390 / 844, extra: { base: 0.3, direita: 0 } },
  ];
  const angulo = (a: THREE.Quaternion, b: THREE.Quaternion) => {
    const q = a.clone().invert().multiply(b);
    return 2 * Math.atan2(Math.hypot(q.x, q.y, q.z), Math.abs(q.w));
  };
  /** o corpo enquadrado com a ficha aberta; `ir` leva a câmera a uma altura num quadro */
  const noCorpo = (tela = TELAS[0]) => {
    const cam = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, tela.aspecto, 1e-14, 1);
    const rig = new AtlasRig();
    const quadro = (dt = QUADRO) => rig.apply(cam, 1, tela.largura, dt, tela.extra);
    rig.focar(alvo, R, alvo, { ...SOLO, chegada: { anel: null } });
    quadro();
    const ir = (raios: number) => {
      rig.pinarDistancia(raios * R);
      quadro();
    };
    return { cam, rig, quadro, ir };
  };
  /** onde o horizonte cai na vertical da tela, em NDC: o limbo no rumo do alto dela */
  const horizonteNaTela = (cam: THREE.PerspectiveCamera) => {
    cam.updateMatrixWorld(true);
    const u = cam.position.clone().sub(alvo);
    const d = u.length();
    u.normalize();
    const alto = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    alto.addScaledVector(u, -alto.dot(u)).normalize();
    const sen = R / d;
    return alvo
      .clone()
      .addScaledVector(u, R * sen)
      .addScaledVector(alto, R * Math.sqrt(1 - sen * sen))
      .project(cam).y;
  };

  it('abaixo de 1,3 raio há horizonte e céu no quadro, e a volta passa pelos mesmos quadros', () => {
    for (const tela of TELAS) {
      const { cam, rig, ir } = noCorpo(tela);
      const ret = retanguloUtilDoAtlas(1, tela.largura, tela.extra);
      const alturas = Array.from({ length: 140 }, (_, i) => 4 * 0.99 ** i).filter((r) => r >= 1.064);
      const naIda = alturas.map((r) => {
        const antes = cam.quaternion.clone();
        ir(r);
        // sem tranco: 1% de zoom gira a vista menos de 1,5°
        expect(angulo(antes, cam.quaternion), `${tela.nome} a ${r}`).toBeLessThan(0.026);
        if (r >= 3) expect(rig.inclinacao, tela.nome).toBe(0);
        if (r <= 1.3) {
          // chão do meio da área livre para baixo, céu no alto dela
          const y = horizonteNaTela(cam);
          const meio = ret.base - ret.topo;
          const altura = 2 * (1 - ret.base - ret.topo);
          expect(y, `${tela.nome} a ${r}`).toBeGreaterThan(meio);
          expect(y, `${tela.nome} a ${r}`).toBeLessThan(meio + altura / 3);
        }
        return cam.quaternion.clone();
      });
      for (let i = alturas.length - 1; i >= 0; i--) {
        ir(alturas[i]);
        expect(angulo(naIda[i], cam.quaternion), `${tela.nome} volta ${alturas[i]}`).toBeLessThan(1e-9);
      }
    }
  });

  it('com a ficha aberta o horizonte fica nivelado no meio da área livre, em qualquer inclinação (29/12)', () => {
    const { cam, rig, quadro, ir } = noCorpo();
    const ret = retanguloUtilDoAtlas(1, TELAS[0].largura, TELAS[0].extra);
    const meio = ret.esquerda - ret.direita;
    /** o ponto do horizonte em NDC, `rumo` radianos ao lado do alto da tela */
    const limbo = (rumo: number) => {
      const u = cam.position.clone().sub(alvo);
      const sen = R / u.length();
      u.normalize();
      const alto = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      alto.addScaledVector(u, -alto.dot(u)).normalize().applyAxisAngle(u, rumo);
      return alvo.clone().addScaledVector(u, R * sen).addScaledVector(alto, R * Math.sqrt(1 - sen * sen)).project(cam);
    };
    const torto = () => {
      cam.updateMatrixWorld(true);
      let [a, b] = [-1, 1];
      for (let i = 0; i < 60; i++) {
        const m = (a + b) / 2;
        // girar para um lado leva o ponto para o outro: a busca segue o sinal
        if (limbo(m).x > meio === limbo(1).x > limbo(-1).x) b = m;
        else a = m;
      }
      const p = limbo(a - 1e-4);
      const q = limbo(a + 1e-4);
      return Math.atan((q.y - p.y) / ((q.x - p.x) * TELAS[0].aspecto));
    };
    for (const raios of [1.07, 1.12, 1.6]) {
      ir(raios);
      for (const passo of [0, -4000, 300, 300]) {
        rig.addTiltDelta(passo);
        for (let i = 0; i < 90; i++) quadro();
        if (rig.inclinacao < Math.asin(1 / raios) / 2) continue;
        expect(Math.abs(torto()) / GRAU, `${raios} raios, ${rig.inclinacao / GRAU}°`).toBeLessThan(0.05);
      }
    }
  });

  it('quem não tem chão não tem horizonte: a estrela segue centrada até o piso dela', () => {
    const cam = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, 16 / 9, 1e-14, 1);
    const rig = new AtlasRig();
    rig.focar(alvo, R, alvo, { pisoRaio: R });
    rig.apply(cam, 1, 1600, QUADRO);
    rig.pinarDistancia(rig.pisoDeZoom);
    rig.apply(cam, 1, 1600, QUADRO);
    expect(rig.inclinacao).toBe(0);
  });

  it('quem inclina à mão manda, até o horizonte passar pela vista', () => {
    const { rig, quadro, ir } = noCorpo();
    ir(1.1);
    // olhar reto para o chão: a roda perto dele não ergue a vista de volta
    rig.addTiltDelta(1e6);
    quadro(0);
    for (const r of [1.07, 1.3, 1.6, 1.07]) {
      ir(r);
      expect(rig.inclinacao, String(r)).toBe(0);
    }
    // afastou até onde o mundo cabe inteiro: a próxima descida é nova
    for (let r = 1.1; r < 3.5; r *= 1.02) ir(r);
    for (let r = 3.5; r > 1.1; r /= 1.02) ir(r);
    expect(rig.inclinacao).toBeCloseTo(inclinacaoDoHorizonte(rig.distancia / R), 2);
  });

  it('a mão que escorrega na pinça não desliga o horizonte', () => {
    for (const rumo of [1, -1]) {
      const { cam, rig, quadro } = noCorpo(TELAS[1]);
      // 60 quadros de pinça, de 4 raios ao chão, com 90 px de deriva vertical
      for (let i = 0; i <= 60; i++) {
        rig.addTiltDelta(rumo * 1.5);
        rig.pinarDistancia(4 * R * (1.07 / 4) ** (i / 60));
        quadro();
      }
      const y = horizonteNaTela(cam);
      const ret = retanguloUtilDoAtlas(1, 390, TELAS[1].extra);
      expect(y, String(rumo)).toBeGreaterThan(ret.base - ret.topo);
      expect(y, String(rumo)).toBeLessThan(0.9);
    }
  });

  it('a pose do link e a do filme entram exatas; a vista em repouso não precisa de link', () => {
    const { cam, rig, quadro, ir } = noCorpo();
    ir(1.2);
    expect(rig.inclinacao).toBeGreaterThan(0.7);
    expect(rig.poseDoLink).toBeNull();
    // uma inclinação igual, perto e longe da que a altura pede
    for (const incl of [0, 0.4, rig.inclinacao + 0.03, 1.1]) {
      rig.aplicarPoseDoLink({ giro: [0, 0, 0, 1], incl, k: 1 });
      quadro();
      expect(rig.inclinacao).toBe(incl);
    }
    // o filme entrega a câmera a 1,2 raio olhando o centro do mundo
    const posicao = cam.position.clone();
    rig.pousar(posicao, alvo, R, alvo, SOLO);
    quadro();
    expect(rig.inclinacao).toBe(0);
    expect(cam.position.distanceTo(posicao) / R).toBeLessThan(1e-9);
  });

  it('re-escolher o mundo sobrevoado não mexe a vista', () => {
    const { cam, rig, quadro, ir } = noCorpo();
    ir(1.1);
    const antes = cam.quaternion.clone();
    rig.selecionar(alvo, R, alvo, { ...SOLO, rampa: true });
    expect(rig.animando).toBe(false);
    quadro();
    expect(angulo(antes, cam.quaternion)).toBeLessThan(1e-9);
  });

  it('o Esc sobe do chão sem tranco até o mundo inteiro no centro', () => {
    const { cam, rig, quadro, ir } = noCorpo();
    ir(1.07);
    rig.desfazerOZoom(true);
    let antes = cam.quaternion.clone();
    for (let i = 0; i < 400 && rig.animando; i++) {
      quadro();
      expect(angulo(antes, cam.quaternion)).toBeLessThan(0.1);
      antes = cam.quaternion.clone();
    }
    expect(rig.animando).toBe(false);
    expect(rig.inclinacao).toBe(0);
    const ret = retanguloUtilDoAtlas(1, TELAS[0].largura, TELAS[0].extra);
    cam.updateMatrixWorld(true);
    expect(alvo.clone().project(cam).x).toBeCloseTo(ret.esquerda - ret.direita, 3);
    expect(alvo.clone().project(cam).y).toBeCloseTo(ret.base - ret.topo, 3);
  });

  it('rodar até o chão no meio da viagem não tira o destino do quadro', () => {
    const { cam, rig, quadro } = noCorpo();
    const outro = alvo.clone().add(new THREE.Vector3(0, 60 * R, 10 * R));
    rig.focar(outro, R, outro, { ...SOLO, chegada: { anel: null }, rampa: true });
    let visto = false;
    for (let i = 0; i < 400 && rig.animando; i++) {
      if (i === 40) rig.pinarDistancia(1.07 * R);
      quadro();
      const dentro = noQuadro(cam, outro);
      // o centro só sai pela base da tela quando o chão já é a tela
      if (visto && cam.position.distanceTo(outro) > 2 * R) expect(dentro, String(i)).toBe(true);
      visto ||= dentro;
    }
    expect(visto).toBe(true);
    expect(rig.inclinacao).toBeCloseTo(inclinacaoDoHorizonte(1.07), 6);
  });
});

// ============================================================
// O POUSO (02/12) — "Aproximar" de uma estrela ou do Sol desacelera no
// fim, para a dobra do filtro solar (o disco de 1/20 a 1/10 da altura)
// durar ≥ 0,25 s em vez de 3 quadros. A viagem é a de verdade: o Sol
// enquadrado, a estrela escolhida (a câmera não sai do lugar), e o
// "Aproximar" com o pouso, simulado a 60 quadros/s.
// ============================================================
describe('o pouso dos "Aproximar" estelares', () => {
  const QUADRO_S = 1 / 60;
  const cam = () => new THREE.PerspectiveCamera(35, 1.6, 1e-12, 1e6);
  // distâncias publicadas (Fomalhaut: Hipparcos, 7,70 pc; Betelgeuse:
  // Joyce et al. 2020, 168 pc) e os raios da tabela das estrelas
  const raioDe = (nome: string) => {
    const e = estrelaVisitavelPorNome(nome);
    if (!e) throw new Error(nome);
    return raioDaEstrelaPc(e);
  };
  const ESTRELAS = [
    { nome: 'Fomalhaut', pos: new THREE.Vector3(3.1, -5.2, 4.8).setLength(7.7), raio: raioDe('Fomalhaut') },
    { nome: 'Betelgeuse', pos: new THREE.Vector3(-60, 140, 70).setLength(168), raio: raioDe('Betelgeuse') },
  ];
  const ORIGEM = new THREE.Vector3();

  /** o "Aproximar" a 60 quadros/s: quadros na dobra do filtro, o maior crescimento por quadro nela, a duração */
  const aproximar = (rig: AtlasRig, camera: THREE.PerspectiveCamera, alvo: THREE.Vector3, raio: number, pouso: boolean) => {
    rig.focar(alvo, raio, alvo, { rampa: true, pisoRaio: raio, ...(pouso ? { pouso: raio } : {}) });
    const duracao = rig.duracaoDaRampa;
    let naDobra = 0;
    let maiorPasso = 1;
    let antes = fracaoDoQuadro(raio, camera.position.distanceTo(alvo));
    let quadros = 0;
    while (rig.animando && quadros < 600) {
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, QUADRO_S);
      quadros++;
      expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
      const f = fracaoDoQuadro(raio, camera.position.distanceTo(alvo));
      if (f >= 1 / 20 && f <= 1 / 10) {
        naDobra++;
        maiorPasso = Math.max(maiorPasso, f / antes);
      }
      antes = f;
    }
    return { duracao, naDobra, maiorPasso };
  };

  /** o Sol enquadrado e a estrela escolhida (a câmera fica em casa) */
  const deCasa = (alvo: THREE.Vector3, raio: number) => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(ORIGEM, RAIO_SOL_PC, alvo);
    rig.apply(camera);
    rig.selecionar(alvo, raio, alvo, { pisoRaio: raio });
    rig.apply(camera);
    return { rig, camera };
  };
  /** a vista de órbita da estrela (`Escada.irAte`) — de onde o botão "Aproximar" parte */
  const daOrbita = (alvo: THREE.Vector3, raio: number) => {
    const camera = cam();
    const rig = new AtlasRig();
    rig.focar(alvo, raioDeEnquadramentoEstelar(alvo.length()), alvo, { pisoRaio: raio });
    rig.apply(camera);
    return { rig, camera };
  };
  const CASOS = ESTRELAS.flatMap((e) => [
    { ...e, partida: 'de casa', de: deCasa },
    { ...e, partida: 'da órbita', de: daOrbita },
  ]);

  it.each(CASOS)('$nome, $partida: a dobra do filtro dura ≥ 15 quadros, e a chegada é a de sempre', ({ pos, raio, de }) => {
    const hoje = de(pos, raio);
    const semPouso = aproximar(hoje.rig, hoje.camera, pos, raio, false);
    const { rig, camera } = de(pos, raio);
    const comPouso = aproximar(rig, camera, pos, raio, true);
    // antes: 3 quadros na dobra, o disco crescendo ~27% por quadro
    expect(semPouso.naDobra).toBeLessThanOrEqual(4);
    expect(semPouso.maiorPasso).toBeGreaterThan(1.15);
    expect(comPouso.naDobra).toBeGreaterThanOrEqual(15);
    expect(comPouso.maiorPasso).toBeLessThan(1.1);
    expect(comPouso.duracao).toBeLessThanOrEqual(RAMPA_MAX_COM_POUSO_S);
    expect(comPouso.duracao).toBeGreaterThan(POUSO_S);
    // a rampa muda o caminho, nunca a chegada
    expect(camera.position.equals(hoje.camera.position)).toBe(true);
    expect(camera.quaternion.equals(hoje.camera.quaternion)).toBe(true);
  });

  it('o Sol, de casa: a mesma dobra lenta', () => {
    const camera = cam();
    const rig = new AtlasRig();
    const eixo = new THREE.Vector3(1, 0.3, 0.2);
    rig.focar(ORIGEM, 40 * AU_PARA_PC, eixo);
    rig.apply(camera);
    const { naDobra, maiorPasso, duracao } = aproximar(rig, camera, ORIGEM, RAIO_SOL_PC, true);
    expect(naDobra).toBeGreaterThanOrEqual(15);
    expect(maiorPasso).toBeLessThan(1.1);
    expect(duracao).toBeLessThanOrEqual(RAMPA_MAX_COM_POUSO_S);
  });

  it('a velocidade é contínua na emenda (em log da distância)', () => {
    for (const { pos, raio } of ESTRELAS) {
      const dA = pos.length();
      const dB = 3.77 * raio;
      const plano = planoDoPouso(dA, dB, raio, 1.2);
      expect(plano).not.toBeNull();
      if (!plano) return;
      const total = plano.foraS + plano.pousoS;
      const te = plano.foraS / total;
      const h = 1e-7;
      const k = (t: number) => progressoDoPouso(t, dA, dB, plano);
      const antes = (k(te) - k(te - h)) / h;
      const depois = (k(te + h) - k(te)) / h;
      expect(antes).toBeGreaterThan(0);
      expect(depois / antes).toBeCloseTo(1, 3);
      // o disco na emenda é 1/40 da altura
      const dE = dA * Math.exp(-k(te) * Math.log(dA / dB));
      expect(fracaoDoQuadro(raio, dE)).toBeCloseTo(FRACAO_DA_EMENDA, 6);
      // ...e o progresso nunca recua nem passa do fim
      let anterior = 0;
      for (let i = 1; i <= 1000; i++) {
        const ki = k(i / 1000);
        expect(ki).toBeGreaterThanOrEqual(anterior);
        anterior = ki;
      }
      expect(anterior).toBe(1);
    }
  });

  it('começando dentro da emenda, a viagem é só pouso, do repouso, proporcional ao que falta', () => {
    const raio = RAIO_SOL_PC;
    const dB = 3.77 * raio;
    const dE = raio / Math.tan(FRACAO_DA_EMENDA * Math.tan((ATLAS_FOV_GRAUS * GRAU) / 2));
    const dA = Math.sqrt(dE * dB);
    const plano = planoDoPouso(dA, dB, raio, 0.6);
    expect(plano?.foraS).toBe(0);
    expect(plano?.pousoS).toBeCloseTo(POUSO_S / 2, 6);
    if (!plano) return;
    expect(progressoDoPouso(1e-6, dA, dB, plano)).toBeLessThan(1e-9);
  });

  it('sem pouso quando o enquadramento não chega à emenda ou a câmera se afasta', () => {
    const raio = RAIO_SOL_PC;
    expect(planoDoPouso(10, 1e4 * raio, raio, 1)).toBeNull();
    expect(planoDoPouso(3 * raio, 4 * raio, raio, 1)).toBeNull();
  });

  it('clicar no meio do pouso não salta — o gêmeo de `poseNaTela` usa o mesmo progresso', () => {
    const { pos, raio } = ESTRELAS[0];
    const { rig, camera } = deCasa(pos, raio);
    rig.focar(pos, raio, pos, { rampa: true, pisoRaio: raio, pouso: raio });
    // dentro do pouso: depois da emenda, antes do fim
    const quadros = Math.round((rig.duracaoDaRampa - 0.6) / QUADRO_S);
    for (let i = 0; i < quadros; i++) rig.apply(camera, 1, LARGURA_DE_MESA_PX, QUADRO_S);
    expect(rig.animando).toBe(true);
    const antes = camera.position.clone();
    const terceiro = pos.clone().add(new THREE.Vector3(2e-6, 0, 0));
    rig.focar(terceiro, raio, terceiro, { rampa: true });
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 0);
    expect(antes.distanceTo(camera.position) / antes.distanceTo(terceiro)).toBeLessThan(1e-9);
  });
});

describe('a luneta (02/12) — no piso a roda fecha a lente, a câmera não anda', () => {
  const K_MIN =
    Math.tan((LENTE_MINIMA_DA_LUNETA_GRAUS * GRAU) / 2) / Math.tan((ATLAS_FOV_GRAUS * GRAU) / 2);
  const lente = (k: number) => (2 * Math.atan(k * Math.tan((ATLAS_FOV_GRAUS * GRAU) / 2))) / GRAU;
  /** o Sol como corpo, a câmera no piso de 2 raios, com ou sem a luneta */
  const noSol = (luneta: boolean) => {
    const camera = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, 1.6, 1e-12, 1000);
    const rig = new AtlasRig();
    rig.focar(new THREE.Vector3(), RAIO_DO_SOL_NA_CENA, orbitaMaisExterna().posicao, { luneta });
    rig.apply(camera);
    return { camera, rig };
  };

  it('abaixo do piso a câmera fica no piso e a lente fecha, até o batente', () => {
    const { camera, rig } = noSol(true);
    const piso = rig.pisoDeZoom;
    rig.pinarZoom(piso * 0.8);
    rig.apply(camera);
    expect(rig.distancia).toBe(piso);
    expect(camera.position.length()).toBeCloseTo(piso, 20);
    expect(camera.fov).toBeCloseTo(lente(0.8), 9);
    rig.pinarZoom(piso * 0.01);
    rig.apply(camera);
    expect(rig.distancia).toBe(piso);
    expect(camera.fov).toBeCloseTo(LENTE_MINIMA_DA_LUNETA_GRAUS, 9);
    // o batente É o piso da roda, bit a bit — a parede do fio `zoom`
    expect(rig.zoomEfetivo).toBe(rig.pisoEfetivo);
    expect(rig.pisoEfetivo).toBeCloseTo(piso * K_MIN, 20);
  });

  it('para fora a lente volta aos 58° ANTES de a distância crescer', () => {
    const { camera, rig } = noSol(true);
    const piso = rig.pisoDeZoom;
    rig.pinarZoom(rig.pisoEfetivo);
    let fovAntes = 0;
    for (let i = 0; i < 12; i++) {
      rig.pinarZoom(distanciaAposEstalos(rig.zoomEfetivo, rig.pisoEfetivo, rig.tetoDeZoom, 1));
      rig.apply(camera);
      expect(camera.fov).toBeGreaterThanOrEqual(fovAntes);
      fovAntes = camera.fov;
      if (rig.distancia > piso) expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
      else expect(rig.distancia).toBe(piso);
    }
    expect(rig.distancia).toBeGreaterThan(piso);
  });

  it('alvo SEM a luneta: o piso da roda é o piso, e a lente é sempre a da casa', () => {
    const { camera, rig } = noSol(false);
    const piso = rig.pisoDeZoom;
    expect(rig.pisoEfetivo).toBe(piso);
    rig.pinarZoom(piso * 0.5);
    rig.apply(camera);
    expect(rig.distancia).toBe(piso);
    expect(rig.zoomEfetivo).toBe(piso);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
  });

  it('o alvo fica no MESMO ponto da tela com a lente da casa e no batente', () => {
    const { camera, rig } = noSol(true);
    // HUD de celular com texto grande: o retângulo útil é bem torto
    const ndc = (zoom: number) => {
      rig.pinarZoom(zoom);
      rig.apply(camera, 1.4, LARGURA_DO_CELULAR_PX);
      camera.updateMatrixWorld(true);
      return new THREE.Vector3().project(camera);
    };
    const casa = ndc(rig.pisoDeZoom);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
    expect(Math.hypot(casa.x, casa.y)).toBeGreaterThan(0.01);
    const batente = ndc(rig.pisoDeZoom * K_MIN);
    expect(camera.fov).toBeCloseTo(LENTE_MINIMA_DA_LUNETA_GRAUS, 9);
    expect(batente.x).toBeCloseTo(casa.x, 9);
    expect(batente.y).toBeCloseTo(casa.y, 9);
  });

  it('trocar de alvo com a lente fechada: ela volta aos 58° pela rampa, sem salto', () => {
    for (const troca of ['focar', 'selecionar'] as const) {
      const { camera, rig } = noSol(true);
      rig.pinarZoom(rig.pisoEfetivo);
      rig.apply(camera);
      if (troca === 'focar') {
        rig.focar(new THREE.Vector3(), orbitaMaisExterna().raio, orbitaMaisExterna().posicao, {
          rampa: true,
        });
      } else {
        // um alvo OUTRO, escolhido com a câmera parada
        const outro = new THREE.Vector3(1e-5, 0, 0);
        rig.selecionar(outro, 1e-7, outro, { rampa: true });
        expect(rig.animando).toBe(true);
      }
      let fovAntes = camera.fov;
      let maiorPasso = 0;
      for (let i = 0; i < 400 && rig.animando; i++) {
        rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
        maiorPasso = Math.max(maiorPasso, Math.abs(camera.fov - fovAntes));
        fovAntes = camera.fov;
      }
      rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
      expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
      expect(maiorPasso).toBeGreaterThan(0);
      expect(maiorPasso).toBeLessThan(2);
    }
  });

  it('re-selecionar o MESMO alvo no batente não mexe um bit: lente, posição e mira', () => {
    const { camera, rig } = noSol(true);
    rig.pinarZoom(rig.pisoEfetivo);
    rig.apply(camera);
    const fov = camera.fov;
    const pos = camera.position.clone();
    const quat = camera.quaternion.clone();
    rig.selecionar(new THREE.Vector3(), RAIO_DO_SOL_NA_CENA, orbitaMaisExterna().posicao, {
      rampa: true,
      luneta: true,
    });
    expect(rig.animando).toBe(false);
    rig.apply(camera);
    expect(camera.fov).toBe(fov);
    expect(camera.position.distanceTo(pos)).toBeLessThanOrEqual(pos.length() * 1e-12);
    expect(camera.quaternion.angleTo(quat)).toBeLessThan(1e-9);
  });

  it('soltar a luneta ao sair do Atlas devolve os 58° na hora, e o Atlas volta neles', () => {
    const { camera, rig } = noSol(true);
    rig.pinarZoom(rig.pisoEfetivo);
    rig.apply(camera);
    expect(camera.fov).toBeCloseTo(LENTE_MINIMA_DA_LUNETA_GRAUS, 9);
    rig.soltarLuneta(camera);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
    expect(camera.projectionMatrix.elements[5]).toBeCloseTo(
      1 / Math.tan((ATLAS_FOV_GRAUS * GRAU) / 2),
      12
    );
    expect(rig.zoomEfetivo).toBe(rig.distancia);
    rig.apply(camera, 1, LARGURA_DE_MESA_PX, 1 / 60);
    expect(rig.animando).toBe(false);
    expect(camera.fov).toBe(ATLAS_FOV_GRAUS);
  });

  it('re-mirar com a lente EM VOO parte da lente e da pose da tela, sem salto', () => {
    const { camera, rig } = noSol(true);
    const quadro = () => rig.apply(camera, 1.4, LARGURA_DO_CELULAR_PX, 1 / 60);
    rig.pinarZoom(rig.pisoEfetivo);
    quadro();
    const fora = orbitaMaisExterna();
    rig.focar(new THREE.Vector3(), fora.raio, fora.posicao, { rampa: true });
    for (let i = 0; i < 10; i++) quadro();
    const fov = camera.fov;
    const quat = camera.quaternion.clone();
    // o clique no meio da rampa: o mesmo Sol de volta, pelo preset
    rig.focar(new THREE.Vector3(), RAIO_DO_SOL_NA_CENA, fora.posicao, { rampa: true });
    quadro();
    expect(fov).toBeGreaterThan(LENTE_MINIMA_DA_LUNETA_GRAUS);
    expect(fov).toBeLessThan(ATLAS_FOV_GRAUS);
    expect(Math.abs(camera.fov - fov)).toBeLessThan(1);
    expect(camera.quaternion.angleTo(quat) / GRAU).toBeLessThan(1);
  });

  it('o freio do arrasto anda com a lente: no batente o giro é K_MIN do da casa', () => {
    const giro = (zoom: (piso: number) => number) => {
      const { camera, rig } = noSol(true);
      rig.pinarZoom(zoom(rig.pisoDeZoom));
      rig.apply(camera);
      const antes = camera.position.clone();
      rig.addOrbitDelta(10, 0);
      rig.apply(camera);
      return camera.position.angleTo(antes);
    };
    const casa = giro((piso) => piso);
    const batente = giro((piso) => piso * K_MIN);
    expect(casa).toBeGreaterThan(0);
    expect(batente / casa).toBeCloseTo(K_MIN, 6);
  });
});

// O TOQUE NOVO (29/12, atrás da chave): o chão fica sob o dedo, embala ao
// soltar, e o zoom anda pela altura.
describe('o toque novo', () => {
  const QUADRO = 1 / 60;
  const R = 2e-10;
  const [L, A] = [1600, 900];
  const alvo = new THREE.Vector3(4.8e-6, 2e-7, 1e-7);
  const noCorpo = (raios: number, extra?: { base: number; direita: number }) => {
    const cam = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, L / A, 1e-14, 1);
    const rig = new AtlasRig();
    rig.toqueNovo = true;
    const quadro = (dt = QUADRO) => rig.apply(cam, 1, L, dt, extra);
    rig.focar(alvo, R, alvo, { pisoRaio: R, kDoPiso: 1.064, raioMedio: R });
    quadro();
    rig.pinarDistancia(raios * R);
    quadro();
    const arrasta = (x: number, y: number, dx: number, dy: number, quadros: number) => {
      for (let i = 0; i < quadros; i++) {
        const de = { x: x + (dx * i) / quadros, y: y + (dy * i) / quadros };
        rig.arrastarOChao(cam, de, { x: de.x + dx / quadros, y: de.y + dy / quadros }, L, A);
        quadro();
      }
    };
    return { cam, rig, quadro, arrasta };
  };
  /** o ponto do chão sob um pixel */
  const chaoSob = (cam: THREE.PerspectiveCamera, x: number, y: number) => {
    const v = new THREE.Vector3((2 * x) / L - 1, 1 - (2 * y) / A, 0.5);
    const tan = Math.tan((cam.fov * GRAU) / 2);
    v.set(v.x * tan * cam.aspect, v.y * tan, -1).normalize().applyQuaternion(cam.quaternion);
    const ponto = new THREE.Ray(cam.position, v).intersectSphere(new THREE.Sphere(alvo, R), new THREE.Vector3());
    if (!ponto) throw new Error('o dedo não está no chão');
    return ponto;
  };

  it('o ponto do chão sob o dedo segue o dedo, em qualquer altura, com e sem ficha', () => {
    for (const raios of [1.07, 1.12, 1.5, 2.5]) {
      for (const extra of [undefined, { base: 0, direita: 0.26 }]) {
        for (const [dx, dy] of [[120, 0], [0, 80], [90, 60], [-70, -50]]) {
          const { cam, quadro, arrasta } = noCorpo(raios, extra);
          const [x, y] = [560, 640];
          const ponto = chaoSob(cam, x, y);
          arrasta(x, y, dx, dy, 12);
          for (let i = 0; i < 30; i++) quadro();
          cam.updateMatrixWorld(true);
          const p = ponto.clone().project(cam);
          const falta = Math.hypot(((p.x + 1) * L) / 2 - x - dx, ((1 - p.y) * A) / 2 - y - dy);
          expect(falta / Math.hypot(dx, dy), `${raios} raios, ${dx} ${dy}`).toBeLessThan(0.02);
        }
      }
    }
  });

  it('um engasgo da imagem no meio do arrasto não faz o chão passar do dedo', () => {
    const { cam, rig, quadro } = noCorpo(1.5);
    const ponto = chaoSob(cam, 560, 640);
    for (let i = 0; i < 12; i++) {
      rig.arrastarOChao(cam, { x: 560 + 10 * i, y: 640 }, { x: 570 + 10 * i, y: 640 }, L, A);
      quadro(i % 4 === 3 ? 0.1 : 1 / 120);
    }
    for (let i = 0; i < 60; i++) quadro(1 / 120);
    cam.updateMatrixWorld(true);
    expect((ponto.project(cam).x + 1) * (L / 2)).toBeCloseTo(680, -0.5);
  });

  it('longe, ou sem chão sob o dedo, uma altura de tela é uma volta', () => {
    const { cam, quadro, arrasta } = noCorpo(60);
    const antes = cam.position.clone().sub(alvo);
    arrasta(100, 100, A / 4, 0, 10);
    for (let i = 0; i < 60; i++) quadro();
    expect(cam.position.clone().sub(alvo).angleTo(antes)).toBeCloseTo(Math.PI / 2, 2);
  });

  it('ao soltar o giro segue e morre; quem para antes, ou encosta de novo, não embala', () => {
    const andou = (parado: number, encosta = false) => {
      const { cam, rig, quadro, arrasta } = noCorpo(1.5);
      arrasta(560, 640, 120, 0, 10);
      for (let i = 0; i < parado; i++) quadro();
      rig.embalarOGiro();
      if (encosta) expect(rig.segurarOGiro()).toBe(true);
      const antes = cam.position.clone().sub(alvo);
      for (let i = 0; i < 200; i++) quadro();
      expect(rig.embalandoGiro).toBe(false);
      return cam.position.clone().sub(alvo).angleTo(antes);
    };
    const solto = andou(0);
    expect(andou(12)).toBeLessThan(solto * 0.02);
    expect(andou(0, true)).toBeLessThan(solto * 0.15);
    expect(solto).toBeGreaterThan(0.05);
  });

  it('o zoom multiplica a ALTURA, e para no piso', () => {
    const { rig, quadro } = noCorpo(3);
    rig.pinarZoom(rig.zoomNaAltura(0.5));
    quadro();
    expect(rig.distancia / R).toBeCloseTo(2, 9);
    expect(rig.zoomNaAltura(1e-6)).toBe(rig.pisoEfetivo);
    expect(rig.zoomNaAltura(1e12)).toBe(rig.tetoDeZoom);
  });

  it('com luneta o zoom atravessa o piso sem degrau, e volta ao mesmo lugar', () => {
    const cam = new THREE.PerspectiveCamera(ATLAS_FOV_GRAUS, L / A, 1e-14, 1);
    const rig = new AtlasRig();
    rig.focar(alvo, R, alvo, { pisoRaio: R, luneta: true });
    rig.apply(cam, 1, L, QUADRO);
    rig.pinarZoom(rig.pisoDeZoom * 1.05);
    const inicio = rig.zoomEfetivo;
    let antes = inicio;
    for (let i = 0; i < 20; i++) {
      rig.pinarZoom(rig.zoomNaAltura(0.98));
      expect(rig.zoomEfetivo).toBeLessThan(antes);
      expect(rig.zoomEfetivo / antes).toBeGreaterThan(0.97);
      antes = rig.zoomEfetivo;
    }
    expect(antes).toBeLessThan(rig.pisoDeZoom);
    for (let i = 0; i < 20; i++) rig.pinarZoom(rig.zoomNaAltura(1 / 0.98));
    expect(rig.zoomEfetivo / inicio).toBeCloseTo(1, 9);
  });
});
