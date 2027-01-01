// Serve: chão — ?loader= só arma atrás do ?shot= e nunca vaza no link copiado; a lista de reservas dos rótulos cobre o HUD fixo
// Mordida: justificada — pina dois defeitos pontuais de um componente de ~1.100 linhas; o comportamento largo do App é dos juízes de navegador (a11y, atlas-smoke), e sabotagem fora dos pinos não é deste arquivo
// ============================================================
// App.tsx por texto-fonte — o App é DOM de ponta a ponta e o runner da
// casa é `node`, então o que ele decide se pina aqui como a "fiação no
// director" de terra.test.ts: lendo a fonte, nunca montando o React.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// a cadeia do filme (abertura.ts) lê a URL da página no escopo do módulo
(globalThis as unknown as { window?: object }).window ??= { location: { search: '' } };
const { ENTRADA_NA_TERRA, enderecoDaEntrada, entradaPedida } = await import('./three/director/abertura');

// o urlComMomento mudou de casa no corte 6 da onda da arquitetura — o
// pino do "copiar link" segue a função para o hook do espelho da URL
const ESPELHO = readFileSync(
  new URL('./hooks/useEspelhoDaUrl.ts', import.meta.url),
  'utf8'
);

// auditoria rodada 3 (M11): o recomeço volta ao lugar, o link copiado não
describe('o endereço do recomeço leva o lugar (M11)', () => {
  // os dois de verdade, recortados do espelho: o `urlComMomento` (o link
  // copiado) sobre um endereço que chegou com o lugar, e o recomeço por cima
  const inicioDoMomento = ESPELHO.indexOf('  const urlComMomento = () => {');
  const fimDoMomento = ESPELHO.indexOf('    return url;\n  };', inicioDoMomento);
  const urlComMomento = new Function(
    'window',
    'directorRef',
    'phase',
    'alvo',
    'indice',
    'chaveDeLinkDoAlvo',
    'FILME_PADRAO',
    'naChegada',
    'lente',
    ESPELHO.slice(inicioDoMomento, fimDoMomento) + '    return url;\n  }; return urlComMomento;'
  );
  // a localização, o endereço do F5 e do Voltar e o do recomeço são vizinhos
  const inicio = ESPELHO.indexOf('  const escreverALocalizacao = (');
  const corpo = ESPELHO.slice(
    inicio,
    ESPELHO.indexOf('\n  };', ESPELHO.indexOf('  const urlDoRecomeco = () => {')) + 5
  ).replace(/\(url: URL, d: Director\)(: URL \| null)?/g, '(url, d)');
  const monta = new Function(
    'urlComMomento',
    'directorRef',
    'phase',
    'chegadaDaVisita',
    'naChegada',
    'enderecoDaEntrada',
    'ENTRADA_NA_TERRA',
    'window',
    'escondidas',
    corpo + ' return { urlDoRecomeco, urlDoLugar, urlParaCopiar };'
  );
  const camera = {
    position: { x: 1.5, y: 2.25, z: -3, clone: () => ({}) },
    getWorldDirection: (v: { x?: number; y?: number; z?: number }) => Object.assign(v, { x: 0, y: 0, z: 1 }),
  };
  const pagina = { location: { href: 'https://x.test/?filme=solar&pos=1,2,3&look=1,2,4' } };
  const diretor = (resto: object) => ({
    filmeEscolhido: 'solar',
    tempo: { naEpoca: true, jd: 2461041.5 },
    pausado: false,
    currentTime: 0,
    engine: { camera },
    ...resto,
  });
  const copiado = (phase: string, d: object) =>
    (urlComMomento(pagina, { current: d }, phase, null, null, null, 'galactico') as () => URL)().searchParams;
  const recomeco = (phase: string, d: object, comLugarDoRecomeco = false) => {
    const directorRef = { current: d };
    const momento = urlComMomento(pagina, directorRef, phase, null, null, null, 'galactico');
    const chegada = () => ({ comLugarDoRecomeco });
    return (monta(momento, directorRef, phase, chegada).urlDoRecomeco as () => URL)().searchParams;
  };

  it('o espelho preserva a porta experimental das nuvens no link copiado', () => {
    const janela = { location: { href: 'https://x.test/?terra=profundidade&nuvens=volume' } };
    const momento = urlComMomento(janela, { current: diretor({}) }, 'atlas', null, null, null, 'galactico') as () => URL;
    expect(momento().searchParams.get('nuvens')).toBe('volume');
  });

  it('voo livre: pos/look só no recomeço, não no link copiado; começo do filme tocando: play=1; sem fov', () => {
    expect(inicioDoMomento).toBeGreaterThan(0);
    expect(fimDoMomento).toBeGreaterThan(inicioDoMomento);
    expect(inicio).toBeGreaterThan(0);
    expect(corpo).not.toContain("'fov'");
    const livre = recomeco('free', diretor({}));
    expect(livre.get('pos')).toBe('1.5,2.25,-3');
    expect(livre.get('look')).toBe('1.5,2.25,-2');
    expect(livre.has('fov')).toBe(false);
    expect(copiado('free', diretor({})).has('pos')).toBe(false);
    expect(copiado('free', diretor({})).has('look')).toBe(false);
    expect(recomeco('journey', diretor({ currentTime: 0.2, pausado: false })).get('play')).toBe('1');
    expect(recomeco('journey', diretor({ currentTime: 0.2, pausado: true })).get('t')).toBe('0');
  });

  // 1b.3: só a marca faz o boot tirar o lugar do endereço na chegada
  it('o lugar vai com a marca recomeco=1, e só no voo livre', () => {
    expect(recomeco('free', diretor({})).get('recomeco')).toBe('1');
    expect(recomeco('journey', diretor({ currentTime: 0.2 })).has('recomeco')).toBe(false);
  });

  // 1b.3: o mesmo lugar cairia de novo, em laço
  it('a página que nasceu de um recomeço com lugar recomeça do começo', () => {
    const segundo = recomeco('free', diretor({}), true);
    expect(segundo.has('pos')).toBe(false);
    expect(segundo.has('look')).toBe(false);
    expect(segundo.has('recomeco')).toBe(false);
  });

  // auditoria da entrada na Terra (14/12): `?entrada=terra` vale só na chegada não modificada
  const naTerra = { location: { href: 'https://x.test/?entrada=terra&lang=pt&q=cinema' } };
  const momentoDaChegada = (phase: string, d: object, naChegada: boolean, lente: string | null = null) =>
    urlComMomento(naTerra, { current: d }, phase, null, null, null, 'galactico', naChegada, lente) as () => URL;

  it('fora da chegada o link e o espelho não levam mais a porta da entrada', () => {
    for (const phase of ['intro', 'free', 'journey', 'atlas']) {
      expect(momentoDaChegada(phase, diretor({}), false)().searchParams.has('entrada')).toBe(false);
    }
    expect(momentoDaChegada('atlas', diretor({}), true)().searchParams.get('entrada')).toBe('terra');
  });

  it('o link de dentro da chegada leva a lente que a entrada pôs; a escolhida pelo visitante fica', () => {
    expect(momentoDaChegada('atlas', diretor({ lenteDaEntradaEmUso: 'redonda' }), true)().searchParams.get('lente')).toBe('redonda');
    expect(momentoDaChegada('atlas', diretor({ lenteDaEntradaEmUso: null }), true)().searchParams.has('lente')).toBe(false);
    const escolhida = { location: { href: 'https://x.test/?entrada=terra&lente=anamorfica' } };
    const d = diretor({ lenteDaEntradaEmUso: null });
    const comEscolha = urlComMomento(escolhida, { current: d }, 'atlas', null, null, null, 'galactico', true, 'anamorfica') as () => URL;
    expect(comEscolha().searchParams.get('lente')).toBe('anamorfica');
  });

  it('a placa que cai na chegada recomeça pela entrada; fora dela, no lugar — e a lente da entrada não vai junto', () => {
    const lugar = { location: { href: 'https://x.test/?entrada=terra&lang=pt&atlas=1&foco=terra' } };
    const directorRef = { current: diretor({ lenteDaEntradaEmUso: 'redonda' }) };
    const recomecar = (naChegada: boolean) => {
      const momento = urlComMomento(lugar, directorRef, 'atlas', null, null, null, 'galactico', naChegada, null);
      const chegada = () => ({ comLugarDoRecomeco: false });
      return (monta(momento, directorRef, 'atlas', chegada, naChegada, enderecoDaEntrada).urlDoRecomeco as () => URL)();
    };
    const naChegada = recomecar(true);
    expect(entradaPedida(naChegada.search)).toBe('terra');
    expect(naChegada.searchParams.has('lente')).toBe(false);
    const fora = recomecar(false);
    expect(fora.searchParams.get('atlas')).toBe('1');
    expect(fora.searchParams.has('entrada')).toBe(false);
    expect(fora.searchParams.has('lente')).toBe(false);
  });

  // o endereço do F5 e do Voltar (27/12, `useHistorico`)
  const lugarDe = (phase: string, resto: object, naChegada = false, mais = '') => {
    const directorRef = { current: diretor(resto) };
    const janela = { location: { href: naTerra.location.href + mais, search: mais } };
    const momento = urlComMomento(janela, directorRef, phase, null, null, null, 'galactico', naChegada, null);
    const portas = monta(momento, directorRef, phase, null, naChegada, enderecoDaEntrada, ENTRADA_NA_TERRA, janela);
    const url = (portas.urlDoLugar as () => URL)();
    return url.searchParams;
  };
  const relogioDoAtlas = (jd: number, aoVivo = false) => ({ tempo: { naEpoca: false, jd, aoVivo, sentido: 0 } });

  it('o voo livre reabre onde estava, sem a marca do recomeço', () => {
    const livre = lugarDe('free', {});
    expect(livre.get('pos')).toBe('1.5,2.25,-3');
    expect(livre.has('recomeco')).toBe(false);
  });

  it('na capa não fica a data que o filme deixou, só a que o endereço trouxe', () => {
    expect(lugarDe('intro', relogioDoAtlas(2461051)).has('jd')).toBe(false);
    expect(lugarDe('intro', relogioDoAtlas(2461051), false, '&jd=2465000').get('jd')).toBe('2465000');
  });

  it('no Atlas a data escolhida fica; ao vivo não é data — salvo com um filme guardado, que reabriria na época', () => {
    expect(lugarDe('atlas', relogioDoAtlas(2465000)).get('jd')).toBe('2465000');
    expect(lugarDe('atlas', relogioDoAtlas(2461400, true)).has('jd')).toBe(false);
    expect(lugarDe('atlas', { ...relogioDoAtlas(2461400, true), momentoGuardado: 90 }).get('jd')).toBe('2461400');
  });

  // 31/12: o link do "Retrato de 2026" saía sem data e abria no céu de hoje
  it('o link copiado no Atlas leva a data também na época; fora dele a época segue sem data', () => {
    expect(copiado('atlas', diretor({})).get('jd')).toBe('2461041.5');
    expect(copiado('atlas', diretor(relogioDoAtlas(2461400, true))).get('jd')).toBe('2461400');
    for (const phase of ['intro', 'journey', 'free']) expect(copiado(phase, diretor({})).has('jd')).toBe(false);
  });

  it('a chegada mexida reabre pela porta da entrada com a câmera do visitante; noutra data, no lugar explícito', () => {
    const daTerra = { verDaEscada: 'corpo', camDoLink: null };
    const naFoto = lugarDe('atlas', { ...relogioDoAtlas(ENTRADA_NA_TERRA.jd), ...daTerra }, true);
    expect(entradaPedida(`?${naFoto}`)).toBe('terra');
    const noutra = lugarDe('atlas', { ...relogioDoAtlas(2465000), ...daTerra }, true);
    expect(entradaPedida(`?${noutra}`)).toBe(null);
    expect(noutra.get('jd')).toBe('2465000');
  });

  // 30/12: o link copiado na chegada reabria com as linhas das órbitas e os nomes
  it('o link copiado na chegada leva a porta da entrada; com uma camada religada, o lugar explícito', () => {
    const copiar = (escondidas: string[]) => {
      const directorRef = {
        current: diretor({ ...relogioDoAtlas(ENTRADA_NA_TERRA.jd), verDaEscada: 'corpo', camDoLink: null, distanciaEmRaios: 1.3, lenteDaEntradaEmUso: 'redonda' }),
      };
      const momento = urlComMomento(naTerra, directorRef, 'atlas', null, null, null, 'galactico', true, null);
      const portas = monta(momento, directorRef, 'atlas', null, true, enderecoDaEntrada, ENTRADA_NA_TERRA, naTerra, new Set(escondidas));
      return (portas.urlParaCopiar as () => URL)().searchParams;
    };
    const limpo = copiar([...ENTRADA_NA_TERRA.camadasQuietas]);
    expect(entradaPedida(`?${limpo}`)).toBe('terra');
    expect(limpo.get('d')).toBe('1.3');
    expect(limpo.has('lente')).toBe(false);
    expect(entradaPedida(`?${copiar(['nocometas', 'nonomes'])}`)).toBe(null);
  });
});

// arremates da rodada 2 (20/11): o filme pausado voltava andando do
// "Tentar novamente" e do link copiado, porque `play=1` ia sempre
describe('o momento escrito guarda se o filme estava pausado', () => {
  it('pausado sai sem `play` (o boot abre congelado); tocando, e de dentro do Atlas, com `play=1`', () => {
    const inicio = ESPELHO.indexOf('    if (instante !== null && instante > 0.5) {');
    const fim = ESPELHO.indexOf('    return url;\n  };', inicio);
    expect(inicio).toBeGreaterThan(0);
    const escrever = new Function('url', 'instante', 'phase', 'd', ESPELHO.slice(inicio, fim) + 'return url;');
    const play = (phase: string, pausado: boolean) =>
      (escrever(new URL('https://x.test/?filme=solar&t=10&play=1'), 150, phase, { pausado }) as URL).searchParams;
    expect(play('journey', true).has('play')).toBe(false);
    expect(play('journey', true).get('t')).toBe('150.0');
    expect(play('journey', false).get('play')).toBe('1');
    expect(play('atlas', true).get('play')).toBe('1');
  });
});
