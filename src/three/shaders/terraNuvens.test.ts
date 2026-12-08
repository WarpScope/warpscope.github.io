import * as THREE from 'three';
import ts from 'typescript';
import { expect, it, vi } from 'vitest';
import { GLSL_SOMBRA_ECLIPSE } from '../../lib/atlas/eclipse';
import { NuvemFinaDoCorpo, uniformsDaNuvemFina } from '../world/corpos/nuvemFinaDoCorpo';
import {
  ESPALHAMENTO_MULTIPLO, NUVENS_PROFUNDIDADE_FRAG, NUVENS_VOLUME_FRAG, RAZAO_CASCA_NUVENS,
  tabelaDoEspalhamentoMultiplo,
} from './terraShaders';
import {
  GLSL_ALFA_DA_NUVEM, GLSL_RUIDO_DA_NUVEM, LADO_DA_JANELA_FINA, LADO_DO_LADRILHO_FINO,
} from './terra/nuvensShaders';

type Valor = number | number[];
const vetor = (n: number, args: Valor[]) => {
  const valores = args.flat();
  return valores.length === 1 ? Array<number>(n).fill(valores[0]!) : valores;
};
const componente = (v: Valor, i: number) => typeof v === 'number' ? v : v[i]!;
const binaria = (f: (a: number, b: number) => number) => (a: Valor, b: Valor): Valor => {
  if (!Array.isArray(a) && !Array.isArray(b)) return f(a, b);
  const n = Array.isArray(a) ? a.length : (b as number[]).length;
  return Array.from({ length: n }, (_, i) => f(componente(a, i), componente(b, i)));
};
const soma = binaria((a, b) => a + b);
const sub = binaria((a, b) => a - b);
const mul = binaria((a, b) => a * b);

// Como no teste do mar, roda o GLSL montado como JS. O parser do TypeScript
// preserva a precedência dos operadores ao aplicar a aritmética de vetores.
function traduzir(shader: string) {
  const saidas = new Map<string, string[]>();
  const js = shader.replace(GLSL_SOMBRA_ECLIPSE, '').replace(/\/\/[^\n]*/g, '')
    .replace(/^(?:uniform|varying) [^;]*;/gm, '')
    .replace(/^(?:void|float|bool|vec\d) (\w+)\(([^)]*)\) \{/gm, (_, nome: string, args: string) => {
      saidas.set(nome, [...args.matchAll(/\bout \w+ (\w+)/g)].map((m) => m[1]!));
      return `function ${nome}(${args.replace(/\b(?:out )?(?:float|bool|vec\d) /g, '')}) {`;
    })
    .replace(/\bconst (?:float|int|vec\d) /g, 'const ')
    // Inteiros sem sinal como BigInt: soma, produto e ^ comutam com o módulo 2³², aplicado em float().
    .replace(/\b(\d+)u\b/g, '$1n').replace(/\bhighp /g, '')
    .replace(/\b(?:float|u?int|[iu]?vec\d) (?=\w)/g, 'let ')
    .replace(/\bdiscard;/g, 'return;');
  const fonte = ts.createSourceFile('glsl.js', js, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  const op: Record<string, string> = { '+': 'soma', '-': 'sub', '*': 'mul', '/': 'div', '>>': 'shr' };
  const f = ts.factory;
  const chamada = (nome: string, ...args: ts.Expression[]) => f.createCallExpression(f.createIdentifier(nome), undefined, args);
  const resultado = ts.transform(fonte, [(contexto) => {
    let refs: string[] = [];
    const visitar: ts.Visitor = (no) => {
      if (ts.isFunctionDeclaration(no)) {
        refs = saidas.get(no.name!.text)!;
        const corpo = ts.visitNode(no.body, visitar, ts.isBlock);
        refs = [];
        return f.updateFunctionDeclaration(no, undefined, undefined, no.name, undefined, no.parameters, undefined, corpo);
      }
      const filho = (expr: ts.Expression) => ts.visitNode(expr, visitar, ts.isExpression)!;
      if (ts.isIdentifier(no) && refs.includes(no.text)) return f.createPropertyAccessExpression(no, 'value');
      if (ts.isPropertyAccessExpression(no)) return chamada('campo', filho(no.expression), f.createStringLiteral(no.name.text));
      if (ts.isPrefixUnaryExpression(no) && no.operator === ts.SyntaxKind.MinusToken) {
        return chamada('sub', f.createNumericLiteral(0), filho(no.operand));
      }
      if (ts.isBinaryExpression(no)) {
        const simbolo = no.operatorToken.getText(fonte);
        const composto = /^[+*/-]=$/.test(simbolo);
        const nome = op[composto ? simbolo[0]! : simbolo];
        if (nome) {
          const esquerda = filho(no.left);
          const valor = chamada(nome, esquerda, filho(no.right));
          return composto ? f.createAssignment(esquerda, valor) : valor;
        }
      }
      if (ts.isCallExpression(no) && ts.isIdentifier(no.expression)) {
        const nome = no.expression.text;
        const nSaidas = saidas.get(nome)?.length ?? 0;
        const args = no.arguments.map((arg, i) => {
          if (i < no.arguments.length - nSaidas) return filho(arg);
          const valor = filho(arg);
          return f.createObjectLiteralExpression([
            f.createGetAccessorDeclaration(undefined, 'value', [], undefined, f.createBlock([f.createReturnStatement(valor)])),
            f.createSetAccessorDeclaration(undefined, 'value', [f.createParameterDeclaration(undefined, undefined, 'v')],
              f.createBlock([f.createExpressionStatement(f.createAssignment(valor, f.createIdentifier('v')))])),
          ]);
        });
        return chamada(nome, ...args);
      }
      return ts.visitEachChild(no, visitar, contexto);
    };
    return (raiz) => ts.visitNode(raiz, visitar, ts.isSourceFile)!;
  }]);
  const codigo = ts.createPrinter().printFile(resultado.transformed[0]!);
  resultado.dispose();
  return codigo;
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const mix = (a: Valor, b: Valor, peso: number) => soma(mul(a, 1 - peso), mul(b, peso));
const { colunas, linhas } = ESPALHAMENTO_MULTIPLO;
let tabela: Float32Array;

function amostrarAr(_: unknown, [u, v]: [number, number]) {
  tabela ??= Float32Array.from(tabelaDoEspalhamentoMultiplo(), (x) => THREE.DataUtils.fromHalfFloat(THREE.DataUtils.toHalfFloat(x)));
  const x = Math.min(colunas - 1, Math.max(0, u * colunas - 0.5));
  const y = Math.min(linhas - 1, Math.max(0, v * linhas - 0.5));
  const i = Math.floor(x), j = Math.floor(y);
  const i1 = Math.min(i + 1, colunas - 1), j1 = Math.min(j + 1, linhas - 1);
  const ler = (a: number, b: number) => Array.from(tabela.subarray(4 * (b * colunas + a), 4 * (b * colunas + a) + 4));
  return mix(mix(ler(i, j), ler(i1, j), x - i), mix(ler(i, j1), ler(i1, j1), x - i), y - j);
}

// A convenção da SphereGeometry (u = atan2(z, −x)/2π), a mesma de `uvDaColuna`.
const uvDaEsfera = (n: number[]) => [((Math.atan2(n[2]!, -n[0]!) / (2 * Math.PI)) % 1 + 1) % 1, Math.asin(n[1]!) / Math.PI + 0.5];

function fragmento(shader: string) {
  const ambiente = {
    soma, sub, mul, div: binaria((a, b) => a / b), mix, dot,
    campo: (v: number[], campo: string) => campo.length === 1 ? v['xyzwrgba'.indexOf(campo) % 4] : [...campo].map((c) => v['xyzwrgba'.indexOf(c) % 4]),
    vec2: (...a: Valor[]) => vetor(2, a), vec3: (...a: Valor[]) => vetor(3, a), vec4: (...a: Valor[]) => vetor(4, a),
    max: binaria(Math.max), min: binaria(Math.min), exp: (v: Valor) => binaria(Math.exp)(v, 0),
    floor: (v: Valor) => binaria(Math.floor)(v, 0), fract: (v: Valor) => binaria((x) => x - Math.floor(x))(v, 0),
    clamp: (v: Valor, a: number, b: number) => binaria(Math.min)(binaria(Math.max)(v, a), b),
    cross: (a: number[], b: number[]) => a.map((_, i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!),
    length: (v: number[]) => Math.hypot(...v),
    float: (x: number | bigint) => typeof x === 'bigint' ? Number(BigInt.asUintN(32, x)) : x,
    // O deslocamento à direita puxa bits altos: corta em 32 antes.
    shr: (a: bigint, b: bigint) => BigInt.asUintN(32, a) >> b,
    ivec3: (...a: Valor[]) => vetor(3, a).map(Math.trunc), uvec3: (...a: Valor[]) => vetor(3, a).map((x) => BigInt(x)),
    sqrt: Math.sqrt, abs: Math.abs, log: Math.log, pow: Math.pow, sin: Math.sin, asin: Math.asin, atan: Math.atan2, sign: Math.sign,
    // Céu sem eclipse. Texel constante para medir a própria transferência.
    fatorDeEclipse: () => [1, 1, 1], fatorDeEclipseNoAr: () => [1, 1, 1],
    texture2D: amostrarAr, gl_FragCoord: [700.5, 450.5, 0, 1],
    uMapaNuvens: null, uEspalhamentoMultiplo: null, uLuzGanho: 1, vLocal: [-1, 0, 0], vUv: [0, 0.5],
    uNuvemFina: null, uValidadeDaNuvemFina: null, uJanelaDaNuvemFina: [0, 0, 0, 0],
    textureSize: () => [8192, 4096],
  };
  const rodar = new Function(...Object.keys(ambiente), 'uCamNuvens', 'uDirSolLocal', 'textureGrad', 'textureLod', 'dFdx', 'dFdy', `
    let gl_FragColor = [0, 0, 0, 0];
    ${traduzir(shader)}
    let leiturasDeRuido = 0, quadradosDoRuido = 0, somaDosDesvios = 0;
    if (typeof ruido === 'function') {
      const original = ruido;
      ruido = (p) => {
        const n = original(p);
        leiturasDeRuido++;
        quadradosDoRuido += (2 * n - 1) ** 2;
        return n;
      };
    }
    if (typeof desvioDoLobulo === 'function') {
      const original = desvioDoLobulo;
      desvioDoLobulo = (n) => {
        const d = original(n);
        somaDosDesvios += d;
        return d;
      };
    }
    main();
    return { rgba: gl_FragColor, leiturasDeRuido, quadradosDoRuido, somaDosDesvios };
  `) as (...args: unknown[]) => { rgba: number[]; leiturasDeRuido: number; quadradosDoRuido: number; somaDosDesvios: number };
  return (
    alfa: number | ((uv: number[], dx: number[], dy: number[]) => number), zenite: number,
    camera = [-1.1, 0, 0], sol?: number[], pixel?: number[], gradientes = [[0, 0], [0, 0]],
  ) => {
    const angulo = zenite * Math.PI / 180;
    let leituras = 0;
    const lerMapa = (_: unknown, uv: number[], dx: number[], dy: number[]) => {
      leituras++;
      return [typeof alfa === 'number' ? alfa : alfa(uv, dx, dy)];
    };
    const valores = pixel ? { ...ambiente, vLocal: pixel, vUv: uvDaEsfera(pixel) } : ambiente;
    const medida = rodar(...Object.values(valores), camera, sol ?? [-Math.cos(angulo), 0, Math.sin(angulo)], lerMapa,
      (_: unknown, uv: number[]) => lerMapa(_, uv, [0, 0], [0, 0]), () => gradientes[0], () => gradientes[1]);
    return { ...medida, leituras };
  };
}

// A borda inventada desligada para isolar a sombra própria no teste do flanco.
const SEM_BORDA = NUVENS_VOLUME_FRAG.replace(/(const float FORCA_N[AO]_(?:BORDA|TOPO) = )[\d.]+;/g, '$10.0;');

it('mede a opacidade e os três canais lineares das nuvens no nadir', () => {
  const fundo = fragmento(NUVENS_PROFUNDIDADE_FRAG);
  const volume = fragmento(NUVENS_VOLUME_FRAG);
  const casos = [0, 30, 100].flatMap((zenite) =>
    (zenite < 90 ? [0, 0.1, 0.5, 0.9] : [0.5]).map((alfa) => ({ zenite, alfa })),
  );
  const saidas = casos.map(({ alfa, zenite }) => ({
    alfa, zenite, fundo: fundo(alfa, zenite), volume: volume(alfa, zenite),
  }));
  for (const { alfa, fundo: referencia, volume: medida } of saidas) {
    if (alfa === 0) {
      expect(medida.rgba).toEqual([0, 0, 0, 0]);
      continue;
    }
    expect(Math.abs(medida.rgba[3]! - referencia.rgba[3]!)).toBeLessThanOrEqual(0.03);
    for (const [i, canal] of medida.rgba.slice(0, 3).entries()) {
      expect(Math.abs(canal / referencia.rgba[i]! - 1)).toBeLessThanOrEqual(0.10);
    }
  }

  const centro = saidas.find(({ alfa, zenite }) => alfa === 0.5 && zenite === 30)!;
  // As 5 do contraste (pegada de 11 km) leem uma vez; as de perto pagam as 4 da bicúbica.
  expect(centro.volume.leituras).toBe(5 + 40 * 4);
  expect(centro.volume.leiturasDeRuido).toBe(0);
  expect(volume(0.979, 0).leituras).toBe(5 + 80 * 4);
  const soLuzSolar = fragmento(NUVENS_VOLUME_FRAG.replace(
    'gl_FragColor = vec4((cor / alfa * arAtravessado + veu) * uLuzGanho, alfa);',
    'gl_FragColor = vec4(corSimples + corMultipla, alfa);',
  ));
  expect(soLuzSolar(0.5, 100).rgba.slice(0, 3)).toEqual([0, 0, 0]);
});

it('a parcela múltipla na laje uniforme ao nadir perde até 20% com Sol alto', () => {
  expect(NUVENS_VOLUME_FRAG).toContain('corMultipla += luz * multipla * exp(-EXTINCAO_DA_MULTIPLA * tauSolar);');
  const parcelaMultipla = NUVENS_VOLUME_FRAG.replace(
    'gl_FragColor = vec4((cor / alfa * arAtravessado + veu) * uLuzGanho, alfa);',
    'gl_FragColor = vec4(corMultipla / alfa, alfa);',
  );
  const semQueda = parcelaMultipla.replace(' * exp(-EXTINCAO_DA_MULTIPLA * tauSolar)', '');
  expect(semQueda).not.toBe(parcelaMultipla);
  const volume = fragmento(parcelaMultipla);
  const plana = fragmento(semQueda);
  for (const zenite of [0, 30]) {
    for (const alfa of [0.1, 0.5, 0.9]) {
      const referencia = plana(alfa, zenite).rgba;
      const medida = volume(alfa, zenite).rgba;
      const fracoes = medida.slice(0, 3).map((canal, i) => canal / referencia[i]!);
      for (const fracao of fracoes) {
        expect(fracao).toBeGreaterThanOrEqual(0.8);
        expect(fracao).toBeLessThan(1);
      }
    }
  }
});

it('atravessa o terminador sem degrau e mantém a nuvem iluminada na vista rasante', () => {
  const volume = fragmento(NUVENS_VOLUME_FRAG);
  // O disco solar cruza o horizonte da nuvem neste intervalo. A parcela
  // múltipla atenuada muda o brilho, mas a transição tem de ser contínua.
  let anterior = volume(0.5, 88).rgba;
  let maiorSalto = 0;
  for (let centesimo = 8801; centesimo <= 9400; centesimo++) {
    const medida = volume(0.5, centesimo / 100).rgba;
    for (const [i, canal] of medida.slice(0, 3).entries()) {
      maiorSalto = Math.max(maiorSalto, Math.abs(canal / anterior[i]! - 1));
    }
    anterior = medida;
  }
  expect(maiorSalto).toBeLessThanOrEqual(0.10);

  const impacto = 1.0001; // passa acima do chão, dentro da coluna de alfa 0,5
  const desvio = Math.sqrt(RAZAO_CASCA_NUVENS ** 2 - impacto ** 2) / impacto;
  const rasante = [-RAZAO_CASCA_NUVENS - 0.46 * desvio, 0, -0.46];
  const iluminada = volume(0.5, 75, rasante).rgba;
  expect(iluminada.every(Number.isFinite)).toBe(true);
  expect(iluminada[3]).toBeGreaterThan(0.5);
  expect(iluminada[0]).toBeGreaterThan(0.03);
  expect(volume(0, 75, rasante).rgba).toEqual([0, 0, 0, 0]);
});

it('de lado com o Sol baixo, o flanco da nuvem voltado ao Sol sai mais claro que o oposto', () => {
  const R = 6378.137;
  const norma = (v: number[]) => v.map((x) => x / Math.hypot(...v));
  // nuvem isolada de borda macia (0,9 no miolo, zero a 15 km) em z; a câmera
  // a 400 km de altura vê o centro dela a 60° do nadir, vindo de −x
  const nuvem = (uv: number[]) => {
    const lon = uv[0]! * 2 * Math.PI, lat = (uv[1]! - 0.5) * Math.PI;
    const km = Math.acos(Math.min(1, Math.cos(lat) * Math.sin(lon))) * R;
    return 0.9 * Math.min(1, Math.max(0, (15 - km) / 10));
  };
  const alcance = 400 / 0.5 / R;
  const camera = [-0.866 * alcance, 0, RAZAO_CASCA_NUVENS + 0.5 * alcance];
  const elevacao = 15 * Math.PI / 180;
  // o mesmo pixel do flanco perto da câmera (−18 km), com o Sol baixo por
  // trás da câmera e depois contra ela: a luz própria escurece o lado oposto
  for (const [shader, razao] of [[SEM_BORDA, 2.5], [NUVENS_VOLUME_FRAG, 2.0]] as const) {
    const volume = fragmento(shader);
    const brilho = (deX: number, km: number) => {
      const sol = [deX * Math.cos(elevacao), 0, Math.sin(elevacao)];
      const { rgba } = volume(nuvem, 0, camera, sol, norma([km / R, 0, 1]));
      expect(rgba.every(Number.isFinite)).toBe(true);
      return rgba[1]!;
    };
    expect(brilho(-1, -18) / brilho(1, -18)).toBeGreaterThan(razao);
  }
});

it('o contraste lê cinco pontos com pegada fixa e só esculpe o mapa que varia', () => {
  const medirContraste = fragmento(NUVENS_VOLUME_FRAG.replace(
    '  float vista = 1.0;',
    '  gl_FragColor = vec4(contraste, forcaDoContraste, pixelKm, 1.0);\n  return;\n  float vista = 1.0;',
  ));
  const pegadas: number[][] = [];
  const mapa = ([u]: number[], dx: number[], dy: number[]) => {
    pegadas.push([...dx, ...dy]);
    return 0.12 + Math.min(0.16, 600 * Math.min(u!, 1 - u!));
  };
  const pixel = [3 / (2 * Math.PI * 6378.137), 0];
  const perto = medirContraste(mapa, 30);
  const longe = medirContraste(mapa, 30, [-1.4, 0, -1], undefined, undefined, [pixel, [0, 0]]);
  expect(perto.leituras).toBe(5);
  expect(longe.leituras).toBe(5);
  expect(pegadas).toEqual(Array.from({ length: 10 }, () => pegadas[0]));
  expect(pegadas[0]![0]! * 2 * Math.PI * 6378.137).toBeCloseTo(11, 3);
  expect(pegadas[0]![3]! * Math.PI * 6378.137).toBeCloseTo(11, 3);
  expect(longe.rgba.slice(0, 2)).toEqual(perto.rgba.slice(0, 2));
  expect(longe.rgba[2]).toBeGreaterThan(perto.rgba[2]!);
  expect(perto.rgba[0]).toBeCloseTo(0.16, 12);
  expect(perto.rgba[1]).toBe(1);
  expect(medirContraste(0.8, 30).rgba.slice(0, 2)).toEqual([0, 0]);

  const volume = fragmento(NUVENS_VOLUME_FRAG);
  const ativo = volume(mapa, 30, undefined, undefined, undefined, [pixel, [0, 0]]);
  const semBorda = fragmento(SEM_BORDA);
  expect(ativo.rgba).not.toEqual(semBorda(mapa, 30, undefined, undefined, undefined, [pixel, [0, 0]]).rgba);
  expect(ativo.leiturasDeRuido).toBeGreaterThan(0);
  expect(volume(0.8, 30).rgba).toEqual(semBorda(0.8, 30).rgba);
  const ceuLimpoEntreNuvens = (uv: number[], dx: number[], dy: number[]) => mapa(uv, dx, dy) - 0.12;
  expect(medirContraste(ceuLimpoEntreNuvens, 0).rgba[1]).toBe(1);
  expect(volume(ceuLimpoEntreNuvens, 0).rgba).toEqual([0, 0, 0, 0]);
  expect(volume(1e-7, 30).rgba.every(Number.isFinite)).toBe(true);
});

it('o lóbulo conserva a média da escultura com e sem oitavas finas e mantém um piso positivo', () => {
  expect(NUVENS_VOLUME_FRAG).toContain(GLSL_RUIDO_DA_NUVEM);
  const shader = NUVENS_VOLUME_FRAG.replace(/void main\(\) \{[^]*$/, `void main() {
  vec3 n = normSeguro(vLocal);
  float fator = fatorDaBorda(FORCA_NA_BORDA, ruidoDaBorda(n, 0.1));
  gl_FragColor = vec4(fator, MEDIA_DO_QUADRADO_DO_RUIDO, 0.0, 1.0);
}`);
  const volume = fragmento(shader);
  const filtrado = fragmento(shader.replace('ruidoDaBorda(n, 0.1)', 'ruidoDaBorda(n, 3.0)'));
  const amostras = 32768;
  let somaCompleta = 0, somaFiltrada = 0, quadrados = 0, desvios = 0, leituras = 0, leiturasFiltradas = 0, mediaNoShader = 0;
  for (let i = 0; i < amostras; i++) {
    // Seno da latitude uniforme dá o mesmo peso a áreas iguais na esfera.
    const y = 2 * ((i * 0.7548776662) % 1) - 1;
    const lon = 2 * Math.PI * ((i * 0.5698402910) % 1);
    const rho = Math.sqrt(1 - y * y);
    const ponto = [rho * Math.cos(lon), y, rho * Math.sin(lon)];
    const medida = volume(0, 0, undefined, undefined, ponto);
    const parcial = filtrado(0, 0, undefined, undefined, ponto);
    somaCompleta += medida.rgba[0]!;
    somaFiltrada += parcial.rgba[0]!;
    mediaNoShader = medida.rgba[1]!;
    quadrados += medida.quadradosDoRuido;
    desvios += medida.somaDosDesvios;
    leituras += medida.leiturasDeRuido;
    leiturasFiltradas += parcial.leiturasDeRuido;
  }
  expect(leituras).toBe(amostras * 4);
  expect(leiturasFiltradas).toBe(amostras * 2);
  expect(Math.abs(quadrados / leituras - mediaNoShader)).toBeLessThanOrEqual(0.00001);
  // O piso do lóbulo sobe a média; a compensação a devolve a zero.
  expect(Math.abs(desvios / leituras)).toBeLessThanOrEqual(0.00001);
  expect(Math.abs(somaCompleta / amostras - 1)).toBeLessThanOrEqual(0.01);
  expect(Math.abs(somaFiltrada / amostras - 1)).toBeLessThanOrEqual(0.01);

  // No extremo d² = 1, todos os pesos são não negativos. Com as quatro
  // oitavas inteiras a soma normalizada é 1, logo esse é o menor fator possível.
  const vale = shader.replace(GLSL_RUIDO_DA_NUVEM, 'float ruido(vec3 p) { return 0.0; }');
  const piorVale = fragmento(vale);
  const piso = piorVale(0, 0).rgba[0]!;
  expect(piso).toBeGreaterThan(0);
  const pisoFiltrado = fragmento(vale.replace('ruidoDaBorda(n, 0.1)', 'ruidoDaBorda(n, 3.0)'))(0, 0).rgba[0]!;
  // A 3 km só restam a maior oitava inteira e metade da segunda.
  expect((1 - pisoFiltrado) / (1 - piso)).toBeCloseTo((1 + 0.5 * 0.5) / 1.875, 12);
}, 15_000);

it('o teto fechado do τ (tauMaximo) cobre a escultura, sem folga larga', () => {
  // Um teto baixo corta topos e sombras em silêncio: o pulo do ruído confia nele.
  const montar = (forca: number, ruido?: string) => {
    const f = forca.toFixed(2);
    const shader = NUVENS_VOLUME_FRAG.replace(/void main\(\) \{[^]*$/, `void main() {
  vec3 n = normSeguro(vLocal);
  gl_FragColor = vec4(tauEsculpido(0.05, n, 0.1, ${f}), tauMaximo(0.05, ${f}), 0.0, 1.0);
}`);
    return fragmento(ruido ? shader.replace(GLSL_RUIDO_DA_NUVEM, `float ruido(vec3 p) { return ${ruido}; }`) : shader);
  };
  for (const forca of [0.5, 1]) {
    const amostra = montar(forca);
    let maior = 0, teto = 0;
    for (let i = 0; i < 4096; i++) {
      const y = 2 * ((i * 0.7548776662) % 1) - 1;
      const lon = 2 * Math.PI * ((i * 0.5698402910) % 1);
      const rho = Math.sqrt(1 - y * y);
      const { rgba } = amostra(0, 0, undefined, undefined, [rho * Math.cos(lon), y, rho * Math.sin(lon)]);
      maior = Math.max(maior, rgba[0]!);
      teto = rgba[1]!;
    }
    expect(maior).toBeLessThanOrEqual(teto);
    // O sorteio raramente chega ao extremo: o pico do lóbulo é d = 0 (ruído 0,5) em todas as oitavas.
    const pico = montar(forca, '0.5')(0, 0).rgba[0]!;
    expect(pico).toBeLessThanOrEqual(teto);
    expect(pico / teto).toBeGreaterThan(0.995);
  }
}, 15_000);

it('o relevo inventado cede ao dado fino amostra a amostra: peso fino 1 zera a força, peso 0 é a de hoje', () => {
  // A leitura com peso fixo; um raio vertical pela coluna e a marcha até o Sol do mesmo ponto.
  const montar = (peso: number, forca: number) => fragmento(NUVENS_VOLUME_FRAG.replace(GLSL_ALFA_DA_NUVEM, `
float alfaEPesoDaNuvem(vec2 uv, vec2 ddx, vec2 ddy, out float pesoFino) {
  pesoFino = ${peso.toFixed(1)};
  return 0.3;
}
float alfaDaNuvem(vec2 uv, vec2 ddx, vec2 ddy) { return 0.3; }
`).replace(/void main\(\) \{[^]*$/, `void main() {
  vec3 n = normSeguro(vLocal);
  float centro, tauVertical;
  tauNoTrecho(vec3(0.0), n, 0.0, vec2(-1.0, 1.0), 0.75, vec2(0.0), vec2(0.0), 0.1, ${forca.toFixed(1)}, centro, tauVertical);
  vec3 ponto = n * RAIO_DA_BASE;
  float solar = tauAteOSol(ponto, n, normSeguro(n + vec3(0.0, 0.0, 0.5)), 0.9, vec2(0.0), vec2(0.0), 0.1, ${forca.toFixed(1)});
  gl_FragColor = vec4(tauVertical, tauEsculpido(0.3, n, 0.1, ${forca.toFixed(1)}), solar, 1.0);
}`));
  const pixel = [0.6, 0.48, 0.64];
  const hoje = montar(0, 1)(0, 0, undefined, undefined, pixel).rgba;
  const fino = montar(1, 1)(0, 0, undefined, undefined, pixel).rgba;
  const semRelevo = montar(0, 0)(0, 0, undefined, undefined, pixel).rgba;
  expect(hoje[0]).toBe(hoje[1]);
  expect(hoje[0]).not.toBeCloseTo(-Math.log(1 - 0.3), 6);
  expect(hoje[2]).not.toBe(semRelevo[2]);
  expect(fino[0]).toBe(-Math.log(1 - 0.3));
  expect(fino[2]).toBe(semRelevo[2]);
});

it('de perto a bicúbica reproduz constante e rampa, fica em [0, 1] e emenda com a de hoje a um texel por pixel', () => {
  const W = 16, H = 8;
  const montar = (texel: (i: number, j: number) => number) => {
    // A filtragem linear do nível 0: u repete, v prende na borda, como no mapa.
    const bilinear = (_: unknown, [u, v]: number[]) => {
      const x = u! * W - 0.5, y = Math.min(H - 1, Math.max(0, v! * H - 0.5));
      const i = Math.floor(x), j = Math.floor(y), j1 = Math.min(j + 1, H - 1);
      const ler = (a: number, b: number) => texel(((a % W) + W) % W, b);
      return [mix(mix(ler(i, j), ler(i + 1, j), x - i), mix(ler(i, j1), ler(i + 1, j1), x - i), y - j) as number];
    };
    const ambiente = {
      soma, sub, mul, div: binaria((a, b) => a / b), mix, vec2: (...a: Valor[]) => vetor(2, a),
      max: binaria(Math.max), min: binaria(Math.min), floor: (v: Valor) => binaria(Math.floor)(v, 0),
      clamp: (v: Valor, a: number, b: number) => binaria(Math.min)(binaria(Math.max)(v, a), b),
      length: (v: number[]) => Math.hypot(...v),
      campo: (v: number[], c: string) => c.length === 1 ? v['xyzwrgba'.indexOf(c) % 4] : [...c].map((k) => v['xyzwrgba'.indexOf(k) % 4]),
      textureGrad: bilinear, textureLod: bilinear, textureSize: () => [W, H], uMapaNuvens: null,
      uNuvemFina: null, uValidadeDaNuvemFina: null, uJanelaDaNuvemFina: [0, 0, 0, 0],
    };
    const alfa = new Function(...Object.keys(ambiente), `${traduzir(GLSL_ALFA_DA_NUVEM)} return alfaDaNuvem;`)(
      ...Object.values(ambiente)) as (uv: number[], dx: number[], dy: number[]) => number;
    // `pegada` em texels do mapa por pixel, no eixo maior; `hoje` é a leitura filtrada de antes.
    const ler = (u: number, v: number, pegada: number) => alfa([u, v], [pegada / W, 0], [0, 0]);
    return Object.assign(ler, { hoje: (u: number, v: number) => bilinear(null, [u, v])[0]! });
  };
  const pegadas = [0, 0.25, 0.5, 0.75, 1, 2];

  const constante = montar(() => 0.37);
  for (const p of pegadas) expect(constante(0.3, 0.4, p)).toBeCloseTo(0.37, 12);

  const rampa = montar((i, j) => 0.1 + 0.03 * i + 0.02 * j);
  for (const p of pegadas) {
    for (const [u, v] of [[0.3, 0.4], [0.41, 0.55], [0.6, 0.3]]) {
      expect(rampa(u!, v!, p)).toBeCloseTo(0.1 + 0.03 * (u! * W - 0.5) + 0.02 * (v! * H - 0.5), 12);
    }
  }

  let semente = 7;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const valores = Array.from({ length: W * H }, () => sorteio() < 0.5 ? 0 : 1);
  const xadrez = montar((i, j) => valores[j * W + i]!);
  for (let k = 0; k < 500; k++) {
    const a = xadrez(sorteio(), sorteio(), 1.2 * sorteio());
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThanOrEqual(1);
  }
  // Contínua dos dois lados da transição; a partir de um texel por pixel é a leitura de hoje.
  for (const [u, v] of [[0.33, 0.47], [0.71, 0.29]]) {
    for (const p of [0.5, 1]) expect(Math.abs(xadrez(u!, v!, p + 1e-6) - xadrez(u!, v!, p - 1e-6))).toBeLessThan(1e-5);
    for (const p of [1, 2]) expect(xadrez(u!, v!, p)).toBe(xadrez.hoje(u!, v!));
  }
});

// As leituras da nuvem (mapa e janela fina) como JS; os samplers são rótulos e `textureLod` decide por eles.
function leiturasDaNuvem(texturas: (sampler: string, uv: number[]) => number, janela: number[]) {
  const ambiente = {
    soma, sub, mul, div: binaria((a, b) => a / b), mix, vec2: (...a: Valor[]) => vetor(2, a),
    max: binaria(Math.max), min: binaria(Math.min), floor: (v: Valor) => binaria(Math.floor)(v, 0),
    fract: (v: Valor) => binaria((x) => x - Math.floor(x))(v, 0), mod: binaria((a, b) => a - b * Math.floor(a / b)),
    clamp: (v: Valor, a: number, b: number) => binaria(Math.min)(binaria(Math.max)(v, a), b),
    smoothstep: (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    length: (v: number[]) => Math.hypot(...v), abs: Math.abs, pow: Math.pow,
    campo: (v: number[], c: string) => c.length === 1 ? v['xyzwrgba'.indexOf(c) % 4] : [...c].map((k) => v['xyzwrgba'.indexOf(k) % 4]),
    textureGrad: (s: string, uv: number[]) => [texturas(s, uv)], textureLod: (s: string, uv: number[]) => [texturas(s, uv)],
    textureSize: () => [8192, 4096], uMapaNuvens: 'mapa', uNuvemFina: 'fina', uValidadeDaNuvemFina: 'validade',
    uJanelaDaNuvemFina: janela,
  };
  type Leitura = (uv: number[], dx: number[], dy: number[]) => number;
  const [alfaDaNuvem, alfaDoMapa] = new Function(...Object.keys(ambiente),
    `${traduzir(GLSL_ALFA_DA_NUVEM)} return [alfaDaNuvem, alfaDoMapa];`)(...Object.values(ambiente)) as [Leitura, Leitura];
  return { alfaDaNuvem, alfaDoMapa };
}

it('sem a janela fina ligada, alfaDaNuvem é exatamente a leitura do mapa', () => {
  let semente = 11;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const texel = Array.from({ length: 64 }, sorteio);
  const mapa = (_: string, [u, v]: number[]) => texel[(Math.floor(u! * 8) & 7) + 8 * (Math.floor(v! * 8) & 7)]!;
  const { alfaDaNuvem, alfaDoMapa } = leiturasDaNuvem(mapa, [12.3, 18.7, 80, 0]);
  for (let k = 0; k < 200; k++) {
    const uv = [sorteio(), sorteio()], dx = [sorteio() / 4096, 0], dy = [0, sorteio() / 8192];
    expect(alfaDaNuvem(uv, dx, dy)).toBe(alfaDoMapa(uv, dx, dy));
  }
});

it('o ponto que o shader lê da janela fina é o retângulo onde o módulo subiu aquele ladrilho', async () => {
  // A 408 km sobre ±180°, na latitude do banco de VOL19, num recorte como o de teste (colunas 78 a 7):
  // o caminho inteiro dos bytes (índice → busca → decodificação → retângulo da casa) e a leitura de
  // volta. As colunas 76 e 77 caem na janela e fora do recorte: não se pedem nem sobem.
  const valor = (l: number, c: number) => 3 + 31 * (l % 8) + 3 * (c % 8);
  const linhas = Array.from({ length: 10 }, (_, i) => 13 + i);
  const colunas = [78, 79, 0, 1, 2, 3, 4, 5, 6, 7];
  const indice = {
    contrato: { ladoPx: LADO_DO_LADRILHO_FINO, bordaPx: 2 },
    cobertura: { 6: { linhas: [13, 22], colunas: [[78, 79], [0, 7]] } },
    niveis: { 6: linhas.flatMap((l) => colunas.map((c) => `6/${l}/${c}`)) },
  };
  const buscar = vi.fn(async (url: string) => ({
    ok: true, json: async () => indice, blob: async () => new Blob([url]),
  }) as unknown as Response);
  const decodificar = async (blob: Blob) => {
    const [, l, c] = (await blob.text()).match(/(\d+)\/(\d+)\.webp$/)!.map(Number) as [number, number, number];
    return new Uint8Array(LADO_DO_LADRILHO_FINO ** 2).fill(valor(l!, c!));
  };
  const retangulos: { x: number; y: number; bytes: Uint8Array }[] = [];
  const quemSobe = {
    initTexture: () => {}, capabilities: { maxTextureSize: 16384 },
    copyTextureToTexture: (fonte: THREE.DataTexture, _: THREE.Texture, __: null, destino: THREE.Vector2) => {
      retangulos.push({ x: destino.x, y: destino.y, bytes: fonte.image.data as Uint8Array });
    },
  } as unknown as THREE.WebGLRenderer;
  let tempo = 0;
  const uniforms = uniformsDaNuvemFina();
  const nuvem = new NuvemFinaDoCorpo({ pasta: '/pacote', uniforms, quemSobe, buscar, decodificar, agora: () => tempo });
  const [u0, v0] = [0.005, 0.533];
  const lat = Math.PI * (v0 - 0.5), lon = 2 * Math.PI * u0, r = 1 + 408 / 6378.137;
  const camera = new THREE.Vector3(-Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(r);
  for (let i = 0; i < 100 && nuvem.estado !== 'assentada'; i++) {
    nuvem.atualizar(camera);
    await new Promise((fim) => setTimeout(fim, 0));
    tempo += 200;
  }
  nuvem.atualizar(camera);
  expect(nuvem.estado).toBe('assentada');
  expect(retangulos.length).toBe(48);

  const L = LADO_DA_JANELA_FINA;
  const validade = uniforms.uValidadeDaNuvemFina.value.image.data as Uint8Array;
  const texturas = (s: string, [x, y]: number[]) => {
    if (s === 'fina') {
      const px = Math.floor(x! * L), py = Math.floor(y! * L);
      const ret = retangulos.find((q) => px >= q.x && px < q.x + LADO_DO_LADRILHO_FINO && py >= q.y && py < q.y + LADO_DO_LADRILHO_FINO)!;
      return ret.bytes[(py - ret.y) * LADO_DO_LADRILHO_FINO + (px - ret.x)]! / 255;
    }
    if (s === 'validade') {
      // linear com repetição, como a placa
      const fx = x! * 8 - 0.5, fy = y! * 8 - 0.5, i = Math.floor(fx), j = Math.floor(fy);
      const ler = (a: number, b: number) => validade[(((b % 8) + 8) % 8) * 8 + (((a % 8) + 8) % 8)]! / 255;
      return mix(mix(ler(i, j), ler(i + 1, j), fx - i), mix(ler(i, j + 1), ler(i + 1, j + 1), fx - i), fy - j) as number;
    }
    return 0.5;
  };
  const { alfaDaNuvem } = leiturasDaNuvem(texturas, uniforms.uJanelaDaNuvemFina.value.toArray());
  const [cx, cy] = [u0 * 80, (1 - v0) * 40];
  const linear = (c: number) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  // dos dois lados de ±180° (colunas 78 e 79 a oeste)
  for (const [ax, ay] of [[0, 0], [-0.9, 1.3], [-1.7, -1.9], [2.4, -2.7], [1.1, 2.9]]) {
    const t = [cx + ax!, cy + ay!];
    const coluna = ((Math.floor(t[0]!) % 80) + 80) % 80, linha = Math.floor(t[1]!);
    expect(alfaDaNuvem([t[0]! / 80, 1 - t[1]! / 40], [0, 0], [0, 0])).toBeCloseTo(linear(valor(linha, coluna) / 255), 12);
  }
  expect(buscar).toHaveBeenCalledTimes(49);
  nuvem.descartar();
});
