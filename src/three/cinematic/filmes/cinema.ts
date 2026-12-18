import { Vector3 } from 'three';
import { estrelaVisitavelPorNome, raioDaEstrelaPc } from '../../../lib/atlas/estrelasVisitaveis';
import type { Filme } from '../filme';
import { Journey } from '../journey';
import type { Shot } from '../lerSequencia';
import { smooth } from '../movimentos';
import { montarApoiosDoRoteiro } from '../apoiosDoRoteiro';
import { ESTRELAS_DO_FILME } from './estelar/estrelas';
import { temposDosPlanos } from './montagem';
import { raioPc } from './solar/montar';

function fala(text: string, en: string, at = 0.2, dur = 5): NonNullable<Shot['captions']> {
  return [{ text, en: { text: en }, at, dur }];
}

/** Travessia perpendicular ao cinturão no mirante do roteiro, em parsecs.
 * A contrapanorâmica conserva as três estrelas no campo enquanto a câmera anda. */
function tresMarias(mirante: Vector3): Shot {
  const delta = new Vector3(-0.600896, 0.079363, 0.79496).multiplyScalar(8.2);
  const etapa = (s: number) => smooth(Math.min(1, Math.max(0, s / 4.4)));
  return {
    dur: 13,
    ease: k => etapa(k * 13 - 0.8) + etapa(k * 13 - 7.3) - 1,
    pos: (k, out) => out.copy(mirante).addScaledVector(delta, k),
    look: (k, out) => out.copy(ESTRELAS_DO_FILME.Alnilam).addScaledVector(delta, -0.97 * k),
    fov0: 8, fov1: 8, retrato: { fov: 12, roll: 0.68 },
    quiet: true, lingua: 'assunto',
    captions: [
      ...fala('As Três Marias', 'Orion’s Belt', 0.39, 2.8),
      ...fala('Foi o nosso olhar que mudou.', 'Our point of view changed.', 0.72, 3.6),
    ],
  };
}

/** A montagem volta ao trajeto comum aos 55 s. Preserva o calendário da
 * chegada, a preparação da Terra e o salto para a revelação da galáxia. */
export function corteGalactico(fonte: Journey): Journey {
  const [, partida, sirius, bolha, cinturao, desvio, ...resto] = fonte.planos;
  const abertura = tresMarias(cinturao.pos(0, new Vector3()));
  const planos: Shot[] = [
    abertura,
    { ...partida, corte: true, captions: [
      ...fala('Do Sol, vemos uma faixa de luz.', 'From the Sun, we see a band of light.', 0.22, 5),
      ...fala('Como seria vê-la de fora?', 'What would it look like from outside?', 0.64, 6),
    ] },
    { ...sirius, captions: fala('Sírius, a 8,6 anos-luz de casa.', 'Sirius, 8.6 light-years from home.') },
    { ...bolha, captions: [] },
    { ...desvio, dur: 5, fov0: bolha.fov1, captions: [], target: [] },
    ...resto,
  ];
  const textos: Record<string, string[]> = {
    Betelgeuse: ['Betelgeuse', 'Betelgeuse'],
    Rigel: ['Rigel', 'Rigel'],
    Casa: ['Daqui, você reconheceria o Sol?', 'Could you pick out the Sun from here?'],
    Antares: [],
    'O berçário': ['Há estrelas nascendo nesta nuvem.', 'Stars are forming in this cloud.'],
    'O mergulho': ['A poeira esconde o centro da Via Láctea.', 'Dust hides the center of the Milky Way.'],
    'O último braço': [],
    'O estilingue': [],
    'A Via Láctea, por fora': ['Aquela faixa é um disco.', 'That band of light is a disk.'],
    'Ela não é plana': [],
    'Os braços': [],
    'Nossa galáxia': ['A Via Láctea', 'The Milky Way'],
    'Você está aqui': ['O Sol fica a 26 mil anos-luz do centro.', 'Our Sun is 26,000 light-years from the center.'],
    'A volta para casa': [],
    'A Lua': ['Aqui, o céu volta a ser familiar.', 'Here, the sky looks familiar again.'],
  };
  for (let i = 5; i < planos.length; i++) {
    const plano = planos[i];
    const par = textos[plano.captions?.[0]?.text ?? ''];
    if (par) planos[i] = { ...plano, captions: par.length ? fala(par[0], par[1], 0.12, Math.min(6, plano.dur * 0.85)) : [] };
  }
  return montarCorte(planos).journey;
}

function montarCorte(planos: Shot[]) {
  const { starts: inicios } = temposDosPlanos(planos);
  return { journey: new Journey(planos, inicios), inicios };
}

/** Cópias rasas conservam os movimentos e a fase dos corpos de cada tomada.
 * Só o documentário recebe os novos cortes e textos. */
export function documentario(solar: Filme, estelar: Filme, galaxia: Filme) {
  const planos: Shot[] = [];
  const datas: number[] = [];
  function incluir(filme: Filme, nome: string, pt?: string, en?: string, corte = true) {
    const fonte = filme.journey;
    const i = fonte.planos.findIndex(p => p.nome === nome || p.qa?.[nome] !== undefined);
    if (i < 0) throw new Error('Tomada ausente no documentário: ' + nome);
    const p = fonte.planos[i];
    planos.push({
      ...p, corte, poloGalactico: filme === galaxia, quiet: true, target: [], dest: undefined, qa: undefined,
      // O corte pulou solPartida, que pede as efemérides na viagem solar.
      preload: planos.length === 0 ? { efemerides: true } : undefined,
      captions: pt && en ? fala(pt, en, 0.28, Math.min(6, p.dur * 0.68)) : [],
    });
    datas.push(filme.jdDoFilme(fonte.inicioDoPlano(i)));
  }
  incluir(solar, 'luaNascerDaTerra');
  incluir(solar, 'luaTerraNoHorizonte', 'Ali é a nossa casa.', 'That’s home.', false);
  incluir(solar, 'solSuperficie', 'Nossa manhã começa aqui.', 'Our morning begins here.');
  incluir(solar, 'solDisco', undefined, undefined, false);
  incluir(solar, 'terraVoo', 'A luz leva oito minutos até nós.', 'Light takes eight minutes to reach us.');
  incluir(solar, 'jupiterMancha', 'Ela ilumina tempestades em Júpiter.', 'It lights up storms on Jupiter.');
  incluir(solar, 'saturnoSobreOAnel');
  incluir(solar, 'saturnoRasante', 'E desenha uma linha em torno de Saturno.', 'And draws a line around Saturn.', false);
  incluir(solar, 'saturnoDentroDoAnel', 'De perto, gelo.', 'Up close, ice.', false);
  incluir(solar, 'saturnoCruzamento', undefined, undefined, false);
  const pontoAzul = planos.length;
  incluir(solar, 'pontoAzulPalido', 'De longe, a Terra vira um ponto.', 'From afar, Earth becomes a dot.');
  incluir(estelar, 'betelgeuseAbre', 'Outros pontos são gigantes.', 'Other dots are giants.');
  const orion = planos.length;
  incluir(estelar, 'bercario', 'Em Órion, novas estrelas estão nascendo.', 'In Orion, new stars are forming.');
  incluir(estelar, 'aPequenaQueFica');
  planos[planos.length - 1].captions = [
    ...fala('Outras são pequenas e pacientes.', 'Others are small and patient.', 0.1, 3.5),
    ...fala('Próxima Centauri ainda brilhará quando o Sol se apagar.', 'Proxima Centauri will still shine when our Sun goes dark.', 0.5, 4.5),
  ];
  const revelar = planos.length;
  incluir(galaxia, 'edge', 'Todas na mesma galáxia.', 'All in the same galaxy.');
  incluir(galaxia, 'espiral', undefined, undefined, false);
  incluir(galaxia, 'face', 'A Via Láctea', 'The Milky Way', false);
  incluir(solar, 'mesmaLuz', 'Em um de seus braços, amanhece.', 'In one of its arms, dawn breaks.');
  const { journey, inicios } = montarCorte(planos);
  // Os cortes para Betelgeuse e Próxima pulam a aproximação que monta a
  // estrela no filme estelar: no palco, o motor as pede antes da tomada, pelo
  // nome do catálogo. Cada uma só a partir da tomada anterior à sua: a
  // antecedência de 20 s do palco montaria Betelgeuse sobre Saturno e Próxima
  // junto de Betelgeuse (dois corpos de estrela de uma vez nunca foi medido).
  const estrelas = ([['Betelgeuse', pontoAzul], ['Proxima Centauri', orion]] as const).map(([nome, desde]) => {
    const e = estrelaVisitavelPorNome(nome)!;
    return { nome: e.nomeNoCatalogo, centro: ESTRELAS_DO_FILME[e.nomeNoCatalogo], raio: raioDaEstrelaPc(e), desde: inicios[desde] };
  });
  const apoios = montarApoiosDoRoteiro(planos, inicios, {
    duracao: journey.duration, camera: t => journey.at(t),
    corpos: [
      ...[...solar.pinos].filter(([id]) => id !== 'sun').map(([id, p]) => [id, p, raioPc(id)] as const),
      ...estrelas.map(e => [e.nome, e.centro, e.raio] as const),
    ],
  });
  return {
    journey, revealT: inicios[revelar],
    apoios: {
      ...apoios,
      preAquecerCorpo: (t: number, id: string) =>
        apoios.preAquecerCorpo(t, id) && estrelas.every(e => e.nome !== id || t >= e.desde),
    },
    jdDoFilme: (t: number) => datas[journey.shotAt(t).i],
  };
}
