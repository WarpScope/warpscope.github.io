// ============================================================
// Rig de câmera — documentário espacial: zero tremor, banking
// vindo do roteiro, mira do roteiro (amaciada só nas juntas entre
// planos), pausar-e-olhar. E o voo
// livre no REFERENCIAL GALÁCTICO (o mesmo "norte" da viagem —
// era a diferença de norte que invertia o horizonte ao entrar).
// ============================================================
import * as THREE from 'three';
import { ArrastoDePonteiro } from '../arrastoDePonteiro';
import { DedosNaTela, EMPUXO_MAX, empuxoDosDedos } from '../dedosNaTela';
import { estalosDoGiro } from '../zoomDaRoda';
import { Journey } from './journey';

// Manter o polo galáctico no alto faz o plano da Via Láctea ler como
// uma faixa coerente, em vez de girar arbitrariamente entre shots.
const GALACTIC_NORTH = new THREE.Vector3(
  -0.867666149,
  -0.1980763734,
  0.4559837762
).normalize();
const GALACTIC_FACE_ON_UP = new THREE.Vector3(
  -0.0548755604,
  -0.8734370902,
  -0.4838350155
).normalize();

// base ortonormal ⊥ ao polo — os "leste/norte" do horizonte galáctico
const FRAME_A = new THREE.Vector3(0.0548755604, 0.8734370902, 0.4838350155); // anticentro
const FRAME_B = new THREE.Vector3().crossVectors(GALACTIC_NORTH, FRAME_A).normalize();

const _tmpV = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();
const _velMostrada = new THREE.Vector3();
const _passo = new THREE.Vector3();
const _eixo = new THREE.Vector3();

/**
 * O COMPASSO DA JUNTA: a constante de tempo da mola crítica que absorve,
 * numa troca de plano, a diferença de mira e de lente (e das velocidades
 * delas) entre o plano que acaba e o que começa. Crítica = sem
 * sobressinal; a meia-vida de um salto parado é ~0,34 s.
 */
const TAU_DA_JUNTA_S = 0.2;
/** o passo com que o rig lê a velocidade do plano novo no roteiro */
const EPS_DO_ROTEIRO_S = 1e-3;

/** a rotação que leva a direção `a` à `b`, como eixo × ângulo (rad) */
function rotacaoEntre(a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  out.crossVectors(a, b);
  const seno = out.length();
  if (seno < 1e-12) return out.set(0, 0, 0);
  return out.multiplyScalar(Math.atan2(seno, a.dot(b)) / seno);
}

/** `v` girado pelo vetor de rotação `r` (eixo × ângulo) */
function girarPor(v: THREE.Vector3, r: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const angulo = r.length();
  if (angulo < 1e-12) return out.copy(v);
  _tmpQ.setFromAxisAngle(_eixo.copy(r).multiplyScalar(1 / angulo), angulo);
  return out.copy(v).applyQuaternion(_tmpQ);
}

/**
 * Um passo exato da mola crítica x″ + 2x′/τ + x/τ² = 0 sobre `dt`:
 * x(t) = (x₀ + (v₀ + x₀/τ)·t)·e^(−t/τ). Devolve [x, v] no fim do passo.
 */
function passoDaMola(x: number, v: number, dt: number): [number, number] {
  const e = Math.exp(-dt / TAU_DA_JUNTA_S);
  const c = v + x / TAU_DA_JUNTA_S;
  return [(x + c * dt) * e, (v - (c * dt) / TAU_DA_JUNTA_S) * e];
}

/** O "CIMA" DE UM FILME: o polo dele no alto, cedendo a `poloFaceOn`
 *  (fixo, ⊥ ao polo) em visadas quase paralelas ao polo — evita o flip
 *  do lookAt. Os dois unitários. */
export function cimaDoFilme(
  polo: THREE.Vector3,
  poloFaceOn: THREE.Vector3,
  viewDir: THREE.Vector3,
  out: THREE.Vector3
): THREE.Vector3 {
  const faceOn = THREE.MathUtils.smoothstep(Math.abs(viewDir.dot(polo)), 0.86, 0.975);
  return out.copy(polo).lerp(poloFaceOn, faceOn).normalize();
}

/** up compartilhado viagem/voo: polo galáctico, cedendo ao eixo
 *  centro→Sol em visadas quase face-on (evita o flip do lookAt).
 *  Exportado para o juiz da coda (voltaParaCasa.test) reconstruir a
 *  câmera do rig com a MESMA função, não uma reescrita. */
export function galacticUp(viewDir: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  return cimaDoFilme(GALACTIC_NORTH, GALACTIC_FACE_ON_UP, viewDir, out);
}

/** o `poloFaceOn` de um polo qualquer: o polo cruzado com o eixo da base
 *  menos alinhado com ele (o cruzamento mais bem condicionado) */
function perpendicularAoPolo(polo: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const x = Math.abs(polo.x);
  const y = Math.abs(polo.y);
  const z = Math.abs(polo.z);
  out.set(0, 0, 0).setComponent(x <= y && x <= z ? 0 : y <= z ? 1 : 2, 1);
  return out.crossVectors(polo, out).normalize();
}

export class JourneyRig {
  private journey: Journey;
  /** o "cima" do filme em cartaz e o que ele cede nas visadas pelo polo
   *  (`cimaDoFilme`); sem `cima` declarado, as constantes galácticas */
  private polo = new THREE.Vector3();
  private poloFaceOn = new THREE.Vector3();
  private lookSm = new THREE.Vector3();
  /** a mira MOSTRADA — uma direção, NÃO um ponto em mundo. No mergulho
   *  a câmera anda milhares de pc por quadro; um ponto velho fica para
   *  trás e o olhar vira 180°. */
  private lookDir = new THREE.Vector3();
  /**
   * O DESVIO DA JUNTA: quanto a mira mostrada ainda difere da do roteiro
   * (eixo × ângulo) e a taxa com que isso muda. Nasce numa troca de
   * plano e a mola crítica o leva a zero; longe de uma junta ele é zero
   * e a câmera É o roteiro. A lente tem o seu par, em graus.
   */
  private desvio = new THREE.Vector3();
  private desvioVel = new THREE.Vector3();
  private desvioFov = 0;
  private desvioFovVel = 0;
  /** o quadro anterior do roteiro: plano, instante, mira e lente — é
   *  dele que a junta lê como a câmera vinha se movendo */
  private plano = -1;
  private tAnterior = 0;
  private first = true;
  /** o quadro mais alto que largo: vale a câmera `retrato` do plano */
  private emPe = false;
  /** olhar-ao-redor durante a pausa (radianos, decai sozinho no play) */
  private lookYaw = 0;
  private lookPitch = 0;
  /**
   * A LENTE DO VISITANTE no modo fotografia (item 100, fase 2 — a
   * variante (a) que ele escolheu: zoom contínuo que muda a lente).
   * Fator multiplicativo sobre o fov do ROTEIRO, vivo só na PAUSA;
   * no play decai sozinho para 1, no mesmo compasso do olhar — o
   * roteiro retoma a direção de fotografia sem salto. `reset()` (seek,
   * portal, captura) zera: link e foto são sempre a lente do script.
   * SEM SELO, por decisão dele em 29/08: nenhuma lente é "a real" —
   * "a realidade está nos olhos de quem vê".
   */
  private lenteFator = 1;
  /** o fator que a câmera usa: segue `lenteFator` em 0,2 s, para a roda
   *  fechar a lente num gesto contínuo e não aos degraus */
  private lenteFatorMostrado = 1;
  paused = false;

  /** o filme que o rig filma; sem argumento, o galáctico */
  constructor(journey: Journey = new Journey(), cima?: THREE.Vector3) {
    this.journey = journey;
    this.orientar(cima);
  }

  /** troca o filme: a junta entre planos não atravessa filmes, então o
   *  rig recomeça como num `seek` */
  carregar(journey: Journey, cima?: THREE.Vector3) {
    this.journey = journey;
    this.orientar(cima);
    this.reset();
  }

  /** o polo e o seu substituto ⊥, calculados uma vez por filme */
  private orientar(cima?: THREE.Vector3) {
    if (!cima) {
      this.polo.copy(GALACTIC_NORTH);
      this.poloFaceOn.copy(GALACTIC_FACE_ON_UP);
      return;
    }
    this.polo.copy(cima).normalize();
    perpendicularAoPolo(this.polo, this.poloFaceOn);
  }

  get duration() {
    return this.journey.duration;
  }

  get ticks() {
    return this.journey.tickTimes;
  }

  captionAt(t: number) {
    return this.journey.captionAt(t);
  }

  metaAt(t: number) {
    return this.journey.metaAt(t);
  }

  /**
   * O OLHAR ACUMULADO no pausar-e-olhar. O portal do Atlas guarda estes
   * dois números na entrada e os devolve na saída: `reset()` sozinho os
   * zera, e quem volta do Atlas voltaria olhando para o roteiro em vez
   * de para onde estava olhando.
   */
  get olhar(): { yaw: number; pitch: number } {
    return { yaw: this.lookYaw, pitch: this.lookPitch };
  }

  /**
   * Devolve o olhar guardado. Vai SEMPRE depois de `reset()`: o salto do
   * primeiro quadro recompõe mira e fov EXATAMENTE a partir do instante
   * (é a mesma porta do `seek`), e o caminho amortecido não serviria —
   * o desvio de uma junta depende do `dt` de cada quadro, então repetir
   * o estado por ele não é reprodutível entre execuções.
   */
  restaurarOlhar(yaw: number, pitch: number) {
    this.lookYaw = yaw;
    this.lookPitch = pitch;
  }

  /** arrasto do usuário com a viagem pausada */
  addLookDelta(dx: number, dy: number) {
    this.lookYaw = THREE.MathUtils.clamp(this.lookYaw - dx * 0.0022, -2.6, 2.6);
    this.lookPitch = THREE.MathUtils.clamp(this.lookPitch - dy * 0.0022, -1.2, 1.2);
  }

  /**
   * A RODA NA PAUSA (item 100, fase 2): deltaY em px de roda — negativo
   * (roda para cima) FECHA a lente, como o zoom do Atlas aproxima. O
   * passo é exponencial (cada trecho de roda multiplica, não soma) e o
   * fator tem paredes: com o roteiro varrendo 15°–60°, [0,2 .. 1,4]
   * mantém o fov resultante na janela sã de ~8° a ~75° — o clamp final
   * do `apply` é a segunda parede, para o shot largo não estourar.
   */
  ajustarLente(deltaPx: number) {
    if (!this.paused || !Number.isFinite(deltaPx)) return;
    this.lenteFator = THREE.MathUtils.clamp(
      this.lenteFator * Math.exp(deltaPx * 0.0015),
      0.2,
      1.4
    );
  }

  /** `corte`: este quadro abriu um plano com corte declarado — a câmera
   *  saltou, e o director avisa os corpos (a cessão estala, não anima).
   *  `novoPlano`: este quadro é o primeiro de um plano — a junta, o
   *  primeiro quadro do filme ou o primeiro depois de `reset()` (seek) */
  apply(
    camera: THREE.PerspectiveCamera,
    t: number,
    dt: number
  ): { warp: number; luz: number; corte: boolean; novoPlano: boolean } {
    this.emPe = camera.aspect < 1;
    const s = this.amostra(t);
    const plano = this.journey.planos[s.plano];
    // O OPERADOR SEGUE O ROTEIRO (item 225, 24/09). Até aqui mira e lente
    // passavam por um amortecedor exponencial (0,4 s e 0,2 s) em TODO
    // quadro, e o filme tocando chegava atrasado a todo movimento rápido
    // — de QUALQUER roteiro, porque o atraso era do motor: medido, a
    // passagem por Rigel saía quase uma tela fora do quadro planejado, a
    // Terra do retrato escorregava ~140 px no dolly zoom e a lente
    // ancorada, que é função da posição, deixava de segurar a Terra. O
    // seek escondia tudo porque `reset()` salta. Agora o que se vê É o
    // roteiro; o amortecimento mora só na JUNTA entre planos, onde o
    // roteiro pode saltar de mira ou de lente (o corte da coda, 4,8°) ou
    // trocar de velocidade (um giro que começa): ali nasce um desvio com
    // mira, lente e as velocidades das duas contínuas, e a mola crítica o
    // leva a zero sem sobressinal. A distância da mira é a do roteiro.
    const snap = this.first;
    _tmpDir.copy(s.look).sub(s.pos);
    const wantLen = _tmpDir.length();
    if (wantLen > 1e-20) _tmpDir.multiplyScalar(1 / wantLen);
    else _tmpDir.copy(this.lookDir);
    this.lenteFatorMostrado = snap
      ? this.lenteFator
      : this.lenteFatorMostrado +
        (this.lenteFator - this.lenteFatorMostrado) * (1 - Math.exp(-dt / 0.2));
    const alvoFov = this.lenteDoRoteiro(s);

    // O CORTE SECO (F4): o plano que o roteiro abre num corte (`corte`)
    // não herda nada do anterior — o desvio zera como no salto do seek, e
    // o primeiro quadro depois da junta já é o plano novo, mira e lente.
    const novoPlano = s.plano !== this.plano;
    const corte = novoPlano && this.journey.abreNumCorte(s.plano);
    if (snap || corte) {
      this.first = false;
      this.desvio.set(0, 0, 0);
      this.desvioVel.set(0, 0, 0);
      this.desvioFov = 0;
      this.desvioFovVel = 0;
    } else if (novoPlano && dt > 0) {
      // A JUNTA, resolvida NO INSTANTE dela e não no quadro anterior (um
      // plano que termina freando forte daria a velocidade errada): o
      // desvio velho anda até a junta; ali, a câmera mostrada é o fim do
      // plano velho mais esse desvio, com a velocidade dos dois somada; o
      // desvio novo é o que falta dela até o começo do plano novo — em
      // ângulo e em velocidade — e anda da junta até agora.
      const tJunta = this.journey.inicioDoPlano(s.plano);
      this.andarDesvio(Math.max(0, tJunta - this.tAnterior));
      const fim = this.amostra(tJunta - 1e-9);
      const fovVelMostrada =
        this.velocidadeDoRoteiro(tJunta - 1e-9, fim.plano, _velMostrada) + this.desvioFovVel;
      _velMostrada.add(this.desvioVel);
      const fovMostrado = this.lenteDoRoteiro(fim) + this.desvioFov;
      girarPor(fim.look.sub(fim.pos).normalize(), this.desvio, _tmpV);
      const inicio = this.amostra(tJunta);
      const fovVelNova = this.velocidadeDoRoteiro(tJunta, inicio.plano, _passo);
      rotacaoEntre(inicio.look.sub(inicio.pos).normalize(), _tmpV, this.desvio);
      this.desvioVel.copy(_velMostrada).sub(_passo);
      this.desvioFov = fovMostrado - this.lenteDoRoteiro(inicio);
      this.desvioFovVel = fovVelMostrada - fovVelNova;
      this.andarDesvio(Math.max(0, t - tJunta));
    } else if (dt > 0 && !this.paused) {
      // A MOLA É DO FILME, não do relógio de parede: com o filme pausado
      // logo depois de uma junta grande (Encélado → Titã, 166°) ela
      // seguia andando com o `dt` de parede e a câmera girava 141,6° com
      // a imagem congelada. Pausada, a junta espera o play. E anda no
      // TEMPO DO FILME, como a junta acima e a velocidade do roteiro: com
      // o `dt` de parede, a 2× e 4× a velocidade herdada (rad por segundo
      // de filme) era integrada em segundos de parede e a junta dava um
      // tranco e invadia os planos curtos seguintes.
      this.andarDesvio(Math.max(0, t - this.tAnterior));
    }
    this.plano = s.plano;
    this.tAnterior = t;

    girarPor(_tmpDir, this.desvio, this.lookDir);
    // a segunda parede que `ajustarLente` promete: o desvio da junta soma
    // DEPOIS do grampo de `lenteDoRoteiro` e poderia levar a lente para
    // fora da janela sã
    const fov = THREE.MathUtils.clamp(alvoFov + this.desvioFov, 8, 75);
    this.lookSm.copy(s.pos).addScaledVector(this.lookDir, Math.max(wantLen, 1e-12));

    camera.position.copy(s.pos);
    const viewDir = _tmpV.copy(this.lookSm).sub(s.pos).normalize();
    if (plano.poloGalactico) cimaDoFilme(GALACTIC_NORTH, GALACTIC_FACE_ON_UP, viewDir, camera.up);
    else cimaDoFilme(this.polo, this.poloFaceOn, viewDir, camera.up);
    camera.lookAt(this.lookSm);

    // banking do roteiro (decisão por shot; zero nos holds por contrato)
    if (s.roll !== 0) camera.rotateZ(s.roll);

    // pausar-e-olhar: offsets locais que decaem suavemente no play
    if (!this.paused) {
      const decay = Math.exp(-dt / 0.5);
      this.lookYaw *= decay;
      this.lookPitch *= decay;
      // a lente do visitante volta à do roteiro no MESMO compasso
      this.lenteFator = 1 + (this.lenteFator - 1) * decay;
    }
    if (Math.abs(this.lookYaw) > 1e-5 || Math.abs(this.lookPitch) > 1e-5) {
      camera.rotateY(this.lookYaw);
      camera.rotateX(this.lookPitch);
    }

    camera.fov = fov;
    camera.updateProjectionMatrix();

    return { warp: s.warp, luz: s.luz, corte, novoPlano };
  }

  /**
   * O instante do roteiro na tela do quadro: em pé (`camera.aspect < 1`)
   * a lente, a inclinação e a mira do plano dão lugar às de `retrato`, onde ele as
   * declara — a lente em par andando com o progresso da lente deitada. É
   * por aqui que passam o quadro, a junta e a velocidade, para a mola da
   * junta ver a mesma lente que a tela mostra.
   */
  private amostra(t: number, emPe = this.emPe) {
    const s = this.journey.at(t);
    const retrato = emPe ? this.journey.planos[s.plano].retrato : undefined;
    if (retrato) {
      const { fov, roll, look } = retrato;
      if (typeof fov === 'number') s.fov = fov;
      else if (fov) s.fov = THREE.MathUtils.lerp(fov[0], fov[1], s.kLente);
      if (roll !== undefined) s.roll = roll;
      if (look) s.look.copy(look);
    }
    return s;
  }

  /**
   * A CÂMERA DO ROTEIRO num instante por vir, sem tocar o rig: a amostra da
   * tela de aspecto dado (em pé, a lente de `retrato`) e a lente de
   * `lenteDoRoteiro` sem a do visitante (a da pausa de agora não é a do filme
   * tocando lá). É o quadro que `apply` mostra quando o plano abre num
   * corte (junta e olhar do visitante zerados); o rolamento não entra.
   * Escreve a posição e a direção unitária e devolve o fov em graus.
   */
  poseDoRoteiro(t: number, aspecto: number, pos: THREE.Vector3, direcao: THREE.Vector3): number {
    const s = this.amostra(t, aspecto < 1);
    pos.copy(s.pos);
    direcao.copy(s.look).sub(s.pos).normalize();
    return this.lenteDoRoteiro(s, 1);
  }

  /** a mola crítica leva os dois desvios (mira e lente) adiante por `dt` */
  private andarDesvio(dt: number) {
    if (dt <= 0) return;
    const [x, vx] = passoDaMola(this.desvio.x, this.desvioVel.x, dt);
    const [y, vy] = passoDaMola(this.desvio.y, this.desvioVel.y, dt);
    const [z, vz] = passoDaMola(this.desvio.z, this.desvioVel.z, dt);
    this.desvio.set(x, y, z);
    this.desvioVel.set(vx, vy, vz);
    [this.desvioFov, this.desvioFovVel] = passoDaMola(this.desvioFov, this.desvioFovVel, dt);
  }

  /**
   * FOV do roteiro, com pontapé sutil de velocidade (documentário) — e,
   * na pausa, a lente do visitante por cima (item 100, fase 2). O clamp
   * é a parede da sanidade óptica nos shots extremos.
   */
  private lenteDoRoteiro(s: { fov: number; warp: number }, fator = this.lenteFatorMostrado): number {
    return THREE.MathUtils.clamp((s.fov + s.warp * 3.5) * fator, 8, 75);
  }

  /**
   * A VELOCIDADE DO ROTEIRO no instante, lida no próprio plano (um passo
   * à frente, ou atrás quando o passo cruzaria a junta seguinte): a da
   * mira vai para `out` (eixo × rad/s) e a da lente volta em graus/s. As
   * duas amostras são lidas aqui, com a MESMA lente do visitante — uma
   * diferença dela entre quadros, dividida pelo passo de 1 ms, viraria
   * velocidade que o roteiro não tem.
   */
  private velocidadeDoRoteiro(t: number, plano: number, out: THREE.Vector3): number {
    let h = EPS_DO_ROTEIRO_S;
    let s2 = this.amostra(t + h);
    if (s2.plano !== plano) {
      h = -h;
      s2 = this.amostra(t + h);
    }
    const s1 = this.amostra(t);
    const dir1 = s1.look.sub(s1.pos);
    const dir2 = s2.look.sub(s2.pos);
    if (dir1.lengthSq() < 1e-40 || dir2.lengthSq() < 1e-40) out.set(0, 0, 0);
    else rotacaoEntre(dir1.normalize(), dir2.normalize(), out).multiplyScalar(1 / h);
    return (this.lenteDoRoteiro(s2) - this.lenteDoRoteiro(s1)) / h;
  }

  reset() {
    this.first = true;
    this.plano = -1;
    this.lookDir.set(0, 0, 0);
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.lenteFator = 1;
  }
}

// ============================================================
// Voo livre — arrastar para olhar, WASD/QE para voar, roda do
// mouse ajusta velocidade. Yaw/pitch no referencial galáctico;
// a entrada faz um slerp curto da orientação atual para a
// orientação canônica: nada de horizonte saltando.
// Clique curto em estrela nomeada → mini-viagem cinematográfica.
// ============================================================

export interface VisitTarget {
  pos: THREE.Vector3;
  /** distância de chegada (pc) */
  arriveDist: number;
}

/** Guarda contra velocidade zero rente ao chão: 1e-14 pc/s = 0,3 km/s. */
const VOO_MIN_PC_POR_S = 1e-14;
const VOO_MAX_PC_POR_S = 4000;
/** a fração da altura que o voo anda por segundo, com a roda em repouso */
const ALTURA_POR_S = 0.1;
/** até onde a roda desacelera e acelera o voo do lugar */
const RODA_DO_VOO = [0.01, 2000] as const;
/** o quanto cada estalo da roda (100 px) acelera */
const ESTALO_DO_VOO = 1.18;
/** a tecla voa a três vezes a velocidade do lugar */
const FORCA_DA_TECLA = 3;
/** soltar os dedos é parar: o embalo deles cai a um terço em um décimo de segundo */
const FREIO_DOS_DEDOS_S = 0.1;
/** abaixo desta altura (3 km) os dedos não descem mais */
const CHAO_DOS_DEDOS_PC = 1e-13;

/**
 * A VELOCIDADE DO LUGAR, em pc/s: um décimo por segundo da altura sobre o que
 * está mais perto (um mundo, o Sol, o alvo de onde se partiu), sem passar da
 * lei das estrelas — 2% da distância de casa, entre 2 e 600. É lida a cada
 * quadro: perto de Plutão o voo é de aproximação, e entre as estrelas é viagem,
 * sem que ninguém precise girar a roda no caminho.
 */
export function velocidadeDeVoo(dPc: number, alturaPc: number): number {
  return Math.min(THREE.MathUtils.clamp(dPc * 0.02, 2, 600), alturaPc * ALTURA_POR_S);
}

// ---- CAPTURA DE PONTEIRO (Onda 5, F5) ------------------------------
// O voo em 1ª pessoa com o cursor SOLTO tem um teto: o olhar acaba na
// borda da janela e o arrasto precisa recomeçar. A captura tira esse
// teto — e é OPT-IN, sempre: quem decide é o visitante, num botão que
// a dica de voo hospeda, e o Esc devolve o ponteiro a qualquer momento
// (isso é do navegador, não nosso — nenhum código daqui pede a captura
// de volta sozinho).
//
// As QUATRO DEFESAS, que são o motivo de isto ser mais que uma linha:
//  1. BACKOFF: `pointerlockerror` três vezes seguidas e a captura para
//     de se oferecer ATÉ SE SAIR DO MODO. Sem isso, um navegador que
//     nega (política de permissão, sandbox, aba sem gesto do usuário)
//     receberia um pedido por clique para sempre, e o visitante veria um
//     botão que não faz nada. O escopo é o do doador — sair do voo livre
//     zera a conta —, e não a sessão: ver `EstadoDaCaptura.desistiu`.
//  2. DISPOSE: os listeners saem no `dispose` do rig — que é o que o
//     HMR do vite chama a cada salvamento. Sem isso, um dia de trabalho
//     deixa dezenas de listeners de `pointerlockchange` vivos, todos
//     mexendo na câmera de sessões mortas.
//  3. SOLTAR AS TECLAS NO UNLOCK: quando o lock cai (Esc, alt-tab, aba
//     perdendo o foco) o `keyup` das teclas seguradas NÃO chega. Sem
//     limpar o conjunto, a nave sai voando sozinha e nada a para.
//  4. LISTENER DE MOVIMENTO SÓ COM O LOCK: o `mousemove` de olhar entra
//     ao trancar e sai ao soltar. Deixá-lo pendurado somaria `movementX`
//     de cursor solto ao yaw — o olhar giraria sem ninguém arrastar.

/** Negativas seguidas do navegador até a captura parar de se oferecer. */
export const ERROS_ATE_DESISTIR = 3;

/**
 * O ESTADO da captura, e SÓ o estado — sem DOM nenhum. Existe separado
 * do fio que fala com o navegador porque é aqui que mora a regra que o
 * gate cobra (o backoff), e o vitest da casa roda em `node`: um estado
 * que só se conferisse com um `document` na mesa não seria conferido.
 */
export class EstadoDaCaptura {
  /** negativas seguidas; um lock bem-sucedido zera a conta */
  erros = 0;
  ativa = false;

  /**
   * O navegador negou vezes demais — não se pede mais ENQUANTO SE
   * ESTIVER NO MODO. O escopo é o do doador, palavra por palavra
   * (`SurfaceModeFirstPerson.tsx:88-93`: "for the remainder of the
   * current surface-mode session. Counter resets on successful lock + on
   * `surfaceModeActive` flipping false"), e não o da sessão inteira.
   *
   * A diferença não é acadêmica: o `pointerlockerror` também dispara em
   * negativas TRANSITÓRIAS (pedido logo depois de um `exitPointerLock`,
   * documento sem foco, gesto que o navegador não contou). Três ciclos
   * rápidos de Esc-e-clicar bastavam para o botão do HUD ficar
   * `disabled` com "este navegador não devolveu a captura do ponteiro"
   * pelo resto da sessão, num navegador que suporta a captura
   * perfeitamente — e o único caminho de volta era recarregar a página,
   * que no Atlas custa o estado inteiro.
   */
  get desistiu(): boolean {
    return this.erros >= ERROS_ATE_DESISTIR;
  }

  /** sair do modo esquece as negativas — ver `desistiu` */
  saiuDoModo() {
    this.erros = 0;
  }

  /** vale a pena pedir? (já capturado, ou já desistido, não vale) */
  get podePedir(): boolean {
    return !this.ativa && !this.desistiu;
  }

  errou() {
    this.erros++;
  }

  trancou() {
    this.ativa = true;
    this.erros = 0;
  }

  soltou() {
    this.ativa = false;
  }
}

/**
 * O FIO entre o estado acima e o navegador. Quem oferece a captura é o
 * HUD (`Director.capturaDePonteiro`); quem sofre as consequências dela
 * é o rig, e por isso ela nasce dentro dele: as teclas que a defesa 3
 * solta são as do `FreeRoam`.
 */
export class CapturaDePonteiro {
  readonly estado = new EstadoDaCaptura();
  private alvo: HTMLCanvasElement;
  private aoMover: (dx: number, dy: number) => void;
  private aoSoltar: () => void;

  constructor(
    alvo: HTMLCanvasElement,
    aoMover: (dx: number, dy: number) => void,
    aoSoltar: () => void
  ) {
    this.alvo = alvo;
    this.aoMover = aoMover;
    this.aoSoltar = aoSoltar;
    document.addEventListener('pointerlockchange', this.aoTrocar);
    document.addEventListener('pointerlockerror', this.aoErrar);
  }

  get ativa(): boolean {
    return this.estado.ativa;
  }

  get desistiu(): boolean {
    return this.estado.desistiu;
  }

  /** o opt-in: só daqui sai um pedido de captura */
  pedir() {
    if (!this.estado.podePedir) return;
    // a versão nova de `requestPointerLock` devolve Promise e a antiga
    // devolve void; a rejeição vem acompanhada do evento `pointerlockerror`,
    // que é quem conta — aqui só se evita o "unhandled rejection"
    const pedido: unknown = this.alvo.requestPointerLock();
    if (pedido instanceof Promise) pedido.catch(() => undefined);
  }

  /** devolve o ponteiro (o Esc do navegador faz o mesmo caminho) */
  soltar() {
    if (document.pointerLockElement === this.alvo) document.exitPointerLock();
  }

  /**
   * O MODO ACABOU: devolve o ponteiro e ESQUECE as negativas. É o
   * equivalente exato do `surfaceModeActive` virando falso no doador —
   * quem volta ao voo livre volta com a captura se oferecendo de novo.
   */
  sairDoModo() {
    this.soltar();
    this.estado.saiuDoModo();
  }

  dispose() {
    document.removeEventListener('pointerlockchange', this.aoTrocar);
    document.removeEventListener('pointerlockerror', this.aoErrar);
    window.removeEventListener('mousemove', this.aoMoverTravado);
    this.soltar();
    this.estado.soltou();
  }

  private aoTrocar = () => {
    if (document.pointerLockElement === this.alvo) {
      this.estado.trancou();
      window.addEventListener('mousemove', this.aoMoverTravado);
      return;
    }
    this.estado.soltou();
    window.removeEventListener('mousemove', this.aoMoverTravado);
    this.aoSoltar();
  };

  private aoErrar = () => {
    this.estado.errou();
  };

  private aoMoverTravado = (event: MouseEvent) => {
    this.aoMover(event.movementX, event.movementY);
  };
}

export class FreeRoam {
  /** o fio da captura de ponteiro; o HUD pede por `Director` */
  readonly captura: CapturaDePonteiro;
  private ligado = false;
  private camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private yaw = 0;
  private pitch = 0;
  /** rolagem manual no próprio eixo (Z/X); persiste até o piloto nivelar */
  private rollAngle = 0;
  private vel = new THREE.Vector3();
  /** quanto a roda multiplicou a velocidade do lugar */
  private fatorDaRoda = 1;
  /** a altura (pc) sobre o que está mais perto; quem conhece os mundos responde */
  alturaSobreOMundo: (posicao: THREE.Vector3) => number = (p) => p.length();
  private keys = new Set<string>();
  /**
   * O GESTO de arrastar-para-olhar. Era o mesmo punhado de campos
   * soltos do `Director` (`dragging`, `dragMoved`, `downAt`,
   * `lastX/Y`), copiado com os mesmos quatro defeitos; hoje os dois
   * gestos da casa falam com a MESMA máquina (`arrastoDePonteiro.ts`),
   * que é onde o filtro por `pointerId`, o botão principal e o
   * cancelamento pelo sistema estão escritos e testados.
   */
  private arrasto = new ArrastoDePonteiro();
  /**
   * PILOTAR COM OS DEDOS (30/12/2026): um dedo olha; dois são a alavanca —
   * abrir avança, fechar recua, quanto mais gesto mais rápido, e soltar
   * para. O que os dois andam juntos olha em volta sem parar de voar.
   * Dedo parado não manda evento, então o empuxo é ESTADO, lido por quadro.
   */
  private readonly dedos = new DedosNaTela();
  /** a distância entre os dois dedos quando viraram dois; 0 = sem alavanca */
  private alavancaPx = 0;
  /** a largura da tela quando o último dedo pousou */
  private larguraDosDedos = 0;
  /** quem fez o embalo que ainda corre: os dedos freiam mais curto que a tecla */
  private embaloDosDedos = false;
  /** transição de entrada: slerp da orientação herdada para a canônica */
  private blend = 0; // 1 → puro herdado, 0 → puro yaw/pitch
  private fromQ = new THREE.Quaternion();
  /** voo de visita em curso (clicar-para-visitar) */
  private visit: {
    p0: THREE.Vector3; c1: THREE.Vector3; c2: THREE.Vector3; p1: THREE.Vector3;
    look0: THREE.Vector3; look1: THREE.Vector3;
    t: number; dur: number;
  } | null = null;
  /** callback de clique curto (x,y normalizados 0..1) */
  onTap: ((x: number, y: number) => void) | null = null;

  /**
   * O ESCRITOR DE CÂMERA está com este rig? Quem escreve é o `setPhase`
   * do Director (mapa `ESCRITOR_DE_CAMERA`). Virou acessor na F5 por
   * uma razão só: sair do voo livre com o ponteiro CAPTURADO deixaria o
   * visitante sem cursor numa fase que não tem para onde apontá-lo. A
   * captura é do voo — e morre com ele.
   */
  get enabled(): boolean {
    return this.ligado;
  }

  set enabled(valor: boolean) {
    this.ligado = valor;
    if (valor) return;
    this.captura.sairDoModo();
    this.largarOsDedos();
  }

  constructor(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera) {
    this.canvas = canvas;
    this.camera = camera;
    this.captura = new CapturaDePonteiro(
      canvas,
      // com o ponteiro capturado TODO movimento é intenção: não há
      // arrasto a distinguir de repouso, e por isso a visita em curso
      // cede no primeiro pixel em vez de esperar os 8 do arrasto
      (dx, dy) => {
        if (!this.enabled) return;
        if (this.visit) this.cancelVisit();
        this.girar(dx, dy);
      },
      // defesa 3: o `keyup` das teclas seguradas não chega quando o
      // lock cai — sem isto a nave sai voando sozinha
      () => this.keys.clear()
    );
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
    // as DUAS outras saídas do gesto: quando o sistema toma o ponteiro
    // (gesto do iOS, palma rejeitada, janela trocada com o botão preso)
    // o `pointerup` NUNCA chega, e sem isto o olhar ficava girando com
    // o ponteiro solto até a página ser recarregada
    window.addEventListener('pointercancel', this.onPointerCancel);
    window.addEventListener('lostpointercapture', this.onPointerCancel);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    // virar o aparelho ou esconder a aba tira os dedos do lugar sem avisar
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.largarOsDedos);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  /** captura a orientação ao entrar no modo livre; `gestoSegue` guarda os
   *  dedos na tela, para o gesto que cancela a visita já ser o que pilota */
  syncFromCamera(gestoSegue = false) {
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    // yaw/pitch no referencial do polo galáctico — o MESMO norte da
    // viagem. A decomposição em Y do mundo descartava o up galáctico
    // e o horizonte saltava ao clicar em "Voo livre".
    const p = fwd.dot(GALACTIC_NORTH);
    this.pitch = Math.asin(THREE.MathUtils.clamp(p, -0.999, 0.999));
    this.yaw = Math.atan2(fwd.dot(FRAME_B), fwd.dot(FRAME_A));
    // slerp de entrada: qualquer resíduo (roll do banking, up blendado)
    // se dissolve em ~0,7 s em vez de saltar
    this.fromQ.copy(this.camera.quaternion);
    this.blend = 1;
    this.fatorDaRoda = 1;
    this.resetMotion(gestoSegue);
  }

  /** deep-links ?pos=: orientação canônica JÁ no frame 1 — o slerp de
   *  entrada sob captura com virtual time congelava no meio do caminho
   *  (faixa diagonal ~38° nas faces do céu) */
  snapCanonical() {
    this.blend = 0;
  }

  /**
   * Há movimento EM CURSO: visita a caminho, slerp de entrada dissolvendo
   * ou inércia residual/tecla pressionada. Somente leitura — quem pergunta
   * é o sinal de prontidão para captura (`Director.captura`), que não pode
   * declarar cena estável enquanto a câmera ainda anda. Deep-links `?pos=`
   * caem em `false` desde o primeiro quadro: `snapCanonical` zera o blend e
   * `resetMotion` zera velocidade e teclas.
   */
  get animando(): boolean {
    return (
      this.enabled &&
      (this.visit !== null ||
        this.blend > 0.001 ||
        this.vel.length() > this.velocidade * 1e-3 ||
        this.empuxo !== 0 ||
        this.keys.size > 0)
    );
  }

  /** a velocidade (pc/s) com que a tecla voa AQUI — é o número que a dica mostra */
  get velocidade(): number {
    const p = this.camera.position;
    const doLugar = velocidadeDeVoo(p.length(), this.alturaSobreOMundo(p));
    const daRoda = THREE.MathUtils.clamp(doLugar * this.fatorDaRoda, VOO_MIN_PC_POR_S, VOO_MAX_PC_POR_S);
    return daRoda * FORCA_DA_TECLA;
  }

  /** o que a alavanca de dois dedos pede agora: sinal e vezes a velocidade do lugar */
  private get empuxo(): number {
    return empuxoDosDedos(this.alavancaPx, this.dedos.distancia);
  }

  /** para onde e a que velocidade (pc/s) os dedos estão voando; `null` sem eles */
  get pilotagem(): { avanca: boolean; velocidade: number } | null {
    const empuxo = this.empuxo;
    if (!this.enabled || empuxo === 0) return null;
    const p = this.camera.position;
    return { avanca: empuxo > 0, velocidade: this.velocidadeDosDedos(empuxo, this.alturaSobreOMundo(p)) };
  }

  private velocidadeDosDedos(empuxo: number, altura: number): number {
    const doLugar = Math.max(velocidadeDeVoo(this.camera.position.length(), altura), VOO_MIN_PC_POR_S);
    return Math.min(doLugar * Math.abs(empuxo), VOO_MAX_PC_POR_S);
  }

  /** zera inércia/entradas — velocidade antiga não sobrevive à troca de modo */
  resetMotion(gestoSegue = false) {
    this.vel.set(0, 0, 0);
    this.embaloDosDedos = false;
    this.keys.clear();
    if (!gestoSegue) {
      this.arrasto.esquecer();
      this.largarOsDedos();
    }
    this.visit = null;
    this.rollAngle = 0;
  }

  /** mini-viagem cinematográfica até uma estrela nomeada */
  startVisit(target: VisitTarget) {
    const p0 = this.camera.position.clone();
    const toTarget = target.pos.clone().sub(p0);
    const dist = toTarget.length();
    if (dist < target.arriveDist * 1.6) return; // já estamos lá
    const dir = toTarget.clone().normalize();
    // chegada: para ANTES da estrela, deslocada para o lado — composição
    // em terço, não um frontal de colisão
    const side = new THREE.Vector3().crossVectors(dir, GALACTIC_NORTH);
    if (side.lengthSq() < 1e-6) side.crossVectors(dir, GALACTIC_FACE_ON_UP);
    side.normalize();
    const p1 = target.pos
      .clone()
      .addScaledVector(dir, -target.arriveDist)
      .addScaledVector(side, target.arriveDist * 0.35)
      .addScaledVector(GALACTIC_NORTH, target.arriveDist * 0.2);
    // arco suave com leve ganho de altura no meio
    const c1 = p0.clone().lerp(p1, 0.33).addScaledVector(GALACTIC_NORTH, dist * 0.06);
    const c2 = p0.clone().lerp(p1, 0.72).addScaledVector(GALACTIC_NORTH, dist * 0.03);
    const look0 = new THREE.Vector3();
    this.camera.getWorldDirection(look0);
    look0.multiplyScalar(Math.max(dist * 0.25, 1)).add(p0);
    this.visit = {
      p0, c1, c2, p1,
      look0, look1: target.pos.clone(),
      t: 0,
      dur: THREE.MathUtils.clamp(4 + dist / 90, 5, 14),
    };
  }

  private applyVisit(dt: number) {
    const v = this.visit;
    if (!v) return;
    v.t += dt;
    const k = THREE.MathUtils.clamp(v.t / v.dur, 0, 1);
    const e = THREE.MathUtils.smoothstep(k, 0, 1);
    const i = 1 - e;
    const pos = _tmpV
      .copy(v.p0).multiplyScalar(i * i * i)
      .addScaledVector(v.c1, 3 * i * i * e)
      .addScaledVector(v.c2, 3 * i * e * e)
      .addScaledVector(v.p1, e * e * e);
    this.camera.position.copy(pos);
    const lookK = THREE.MathUtils.smoothstep(Math.min(k * 2.2, 1), 0, 1);
    const look = v.look0.clone().lerp(v.look1, lookK);
    const viewDir = look.clone().sub(pos).normalize();
    galacticUp(viewDir, this.camera.up);
    this.camera.lookAt(look);
    if (k >= 1) {
      this.visit = null;
      this.syncFromCamera();
    }
  }

  private cancelVisit(gestoSegue = false) {
    if (!this.visit) return;
    this.visit = null;
    this.syncFromCamera(gestoSegue);
  }

  update(dt: number) {
    if (!this.enabled) return;
    if (this.visit) {
      this.applyVisit(dt);
      return;
    }

    // orientação canônica a partir de yaw/pitch galácticos
    const cp = Math.cos(this.pitch);
    const fwd = _tmpV
      .set(0, 0, 0)
      .addScaledVector(FRAME_A, cp * Math.cos(this.yaw))
      .addScaledVector(FRAME_B, cp * Math.sin(this.yaw))
      .addScaledVector(GALACTIC_NORTH, Math.sin(this.pitch));
    const up = new THREE.Vector3();
    galacticUp(fwd, up);
    const target = new THREE.Vector3().copy(this.camera.position).add(fwd);
    this.camera.up.copy(up);
    this.camera.lookAt(target);

    // rolagem no próprio eixo (Z/X) — aplicada por cima do horizonte
    // galáctico; contínua enquanto a tecla estiver pressionada
    if (this.keys.has('KeyZ')) this.rollAngle += dt * 1.1;
    if (this.keys.has('KeyX')) this.rollAngle -= dt * 1.1;
    if (Math.abs(this.rollAngle) > 1e-4) this.camera.rotateZ(this.rollAngle);

    // entrada suave: dissolve o quaternion herdado sobre o canônico
    if (this.blend > 0.001) {
      this.blend *= Math.exp(-dt / 0.24);
      _tmpQ.copy(this.camera.quaternion);
      this.camera.quaternion.copy(this.fromQ).slerp(_tmpQ, 1 - this.blend);
    }

    const f = new THREE.Vector3();
    this.camera.getWorldDirection(f);
    const r = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);

    const acc = new THREE.Vector3();
    if (this.keys.has('KeyW')) acc.add(f);
    if (this.keys.has('KeyS')) acc.sub(f);
    if (this.keys.has('KeyD')) acc.add(r);
    if (this.keys.has('KeyA')) acc.sub(r);
    if (this.keys.has('KeyE')) acc.add(GALACTIC_NORTH);
    if (this.keys.has('KeyQ')) acc.sub(GALACTIC_NORTH);
    if (acc.lengthSq() > 0) {
      const velocidade = this.velocidade;
      acc.normalize().multiplyScalar(velocidade);
      // o embalo de longe não atravessa o mundo a que se chega
      this.vel.clampLength(0, velocidade);
      this.embaloDosDedos = false;
    }
    if (this.empuxo !== 0) this.embaloDosDedos = true;
    if (this.embaloDosDedos) {
      this.voarComOsDedos(f, dt);
      return;
    }
    // inércia por tempo, não por frame (mesma resposta em 60/144 Hz)
    this.vel.lerp(acc, 1 - Math.exp(-dt / 0.27));
    this.camera.position.addScaledVector(this.vel, dt);
  }

  /**
   * O quadro de quem pilota com os dedos, e o freio depois que eles saem. A
   * velocidade nunca passa do que o lugar permite, então a descida freia
   * sozinha até o chão — e do chão não passa.
   */
  private voarComOsDedos(frente: THREE.Vector3, dt: number) {
    const p = this.camera.position;
    const empuxo = this.empuxo;
    const altura = this.alturaSobreOMundo(p);
    const pedida = frente.multiplyScalar(Math.sign(empuxo) * this.velocidadeDosDedos(empuxo, altura));
    this.vel
      .clampLength(0, this.velocidadeDosDedos(EMPUXO_MAX, altura))
      .lerp(pedida, 1 - Math.exp(-dt / FREIO_DOS_DEDOS_S));
    if (empuxo === 0 && this.vel.length() < this.velocidadeDosDedos(0.01, altura)) {
      this.vel.set(0, 0, 0);
      this.embaloDosDedos = false;
      return;
    }
    p.addScaledVector(this.vel, dt);
    if (altura > 2 * CHAO_DOS_DEDOS_PC) return;
    const agora = this.alturaSobreOMundo(p);
    if (agora >= altura || agora >= CHAO_DOS_DEDOS_PC) return;
    p.addScaledVector(this.vel, -dt);
    this.vel.set(0, 0, 0);
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    window.removeEventListener('lostpointercapture', this.onPointerCancel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.largarOsDedos);
    this.canvas.removeEventListener('wheel', this.onWheel);
    // defesa 2: o HMR do vite chama isto a cada salvamento — listener de
    // captura que sobrevive mexe na câmera de uma sessão morta
    this.captura.dispose();
    this.keys.clear();
    this.arrasto.esquecer();
    this.largarOsDedos();
  }

  private onPointerDown = (event: PointerEvent) => {
    if (!this.enabled) return;
    if (event.pointerType === 'touch') {
      this.dedos.pousar(event);
      this.alavancaPx = this.dedos.distancia;
      this.larguraDosDedos = window.innerWidth;
      if (this.dedos.quantos > 1) {
        this.arrasto.esquecer();
        return;
      }
    }
    // o `comecar` recusa sozinho o que não é botão principal (arrastar
    // com o direito girava a cena) e o segundo dedo que chega com um
    // gesto já em curso — ver `arrastoDePonteiro.ts`
    this.arrasto.comecar(event, performance.now());
  };

  private onPointerUp = (event: PointerEvent) => {
    // clique curto e parado = tentativa de visita. Com o ponteiro
    // CAPTURADO o `clientX/Y` congela onde o lock começou e não quer
    // dizer mais nada: a mira passa a ser o centro da tela, que é
    // onde o visitante está olhando.
    //
    // O `soltar` vem SEMPRE, mesmo desligado: quem encerra o gesto é
    // ele, e o `enabled` só decide se o clique curto vira visita. E ele
    // devolve `false` para dedo que não é o dono do gesto — era assim
    // que levantar o segundo dedo disparava uma visita que ninguém
    // pediu e matava o arrasto do dedo que tinha ficado.
    this.dedoSaiu(event);
    const curto = this.arrasto.soltar(event, performance.now());
    if (!curto || !this.enabled) return;
    if (this.captura.ativa) this.onTap?.(0.5, 0.5);
    else {
      this.onTap?.(
        event.clientX / window.innerWidth,
        event.clientY / window.innerHeight
      );
    }
  };

  /** o sistema levou o ponteiro — encerra o gesto SEM clique curto */
  private onPointerCancel = (event: PointerEvent) => {
    this.dedoSaiu(event);
    this.arrasto.cancelar(event);
  };

  /** UM DEDO SAIU: a alavanca acaba, e o que ficou segue olhando de onde está */
  private dedoSaiu(event: PointerEvent) {
    if (!this.dedos.levantar(event)) return;
    this.alavancaPx = this.dedos.distancia;
    const sobrou = this.dedos.sozinho;
    if (sobrou) {
      this.arrasto.assumir(sobrou.id, event.pointerType, sobrou.x, sobrou.y, performance.now());
    }
  }

  /** só a largura conta: a barra do navegador que entra ou sai muda a altura */
  private onResize = () => {
    if (window.innerWidth !== this.larguraDosDedos) this.largarOsDedos();
  };

  /** a alavanca some; dedo que ainda esteja na tela só volta a valer ao pousar de novo */
  private largarOsDedos = () => {
    if (this.dedos.quantos === 0) return;
    this.dedos.esquecer();
    this.alavancaPx = 0;
    this.arrasto.esquecer();
  };

  /** o giro do olhar em pixels de ponteiro — arrasto e captura entram aqui */
  private girar(dx: number, dy: number) {
    this.yaw -= dx * 0.0022;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022, -1.5, 1.5);
  }

  /** com o dedo o céu vem junto, 1:1 na lente de agora, como no Atlas; o
   *  mouse segue mirando, com o ganho de sempre */
  private girarComODedo(dx: number, dy: number) {
    const radPorPx =
      (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / window.innerHeight;
    this.yaw += (dx * radPorPx) / Math.max(Math.cos(this.pitch), 0.2);
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * radPorPx, -1.5, 1.5);
  }

  private onPointerMove = (event: PointerEvent) => {
    if (!this.enabled) return;
    const dedo = this.dedos.mover(event);
    if (dedo && this.dedos.quantos > 1) {
      if (this.visit) {
        if (this.empuxo === 0) return;
        this.cancelVisit(true);
      }
      this.girarComODedo(dedo.juntos.dx, dedo.juntos.dy);
      return;
    }
    // `null` para qualquer ponteiro que não seja o dono do gesto: é
    // esta linha que impede o segundo dedo de girar ~25° num evento só
    // (200 px × 0,0022 rad/px), medido contra a posição do primeiro
    const passo = this.arrasto.mover(event, performance.now());
    if (!passo) return;
    if (this.visit && this.arrasto.percorrido > 8) this.cancelVisit(dedo !== null);
    if (dedo) this.girarComODedo(passo.dx, passo.dy);
    else this.girar(passo.dx, passo.dy);
  };

  /**
   * Tecla digitada DENTRO de um controle não é comando de voo. O App já
   * tinha esta guarda nos atalhos da janela (Espaço e ←/→ roubavam o
   * slider de exposição); aqui ela faltava, e W/A/S/D digitados na
   * busca da F3 sairiam voando com a nave. Mesma lista de seletores —
   * um contrato, não dois.
   */
  private static ehAlvoDeFormulario(target: EventTarget | null) {
    return Boolean(
      (target as HTMLElement | null)?.closest?.(
        'input, select, textarea, button, [contenteditable]'
      )
    );
  }

  private onKeyDown = (event: KeyboardEvent) => {
    // voo desligado não guarda tecla: ela ressurgiria presa ao religar
    if (!this.enabled) return;
    // com o ponteiro capturado NÃO HÁ onde digitar: o foco pode ter
    // ficado no botão que ofereceu a captura, e a guarda de formulário
    // engoliria justamente o WASD que o visitante acabou de destravar
    if (!this.captura.ativa && FreeRoam.ehAlvoDeFormulario(event.target)) return;
    if (this.visit) this.cancelVisit();
    this.keys.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
  };

  /** a janela perdeu o foco: o `keyup` das teclas seguradas não vem mais */
  private onBlur = () => {
    this.keys.clear();
    this.largarOsDedos();
  };

  private onWheel = (event: WheelEvent) => {
    if (!this.enabled) return;
    // pelo TAMANHO do giro: o touchpad manda dezenas de eventos por gesto, e
    // contar evento multiplicava a velocidade por 143 num deslize curto
    this.fatorDaRoda = THREE.MathUtils.clamp(
      this.fatorDaRoda * ESTALO_DO_VOO ** -estalosDoGiro(event, window.innerHeight),
      ...RODA_DO_VOO
    );
  };
}
