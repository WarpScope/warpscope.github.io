// O glossário em inglês: fica fora de en.ts para a página de apresentação
// carregar só estes verbetes, sem a tabela inteira do app.
import type { GLOSSARIO_PT } from './glossarioPt';

export const GLOSSARIO_EN: Record<keyof typeof GLOSSARIO_PT, string> = {
  // glossary: terms the ficha underlines and explains (titulo, texto and the spellings found in running text, separated by |)
  'glossario.albedo.titulo': 'Albedo',
  'glossario.albedo.texto':
    'How much of the incoming light a body sends back. 0 is coal, which swallows it all; 1 is a perfect mirror.',
  'glossario.albedo.formas': 'albedo',
  'glossario.ua.titulo': 'Astronomical unit (AU)',
  'glossario.ua.texto':
    'The average distance between Earth and the Sun: about 150 million km. It is the ruler used inside the Solar System.',
  'glossario.ua.formas': 'AU|astronomical unit|astronomical units',
  'glossario.magnitudeAparente.titulo': 'Apparent magnitude',
  'glossario.magnitudeAparente.texto':
    'How bright an object looks from Earth. The smaller the number, the brighter; negative numbers are the brightest things in the sky.',
  'glossario.magnitudeAparente.formas': 'apparent magnitude|apparent magnitudes',
  'glossario.magnitude.titulo': 'Magnitude',
  'glossario.magnitude.texto':
    'The brightness scale for objects in the sky. It runs backwards: the smaller the number, the brighter. Every 5 steps mean 100 times more light.',
  'glossario.magnitude.formas': 'magnitude|magnitudes',
  'glossario.perielio.titulo': 'Perihelion',
  'glossario.perielio.texto':
    'The point of the orbit where the body passes closest to the Sun. It is also where it moves fastest.',
  'glossario.perielio.formas': 'perihelion',
  'glossario.afelio.titulo': 'Aphelion',
  'glossario.afelio.texto':
    'The point of the orbit where the body is farthest from the Sun. It is also where it moves slowest.',
  'glossario.afelio.formas': 'aphelion',
  'glossario.excentricidade.titulo': 'Eccentricity',
  'glossario.excentricidade.texto':
    'How stretched an orbit is. 0 is a perfect circle; close to 1 is a very elongated ellipse, like a comet orbit.',
  'glossario.excentricidade.formas': 'eccentricity|eccentricities',
  'glossario.inclinacaoDoEixo.titulo': 'Axial tilt',
  'glossario.inclinacaoDoEixo.texto':
    'How far the spin axis of the body leans relative to its orbit. This is what creates the seasons.',
  'glossario.inclinacaoDoEixo.formas': 'axis tilt|axial tilt',
  'glossario.anoLuz.titulo': 'Light-year',
  'glossario.anoLuz.texto':
    'The distance light travels in one year: about 9.5 trillion km. It measures distance, not time.',
  'glossario.anoLuz.formas': 'light-year|light-years|light year|light years',
  'glossario.parsec.titulo': 'Parsec',
  'glossario.parsec.texto':
    'A distance unit used by astronomers: about 3.26 light-years. A kiloparsec is a thousand parsecs.',
  'glossario.parsec.formas': 'parsec|parsecs|kiloparsec|kiloparsecs',
  'glossario.luminosidade.titulo': 'Luminosity',
  'glossario.luminosidade.texto':
    'All the light a star gives off each second: its true power, no matter where you look from. Usually compared with the Sun (L☉).',
  'glossario.luminosidade.formas': 'luminosity|luminosities|L☉',
  'glossario.fotosfera.titulo': 'Photosphere',
  'glossario.fotosfera.texto':
    'The layer of the Sun (or another star) where light escapes into space. It is the “surface” we see.',
  'glossario.fotosfera.formas': 'photosphere|photospheres',
  'glossario.ventoSolar.titulo': 'Solar wind',
  'glossario.ventoSolar.texto':
    'A steady stream of charged particles the Sun blows in every direction, at hundreds of km per second.',
  'glossario.ventoSolar.formas': 'solar wind',
  'glossario.heliopausa.titulo': 'Heliopause',
  'glossario.heliopausa.texto':
    'The boundary where the wind from the Sun runs out of push and gives way to the gas between the stars. It is the edge of the bubble around the Sun.',
  'glossario.heliopausa.formas': 'heliopause',
  'glossario.tipoEspectral.titulo': 'Spectral type',
  'glossario.tipoEspectral.texto':
    'The class of a star by colour and temperature: O, B, A, F, G, K, M, from the hottest and bluest to the coolest and reddest. The Sun is a G.',
  'glossario.tipoEspectral.formas': 'spectral type|spectral types|spectral class',
  'glossario.supergigante.titulo': 'Supergiant',
  'glossario.supergigante.texto':
    'A huge, very luminous star, tens to hundreds of times the size of the Sun, near the end of its life.',
  'glossario.supergigante.formas': 'supergiant|supergiants',
  'glossario.anaBranca.titulo': 'White dwarf',
  'glossario.anaBranca.texto':
    'What is left of a star like the Sun after it dies: a hot core the size of Earth, slowly cooling down.',
  'glossario.anaBranca.formas': 'white dwarf|white dwarfs',
  'glossario.buracoNegro.titulo': 'Black hole',
  'glossario.buracoNegro.texto':
    'A region where gravity is so strong that nothing escapes, not even light.',
  'glossario.buracoNegro.formas': 'black hole|black holes',
  'glossario.supernova.titulo': 'Supernova',
  'glossario.supernova.texto':
    'The explosion that marks the death of a big star. For weeks it can rival the brightness of an entire galaxy.',
  'glossario.supernova.formas': 'supernova|supernovas|supernovae',
  'glossario.nebulosa.titulo': 'Nebula',
  'glossario.nebulosa.texto':
    'A cloud of gas and dust in space. Some are nurseries where stars are born; others are the remains of stars that died.',
  'glossario.nebulosa.formas': 'nebula|nebulae|nebulas',
  'glossario.aglomerado.titulo': 'Star cluster',
  'glossario.aglomerado.texto':
    'A group of stars born together, from the same cloud, and kept close by gravity.',
  'glossario.aglomerado.formas': 'star cluster|star clusters|cluster|clusters',
  'glossario.bojo.titulo': 'Bulge',
  'glossario.bojo.texto':
    'The rounded core, packed with old stars, at the centre of the galaxy, around which the disc turns.',
  'glossario.bojo.formas': 'bulge',
  'glossario.halo.titulo': 'Galactic halo',
  'glossario.halo.texto':
    'The huge, almost empty region that surrounds the galaxy, with scattered old stars and a lot of dark matter.',
  'glossario.halo.formas': 'galactic halo|halo of the galaxy|halo of the Milky Way',
  'glossario.paralaxe.titulo': 'Parallax',
  'glossario.paralaxe.texto':
    'The small apparent back-and-forth of a star in the sky as Earth goes around the Sun. The bigger it is, the closer the star. This is how distances to nearby stars are measured.',
  'glossario.paralaxe.formas': 'parallax|parallaxes',
  'glossario.velocidadeRadial.titulo': 'Radial velocity',
  'glossario.velocidadeRadial.texto':
    'How fast an object is moving towards us or away from us, measured by the shift in the colour of its light.',
  'glossario.velocidadeRadial.formas': 'radial velocity|radial velocities',
  'glossario.precessao.titulo': 'Precession',
  'glossario.precessao.texto':
    'The slow turning of the axis of a body, like the wobble of a spinning top. For Earth it takes about 26,000 years.',
  'glossario.precessao.formas': 'precession',
  'glossario.periodoOrbital.titulo': 'Orbital period',
  'glossario.periodoOrbital.texto':
    'The time a body takes to go once around another. For Earth it is one year.',
  'glossario.periodoOrbital.formas': 'orbital period|orbital periods',
  'glossario.rotacaoSincrona.titulo': 'Synchronous rotation',
  'glossario.rotacaoSincrona.texto':
    'When a body spins once in the same time it takes to go around, so it always shows the same face, like the Moon does to Earth.',
  'glossario.rotacaoSincrona.formas': 'synchronous rotation|tidally locked|tidal locking',
  'glossario.ressonancia.titulo': 'Orbital resonance',
  'glossario.ressonancia.texto':
    'When two bodies go around in times that fit together (two laps of one for each lap of the other, say), so the tugs between them repeat in the same place.',
  'glossario.ressonancia.formas':
    'orbital resonance|orbital resonances|resonance|resonances',
  'glossario.limiteDeRoche.titulo': 'Roche limit',
  'glossario.limiteDeRoche.texto':
    'The closest a moon can get to its planet without being torn apart by the gravity of the planet. Rings usually sit inside it.',
  'glossario.limiteDeRoche.formas': 'Roche limit',
  'glossario.retrogrado.titulo': 'Retrograde motion',
  'glossario.retrogrado.texto':
    'Spinning or orbiting the opposite way to most bodies in the system.',
  'glossario.retrogrado.formas': 'retrograde',
  'glossario.velocidadeDeEscape.titulo': 'Escape velocity',
  'glossario.velocidadeDeEscape.texto':
    'The minimum speed needed to leave a body without falling back. On Earth, about 11 km per second.',
  'glossario.velocidadeDeEscape.formas': 'escape velocity',
  'glossario.magnetosfera.titulo': 'Magnetosphere',
  'glossario.magnetosfera.texto':
    'The bubble around a planet where its magnetic field rules, steering away the particles of the solar wind.',
  'glossario.magnetosfera.formas': 'magnetosphere|magnetospheres',
  'glossario.criovulcanismo.titulo': 'Cryovolcanism',
  'glossario.criovulcanismo.texto':
    'Ice volcanism: instead of lava, the body erupts water, ammonia or methane, which freeze on the way out.',
  'glossario.criovulcanismo.formas': 'cryovolcanism|cryovolcano|cryovolcanoes',
  'glossario.regolito.titulo': 'Regolith',
  'glossario.regolito.texto':
    'The loose layer of dust and broken rock covering the surface of moons and asteroids, made by billions of years of impacts.',
  'glossario.regolito.formas': 'regolith',
  'glossario.ejecta.titulo': 'Ejecta',
  'glossario.ejecta.texto': 'The material thrown out when an impact digs a crater.',
  'glossario.ejecta.formas': 'ejecta',
  'glossario.planetaAnao.titulo': 'Dwarf planet',
  'glossario.planetaAnao.texto':
    'A body that orbits the Sun and is round under its own gravity, but has not cleared the neighbourhood of its orbit. Pluto and Ceres are examples.',
  'glossario.planetaAnao.formas': 'dwarf planet|dwarf planets',
  'glossario.cinturaoDeKuiper.titulo': 'Kuiper belt',
  'glossario.cinturaoDeKuiper.texto':
    'A ring of icy bodies beyond Neptune, where many comets come from. Pluto lives there.',
  'glossario.cinturaoDeKuiper.formas': 'Kuiper belt',
  'glossario.cinturaoDeAsteroides.titulo': 'Asteroid belt',
  'glossario.cinturaoDeAsteroides.texto':
    'The band between Mars and Jupiter where most asteroids orbit.',
  'glossario.cinturaoDeAsteroides.formas': 'asteroid belt|main belt',
  'glossario.transnetuniano.titulo': 'Trans-Neptunian object',
  'glossario.transnetuniano.texto': 'Any body that orbits the Sun farther out than Neptune.',
  'glossario.transnetuniano.formas':
    'trans-Neptunian object|trans-Neptunian objects|trans-Neptunian',
  'glossario.centauro.titulo': 'Centaur',
  'glossario.centauro.texto':
    'A small icy body orbiting between Jupiter and Neptune, part asteroid, part comet.',
  'glossario.centauro.formas': 'centaur|centaurs',
  'glossario.osculante.titulo': 'Osculating orbit',
  'glossario.osculante.texto':
    'The ellipse the body would follow if, right now, only the Sun were pulling on it. Since the planets pull too, it holds for one date and slowly changes.',
  'glossario.osculante.formas': 'osculating',
  'glossario.efemeride.titulo': 'Ephemeris',
  'glossario.efemeride.texto':
    'A computed table that says where an object is at each moment. It is what you use to point a telescope or a spacecraft.',
  'glossario.efemeride.formas': 'ephemeris|ephemerides',
  'glossario.extincao.titulo': 'Extinction',
  'glossario.extincao.texto':
    'How much the dust along the way dims and reddens the light of a star before it reaches us.',
  'glossario.extincao.formas': 'extinction',
  'glossario.poeiraInterestelar.titulo': 'Interstellar dust',
  'glossario.poeiraInterestelar.texto':
    'Tiny grains spread between the stars. Together they form the dark lanes that hide part of the Milky Way.',
  'glossario.poeiraInterestelar.formas': 'interstellar dust',
  'glossario.diaSideral.titulo': 'Sidereal day',
  'glossario.diaSideral.texto':
    'The time of one full spin of the body, measured against the stars rather than the Sun.',
  'glossario.diaSideral.formas': 'sidereal day|sidereal days',
  'glossario.elongacao.titulo': 'Elongation',
  'glossario.elongacao.texto':
    'The angle, seen from here, between the body and the Sun in the sky. The bigger it is, the farther from the glare of the Sun it appears.',
  'glossario.elongacao.formas': 'elongation',
  'glossario.achatamento.titulo': 'Flattening',
  'glossario.achatamento.texto':
    'How squashed a body is at the poles because of its spin. 0 is a perfect sphere.',
  'glossario.achatamento.formas': 'flattening',
  'glossario.desvioParaOVermelho.titulo': 'Redshift',
  'glossario.desvioParaOVermelho.texto':
    'The stretching of light, which turns redder, when the source moves away, when space itself stretches along the way, or when the light climbs out of very strong gravity.',
  'glossario.desvioParaOVermelho.formas': 'redshift',
  'glossario.zonaHabitavel.titulo': 'Habitable zone',
  'glossario.zonaHabitavel.texto':
    'The range of distances around a star where a planet could have liquid water on its surface.',
  'glossario.zonaHabitavel.formas': 'habitable zone',
  'glossario.temperaturaDeEquilibrio.titulo': 'Equilibrium temperature',
  'glossario.temperaturaDeEquilibrio.texto':
    'The temperature the planet would have just from the balance between the light it gets from the star and the heat it gives back, ignoring the atmosphere.',
  'glossario.temperaturaDeEquilibrio.formas': 'equilibrium temperature',
  'glossario.granulacao.titulo': 'Granulation',
  'glossario.granulacao.texto':
    'The grainy pattern on the surface of the Sun: tops of bubbles of hot gas that rise, cool and sink, each the size of a country.',
  'glossario.granulacao.formas': 'granulation',
  'glossario.kelvin.titulo': 'Kelvin (K)',
  'glossario.kelvin.texto':
    'A temperature scale that starts at absolute zero. To convert: degrees Celsius = kelvin − 273.',
  'glossario.kelvin.formas': 'kelvin',
  'glossario.sagitarioA.titulo': 'Sagittarius A*',
  'glossario.sagitarioA.texto':
    'The giant black hole at the centre of the Milky Way, with about 4 million times the mass of the Sun.',
  'glossario.sagitarioA.formas': 'Sagittarius A*|Sgr A*',
  'glossario.epoca.titulo': 'Epoch',
  'glossario.epoca.texto':
    'The reference date that a set of numbers or images refers to, such as those of an orbit. Far from it, the computed position slowly loses accuracy.',
  'glossario.epoca.formas': 'epoch|epochs',
  'glossario.limbo.titulo': 'Limb',
  'glossario.limbo.texto':
    'The edge of the disc of a body seen from afar. On the Sun, it is where prominences show in profile.',
  'glossario.limbo.formas': 'limb',
  'glossario.proeminencia.titulo': 'Prominence',
  'glossario.proeminencia.texto':
    'An arc of hot gas held by the magnetism of the Sun, rising above the surface. Some are many times bigger than Earth.',
  'glossario.proeminencia.formas': 'prominence|prominences',
  'glossario.manchaSolar.titulo': 'Sunspot',
  'glossario.manchaSolar.texto':
    'A cooler, darker patch on the surface of the Sun, where magnetism is so strong that it holds back the heat coming from inside.',
  'glossario.manchaSolar.formas': 'sunspot|sunspots',
  'glossario.coroa.titulo': 'Solar corona',
  'glossario.coroa.texto':
    'The outer atmosphere of the Sun, thin and hotter than a million degrees. It only shows to the naked eye during a total eclipse.',
  'glossario.coroa.formas': 'solar corona|corona',
  'glossario.plasma.titulo': 'Plasma',
  'glossario.plasma.texto':
    'Gas so hot that atoms lose electrons and start to follow magnetism. It is what the Sun and the stars are made of.',
  'glossario.plasma.formas': 'plasma',
  'glossario.celulaDeConveccao.titulo': 'Convection cell',
  'glossario.celulaDeConveccao.texto':
    'A bubble of hot gas that rises, cools at the surface and sinks again, like boiling water. It is what makes the granulation.',
  'glossario.celulaDeConveccao.formas': 'convection cell|convection cells',
  'glossario.cicloSolar.titulo': 'Solar cycle',
  'glossario.cicloSolar.texto':
    'The swing of about 11 years in which the Sun goes from quiet to full of spots and eruptions, and back.',
  'glossario.cicloSolar.formas': 'solar cycle|solar cycles',
  'glossario.diagramaDeBorboleta.titulo': 'Butterfly diagram',
  'glossario.diagramaDeBorboleta.texto':
    'The chart of where sunspots appear over the years. Since they start far from the equator and creep towards it, the drawing looks like butterfly wings.',
  'glossario.diagramaDeBorboleta.formas': 'butterfly diagram',
  'glossario.maser.titulo': 'Maser',
  'glossario.maser.texto':
    'A natural, very intense and narrow source of microwaves, in clouds where stars are born. Being such a sharp point, it is used to measure distances in the galaxy.',
  'glossario.maser.formas': 'maser|masers',
  'glossario.cefeida.titulo': 'Cepheid',
  'glossario.cefeida.texto':
    'A star that pulses at a steady rhythm. The slower the pulse, the more luminous it is, which makes it a ruler for distance.',
  'glossario.cefeida.formas': 'cepheid|cepheids',
  'glossario.nuvemMolecular.titulo': 'Molecular cloud',
  'glossario.nuvemMolecular.texto':
    'A cold, dense cloud of gas and dust, where stars are born.',
  'glossario.nuvemMolecular.formas': 'molecular cloud|molecular clouds',
  'glossario.regiaoHII.titulo': 'H II region',
  'glossario.regiaoHII.texto':
    'A cloud of hydrogen that glows because young, hot stars inside it strip the electrons from the gas.',
  'glossario.regiaoHII.formas': 'H II region|H II regions',
  'glossario.nuvensDeMagalhaes.titulo': 'Magellanic Clouds',
  'glossario.nuvensDeMagalhaes.texto':
    'Two small galaxies, neighbours of the Milky Way, visible to the naked eye in the southern sky.',
  'glossario.nuvensDeMagalhaes.formas': 'Magellanic Clouds',
  'glossario.estrelasS.titulo': 'S stars',
  'glossario.estrelasS.texto':
    'The stars that orbit very close to the black hole at the centre of the galaxy. Following their orbits is how the black hole was weighed.',
  'glossario.estrelasS.formas': 'S stars|S-stars|S-star',
  'glossario.terminador.titulo': 'Terminator',
  'glossario.terminador.texto':
    'The line between day and night on a planet or moon. It is where shadows are longest and the terrain stands out most.',
  'glossario.terminador.formas': 'terminator',
  'glossario.altimetria.titulo': 'Altimetry',
  'glossario.altimetria.texto':
    'The measurement of terrain height, point by point, made by spacecraft with laser or radar. It is what gives the true relief.',
  'glossario.altimetria.formas': 'altimetry',
  'glossario.esteiraDeAutogravidade.titulo': 'Self-gravity wake',
  'glossario.esteiraDeAutogravidade.texto':
    'Short-lived clumps of particles in the rings of Saturn, pulled together by their own gravity and stretched into tilted streaks by the tide of the planet.',
  'glossario.esteiraDeAutogravidade.formas': 'self-gravity wake|self-gravity wakes',
  'glossario.exoplaneta.titulo': 'Exoplanet',
  'glossario.exoplaneta.texto':
    'A planet that orbits a star other than the Sun.',
  'glossario.exoplaneta.formas': 'exoplanet|exoplanets',
  'glossario.escalaReal.titulo': '1:1 scale',
  'glossario.escalaReal.texto':
    'Everything at its true size and distance, with nothing enlarged to fit the screen.',
  'glossario.escalaReal.formas': '1:1 scale|true-scale|true scale',
  'glossario.anamorfica.titulo': 'Anamorphic lens',
  'glossario.anamorfica.texto':
    'A cinema lens that squeezes the image to fit more width. It is what gives films their horizontal streaks of light.',
  'glossario.anamorfica.formas': 'anamorphic',
  'glossario.shader.titulo': 'Shader',
  'glossario.shader.texto':
    'A small program that runs on the graphics card and works out the colour of each point on the screen.',
  'glossario.shader.formas': 'shader|shaders',
  'glossario.webgl.titulo': 'WebGL2 and WebGPU',
  'glossario.webgl.texto':
    'The two technologies that let the browser use the graphics card to draw in 3D. WebGPU is the newer one.',
  'glossario.webgl.formas': 'WebGL2|WebGPU',
};
