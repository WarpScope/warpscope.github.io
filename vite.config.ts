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

/** só a página do app (a `sobre/` não tem antessala) */
const ehOApp = (caminho: string) => caminho === '/index.html' || caminho === '/';

/**
 * A ANTESSALA (`#antessala` no `index.html`) pinta antes de qualquer JS ou CSS externo chegar, e
 * a marca dela tem de estar onde a `.tc-titulo` da tela de carga vai aparecer. Para não haver duas
 * cópias das regras de lugar, o `05-loading.css` inteiro entra embutido no HTML, com `.tc-tela`
 * trocado por `.ant-tela` (a classe da antessala: os juízes leem `.tc-tela` como "a capa do app
 * montou"). A cópia embutida vem antes das folhas do app na cascata, e é idêntica: não muda nada
 * para o app. Em `pre`, para o Vite ainda processar o `<style>` como os outros do HTML.
 */
const cssDaCargaNaAntessala: Plugin = {
  name: 'css-da-carga-na-antessala',
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      if (!ehOApp(ctx.path)) return html;
      const css = readFileSync(fileURLToPath(new URL('./src/hud/05-loading.css', import.meta.url)), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\.tc-tela\b/g, '.ant-tela')
        .replace(/\n\s*\n/g, '\n');
      const marca = '<!-- antessala: 05-loading.css -->';
      if (!html.includes(marca)) throw new Error(`index.html sem a marca "${marca}"`);
      return html.replace(marca, `<style>${css}</style>`);
    },
  },
};

/**
 * As folhas do app saem do `<head>` para logo depois da antessala no `<body>`: no `<head>` elas
 * seguravam a primeira pintura até os ~100 kB chegarem (15,8 s numa rede de 1,5 Mbit/s, medido em
 * 15/12). No `<body>` só seguram o que vem depois delas — e o `<script type="module">` do app, que
 * por regra do HTML espera toda folha do parser antes de rodar: o React nunca pinta sem estilo.
 */
const folhasDepoisDaAntessala: Plugin = {
  name: 'folhas-depois-da-antessala',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      if (!ehOApp(ctx.path)) return html;
      const folhas: string[] = [];
      const semFolhas = html.replace(/[ \t]*<link rel="stylesheet"[^>]*>\n?/g, (tag) => {
        folhas.push(tag.trim());
        return '';
      });
      const lugar = '<!-- as folhas do app entram aqui no build -->';
      if (!semFolhas.includes(lugar)) throw new Error(`index.html sem a marca "${lugar}"`);
      return semFolhas.replace(lugar, folhas.join('\n    '));
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), semGemeosDoWebp, sobrePreRenderizada(), cssDaCargaNaAntessala, folhasDepoisDaAntessala],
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
    // as provas (`capturas/`, mais de 100 mil arquivos em 19/12), os dados
    // brutos (`.cache/`) e `sky/` não são do app: vigiá-los deixava o
    // servidor ~20 s sem responder ao subir (medido em 19/12)
    watch: { ignored: ['**/capturas/**', '**/.cache/**', '**/sky/**'] },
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
