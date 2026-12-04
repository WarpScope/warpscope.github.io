// Serve: chão — o build tira do `dist/` só o `.png`/`.jpg` que tem `.webp` gêmeo, e toda imagem que o Atlas pede continua lá (decisão de 04/12)
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { imagensDoAtlas, tirarGemeosDoWebp } from '../vite.config.ts';

let pasta;
afterEach(() => pasta && rmSync(pasta, { recursive: true, force: true }));

function distDeMentira(arquivos, entradas) {
  pasta = mkdtempSync(join(tmpdir(), 'gemeos-'));
  mkdirSync(join(pasta, 'textures', 'atlas', 'earth'), { recursive: true });
  mkdirSync(join(pasta, 'data', 'atlas'), { recursive: true });
  for (const nome of arquivos) writeFileSync(join(pasta, 'textures', 'atlas', 'earth', nome), '');
  writeFileSync(join(pasta, 'data', 'atlas', 'texturas.json'), JSON.stringify({ entradas }));
}

const entrada = (canal, larguraPx, nome) => ({ corpo: 'earth', canal, larguraPx, arquivo: `textures/atlas/earth/${nome}` });

describe('tirarGemeosDoWebp', () => {
  it('tira o gêmeo pesado em qualquer subpasta e deixa o webp e o jpg sem gêmeo', () => {
    distDeMentira(['map.webp', 'map.jpg', 'normal.webp', 'normal.png', 'clouds_1024.jpg'], []);
    const terra = join(pasta, 'textures', 'atlas', 'earth');
    expect(tirarGemeosDoWebp(pasta)).toBe(2);
    expect(readdirSync(terra).sort()).toEqual(['clouds_1024.jpg', 'map.webp', 'normal.webp']);
  });
});

describe('imagensDoAtlas', () => {
  it('pede o webp do degrau, senão o jpg, e acusa o que falta no dist', () => {
    distDeMentira(
      ['map.webp', 'clouds_1024.jpg'],
      [
        entrada('map', 8192, 'map.jpg'),
        entrada('map', 8192, 'map.webp'),
        entrada('clouds', 1024, 'clouds_1024.jpg'),
        entrada('night', 4096, 'night_4096.png'),
        entrada('night', 4096, 'night_4096.webp'),
      ]
    );
    expect(imagensDoAtlas(pasta)).toEqual({
      pedidas: [
        'textures/atlas/earth/map.webp',
        'textures/atlas/earth/clouds_1024.jpg',
        'textures/atlas/earth/night_4096.webp',
      ],
      faltam: ['textures/atlas/earth/night_4096.webp'],
    });
  });

  it('o manifesto publicado: toda imagem pedida existe em public/ e nenhuma é gêmeo que o build tira', () => {
    const { pedidas, faltam } = imagensDoAtlas('public');
    expect(faltam).toEqual([]);
    const gemeas = pedidas.filter((f) => /\.(png|jpg)$/.test(f) && existsSync(join('public', f.replace(/\.\w+$/, '.webp'))));
    expect(gemeas).toEqual([]);
  });
});
