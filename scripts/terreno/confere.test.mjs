import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { conferir } from './confere.mjs';

let pasta;
let servidor;
let endereco;
let trocar = (_nome, bytes) => bytes;

beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'terreno-'));
  await mkdir(join(pasta, 'cor', '0'), { recursive: true });
  await writeFile(join(pasta, 'indice.json'), '{}');
  await writeFile(join(pasta, 'cor', '0', '1.webp'), Buffer.from([1, 2, 3]));
  servidor = createServer(async (req, res) => {
    const nome = req.url.slice('/terreno/lua/v2/'.length);
    const bytes = trocar(nome, await readFile(join(pasta, nome)));
    res.writeHead(bytes ? 200 : 404, { 'content-type': nome.endsWith('.json') ? 'application/json' : 'image/webp' });
    res.end(bytes ?? 'nada');
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  endereco = `http://127.0.0.1:${servidor.address().port}/terreno/lua/v2/`;
});
afterAll(async () => {
  await new Promise((r) => servidor.close(r));
  await rm(pasta, { recursive: true, force: true });
});

it('o conferidor aceita bytes iguais e acusa o arquivo trocado e o que falta', async () => {
  expect(await conferir(pasta, endereco)).toMatchObject({ naPasta: 2, conferidos: 2, bytes: 5, erros: [] });
  trocar = (nome, bytes) => (nome.endsWith('.webp') ? Buffer.from([1, 2, 4]) : bytes);
  expect((await conferir(pasta, endereco)).erros).toEqual(['cor/0/1.webp: conteúdo diferente']);
  trocar = (nome, bytes) => (nome.endsWith('.webp') ? null : bytes);
  expect((await conferir(pasta, endereco)).erros).toEqual(['cor/0/1.webp: HTTP 404']);
});
