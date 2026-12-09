import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { sobrePreRenderizada } from './scripts/sobre-pre-renderizada.ts';

/**
 * Tira de `pasta` (recursivo) todo `.png`/`.jpg` que tem `.webp` gêmeo de
 * mesmo nome; devolve quantos saíram. Decisão do dono (04/12): o app exige
 * WebGL2 e todo navegador com WebGL2 lê webp, então a cópia pesada só
 * pesava na publicação (~455 MiB dos mapas do Atlas). Ela fica em
 * `public/`, onde os scripts e testes do pipeline a leem; o carregador
 * escolhe o webp na mesma largura (`escolherVariante`).
 */
export function tirarGemeosDoWebp(pasta: string): number {
  let tirados = 0;
  for (const item of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, item.name);
    if (item.isDirectory()) tirados += tirarGemeosDoWebp(caminho);
    else if (/\.(png|jpg)$/.test(item.name) && existsSync(caminho.replace(/\.\w+$/, '.webp'))) {
      rmSync(caminho);
      tirados++;
    }
  }
  return tirados;
}

/**
 * A PROVA de que nada do Atlas quebrou: cada arquivo que o carregador pode
 * pedir — por corpo, canal e largura do manifest, o `.webp` se houver,
 * senão o primeiro listado (a mesma regra de `escolherVariante`) — existe
 * em `pasta` (o `dist/`, depois de `tirarGemeosDoWebp`).
 */
export function imagensDoAtlas(pasta: string): { pedidas: string[]; faltam: string[] } {
  const manifest = JSON.parse(readFileSync(join(pasta, 'data', 'atlas', 'texturas.json'), 'utf8')) as {
    entradas: { corpo: string; canal: string; larguraPx: number; arquivo: string }[];
  };
  const porDegrau = new Map<string, string[]>();
  for (const e of manifest.entradas) {
    const chave = `${e.corpo}|${e.canal}|${e.larguraPx}`;
    porDegrau.set(chave, [...(porDegrau.get(chave) ?? []), e.arquivo]);
  }
  const pedidas = [...porDegrau.values()].map((a) => a.find((f) => f.endsWith('.webp')) ?? a[0]);
  return { pedidas, faltam: pedidas.filter((f) => !existsSync(join(pasta, f))) };
}

const semGemeosDoWebp: Plugin = {
  name: 'sem-gemeos-do-webp',
  apply: 'build',
  writeBundle(opcoes) {
    const dist = opcoes.dir ?? 'dist';
    const atlas = join(dist, 'textures', 'atlas');
    if (existsSync(atlas)) tirarGemeosDoWebp(atlas);
    const { pedidas, faltam } = imagensDoAtlas(dist);
    if (faltam.length) throw new Error(`o dist/ não tem imagens que o Atlas pede: ${faltam.join(', ')}`);
    const pesadas = pedidas.filter((f) => !f.endsWith('.webp'));
    console.info(`Atlas: ${pedidas.length} imagens, ${pedidas.length - pesadas.length} webp; png/jpg: ${pesadas.join(', ')}`);
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), semGemeosDoWebp, sobrePreRenderizada()],
  // O worker da carga (cargaEmWorker) usa import DINÂMICO — é o que
  // deixa o `window` falso valer antes da avaliação da cadeia (os
  // knobs ?tune/?warpamp da página). Import dinâmico dentro de worker
  // exige bundle ES; o alvo da casa (era WebGL2, es2022) suporta module
  // worker em todos os navegadores que abrem o app.
  worker: { format: 'es' },
  server: {
    host: '127.0.0.1',
    // PORT vem do harness de preview quando a 5173 está ocupada por outra
    // sessão; sem a variável, o default segue 5173.
    port: Number(process.env.PORT) || 5173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Three é o runtime da primeira cena; adiar esse vendor não reduz
    // o tempo até o primeiro frame. O chunk dedicado fica ~537 kB.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      // Duas páginas: o app e a de apresentação (sobre/). `index` mantém o nome do chunk do app.
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        sobre: fileURLToPath(new URL('./sobre/index.html', import.meta.url)),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/react')) return 'react';
          return undefined;
        },
      },
    },
  },
});
