// Serve: chão — `test:app` + `test:dados` cobrem a suíte inteira, cada arquivo de teste em exatamente um (item 2.4)
//
// A regra é um caminho só: é "dados" todo teste sob `scripts/data/`. Este teste
// lê os dois comandos do package.json e os aplica à lista real de arquivos.
import { globSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
const PASTA = 'scripts/data/';
const todos = [];
for (const padrao of ['src/**/*.test.ts', 'scripts/**/*.test.mjs']) {
  for (const f of globSync(padrao)) todos.push(f.split(sep).join('/'));
}

describe('as duas metades da suíte', () => {
  it('os comandos usam a regra da pasta', () => {
    expect(scripts['test:dados']).toBe(`vitest run ${PASTA}`); // filtro por trecho do caminho
    expect(scripts['test:app']).toBe(`vitest run --exclude "${PASTA}**"`);
  });

  it('cada arquivo de teste cai em exatamente uma metade', () => {
    const dados = todos.filter((f) => f.includes(PASTA)); // como o filtro do vitest: contém o trecho
    const app = todos.filter((f) => !f.startsWith(PASTA));
    const nos2 = dados.filter((f) => !f.startsWith(PASTA)); // trecho no meio do caminho: cairia nas duas
    expect(nos2).toEqual([]);
    expect(new Set([...dados, ...app]).size).toBe(todos.length);
    expect(dados.length + app.length).toBe(todos.length);
    expect(todos.length).toBeGreaterThan(150);
  });
});
