import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentType } from 'react';
import { createServer, type Plugin } from 'vite';
import type { Lingua, Textos } from '../src/sobre/textos.ts';

/**
 * A página de apresentação chega com o texto no HTML, na língua de cada arquivo: depois do build
 * do cliente, `Pagina` é desenhada no Node em inglês (`dist/sobre/index.html`, o padrão) e em
 * português (`dist/sobre/pt.html`), e no navegador o React só hidrata. Quem escolhe o arquivo é a
 * escada do `<head>` de `sobre/index.html`. `dist/sobre/en.html` repete a página em inglês: era o
 * endereço dela até 10/12/2026 e os links já espalhados (os do app publicado, inclusive) apontam
 * para lá; ao abrir, a barra de endereço volta sozinha para `sobre/`.
 *
 * O desenho passa por um servidor do Vite interno, sem `vite.config.ts` (senão este plugin e o
 * `semGemeosDoWebp` rodariam de novo), sem cache nem vigia compartilhados com o dev server.
 */
export function sobrePreRenderizada(): Plugin {
  let raiz = '';
  let dist: string | null = null;
  return {
    name: 'sobre-pre-renderizada',
    apply: 'build',
    configResolved(config) {
      raiz = config.root;
    },
    writeBundle(opcoes, bundle) {
      // Só o build que escreveu a página (não o do worker, nem um build que falhou antes).
      if ('sobre/index.html' in bundle) dist = opcoes.dir ?? null;
    },
    async closeBundle() {
      if (!dist) return;
      const servidor = await createServer({
        configFile: false,
        root: raiz,
        logLevel: 'error',
        clearScreen: false,
        appType: 'custom',
        cacheDir: join(raiz, 'node_modules', '.vite-sobre'),
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
        esbuild: { jsx: 'automatic' },
      });
      try {
        const { default: Pagina } = (await servidor.ssrLoadModule('/src/sobre/Pagina.tsx')) as {
          default: ComponentType<{ linguaInicial: Lingua }>;
        };
        const { textosDe } = (await servidor.ssrLoadModule('/src/sobre/textos.ts')) as {
          textosDe: (lingua: Lingua) => Textos;
        };
        const { createElement } = await import('react');
        const { renderToString } = await import('react-dom/server');
        const molde = readFileSync(join(dist, 'sobre', 'index.html'), 'utf8');
        for (const [lingua, nome] of [['en', 'index.html'], ['pt', 'pt.html'], ['en', 'en.html']] as const) {
          const corpo = renderToString(createElement(Pagina, { linguaInicial: lingua }));
          writeFileSync(join(dist, 'sobre', nome), montar(molde, lingua, textosDe(lingua), corpo));
        }
      } finally {
        await servidor.close();
      }
    },
  };
}

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Troca o único `alvo` do HTML; se ele não aparecer exatamente uma vez, o build para. */
function trocar(html: string, alvo: RegExp, por: string): string {
  const achados = html.match(new RegExp(alvo.source, 'g'))?.length ?? 0;
  if (achados !== 1) throw new Error(`sobre-pre-renderizada: ${alvo} aparece ${achados} vez(es) em sobre/index.html`);
  return html.replace(alvo, () => por);
}

/** O HTML do build com a cabeça na `lingua` e o desenho de `Pagina` dentro de `#raiz`. */
function montar(molde: string, lingua: Lingua, t: Textos, corpo: string): string {
  let html = molde;
  if (lingua === 'pt') {
    html = trocar(html, /<html lang="[^"]*">/, '<html lang="pt-BR">');
    const endereco = /<meta property="og:url" content="([^"]*)">/.exec(html)?.[1] ?? '';
    html = trocar(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${endereco}pt.html">`);
    html = trocar(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${endereco}pt.html">`);
  }
  html = trocar(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapar(t['doc.titulo'])}">`);
  html = trocar(html, /<title>[^<]*<\/title>/, `<title>${escapar(t['doc.titulo'])}</title>`);
  html = trocar(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapar(t['doc.descricao'])}">`);
  html = trocar(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapar(t['doc.og'])}">`);
  // Por último: o corpo pode trazer `<title>` de SVG.
  return trocar(html, /<div id="raiz"><\/div>/, `<div id="raiz">${corpo}</div>`);
}
