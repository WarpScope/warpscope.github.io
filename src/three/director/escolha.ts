// ============================================================
// A ESCOLHA DO ATLAS — o que o ponteiro apontou, e o que um segundo
// clique faz com isso. Quatro peças: o hit-test (`alvoNoPonto`, a lista
// ÚNICA de rótulos desenhados), a MEMÓRIA de um gesto só
// (`escolhaDoClique`), o clique simples que ESCOLHE sem mover a câmera
// (`selecionarNoPonto`) e o duplo que MERGULHA no escolhido
// (`mergulharNoEscolhido`) — mais o clique do VOO LIVRE (`tryVisit`),
// que usa o mesmo hit-test e VOA em vez de escolher.
//
// Morava em `escada.ts` (item 73, 22/08); a semântica é a mesma, linha
// a linha, e o director segue chamando as fachadas de 1 linha da escada.
// O corte é o §11: a escada é o DEGRAU (em que enquadramento se está e
// como se sobe e desce), esta peça é o GESTO (o que o dedo apontou).
//
// A FRONTEIRA, e ela é o que impede o corte de virar dois donos do
// mesmo estado: o trio do foco (`ver`/`focoEstrela`/`focoCorpoId`) e o
// pino do link continuam com UM escritor, a escada. Por isso
// `selecionarCorpo`/`selecionarPonto` — que são transições de estado
// DELA — ficaram lá, e daqui só se chamam.
// ============================================================
import * as THREE from 'three';
import type { Phase } from '../fases';
import type { StarsMeta } from '../config';
import { FOLGA_DO_DISCO_PX, proximidadeDoAssunto, type DiscoApontado, type StarLabel } from '../world/labels';
import { chegadaDoDestino } from '../../lib/destinosDaBusca';
import type { Rotulos } from './rotulos';
import type { Escada } from './escada';
import { ORIGEM } from '../cinematic/enquadramento';
import { CHAVE_DE_CORPO } from '../atlasConfig';
import { GAL } from '../world/baseGalactica';
import { raioDeEnquadramentoEstelar } from '../cinematic/atlasRig';
import type { LugarBuscavel } from '../../lib/buscaEstrelas';
import { CHAVE_DE_LUGAR, LUGARES_DA_BUSCA } from '../world/lugaresDoCeu';
import { CHAVE_DE_SONDA } from '../world/sondas';
import { CHAVE_DE_COMETA } from '../world/cometas';
import { CHAVE_DE_EXOPLANETA } from '../world/exoplanetas';

/** o que o clique lê de um alvo — do rótulo desenhado, ou do disco sem nome */
type AlvoApontado = Pick<StarLabel, 'key' | 'name'>;

/** o lugar do céu cujo rótulo tem esta chave, ou `undefined` */
const lugarDaChave = (chave: string): LugarBuscavel | undefined =>
  chave.startsWith(CHAVE_DE_LUGAR)
    ? LUGARES_DA_BUSCA.find((l) => l.id === chave.slice(CHAVE_DE_LUGAR.length))
    : undefined;

export class Escolha {
  /**
   * O QUE O ÚLTIMO CLIQUE SIMPLES ESCOLHEU — a memória de um gesto só,
   * e ela existe porque escolher RE-MIRA a câmera: entre o clique e o
   * `dblclick` a vista gira e o rótulo sai de baixo do dedo, então o
   * duplo clique não tem como reencontrá-lo pelo ponto (ver
   * `mergulharNoEscolhido`). `id` é um corpo do sistema; `pos`/`nome`
   * são uma estrela ou o centro galáctico. `null` = o último clique não
   * acertou rótulo nenhum, e aí não há para onde mergulhar.
   */
  private escolhaDoClique:
    | { id: string | null; pos: THREE.Vector3; nome: string; lugar?: LugarBuscavel }
    | null = null;

  /** a escada — as transições de estado que o gesto dispara moram lá */
  private readonly escada: Escada;
  /** os rótulos do céu — o clique lê a MESMA lista pelo getter `alvos` */
  private readonly rotulos: Rotulos;
  private readonly fios: {
    fase: () => Phase;
    meta: () => StarsMeta | undefined;
    /**
     * O HIT-TEST DA LINHA (item 120, F1 · L11) — a pergunta que
     * `Orbitas.corpoNoPonto` responde, feita SÓ quando os nomes não
     * acertaram nada (ver `alvoNoPonto`). Opcional porque nem todo dono
     * de `Escolha` tem uma camada de órbitas para perguntar — sem fio,
     * o comportamento é o de sempre.
     */
    corpoNaOrbita?: (x: number, y: number) => string | null;
    /** O DISCO sob o ponto (`discoNoPonto`) — só no Atlas, como a linha */
    discoNoPonto?: (x: number, y: number) => DiscoApontado | null;
    /** o tamanho da tela em px de CSS — para ler as caixas que o desenho julgou */
    tela: () => { largura: number; altura: number };
  };

  constructor(dono: {
    escada: Escada;
    rotulos: Rotulos;
    fios: Escolha['fios'];
  }) {
    this.escada = dono.escada;
    this.rotulos = dono.rotulos;
    this.fios = dono.fios;
  }

  // Os getters preservam os NOMES que o corpo dos métodos sempre usou.
  private get phase(): Phase {
    return this.fios.fase();
  }
  private get meta(): StarsMeta | undefined {
    return this.fios.meta();
  }

  /**
   * Clique curto no rótulo mais próximo. Duas fases, dois modos: no voo
   * livre a câmera VOA até lá; no Atlas ela ENQUADRA de onde estiver.
   *
   * SÓ O QUE ESTÁ NA TELA É ALVO (pendência 30, fechada em 2026-08-14).
   * Este laço lia a lista INTEIRA de rótulos projetados, e o desenho
   * (`LabelCanvas`) joga fora quase tudo dela no TETO do zoom do Atlas
   * (224 UA — a vista de abertura até 23/08, e desde o item 61 o lugar
   * aonde a roda leva): os dez corpos e as 21 luas projetam a menos de
   * 1% de tela uns dos outros, e só o Sol sobrevive à colisão. O
   * resultado medido era o defeito 1 do commit `51d7777` — clicar no
   * "SOL" escrito na tela enquadrava FOBOS, cujo rótulo invisível estava
   * 0,4% de tela mais
   * perto do ponteiro (Sol em 0,500/0,458; Marte, Fobos e Deimos
   * empilhados em 0,503/0,453). Eram duas listas onde tem de haver uma.
   *
   * O descarte é do `false` EXPLÍCITO e não do "não é `true`": quem
   * marca é o desenho, e sem canvas de rótulos na tela (nenhum quadro
   * desenhado ainda) a marca é `undefined` — aí vale a lista projetada,
   * que é o comportamento de sempre.
   */
  private alvoNoPonto(x: number, y: number): AlvoApontado | null {
    // O TEXTO É ALVO (07/09). O nome desenhado se estende dezenas de px
    // para o lado da âncora, e um nome longo passa do raio de 6% de
    // baixo — medido no juiz de a11y: a ponta de "Júpiter" ficava a 77 px
    // da âncora numa tela de 1200, e o clique ali não escolhia nada. A
    // caixa é a que o desenho julgou (`caixaDaDisputa`, em px de CSS), a
    // mesma que o juiz mede; o raio continua valendo para quem clica
    // perto da marca sem acertar a letra.
    const tela = this.fios.tela();
    const px = x * tela.largura;
    const py = y * tela.altura;
    for (const label of this.rotulos.alvos) {
      if (label.desenhado === false) continue;
      if (label.opacity < 0.15) continue;
      const c = label.caixaDaDisputa;
      if (c && px >= c.left && px <= c.right && py >= c.top && py <= c.bottom) return label;
    }
    let best: StarLabel | null = null;
    let bestD = 0.0035; // ~6% da tela ao quadrado
    for (const label of this.rotulos.alvos) {
      if (label.desenhado === false) continue;
      if (label.opacity < 0.15) continue;
      const dx = label.x - x;
      const dy = label.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = label;
      }
    }
    // O DISCO VALE O NOME DELE (30/12/2026): clicar no corpo que se vê é
    // clicar no nome, esteja ele escrito ou não. Dentro do disco ele ganha
    // do nome vizinho, salvo quando a MARCA de outro (a lua que passa na
    // frente) está sob o dedo; fora, só quando nenhum nome acertou.
    const disco = this.fios.discoNoPonto?.(x, y) ?? null;
    const chave = disco && !this.jaEORetrato(disco) ? disco.chave : undefined;
    if (disco?.dentro && chave !== undefined) {
      const naMarca =
        best && Math.hypot(best.x * tela.largura - px, best.y * tela.altura - py) <= FOLGA_DO_DISCO_PX;
      return naMarca ? best : { key: chave, name: chave };
    }
    if (best) return best;
    if (chave !== undefined) return { key: chave, name: chave };
    // NENHUM NOME ACERTOU — a pergunta que falta é a da LINHA (item 120,
    // F1 · L11): apontar/clicar o TRAÇO da órbita vale como apontar/
    // clicar o nome dela (§5g de `orbitas.ts`), mesmo com o rótulo
    // INVISÍVEL — é exatamente esse o caso que este fio existe para
    // cobrir, e por isso SEM os filtros de `desenhado`/`opacity` de cima.
    const id = this.fios.corpoNaOrbita?.(x, y);
    if (!id) return null;
    return this.rotulos.alvos.find((l) => l.key === CHAVE_DE_CORPO + id) ?? null;
  }

  /**
   * O corpo em foco que já enche o quadro não é alvo: escolhê-lo de novo não
   * leva a lugar nenhum, o duplo clique afastaria quem está de perto, e o
   * cursor viraria mãozinha sobre o globo inteiro.
   */
  private jaEORetrato(disco: DiscoApontado): boolean {
    const { largura, altura } = this.fios.tela();
    return (
      disco.chave === this.escada.chaveEmFoco &&
      proximidadeDoAssunto(disco.raioNdc, largura / altura) >= 1
    );
  }

  /**
   * O QUE ESTE PONTO APONTA — a CHAVE do rótulo sob o ponteiro, ou
   * `null`. O MESMO hit-test do clique, e leitura pura: nenhum estado se
   * mexe aqui.
   *
   * DOIS FREGUESES, UMA PERGUNTA: o cursor (item 111), que só quer saber
   * se há algo clicável, e o HOVER DA ÓRBITA (item 120, F1 · L11), que
   * precisa saber DE QUEM. Antes disto o método devolvia um `boolean` e
   * jogava fora justamente o nome — e o segundo freguês teria de refazer
   * a varredura para reencontrá-lo, com o risco clássico de duas listas
   * onde tem de haver uma (o defeito do "SOL" que enquadrava Fobos, ver
   * `alvoNoPonto`).
   */
  chaveApontada(x: number, y: number): string | null {
    return this.alvoNoPonto(x, y)?.key ?? null;
  }

  /**
   * O CLIQUE CURTO NO VOO LIVRE: a câmera VOA até o nome mais próximo.
   *
   * O ATLAS SAIU DAQUI em 22/08 (item 73): lá o clique passou a
   * ESCOLHER (`selecionarNoPonto`) e o duplo a MERGULHAR
   * (`mergulharNoEscolhido`), e cada gesto ganhou a sua porta. O ramo
   * dos CORPOS do sistema saiu junto — eles só têm rótulo dentro do
   * Atlas (`projectCorpos` só roda naquela fase), então aqui ele era
   * código sem caminho.
   */
  tryVisit(x: number, y: number) {
    if (this.phase !== 'free' || !this.meta) return;
    const best = this.alvoNoPonto(x, y);
    if (!best) return;
    if (best.key === 'sgr-a') {
      this.escada.irAte(GAL.GC_POS.clone(), 7, best.name, 'sagittarius-a');
      return;
    }
    const lugar = lugarDaChave(best.key);
    if (lugar) {
      this.escada.visitarLugar(lugar);
      return;
    }
    const star =
      best.key === 'sol-home'
        ? { n: 'Sol', x: 0, y: 0, z: 0 }
        : this.meta.named.find((s) => s.n === best.name);
    if (!star) return;
    this.escada.visitarEstrela(star);
  }

  /**
   * O DUPLO CLIQUE MERGULHA NO QUE O CLIQUE ESCOLHEU (item 73, 22/08) —
   * e ele NÃO refaz o hit-test, o que é a lição medida desta obra.
   *
   * Escolher RE-MIRA a câmera (a lei do Atlas é que a câmera olha o
   * alvo), então entre o primeiro clique e o `dblclick` a vista já girou
   * e o rótulo saiu de baixo do dedo: medido, um clique em Alnair na
   * abertura leva o rótulo dela para fora do quadro e põe Tiaki a meio
   * caminho do ponteiro. Refazer o hit-test aqui mergulharia no vizinho.
   *
   * Sem escolha guardada não há mergulho: um duplo clique no vazio não
   * pode descer num alvo que o visitante não apontou.
   */
  mergulharNoEscolhido() {
    if (this.phase !== 'atlas') return;
    const escolha = this.escolhaDoClique;
    if (!escolha) return;
    if (escolha.id !== null) {
      // O DESTINO COM CHEGADA PRÓPRIA (14/11) chega onde o cartão dele
      // chega — a mesma tabela que a busca lê (`chegadaDoDestino`)
      const raios = chegadaDoDestino(escolha.id);
      if (raios !== undefined) {
        this.escada.focarNoCorpo(escolha.id, 'corpo');
        if (raios) this.escada.pinarEmRaios(raios);
        return;
      }
      // o SOL tem os dois degraus e o mergulho pede o de baixo — o corpo
      // dele; `focarNoCorpo('sun')` sem `ver=` é a casa, que é o oposto
      if (escolha.id === 'sun') this.escada.focarNoCorpo('sun', 'corpo');
      else this.escada.focarNoCorpo(escolha.id);
      return;
    }
    // um lugar do céu: o enquadramento DELE (raio e vista) e, se o
    // destino desce ao corpo (Sagittarius A✱), o degrau de perto
    if (escolha.lugar) {
      this.escada.visitarLugar(escolha.lugar);
      if (chegadaDoDestino(escolha.lugar.id) !== undefined) this.escada.aproximarDoCorpo();
      return;
    }
    // uma estrela ou o centro galáctico: o enquadramento da D5, com
    // rampa — o `arriveDist` é do voo livre e o Atlas o ignora
    this.escada.irAte(escolha.pos.clone(), 0, escolha.nome);
  }

  /**
   * O CLIQUE SIMPLES NO ATLAS: ESCOLHE O ALVO E A CÂMERA NÃO SAI DO
   * LUGAR (item 73, plano §1). É a metade da queixa do dono que faltava
   * — *"nem conseguimos mais selecionar para onde vamos"* —, e o padrão
   * de toda fonte consultada: um clique escolhe, dois vão.
   *
   * Não há canal novo: `focoCorpoId` já É a seleção. O que muda é que a
   * troca de alvo passa por `AtlasRig.selecionar` (a pose preservada,
   * conta fechada) em vez de `focar` (o alvo novo no enquadramento
   * dele). Depois disso a roda mede a distância AO CORPO ESCOLHIDO, que
   * é a lei do modo.
   *
   * A ESTRELA E O CENTRO GALÁCTICO entram pelo mesmo caminho: eles são
   * alvos do rig como qualquer corpo, com o raio de enquadramento que a
   * D5 já lhes dá. O `sol-home` é a exceção declarada — ele só nasce a
   * mais de 0,12 pc de casa, onde "SOL" quer dizer voltar, e selecionar
   * o corpo do Sol a 2,6 pc de distância cairia direto no teto do zoom
   * (o sistema em quadro), ou seja MOVERIA a câmera. Um gesto que
   * promete não mover não pode ter um canto onde move.
   */
  selecionarNoPonto(x: number, y: number) {
    if (this.phase !== 'atlas' || !this.meta) return;
    this.escolhaDoClique = null;
    const best = this.alvoNoPonto(x, y);
    if (!best) return;
    if (best.key === 'sol-home') {
      this.escada.focarNoSistema();
      return;
    }
    // UMA SONDA (pilar 4): escolhe sem mover a câmera; o duplo clique
    // cai em `focarNoCorpo`, que a reconhece e a enquadra
    // (e UM COMETA, pela mesma porta: os dois são objetos pequenos)
    const chaveDoPequeno = best.key.startsWith(CHAVE_DE_SONDA)
      ? CHAVE_DE_SONDA
      : best.key.startsWith(CHAVE_DE_COMETA)
        ? CHAVE_DE_COMETA
        : best.key.startsWith(CHAVE_DE_EXOPLANETA)
          ? CHAVE_DE_EXOPLANETA
          : null;
    if (chaveDoPequeno) {
      const id = best.key.slice(chaveDoPequeno.length);
      this.escolhaDoClique = { id, pos: ORIGEM.clone(), nome: best.name };
      this.escada.selecionarSonda(id);
      return;
    }
    if (best.key.startsWith(CHAVE_DE_CORPO)) {
      const id = best.key.slice(CHAVE_DE_CORPO.length);
      this.escolhaDoClique = { id, pos: ORIGEM.clone(), nome: best.name };
      this.escada.selecionarCorpo(id);
      return;
    }
    if (best.key === 'sgr-a') {
      // o rótulo do centro É o lugar Sagittarius A✱ da busca, achado pelo
      // id e entregue à escada junto do nome: o mergulho vai pela porta
      // dele, e a chegada é a do destino. Sem lei própria, `visitarLugar`
      // cai no mesmo `irAte` de antes.
      const lugar = LUGARES_DA_BUSCA.find((l) => l.id === 'sagittarius-a');
      this.escolhaDoClique = { id: null, pos: GAL.GC_POS.clone(), nome: best.name, lugar };
      // o MESMO raio que o mergulho vai usar (`irAte` → D5): duas
      // réguas para o mesmo alvo fariam o `?d=` mudar de unidade entre
      // escolher e ir
      this.escada.selecionarPonto(
        GAL.GC_POS.clone(),
        raioDeEnquadramentoEstelar(GAL.GC_POS.length()),
        best.name,
        lugar
      );
      return;
    }
    // UM LUGAR DO CÉU: escolhe com o raio dele, sem mover a câmera
    const lugar = lugarDaChave(best.key);
    if (lugar?.raioPc) {
      const pos = new THREE.Vector3(lugar.x, lugar.y, lugar.z);
      this.escolhaDoClique = { id: null, pos, nome: best.name, lugar };
      this.escada.selecionarPonto(pos, lugar.raioPc, best.name, lugar);
      return;
    }
    const star = this.meta.named.find((s) => s.n === best.name);
    if (!star) return;
    const pos = new THREE.Vector3(star.x, star.y, star.z);
    this.escolhaDoClique = { id: null, pos, nome: star.n };
    this.escada.selecionarPonto(pos, raioDeEnquadramentoEstelar(pos.length()), star.n);
  }
}
