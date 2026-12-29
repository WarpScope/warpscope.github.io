/**
 * O m4a servido em PEDAÇOS. O navegador deixa o download de um `<audio>` atrás
 * de todo `fetch`: com a rede cheia das imagens do filme, a faixa passava 16 s
 * sem receber um byte. Aqui o som também vem por `fetch`, poucos segundos por
 * vez, e entra na mesma faixa por `MediaSource`. O arquivo é o de sempre: só o
 * embrulho muda (cada pedaço vira um fragmento MP4), nenhum som é refeito.
 *
 * Não basta ser `fetch`: na mesma prioridade o GitHub Pages atende por ordem de
 * chegada, e o som esperava 16 a 26 s atrás das imagens (medido no ar em
 * 25/12/2026). Por isso as imagens dos corpos e a tabela do ar pedem com
 * `priority: 'low'`.
 *
 * E um pedido de cada vez: com o cache ligado o Chrome segura os pedidos do
 * mesmo arquivo até o anterior responder. Quatro linhas por pedaço viravam
 * quatro esperas seguidas, e a música secava (medido no ar em 25/12/2026).
 *
 * Cada publicação troca a etiqueta (ETag) de todos os arquivos do Pages, mesmo
 * dos que não mudaram. Quem está no meio do filme pede com a etiqueta velha e
 * recebe o arquivo inteiro (200): pede-se o trecho de novo, uma vez, sem o
 * cache. Só vale com a marca do conteúdo no endereço (`marcado`): sem ela,
 * etiqueta nova pode ser outro som, e a faixa volta ao arquivo inteiro.
 */

/** O começo do arquivo, onde cabe todo o índice (o teste confere nas três faixas). */
const CABECA = 65536;
/**
 * Quanto se pede de cada vez, e até onde se vai na frente do filme. Grande ou
 * pequeno, o pedido espera a mesma fila: 2 a 3 s com a linha cheia, e já levou
 * 11,5 s (medido no ar). Com pedaço de 10 s sobrou 0,4 s de música nessa visita.
 */
const PEDACO_S = 20;
const ADIANTE_S = 40;
const TENTAR_DE_NOVO_MS = 1000;
/** pedido sem resposta: uma visita ao site ficou 17 s presa num só, e um novo era atendido em 1 s */
const SEM_RESPOSTA_MS = 6000;
const AMOSTRAS = 1024;
const TIPO = 'audio/mp4; codecs="mp4a.40.2"';

const juntar = (partes: Uint8Array[]) => {
  const tudo = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let em = 0;
  for (const p of partes) {
    tudo.set(p, em);
    em += p.length;
  }
  return tudo;
};
const u32 = (...valores: number[]) => {
  const v = new DataView(new ArrayBuffer(valores.length * 4));
  valores.forEach((n, i) => v.setUint32(i * 4, n));
  return new Uint8Array(v.buffer);
};
const caixa = (tipo: string, ...partes: Uint8Array[]) => {
  const dentro = juntar(partes);
  return juntar([u32(dentro.length + 8), Uint8Array.from(tipo, (c) => c.charCodeAt(0)), dentro]);
};

export interface Indice {
  /** o cabeçalho que o `MediaSource` recebe antes de qualquer pedaço */
  abertura: Uint8Array;
  /** onde cada quadro começa no arquivo; o último valor é o fim do derradeiro */
  inicio: number[];
  amostrasPorSegundo: number;
  /** amostras de aquecimento do codificador, que ficam antes do zero */
  aquecimento: number;
  duracao: number;
}

/** Lê o índice (`moov`) do começo do arquivo; os quadros são contíguos nas faixas da casa. */
export function lerIndice(cabeca: Uint8Array): Indice {
  const v = new DataView(cabeca.buffer, cabeca.byteOffset, cabeca.byteLength);
  const achar = (...caminho: string[]) => {
    let de = 0;
    let ate = cabeca.length;
    for (const tipo of caminho) {
      for (;;) {
        if (de + 8 > ate) throw new Error(`m4a sem ${tipo}`);
        const fim = de + v.getUint32(de);
        if (String.fromCharCode(...cabeca.subarray(de + 4, de + 8)) === tipo) {
          if (fim > cabeca.length) throw new Error(`m4a com ${tipo} além do começo`);
          de += 8;
          ate = fim;
          break;
        }
        de = Math.max(fim, de + 8);
      }
    }
    return { de, inteira: cabeca.subarray(de - 8, ate) };
  };
  const stbl = ['moov', 'trak', 'mdia', 'minf', 'stbl'];
  const elst = achar('moov', 'trak', 'edts', 'elst').de;
  const mdhd = achar('moov', 'trak', 'mdia', 'mdhd');
  const stsz = achar(...stbl, 'stsz').de;
  const inicio = [v.getUint32(achar(...stbl, 'stco').de + 8)];
  for (let i = 0; i < v.getUint32(stsz + 8); i++) inicio.push(inicio[i] + v.getUint32(stsz + 12 + i * 4));

  const copia = (...caminho: string[]) => achar(...caminho).inteira;
  const mvhd = achar('moov', 'mvhd');
  const vazia = (tipo: string, zeros: number) => caixa(tipo, u32(...Array<number>(zeros).fill(0)));
  const abertura = juntar([
    copia('ftyp'),
    caixa(
      'moov',
      mvhd.inteira,
      caixa(
        'trak',
        copia('moov', 'trak', 'tkhd'),
        caixa(
          'mdia',
          mdhd.inteira,
          copia('moov', 'trak', 'mdia', 'hdlr'),
          caixa(
            'minf',
            copia('moov', 'trak', 'mdia', 'minf', 'smhd'),
            copia('moov', 'trak', 'mdia', 'minf', 'dinf'),
            caixa('stbl', copia(...stbl, 'stsd'), vazia('stts', 2), vazia('stsc', 2), vazia('stsz', 3), vazia('stco', 2))
          )
        )
      ),
      caixa('mvex', caixa('trex', u32(0, 1, 1, AMOSTRAS, 0, 0)))
    ),
  ]);
  return {
    abertura,
    inicio,
    amostrasPorSegundo: v.getUint32(mdhd.de + 12),
    aquecimento: v.getUint32(elst + 12),
    duracao: v.getUint32(elst + 8) / v.getUint32(mvhd.de + 12),
  };
}

/** O fragmento MP4 dos quadros `de`…`ate` (este de fora). */
export function fragmento({ inicio }: Indice, de: number, ate: number, bytes: Uint8Array) {
  const tamanhos: number[] = [];
  for (let i = de; i < ate; i++) tamanhos.push(inicio[i + 1] - inicio[i]);
  const moof = (ateOsBytes: number) =>
    caixa(
      'moof',
      caixa('mfhd', u32(0, 1)),
      caixa(
        'traf',
        caixa('tfhd', u32(0x020008, 1, AMOSTRAS)),
        caixa('tfdt', u32(0, de * AMOSTRAS)),
        caixa('trun', u32(0x000201, ate - de, ateOsBytes, ...tamanhos))
      )
    );
  return juntar([moof(moof(0).length + 8), caixa('mdat', bytes)]);
}

/** até onde a faixa já tem som sem buraco a partir de `t`; o próprio `t` se não tem */
export function temAte(faixas: TimeRanges, t: number) {
  for (let i = 0; i < faixas.length; i++) {
    if (faixas.start(i) <= t + 0.05 && faixas.end(i) > t) return faixas.end(i);
  }
  return t;
}

/** o trecho do arquivo; se a resposta demora, pede de novo ao lado, uma vez, e vale a que vier primeiro */
export async function pedirTrecho(url: string, de: number, ate: number, signal: AbortSignal, guarda?: RequestCache) {
  const pedir = (cache = guarda) => fetch(url, { headers: { Range: `bytes=${de}-${ate - 1}` }, signal, cache });
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const reforco = new Promise<Response>((ok, falhou) => {
    // sem a guarda do navegador: nela o segundo esperaria pelo primeiro
    relogio = setTimeout(() => pedir('no-store').then(ok, falhou), SEM_RESPOSTA_MS);
  });
  try {
    return await Promise.race([pedir(), reforco]);
  } finally {
    clearTimeout(relogio);
  }
}

/**
 * O Vite põe no nome do arquivo a marca do conteúdo inteiro: muda um byte, muda
 * o endereço. Mesmo endereço é o mesmo som, seja qual for a etiqueta. Em
 * `npm run dev` o nome é o do disco, e o endereço não prova nada.
 */
export const marcado = (url: string) => /-[\w-]{8}\.m4a$/.test(url);

/** de que versão do arquivo é o trecho; `null` se a resposta não o diz ou traz outro intervalo */
function versaoDe(url: string, r: Response, de: number, ate: number) {
  const [, intervalo, total] = /^bytes (\d+-\d+)\/(\d+)$/.exec(r.headers.get('Content-Range') ?? '') ?? [];
  if (intervalo !== `${de}-${ate - 1}`) return null;
  const etiqueta = r.headers.get('ETag');
  return marcado(url) ? total : etiqueta && `${etiqueta} ${total}`;
}

/**
 * Safari fica de fora: lá o `<audio>` já disputa a rede de igual para igual com
 * o `fetch`, e a `MediaSource` do iPhone é outra (`ManagedMediaSource`).
 */
export const serveEmPedacos = () =>
  'MediaSource' in window && !('ManagedMediaSource' in window) && MediaSource.isTypeSupported(TIPO);

/** Abastece um `<audio>` com os segundos em volta do relógio do filme. */
export class PedacosDeSom {
  private readonly url: string;
  private readonly aoDesistir: () => void;
  private readonly fonte = new MediaSource();
  private indice: Indice | null = null;
  /** o que veio junto do índice: o primeiro som do arquivo já está aqui */
  private cabeca: Uint8Array = new Uint8Array();
  /** de que versão do arquivo é o que já entrou */
  private versao: string | null = null;
  private lugar: SourceBuffer | null = null;
  /** o relógio de quando se pediu, até onde o pedaço vai, e como desistir dele */
  private pedido: { em: number; ate: number; corte: AbortController } | null = null;
  private esperarAte = 0;
  /** cada porção que chega da rede: é como a abertura do filme vê que o som anda */
  passos = 0;

  constructor(audio: HTMLAudioElement, url: string, aoDesistir: () => void) {
    this.url = url;
    this.aoDesistir = aoDesistir;
    audio.src = URL.createObjectURL(this.fonte);
  }

  /** chamado a cada quadro com o relógio do filme; pede o próximo pedaço que falta */
  abastecer(t: number) {
    if (this.pedido) {
      // o filme saltou: o que vinha a caminho não serve mais
      if (this.indice && (t < this.pedido.em - 1 || t > this.pedido.ate + PEDACO_S)) this.pedido.corte.abort();
      return;
    }
    if (this.fonte.readyState === 'closed' || this.lugar?.updating || performance.now() < this.esperarAte) return;
    const { indice, lugar } = this;
    if (!indice || !lugar) {
      void this.pedir(t, t, 0, CABECA, (cabeca) => this.abrir(cabeca));
      return;
    }
    const fim = temAte(lugar.buffered, t);
    // o filme ainda não andou: basta o primeiro pedaço, que a rede é da primeira tomada
    if (fim > t + (t > 0 ? ADIANTE_S : 0) || fim >= indice.duracao - 0.05) return;
    const quadros = indice.inicio.length - 1;
    const quadroEm = (s: number) => Math.floor((s * indice.amostrasPorSegundo + indice.aquecimento) / AMOSTRAS);
    // emendando, o próximo quadro; chegando de novo, um antes, para o decodificador aquecer
    const de = Math.max(0, fim > t ? Math.round((fim * indice.amostrasPorSegundo + indice.aquecimento) / AMOSTRAS) : quadroEm(t) - 1);
    const ate = Math.min(quadros, quadroEm(fim + PEDACO_S));
    if (de >= ate) return;
    const naMao = this.cabeca.subarray(indice.inicio[de]);
    void this.pedir(t, fim + PEDACO_S, indice.inicio[de] + naMao.length, indice.inicio[ate], (bytes) => {
      lugar.appendBuffer(fragmento(indice, de, ate, juntar([naMao, bytes])));
      if (ate === quadros) lugar.addEventListener('updateend', () => this.fonte.endOfStream(), { once: true });
    });
  }

  private abrir(cabeca: Uint8Array) {
    const indice = lerIndice(cabeca);
    this.fonte.duration = indice.duracao;
    this.lugar = this.fonte.addSourceBuffer(TIPO);
    this.lugar.timestampOffset = -indice.aquecimento / indice.amostrasPorSegundo;
    this.lugar.appendBuffer(indice.abertura as BufferSource);
    this.indice = indice;
    this.cabeca = cabeca;
  }

  /** os bytes pedidos; vazio se não há como tê-los da mesma gravação que já soa */
  private async trecho(de: number, ate: number, signal: AbortSignal) {
    let r = await pedirTrecho(this.url, de, ate, signal);
    if (r.status === 200 && marcado(this.url)) {
      r.body?.cancel().catch(() => {});
      r = await pedirTrecho(this.url, de, ate, signal, 'no-store');
    }
    if (r.status >= 500) throw new Error(`som: ${r.status}`);
    const versao = versaoDe(this.url, r, de, ate);
    // arquivo sumido, servidor que não serve trechos, ou outra versão: isto não tem conserto aqui
    if (r.status !== 206 || !versao || (this.indice && versao !== this.versao)) return new Uint8Array();
    this.versao = versao;
    if (!r.body) return new Uint8Array();
    const partes: Uint8Array[] = [];
    const leitor = r.body.getReader();
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) return juntar(partes);
      partes.push(value);
      this.passos++;
    }
  }

  private async pedir(em: number, ate: number, doByte: number, aoByte: number, usar: (bytes: Uint8Array) => void) {
    const { corte } = (this.pedido = { em, ate, corte: new AbortController() });
    const { signal } = corte;
    let bytes = new Uint8Array();
    try {
      bytes = await this.trecho(doByte, aoByte, signal);
      corte.abort(); // o pedido que perdeu a corrida, se houve
    } catch {
      // rede caiu ou o filme saltou: a faixa segue pedida, e tenta de novo
      if (!signal.aborted) this.esperarAte = performance.now() + TENTAR_DE_NOVO_MS;
      this.pedido = null;
      return;
    }
    this.pedido = null;
    try {
      if (bytes.length !== aoByte - doByte) throw new Error('som: trecho incompleto');
      usar(bytes);
    } catch {
      this.aoDesistir();
    }
  }
}
