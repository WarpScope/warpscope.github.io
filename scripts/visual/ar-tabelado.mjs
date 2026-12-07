// O MIOLO DO FABRICANTE DAS TABELAS DO AR (Etapa 2). Abre uma página sem
// tela pelo MESMO lançador e as MESMAS opções de placa dos scripts visuais
// (`abrirSessao`, GPU_FLAGS), imprime a placa, chama a MESMA geração do app
// (`pacoteDoArGerado` em src/three/world/corpos/arTabeladoDaTerra.ts) e grava
// o pacote em `saida` (obrigatória) e o `.gz` dele ao lado, nível 9 como o
// `compress-assets.mjs`; relê os dois e confere tamanho, chave e que o `.gz`
// descomprime idêntico e é menor. Quem grava em public/data é
// `scripts/data/atlas/gera-ar-tabelado.mjs`; a prova da fase A grava em capturas/.
// Precisa do servidor de desenvolvimento no ar (APP_URL, ou o padrão dos
// juízes): a página importa os módulos de /src por ele.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { APP_PADRAO, GPU_FLAGS, abrirSessao, dorme, semBarraNoFim } from './chrome.mjs';

/** O pedaço de base64 que cada leitura traz da página. */
const PEDACO = 1 << 20;

export async function fabricarArTabelado({ saida, app = process.env.APP_URL || APP_PADRAO }) {
  if (!saida) throw new Error('fabricarArTabelado: a saída é obrigatória');
  for (const p of [saida, `${saida}.gz`]) if (existsSync(p)) throw new Error(`já existe, não sobrescrevo: ${p}`);
  app = semBarraNoFim(app);
  const s = await abrirSessao({ janela: '400x300', app, prefixo: 'ar-tabelado' });
  const av = async (expr) => {
    const r = await s.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`página: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  try {
    // um documento leve da mesma origem (o texto de um módulo), sem subir o app
    await s.send('Page.navigate', { url: `${app}/src/lib/atlas/arTabelado.ts` });
    for (const t0 = Date.now(); ; await dorme(200)) {
      if ((await av('location.pathname + document.readyState').catch(() => '')) === '/src/lib/atlas/arTabelado.tscomplete') break;
      if (Date.now() - t0 > 30000) throw new Error(`o servidor não respondeu em ${app} (rode npm run dev, ou dê APP_URL)`);
    }
    const r = await av(`(async () => {
      const m = await import('/src/three/world/corpos/arTabeladoDaTerra.ts');
      const a = await import('/src/lib/atlas/arTabelado.ts');
      const gl = document.createElement('canvas').getContext('webgl2');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const placa = gl ? gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'sem WebGL2';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      const t0 = performance.now();
      const { bin, chave } = m.pacoteDoArGerado();
      const ms = performance.now() - t0;
      let txt = ''; for (let k = 0; k < bin.length; k += 0x8000) txt += String.fromCharCode.apply(null, bin.subarray(k, k + 0x8000));
      window.__pacoteDoAr = btoa(txt);
      return { placa, chave, ms, bytes: bin.length, desvioDaChave: a.DESVIO_DA_CHAVE, b64: window.__pacoteDoAr.length };
    })()`);
    console.log(`placa: ${r.placa} | ${GPU_FLAGS.join(' ')} | gerado em ${r.ms.toFixed(0)} ms | chave ${r.chave}`);
    let b64 = '';
    for (let k = 0; k < r.b64; k += PEDACO) b64 += await av(`window.__pacoteDoAr.slice(${k}, ${k + PEDACO})`);
    const bin = Buffer.from(b64, 'base64');
    if (bin.length !== r.bytes) throw new Error(`o pacote chegou com ${bin.length} B, a página fez ${r.bytes}`);
    writeFileSync(saida, bin);
    writeFileSync(`${saida}.gz`, gzipSync(bin, { level: 9 }));
    const relido = readFileSync(saida), gz = readFileSync(`${saida}.gz`);
    const chaveRelida = relido.readUInt32LE(r.desvioDaChave).toString(16).padStart(8, '0') + relido.readUInt32LE(r.desvioDaChave + 4).toString(16).padStart(8, '0');
    if (relido.length !== r.bytes) throw new Error(`${saida}: ${relido.length} B relidos, esperado ${r.bytes}`);
    if (chaveRelida !== r.chave) throw new Error(`${saida}: chave relida ${chaveRelida}, esperada ${r.chave}`);
    if (!gunzipSync(gz).equals(relido)) throw new Error(`${saida}.gz não descomprime idêntico ao .bin`);
    if (gz.length >= relido.length) throw new Error(`${saida}.gz não é menor que o .bin`);
    return { placa: r.placa, flags: [...GPU_FLAGS], chave: r.chave, ms: r.ms, bytes: relido.length, bytesGz: gz.length, desvioDaChave: r.desvioDaChave };
  } finally {
    await s.fechar();
  }
}
