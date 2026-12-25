// ============================================================
// OS LADRILHOS DA LUA — relevo e cor MEDIDOS do globo inteiro, na grade
// `GRADE_DA_LUA`: 360 px por ladrilho, 8, 16, 32 e 64 pixels por grau. O
// nível mais fino é o passo nativo do LDEM, célula por texel, sem reamostrar
// (só o ruído das trilhas sai, `limpaAsTrilhas`); cada nível acima é a média
// exata das células que cobre.
//
//   node scripts/data/atlas/lua-ladrilhos.mjs --saida <pasta vazia>
//        --ldem ldem_64_uint.tif --wac lroc_color_poles_8k.tif --ldam ldam_10_float.img
//
// ALTURA (`altura/{nivel}/{linha}/{coluna}.webp`): metros = (R·256 + G) × B × 0,5
// − 10000 sobre a esfera de 1737,4 km. É a `ladrilhoDeAltura` da Terra, com a
// borda de 1 texel do vizinho. B é o passo do ladrilho, um só nele inteiro: com
// o meio metro da fonte em toda parte a Lua sozinha somava 363 MB e o site
// passava do 1 GB do GitHub Pages. O passo sai do próprio chão
// (`passoDoLadrilho`): 0,5 m no mar liso, até 5 m na serra do nível fino.
//
// COR (`cor/…`, níveis 0–2; a fonte tem 22,8 px por grau): duas medidas do
// LRO. De 50° S a 50° N, o mosaico da câmera (WAC, normalizado, sem sombra de
// relevo pintada). O produto da NASA fecha os polos com o laser num brilho
// ~25 % maior que o do mosaico (medido: razão 1,27 além de 66° contra 1,04 até
// 56°), um degrau redondo que não existe na Lua; por isso, de 50° a 58° ele
// cede ao albedo do laser (LDAM) levado à escala do mosaico pela reta ajustada
// na faixa em que os dois valem (30–56°). O laser é suavizado em 4 km: é o
// ruído das órbitas, que convergem no polo. O brilho médio e a tinta são os da
// régua da casa para a Lua (`reguaDosMapas.relatorio.json`).
// ============================================================

import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { GRADE_DA_LUA, chaveDoLadrilho } from '../../../src/lib/atlas/gradeDeLadrilhos.ts';
import { ladrilhoDeAltura, ladrilhosDoPedido, webpDoLadrilho } from './relevo-terra-ladrilhos.mjs';

const SVS = 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/';
const FONTES = Object.freeze({
  ldem: { arquivo: 'ldem_64_uint.tif', url: `${SVS}ldem_64_uint.tif`, sha256: '0f40bce8b42864deddb6943a38474879e691d5b20647aa5e54c2612b23106499', credito: 'NASA SVS 4720 (CGI Moon Kit), LOLA/LRO' },
  wac: { arquivo: 'lroc_color_poles_8k.tif', url: `${SVS}lroc_color_poles_8k.tif`, sha256: '4af8b0cd4d50c30851359d98e7e72040240dd8d03256b58b345b5b76e9edb4ef', credito: 'NASA SVS 4720 (CGI Moon Kit), LROC WAC/LRO, ASU' },
  ldam: { arquivo: 'ldam_10_float.img', sha256: '6a14cac07b26e3d2c8576823e20c7f4aa47afb0b65ba55df11cf67e64c7b3761', credito: 'NASA PDS, LRO-L-LOLA-4-GDR-V1.0' },
});

/** os níveis em que a cor existe: o 2 (32 px por grau) já passa da fonte (22,8) */
const NIVEIS_DA_COR = [0, 1, 2];

/** o código da fonte em [R, G], sem conta nenhuma */
export function codificaDaLua(codigo) {
  if (!Number.isInteger(codigo) || codigo < 0 || codigo > 65535) throw new Error(`código ${codigo} fora de 16 bits`);
  return [codigo >> 8, codigo & 255];
}

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const paraByte = (v) => Math.max(0, Math.min(255, Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
const RAD = Math.PI / 180;
const latDaLinha = (j, h) => 90 - ((j + 0.5) * 180) / h;

/** amostra bilinear de uma grade global (linha 0 ao norte, coluna 0 em −180°), com a volta de ±180° e o outro lado do polo */
function amostra({ dados, w, h }, x, y) {
  const x0 = Math.floor(x - 0.5);
  const y0 = Math.floor(y - 0.5);
  const fx = x - 0.5 - x0;
  const fy = y - 0.5 - y0;
  const em = (i, j) => {
    const alem = j < 0 || j >= h;
    const linha = j < 0 ? -1 - j : j >= h ? 2 * h - 1 - j : j;
    return dados[linha * w + ((((i + (alem ? w / 2 : 0)) % w) + w) % w)];
  };
  return (em(x0, y0) * (1 - fx) + em(x0 + 1, y0) * fx) * (1 - fy) + (em(x0, y0 + 1) * (1 - fx) + em(x0 + 1, y0 + 1) * fx) * fy;
}

/** média gaussiana de `sigmaKm` no chão: a janela em longitude abre com 1/cos(lat) */
function suaviza({ dados, w, h }, sigmaKm, raioKm = 1737.4) {
  const passoKm = (Math.PI / h) * raioKm;
  const passe = (sigmaDaLinha, le) => {
    const saida = new Float32Array(w * h);
    for (let j = 0; j < h; j += 1) {
      const s = sigmaDaLinha(j);
      const n = Math.min(w / 4, Math.ceil(3 * s));
      const k = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * s * s)));
      const soma = k.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w; i += 1) {
        let v = 0;
        for (let d = -n; d <= n; d += 1) v += k[d + n] * le(i, j, d);
        saida[j * w + i] = v / soma;
      }
    }
    return saida;
  };
  const leste = passe(
    (j) => sigmaKm / (passoKm * Math.max(0.02, Math.cos(latDaLinha(j, h) * RAD))),
    (i, j, d) => dados[j * w + ((((i + d) % w) + w) % w)]
  );
  const norte = passe(() => sigmaKm / passoKm, (i, j, d) => {
    const r = j + d;
    const alem = r < 0 || r >= h;
    return leste[(r < 0 ? -1 - r : r >= h ? 2 * h - 1 - r : r) * w + ((i + (alem ? w / 2 : 0)) % w)];
  });
  return { dados: norte, w, h };
}

/**
 * O ALBEDO ÚNICO (luminância linear, na grade do mosaico): o mosaico até 50°,
 * o laser na escala dele além de 58°. Devolve também a reta usada.
 */
export function fundeAlbedo(wac, ldam) {
  const { w, h } = wac;
  const doLaser = new Float32Array(w * h);
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) doLaser[j * w + i] = amostra(ldam, ((i + 0.5) * ldam.w) / w, ((j + 0.5) * ldam.h) / h);
  }
  // mínimos quadrados ponderados pela área, só onde os dois são medida limpa
  let s = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let j = 0; j < h; j += 1) {
    const lat = Math.abs(latDaLinha(j, h));
    if (lat < 30 || lat > 56) continue;
    const p = Math.cos(lat * RAD);
    for (let i = 0; i < w; i += 1) {
      const x = doLaser[j * w + i];
      const y = wac.dados[j * w + i];
      s += p; sx += p * x; sy += p * y; sxx += p * x * x; sxy += p * x * y;
    }
  }
  const b = (s * sxy - sx * sy) / (s * sxx - sx * sx);
  const a = (sy - b * sx) / s;
  const dados = new Float32Array(w * h);
  for (let j = 0; j < h; j += 1) {
    const t = Math.min(1, Math.max(0, (Math.abs(latDaLinha(j, h)) - 50) / 8));
    const doPolo = t * t * (3 - 2 * t);
    for (let i = 0; i < w; i += 1) {
      const k = j * w + i;
      dados[k] = Math.max(0, wac.dados[k] * (1 - doPolo) + (a + b * doLaser[k]) * doPolo);
    }
  }
  return { albedo: { dados, w, h }, reta: { a, b } };
}

/** o ganho por canal que leva a média (por área) do albedo à régua da casa */
function ganhosDaRegua({ dados, w, h }, { p0, RG, BG }) {
  let soma = 0;
  let area = 0;
  for (let j = 0; j < h; j += 1) {
    const p = Math.cos(latDaLinha(j, h) * RAD);
    let linha = 0;
    for (let i = 0; i < w; i += 1) linha += dados[j * w + i];
    soma += linha * p;
    area += w * p;
  }
  return [p0 * RG, p0, p0 * BG].map((alvo) => (alvo * area) / soma);
}

/** a grade em `pxPorGrau`: média da caixa do texel (ou a bilinear, quando ele é menor que a célula) */
function reamostra(origem, pxPorGrau) {
  const w = 360 * pxPorGrau;
  const h = 180 * pxPorGrau;
  const dados = new Float32Array(w * h);
  const razao = origem.w / w;
  const n = Math.max(1, Math.ceil(razao));
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) {
      let v = 0;
      for (let q = 0; q < n; q += 1) for (let p = 0; p < n; p += 1) v += amostra(origem, (i + (p + 0.5) / n) * razao, (j + (q + 0.5) / n) * razao);
      dados[j * w + i] = v / (n * n);
    }
  }
  return { dados, w, h };
}

/**
 * O RUÍDO DAS PASSAGENS DO SATÉLITE, fora do LDEM. O laser mede em trilhas de
 * norte a sul e cada uma tem o seu erro de posição: nas encostas a grade fica
 * serrilhada de coluna em coluna (medido: a segunda diferença leste-oeste tem
 * correlação 0,85 com a linha vizinha e −0,35 com a coluna vizinha; é listra,
 * e não terreno). Sai só a parte que muda de uma coluna para a outra E segue
 * igual por ~15 linhas; o resto fica como veio. Antes disso, cada linha é
 * promediada na largura de um texel de latitude no chão (1/cos lat colunas):
 * perto do polo as colunas se apertam em metros e guardam só ruído.
 */
export function limpaAsTrilhas(altura, w, h) {
  const MEIA = 7;
  const nucleo = Float32Array.from({ length: 2 * MEIA + 1 }, (_, i) => Math.exp(-((i - MEIA) ** 2) / (2 * 3 * 3)));
  const somaDoNucleo = nucleo.reduce((a, b) => a + b, 0);
  const acumulada = new Float64Array(w + 1);
  const linhaMedia = (j) => {
    const s = Float32Array.from(altura.subarray(j * w, (j + 1) * w));
    const n = Math.min(w, 1 / Math.cos(latDaLinha(j, h) * RAD));
    if (n < 1.001) return s;
    for (let i = 0; i < w; i += 1) acumulada[i + 1] = acumulada[i] + s[i];
    const total = acumulada[w];
    // a integral da linha até x (em colunas), com a volta de ±180°
    const ate = (x) => {
      const voltas = Math.floor(x / w);
      const r = x - voltas * w;
      const k = Math.min(w - 1, Math.floor(r));
      return voltas * total + acumulada[k] + (acumulada[k + 1] - acumulada[k]) * (r - k);
    };
    const media = new Float32Array(w);
    for (let i = 0; i < w; i += 1) media[i] = (ate(i + 0.5 + n / 2) - ate(i + 0.5 - n / 2)) / n;
    return media;
  };
  const linhas = new Map();
  const daLinha = (j) => {
    let l = linhas.get(j);
    if (!l) {
      const m = linhaMedia(j);
      const listra = new Float32Array(w);
      // o que sobra da média binomial de 5 colunas (1 4 6 4 1)/16
      for (let i = 0; i < w; i += 1) listra[i] = 0.625 * m[i] - 0.25 * (m[(i + w - 1) % w] + m[(i + 1) % w]) - 0.0625 * (m[(i + w - 2) % w] + m[(i + 2) % w]);
      l = { m, listra };
      linhas.set(j, l);
    }
    return l;
  };
  const saida = new Uint16Array(w * h);
  const coerente = new Float32Array(w);
  for (let j = 0; j < h; j += 1) {
    coerente.fill(0);
    for (let d = -MEIA; d <= MEIA; d += 1) {
      const { listra } = daLinha(Math.max(0, Math.min(h - 1, j + d)));
      const p = nucleo[d + MEIA] / somaDoNucleo;
      for (let i = 0; i < w; i += 1) coerente[i] += p * listra[i];
    }
    const { m } = daLinha(j);
    for (let i = 0; i < w; i += 1) saida[j * w + i] = Math.max(0, Math.min(65535, Math.round(m[i] - coerente[i])));
    linhas.delete(j - MEIA);
  }
  return saida;
}

/** um ladrilho de cor: 1 texel de borda do vizinho, como o de altura */
export function ladrilhoDeCor({ dados, w, h }, { linha, coluna }, ganhos, grade = GRADE_DA_LUA) {
  const n = grade.pxDoLadrilho;
  const P = n + 2;
  const rgb = Buffer.alloc(P * P * 3);
  for (let j = 0; j < P; j += 1) {
    for (let i = 0; i < P; i += 1) {
      const r = linha * n + j - 1;
      const alem = r < 0 || r >= h;
      const c = coluna * n + i - 1 + (alem ? w / 2 : 0);
      const v = dados[(r < 0 ? -1 - r : r >= h ? 2 * h - 1 - r : r) * w + (((c % w) + w) % w)];
      for (let k = 0; k < 3; k += 1) rgb[3 * (j * P + i) + k] = paraByte(v * ganhos[k]);
    }
  }
  return rgb;
}

/** os passos que um ladrilho pode ter, em meios metros (o quantum da fonte) */
const PASSOS = [1, 2, 4, 6, 8, 10, 12, 16, 24, 32];
/** o passo cabe nestas frações do desnível que o chão liso do ladrilho faz num texel */
const FRACAO_DO_LISO = 0.2;
const FRACAO_DO_MAIS_LISO = 0.4;
/** 5 m no nível fino; o dobro a cada nível acima, como o texel */
const TETO_DO_PASSO = 10;

/**
 * O passo da altura de um ladrilho, em meios metros. Quem manda é o chão mais
 * liso dele: a inclinação média de cada bloco de 40 texels, e dos 81 blocos o
 * quinto mais liso; o primeiro também conta, com o dobro da folga (é o fundo
 * de cratera cercado de serra). O degrau do arredondamento só aparece onde é liso, com o
 * Sol baixo; na serra ele some no relevo.
 */
export function passoDoLadrilho(codigos, { nivel, linha }, grade = GRADE_DA_LUA) {
  const n = grade.pxDoLadrilho;
  const P = n + 2;
  const BLOCO = 40;
  const lado = n / BLOCO;
  const pxPorGrau = (n * 2 ** nivel) / grade.grausDoNivel0;
  const soma = new Float64Array(lado * lado);
  for (let j = 1; j <= n; j += 1) {
    const cosLat = Math.max(0.25, Math.cos(((90 - (linha * n + j - 0.5) / pxPorGrau) * Math.PI) / 180));
    for (let i = 1; i <= n; i += 1) {
      const k = j * P + i;
      const leste = (codigos[k + 1] - codigos[k - 1]) / cosLat;
      const norte = codigos[k + P] - codigos[k - P];
      soma[Math.floor((j - 1) / BLOCO) * lado + Math.floor((i - 1) / BLOCO)] += leste * leste + norte * norte;
    }
  }
  // em meios metros por texel: a diferença central anda dois texels
  const desnivel = Array.from(soma, (s) => Math.sqrt(s / (BLOCO * BLOCO)) / 2).sort((a, b) => a - b);
  const liso = desnivel[Math.floor(desnivel.length / 20)];
  const maior = Math.min(FRACAO_DO_LISO * liso, FRACAO_DO_MAIS_LISO * desnivel[0], TETO_DO_PASSO * 2 ** (grade.nivelMaximo - nivel));
  return PASSOS.findLast((p) => p <= maior) ?? PASSOS[0];
}

/** o ladrilho de altura no passo dele: R·256 + G conta passos, B diz de quanto (em meios metros) */
export function arredondaAltura(rgba, l, grade = GRADE_DA_LUA) {
  const codigos = new Uint16Array(rgba.length / 4);
  for (let k = 0; k < codigos.length; k += 1) codigos[k] = rgba[4 * k] * 256 + rgba[4 * k + 1];
  const passo = passoDoLadrilho(codigos, l, grade);
  const saida = new Uint8Array(rgba.length);
  for (let k = 0; k < codigos.length; k += 1) {
    const [r, g] = codificaDaLua(Math.round(codigos[k] / passo));
    saida.set([r, g, passo, 255], 4 * k);
  }
  return saida;
}

// ------------------------------------------------------------
// E/S

async function confere(arquivo, fonte) {
  const conta = createHash('sha256');
  for await (const parte of createReadStream(arquivo)) conta.update(parte);
  const sha = conta.digest('hex');
  if (sha !== fonte.sha256) throw new Error(`${arquivo}: sha256 ${sha}, esperado ${fonte.sha256} (${fonte.arquivo})`);
}

/** roda `faz` em cada item, `n` por vez (o sharp usa as threads dele) */
async function emLote(itens, n, faz) {
  let proximo = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (proximo < itens.length) await faz(itens[proximo++]);
  }));
}

async function main() {
  const valor = (nome) => {
    const i = process.argv.indexOf(nome);
    if (i < 0 || !process.argv[i + 1]) throw new Error(`falta ${nome} <caminho>`);
    return path.resolve(process.argv[i + 1]);
  };
  const saida = valor('--saida');
  const arquivos = { ldem: valor('--ldem'), wac: valor('--wac'), ldam: valor('--ldam') };
  try {
    if ((await readdir(saida)).length) throw new Error(`${saida} não está vazia — escolha outra pasta (nada é sobrescrito)`);
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
  const t0 = Date.now();
  const diz = (texto) => console.log(`${texto} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  await Promise.all(Object.entries(arquivos).map(([nome, arquivo]) => confere(arquivo, FONTES[nome])));
  diz('sha256 das três fontes conferido');

  const niveis = {};
  let bytes = 0;
  const grava = async (canal, l, webp) => {
    const pasta = path.join(saida, canal, String(l.nivel), String(l.linha));
    await mkdir(pasta, { recursive: true });
    await writeFile(path.join(pasta, `${l.coluna}.webp`), webp);
    bytes += webp.length;
  };

  // ---- a cor
  const lidoWac = await sharp(arquivos.wac, { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = lidoWac.info;
  const luz = new Float32Array(w * h);
  for (let k = 0; k < w * h; k += 1) luz[k] = 0.2126 * LINEAR[lidoWac.data[3 * k]] + 0.7152 * LINEAR[lidoWac.data[3 * k + 1]] + 0.0722 * LINEAR[lidoWac.data[3 * k + 2]];
  const cru = await readFile(arquivos.ldam);
  const dv = new DataView(cru.buffer, cru.byteOffset, cru.byteLength);
  const laser = new Float32Array(3600 * 1800);
  // o LDAM começa em 0° de longitude; a casa, em −180°
  for (let j = 0; j < 1800; j += 1) for (let i = 0; i < 3600; i += 1) laser[j * 3600 + i] = dv.getFloat32(4 * (j * 3600 + ((i + 1800) % 3600)), true);
  const { albedo, reta } = fundeAlbedo({ dados: luz, w, h }, suaviza({ dados: laser, w: 3600, h: 1800 }, 4));
  const regua = JSON.parse(await readFile(new URL('../../../src/lib/atlas/reguaDosMapas.relatorio.json', import.meta.url), 'utf8'));
  const ganhos = ganhosDaRegua(albedo, (regua.corpos ?? regua).moon.alvo);
  diz(`albedo fundido: laser → mosaico ${reta.a.toFixed(4)} + ${reta.b.toFixed(4)}·x; ganhos ${ganhos.map((g) => g.toFixed(4)).join(' ')}`);
  const LADO = GRADE_DA_LUA.pxDoLadrilho + 2;
  for (const nivel of NIVEIS_DA_COR) {
    const global = reamostra(albedo, 8 * 2 ** nivel);
    await emLote(ladrilhosDoPedido([nivel], [], GRADE_DA_LUA), 8, async (l) => {
      const rgb = ladrilhoDeCor(global, l, ganhos);
      // sem perda: nos tons escuros da Lua a compressão comum desenhava quadradinhos
      await grava('cor', l, await sharp(rgb, { raw: { width: LADO, height: LADO, channels: 3 } }).webp({ lossless: true, effort: 5 }).toBuffer());
    });
  }
  diz(`cor gravada: ${(bytes / 2 ** 20).toFixed(1)} MiB`);

  // ---- a altura
  const lido = await sharp(arquivos.ldem, { limitInputPixels: false }).toColourspace('grey16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels } = lido.info;
  if (W !== 23040 || H !== 11520 || channels !== 1) throw new Error(`LDEM de ${W}×${H}×${channels}, esperado 23040×11520×1`);
  const metros = limpaAsTrilhas(new Uint16Array(lido.data.buffer, lido.data.byteOffset, W * H), W, H);
  diz('ruído das trilhas do laser fora');
  let minimo = 65535;
  let maximo = 0;
  for (const c of metros) { if (c < minimo) minimo = c; if (c > maximo) maximo = c; }
  diz(`LDEM: ${minimo * 0.5 - 10000} a ${maximo * 0.5 - 10000} m`);
  const dem = { largura: W, altura: H, metros, agua: new Uint8Array(Math.ceil((W * H) / 8)) };
  for (let nivel = GRADE_DA_LUA.nivelRaiz; nivel <= GRADE_DA_LUA.nivelMaximo; nivel += 1) {
    const antes = bytes;
    const pedidos = ladrilhosDoPedido([nivel], [], GRADE_DA_LUA);
    await emLote(pedidos, 8, async (l) => {
      const { rgba } = ladrilhoDeAltura(dem, l, GRADE_DA_LUA, codificaDaLua);
      await grava('altura', l, await webpDoLadrilho(arredondaAltura(rgba, l), GRADE_DA_LUA));
    });
    niveis[nivel] = pedidos.map(chaveDoLadrilho).length;
    diz(`altura, nível ${nivel}: ${pedidos.length} ladrilhos, ${((bytes - antes) / 2 ** 20).toFixed(1)} MiB`);
  }

  await writeFile(path.join(saida, 'indice.json'), `${JSON.stringify({
    canal: 'relevo e cor medidos da Lua (globo inteiro)',
    grade: { ...GRADE_DA_LUA },
    contrato: {
      versao: 2,
      ladoPx: LADO, bordaPx: 1,
      altura: 'metros = (R·256 + G) × B × 0,5 − 10000 sobre a esfera de 1737,4 km; B é um só por ladrilho; WebP sem perda',
      cor: 'sRGB, albedo medido; WebP sem perda',
      arquivo: '{altura|cor}/{nivel}/{linha}/{coluna}.webp',
    },
    faixaDaAlturaM: [minimo * 0.5 - 10000, maximo * 0.5 - 10000],
    cor: { niveis: NIVEIS_DA_COR, pxPorGrauDaFonte: w / 360, reta, ganhos },
    fontes: FONTES,
    bytes,
    ladrilhosPorNivel: niveis,
  }, null, 2)}\n`);
  diz(`pronto: ${(bytes / 2 ** 20).toFixed(1)} MiB em ${saida}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
