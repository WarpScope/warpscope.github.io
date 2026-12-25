// ============================================================
// OS LADRILHOS DE ALTURA DA TERRA — o terceiro canal do relevo 3D (etapa
// 2e, passo 2): a pirâmide nossa na grade do GIBS (`GRADE_GIBS_4326`), tirada
// do ETOPO 2022 de 30″ (`ETOPO_30`) pela MESMA regra da água de
// `relevo-terra.mjs` (lagos com fundo ao espelho, o resto abaixo de 0 m a 0 m).
//
//   node scripts/data/atlas/relevo-terra-ladrilhos.mjs --saida <pasta>
//        [--niveis 3-6] [--recorte oeste,sul,leste,norte]...
//
// O CONTRATO (Decisão 3 do PLAN.md, com um desvio): 514×514 = 512 + 1 texel
// de borda de cada lado TIRADO DO VIZINHO (também na volta de ±180° e através
// dos polos, onde o vizinho é o ladrilho da longitude oposta); o texel é a
// média das células da fonte cujo centro cai nele (sem célula dentro: a que
// contém o centro do texel), e o centro do texel é o da grade, sem meio texel
// de deslocamento. Altura (m) = R·256 + G − 1000, água em B (255 quando mais
// da metade das células é água), alfa 255. DESVIO: WebP sem perda, não PNG
// (medido em 04/12: −44 %). Ladrilho que seria só mar a 0 m não é gravado —
// a falta dele É esse ladrilho. O `indice.json` lista os gravados por nível.
//
// A soma de cada texel anda as células em ordem canônica (linha real, coluna
// real), então a borda de um ladrilho é, byte a byte, o texel do vizinho, e
// um ladrilho gerado sozinho é o mesmo gerado em lote. Lê o TIFF inteiro:
// ~1,6 GB de arquivo + 3,7 GB de alturas na memória.
// ============================================================

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  GRADE_GIBS_4326, chaveDoLadrilho, ladoEmGraus, limitesDoLadrilho, matrizDoNivel,
} from '../../../src/lib/atlas/gradeDeLadrilhos.ts';
import { conferirArquivoDoCache } from './baixa-texturas.mjs';
import { ETOPO_30, ehAgua, leEtopo } from './relevo-terra.mjs';

/** O que cada ladrilho guarda e como se lê (vai ao `indice.json`). */
export const CONTRATO = Object.freeze({
  ladoPx: 514,
  bordaPx: 1,
  borda: 'o texel do vizinho, também na volta de ±180° e através dos polos (o vizinho da longitude oposta)',
  texel: 'média das células da fonte cujo centro cai nele; centro do texel na grade, sem meio texel de deslocamento',
  altura: 'metros = R·256 + G − 1000 (passo de 1 m)',
  agua: 'B = 255 se mais da metade das células do texel é água (pelo sinal do ETOPO e pelos lagos com fundo), 0 terra',
  alfa: 255,
  formato: 'WebP sem perda',
  arquivo: '{nivel}/{linha}/{coluna}.webp',
  ausente: 'ladrilho sem arquivo = mar a 0 m em todos os texels',
});

const DESLOCAMENTO_M = 1000;

/** A altura (m, inteira) em [R, G]; fora de −1000…64535 recusa. */
export function codificaAltura(metros) {
  const codigo = metros + DESLOCAMENTO_M;
  if (!Number.isInteger(codigo) || codigo < 0 || codigo > 65535) throw new Error(`altura ${metros} m fora do contrato (−1000…64535, inteira)`);
  return [codigo >> 8, codigo & 255];
}

/** A altura (m) de um texel: R·256 + G − 1000. */
export const alturaDoTexel = (r, g) => r * 256 + g - DESLOCAMENTO_M;

/**
 * Para cada texel t = −1…n do eixo, as células [a, b) (no índice da fonte,
 * podendo sair dela) cujo centro cai em [inicio + t·passo, inicio + (t+1)·passo),
 * em unidades de célula. Sem centro dentro: a célula que contém o centro do texel.
 */
function faixasDoEixo(inicio, passo, n) {
  const faixas = [];
  for (let t = -1; t <= n; t += 1) {
    const u0 = inicio + t * passo;
    const u1 = u0 + passo;
    let a = Math.ceil(u0 - 0.5);
    let b = Math.ceil(u1 - 0.5);
    if (b <= a) {
      a = Math.floor((u0 + u1) / 2);
      b = a + 1;
    }
    faixas.push([a, b]);
  }
  return faixas;
}

/**
 * O LADRILHO: `{ rgba, soMar }` — `rgba`, Uint8Array de P·P·4 (P = px + 2,
 * linha 0 ao norte); `soMar`, todo texel água a 0 m (não se grava). `dem`:
 * `{ largura, altura, metros, agua }` como `leEtopo` devolve (linha 0 =
 * norte, coluna 0 = −180°, largura par). `codifica`: a altura média em [R, G];
 * a Lua guarda o código da própria fonte.
 */
export function ladrilhoDeAltura(dem, ladrilho, grade = GRADE_GIBS_4326, codifica = codificaAltura) {
  const { largura: W, altura: H, metros, agua } = dem;
  if (W % 2) throw new Error('a grade da fonte precisa de largura par (o outro lado do polo)');
  const n = grade.pxDoLadrilho;
  const P = n + 2;
  const lado = ladoEmGraus(grade, ladrilho.nivel);
  const { oeste, norte } = limitesDoLadrilho(grade, ladrilho);
  // em unidades de célula: exato para as grades da casa (graus diádicos × células por grau inteiras)
  const colunas = faixasDoEixo(((oeste + 180) * W) / 360, (lado * W) / 360 / n, n);
  const linhas = faixasDoEixo(((90 - norte) * H) / 180, (lado * H) / 180 / n, n);
  const meiaVolta = W / 2;
  // por texel de coluna e lado do polo (0: deste lado, 1: além do polo), as colunas reais em ordem
  const colunasReais = [0, 1].map((alem) =>
    colunas.map(([a, b]) => {
      const cs = [];
      for (let c = a; c < b; c += 1) cs.push((((c + alem * meiaVolta) % W) + W) % W);
      return Int32Array.from(cs.sort((x, y) => x - y));
    })
  );
  // por texel de linha, [linha real, além do polo] em ordem
  const linhasReais = linhas.map(([a, b]) => {
    const rs = [];
    for (let r = a; r < b; r += 1) {
      if (r < 0) rs.push([-1 - r, 1]);
      else if (r >= H) rs.push([2 * H - 1 - r, 1]);
      else rs.push([r, 0]);
    }
    return rs.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  });
  const rgba = new Uint8Array(P * P * 4);
  let soMar = true;
  for (let j = 0; j < P; j += 1) {
    for (let i = 0; i < P; i += 1) {
      let soma = 0;
      let celulas = 0;
      let molhadas = 0;
      for (const [r, alem] of linhasReais[j]) {
        const base = r * W;
        for (const c of colunasReais[alem][i]) {
          soma += metros[base + c];
          if (ehAgua(agua, base + c)) molhadas += 1;
          celulas += 1;
        }
      }
      const h = Math.round(soma / celulas);
      const molhado = 2 * molhadas > celulas;
      if (!molhado || h !== 0) soMar = false;
      const [R, G] = codifica(h);
      const k = 4 * (j * P + i);
      rgba[k] = R;
      rgba[k + 1] = G;
      rgba[k + 2] = molhado ? 255 : 0;
      rgba[k + 3] = 255;
    }
  }
  return { rgba, soMar };
}

/** O WebP sem perda de um ladrilho (`rgba` de P·P·4). Mesma entrada, mesmos bytes. */
export function webpDoLadrilho(rgba, grade = GRADE_GIBS_4326) {
  const P = grade.pxDoLadrilho + 2;
  return sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), { raw: { width: P, height: P, channels: 4 } })
    .webp({ lossless: true, effort: 4 })
    .toBuffer();
}

/** Os ladrilhos pedidos, por nível, linha e coluna: os que tocam algum recorte (sem recorte: todos). */
export function ladrilhosDoPedido(niveis, recortes, grade = GRADE_GIBS_4326) {
  const lista = [];
  for (const nivel of niveis) {
    const { linhas, colunas } = matrizDoNivel(grade, nivel);
    for (let linha = 0; linha < linhas; linha += 1) {
      for (let coluna = 0; coluna < colunas; coluna += 1) {
        const l = { nivel, linha, coluna };
        const b = limitesDoLadrilho(grade, l);
        if (recortes.length && !recortes.some((r) => b.oeste < r.leste && b.leste > r.oeste && b.sul < r.norte && b.norte > r.sul)) continue;
        lista.push(l);
      }
    }
  }
  return lista;
}

/**
 * A PIRÂMIDE: cada ladrilho pedido que não é só mar vai a `grava(ladrilho,
 * rgba)` (assíncrona; quem chama codifica e grava). Devolve, por nível, as
 * chaves (`nivel/linha/coluna`) gravadas, na ordem do pedido.
 */
export async function geraPiramide({ dem, niveis, recortes = [], grade = GRADE_GIBS_4326, grava }) {
  const gravados = {};
  for (const l of ladrilhosDoPedido(niveis, recortes, grade)) {
    const { rgba, soMar } = ladrilhoDeAltura(dem, l, grade);
    if (soMar) continue;
    await grava(l, rgba);
    (gravados[l.nivel] ??= []).push(chaveDoLadrilho(l));
  }
  return gravados;
}

/** O `indice.json`: os gravados por nível, a grade, o contrato, a fonte (com citação e licença) e a água. */
export function indiceDaPiramide({ gravados, fonte, superficie, recortes, grade = GRADE_GIBS_4326 }) {
  const { url, sha256, bytes, largura, altura, citacao, licenca } = fonte;
  return {
    canal: 'altura da Terra (relevo 3D)',
    grade: { nome: 'GIBS EPSG:4326 (500m)', ...grade },
    contrato: CONTRATO,
    fonte: { nome: 'ETOPO 2022 v1, superfície', url, sha256, bytes, largura, altura, citacao, licenca },
    agua: { regra: 'lagos com fundo sobem ao espelho; depois tudo < 0 m vai a 0 m e é água', ...superficie },
    recortes,
    niveis: gravados,
  };
}

// ------------------------------------------------------------
// E/S

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function leArgumentos(argv) {
  const valor = (nome) => {
    const i = argv.indexOf(nome);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const saida = valor('--saida');
  if (!saida) throw new Error('diga onde gravar: --saida <pasta> (vazia ou nova; a pirâmide ainda não tem casa decidida)');
  const [de, ate = de] = (valor('--niveis') ?? '3-6').split('-').map(Number);
  const { nivelRaiz, nivelMaximo } = GRADE_GIBS_4326;
  if (!(Number.isInteger(de) && Number.isInteger(ate) && nivelRaiz <= de && de <= ate && ate <= nivelMaximo)) {
    throw new Error(`--niveis de ${nivelRaiz} a ${nivelMaximo}, como 3-6 ou 5`);
  }
  const recortes = argv.flatMap((a, i) => (a === '--recorte' ? [argv[i + 1]] : [])).map((texto) => {
    const [oeste, sul, leste, norte] = String(texto).split(',').map(Number);
    if (!(oeste >= -180 && oeste < leste && leste <= 180 && sul >= -90 && sul < norte && norte <= 90)) {
      throw new Error(`--recorte oeste,sul,leste,norte em graus (oeste < leste, sul < norte): ${texto}`);
    }
    return { oeste, sul, leste, norte };
  });
  return { saida: path.resolve(saida), niveis: Array.from({ length: ate - de + 1 }, (_, k) => de + k), recortes };
}

async function main() {
  const { saida, niveis, recortes } = leArgumentos(process.argv.slice(2));
  try {
    if ((await readdir(saida)).length) throw new Error(`${saida} não está vazia — escolha outra pasta (nada é sobrescrito)`);
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
  const t0 = Date.now();
  const seg = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
  const tif = await conferirArquivoDoCache({ corpo: 'earth', canal: 'altura', url: ETOPO_30.url, arquivoDoCache: ETOPO_30 });
  console.log(`${ETOPO_30.arquivo}: sha256 conferido (${seg()})`);
  const dem = leEtopo(await readFile(tif), ETOPO_30);
  console.log(`lido e levado à superfície: ${JSON.stringify(dem.superficie.lagos)} (${seg()})`);
  const gravados = await geraPiramide({
    dem,
    niveis,
    recortes,
    grava: async (l, rgba) => {
      const pasta = path.join(saida, String(l.nivel), String(l.linha));
      await mkdir(pasta, { recursive: true });
      await writeFile(path.join(pasta, `${l.coluna}.webp`), await webpDoLadrilho(rgba));
    },
  });
  const indice = indiceDaPiramide({ gravados, fonte: ETOPO_30, superficie: dem.superficie, recortes });
  await mkdir(saida, { recursive: true });
  await writeFile(path.join(saida, 'indice.json'), `${JSON.stringify(indice, null, 2)}\n`);
  for (const nivel of niveis) console.log(`nível ${nivel}: ${gravados[nivel]?.length ?? 0} ladrilhos com terra`);
  console.log(`pronto em ${seg()}: ${path.relative(rootDirectory, saida) || saida}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
