// Serve: chão — o portão dos tocados roda quem DEPENDE do arquivo mexido, não só o teste irmão (item 2.1)
//
// Um vitest só, aberto uma vez para ler o grafo de imports (não roda teste),
// e só com os testes que os casos esperam — o grafo da suíte inteira custava
// ~5 s ao `done`. As três escolhas o reaproveitam.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { VARREDORES, abrirVitest, escolher, leitoresDeTexto } from './tocados.mjs';

describe('o portão dos tocados', () => {
  let vitest;
  beforeAll(async () => {
    vitest = await abrirVitest([
      'src/components/LabelCanvas.test.ts',
      'src/three/world/stellarBody.test.ts',
      'src/lib/atlas/kepler.test.ts', // não importa nenhum dos dois: prova que a escolha filtra
    ]);
  }, 60_000);
  afterAll(() => vitest?.close());

  it('mexer num hook roda quem o importa de longe', async () => {
    const escolhidos = await escolher(['src/hooks/useGavetas.ts'], vitest);
    expect(escolhidos).toContain('src/components/LabelCanvas.test.ts');
    expect(escolhidos).not.toContain('src/lib/atlas/kepler.test.ts');
  }, 60_000);

  it('mexer num sol/*.js roda quem depende dele', async () => {
    expect(await escolher(['src/three/world/sol/cme.js'], vitest)).toContain('src/three/world/stellarBody.test.ts');
  }, 60_000);

  it('mexer num arquivo lido como texto roda o teste que o lê — pelo nome e pela pasta', async () => {
    const escolhidos = await escolher(['src/hud/09-celular.css'], vitest);
    expect(escolhidos).toContain('src/components/FichaDoObjeto.test.ts'); // lê o arquivo
    expect(escolhidos).toContain('src/hud/movimento.test.ts'); // varre a pasta
  }, 60_000);

  it('o que não é código não roda nada', async () => {
    expect(await escolher(['README.md', 'public/data/stars_meta.json', 'capturas/x.png'])).toEqual([]);
  });

  it('todo leitor de texto tem alvo: o que não lê código lê dados, e quem varre pasta diz qual', () => {
    const DADOS = /public\/data|DATA_DIR|FIXTURES|node_modules\/|mkdtemp/; // dados, ou a saída numa pasta temporária
    const orfaos = [];
    for (const [teste, alvos] of leitoresDeTexto()) {
      const fonte = readFileSync(teste, 'utf8');
      const semCodigo = alvos.size === 0;
      const varreSemPasta = /readdirSync\(/.test(fonte) && ![...alvos].some((a) => a.endsWith('/'));
      if ((semCodigo || varreSemPasta) && !DADOS.test(fonte)) orfaos.push(teste);
    }
    // um varredor novo que não escreve o caminho entra em VARREDORES de tocados.mjs
    expect(orfaos).toEqual([]);
    for (const teste of Object.keys(VARREDORES)) expect(readFileSync(teste, 'utf8')).toMatch(/readdirSync/);
  });
});
