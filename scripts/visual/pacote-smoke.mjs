// Serve: chão — o pacote MONTADO (dist/) deixa o visitante entrar: endereço puro → apresentação, os quatro links de abrir o app → a Terra (o modo leve em Performance), link do Atlas na Terra, `?q=performance` sem a entrada, nada fora da subpasta
// Custo: 1,6 min (medido 13/12/2026: 94 s verde, Windows com GPU; seis cargas do app, a capa sai em 11–15 s)
// O SMOKE DO PACOTE MONTADO — o que o visitante encontra no ar, e não no dev.
//
//   node scripts/visual/pacote-smoke.mjs            # serve o dist/ que já existe
//   DIST=<pasta> node scripts/visual/pacote-smoke.mjs   # outro pacote montado
//   FOTOS=<pasta> …                           # fotos noutro lugar (padrão abaixo)
//
// NÃO MONTA NADA: `npm run build` apaga o dist/ e, com ele, os pacotes da
// Terra que o deploy.yml extrai por fora. Este juiz só lê o que já está lá.
//
// POR QUE EXISTE: todo outro juiz roda contra o dev server, onde o portão do
// endereço puro nem existe (`%PROD%` no index.html), `window.__director` é
// publicado e caminho absoluto funciona. O que só quebra montado — o `base:
// './'` virar '/', o bundle não carregar, a página de apresentação não
// hidratar, a textura do manifesto não ir junto — só aparece aqui.
//
// O SERVIDOR é de casa (http do Node, ~30 linhas) e serve o dist/ sob uma
// SUBPASTA (`/warpscope/`), como o Pages: pedido fora dela é 404 e reprova
// a prova 6. Registra cada pedido com o status — é esse registro, e não o
// navegador, que responde "o arquivo veio?" (o `gritos` da sessão só ouve o
// console). `no-store` para que nenhuma prova se apoie no cache da anterior.
//
// SEM `sessao.ir`: ele põe parâmetros de juiz na URL e espera o sinal de
// DEV. Aqui se navega pelo `Page.navigate` cru, e a prontidão vem do que a
// produção mostra: DOM, a capa de carga, o contador de quadros e a foto.
//
// AS SEIS PROVAS, em ordem — é a viagem de um visitante, e a primeira que
// reprova encerra a corrida (as seguintes dependeriam dela):
//  1. endereço puro, primeira visita → `sobre/` em inglês; `sobre/pt.html` em português
//  2. a apresentação hidrata sem grito; o termo do glossário abre a caixa;
//     PT|EN troca de arquivo (o botão leva `entrada=terra` e a língua) e volta
//  3. os quatro links que abrem o app (barra, os dois "Começar a viagem",
//     modo leve), cada um por clique de verdade: abrem o app com
//     `entrada=terra`, a capa aparece e sai, a migalha do Atlas diz Earth
//     como alvo atual, o modo leve chega em Performance; o botão do topo e o
//     modo leve desenham um quadro que não é cor chapada; sem exceção, sem
//     4xx nos arquivos do app
//  4. `?atlas=1&foco=terra&ver=corpo&d=3` (a forma que o app escreve,
//     `chaveDeLinkDoAlvo`): a ficha diz Earth e uma textura da Terra do
//     manifesto (`textures/atlas/earth/…`) foi pedida e veio com 200
//  5. `?q=performance` (sem a entrada) abre e desenha
//  6. nenhum pedido escapou da subpasta; nenhum arquivo do app deu 4xx/5xx
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import sharp from 'sharp';
import { abrirSessao, esperarCapaSair, esperarPor } from './chrome.mjs';

const DIST = resolve(process.env.DIST || 'dist');
const FOTOS = resolve(process.env.FOTOS || 'capturas/pacote-smoke');
const RAIZ = '/warpscope/';
const JANELA = '1280x800';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
};

/** O Pages em miniatura: subpasta, pasta → index.html, pasta sem barra → 301. `.gz` sai cru. */
function servir(dist, registro) {
  return createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const responder = (status, cabecalhos = {}) => {
      registro.push({ caminho, status });
      res.writeHead(status, { 'Cache-Control': 'no-store', ...cabecalhos });
    };
    if (!caminho.startsWith(RAIZ)) return responder(404), res.end();
    const arquivo = resolve(dist, caminho.slice(RAIZ.length));
    if (arquivo !== dist && !arquivo.startsWith(dist + sep)) return responder(403), res.end();
    let info = null;
    try { info = statSync(arquivo); } catch { /* não existe */ }
    if (info?.isDirectory()) {
      if (!caminho.endsWith('/')) return responder(301, { Location: `${caminho}/` }), res.end();
      const indice = resolve(arquivo, 'index.html');
      if (!existsSync(indice)) return responder(404), res.end();
      responder(200, { 'Content-Type': TIPOS['.html'] });
      return createReadStream(indice).pipe(res);
    }
    if (!info) return responder(404), res.end();
    responder(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream' });
    createReadStream(arquivo).pipe(res);
  });
}

const falhas = [];
const conferir = (ok, texto) => {
  process.stdout.write(`${ok ? '  OK  ' : '  FALHA '} ${texto}\n`);
  if (!ok) falhas.push(texto);
  return ok;
};

/** Grava a prova sem nunca sobrescrever: o nome ocupado ganha `-v2`, `-v3`… */
function guardarFoto(nome, png) {
  mkdirSync(FOTOS, { recursive: true });
  let alvo = resolve(FOTOS, `${nome}.png`);
  for (let v = 2; existsSync(alvo); v++) alvo = resolve(FOTOS, `${nome}-v${v}.png`);
  writeFileSync(alvo, png);
  process.stdout.write(`  ·     foto: ${alvo}\n`);
}

/**
 * A CENA DESENHOU? A foto só do `.scene-canvas` (o resto da página fica
 * invisível durante o obturador) e a régua de "cor chapada": a fração de
 * pixels a mais de 8 níveis da média. Céu de estrelas sobre preto é quase
 * todo preto, por isso a régua é a fração e não a média.
 */
async function estatisticaDaCena(s) {
  const r = await s.js(`(() => {
    const c = document.querySelector('.scene-canvas');
    if (!c) return null;
    const st = document.createElement('style');
    st.id = '__so_cena';
    st.textContent = 'body *{visibility:hidden!important}.scene-canvas{visibility:visible!important}';
    document.head.appendChild(st);
    const b = c.getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  })()`);
  if (!r || r.width < 10 || r.height < 10) return null;
  try {
    const shot = await s.send('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 1 } });
    const { data, info } = await sharp(Buffer.from(shot.data, 'base64')).removeAlpha().greyscale().raw()
      .toBuffer({ resolveWithObject: true });
    let soma = 0;
    for (const v of data) soma += v;
    const media = soma / data.length;
    let longe = 0;
    for (const v of data) if (Math.abs(v - media) > 8) longe++;
    return { media, fracao: longe / data.length, px: info.width * info.height };
  } finally {
    await s.js("document.getElementById('__so_cena')?.remove()");
  }
}

// 0,2 % dos pixels fora da cor média. Medido em 11/12/2026: ~94 % no app pelo botão e no modo
// leve (o Sol de abertura); quadro preto ou branco chapado dá 0 %.
const PISO_DA_CENA = 0.002;

async function main() {
  if (!existsSync(resolve(DIST, 'index.html')) || !existsSync(resolve(DIST, 'sobre/index.html'))) {
    throw new Error(`${DIST} não tem index.html e sobre/index.html — este juiz não monta, só serve um dist/ pronto`);
  }
  const registro = [];
  const servidor = servir(DIST, registro);
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${servidor.address().port}${RAIZ}`;
  process.stdout.write(`pacote: ${DIST} servido em ${BASE}\n`);

  const s = await abrirSessao({ janela: JANELA, app: BASE, prefixo: 'pacote' });
  // a pergunta feita no meio de uma navegação é "ainda não", não erro
  const vivo = { js: (e) => s.js(e).catch(() => false) };
  const esperar = (expr, teto) => esperarPor(vivo, expr, teto);
  const navegar = async (url) => {
    await s.js('window.__velho = 1');
    await s.send('Page.navigate', { url });
    if (await esperar("!window.__velho && document.readyState === 'complete'", 30000) === null) {
      throw new Error(`${url}: o documento novo não carregou em 30 s`);
    }
  };
  const foto = async (nome) => guardarFoto(nome, Buffer.from((await s.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const clicarEm = async (seletor) => {
    const sel = JSON.stringify(seletor);
    if (!await s.js(`(() => { const e = document.querySelector(${sel}); e?.scrollIntoView({ block: 'center', behavior: 'instant' }); return !!e; })()`)) {
      throw new Error(`${seletor} não existe na página`);
    }
    // o clique vai à coordenada: espera a rolagem e a entrada animada deixarem o alvo sob ela
    const noPonto = `(() => { const e = document.querySelector(${sel}); const b = e.getBoundingClientRect();
      const x = b.x + b.width / 2, y = b.y + b.height / 2; const p = document.elementFromPoint(x, y);
      return p && (p === e || e.contains(p)) ? { x, y } : null; })()`;
    if (await esperar(noPonto, 3000) === null) throw new Error(`${seletor} não ficou clicável em 3 s`);
    const c = await s.js(noPonto);
    await s.clicar(c.x, c.y);
  };
  const erros4xx = (desde) => registro.slice(desde).filter((p) => p.status >= 400).map((p) => `${p.status} ${p.caminho}`);
  /** a capa aparece (o app montou) e sai (a cena terminou de carregar) */
  const capaVemESai = async (teto = 120000) => {
    const apareceu = await esperar("!!document.querySelector('.tc-tela')", 20000);
    if (apareceu === null) return { ok: false, texto: 'a tela de carga NÃO APARECEU em 20 s — o app não montou' };
    const capa = await esperarCapaSair(s.send, teto).catch((e) => ({ estado: 'ficou', ms: e.ms ?? teto }));
    if (capa.estado !== 'saiu') return { ok: false, texto: `a tela de carga ${capa.estado === 'erro' ? 'virou tela de FALHA' : `não saiu em ${teto / 1000} s`}` };
    return { ok: true, texto: `a tela de carga apareceu em ${(apareceu / 1000).toFixed(1)} s e saiu ${(capa.ms / 1000).toFixed(1)} s depois` };
  };
  const cenaDesenhou = async () => {
    const f0 = await s.js('window.__f | 0');
    if (await esperar(`(window.__f | 0) > ${f0 + 20}`, 20000) === null) return { ok: false, texto: 'a cena não desenhou 20 quadros em 20 s' };
    const e = await estatisticaDaCena(s);
    if (!e) return { ok: false, texto: 'não há .scene-canvas com tamanho na página' };
    return {
      ok: e.fracao > PISO_DA_CENA && e.media > 0.5 && e.media < 254.5,
      texto: `a cena desenhou (média ${e.media.toFixed(1)}, ${(e.fracao * 100).toFixed(2)} % dos pixels fora da cor média; piso ${PISO_DA_CENA * 100} %)`,
    };
  };
  const semExcecao = (rotulo) => {
    const g = s.gritos();
    const graves = g.filter((x) => x.startsWith('exceção') || x.startsWith('console.error'));
    for (const x of g.filter((y) => !graves.includes(y))) process.stdout.write(`  ·     aviso do app: ${x.slice(0, 160)}\n`);
    return conferir(!graves.length, `${rotulo}: sem exceção nem console.error${graves.length ? ` — ${graves.slice(0, 3).join(' | ').slice(0, 400)}` : ''}`);
  };

  const provas = [
    ['1 endereço puro', async () => {
      await navegar(BASE);
      const ms = await esperar(`location.pathname === '${RAIZ}sobre/' && document.readyState === 'complete'`, 15000);
      if (!conferir(ms !== null, `o endereço puro desviou para ${RAIZ}sobre/${ms === null ? ` — ficou em ${await s.js('location.href')}` : ` (${ms} ms)`}`)) return;
      conferir(await s.js('document.documentElement.lang') === 'en', `a apresentação abre em inglês (lang=${await s.js('document.documentElement.lang')})`);
      await foto('1-endereco-puro-en');
      // a visita acima guardou "en", e a escolha guardada vence o arquivo (escada do <head>):
      // o link pt.html se prova como o recebe quem nunca veio
      await s.js("localStorage.removeItem('mde-landing-lingua')");
      await navegar(`${BASE}sobre/pt.html`);
      const pt = await s.js('[location.pathname, document.documentElement.lang]');
      conferir(pt[0] === `${RAIZ}sobre/pt.html` && pt[1].startsWith('pt'), `sobre/pt.html abre em português (${pt.join(', ')})`);
    }],
    ['2 apresentação', async () => {
      // `?lang=en` é o pedido explícito da escada do <head>: a visita a pt.html guardou "pt"
      s.limparGritos();
      await navegar(`${BASE}sobre/?lang=en`);
      // a caixa do glossário nasce por portal SÓ no cliente: existir é ter hidratado
      const ms = await esperar("!!document.querySelector('[role=tooltip].hud-dica') && document.documentElement.lang === 'en'", 15000);
      if (!conferir(ms !== null, `a apresentação hidratou${ms === null ? ' — nenhuma caixa do glossário montou em 15 s' : ` (${ms} ms)`}`)) return;
      await clicarEm('.hud-termo');
      const caixa = "(() => { const b = document.querySelector('.hud-termo'); const c = document.getElementById(b.getAttribute('aria-controls'));"
        + " return b.getAttribute('aria-expanded') === 'true' && c && !c.hidden && c.textContent.trim().length > 10 ? b.textContent + ' → ' + c.querySelector('.hud-dica-titulo')?.textContent : ''; })()";
      await esperar(caixa, 3000);
      const aberta = await s.js(caixa);
      conferir(!!aberta, `o termo do glossário abre a caixa${aberta ? ` (${aberta})` : ''}`);
      await foto('2-apresentacao-glossario');
      await clicarEm('.idioma button:first-of-type');
      const emPt = await esperar(`location.pathname === '${RAIZ}sobre/pt.html' && document.documentElement.lang === 'pt-BR' && /entrada=terra&lang=pt-BR/.test(document.querySelector('.abertura .botao.primario').href)`, 5000);
      conferir(emPt !== null, `PT|EN leva ao português (pt.html, botão com entrada=terra&lang=pt-BR)${emPt === null ? ` — ficou em ${await s.js('location.pathname + " " + document.documentElement.lang')}` : ''}`);
      await clicarEm('.idioma button:last-of-type');
      const emEn = await esperar(`location.pathname === '${RAIZ}sobre/' && document.documentElement.lang === 'en'`, 5000);
      conferir(emEn !== null, 'e volta ao inglês');
      semExcecao('apresentação');
      const avisos = s.gritos().filter((g) => /hydrat|#418|#423|#425/i.test(g));
      conferir(!avisos.length, `sem aviso de hidratação${avisos.length ? ` — ${avisos[0].slice(0, 200)}` : ''}`);
    }],
    ['3 os quatro links chegam à Terra', async () => {
      // O clique de verdade em cada link que "abre o app", e a CHEGADA julgada pelo que a tela
      // diz (a migalha do Atlas com o alvo atual e a qualidade acesa nos Ajustes), não pela
      // URL: a URL só ecoa o href, e o botão já passou aqui abrindo outra cena.
      const LINKS = [
        ['barra de cima', 'header.topo .botao.primario', '3-barra'],
        ['Começar a viagem (topo)', '.abertura .botao.primario', '3-app-pelo-botao'],
        ['Começar a viagem (convite)', '.convite .botao.primario', '3-convite'],
        ['modo leve', '.abertura a.modo-leve', '3-modo-leve', 'performance'],
      ];
      for (const [rotulo, seletor, nomeDaFoto, qualidade] of LINKS) {
        s.limparGritos();
        await navegar(`${BASE}sobre/?lang=en`);
        if (await esperar("!!document.querySelector('[role=tooltip].hud-dica')", 15000) === null) throw new Error('a apresentação não hidratou em 15 s');
        const desde = registro.length;
        await clicarEm(seletor);
        const ms = await esperar(`location.pathname === '${RAIZ}' && /entrada=terra/.test(location.search) && /lang=en/.test(location.search) && document.readyState === 'complete'`, 15000);
        if (!conferir(ms !== null, `${rotulo}: o clique abre o app com entrada=terra${ms === null ? ` — ficou em ${await s.js('location.href')}` : ''}`)) return;
        const capa = await capaVemESai();
        const ruins = erros4xx(desde);
        if (!conferir(capa.ok, `${rotulo}: ${capa.texto}${!capa.ok && ruins.length ? ` · pedidos que falharam: ${ruins.slice(0, 4).join(', ')}` : ''}`)) return;
        const naTerra = await esperar("/^Earth$/.test((document.querySelector('.atlas-contexto [aria-current=\"location\"]') || {}).textContent?.trim() || '')", 10000);
        const alvo = await s.js("(document.querySelector('.atlas-contexto [aria-current=\"location\"]') || {}).textContent || 'sem alvo no Atlas'");
        if (!conferir(naTerra !== null, `${rotulo}: chegou à Terra (alvo atual: ${alvo})`)) return;
        if (nomeDaFoto === '3-app-pelo-botao' || qualidade) {
          const cena = await cenaDesenhou();
          conferir(cena.ok, `${rotulo}: ${cena.texto}`);
        }
        await foto(nomeDaFoto);
        if (qualidade) {
          // depois da foto: no Atlas a qualidade só se lê com o painel aberto
          const acesa = "document.querySelector('.ajustes-seg--qualidade [aria-pressed=\"true\"]')";
          await clicarEm('[data-abre-dialogo="ajustes"]');
          await esperar(`!!${acesa}`, 3000);
          const lida = await s.js(`${acesa}?.textContent.trim().toLowerCase() || 'sem leitura'`);
          conferir(lida === qualidade, `${rotulo}: a qualidade é ${qualidade} (${lida})`);
        }
        semExcecao(rotulo);
        conferir(!ruins.length, `${rotulo}: nenhum arquivo do app deu 4xx/5xx${ruins.length ? ` — ${ruins.slice(0, 4).join(', ')}` : ''}`);
      }
    }],
    ['4 link do Atlas na Terra', async () => {
      s.limparGritos();
      const desde = registro.length;
      await navegar(`${BASE}?atlas=1&foco=terra&ver=corpo&d=3`);
      const capa = await capaVemESai();
      if (!conferir(capa.ok, capa.texto)) return;
      const nome = await esperar("/Earth/.test((document.querySelector('.atlas-ficha-nome') || {}).textContent || '')", 15000);
      conferir(nome !== null, `a ficha diz o nome (${await s.js("(document.querySelector('.atlas-ficha-nome') || {}).textContent || 'sem ficha'")})`);
      const manifesto = JSON.parse(readFileSync(resolve(DIST, 'data/atlas/texturas.json'), 'utf8'));
      const daTerra = new Set(manifesto.entradas.filter((e) => e.corpo === 'earth').map((e) => `${RAIZ}${e.arquivo}`));
      const ok200 = () => registro.slice(desde).filter((p) => p.status === 200 && daTerra.has(p.caminho)).map((p) => p.caminho.slice(RAIZ.length));
      const t0 = Date.now();
      while (!ok200().length && Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 200));
      const vieram = ok200();
      const manifestoVeio = registro.slice(desde).some((p) => p.status === 200 && p.caminho === `${RAIZ}data/atlas/texturas.json`);
      conferir(manifestoVeio && vieram.length > 0, `o manifesto veio e ${vieram.length} textura(s) da Terra do manifesto vieram com 200 (textures/atlas/earth/*${vieram.length ? `: ${vieram.join(', ')}` : ''})`);
      await foto('4-atlas-terra');
      semExcecao('Atlas na Terra');
    }],
    ['5 modo leve sem a entrada', async () => {
      // o endereço do app sem `entrada=terra` continua sendo uma porta própria
      s.limparGritos();
      await navegar(`${BASE}?q=performance`);
      const capa = await capaVemESai();
      if (!conferir(capa.ok, capa.texto)) return;
      const cena = await cenaDesenhou();
      conferir(cena.ok, cena.texto);
      await foto('5-modo-leve');
      semExcecao('modo leve');
    }],
    ['6 subpasta', async () => {
      const fora = registro.filter((p) => !p.caminho.startsWith(RAIZ));
      conferir(!fora.length, `nenhum pedido escapou de ${RAIZ} (${registro.length} pedidos)${fora.length ? ` — ${fora.slice(0, 4).map((p) => p.caminho).join(', ')}` : ''}`);
      const ruins = erros4xx(0).filter((p) => p.includes(RAIZ));
      conferir(!ruins.length, `nenhum arquivo dentro de ${RAIZ} deu 4xx/5xx${ruins.length ? ` — ${ruins.slice(0, 4).join(', ')}` : ''}`);
      const externos = await s.js("performance.getEntriesByType('resource').map((e) => new URL(e.name).host).filter((h) => h !== location.host)");
      if (externos.length) process.stdout.write(`  ·     pedidos a outros endereços na última página (não julgados): ${[...new Set(externos)].join(', ')}\n`);
      await foto('6-ultima-pagina');
    }],
  ];

  const t0 = Date.now();
  try {
    for (const [nome, prova] of provas) {
      const tp = Date.now();
      const antes = falhas.length;
      process.stdout.write(`prova ${nome}\n`);
      try { await prova(); } catch (e) { conferir(false, `${nome}: ${e.message}`); }
      process.stdout.write(`  ·     ${((Date.now() - tp) / 1000).toFixed(1)} s\n`);
      if (falhas.length > antes) {
        const resto = provas.slice(provas.findIndex(([n]) => n === nome) + 1).map(([n]) => n);
        if (resto.length) process.stdout.write(`  NÃO JULGADAS (dependem desta): ${resto.join('; ')}\n`);
        break;
      }
    }
  } finally {
    await s.fechar();
    servidor.closeAllConnections();
    await new Promise((r) => servidor.close(r));
  }
  process.stdout.write(`\n${falhas.length ? `REPROVA: ${falhas.length} falha(s)` : 'PASSA: o pacote deixa o visitante entrar'} — ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  return falhas.length ? 1 : 0;
}

main().then((codigo) => process.exit(codigo), (e) => {
  process.stderr.write(`ERRO: ${e.stack || e.message}\n`);
  process.exit(1);
});
