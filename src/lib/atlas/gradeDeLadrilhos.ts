import type { Vec3 } from './frameGalactico';

export interface Ladrilho {
  nivel: number;
  linha: number;
  coluna: number;
}

export interface GradeDeLadrilhos {
  grausDoNivel0: number;
  pxDoLadrilho: number;
  nivelRaiz: number;
  nivelMaximo: number;
}

// GetCapabilities do GIBS (wmts/epsg4326/best, 03/12/2026), conjunto 500m.
// A origem é (−180°, +90°), com linhas para o sul e colunas para o leste.
export const GRADE_GIBS_4326: GradeDeLadrilhos = {
  grausDoNivel0: 288,
  pxDoLadrilho: 512,
  nivelRaiz: 3,
  nivelMaximo: 7,
};

/**
 * A grade da LUA: 8, 16, 32 e 64 pixels por grau. O nível mais fino é o passo
 * nativo do LDEM do LOLA/LRO, um texel por célula: abaixo dele não há dado.
 */
export const GRADE_DA_LUA: GradeDeLadrilhos = {
  grausDoNivel0: 45,
  pxDoLadrilho: 360,
  nivelRaiz: 0,
  nivelMaximo: 3,
};

const DEG_PARA_RAD = Math.PI / 180;
const RAD_PARA_DEG = 180 / Math.PI;

export function ladoEmGraus(grade: GradeDeLadrilhos, nivel: number): number {
  return grade.grausDoNivel0 / 2 ** nivel;
}

export function matrizDoNivel(grade: GradeDeLadrilhos, nivel: number) {
  const lado = ladoEmGraus(grade, nivel);
  const colunas = 360 / lado;
  const linhas = 180 / lado;
  return {
    colunas: Math.ceil(colunas - colunas * Number.EPSILON),
    linhas: Math.ceil(linhas - linhas * Number.EPSILON),
  };
}

export function limitesDoLadrilho(grade: GradeDeLadrilhos, l: Ladrilho) {
  const lado = ladoEmGraus(grade, l.nivel);
  return {
    oeste: -180 + l.coluna * lado,
    leste: Math.min(180, -180 + (l.coluna + 1) * lado),
    norte: 90 - l.linha * lado,
    sul: Math.max(-90, 90 - (l.linha + 1) * lado),
  };
}

export function chaveDoLadrilho(l: Ladrilho): string {
  return `${l.nivel}/${l.linha}/${l.coluna}`;
}

export function raizes(grade: GradeDeLadrilhos): Ladrilho[] {
  const nivel = grade.nivelRaiz;
  const { colunas, linhas } = matrizDoNivel(grade, nivel);
  const ladrilhos: Ladrilho[] = [];
  for (let linha = 0; linha < linhas; linha += 1) {
    for (let coluna = 0; coluna < colunas; coluna += 1) {
      ladrilhos.push({ nivel, linha, coluna });
    }
  }
  return ladrilhos;
}

export function filhos(grade: GradeDeLadrilhos, l: Ladrilho): Ladrilho[] {
  if (l.nivel < grade.nivelRaiz || l.nivel >= grade.nivelMaximo) return [];
  const nivel = l.nivel + 1;
  const linha = l.linha * 2;
  const coluna = l.coluna * 2;
  return [
    { nivel, linha, coluna },
    { nivel, linha, coluna: coluna + 1 },
    { nivel, linha: linha + 1, coluna },
    { nivel, linha: linha + 1, coluna: coluna + 1 },
  ];
}

/** O nível está entre o da raiz e o do próprio ladrilho. */
export function ancestral(l: Ladrilho, nivel: number): Ladrilho {
  const fator = 2 ** (l.nivel - nivel);
  return { nivel, linha: Math.floor(l.linha / fator), coluna: Math.floor(l.coluna / fator) };
}

/** UV cresce para leste e norte, como nos bitmaps com `flipY` de `texturas.ts`. */
export function janelaNoAncestral(l: Ladrilho, a: Ladrilho) {
  const escala = 2 ** (a.nivel - l.nivel);
  return {
    desvioU: l.coluna * escala - a.coluna,
    desvioV: a.linha + 1 - (l.linha + 1) * escala,
    escalaU: escala,
    escalaV: escala,
  };
}

export function janelaNoGlobo(grade: GradeDeLadrilhos, l: Ladrilho) {
  const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
  return {
    desvioU: (oeste + 180) / 360,
    desvioV: (sul + 90) / 180,
    escalaU: (leste - oeste) / 360,
    escalaV: (norte - sul) / 180,
  };
}

/** SphereGeometry usa u = (lon + 180) / 360. Quem chama confere a convenção contra o mapa do corpo. */
export function direcaoDe(lonGraus: number, latGraus: number): Vec3 {
  const lon = lonGraus * DEG_PARA_RAD;
  const lat = latGraus * DEG_PARA_RAD;
  const cosLat = Math.cos(lat);
  return [cosLat * Math.cos(lon), Math.sin(lat), -cosLat * Math.sin(lon)];
}

export interface VistaDosLadrilhos {
  /** Posição no referencial do corpo, em raios. */
  posicao: Vec3;
  eixo: Vec3;
  /** Meia diagonal do campo, em radianos. */
  meioAngulo: number;
  pxPorRadiano: number;
}

export interface OpcoesDosLadrilhos {
  limiarPx?: number;
  maxLadrilhos: number;
  relevoMaximo: number;
}

function anguloEntre([ax, ay, az]: Vec3, [bx, by, bz]: Vec3): number {
  const cruz = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  return Math.atan2(cruz, ax * bx + ay * by + az * bz);
}

export function texelNaTela(
  grade: GradeDeLadrilhos, l: Ladrilho, vista: VistaDosLadrilhos, relevoMaximo: number
): number {
  const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
  const [x, y, z] = vista.posicao;
  const distancia = Math.hypot(x, y, z);
  const lonCentro = (oeste + leste) / 2;
  const lonCam = Math.atan2(-z, x) * RAD_PARA_DEG;
  const lon = lonCentro + ((lonCam - lonCentro + 540) % 360 - 180);
  const lat = Math.asin(Math.min(1, Math.max(-1, y / distancia))) * RAD_PARA_DEG;
  const lonP = Math.min(leste, Math.max(oeste, lon));
  const latP = Math.min(norte, Math.max(sul, lat));
  const raioDoRelevo = 1 + relevoMaximo;
  let distMin = 1e-6;
  // O grampo usa a volta do ladrilho junto ao meridiano de 180°.
  if (lon !== lonP || lat !== latP || distancia > raioDoRelevo) {
    const [px, py, pz] = direcaoDe(lonP, latP);
    const ateChao = Math.hypot(x - px, y - py, z - pz);
    const ateRelevo = Math.hypot(x - px * raioDoRelevo, y - py * raioDoRelevo, z - pz * raioDoRelevo);
    distMin = Math.max(Math.min(ateChao, ateRelevo), 1e-6);
  }
  return (ladoEmGraus(grade, l.nivel) * DEG_PARA_RAD / grade.pxDoLadrilho) / distMin * vista.pxPorRadiano;
}

export function selecionarLadrilhos(
  grade: GradeDeLadrilhos, vista: VistaDosLadrilhos, opcoes: OpcoesDosLadrilhos
): { ladrilhos: Ladrilho[]; limiarUsado: number } {
  const { relevoMaximo, maxLadrilhos } = opcoes;
  const [x, y, z] = vista.posicao;
  const distancia = Math.hypot(x, y, z);
  const d = Math.max(distancia, 1 + 1e-6);
  const calota: Vec3 = [x / distancia, y / distancia, z / distancia];
  const raioDaCalota = Math.acos(1 / d) + Math.acos(1 / (1 + relevoMaximo));
  const iniciais = raizes(grade);
  // Limiar nulo ou negativo nunca afrouxaria (0 · √2 = 0) e o laço do teto não terminaria.
  let limiarUsado = Math.max(opcoes.limiarPx ?? 1, 1e-6);

  type ComAngulo = { ladrilho: Ladrilho; angulo: number };
  let selecionados: ComAngulo[];
  for (;;) {
    const folhas: ComAngulo[] = [];
    const raizesVisiveis: ComAngulo[] = [];

    function visitar(l: Ladrilho): void {
      const { oeste, leste, norte, sul } = limitesDoLadrilho(grade, l);
      const lonCentro = (oeste + leste) / 2;
      const latCentro = (norte + sul) / 2;
      const centro = direcaoDe(lonCentro, latCentro);
      let rho = 0;
      // O raio angular cobre os quatro cantos e os quatro meios de aresta.
      for (const lon of [oeste, lonCentro, leste]) {
        for (const lat of [sul, latCentro, norte]) {
          if (lon === lonCentro && lat === latCentro) continue;
          rho = Math.max(rho, anguloEntre(centro, direcaoDe(lon, lat)));
        }
      }
      if (anguloEntre(centro, calota) > raioDaCalota + rho) return;

      const raio = 2 * Math.sin(rho / 2) + relevoMaximo;
      const v: Vec3 = [centro[0] - x, centro[1] - y, centro[2] - z];
      const distAoCentro = Math.hypot(...v);
      const angulo = distAoCentro > raio ? anguloEntre(v, vista.eixo) : undefined;
      if (angulo !== undefined && angulo > vista.meioAngulo + Math.asin(raio / distAoCentro)) return;

      const refina = l.nivel < grade.nivelMaximo && texelNaTela(grade, l, vista, relevoMaximo) > limiarUsado;
      if (l.nivel === grade.nivelRaiz || !refina) {
        const entrada = { ladrilho: l, angulo: angulo ?? anguloEntre(v, vista.eixo) };
        if (l.nivel === grade.nivelRaiz) raizesVisiveis.push(entrada);
        if (!refina) folhas.push(entrada);
      }
      if (refina) for (const filho of filhos(grade, l)) visitar(filho);
    }

    for (const l of iniciais) visitar(l);
    if (raizesVisiveis.length > maxLadrilhos) {
      selecionados = raizesVisiveis;
      break;
    }
    if (folhas.length <= maxLadrilhos) {
      selecionados = folhas;
      break;
    }
    limiarUsado *= Math.SQRT2;
  }

  selecionados.sort((a, b) => a.angulo - b.angulo || chaveDoLadrilho(a.ladrilho).localeCompare(chaveDoLadrilho(b.ladrilho)));
  return { ladrilhos: selecionados.map(({ ladrilho }) => ladrilho), limiarUsado };
}

export class OrcamentoLRU {
  private readonly tetoBytes: number;
  private readonly entradas = new Map<string, { bytes: number; quadro: number }>();
  private totalBytes = 0;

  constructor(tetoBytes: number) {
    this.tetoBytes = tetoBytes;
  }

  get bytes(): number {
    return this.totalBytes;
  }

  tem(chave: string): boolean {
    return this.entradas.has(chave);
  }

  usar(chave: string, quadro: number): boolean {
    const entrada = this.entradas.get(chave);
    if (!entrada) return false;
    entrada.quadro = quadro;
    return true;
  }

  guardar(chave: string, bytes: number, quadro: number): string[] | null {
    const anterior = this.entradas.get(chave);
    let total = this.totalBytes - (anterior?.bytes ?? 0) + bytes;
    const despejadas: string[] = [];
    if (total > this.tetoBytes) {
      // Map e sort estável preservam a ordem de guarda no empate de último uso.
      const candidatas = [...this.entradas]
        .filter(([id, entrada]) => id !== chave && entrada.quadro !== quadro)
        .sort((a, b) => a[1].quadro - b[1].quadro);
      for (const [id, entrada] of candidatas) {
        despejadas.push(id);
        total -= entrada.bytes;
        if (total <= this.tetoBytes) break;
      }
      if (total > this.tetoBytes) return null;
    }

    for (const id of despejadas) this.entradas.delete(id);
    this.entradas.set(chave, { bytes, quadro });
    this.totalBytes = total;
    return despejadas;
  }

  soltar(chave: string): void {
    const entrada = this.entradas.get(chave);
    if (!entrada) return;
    this.entradas.delete(chave);
    this.totalBytes -= entrada.bytes;
  }
}
