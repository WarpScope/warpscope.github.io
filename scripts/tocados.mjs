// O portão rápido do commit (item 99, lei §12; item 2.1 de 01/12): os
// testes dos arquivos tocados e de quem DEPENDE deles.
//
//   node scripts/tocados.mjs
//
// Dois caminhos levam um arquivo mexido ao teste:
// - pelo import: `related` do vitest segue o grafo (quem importa quem,
//   em qualquer profundidade); um teste mexido escolhe a si mesmo;
// - pelo texto: há testes que LEEM o código (`readFileSync`, `readdirSync`)
//   em vez de importá-lo, e o grafo não os enxerga. O alvo de cada um sai
//   dos caminhos escritos no próprio teste (`new URL('./App.tsx', …)`,
//   `'src/three/…'`, `'..'`; `../hud/${fatia}` vira a pasta `../hud/`). Quem varre
//   sem escrever o caminho fica em VARREDORES, e `tocados.test.mjs` acusa
//   o leitor novo que nem o texto nem a lista alcançam.
// Só código de `src/` e `scripts/` escolhe testes: `.md`, imagens e dados
// (`public/data`, fixtures) seguem sem rodar nada.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CODIGO = /\.(tsx?|m?js|css|glsl|vert|frag)$/;
const TESTE = /\.test\.(ts|mjs)$/;

/** Testes que varrem uma pasta sem escrever o caminho dela no texto. */
export const VARREDORES = {
  // lê o index.html da raiz (a antessala) e o confere contra a pasta das telas
  'src/components/telaDeCarga/rodizio.test.ts': ['src/components/telaDeCarga/'],
  'src/semCiclos.test.ts': ['src/'],
  'src/three/cadastroDeRepresentacoes.test.ts': ['src/'],
};

const posix = (p) => p.replace(/\\/g, '/');
const dentro = (rel) => rel.startsWith('src/') || rel.startsWith('scripts/');

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', cwd: ROOT }).trim();
}

function linhas(texto) {
  return texto.split('\n').map((s) => s.trim()).filter(Boolean);
}

function tocados() {
  return [...new Set([
    ...linhas(git(['diff', '--name-only', 'HEAD'])),
    ...linhas(git(['ls-files', '--others', '--exclude-standard'])),
  ])];
}

function arquivosDeTeste() {
  const todos = [
    ...linhas(git(['ls-files', 'src', 'scripts'])),
    ...linhas(git(['ls-files', '--others', '--exclude-standard', 'src', 'scripts'])),
  ];
  return [...new Set(todos)].filter((f) => TESTE.test(f) && existsSync(resolve(ROOT, f)));
}

/**
 * Para cada teste que lê código como texto: os arquivos e as pastas (com `/`
 * no fim) que ele lê, relativos à raiz. Só o que é código de `src/`/`scripts/`.
 */
export function leitoresDeTexto(testes = arquivosDeTeste()) {
  const mapa = new Map();
  for (const teste of testes) {
    // o teste deste script lê os OUTROS testes, e os caminhos que ele cita são exemplos
    if (teste === 'scripts/tocados.test.mjs') continue;
    // comentário de linha inteira cita caminho sem lê-lo
    const fonte = readFileSync(resolve(ROOT, teste), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    if (!/readFileSync|readdirSync/.test(fonte)) continue;
    const alvos = new Set(VARREDORES[teste] ?? []);
    // literal relativo ao teste ou à raiz; num template, só o pedaço antes de `${`
    for (const [, cru] of fonte.matchAll(/['"`]((?:\.\.?\/|\.\.(?=['"`])|src\/|scripts\/)[^'"`$\n]*)/g)) {
      const base = cru.startsWith('.') ? dirname(resolve(ROOT, teste)) : ROOT;
      const abs = resolve(base, cru);
      if (!existsSync(abs)) continue;
      const rel = posix(relative(ROOT, abs));
      if (statSync(abs).isDirectory()) {
        if (dentro(`${rel}/`)) alvos.add(`${rel}/`);
      } else if (dentro(rel) && CODIGO.test(rel) && rel !== teste) {
        alvos.add(rel);
      }
    }
    mapa.set(teste, alvos);
  }
  return mapa;
}

function leiaEste(alvos, arquivo) {
  for (const a of alvos) if (a.endsWith('/') ? arquivo.startsWith(a) : arquivo === a) return true;
  return false;
}

/**
 * O vitest só para ler o grafo de imports; quem abre fecha (`close()`).
 * `include` restringe os testes candidatos (o teste deste script usa poucos,
 * para não percorrer o grafo da suíte inteira).
 */
export async function abrirVitest(include) {
  const { createVitest } = await import('vitest/node');
  return createVitest('test', { root: ROOT, watch: false, run: true, ...(include && { include }) });
}

/**
 * Os testes que os arquivos mexidos (relativos à raiz) devem rodar. Um
 * `vitest` já aberto é reaproveitado (o teste deste script faz três escolhas
 * com uma subida só); sem ele, abre e fecha um.
 */
export async function escolher(arquivos, vitestAberto) {
  const codigo = arquivos.map(posix).filter((f) => dentro(f) && CODIGO.test(f));
  const testes = new Set();
  for (const [teste, alvos] of leitoresDeTexto()) {
    if (codigo.some((f) => leiaEste(alvos, f))) testes.add(teste);
  }
  const existentes = codigo.filter((f) => existsSync(resolve(ROOT, f)));
  if (existentes.length > 0) {
    const vitest = vitestAberto ?? await abrirVitest();
    try {
      // a escolha lê `config.related` a cada chamada
      vitest.config.related = existentes.map((f) => posix(resolve(ROOT, f)));
      for (const spec of await vitest.getRelevantTestSpecifications()) {
        testes.add(posix(relative(ROOT, spec.moduleId)));
      }
    } finally {
      if (!vitestAberto) await vitest.close();
    }
  }
  return [...testes].sort();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lista = await escolher(tocados());
  if (lista.length === 0) {
    process.stdout.write('nenhum teste alcança os arquivos tocados\n');
    process.exit(0);
  }
  process.stdout.write(`testes dos tocados (${lista.length}):\n${lista.map((t) => `  ${t}`).join('\n')}\n`);
  // pelo node e não pelo `npx`: no Windows o npx é um .cmd, o spawn sem shell
  // não o acha e a rodada saía com código 1 sem rodar nada
  const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...lista], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  process.exit(r.status ?? 1);
}
