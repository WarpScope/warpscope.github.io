// ============================================================
// O AR MEDIDO DA TERRA — a fonte única dos números do ar limpo que a
// luz do pôr do sol (o chão e as nuvens do modo "com profundidade"), o
// limbo desse modo e o Sol visto através do ar usam. A derivação e as
// citações moram no comentário de `GLSL_TRANSMITANCIA_DO_SOL`
// (shaders/terra/arShaders.ts); aqui ficam os números e o gêmeo em CPU.
// ============================================================
import { BODY_AXES } from './iauOrientation';

/** Os três comprimentos de onda (µm) do vermelho, verde e azul do ar. */
export const COMPRIMENTOS_DE_ONDA_UM = [0.65, 0.57, 0.475] as const;

/** Rayleigh medido ao nível do mar, Hansen & Travis (1974) / Bucholtz (1995). */
export const tauRayleighAoNivelDoMar = (lambdaUm: number) =>
  0.008569 * lambdaUm ** -4 * (1 + 0.0113 * lambdaUm ** -2 + 0.00013 * lambdaUm ** -4);

/** Altura de escala do Rayleigh (km). */
export const ALTURA_DE_ESCALA_KM = 8;

/** Raio angular do Sol visto da Terra (rad), o médio — o do pedido das
 *  tabelas do ar (demo.cc de Bruneton) e o da borda do disco nas cascas
 *  do limbo; ao longo do ano ele varia ±1,7 %. */
export const RAIO_ANGULAR_DO_SOL_NA_TERRA = 0.00935 / 2;

/** Raio do ar (km): o equatorial da Terra. */
export const RAIO_DO_AR_KM = BODY_AXES.earth[0];

/** e^(y²)·erfc(y), y ≥ 0, sem exponencial (A&S 7.1.26 até 3, 7.1.23 dali). */
export function erfcEscalada(y: number): number {
  if (y < 3) {
    const t = 1 / (1 + 0.3275911 * y);
    return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  }
  const q = 1 / (y * y);
  return (0.5641895835 / y) * (1 - q * (0.5 - q * (0.75 - q * 1.875)));
}

/** Massa de ar de Chapman, x = (R + h)/H, mu = cos χ em [0, 1]. */
export function massaDeArDeChapman(x: number, mu: number): number {
  return Math.sqrt(1.5707963 * x) * erfcEscalada(Math.sqrt(0.5 * x) * mu);
}

/** As duas funções acima no shader — o ar da Terra e o dos outros mundos usam estas. */
export const GLSL_CHAPMAN = /* glsl */ `// e^(y²)·erfc(y) para y >= 0, sem exponencial: A&S 7.1.26 até 3, a
// série assintótica 7.1.23 dali em diante
float erfcEscalada(float y) {
  if (y < 3.0) {
    float t = 1.0 / (1.0 + 0.3275911 * y);
    return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  }
  float q = 1.0 / (y * y);
  return 0.5641895835 / y * (1.0 - q * (0.5 - q * (0.75 - q * 1.875)));
}
// a massa de ar de Chapman, x = (R + h)/H, mu = cos χ em [0, 1]
float massaDeArDeChapman(float x, float mu) {
  return sqrt(1.5707963 * x) * erfcEscalada(sqrt(0.5 * x) * mu);
}
`;

const TAU = COMPRIMENTOS_DE_ONDA_UM.map(tauRayleighAoNivelDoMar);

/**
 * O SOL VISTO DE FORA ATRAVÉS DO AR: a transmitância de um raio que passa
 * rente à Terra com altura mínima `hMinKm` e atravessa o ar de fora a fora
 * (duas metades de Chapman a 90°). Sem normalizar: o Sol visto do espaço
 * por cima do ar vale 1. `hMinKm < 0` é o raio que bate na Terra — 0.
 */
export function transmitanciaDoRaioRasante(hMinKm: number): [number, number, number] {
  if (hMinKm < 0) return [0, 0, 0];
  const x = (RAIO_DO_AR_KM + hMinKm) / ALTURA_DE_ESCALA_KM;
  const caminho = Math.exp(-hMinKm / ALTURA_DE_ESCALA_KM) * 2 * massaDeArDeChapman(x, 0);
  return [Math.exp(-TAU[0] * caminho), Math.exp(-TAU[1] * caminho), Math.exp(-TAU[2] * caminho)];
}

/** Raio polar do globo desenhado (km): o elipsoide de BODY_AXES. */
const RAIO_POLAR_KM = BODY_AXES.earth[2];

/** Raio do elipsoide (km) na direção de seno de latitude geocêntrica `u`. */
function raioDoElipsoideKm(u: number): number {
  const a = RAIO_DO_AR_KM;
  const c = RAIO_POLAR_KM;
  return (a * c) / Math.sqrt(c * c * (1 - u * u) + a * a * u * u);
}

/** Abaixo desta altitude (km) a câmera estaria DENTRO do ar — ver a guarda. */
export const ALTITUDE_MINIMA_DA_CAMERA_KM = 100;

/** Faixas horizontais do disco solar na média do que fica acima do limbo. */
const FAIXAS_DO_DISCO = 32;

/**
 * O SOL VISTO DA CÂMERA ATRAVÉS DO AR: a transmitância da luz do disco
 * solar que ainda passa por cima da Terra. `v` = câmera − centro da Terra
 * (km), `s` = direção unitária câmera→centro do Sol, `polo` = eixo de
 * rotação unitário — tudo no mesmo referencial, em float64 —, e
 * `raioAngularDoSolRad` o raio aparente do disco.
 *
 * Raio que se afasta da Terra (v·s ≥ 0) devolve [1, 1, 1] EXATO, e é esse
 * o caso de toda vista longe dela; um disco que passa inteiro a mais de
 * ~300 km do chão também dá 1 exato (o caminho de ar vira 0 em float64).
 *
 * O DISCO, NÃO SÓ O CENTRO: a 1,15 raio o disco cobre ~17 km de altura
 * rasante, duas alturas de escala. Pelo raio central o Sol sumiria
 * inteiro (T = 0) com a metade de cima ainda acima do limbo. Aqui o disco
 * é cortado em faixas paralelas ao limbo; cada faixa tem a altura rasante
 * do raio dela, e o T é a média, pesada pela largura da faixa, das que
 * passam por cima do chão — a cor da parte que se vê (a de trás o globo
 * esconde pela profundidade). Sem escurecimento de limbo. Um disco todo
 * abaixo do limbo dá 0.
 *
 * A ALTURA É SOBRE O ELIPSOIDE do globo desenhado, não sobre o raio
 * equatorial: sobre os polos o chão fica 21 km mais baixo, e medir pelo
 * equador apagaria o Sol até ~0,3° antes de o globo cobri-lo.
 *
 * A GUARDA DA CÂMERA BAIXA: a conta assume a câmera FORA do ar (o raio
 * atravessa as duas metades). O Atlas para a 408 km do chão, bem acima; se a
 * câmera descer abaixo de `ALTITUDE_MINIMA_DA_CAMERA_KM`, as alturas
 * ficam presas em ≥ 0 — esta conta nunca apaga o Sol ali (quem o esconde
 * atrás do chão é a profundidade do globo), e o caminho sai superestimado,
 * nunca NaN.
 *
 * Fora do escopo, declarado: a refração (o Sol rente ao limbo sobe ~0,5° e
 * achata) e o gradiente de cor dentro do disco; aqui só a cor e a perda de
 * luz, uma por quadro.
 */
export function transmitanciaDoSolVisto(
  v: ArrayLike<number>,
  s: ArrayLike<number>,
  polo: ArrayLike<number>,
  raioAngularDoSolRad: number
): [number, number, number] {
  const b = v[0] * s[0] + v[1] * s[1] + v[2] * s[2];
  if (!(b < 0)) return [1, 1, 1];
  const qx = v[0] - b * s[0];
  const qy = v[1] - b * s[1];
  const qz = v[2] - b * s[2];
  const r = Math.hypot(qx, qy, qz);
  const uRasante = r > 0 ? (qx * polo[0] + qy * polo[1] + qz * polo[2]) / r : 0;
  const raioDoChao = raioDoElipsoideKm(uRasante);
  const dCam = Math.hypot(v[0], v[1], v[2]);
  const uCam = dCam > 0 ? (v[0] * polo[0] + v[1] * polo[1] + v[2] * polo[2]) / dCam : 0;
  const cameraNoAr = dCam - raioDoElipsoideKm(uCam) < ALTITUDE_MINIMA_DA_CAMERA_KM;
  // girar o raio de y no plano de v e s (y > 0 = para longe da Terra) leva
  // a distância rasante de r a r·cos y + L·sen y, com L = −b
  const rho = raioAngularDoSolRad > 0 ? raioAngularDoSolRad : 0;
  const n = rho > 0 ? FAIXAS_DO_DISCO : 1;
  const soma: [number, number, number] = [0, 0, 0];
  let peso = 0;
  for (let k = 0; k < n; k++) {
    const f = rho > 0 ? -1 + (2 * k + 1) / n : 0;
    const y = f * rho;
    const h = r * Math.cos(y) - b * Math.sin(y) - raioDoChao;
    const hKm = cameraNoAr ? Math.max(h, 0) : h;
    if (hKm < 0) continue;
    const w = Math.sqrt(1 - f * f);
    const t = transmitanciaDoRaioRasante(hKm);
    soma[0] += t[0] * w;
    soma[1] += t[1] * w;
    soma[2] += t[2] * w;
    peso += w;
  }
  if (!(peso > 0)) return [0, 0, 0];
  return [soma[0] / peso, soma[1] / peso, soma[2] / peso];
}

/** O topo do ar medido: 100 km = 12,5 alturas de escala, onde a
 *  densidade já é e^(−12,5) ≈ 4e-6 da do chão — abaixo da casca (1,025,
 *  ~160 km), então todo raio que cruza este ar tem fragmento nela. */
export const ALTURA_DO_TOPO_DO_AR_KM = 100;

/**
 * O ESPALHAMENTO MÚLTIPLO (08/10) — a luz que já espalhou uma vez (no ar
 * ou no chão) e espalha de novo. Sem ele o limbo e o véu ficam só com a
 * primeira ordem, e no azul perto do chão a segunda em diante é da mesma
 * ordem de grandeza.
 *
 * O MÉTODO é o de Hillaire (2020), "A Scalable and Production Ready Sky
 * and Atmosphere Rendering Technique", Computer Graphics Forum 39(4)
 * (EGSR), §5.5: num ponto a h km com o Sol a cos χ do zênite,
 *
 *     L₂ = média, sobre a esfera de direções ω, de L'(ω), com
 *     L'(ω) = ∫ β·T_vista·T_sol·P(ω·s)/(4π) ds  +  T_chão·(A/π)·max(n·s, 0)·T_sol,chão
 *     f  = média de ∫ β·T_vista ds      (a fração que o ar devolve de uma
 *                                          luz isótropa de valor 1)
 *     Ψ  = L₂·(1 + f + f² + …) = L₂ / (1 − f)
 *
 * — a fase isótropa nas ordens ≥ 3, e a hipótese de que a luz em volta do
 * ponto é a mesma dos vizinhos (a série geométrica). No ar conservativo
 * (β de espalhamento = β de extinção, sem absorção) f é a média de
 * 1 − T(ω), sempre < 1: a série converge. A fonte de cada amostra do
 * raio da câmera vira β·(T_sol·P(θ)/4π + Ψ).
 *
 * UMA DIFERENÇA DO ARTIGO, medida: na primeira volta (o L') entra a fase
 * de Rayleigh de verdade, P = ¾(1 + (ω·s)²), e não a isótropa que
 * Hillaire usa ali por simplicidade — com o Sol fixo na célula da tabela
 * ela sai de graça. Com a isótropa, a série passava do limite do ar
 * conservativo: no ponto subsolar sobre chão preto, F↑(topo) + F↓(chão)
 * dava 0,5% (vermelho) a 2,4% (azul) a MAIS do que o ar tira do feixe do
 * Sol, igual com a tabela fina (o erro é do método, não da grade); com a
 * de Rayleigh fica 0,7% abaixo, o vazamento de lado da esfera (o juiz
 * mora em terra.test.ts).
 *
 * O AR é o MESMO da luz do pôr do sol (τ_R, H, R; aerossol zero) e o MESMO
 * caminho do Sol (`caminhoDoSolNoAr`, gêmeo de `caminhoDoSol`), numa
 * esfera — o frame esticado dos shaders. Guarda-se π·Ψ, nas unidades do
 * chão (π·L/E), três canais.
 *
 * O CHÃO devolve A = 0,29: o albedo de Bond da Terra medido pelo CERES
 * (Stephens et al. 2015, Rev. Geophys. 53, 141) — o chão e as nuvens
 * juntos, na média do planeta, porque uma tabela única não sabe se embaixo
 * há mar (0,06) ou nuvem (0,6). Ele carrega dentro os ~0,06 do próprio ar,
 * contados de novo no salto do chão: uma estimativa por cima, declarada.
 *
 * A GRADE: 32 colunas em cos χ de −1 a 1 (a noite entra: o crepúsculo
 * vem daqui) e 16 linhas em altura com h = 100 km·(j/15)², mais finas
 * perto do chão. As direções: cos θ em faixas que se apertam no horizonte
 * do ponto, dos dois lados (8 no céu, 4 no chão — é ali, entre o raio
 * rasante que atravessa o ar e o que bate no chão, que a média muda de
 * repente), vezes 2 em φ de 0 a π (a simetria do plano do Sol dobra a
 * conta); 16 passos por raio, na forma que conserva energia. Contra 160 +
 * 80 direções e 100 passos ela erra no máximo 4% onde π·Ψ passa de 0,02
 * (e 0,0013 em valor absoluto), a ~10⁵ passos — dezenas de ms, UMA vez
 * na CPU (o ar não muda); o limbo e o véu a leem.
 */
export const ESPALHAMENTO_MULTIPLO = {
  colunas: 32,
  linhas: 16,
  topoKm: ALTURA_DO_TOPO_DO_AR_KM,
  albedoDoChao: 0.29,
  direcoesCeu: 8,
  direcoesChao: 4,
  direcoesPhi: 2,
  passos: 16,
} as const;

/** O raio do Sol até um ponto a `alturaKm`, cosseno do zênite
 *  `cosZenite`, passa por cima do globo? (gêmeo de `solAlcancaOAr`) */
function solAlcancaOArCpu(alturaKm: number, cosZenite: number): boolean {
  const r = RAIO_DO_AR_KM + alturaKm;
  return cosZenite >= 0 || r * r * (1 - cosZenite * cosZenite) >= RAIO_DO_AR_KM * RAIO_DO_AR_KM;
}

/** O caminho do Sol até o ponto, em massas de ar verticais do nível do
 *  mar — o gêmeo em CPU de `caminhoDoSol` (a derivação mora lá). Só vale
 *  com o Sol alcançando o ponto (`solAlcancaOArCpu`). */
export function caminhoDoSolNoAr(alturaKm: number, cosZenite: number): number {
  const H = ALTURA_DE_ESCALA_KM;
  const r = RAIO_DO_AR_KM + alturaKm;
  const densidade = Math.exp(-alturaKm / H);
  if (cosZenite >= 0) return densidade * massaDeArDeChapman(r / H, Math.min(cosZenite, 1));
  const rRasante = r * Math.sqrt(Math.max(1 - cosZenite * cosZenite, 0));
  const hRasante = Math.max(rRasante - RAIO_DO_AR_KM, 0);
  return Math.max(
    2 * Math.exp(-hRasante / H) * massaDeArDeChapman(rRasante / H, 0) -
      densidade * massaDeArDeChapman(r / H, Math.min(-cosZenite, 1)),
    0
  );
}

/**
 * A TABELA π·Ψ (RGBA, `colunas` × `linhas`, a linha j na altura
 * topo·(j/(linhas − 1))², a coluna i em cos χ = −1 + 2i/(colunas − 1)).
 * O alfa leva a fração f do azul, para quem quiser conferir a série.
 * O chamador guarda o resultado.
 */
export function tabelaDoEspalhamentoMultiplo(
  albedo: number = ESPALHAMENTO_MULTIPLO.albedoDoChao
): Float32Array {
  const { colunas, linhas, topoKm, direcoesCeu, direcoesChao, direcoesPhi, passos } = ESPALHAMENTO_MULTIPLO;
  const R = RAIO_DO_AR_KM;
  const H = ALTURA_DE_ESCALA_KM;
  const rTopo = R + topoKm;
  const [t0, t1, t2] = COMPRIMENTOS_DE_ONDA_UM.map(tauRayleighAoNivelDoMar) as [number, number, number];
  const umSobre4Pi = 1 / (4 * Math.PI);
  const chaoSobrePi = albedo / Math.PI;
  const saida = new Float32Array(colunas * linhas * 4);
  for (let j = 0; j < linhas; j++) {
    const r0 = R + topoKm * (j / (linhas - 1)) ** 2;
    // as direções da linha: cos θ em faixas que se apertam no horizonte
    // do ponto (μ_h), dos dois lados — o céu e o chão
    const muH = -Math.sqrt(Math.max(1 - (R / r0) ** 2, 0));
    const direcoes: [number, number, number, number][] = [];
    for (const [n, largura, sinal] of [
      [direcoesCeu, 1 - muH, 1],
      [direcoesChao, 1 + muH, -1],
    ] as const) {
      for (let a = 0; a < n; a++) {
        const u = (a + 0.5) / n;
        const mu = muH + sinal * largura * u * u;
        const peso = (2 * largura * u) / n / direcoesPhi;
        const seno = Math.sqrt(Math.max(1 - mu * mu, 0));
        for (let b = 0; b < direcoesPhi; b++) {
          const phi = (Math.PI * (b + 0.5)) / direcoesPhi;
          direcoes.push([seno * Math.cos(phi), mu, seno * Math.sin(phi), peso]);
        }
      }
    }
    for (let i = 0; i < colunas; i++) {
      const muS = -1 + (2 * i) / (colunas - 1);
      const sx = Math.sqrt(Math.max(1 - muS * muS, 0));
      let l0 = 0, l1 = 0, l2 = 0, f0 = 0, f1 = 0, f2 = 0, somaDosPesos = 0;
      for (const [dx, dy, dz, peso] of direcoes) {
        // o raio p(t) = (0, r0, 0) + t·d: o chão, se o cruza, senão o topo
        const b = r0 * dy;
        const discChao = b * b - (r0 * r0 - R * R);
        const chao = b < 0 && discChao >= 0;
        const tMax = chao ? -b - Math.sqrt(discChao) : -b + Math.sqrt(Math.max(b * b - (r0 * r0 - rTopo * rTopo), 0));
        const dt = Math.max(tMax, 0) / passos;
        // a primeira volta com a fase de Rayleigh do Sol para este raio
        const cosFase = dx * sx + dy * muS;
        const fase = 0.75 * (1 + cosFase * cosFase);
        let v0 = 1, v1 = 1, v2 = 1;
        let rl0 = 0, rl1 = 0, rl2 = 0, rf0 = 0, rf1 = 0, rf2 = 0;
        for (let k = 0; k < passos; k++) {
          const t = (k + 0.5) * dt;
          const px = t * dx;
          const py = r0 + t * dy;
          const pz = t * dz;
          const r = Math.sqrt(px * px + py * py + pz * pz);
          const hKm = Math.max(r - R, 0);
          const camada = (Math.exp(-hKm / H) * dt) / H;
          const a0 = Math.exp(-t0 * camada);
          const a1 = Math.exp(-t1 * camada);
          const a2 = Math.exp(-t2 * camada);
          const e0 = v0 * (1 - a0);
          const e1 = v1 * (1 - a1);
          const e2 = v2 * (1 - a2);
          rf0 += e0;
          rf1 += e1;
          rf2 += e2;
          const cosZ = (px * sx + py * muS) / Math.max(r, 1e-6);
          if (solAlcancaOArCpu(hKm, cosZ)) {
            const c = caminhoDoSolNoAr(hKm, cosZ);
            rl0 += e0 * Math.exp(-t0 * c) * umSobre4Pi * fase;
            rl1 += e1 * Math.exp(-t1 * c) * umSobre4Pi * fase;
            rl2 += e2 * Math.exp(-t2 * c) * umSobre4Pi * fase;
          }
          v0 *= a0;
          v1 *= a1;
          v2 *= a2;
        }
        if (chao) {
          // o chão no fim do raio, Lambert, iluminado pelo Sol que o ar deixa chegar
          const muChao = (tMax * dx * sx + (r0 + tMax * dy) * muS) / R;
          if (muChao > 0) {
            const c = caminhoDoSolNoAr(0, muChao);
            rl0 += v0 * chaoSobrePi * muChao * Math.exp(-t0 * c);
            rl1 += v1 * chaoSobrePi * muChao * Math.exp(-t1 * c);
            rl2 += v2 * chaoSobrePi * muChao * Math.exp(-t2 * c);
          }
        }
        l0 += peso * rl0;
        l1 += peso * rl1;
        l2 += peso * rl2;
        f0 += peso * rf0;
        f1 += peso * rf1;
        f2 += peso * rf2;
        somaDosPesos += peso;
      }
      const o = 4 * (j * colunas + i);
      const n = somaDosPesos;
      saida[o] = (Math.PI * (l0 / n)) / (1 - f0 / n);
      saida[o + 1] = (Math.PI * (l1 / n)) / (1 - f1 / n);
      saida[o + 2] = (Math.PI * (l2 / n)) / (1 - f2 / n);
      saida[o + 3] = f2 / n;
    }
  }
  return saida;
}
