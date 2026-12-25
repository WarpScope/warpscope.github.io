// Confere, arquivo a arquivo, se um endereço serve os mesmos bytes de uma pasta montada pelo `monta.sh` do repositório WarpScope/terreno:
//   node scripts/terreno/confere.mjs <pasta> <endereço> [--amostra=40]
// Sai com 1 se algum arquivo faltar, vier diferente ou com cabeçalho que o app não aceita.
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const EM_VOO = 8;
const PRAZO_MS = 30_000;
const TIPOS = { json: 'application/json', webp: 'image/webp' };

export async function conferir(pasta, endereco, { amostra = Infinity } = {}) {
  const todos = (await readdir(pasta, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(join(pasta, sep).length).split(sep).join('/'))
    .sort();
  if (todos.length === 0) throw new Error(`${pasta} está vazia`);
  const passo = Math.max(1, todos.length / amostra);
  const nomes = [...new Set(['indice.json', ...Array.from({ length: Math.ceil(todos.length / passo) }, (_, i) => todos[Math.floor(i * passo)])])];
  const erros = [];
  const tempos = [];
  const cabecalhos = new Set();
  let bytes = 0;
  const fila = nomes.values();
  await Promise.all(Array.from({ length: EM_VOO }, async () => {
    for (const nome of fila) {
      const t0 = performance.now();
      try {
        const r = await fetch(`${endereco.replace(/\/+$/, '')}/${nome}`, { signal: AbortSignal.timeout(PRAZO_MS) });
        const veio = Buffer.from(await r.arrayBuffer());
        tempos.push(performance.now() - t0);
        bytes += veio.length;
        const tipo = TIPOS[nome.split('.').pop()];
        cabecalhos.add(`CORS ${r.headers.get('access-control-allow-origin') ?? 'ausente'}; cache ${r.headers.get('cache-control') ?? 'ausente'}`);
        if (r.status !== 200) erros.push(`${nome}: HTTP ${r.status}`);
        else if (!veio.equals(await readFile(join(pasta, nome)))) erros.push(`${nome}: conteúdo diferente`);
        else if (tipo && !r.headers.get('content-type')?.startsWith(tipo)) erros.push(`${nome}: tipo ${r.headers.get('content-type')}`);
      } catch (erro) {
        erros.push(`${nome}: ${erro.message}`);
      }
    }
  }));
  tempos.sort((a, b) => a - b);
  const q = (p) => Math.round(tempos[Math.min(tempos.length - 1, Math.floor(p * tempos.length))] ?? NaN);
  return { naPasta: todos.length, conferidos: nomes.length, bytes, erros, msMediana: q(0.5), msP95: q(0.95), cabecalhos: [...cabecalhos] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [pasta, endereco, ...resto] = process.argv.slice(2);
  if (!endereco) throw new Error('uso: confere.mjs <pasta> <endereço> [--amostra=40]');
  const amostra = Number(resto.find((a) => a.startsWith('--amostra='))?.slice(10) ?? Infinity);
  const r = await conferir(pasta, endereco, { amostra });
  console.log(JSON.stringify({ ...r, erros: r.erros.slice(0, 20), totalDeErros: r.erros.length }, null, 2));
  process.exitCode = r.erros.length > 0 ? 1 : 0;
}
