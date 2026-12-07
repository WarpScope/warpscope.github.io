// AS TABELAS DO AR DA TERRA, PRONTAS EM ARQUIVO (Etapa 2): `npm run data:ar-tabelado`.
// Gera na placa desta máquina pelo miolo (`scripts/visual/ar-tabelado.mjs`, a MESMA
// geração do app) e grava `public/data/atlas/ar-da-terra.bin` e o `.bin.gz` dele.
// Os dois nascem com nome temporário, são relidos e conferidos (tamanho, chave, o
// `.gz` idêntico ao descomprimir e menor) e só então trocam de nome; uma rodada que
// falha apaga os temporários e não deixa nada em public/data.
// Precisa do servidor de desenvolvimento no ar (`npm run dev`, ou APP_URL).
// Depois: `npm run data:verify` (todo .bin com o .gz dele) e o teste da chave.
import { renameSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fabricarArTabelado } from '../../visual/ar-tabelado.mjs';

const PASTA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../public/data/atlas');
const FINAL = resolve(PASTA, 'ar-da-terra.bin');
const TEMP = resolve(PASTA, `ar-da-terra.temp-${process.pid}.bin`);

try {
  const r = await fabricarArTabelado({ saida: TEMP });
  renameSync(TEMP, FINAL);
  renameSync(`${TEMP}.gz`, `${FINAL}.gz`);
  console.log(`ar-da-terra.bin ${r.bytes} B, .gz ${r.bytesGz} B, chave ${r.chave}, placa ${r.placa}`);
} catch (erro) {
  rmSync(TEMP, { force: true });
  rmSync(`${TEMP}.gz`, { force: true });
  console.error(erro);
  process.exitCode = 1;
}
