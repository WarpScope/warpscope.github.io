// ============================================================
// O MAPA DE COR COMPACTADO NA PLACA (31/12/2026)
// ============================================================
//
// Um mapa de 8192×4096 em RGBA8 são 171 MiB de placa com os mipmaps, e a
// Terra e a Lua juntas somavam mais de 1 GiB. Em BC7 são 43: 1 byte por
// texel, lido direto pela placa. O arquivo que se baixa é o mesmo webp; a
// compactação roda aqui, num shader, faixa por faixa, no lugar da subida.
//
// O QUE MUDA NA IMAGEM (`capturas/peso-1231/bc7-regua.txt`): de 45 a 56 dB
// contra o webp, quando o webp já está a 37–47 dB do original dele. Só os
// mapas de COR passam por aqui: normal, altura e horizonte são direção e
// medida, perdem mais (39 a 50 dB) e continuam inteiros.
//
// O CAMINHO, por faixa: o pedaço do bitmap sobe numa textura de trabalho
// sRGB, a placa faz os mipmaps dela (média em luz linear, a mesma de
// antes), o shader escreve cada bloco 4×4 num texel RGBA32UI, e os blocos
// são copiados para um buffer da placa. Com todas as faixas nele, cada nível
// entra inteiro, de uma vez, na textura final: o WebGL não copia de um alvo
// para uma textura compactada, e em pedaços o navegador zerava o nível antes
// do primeiro (35 ms presos num 8192×4096; assim, 8). Os níveis menores que
// um bloco por faixa saem da CAUDA, uma miniatura que as faixas montam.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** o que esta casa usa do renderer; a suíte, em Node, não tem nada disto */
type QuemCompacta = THREE.WebGLRenderer;

/** Um nível da textura final. */
export interface NivelEmBlocos {
  largura: number;
  altura: number;
  blocosX: number;
  blocosY: number;
  /** onde ele começa no buffer, em bytes */
  inicio: number;
}

const BYTES_DO_BLOCO = 16;

const ehPotenciaDeDois = (n: number): boolean => n > 0 && (n & (n - 1)) === 0;

/** Todos os níveis, até 1×1, em fila no buffer. */
export function niveisEmBlocos(largura: number, altura: number): NivelEmBlocos[] {
  let inicio = 0;
  return Array.from({ length: Math.log2(Math.max(largura, altura)) + 1 }, (_, i) => {
    const l = Math.max(1, largura >> i);
    const a = Math.max(1, altura >> i);
    const n = { largura: l, altura: a, blocosX: Math.ceil(l / 4), blocosY: Math.ceil(a / 4), inicio };
    inicio += n.blocosX * n.blocosY * BYTES_DO_BLOCO;
    return n;
  });
}

/** Quantos níveis têm ao menos uma fileira de blocos por faixa; o resto sai da cauda. */
export function niveisDaFaixa(linhas: number): number {
  return Math.log2(linhas) - 1;
}

/** o que sobe como antes: a placa que anuncia BC7 e errou no primeiro mapa, e o mapa que ela recusou depois */
const recusaram = new WeakSet<object>();

/** quantos quadros a entrega espera o aviso da placa; sem ele, o erro é perguntado assim mesmo */
const QUADROS_DE_ESPERA_DA_CERCA = 30;

/** A placa lê BC7 e o mapa é de cor, com os lados em potência de dois? */
export function daParaCompactar(quem: object, tex: THREE.Texture): quem is QuemCompacta {
  const r = quem as Partial<QuemCompacta>;
  const img = tex.image as { width: number; height: number } | null;
  return (
    tex.colorSpace === THREE.SRGBColorSpace &&
    !!img &&
    ehPotenciaDeDois(img.width) &&
    ehPotenciaDeDois(img.height) &&
    img.width >= img.height &&
    r.extensions?.has('EXT_texture_compression_bptc') === true &&
    !recusaram.has(quem) &&
    !recusaram.has(tex)
  );
}

const VERTICE = /* glsl */ `
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// BC7, MODO 6: dois extremos de 7 bits por canal (mais um bit comum aos
// canais) e 16 degraus entre eles. O alfa não é lido por ninguém e segue o
// bit comum (254 ou 255).
const COMPACTAR = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uFonte;
uniform int uLod;
out highp uvec4 blocoBC7;

const int PESO[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64);

vec3 cor[16];

vec3 emSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return 255.0 * mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// o extremo que se pode guardar: das duas paridades, a mais perto
vec4 guardavel(vec3 e) {
  vec3 par = clamp(floor(e * 0.5 + 0.5), 0.0, 127.0) * 2.0;
  vec3 impar = clamp(floor(e * 0.5), 0.0, 127.0) * 2.0 + 1.0;
  vec3 dp = par - e, di = impar - e;
  return dot(di, di) < dot(dp, dp) ? vec4(impar, 1.0) : vec4(par, 0.0);
}

// o degrau de cada texel entre os dois extremos, e o erro do bloco
float medir(vec3 a, vec3 b, out int degrau[16]) {
  vec3 d = b - a;
  float n = 15.0 / max(dot(d, d), 1e-6);
  float erro = 0.0;
  for (int i = 0; i < 16; i++) {
    int k = int(clamp(floor(dot(cor[i] - a, d) * n + 0.5), 0.0, 15.0));
    degrau[i] = k;
    float w = float(PESO[k]);
    vec3 e = floor((a * (64.0 - w) + b * w + 32.0) / 64.0) - cor[i];
    erro += dot(e, e);
  }
  return erro;
}

void main() {
  ivec2 canto = 4 * ivec2(gl_FragCoord.xy);
  ivec2 fim = textureSize(uFonte, uLod) - 1;

  vec3 media = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    cor[i] = emSrgb(texelFetch(uFonte, min(canto + ivec2(i & 3, i >> 2), fim), uLod).rgb);
    media += cor[i] / 16.0;
  }

  // a reta que melhor atravessa as 16 cores (o eixo principal da nuvem)
  vec3 diag = vec3(0.0), fora = vec3(0.0); // rr gg bb | rg rb gb
  for (int i = 0; i < 16; i++) {
    vec3 c = cor[i] - media;
    diag += c * c;
    fora += c.xxy * c.yzz;
  }
  mat3 cov = mat3(diag.x, fora.x, fora.y, fora.x, diag.y, fora.z, fora.y, fora.z, diag.z);
  vec3 eixo = diag.x >= diag.y && diag.x >= diag.z ? cov[0] : diag.y >= diag.z ? cov[1] : cov[2];
  eixo += 1e-4;
  for (int i = 0; i < 6; i++) {
    eixo = cov * eixo;
    eixo = eixo / max(length(eixo), 1e-9) + 1e-9;
  }
  float menor = 0.0, maior = 0.0;
  for (int i = 0; i < 16; i++) {
    float t = dot(cor[i] - media, eixo);
    menor = min(menor, t);
    maior = max(maior, t);
  }
  vec4 a = guardavel(clamp(media + eixo * menor, 0.0, 255.0));
  vec4 b = guardavel(clamp(media + eixo * maior, 0.0, 255.0));
  int degrau[16];
  float erro = medir(a.rgb, b.rgb, degrau);

  // com os degraus escolhidos, os extremos de menor erro (mínimos quadrados)
  float aa = 0.0, ab = 0.0, bb = 0.0;
  vec3 xa = vec3(0.0), xb = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float w = float(PESO[degrau[i]]) / 64.0;
    aa += (1.0 - w) * (1.0 - w);
    ab += (1.0 - w) * w;
    bb += w * w;
    xa += (1.0 - w) * cor[i];
    xb += w * cor[i];
  }
  float det = aa * bb - ab * ab;
  if (det > 1e-4) {
    vec4 a2 = guardavel(clamp((xa * bb - xb * ab) / det, 0.0, 255.0));
    vec4 b2 = guardavel(clamp((xb * aa - xa * ab) / det, 0.0, 255.0));
    int degrau2[16];
    if (medir(a2.rgb, b2.rgb, degrau2) < erro) {
      a = a2;
      b = b2;
      degrau = degrau2;
    }
  }

  // o primeiro degrau é guardado sem o bit alto: se ele precisar, os extremos trocam
  bool troca = degrau[0] > 7;
  if (troca) {
    vec4 t = a;
    a = b;
    b = t;
  }
  uvec3 a7 = uvec3(a.rgb) >> 1, b7 = uvec3(b.rgb) >> 1;
  uvec2 altos = uvec2(0u);
  for (int i = 0; i < 16; i++) {
    uint k = uint(troca ? 15 - degrau[i] : degrau[i]);
    if (i < 8) altos.x |= k << uint(4 * i);
    else altos.y |= k << uint(4 * (i - 8));
  }
  // o bit que o primeiro degrau não gasta é do extremo b
  altos.x = ((altos.x & 7u) << 1) | (altos.x & 0xFFFFFFF0u) | uint(b.a);
  blocoBC7 = uvec4(
    0x40u | (a7.r << 7) | (b7.r << 14) | (a7.g << 21) | (b7.g << 28),
    (b7.g >> 4) | (a7.b << 3) | (b7.b << 10) | (127u << 17) | (127u << 24) | (uint(a.a) << 31),
    altos
  );
}`;

const MONTAR_A_CAUDA = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D uFonte;
uniform int uLod;
uniform int uLinha;
out vec4 cor;
void main() { cor = texelFetch(uFonte, ivec2(gl_FragCoord.xy) - ivec2(0, uLinha), uLod); }`;

interface Programas {
  compactar: THREE.RawShaderMaterial;
  montar: THREE.RawShaderMaterial;
  pronto: boolean;
  /** o primeiro mapa já saiu sem erro da placa? */
  conferida: boolean;
}

/** um par por renderer, vivo com ele: descartado, cada mapa o compilaria de novo */
const programasDe = new WeakMap<QuemCompacta, Programas>();

function programas(
  quem: QuemCompacta,
  aquecer: (malha: THREE.Object3D) => Promise<void> | null
): Programas {
  const ha = programasDe.get(quem);
  if (ha) return ha;
  const material = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERTICE,
      fragmentShader,
      uniforms: { uFonte: { value: null }, ...uniforms },
      depthTest: false,
      depthWrite: false,
    });
  const p: Programas = {
    compactar: material(COMPACTAR, { uLod: { value: 0 } }),
    montar: material(MONTAR_A_CAUDA, { uLod: { value: 0 }, uLinha: { value: 0 } }),
    pronto: false,
    conferida: false,
  };
  programasDe.set(quem, p);
  // compilados fora da linha, como os dos corpos
  const geometria = new THREE.PlaneGeometry(2, 2);
  const malhas = new THREE.Group();
  malhas.add(new THREE.Mesh(geometria, p.compactar), new THREE.Mesh(geometria, p.montar));
  void (aquecer(malhas) ?? Promise.resolve()).then(() => {
    geometria.dispose();
    p.pronto = true;
  });
  return p;
}

/** A compactação de UM mapa, um pedaço por quadro. */
export class CompactacaoNaPlaca {
  /** a textura final; só serve depois de `passo` responder `true` */
  readonly destino: THREE.CompressedTexture;
  private readonly quem: QuemCompacta;
  private readonly fonte: THREE.Texture;
  private readonly linhas: number;
  private readonly gl: WebGL2RenderingContext;
  private readonly faixas: number;
  private faixa = 0;
  private readonly niveis: NivelEmBlocos[];
  private readonly naFaixa: number;
  private readonly portador: THREE.Texture;
  private readonly trabalho: THREE.DataTexture;
  private readonly cauda: THREE.WebGLRenderTarget;
  private readonly blocos: THREE.WebGLRenderTarget;
  private readonly programas: Programas;
  private readonly quadro = new FullScreenQuad();
  private readonly buffer: WebGLBuffer;
  /** avisa que a placa terminou a entrega, sem parar o quadro para perguntar */
  private cerca: WebGLSync | null = null;
  private esperas = 0;

  constructor(
    quem: QuemCompacta,
    fonte: THREE.Texture,
    linhas: number,
    aquecer: (malha: THREE.Object3D) => Promise<void> | null
  ) {
    const { width: largura, height: altura } = fonte.image as ImageBitmap;
    this.quem = quem;
    this.fonte = fonte;
    this.linhas = linhas;
    this.gl = quem.getContext() as WebGL2RenderingContext;
    this.faixas = altura / linhas;
    this.niveis = niveisEmBlocos(largura, altura);
    this.naFaixa = niveisDaFaixa(linhas);

    this.destino = new THREE.CompressedTexture(
      this.niveis.map((n) => ({
        width: n.largura,
        height: n.altura,
        data: null as unknown as Uint8Array<ArrayBuffer>,
      })),
      largura,
      altura,
      THREE.RGBA_BPTC_Format,
      THREE.UnsignedByteType
    );
    this.destino.colorSpace = fonte.colorSpace;
    this.destino.wrapS = fonte.wrapS;
    this.destino.wrapT = fonte.wrapT;
    this.destino.minFilter = fonte.minFilter;
    this.destino.magFilter = fonte.magFilter;
    this.destino.anisotropy = fonte.anisotropy;
    this.destino.userData = fonte.userData;
    this.destino.needsUpdate = true;

    this.portador = new THREE.Texture(fonte.image);
    this.trabalho = new THREE.DataTexture(null, largura, linhas);
    this.trabalho.colorSpace = fonte.colorSpace;
    this.trabalho.minFilter = THREE.LinearMipmapLinearFilter;
    this.trabalho.generateMipmaps = true;
    this.trabalho.needsUpdate = true;

    const primeira = this.niveis[this.naFaixa]!;
    this.cauda = new THREE.WebGLRenderTarget(primeira.largura, primeira.altura, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
    });
    this.blocos = new THREE.WebGLRenderTarget(largura / 4, linhas / 4, {
      format: THREE.RGBAIntegerFormat,
      type: THREE.UnsignedIntType,
      internalFormat: 'RGBA32UI',
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    });

    this.programas = programas(quem, aquecer);

    const ultimo = this.niveis[this.niveis.length - 1]!;
    this.buffer = this.gl.createBuffer();
    this.noBuffer(this.gl.PIXEL_PACK_BUFFER, () =>
      this.gl.bufferData(this.gl.PIXEL_PACK_BUFFER, ultimo.inicio + BYTES_DO_BLOCO, this.gl.STREAM_COPY)
    );
  }

  /**
   * Um passo por quadro; `tudo` compacta as faixas que faltam de uma vez
   * (atrás da cortina). `true` com a textura final inteira na placa — ou
   * com a placa ou o mapa recusado, e aí `daParaCompactar` passa a responder `false`.
   */
  passo(tudo: boolean): boolean {
    if (!this.programas.pronto) return false;
    if (this.cerca) return this.conferir(tudo);
    if (this.faixa === 0) {
      // o que outra casa deixou na fila não é recusa desta
      while (this.gl.getError() !== this.gl.NO_ERROR);
      this.reservar(this.trabalho);
    }
    do this.compactarFaixa();
    while (tudo && this.faixa < this.faixas);
    if (this.faixa < this.faixas) return false;
    this.entregar();
    this.cerca = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.gl.flush();
    return this.conferir(tudo);
  }

  /** a entrega saiu sem erro? Perguntar antes de a placa terminar a faria esperar inteira. */
  private conferir(jaEspera: boolean): boolean {
    const { gl, cerca } = this;
    // só espera quem responde "ainda não": a consulta que falha não prende a fila
    const falta = !jaEspera && cerca !== null && gl.getSyncParameter(cerca, gl.SYNC_STATUS) === gl.UNSIGNALED;
    if (falta && ++this.esperas <= QUADROS_DE_ESPERA_DA_CERCA) return false;
    gl.deleteSync(cerca);
    this.cerca = null;
    // o primeiro mapa fala pela placa; depois dele, um erro é só daquele mapa
    if (gl.getError() !== gl.NO_ERROR) recusaram.add(this.programas.conferida ? this.fonte : this.quem);
    this.programas.conferida = true;
    return true;
  }

  /** a memória da textura, ainda sem pixels */
  private reservar(t: THREE.Texture): void {
    t.source.dataReady = false;
    this.quem.initTexture(t);
    t.source.dataReady = true;
  }

  /** as amarras do buffer duram só a conta: um `readPixels` alheio estouraria com ele preso */
  private noBuffer(alvo: number, conta: () => void): void {
    this.gl.bindBuffer(alvo, this.buffer);
    conta();
    this.gl.bindBuffer(alvo, null);
  }

  private compactarFaixa(): void {
    const { quem, trabalho, linhas } = this;
    const { width: largura } = this.portador.image as ImageBitmap;
    const y = this.faixa * linhas;
    quem.copyTextureToTexture(
      this.portador,
      trabalho,
      new THREE.Box2(new THREE.Vector2(0, y), new THREE.Vector2(largura, y + linhas)),
      new THREE.Vector2(0, 0)
    );
    const alvo = quem.getRenderTarget();
    const limpa = quem.autoClear;
    quem.autoClear = false;
    try {
      for (let n = 0; n < this.naFaixa; n++) this.emBlocos(trabalho, n, n, this.faixas, this.faixa);
      const porFaixa = this.cauda.height / this.faixas;
      const { montar } = this.programas;
      montar.uniforms.uFonte!.value = trabalho;
      montar.uniforms.uLod!.value = this.naFaixa;
      montar.uniforms.uLinha!.value = this.faixa * porFaixa;
      this.cauda.viewport.set(0, this.faixa * porFaixa, this.cauda.width, porFaixa);
      this.desenhar(montar, this.cauda);
      this.faixa++;
      if (this.faixa === this.faixas) {
        for (let n = this.naFaixa; n < this.niveis.length; n++) {
          this.emBlocos(this.cauda.texture, n - this.naFaixa, n, 1, 0);
        }
      }
    } finally {
      quem.autoClear = limpa;
      quem.setRenderTarget(alvo);
    }
  }

  private desenhar(material: THREE.Material, alvo: THREE.WebGLRenderTarget): void {
    this.quem.setRenderTarget(alvo);
    this.quadro.material = material;
    this.quadro.render(this.quem);
  }

  /** compacta um nível da fonte e o copia para o lugar dele no buffer */
  private emBlocos(fonte: THREE.Texture, lod: number, nivel: number, partes: number, parte: number): void {
    const { gl, blocos } = this;
    const { compactar } = this.programas;
    const { blocosX, blocosY, inicio } = this.niveis[nivel]!;
    const fileiras = blocosY / partes;
    compactar.uniforms.uFonte!.value = fonte;
    compactar.uniforms.uLod!.value = lod;
    blocos.viewport.set(0, 0, blocosX, fileiras);
    this.desenhar(compactar, blocos);
    this.noBuffer(gl.PIXEL_PACK_BUFFER, () =>
      gl.readPixels(
        0, 0, blocosX, fileiras, gl.RGBA_INTEGER, gl.UNSIGNED_INT,
        inicio + parte * blocosX * fileiras * BYTES_DO_BLOCO
      )
    );
  }

  /** do buffer para a textura final, um nível inteiro por vez */
  private entregar(): void {
    const { gl, quem } = this;
    this.reservar(this.destino);
    // pela mão, e não pelo `copyTextureToTexture`: ele converte o formato
    // sem o espaço de cor e pediria o BC7 linear para uma textura sRGB
    const { __webglTexture } = quem.properties.get(this.destino) as { __webglTexture: WebGLTexture };
    const { COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT: formato } = quem.extensions.get(
      'EXT_texture_compression_bptc'
    ) as { COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT: number };
    quem.state.activeTexture(gl.TEXTURE0);
    quem.state.bindTexture(gl.TEXTURE_2D, __webglTexture);
    this.noBuffer(gl.PIXEL_UNPACK_BUFFER, () =>
      this.niveis.forEach((n, i) => {
        const bytes = n.blocosX * n.blocosY * BYTES_DO_BLOCO;
        gl.compressedTexSubImage2D(gl.TEXTURE_2D, i, 0, 0, n.largura, n.altura, formato, bytes, n.inicio);
      })
    );
    quem.state.unbindTexture();
  }

  /** solta o que era de trabalho; a textura final é de quem a pediu */
  soltar(): void {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteSync(this.cerca);
    for (const t of [this.trabalho, this.cauda, this.blocos, this.quadro]) t.dispose();
  }
}
