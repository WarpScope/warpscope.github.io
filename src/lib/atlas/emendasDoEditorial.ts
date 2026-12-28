// ============================================================
// EMENDAS DO EDITORIAL: as frases de `corpos.json` que a literatura desmente
// ou que outra ficha desta casa contradiz. O arquivo é gerado, e quem o
// regenera é o dono: até lá, a ficha troca a frase inteira na hora de montar.
//
// O CONSERTO DEFINITIVO é na fonte (`scripts/data/atlas/fonte/`), seguido da
// regeneração. O teste cobra que cada `de` ainda exista em `corpos.json`, nas
// duas línguas: corrigida a fonte, ele quebra, e a emenda sai daqui.
// ============================================================
import type { TextoBilingue } from '../../three/world/corpos/texturas';

export interface Emenda {
  corpo: string;
  de: Required<TextoBilingue>;
  para: Required<TextoBilingue>;
}

export const EMENDAS: readonly Emenda[] = [
  // Quaoar também tem anéis (Morgado et al. 2023, Nature 614, 239). O de Haumea
  // foi o primeiro fora dos centauros (Ortiz et al. 2017, Nature 550, 219).
  {
    corpo: 'haumea',
    de: {
      pt: 'É o único objeto transnetuniano conhecido com sistema de anéis.',
      en: 'It is the only known trans-Neptunian object with a ring system.',
    },
    para: {
      pt: 'Tem um anel, descoberto em 2017, quando Haumea passou na frente de uma estrela.',
      en: 'It has a ring, discovered in 2017 when Haumea passed in front of a star.',
    },
  },
  {
    corpo: 'haumea',
    de: { pt: 'Único TNO com anéis', en: 'Only TNO with rings' },
    para: { pt: 'Primeiro anel achado além de Netuno', en: 'First ring found beyond Neptune' },
  },
  // a ocultação de 2017 mostrou o contorno, que não fecha com um elipsoide de
  // Jacobi homogêneo (Ortiz et al. 2017)
  {
    corpo: 'haumea',
    de: {
      pt: 'Embora a forma dele não tenha sido observada diretamente, o cálculo a partir da curva de luz é compatível com um elipsoide de Jacobi (a forma que ele teria se fosse um planeta anão), com os eixos maiores duas vezes mais longos que os menores.',
      en: 'Although its shape has not been directly observed, calculations from its light curve are consistent with it being a Jacobi ellipsoid (the shape it would be if it were a dwarf planet), with major axes twice as long as its minor axes.',
    },
    para: {
      pt: 'Em 2017, a passagem dele na frente de uma estrela mostrou o contorno e, com a curva de luz, confirmou a forma alongada: o eixo maior tem mais de duas vezes o comprimento do menor.',
      en: 'In 2017, its passage in front of a star showed its outline and, together with its light curve, confirmed its elongated shape: the longest axis is more than twice the length of the shortest.',
    },
  },
  // o período osculante da mesma ficha é de 561,8 anos, e muda com a época
  {
    corpo: 'eris',
    de: { pt: 'Ele leva 558 anos terrestres', en: 'It takes 558 Earth years' },
    para: { pt: 'Ele leva cerca de 560 anos terrestres', en: 'It takes about 560 Earth years' },
  },
  // o título é de Caronte, que orbita um planeta anão
  {
    corpo: 'moon',
    de: { pt: 'Maior satélite em relação ao corpo que orbita', en: 'Largest satellite relative to parent' },
    para: { pt: 'Maior satélite em relação ao planeta que orbita', en: 'Largest satellite relative to its planet' },
  },
  // Métis (0,295 d) e Adrasteia (0,298 d) são mais rápidas que Fobos (0,319 d):
  // https://ssd.jpl.nasa.gov/sats/elem/
  {
    corpo: 'phobos',
    de: { pt: 'Menor período orbital de uma lua', en: 'Shortest orbital period for a moon' },
    para: { pt: 'Dá a volta em Marte mais rápido do que Marte gira', en: 'Orbits Mars faster than Mars rotates' },
  },
  // o 20.000 é do MOMENTO magnético; a superfície tem de 4 a 13 gauss:
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html
  {
    corpo: 'jupiter',
    de: {
      pt: 'O campo magnético dele é 20.000 vezes mais forte que o da Terra.',
      en: "Its magnetic field is 20,000 times stronger than Earth's.",
    },
    para: {
      pt: 'O campo magnético no topo das nuvens é de 10 a 20 vezes mais forte que o da superfície da Terra. O momento magnético, que mede o ímã inteiro, é cerca de 20.000 vezes maior.',
      en: "The magnetic field at its cloud tops is 10 to 20 times stronger than at Earth's surface. The magnetic moment, which measures the whole magnet, is about 20,000 times larger.",
    },
  },
  // https://science.nasa.gov/neptune/neptune-facts/
  {
    corpo: 'neptune',
    de: {
      pt: 'Ele tem uma "Grande Mancha Escura" parecida com a Mancha Vermelha de Júpiter.',
      en: "It has a 'Great Dark Spot' similar to Jupiter's Red Spot.",
    },
    para: {
      pt: 'Em 1989, a Voyager 2 viu nele uma "Grande Mancha Escura". Ela sumiu depois, e outras apareceram em outros lugares.',
      en: "In 1989, Voyager 2 saw a 'Great Dark Spot' on it. The spot has since vanished, and others have appeared elsewhere.",
    },
  },
  // a contagem cresce a cada ano (https://science.nasa.gov/jupiter/jupiter-facts/)
  {
    corpo: 'europa',
    de: {
      pt: 'a sexta mais próxima do planeta entre as 95 luas conhecidas de Júpiter',
      en: 'the sixth-closest to the planet of all the 95 known moons of Jupiter',
    },
    para: { pt: 'a sexta lua mais próxima do planeta', en: 'the sixth-closest moon to the planet' },
  },
  // a espessura que a seção de anéis da mesma ficha dá
  {
    corpo: 'saturn',
    de: {
      pt: 'estima-se que tenham menos de 1 km de espessura',
      en: 'estimated to be less than 1 km thick',
    },
    para: {
      pt: 'nos principais, a espessura é de cerca de 10 metros',
      en: 'about 10 meters thick in the main rings',
    },
  },
  // a busca dirigida da Cassini não achou nada (Tiscareno et al. 2010, arXiv:1008.1764)
  {
    corpo: 'rhea',
    de: {
      pt: 'Reia pode ter um sistema de anéis próprio, embora isso não tenha sido confirmado em definitivo.',
      en: 'Rhea may have a tenuous ring system of its own, although this has not been definitively confirmed.',
    },
    para: {
      pt: 'Em 2008, medidas da Cassini sugeriram um anel em volta de Reia. As fotos feitas para achá-lo, publicadas em 2010, não mostraram nada.',
      en: 'In 2008, Cassini measurements hinted at a ring around Rhea. The images taken to find it, published in 2010, showed nothing.',
    },
  },
  {
    corpo: 'rhea',
    de: { pt: 'Possível sistema de anéis', en: 'Possible ring system' },
    para: { pt: 'Nona maior lua do Sistema Solar', en: 'Ninth-largest moon in the Solar System' },
  },
  // os eixos do pck00011 (180,1 × 133,0 × 102,7 km de raio): 255 × 163 × 137 km
  // de lado a lado não fecha com o raio médio de 135 km da mesma frase
  {
    corpo: 'hyperion',
    de: { pt: '255 por 163 por 137 km', en: '255 by 163 by 137 km' },
    para: { pt: '360 por 266 por 205 km', en: '360 by 266 by 205 km' },
  },
  // rotação caótica não tem período
  {
    corpo: 'hyperion',
    de: {
      pt: 'Ela gira a cada 13 dias, aproximadamente, enquanto orbita Saturno a cada 21 dias, aproximadamente, sem eixo de rotação fixo.',
      en: 'It rotates roughly every 13 days while orbiting Saturn roughly every 21 days, with no fixed spin axis.',
    },
    para: {
      pt: 'Nem o eixo nem o ritmo da rotação são fixos: os dois mudam enquanto ela orbita Saturno, a cada 21 dias, aproximadamente.',
      en: 'Neither its spin axis nor its spin rate is fixed: both change as it orbits Saturn, roughly every 21 days.',
    },
  },
];
