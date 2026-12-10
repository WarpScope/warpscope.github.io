// ============================================================
// THE en TABLE — the same keys as `pt.ts`, tipada contra ele.
//
// `Record<keyof typeof PT, string>` é a guarda: chave nova em `pt.ts`
// sem par aqui NÃO COMPILA. É o que substitui o "arquivo de tradução
// que envelhece calado" das bibliotecas de i18n.
//
// O QUE MUDA ALÉM DAS PALAVRAS, e por isso a tabela não é uma troca 1:1:
//  · a ORDEM da data por extenso (`tempo.data`: "January 1, 2026");
//  · o PLURAL das unidades — em pt-BR o plural começa em 2 ("1,5
//    ano-luz"), em inglês em qualquer coisa que não seja 1 exato
//    ("1.5 light-years"). Quem escolhe a chave é `lib/unidades.ts`;
//  · o separador DECIMAL (ponto) e o de MILHAR (vírgula), que não
//    passam por aqui: `lib/idioma.decimalDoIdioma` decide;
//  · a posição do "de/of" nos contadores ("Step 3 of 7").
//
// Os nomes próprios que a casa cita (Gaia DR3, HYG, APOGEE, ACES, AgX)
// não se traduzem: são catálogos e curvas, não palavras.
//
// A VARIANTE É AMERICANA (item 130/F4), e não é gosto: a prosa das
// fichas em `editorial.en` é o ORIGINAL do dono, escrito em americano, e
// a NASA — a fonte de quase toda atribuição desta casa — também. Duas
// variantes na mesma tela ("colour" no selo, "color" na ficha ao lado)
// leem como descuido. Então: color/center/catalog/license/disk, nunca
// colour/centre/catalogue/licence/disc. Vale aqui, nas legendas do filme
// (`three/cinematic/roteiros/*.json`) e no inglês do manifesto de
// texturas (`scripts/data/atlas/texturas-em-ingles.mjs`).
// ============================================================
import type { PT } from './pt';

export const EN: Record<keyof typeof PT, string> = {
  // ---- the app -----------------------------------------------------
  'app.titulo': 'WarpScope — A Journey through the Milky Way',
  'hud.nome': 'WarpScope',
  'app.descricao':
    'A cinematic journey through 18,543 stars of the HYG catalog and the whole Milky Way.',

  // ---- loading screen and veils ------------------------------------
  'hud.kicker': 'HYG · MILKY WAY · REAL TIME',
  'hud.etapaAnuncio': 'Stage {i} of {total} — {rotulo}',
  'hud.progressoCarregamento': 'Loading progress',
  'hud.carga.cruzeiro': 'Southern Cross',
  'hud.carga.escorpiao': 'Scorpius',
  'hud.carga.sagitario': 'Sagittarius',
  'hud.carga.voceEstaAqui': 'the Sun · you are here',
  'hud.carga.contador': '{n} of {total} stars',
  'hud.falhaEmVoo': 'FAILURE IN FLIGHT',
  'hud.falhaNoBoot': 'STARTUP FAILURE',
  'hud.falhaEmVooTitulo': 'The journey stopped',
  'hud.falhaNoBootTitulo': 'The journey could not begin',
  'hud.falhaEmVooNota': 'the scene stopped being drawn — reload to start again',
  'hud.falhaNoBootNota': 'the cartography stopped at stage {i}/{total} — {rotulo}',
  'hud.falhaMaisLeve': 'trying again restarts the journey with lighter images',
  'hud.tentarNovamente': 'Try again',
  'hud.falhaDetalhes': 'Technical details',
  'hud.fatalTick': 'The Journey stopped drawing: ',
  'hud.semWebgl2':
    'This browser only has WebGL 1, and the Journey needs WebGL 2 to draw the galaxy. Update the browser (or turn hardware acceleration on) and try again.',
  'hud.semWebgl':
    'This browser has no usable WebGL — the Journey needs it to draw the galaxy. Update the browser or turn hardware acceleration on and try again.',
  'hud.fatalContexto':
    'The graphics card gave up drawing the Journey — the browser took the 3D context away from this page.',
  'hud.abertura.explorar': 'Explore',
  'hud.abertura.assistir': 'Watch',
  'hud.abertura.linha1':
    'from the Sun to the supergiants of Orion, to the heart of the galaxy — and back',
  'hud.abertura.linha2':
    '328,749 cataloged stars · volumetric Milky Way rebuilt in real time',
  'hud.porta.explorarNota': 'you fly the camera, with no script and no clock',
  'hud.porta.voo': 'Free flight',
  'hud.porta.atlas': 'Explore the Atlas',
  'hud.porta.atlasNota': "today's sky: visit the planets and run the clock",
  'hud.duracaoCom': '{min} min {seg} s',
  'hud.duracaoMin': '{min} min',
  'hud.filme.galactico.titulo': 'Galactic journey',
  'hud.filme.galactico.nota': 'from the Sun to the galactic center — and back',
  'hud.filme.solar.titulo': 'Solar journey',
  'hud.filme.solar.nota': 'from the Sun to Saturn, until Earth is a dot',
  'hud.filme.estelar.titulo': 'Stellar journey',
  'hud.filme.estelar.nota': 'the life of a star, told by the Sun’s neighbors',
  'hud.fim.deVoltaACasa': 'back home',
  // EACH FILM'S END SCREEN (`Filme.encerramento`, `cinematic/filme.ts`): the
  // galactic one keeps its quotation in the closing script and only the
  // footnote is a key (below); the solar one says its own line and credit.
  // PROVISIONAL — the film's thesis line and the data provenance, until the
  // new script is final.
  'hud.fim.rodape':
    'named stars in real positions · Milky Way rebuilt from scientific data',
  'hud.fim.solar.linha': 'One fire. Each world does something different with it.',
  'hud.fim.solar.credito':
    'real positions for January 2026 · spacecraft maps, rebuilt',
  'hud.fim.estelar.linha': 'Every star is a place.',
  'hud.fim.estelar.credito': 'stars, clusters and nebula in their real places · surfaces from each star’s measurements',
  'hud.fim.reviver': 'Watch it again',
  'hud.fim.ficarAqui': 'Stay in this sky',
  'hud.progressoDaViagem': 'Journey progress',
  'hud.capituloDeTotal': '{n} of {total} — {texto}',
  'hud.capitulos': '{total} chapters',

  // ---- loading stages ----------------------------------------------
  'etapa.catalogs': 'receiving the catalogs…',
  'etapa.stars': 'waking 328,749 stars…',
  'etapa.dust': 'baking the disk dust…',
  'etapa.structure': 'fitting arms and warp…',
  'etapa.galaxy': 'seeding the galactic disk…',
  'etapa.layers': 'revealing the disk slices…',
  'etapa.shaders': 'compiling the shaders…',

  // ---- the control bar -----------------------------------------------
  // GLYPHS ARE GONE (Lote 4, item 2): `<Icone>` (SVG) draws next to plain
  // text now, the same swap Lote 2b already made for Search/Layers/Time.
  // Only the FILM's own buttons (`barra.reviver`, `barra.retomar`,
  // `barra.pausar`) keep glyph+text — out of this lote's scope.
  'barra.ajustes': 'Settings',
  'barra.ajustesAria': 'Rendering settings',
  'barra.reviver': '↻ Replay',
  'barra.entrarNoAtlas': 'Enter the Atlas',
  // FREE FLIGHT HAS A WAY BACK (item 2): a button beside ↻ Replay in the
  // free-flight bar, calling the SAME `entrarNoAtlas` as the opening
  // door and the pause-and-look "Enter the Atlas".
  'barra.atlas': 'Atlas',
  'barra.atlasAria': 'Back to the Atlas',
  // THE FILMS TO CHOOSE FROM ("More" and Atlas): the name comes from the
  // film itself (`hud.filme.*.titulo`); only what the button tells a
  // screen reader lives here.
  'barra.filmeAria': '{nome} — watch from the beginning',
  'barra.filmeTocandoAria': '{nome} — playing now',
  'barra.explorarAtlas': 'Free flight',
  'barra.explorarAria': 'Leave for free flight',
  // "RESUME", not "Back to the film" anymore (item 2, mockup §3.2: "↩
  // Resume"). The KEY stays — it names the DESTINATION, not the label. On
  // mobile the mode buttons (the films, free flight and this one) are
  // icon-only since 10-05 — the names clipped at 320 px inside the 44 px row
  // of item 6 —: the full name goes in the `aria-label` and the `title`, so
  // there is no SHORT key.
  'barra.voltarAoFilme': 'Resume',
  'barra.retomar': 'Resume',
  'barra.pausar': 'Pause',
  'barra.retomarAria': 'Resume the journey',
  'barra.pausarAria': 'Pause the journey',
  'barra.velocidadeAria': 'Playback speed',
  'barra.velocidadeDica': '← → skip chapters',
  'barra.verAGalaxia': 'Go to the galaxy',
  'barra.explorar': 'Free flight',
  // THE FILM'S "MORE" (E1) — the films, Layers, quality and Settings
  // collapse behind a single trigger, closed on every load; the label
  // stays short because the `aria-label` below already says what it opens.
  'barra.mais': 'More',
  'barra.maisFilmes': 'Films',
  'barra.maisFerramentas': 'Tools',
  'barra.filmeTocando': 'Now playing',
  'barra.qualidadeAria': 'Graphics quality',
  'barra.alcasAria': 'Atlas controls',
  'barra.reguaAria': 'Atlas tools',

  // ---- the brand and the context line (Lote 4, item 2) ----------------
  // "WarpScope": the name is the same in both languages (as `app.titulo` already is).
  'marca.nome': 'WarpScope',
  'marca.sobre': 'About the project (opens in a new tab)',
  'contexto.viaLactea': 'The Milky Way',
  'contexto.grupoLocal': 'Local Group',
  'contexto.sistemaSolar': 'Solar System',

  // ---- the settings panel ------------------------------------------
  'ajustes.titulo': 'Settings',
  'ajustes.grupo.interface': 'Interface',
  'ajustes.grupo.imagem': 'Image',
  'ajustes.grupo.desempenho': 'Performance',
  'ajustes.grupo.renderizacao': 'Rendering',
  'ajustes.grupo.terra': 'Earth',
  'ajustes.grupo.galaxia': 'Milky Way',
  'ajustes.grupo.sessao': 'Session',
  'ajustes.categorias': 'Settings categories',
  'ajustes.aria': 'Journey settings',
  'ajustes.fechar': 'Close settings',
  // the "?" button label on each row — the fine print left the flow and
  // became an on-demand tip (panel redesign, 05/09)
  'ajustes.ajuda': 'Help: {rotulo}',
  'ajustes.idioma': 'Language',
  'ajustes.idiomaNota': "Switches the app's language right now, with no reload.",
  'ajustes.tom': 'Tone curve',
  'ajustes.tomNota':
    'Decides what happens to everything above 1. It changes chroma and dynamic range — a choice, not a measurement.',
  'ajustes.tom.aces': 'the previous tone; fades the highlights',
  'ajustes.tom.agx': 'keeps chroma, darkens',
  'ajustes.tom.neutral': 'the default; keeps the bodies’ colour',
  'ajustes.tom.linear': 'no curve — clips, shows the raw frame',
  'ajustes.exposicao': 'Exposure',
  'ajustes.lente': 'Lens',
  'ajustes.lenteNota':
    'Cinema lens reflections when the camera looks at the Sun. Spherical: subtle round reflections. Anamorphic: the blue horizontal streak and oval reflections. Hollywood (default; in Performance quality the lens starts off): the movie flare, with golden rays, a rainbow halo and many reflections. None: the usual image. In the films, each scene uses the director\'s lens.',
  'ajustes.lente.nenhuma': 'None',
  'ajustes.lente.redonda': 'Spherical',
  'ajustes.lente.anamorfica': 'Anamorphic',
  'ajustes.lente.hollywood': 'Hollywood',
  'ajustes.forcaDaLente': 'Lens strength',
  'ajustes.sujeiraDaLente': 'Lens dirt',
  'ajustes.qualidade': 'Quality',
  'ajustes.qualidadeNota':
    'Switches live, with no reload. The heavy part — the galaxy population and the Sun — is rebuilt in the background and swapped in at once; until then the scene stays as it is. Auto lets the measurement choose — and nobody chooses for you without that click.',
  'ajustes.avancado': 'Advanced',
  // SHORT LABEL (polish 09/06): the row is now a single line with a
  // fixed control column — "Edge smoothing" didn't fit beside the "?".
  'ajustes.msaa': 'Anti-aliasing',
  'ajustes.msaaNota':
    'Smooths the edges of bodies and lines, and it costs frames. Switch here and compare with the frames/s just above — the change is immediate, with no reload. "From preset" hands the choice back to quality.',
  'ajustes.preset': 'Preset',
  'ajustes.msaaDesligada': 'Off',
  // SHORT LABEL (polish 09/06): "(raymarch)" was engine jargon, not
  // taste — it stays in the tooltip for whoever wants it.
  'ajustes.nebulosaControle': 'Nebula',
  'ajustes.nebulosaNota':
    'The gas of the Milky Way is drawn step by step, and it is the most expensive part of the frame. Fewer steps leave the cloud flatter and grainier; more steps make it smooth and cost frames.',
  'ajustes.nebulosa.baixa': 'Low',
  'ajustes.nebulosa.media': 'Medium',
  'ajustes.nebulosa.alta': 'High',
  'ajustes.escalaDeResolucao': 'Resolution scale',
  'ajustes.escalaDeResolucaoNota':
    'How many pixels the scene draws, as a fraction of your screen. 50% draws a quarter of the pixels — the strongest lever here, and the one that blurs edges the most. Text and controls keep their size.',
  'ajustes.gasControle': 'Volumetric gas',
  'ajustes.gasNota':
    'How the gas of the Milky Way is computed: original redoes everything every step; fine bakes most of it and keeps two fine details live; soft bakes everything and is the cheapest.',
  'ajustes.gas.antigo': 'Original',
  'ajustes.gas.fino': 'Fine',
  'ajustes.gas.macio': 'Soft',
  // THE EARTH (clouds round, 10/07) — next to the gas: compare live the
  // usual globe with the one that has depth in clouds and relief.
  'ajustes.terraControle': 'Earth',
  'ajustes.terraNota':
    'How the Earth globe is drawn: classic is the usual one; with depth gives the clouds a shadow on the ground, relief from the light and, in Cinema, the cloud map at 8k.',
  'ajustes.terra.classica': 'Classic',
  'ajustes.terra.profundidade': 'With depth',
  // THE EARTH'S RELIEF (item 232, owner's decision 10/08) — right below
  // the Earth: enhanced is a DECLARED mode, and the number comes from the
  // house factor.
  'ajustes.relevoControle': 'Earth relief',
  'ajustes.relevoNota':
    'Real draws the mountains at their measured heights. Enhanced multiplies the heights by {fator} so the relief shows from afar — a declared mode: the seal and the Earth\'s card say it is on. Only applies to the Earth with depth.',
  'ajustes.relevo.real': 'Real',
  'ajustes.relevo.realcado': 'Enhanced {fator}×',
  // THE EARTH TILES — right below the relief: only the Earth with depth
  // uses them, and the seal and the card say when they are in use.
  'ajustes.ladrilhosControle': 'Earth up close',
  'ajustes.ladrilhosNota':
    'On, the Earth up close fetches from the network, in pieces, the fine ground detail and the night lights (NASA imagery) and the relief in 3D (heights measured by NOAA); the daytime colour stays that of the usual map. Only applies to the Earth with depth — on classic nothing changes. Without a network, the usual map stays. The seal and the Earth\'s card say when it is in use.',
  'ajustes.ladrilhos.desligado': 'Off',
  'ajustes.ladrilhos.ligado': 'On',
  // THE EARTH'S AIR AND CLOUDS — right below the tiles, for the same
  // reason; on only in Cinema quality, and the seal says when they are in use.
  'ajustes.arControle': 'Earth\'s atmosphere',
  'ajustes.arNota':
    'Full draws the Earth\'s air from the Bruneton (2017) tables, with the scattering computed ahead of time; it is heavier on the graphics card. Only applies to the Earth with depth — on classic nothing changes. The seal says when it is in use.',
  'ajustes.ar.padrao': 'Standard',
  'ajustes.ar.completa': 'Full',
  'ajustes.nuvensControle': 'Earth\'s clouds',
  'ajustes.nuvensNota':
    'Volumetric gives the clouds thickness: light passes through the layer instead of hitting a thin shell. It is heavier on the graphics card. Only applies to the Earth with depth — on classic nothing changes. The seal says when it is in use.',
  'ajustes.nuvens.planas': 'Flat',
  'ajustes.nuvens.volume': 'Volumetric',
  // THE DUST NEAR HOME (owner's request, 09/27) — the sixth control,
  // next to the gas: compare live the current procedural model with
  // the Gaia-measured block, in three brightnesses.
  'ajustes.poeira': 'Dust near home',
  'ajustes.poeiraNota':
    "Soft, Medium and Strong: the Gaia-measured block (Edenhofer 2024) to 1.2 kpc, in three brightnesses; Today is the current invented gas, for comparison",
  'ajustes.poeira.hoje': 'Today',
  'ajustes.poeira.suave': 'Soft',
  'ajustes.poeira.media': 'Medium',
  'ajustes.poeira.forte': 'Strong',
  'ajustes.particulasControle': 'Galaxy particles',
  'ajustes.particulasNota':
    'How many of the loaded particles the scene draws, with total brightness compensated: fewer points, each stronger — same flux, different grain. Applies inside the galaxy; from outside, only when the galaxy is drawn with WebGL or Classic — with WebGPU the outside view does not change.',
  'ajustes.particulas.todas': 'All',
  'ajustes.particulas.metade': 'Half',
  'ajustes.particulas.quarto': '¼',
  'ajustes.galaxiaControle': 'Galaxy',
  'ajustes.galaxiaNota':
    'How the galaxy seen from outside is drawn. WebGPU: tens of millions of particles. WebGL: the same particles, fewer of them (the fallback without WebGPU). Classic: the old one, with painted layers. On Preset the app tries them in that order. The dotted underline marks the one drawing now, and the line below says why it is not the one chosen.',
  'ajustes.galaxia.webgpu': 'WebGPU',
  'ajustes.galaxiaQueda.subindo': 'Starting WebGPU… Meanwhile the galaxy is drawn with WebGL.',
  'ajustes.galaxiaQueda.atrasado':
    'The graphics card is busy and WebGPU has not answered yet. The galaxy stays on WebGL and switches by itself when it arrives.',
  'ajustes.galaxiaQueda.semWebgpu': 'This browser does not offer WebGPU. The galaxy is drawn with WebGL.',
  'ajustes.galaxiaQueda.ponte': 'This browser cannot join WebGPU to the rest of the scene. The galaxy is drawn with WebGL.',
  'ajustes.galaxiaQueda.perdido':
    'The graphics card shut WebGPU down (this tends to happen when it is busy). The galaxy switched to WebGL. Click WebGPU to try again.',
  'ajustes.galaxiaQueda.erro': 'WebGPU hit an error on the graphics card. The galaxy switched to WebGL. Click WebGPU to try again.',
  'ajustes.galaxiaQueda.outro': 'The chosen engine did not start. The button with the dotted underline is the one drawing.',
  'ajustes.galaxia.particulas': 'WebGL',
  'ajustes.galaxia.classica': 'Classic',
  'ajustes.lab.titulo': 'Galaxy lab',
  'ajustes.lab.grupo.webgpu': 'WebGPU engine · the galaxy seen from outside',
  'ajustes.lab.grupo.webgl': 'WebGL particles · inside the disc and on the way out',
  'ajustes.lab.bloqueio.classica': 'Off: the Classic galaxy is not made of particles.',
  'ajustes.lab.bloqueio.semWebgpu': 'Off: WebGL is drawing now. To use these, choose WebGPU under Galaxy.',
  'ajustes.lab.bloqueio.teto':
    'Most children and Children reach: off, because at this Point ceiling no children are left. Raise the ceiling to use them.',
  'ajustes.lab.aplicando': 'applying…',
  'ajustes.lab.voltar': 'Back to default',
  'ajustes.lab.todas': 'All',
  'ajustes.lab.milhoes': '{n} million',
  'ajustes.lab.filhas': 'Children per particle',
  'ajustes.lab.filhasNota':
    'Each particle becomes several fainter neighbours carrying the same total light: the galaxy looks smoother and fuller, and the frame gets heavier.',
  'ajustes.lab.borrifo': 'Point drawing',
  'ajustes.lab.borrifo.0': 'Tent',
  'ajustes.lab.borrifo.1': 'Spray',
  'ajustes.lab.borrifoNota':
    'Tent shares each point\'s light among neighbouring pixels: the picture stays calm while the camera moves. Spray drops each point on one random pixel: lighter and sharper when still, but the galaxy "boils" in motion.',
  'ajustes.lab.filtro': 'Grain filter',
  'ajustes.lab.filtro.1': 'On',
  'ajustes.lab.filtro.0': 'Off',
  'ajustes.lab.filtroNota':
    'A very light blur before the final colour: it halves the flicker in motion. Off, the galaxy is sharper and grainier.',
  'ajustes.lab.lod': 'Detail from afar',
  'ajustes.lab.lodNota':
    'How many particles per pixel are enough when the galaxy is far away. Fewer is lighter and grainier; "All" always draws every particle. With 2 draws the difference only shows from far away, mostly with "All".',
  'ajustes.lab.fatia': 'Dust refresh',
  'ajustes.lab.fatiaNota':
    'Every how many frames the dust shadow on each particle is recomputed. 1 is the most exact and the heaviest; 8 is light, but in a fast flight the shadow lags a little.',
  'ajustes.lab.sorteios': 'Galaxy draws',
  'ajustes.lab.sorteiosNota':
    'How many times the galaxy is drawn from the model, about 4 million particles each. More draws: more real particles and a finer picture, with more memory and a heavier frame. It takes a few seconds; the old galaxy stays on screen until the new one arrives.',
  'ajustes.lab.lodrho': 'Point density',
  'ajustes.lab.lodrhoNota':
    'How many points per pixel WebGL tries to put on screen. More is smoother and heavier. With each quality\'s point ceiling the ceiling decides: on Cinema the image does not change, on High and Performance it changes a little. With a higher Point ceiling it acts fully.',
  'ajustes.lab.lodk': 'Most children',
  'ajustes.lab.lodkNota':
    'Up to how many neighbours each particle can become when the camera gets close. 1 turns children off: loose points up close. It only shows with a higher Point ceiling (with each quality\'s own, children go first).',
  'ajustes.lab.lodmax': 'Point ceiling',
  'ajustes.lab.lodmaxNota':
    'The most points per frame, in millions. Above it the children go first and the grain grows. Higher is sharper and heavier.',
  'ajustes.lab.lodpiso': 'Point softness',
  'ajustes.lab.lodpisoNota':
    'How far each point spreads when the point ceiling bites. Higher makes the galaxy smoother and less sandy, and the frame heavier.',
  'ajustes.lab.lodesp': 'Children reach',
  'ajustes.lab.lodespNota':
    'How far from the parent particle the children land. Little: clumps of light; a lot: a smoother veil. It only shows when there are children, that is, with a higher Point ceiling.',
  'ajustes.texto': 'Text size · {degrau}',
  'ajustes.textoNota':
    'Applies to the whole HUD — captions, controls, seal and the star names. It does not touch the scene: inside the Atlas the framing backs off a little so the larger text does not cover the target.',
  'ajustes.rotulos3d': 'Beta · 3D labels',
  'ajustes.rotulos3dNota':
    'Body names become text inside the scene itself, with depth — the look of the sister project. Who shows up is still decided by the same rules as always, and the ring is still what the click targets. Works in the Atlas; experimental.',
  'ajustes.desligados': 'Off',
  'ajustes.ligados': 'On',
  'ajustes.convite': 'Walkthrough',
  'ajustes.conviteNota': 'The three free-flight gestures, pointed out on screen.',
  'ajustes.reverConvite': 'See the walkthrough again',
  'ajustes.copiado': 'Copied ✓',
  'ajustes.copiarLink': 'Copy a link to this moment',
  'ajustes.sobre': 'About WarpScope ↗',
  'ajustes.creditos': 'Credits',
  'ajustes.apoiar': '♥ Support',
  'ajustes.copiaFalhou': "Couldn't copy automatically. Copy the address:",

  // ---- the credits (`components/Creditos.tsx`) ----------------------
  'creditos.titulo': 'Credits',
  'creditos.fechar': 'Close credits',
  'creditos.autoria': 'An app by Felipe Ferreira and a crew of AI agents',
  'creditos.apoio.titulo': '♥ Support WarpScope',
  'creditos.apoio.texto':
    'Free, no ads, nothing locked. If the journey was worth it and you would like to chip in, write to Pipo Studio Labs and ask how. It unlocks nothing; it only helps the next update happen.',
  'creditos.apoio.assunto': 'Supporting WarpScope',
  'creditos.dados': 'Data',
  'creditos.fonte1.nome': 'NASA',
  'creditos.fonte1': 'Blue Marble, Black Marble & MODIS clouds (GIBS/VIIRS); Voyager, Galileo & Cassini missions',
  'creditos.fonte2.nome': 'NOAA',
  'creditos.fonte2': 'ETOPO 2022 global relief model',
  'creditos.fonte3.nome': 'ESA / Gaia / DPAC',
  'creditos.fonte3': 'Gaia DR3 astrometric catalog',
  'creditos.fonte4.nome': 'AT-HYG v4.0 and HYG v4.4',
  'creditos.fonte4': 'unified star catalog',
  'creditos.fonte5.nome': 'Rezaei Kh. et al. 2024',
  'creditos.fonte5': 'APOGEE 3D dust map',
  'creditos.fonte6.nome': 'Miville-Deschênes et al. 2017',
  'creditos.fonte6': 'CO molecular cloud catalog',
  'creditos.fonte7.nome': 'Reid et al. 2019 (BeSSeL)',
  'creditos.fonte7': 'maser parallaxes of the spiral arms',
  'creditos.fonte8.nome': 'Anderson et al. 2014 (WISE)',
  'creditos.fonte8': 'H II region catalog',
  'creditos.fonte9.nome': 'Edenhofer et al. 2024',
  'creditos.fonte9': '3D map of local dust (CC BY 4.0)',
  'creditos.fonte10.nome': 'Thomas, Joseph & Ansty 2018',
  'creditos.fonte10': 'shape models of Saturn’s moons (NASA PDS)',
  'creditos.fonte11.nome': 'Paul Schenk (LPI)',
  'creditos.fonte11': 'global mosaics of the icy moons',
  'creditos.fonte12.nome': 'Björn Jónsson',
  'creditos.fonte12': 'Saturn ring brightness model',
  'creditos.fonte13.nome': 'SILSO / SIDC',
  'creditos.fonte13': 'sunspot record and solar cycle',
  'creditos.letras': 'Type and icons',
  'creditos.letras.fontes.nome': 'Fraunces and Inter',
  'creditos.letras.fontes': 'typefaces (SIL Open Font License)',
  'creditos.letras.icones.nome': 'Lucide',
  'creditos.letras.icones': 'icons (ISC)',

  // ---- the layer drawer and the seal -------------------------------
  'atlas.camadasAria': 'Scene layers',
  'atlas.camadas': 'Layers',
  'atlas.camadasBotao': 'Layers',
  'atlas.fecharCamadas': 'Close layers',
  'atlas.camadasAtivas': 'active',
  'atlas.familiaConta': '{familia}: {ligadas} of {total} layers on',
  'atlas.seloAria': 'Honesty seal for this view',
  'atlas.eixoEscala': 'scale',
  'atlas.eixoBrilho': 'brightness',
  'atlas.escalaRealAria': '{estado}: what dominates the frame is at 1:1',
  'atlas.foraDeEscalaAria':
    "{estado}: the Sun's disk in this view is an actor. Click to frame the system at real scale",
  'atlas.escalaRealNota': 'the frame is at 1:1',
  'atlas.escalaDesvioNota': 'click: frame at real scale',
  'atlas.brilhoRealAria': '{estado}: {exposicao} Click to bring the assisted light back.',
  'atlas.brilhoSemAjuste': 'nothing was adjusted in this view.',
  'atlas.brilhoDesvioAria': '{estado}.{exposicao} Adjusted: {lista}.{volta}',
  'atlas.voltarAoReal': ' Click to go back to real brightness.',
  'atlas.voltarAAssistida': ' Click to bring the assisted light back.',
  'atlas.semAjuste': 'the house photometry, unadjusted',
  'atlas.cliqueAssistida': '{oQueSeVe} — click: bring the assisted light back',
  'atlas.cliqueReal': 'click: back to real — {oQueSeVe}',
  'atlas.endireitar': 'Level the horizon',
  'atlas.maquinaDoTempo': 'Time machine',
  'atlas.tempo': 'Time',
  'atlas.fecharTempo': 'Close the time machine',
  // THE ATLAS CLOCK (approved 20/11) — the readout, the speed panel and
  // the phone handle. The short date follows the house's English order
  // (month first, like `tempo.data`: "Nov 23, 2026").
  'relogio.aria': 'Atlas clock',
  'relogio.aoVivo': 'Live',
  'relogio.pausado': 'Paused',
  'relogio.avancando': 'Advancing',
  'relogio.recuando': 'Reversing',
  'relogio.retrato': 'Portrait',
  'relogio.carregando': 'Loading',
  'relogio.limite': 'Limit',
  'relogio.pausar': 'Pause time',
  'relogio.retomar': 'Resume from the paused instant',
  'relogio.ajustar': 'Adjust time',
  'relogio.velocidade': 'Speed',
  'relogio.porSegundo': 'of sky per real second',
  'relogio.reguaValor': '{taxa} of sky per real second',
  'relogio.utc': 'Coordinated Universal Time',
  'relogio.recuar': 'Reverse',
  'relogio.avancar': 'Advance',
  'relogio.presente': 'Back to the present',
  'relogio.retrato2026': '2026 portrait',
  'relogio.dataCurta': '{mes} {dia}, {ano}',
  'relogio.diaCurto': '{mes} {dia}',
  'relogio.alca': 'Time · {estado}',
  'relogio.alcaTitulo': 'Time · {estado} · {instante} UTC',

  // ---- the search palette ------------------------------------------
  'busca.titulo': 'Search',
  'busca.aria': 'Search for a target',
  'busca.botao': 'Search',
  'busca.botaoAria': 'Search for a star',
  'busca.botaoDica': 'search — press / (or Ctrl+K)',
  'busca.fechar': 'Close the search',
  'busca.lista': 'Targets found',
  'busca.campoCorposEEstrelas': 'Search a destination…',
  'busca.campoEstrelas': 'Search a star…',
  'busca.campoAria':
    'Name of a body in the system, or name, designation or catalog of the star',
  'busca.ajuda':
    'Type the name of a body in the system, or the name, designation (gamma vel) or catalog (hd 48915) of a star — {exemplos}. The catalog keeps one name per star, its own when it has one.',
  'busca.vazio': 'Nothing by that name. Try Earth, Sirius or Andromeda.',
  'busca.contagem': '{n} {palavra} · arrows choose · Enter {verbo}',
  'busca.contagemToque': '{n} {palavra}',
  'busca.resultado': 'result',
  'busca.resultados': 'results',
  'busca.verboEnquadra': 'frames it',
  'busca.verboAtlas': 'opens the atlas on it',
  'busca.verboVoa': 'flies there',
  'busca.exemploCorpo': 'earth',

  // ---- the destination cards of the empty search (Lote 6, §3.4) -----
  'busca.filtro.sistema': 'Solar System',
  'busca.filtro.estrelas': 'Stars',
  'busca.filtro.galaxia': 'Galaxy',
  'busca.filtrosAria': 'Destination category',
  'busca.destinosAria': 'Suggested destinations',
  'busca.limpar': 'Clear search',
  'busca.destino.earth': 'Where we start',
  'busca.destino.moon': 'Our nearest neighbour',
  'busca.destino.mars': 'The red planet, up close',
  'busca.destino.jupiter': 'The giant and its four moons',
  'busca.destino.saturn': 'The rings, up close',
  'busca.destino.pluto': 'The edge of the system',
  'busca.destino.voyager-1': 'The farthest human-made object',
  'busca.destino.halley': 'The most famous comet',
  'busca.destino.sirius': 'The brightest star in the sky',
  'busca.destino.betelgeuse': 'A supergiant in Orion',
  'busca.destino.rigil-kentaurus': 'The nearest star system',
  'busca.destino.trappist-1': 'Seven Earth-sized planets',
  'busca.destino.s2': 'The star that circles the black hole',
  // NO film promise (item 129/F5 still holds): the click here does the
  // SAME thing the "place" search entry already does — frames the
  // galactic centre in the Atlas, does not start the film.
  'busca.destino.sagittarius-a': 'The black hole at the centre of the galaxy',
  'busca.destino.via-lactea': 'The whole galaxy, from outside',
  'busca.destino.nosso-lugar': 'Where the Sun sits in the disc',
  'busca.destino.pleiades': 'The Seven Sisters, up close',
  'busca.destino.hyades': 'The open cluster nearest the Sun',
  'busca.destino.nebulosa-de-orion': 'A stellar nursery, lit from within',
  'busca.destino.ana-de-sagitario': 'A galaxy being swallowed by ours',
  'busca.destino.grande-nuvem-de-magalhaes': 'Our galaxy’s largest companion',
  'busca.destino.andromeda': 'The big spiral next door',

  // ---- the gesture walkthrough -------------------------------------
  'convite.olhar': 'drag to look around',
  'convite.voar': 'w a s d to fly · q e to rise and sink',
  'convite.visitar': 'click a name to visit the star',
  'convite.atlas.escolherMouse': 'click a name to choose it — double-click to travel there',
  'convite.atlas.escolherToque': 'tap a name to choose it — double-tap to travel there',
  'convite.atlas.gestosMouse': 'drag to orbit · the wheel zooms · shift + drag tilts the view',
  'convite.atlas.gestosToque': 'drag to orbit · pinch to zoom · two fingers up tilt the view',
  'convite.atlas.busca': "or open Search for ready-made trips, like Saturn's rings",
  'convite.conta': '{n} of {total}',
  'convite.pular': 'skip',
  'convite.continuar': 'next',
  'convite.entendi': 'got it',

  // ---- the object fact sheet ---------------------------------------
  'ficha.aria': 'Fact sheet: {nome}',
  'ficha.aba': 'Info',
  'ficha.abaSemAlvo': 'Fact sheet (choose an object)',
  'ficha.fechar': 'Close the fact sheet',
  'ficha.aproximar': 'Closer',
  'ficha.aproximarAria': 'Closer: frame {nome} up close',
  'ficha.sistema': 'System',
  'ficha.sistemaAria': 'Back to the solar system framing',
  'ficha.aneis': 'Rings',
  'ficha.aneisAria': "Rings: enter the layer of ice in {nome}'s rings",
  'ficha.relevoDaCor': '◐ Invented relief',
  'ficha.relevoDaCorAria':
    "Turn on relief invented from the colour of {nome}'s photo — there is no relief map",
  // The "?" in the header (redesign, the owner's request: "apply the same
  // pattern to the fact sheet") — ≤40 words, plus the
  // sentence on the seal in parts (16/10/2026).
  'ficha.ajuda':
    "Each seal says where the number comes from: measured is a number from the cited source; derived is calculated from measured ones; artistic is a declared illustration or invention. The '×Terra' beside a value compares it with Earth's own figure. When a seal comes in parts, each percentage is a share of the area.",
  // ---- the fact sheet on phone: compact/expanded (Lote 5, PLAN-UI.md §7)
  'ficha.detalhes': 'Details',
  'ficha.detalhesAria': 'View the full fact sheet',
  'ficha.recolher': 'Collapse',
  'ficha.recolherAria': 'Collapse to the summary sheet',
  'ficha.lerMais': 'Read more',
  'ficha.lerMenos': 'Read less',
  // ---- the empty fact sheet and the load failures (Lote 5, §7/§9) --
  'ficha.vazia': 'This place has no data sheet yet.',
  'ficha.erroDados':
    "This object's card didn't load. It is still in the sky, with its image and orbit.",
  'ficha.erroTextura':
    "This object's texture didn't load; it shows in its base colour. The data below still stands.",
  'ficha.tentarDeNovo': 'Try again',

  // ---- section titles and field labels -----------------------------
  'ficha.secao.agora': 'right now',
  'ficha.secao.fisico': 'physical',
  'ficha.secao.aneis': 'the rings',
  'ficha.secao.orbita': 'orbit',
  'ficha.secao.ceu': 'in the sky',
  'ficha.secao.contexto': 'context',
  'ficha.secao.curiosidades': 'trivia',
  'ficha.secao.imagem': 'the image',
  'ficha.secao.estrela': 'the star',
  'ficha.secao.lugar': 'the place',
  'ficha.secao.sonda': 'now',
  'ficha.secao.missao': 'the mission',
  'ficha.secao.cometa': 'now',
  'ficha.secao.orbitaDoCometa': 'the orbit',
  'ficha.secao.oCometa': 'the comet',
  'ficha.secao.sistemaPlanetario': 'the planetary system',
  'ficha.secao.exoplaneta': 'the planet',
  'ficha.secao.oQueSeVe': 'what you see here',
  // The reference follows an em dash, as in mockups m3/m13 ("Distance —
  // Sun"): no preposition, no article, so one label fits Sun, Earth and
  // Saturn in both languages. The old "to the {pai}" (Lote 5) was right
  // for the Sun and wrong for every planet ("to the Mars").
  'ficha.campo.distanciaDe': 'Distance — {pai}',
  'ficha.campo.velocidadeOrbital': 'orbital speed',
  'ficha.campo.iluminadoDaqui': 'lit from here',
  'ficha.campo.raio': 'radius (equator)',
  'ficha.campo.gravidade': 'gravity',
  'ficha.campo.escape': 'escape velocity',
  'ficha.campo.massa': 'mass',
  'ficha.anel.extensao': 'extent',
  'ficha.anel.extensaoValor':
    "≈ 280,000 km from edge to edge: the outer edge of the A ring lies 136,775 km from Saturn's centre, and the F ring 140,180 km",
  'ficha.anel.extensaoFonte': 'stellar and radio occultations (Voyager and Cassini)',
  'ficha.anel.espessura': 'thickness',
  'ficha.anel.espessuraValor': '≈ 10 m, from 5 to 30 m depending on the region',
  'ficha.anel.pedacos': 'particles',
  'ficha.anel.pedacosValor': 'from ~1 cm to ~10 m, of water ice',
  'ficha.anel.massaValor': '≈ {massa}, about {fracao} of the mass of Mimas',
  'ficha.anel.desenho': 'the drawing',
  'ficha.anel.desenhoValor':
    'transparency, colour and brightness along the radius follow the ring model created by Björn Jónsson from Voyager and Cassini images',
  'ficha.anel.desenhoFonte': 'Björn Jónsson, “A model of Saturn’s rings”',
  'ficha.campo.periodo': 'orbital period',
  'ficha.campo.afelioPerielio': 'aphelion · perihelion',
  'ficha.campo.excentricidade': 'eccentricity',
  'ficha.campo.diaSideral': 'sidereal day',
  'ficha.valor.faixa': '{min} to {max}',
  'ficha.valor.retrogrado': '{dia} (retrograde)',
  'ficha.campo.modeloEValidade': 'model and validity',
  'ficha.campo.elongacao': 'elongation from the Sun',
  'ficha.campo.discoIluminado': 'illuminated disk',
  'ficha.campo.oQueE': 'what it is',
  'ficha.campo.emUmaLinha': 'in one line',
  'ficha.campo.curiosidade': 'trivia',
  'ficha.campo.fato': 'fact',
  'ficha.campo.recorde': 'record',
  'ficha.campo.exploracao': 'exploration',
  'ficha.campo.fonte': 'source',
  'ficha.campo.licenca': 'license',
  'ficha.campo.atribuicao': 'attribution',
  'ficha.campo.fonteDoRelevo': 'relief source',
  'ficha.campo.relevo': 'relief',
  'ficha.campo.relevoRealcado': 'enhanced relief',
  // THE TILE SOURCES (Settings · Earth up close), read on their own pages:
  // the layers in the GIBS WMTSCapabilities, the acknowledgement in
  // nasa-gibs.github.io/gibs-api-docs and the ETOPO 2022 citation at NOAA NCEI
  'ficha.campo.ladrilhosDetalhe': 'ground detail',
  'ficha.ladrilhos.detalhe':
    'NASA Blue Marble Next Generation (GIBS layer “Blue Marble (MODIS)”), 500 m tiles — gives only the fine light and shade; the colour is that of the map above',
  'ficha.campo.ladrilhosNoite': 'night lights',
  'ficha.ladrilhos.noite': 'NASA Black Marble (VIIRS, Suomi NPP), 2016, 500 m tiles served by GIBS',
  'ficha.campo.ladrilhosRelevo': '3D relief',
  'ficha.ladrilhos.relevo':
    'NOAA NCEI, ETOPO 2022, 30″ grid — cite as: NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. DOI: 10.25921/fd45-gt74',
  'ficha.campo.ladrilhosNuvens': 'close-up clouds',
  'ficha.ladrilhos.nuvens':
    'NASA Blue Marble: Clouds (MODIS): NASA Goddard Space Flight Center image by Reto Stöckli; the 1 km detail is added to the usual cloud map',
  'ficha.ladrilhos.gibs':
    "We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).",
  'ficha.relevoRealcado':
    'heights are drawn {fator}× taller than measured — on sunlit slopes and in the mountains\' shadows; the sea stays flat. The map described below is still the measured one, with no exaggeration: the enhancement is in the drawing only, and turns off in Settings.',
  'ficha.campo.forma': 'shape',
  'ficha.campo.cor': 'color',
  'ficha.campo.brilho': 'brightness',
  'ficha.forma.elipsoide': 'ellipsoid of the measured axes',
  'ficha.forma.elipsoideComAltura':
    'ellipsoid of the measured axes, deformed by the relief height map',
  'ficha.relevo.naoSeAplica': 'does not apply: what you see is atmosphere',
  'ficha.relevo.liso':
    'no relief map: the sphere is smooth, and the shading you see is in the image itself',
  'ficha.relevo.semMapa': 'no relief map: what you see is the code-made mesh, not a measurement',
  'ficha.relevo.semDefeito': 'measured relief map; the workbench found no flaw',
  'ficha.cor.foto': 'true-color photo, measured mean — {fonte}',
  'ficha.cor.tinta': "the photo's pattern in gray, tinted with the measured color — {fonte}",
  'ficha.cor.esculpido': 'regolith-family color, no map — {fonte}',
  'ficha.cor.foraDaRegua':
    "the photos' color, not leveled: the composite Earth (surface, clouds, sea) stays outside the ruler that levels the other bodies",
  'ficha.brilho.medido': 'measured albedo p0 = {p0}{ressalvas} — {fonte}',
  'ficha.brilho.picoPorModelo':
    'albedo p0 = {p0}, with the opposition surge removed by a model{ressalvas} — {fonte}',
  'ficha.brilho.estimado': 'albedo p0 = {p0}, estimated from the measurements{ressalvas} — {fonte}',
  'ficha.brilho.mediaEstimada': '; the regolith family reaches it through an estimated mean',
  'ficha.brilho.gama': '; map contrast ×{gama} so it does not blow out',
  'ficha.brilho.foraDaRegua':
    'no target albedo: the composite Earth (surface, clouds, sea) stays outside the ruler that levels the other bodies',
  'ficha.campo.designacao': 'designation',
  'ficha.campo.distancia': 'distance',
  'ficha.campo.magnitude': 'apparent magnitude',
  'ficha.campo.tipoEspectral': 'spectral type',
  'ficha.campo.corBV': 'B−V color',
  'ficha.campo.temperatura': 'temperature',
  'ficha.campo.catalogos': 'catalogs',
  'ficha.lugar.doSolAoCentro': 'Sun to centre',
  'ficha.lugar.tamanho': 'size',
  'ficha.lugar.idade': 'age',
  'ficha.lugar.membros': 'stars',
  'ficha.lugar.orbita': 'galactic orbit',
  'ficha.lugar.nucleo': 'core',
  'ficha.lugar.noCatalogo': 'in the app’s catalogue',
  'ficha.lugar.naCena': 'what you see here',
  'ficha.lugar.massa': 'mass',
  'ficha.lugar.horizonte': 'event horizon',
  'ficha.lugar.sombra': 'shadow',
  'ficha.lugar.anelEht': 'what the EHT saw',
  'ficha.lugar.estrelaS2': 'the star S2',
  'ficha.lugar.luz': 'the light we see left it',
  'ficha.lugar.periodo': 'one orbit',
  'ficha.lugar.periastro': 'closest to the hole',
  'ficha.lugar.velocidade': 'speed',
  'ficha.lugar.desvioParaOVermelho': 'redshift',
  'ficha.lugar.precessao': 'precession',
  'ficha.lugar.estrela': 'the star',
  'ficha.sonda.doSol': 'distance from the Sun',
  'ficha.sonda.luz': 'light takes, from here to Earth',
  'ficha.sonda.velocidade': 'speed relative to the Sun',
  'ficha.sonda.lancamento': 'launch',
  'ficha.sonda.sobrevoo': '{corpo} flyby',
  'ficha.sonda.heliopausa': 'crossed the heliopause',
  'ficha.sonda.estado': 'status on {data}',
  'ficha.sonda.trajetoria': 'the trajectory',
  'ficha.sonda.foraDaJanela': 'on this date the spacecraft had not been launched yet',
  'ficha.sonda.depoisDaJanela': 'the app’s table runs until 2040',
  'ficha.sonda.naCena': 'what you see here',
  'ficha.sonda.naCena.valor': 'an instrument-sized marker, not the spacecraft — it is a few metres across',
  'ficha.cometa.doSol': 'distance from the Sun',
  'ficha.cometa.daTerra': 'distance from Earth',
  'ficha.cometa.velocidade': 'speed relative to the Sun',
  'ficha.cometa.atividade': 'activity',
  'ficha.cometa.ativo': 'active: the ice sublimates, and the coma and tails are lit',
  'ficha.cometa.inativo': 'inactive: too far from the Sun for water ice to sublimate',
  'ficha.cometa.naCena': 'what you see here',
  'ficha.cometa.naCena.valor':
    'the position is measured (JPL elements); the coma and tails are physics computed here, particle by particle — dust pushed by sunlight, ions carried by the solar wind, gas breaking apart —, with boosted brightness; up close, the light adapts to distance (like an eye), the coma near the nucleus is the same law summed along the line of sight, and the nucleus relief is illustrative (size and albedo are measured); from afar, the nucleus is a marker',
  'ficha.cometa.naCena.inativo':
    'the position is measured (JPL elements); too far from the Sun, it is dark: no coma and no tails, only the nucleus — up close, the nucleus relief is illustrative (size and albedo are measured); from afar, the nucleus is a marker',
  'ficha.cometa.ultimo': 'last perihelion',
  'ficha.cometa.proximo': 'next perihelion',
  'ficha.cometa.perielio': 'perihelion distance',
  'ficha.cometa.periodo': 'period',
  'ficha.cometa.semVolta': 'never returns: the orbit is a hyperbola (e = {e})',
  'ficha.cometa.excentricidade': 'eccentricity',
  'ficha.cometa.limite': 'how far it holds',
  'ficha.cometa.limite.valor':
    'osculating conic of {data}: far from that date, Jupiter and the nucleus’s own jets change the orbit — measured against Horizons on 12 Nov 2026, the error is 0.001 to 0.01 AU',
  'ficha.cometa.designacao': 'designation',
  'ficha.cometa.nucleo': 'nucleus',
  'ficha.cometa.descoberta': 'discovery',
  'ficha.cometa.brilho': 'brightness (M1, K1)',
  'ficha.cometa.fama': 'why it is famous',
  'ficha.fonte.elementos': 'computed from JPL Horizons elements',
  'ficha.fonte.modeloDeAtividade': 'water sublimation, Marsden et al. (1973)',
  'ficha.fonte.modeloDasCaudas': 'Finson & Probstein (1968); Haser (1957); the app’s brightness gain',
  'ficha.fonte.horizons': 'JPL Horizons, retrieved on {data}',
  'ficha.fonte.arquivoDeExoplanetas': 'NASA Exoplanet Archive, retrieved on {data}',
  'ficha.exo.zonaPresa': 'the formula only holds for stars from {a} to {b} K; for this star, the zone drawn is an extrapolation',
  'ficha.exo.metodo.transito': 'transit',
  'ficha.exo.metodo.velocidadeRadial': 'radial velocity',
  'ficha.exo.metodo.imagem': 'direct imaging',
  'ficha.exo.planetas': 'known planets',
  'ficha.exo.nenhum': 'none confirmed',
  'ficha.exo.comoAchados': 'how they were found',
  'ficha.exo.zonaHabitavel': 'habitable zone',
  'ficha.exo.historia': 'the story',
  'ficha.exo.sistemaNaCena':
    'the measured orbits, in AU and true to scale; the habitable zone (the green ring) computed from the star’s light; what the planets look like is not known',
  'ficha.exo.distancia': 'distance from its star',
  'ficha.exo.comoMercurio': '{ua} · {k}× Mercury’s from the Sun',
  'ficha.exo.comoTerra': '{ua} · {k}× Earth’s from the Sun',
  'ficha.exo.tamanho': 'size (radius)',
  'ficha.exo.massa': 'mass',
  'ficha.exo.terras': '{v} × Earth',
  'ficha.exo.jupiteres': '{v} × Jupiter ({terras} Earths)',
  'ficha.exo.massaMinima': 'at least {v} (only M·sin i is measured)',
  'ficha.exo.temperatura': 'equilibrium temperature',
  'ficha.exo.fonte.equilibrio': 'from the star’s light and the distance, with no atmosphere and an assumed albedo (NASA Exoplanet Archive)',
  'ficha.exo.zona.dentro': 'inside',
  'ficha.exo.zona.dentroDaBorda': 'outside: closer to the star than the inner edge',
  'ficha.exo.zona.alemDaBorda': 'outside: beyond the outer edge',
  'ficha.exo.descoberta': 'discovery',
  'ficha.exo.situacao': 'status',
  'ficha.exo.confirmado': 'confirmed',
  'ficha.exo.contestado': 'controversial: the archive flags the planet as disputed',
  'ficha.exo.orbita': 'the orbit',
  'ficha.exo.orbita.valor': 'measured: period, distance and eccentricity, true to scale',
  'ficha.exo.orientacao': 'orientation in space',
  'ficha.exo.orientacao.valor': 'inclination {i}; node {nodo}',
  'ficha.exo.medida': '{v}, measured',
  'ficha.exo.convencional': '{v}, convention (not measured)',
  'ficha.exo.fonte.convencao': 'the app’s convention, for lack of a measurement',
  'ficha.exo.fase': 'position on the orbit',
  'ficha.exo.fase.transito': 'real: from the transit of {data}',
  'ficha.exo.fase.conjuncao': 'real: from the conjunction of {data}, by radial velocity',
  'ficha.exo.fase.arbitraria': 'arbitrary: no published conjunction time',
  'ficha.exo.zona.naCena': 'the green ring, computed from the star’s luminosity and temperature',
  'ficha.exo.aparencia': 'appearance',
  'ficha.exo.aparencia.medida':
    'measured colour: deep blue (albedo 0.40 in blue, under 0.12 in green); red was not measured',
  'ficha.exo.classe': 'class',
  'ficha.exo.classe.lava': 'lava world',
  'ficha.exo.classe.rochosoQuente': 'hot rocky planet',
  'ficha.exo.classe.rochosoTemperado': 'temperate rocky planet',
  'ficha.exo.classe.gelado': 'icy world',
  'ficha.exo.classe.subnetuno': 'sub-Neptune',
  'ficha.exo.classe.giganteQuente': 'hot gas giant',
  'ficha.exo.classe.giganteFrio': 'gas giant',
  'ficha.exo.nuvens.1': 'ammonia clouds',
  'ficha.exo.nuvens.2': 'water clouds',
  'ficha.exo.nuvens.3': 'cloudless, scattering blue',
  'ficha.exo.nuvens.4': 'alkali metals, almost cloudless',
  'ficha.exo.nuvens.5': 'silicate clouds',
  'ficha.exo.travado': 'tidally locked: the same side always faces the star',
  'ficha.exo.fonte.classe': 'decided by radius, mass, density and temperature: {fontes}',
  'ficha.exo.fonte.equilibrioCalculada':
    'computed here, because the archive does not list it: Teff·√(R⋆/2a), from the star’s temperature and radius and the distance, with no atmosphere and zero albedo',
  'ficha.exo.giro': 'spin',
  'ficha.exo.giro.medido': 'one turn every {h} h, from the broadening of the spectral lines',
  'ficha.exo.giro.terra': 'assumed: one turn every {h} h, Earth’s day',
  'ficha.exo.giro.netuno': 'assumed: one turn every {h} h, Neptune’s day',
  'ficha.exo.giro.jupiter': 'assumed: one turn every {h} h, Jupiter’s day',
  'ficha.exo.fonte.giro': 'this planet’s spin has not been measured; the scene uses that of a similar Solar System planet',
  'ficha.exo.superficie': 'surface',
  'ficha.exo.superficie.rochoso':
    'imagined from the class: oxidised-rock highlands, old lava plains, craters and ice where airless ground would stay below thawing; brightness raised for the visit',
  'ficha.exo.superficie.quente':
    'imagined from the class: bare, dark basalt with old lava plains and craters, no ice (inside the habitable zone’s edge water is lost); brightness raised for the visit',
  'ficha.exo.superficie.gelado':
    'imagined from the class: bright, smooth ice scored by fractures like Europa’s, few craters and frost at the poles; brightness raised for the visit',
  'ficha.exo.superficie.lava':
    'imagined from the class: dark crust cracked by lava fissures where the ground would pass the melting of rock; each fissure’s colour is its temperature’s by Planck’s law, and the brightness is compressed for the visit',
  'ficha.exo.superficie.gas':
    'imagined from the class: bands, streaks and storms in the colours of the cloud class; brightness raised for the visit',
  'ficha.exo.superficie.gasMedida': 'imagined: bands, streaks and storms; only the colour is measured',
  'ficha.exo.fonte.imaginada':
    'the app’s drawing from the class; no telescope has resolved the disk. The light is the star’s, with the eye half adapted to its colour',
  'ficha.fonte.daTrajetoria': 'computed from the Horizons trajectory',
  'ficha.fonte.reguaDeEscala': 'the app’s scale rule',
  'ficha.secao.companheira': '{nome} (white dwarf)',
  'ficha.secao.companheiraDoPar': '{nome} (the other star of the pair)',
  'ficha.campo.raioSolar': 'radius',
  'ficha.campo.luminosidade': 'luminosity',
  'ficha.campo.rotacao': 'rotation',
  'ficha.campo.idade': 'age',
  'ficha.campo.achatamento': 'flattening',
  'ficha.campo.raioPolar': 'polar radius',
  'ficha.campo.raioEquatorial': 'equatorial radius',
  'ficha.campo.temperaturaPolo': 'temperature at the pole',
  'ficha.campo.temperaturaEquador': 'temperature at the equator',
  'ficha.campo.inclinacaoDoEixo': 'axis tilt',
  'ficha.campo.bordaDifusa': 'edge',
  'ficha.campo.separacaoMedia': 'mean separation',
  'ficha.campo.corEBrilho': 'color and brightness',
  'ficha.campo.tamanhoNaImagem': 'size',
  'ficha.campo.desenhoDaSuperficie': 'surface pattern',
  'ficha.estrela.raioEmKm': '{rsol} R☉ ≈ {km} km',
  'ficha.estrela.massaEmMsol': '{v} M☉',
  'ficha.estrela.luminosidadeEmLsol': '{v} L☉',
  'ficha.estrela.idadeEmGa': '{v} billion years',
  'ficha.estrela.vistaPeloPolo': '{graus}°: seen almost pole-on',
  'ficha.estrela.vistaPeloEquador': '{graus}°: seen almost equator-on',
  'ficha.estrela.inclinacaoEntreEixoESol': '{graus}° between the axis and the line to the Sun',
  'ficha.estrela.achatamentoEmPct': '{v} %',
  'ficha.estrela.achatamentoPeloMenos': 'at least {v} % (tilt not measured)',
  'ficha.estrela.giroPreso': ' — spin capped at 96 % of critical',
  'ficha.estrela.bordaDifusa': 'diffuse out to {raios} radii',
  'ficha.estrela.doTamanhoDaTerra': '≈ {km} km, Earth-sized',
  'ficha.estrela.separacaoEmUa': '{ua} au',
  'ficha.estrela.corPelaTemperatura': 'from the temperature (blackbody)',
  'ficha.estrela.corDeFiltroColorizado': 'colorized narrowband filter, like the Sun\'s, shifted by temperature',
  'ficha.estrela.tamanhoPeloRaio': 'the radius in this card',
  'ficha.campo.veu': 'veil of light',
  'ficha.campo.granulacao': 'granulation',
  'ficha.campo.vento': 'wind',
  'ficha.campo.formaDoDisco': 'disk thickness',
  'ficha.campo.discoDeGas': 'gas disk',
  'ficha.campo.regiaoDaLinha': 'Hα line region',
  'ficha.campo.brilhoDoGas': 'gas brightness',
  'ficha.campo.gasEmVolta': 'surrounding gas',
  'ficha.campo.nuvemEmVolta': 'dust cloud',
  'ficha.campo.brilhoDaNuvem': 'cloud brightness',
  'ficha.campo.hidrogenioEmVolta': 'surrounding hydrogen',
  'ficha.campo.grandeEscurecimento': 'Great Dimming',
  'ficha.campo.manchaFria': 'cool patch (model)',
  'ficha.campo.escurecimentoNoDesenho': 'dimming',
  'ficha.estrela.grandeEscurecimento':
    'the visible brightness, usually between {claro} and {fraco}, fell to {mag} ± {erro} mag between {de} and {ate}; in the visible images the dark side peaked over {razao}× fainter than the opposite side; the diameter did not change',
  'ficha.estrela.manchaFria':
    'the paper\'s cool-patch fit, with the photosphere at {t0} K: {epocas} (±50 K); a dust cloud in front of the star fits the images equally well, and the paper does not choose — it proposes that the cooling let the dust form; the model\'s circle (radius 0 to 10 mas, in the south-western quadrant) covers at most ~22% of a 42 mas disk and cannot reach the 62, 79 and 43% the text itself gives: the app follows the images',
  'ficha.estrela.epocaDaManchaFria': '{data}, {pct}% of the apparent disk at {k} K',
  'ficha.estrela.dataDaEpoca': '{a}-{m}-{d}',
  'ficha.estrela.escurecimentoNoDesenho':
    'by the app\'s clock, from {de} to {ate}: the drawing is the paper\'s dusty veil, in front of the dark side {lados} (on the sky, north through east), turning with the star between the dates; the veil lets through {veu} of the light, derived from the measured ratio (the dark side\'s peak more than {razao}× below the opposite one in Dec 2019 and Jan 2020, in all filters; in March, with no measured ratio, the same); in the drawing, in linear light, the dark side\'s peak is {desenho} below; underneath the star is the same, the cells and the hot cell included; the model\'s cool patch is left out of the drawing (in the continuum, Planck\'s law and the Forja\'s TiO would give {escuros}; through the narrow-band instrument it flattened the cells); derived: the direction of the dark side (the paper gives the hemisphere and the quadrant), where the edge crosses the disk at each epoch (read from the images), the ends of the window; the point of light in the sky does not dim (it comes from the catalogue)',
  'ficha.estrela.ladoEscuroNaEpoca': 'at {graus}° on {data}',
  'ficha.estrela.escuroNaTemperatura': '{x}× darker at {k}/{t0} K',
  'ficha.campo.bordaDaRegiaoFria': 'veil\'s edge',
  'ficha.estrela.picoNoDesenho': '{x}× ({data})',
  'ficha.estrela.bordaDaRegiaoFria':
    'wide (~{largura} radius), soft and irregular on a large scale, like the edge of a cloud — the dust knows nothing of the cells: a choice, the images do not resolve the edge',
  'ficha.campo.lugarDaManchaQuente': 'hot spot\'s place',
  'ficha.estrela.lugarDaManchaQuente': '{graus}° from north through east, {r} radius from the disk centre, on {data}',
  'ficha.estrela.lugarDaManchaQuenteCompativel':
    '{graus}° from north through east, {r} radius from the disk centre, on {data}: compatible with the 2019–2020 images (the peak in the northern hemisphere), not measured — the spot measured in 2005 does not last that long; the star turns with it',
  'ficha.campo.manchaQuente': 'hot spot',
  'ficha.campo.manchaNoVisivel': 'hot spot in visible light',
  'ficha.estrela.nuvemEmVolta':
    'the largest plume leaves at {pa}° on the sky (north through east) and reaches at least {raios} radii; faint extensions at {extensoes}; an incomplete dust shell at {de}–{ate} radii, strongest at {paCasca}°',
  'ficha.estrela.brilhoDaNuvem':
    'seen from Earth, along the largest plume: {pontos} of the disk center; the innermost is a ceiling (the instrument\'s own wing is in it), and the outer ones are near infrared; it is not drawn: at this brightness it does not show on screen',
  'ficha.estrela.eNuvem': ' and ',
  'ficha.estrela.pontoDaNuvem': '{pct}% at {raios} radii',
  'ficha.estrela.manchaQuente': '{x}× the mean brightness of the disc, at {lambda} µm',
  'ficha.estrela.manchaQuenteTeto':
    'at most ~{pct}% above the mean brightness of the disc, at {lambda} µm: an upper limit, since part of it may be an artefact of the image reconstruction',
  'ficha.estrela.manchaQuenteDeBetelgeuse':
    'not measured: Betelgeuse’s, {x}× the mean brightness at {lambda} µm, carried to this star’s temperature',
  'ficha.estrela.manchaNoVisivel': '~{x}× the mean brightness in visible light, ~{kelvin} K hotter (the same heat, by Planck’s law)',
  'ficha.estrela.hidrogenioEmVolta': 'Hα is seen out to {max} radii, nearly all within {ate}, strongest near {pico}',
  'ficha.estrela.vento': 'loses {mdot} solar masses per year, in a wind of ~{v} km/s',
  'ficha.estrela.discoDeGas':
    'fades outward with no edge: 1% of the peak at ~{um} equatorial radii and 2% at ~{dois}; measured from 2013 to the end of {ate}, and today\'s state has not been measured',
  'ficha.estrela.formaDoDisco':
    'half-opening of ~{graus}° at the base, flaring outward; the density falls with distance to the power {n}, that of a steady viscous disk',
  'ficha.estrela.ventoDoModelo':
    'loses {mdot} solar masses per year (measured); the speed, ~{v} km/s, is that of the fitted model, not a direct measurement',
  'ficha.estrela.regiaoDaLinha': 'the hydrogen glows out to ~{raios} stellar radii',
  'ficha.estrela.regiaoDaLinhaDeRigel': 'out to ~{raios} stellar radii, the size measured in Rigel',
  'ficha.estrela.brilhoDoGas': 'the wind\'s emission measure, (Ṁ/v∞)²/R³, is {x} times Rigel\'s',
  'ficha.estrela.gasEmVolta':
    'shown as through a narrow hydrogen filter (Hα), which brings it out, with an instrument\'s 1% floor; the brightness, the halo\'s shape and the color brought onto the screen are a choice',
  'ficha.campo.pontoMaisQuente': 'hottest point',
  'ficha.estrela.veu':
    'more radiant than the Sun: the disk is shown at a lower exposure and the leftover light becomes a veil around it, as in a camera — the veil\'s strength and reach are a choice',
  'ficha.estrela.veuDaQuente':
    'the disk is shown at the exposure that leaves its hottest point just below white, like an instrument that scales to the peak; the leftover light becomes a veil around it, longer and bluish, as in a camera — the peak level and the veil\'s strength, reach and blue are a choice',
  'ficha.estrela.granulacaoExtrapolada':
    'the real one has ~{real} % contrast, invisible; drawn at the {piso} % floor so the surface does not come out smooth',
  'ficha.estrela.pontaDoPico':
    'the hottest part of the disk burns out to white, as on a camera sensor — how much is a choice',
  'ficha.estrela.superficieLisa':
    'smooth: too hot for visible granulation — the surface does not boil like the Sun\'s',
  'ficha.estrela.desenhoInventado':
    'granules, cells, spots and flares: the cell size follows the law in the data ({lei}), but the exact pattern is invented',
  'ficha.fonte.daEfemeride': 'from the ephemeris',
  'ficha.fonte.daCamera': "from the camera's point of view",
  'ficha.fonte.deGmEDoRaio': 'from GM and the radius',
  'ficha.fonte.deGm': 'from GM (gm_de440) and G',
  'ficha.fonte.dosElementos': 'from the house orbital elements',
  'ficha.fonte.minEMax': 'min and max of the orbit',
  'ficha.fonte.rotacaoIau': 'from the IAU rotation model',
  'ficha.fonte.geometrico': 'geometric, center to center',
  'ficha.fonte.editorial': 'editorial text, no source cited',
  'ficha.fonte.bancada': 'texture workbench',
  'ficha.fonte.modoDeclarado': 'declared mode, in Settings',
  'ficha.fonte.larguraPx': '{px} px wide',
  // one part of the image's mixed seal: the tier and the share of the area
  'ficha.parteDoSelo': '{tier} {porcento} %',
  'ficha.fonte.catalogoHyg': 'HYG/AT-HYG catalog',
  'ficha.fonte.bayerIau': 'Bayer, IAU abbreviation',
  'ficha.fonte.paralaxe': 'Gaia DR3 parallax',
  // the star with an imprecise parallax that took its cluster's distance
  'ficha.fonte.distanciaDoAglomerado': 'distance of the cluster ({aglomerado}), not of the star',
  'ficha.aglomerado.pleiades': 'Pleiades',
  'ficha.aglomerado.hyades': 'Hyades',
  'ficha.aglomerado.praesepe': 'Praesepe, M44',
  'ficha.aglomerado.m7': 'M7',
  'ficha.aglomerado.alfaPersei': 'Alpha Persei',
  'ficha.aglomerado.hPersei': 'h Persei',
  'ficha.aglomerado.chiPersei': 'chi Persei',
  'ficha.aglomerado.trapezio': 'Orion Trapezium',
  'ficha.fonte.ballesteros': 'from B−V, after Ballesteros',
  'ficha.fonte.sinteseDaLiteratura': 'summary of the literature',
  'ficha.hora': 'hour',
  'ficha.horas': 'hours',
  'ficha.dia': 'day',
  'ficha.dias': 'days',

  // ---- the honesty seal --------------------------------------------
  'selo.escalaReal': 'REAL SCALE',
  'selo.foraDeEscala': 'OUT OF SCALE',
  'selo.brilhoReal': 'REAL BRIGHTNESS',
  'selo.brilhoAssistido': 'ASSISTED BRIGHTNESS',
  'selo.tese': 'what in this view is adjusted and what is measured',
  'selo.tier.medido': 'measured',
  'selo.tier.medidoOQue': 'catalog and ephemeris',
  'selo.tier.derivado': 'derived',
  'selo.tier.derivadoOQue': 'color and temperature from a model; the galaxy, particles drawn from a model',
  'selo.tier.artistico': 'artistic',
  'selo.tier.artisticoOQue': "the Sun's disk, the glare and the diffraction spikes",
  'selo.cartografiaProcedural': 'cartography: procedural (the maps did not arrive)',
  'selo.cartografiaDesligada':
    'cartography: procedural (maps turned off by ?cart=off)',
  'selo.poeiraMedida': 'dust near home: measured (Gaia, Edenhofer 2024, to 1.2 kpc), with invented fine texture',
  'selo.poeiraSintetica':
    'dust near home: SYNTHETIC test volume (?poeira=teste), not Gaia',
  'selo.poeiraAusente': 'dust near home: procedural (the block did not arrive)',
  'selo.poeiraInativa': 'dust near home: procedural (the \'Original\' gas does not read the block)',
  'selo.poeiraCarregando': 'dust near home: loading the measured block',
  'selo.luzAssistida':
    'every world you visit is exposed for the light IT receives — a photograph taken there, not with the settings of Earth. The true order of brightness stays in the sky, at the point of each body.',
  'selo.lanterna':
    'Reading lamp {porcento} %: a faint light at the camera keeps the night side legible.',
  'selo.exposicaoDoReal':
    'exposure time +{passos} stops: the frame is a long photograph. The light of each world is still physics — what opened was the shutter, and that is why the background sky burns brighter.',
  'selo.esteGlobo': 'This globe: {passos} stops of light above the physical light.',
  'selo.desvio.exp': 'exposure set by hand',
  'selo.desvio.tone': 'tone curve changed',
  'selo.desvio.lente': 'cinema lens on: camera reflections, not the sky',
  'selo.desvio.doseDoSol': 'the opening shows the Sun cleaner than the date asks for',
  'selo.desvio.luzDoRoteiro': 'the light is in a scripted transition, between assisted and real',
  'selo.desvio.brilhoDoBuraco':
    "Sagittarius A✱'s disc is true to size, but its brightness is artistic: the real gas barely shines",
  'selo.desvio.amostragem': 'sampling below cinema',
  'selo.desvio.camada': 'layer turned off: {nome}',
  'selo.desvio.msaa': 'edge smoothing set by hand',
  'selo.desvio.msaaCom': 'edge smoothing set by hand: {amostras}',
  'selo.desvio.nebula': 'nebula set by hand',
  'selo.desvio.nebulaCom': 'nebula set by hand: {nivel}',
  'selo.desvio.escalaDeResolucao': 'resolution scale set by hand',
  'selo.desvio.escalaDeResolucaoCom': 'resolution scale set by hand: {fator}',
  'selo.desvio.gas': 'volumetric gas set by hand',
  'selo.desvio.gasCom': 'volumetric gas set by hand: {variante}',
  'selo.desvio.terra': 'Earth set by hand',
  'selo.desvio.terraCom': 'Earth set by hand: {variante}',
  'selo.desvio.terraLadrilhos': 'Earth: fine ground detail and night lights taken from NASA tiles (Blue Marble and Black Marble), fetched from the network; the daytime colour stays that of the usual map',
  'selo.desvio.terraRelevoMedido': 'Earth: the tiled ground is raised in 3D by measured height (NOAA ETOPO 2022, ~1 km), at true scale, with no exaggeration',
  'selo.desvio.terraNuvemFina': 'Earth: the close-up clouds use the NASA 1 km detail (Blue Marble) added to the usual cloud map',
  'selo.desvio.terraNuvensVolume': 'Volumetric Earth clouds. Fine detail is invented only where the map contrast exceeds a chosen threshold. The sculpting preserves the map’s average cloud cover and keeps clear sky clear. Height is inferred from brightness and the cloud base is chosen.',
  'selo.desvio.terraArTabelado': 'Tabled Earth air (Bruneton 2017). Uniform ground in the table; eclipse as one factor per pixel; transmittance at three wavelengths.',
  'selo.desvio.terraArTabeladoFalhou': 'Complete Earth atmosphere requested, but it could not be built on this device: the screen shows the standard atmosphere.',
  'selo.desvio.relevo': 'Earth relief enhanced',
  'selo.desvio.relevoCom': 'Earth relief enhanced {fator}×',
  'selo.desvio.particulas': 'galaxy particles set by hand',
  'selo.desvio.particulasCom': 'galaxy particles set by hand: {nivel}',
  'selo.desvio.galaxia': 'galaxy set by hand',
  'selo.desvio.galaxiaCom': 'galaxy set by hand: {caminho}',
  'selo.desvio.laboratorio': 'galaxy tuned by hand',
  'selo.desvio.laboratorioCom': 'galaxy tuned by hand: {controle} {valor}',
  'selo.desvio.poeira': 'dust near home set by hand',
  'selo.desvio.poeiraCom': 'dust near home set by hand: {variante}',
  'selo.desvio.poeiraTeste': 'test (synthetic volume)',

  // ---- the scale accusation ----------------------------------------
  'escala.acusacao': '{nome} is {fator} larger',
  'escala.acusacaoDeBrilho': '{nome} emits {quanto}',
  'escala.brilhoDeAutor': "the author's brightness",
  'escala.naUnidadeDaCasa': 'in the house unit',
  'escala.maisLuz': 'more',
  'escala.menosLuz': 'less',
  'escala.vezesLuz': '{vezes}× {lado} light',
  'escala.magnitudes': '{mag} magnitudes {lado} light',
  'escala.raioDeAutor': "the author's radius",
  'escala.nome.sol': 'Sun',
  'escala.nome.sgr-a': 'Sagittarius A✱',

  // ---- layers, families and quality --------------------------------
  'familia.Galáxia': 'Galaxy',
  'familia.Estrelas': 'Stars',
  'familia.Sistema solar': 'Solar system',
  'camada.nogal': 'Galaxy (everything)',
  'camada.nodisc': 'Disc slices',
  'camada.nogdust': 'Extinction per particle',
  'camada.noglow': 'Bulge glow',
  'camada.nocart': 'Observed cartography',
  'camada.noco': 'CO clouds',
  'camada.noforge': 'Stellar forges',
  'camada.nonebula': 'Volumetric nebula',
  'camada.nowrap': 'Surrounding field',
  'camada.nodust': 'Nearby dust',
  'camada.nobh': 'Black hole (Sgr A✱)',
  'camada.noorbitass': 'S-star orbits',
  'camada.nocat': 'HYG catalog',
  'camada.nonomes': 'Names on screen',
  'camada.noclarao': 'Star glare',
  'camada.nosun': 'Sun',
  'camada.nomarker': 'Sun marker',
  'camada.noplan': 'Planets',
  'camada.noicones': 'Body icons',
  'camada.nocorpos': 'Bodies up close',
  'camada.noorbitas': 'Orbit lines',
  // THE NOTES (06/09) — the Ajustes pattern applied to the drawer: one
  // factual sentence under the "?", derived from what the flag actually
  // switches off in `director.ts` and the worlds it hides.
  'camada.nogal.nota':
    'Turns off the whole galaxy — every disc particle, the bulge and the Sun marker, in the outside view.',
  'camada.nodisc.nota':
    'Hides the volumetric disc slices of the galaxy, leaving only the star particles visible.',
  'camada.nogdust.nota':
    "Turns off the dimming of each galaxy particle by interstellar dust along the light's path to it.",
  'camada.noglow.nota':
    "Turns off the diffuse glow of the galactic bulge — the soft halo of light at the galaxy's center.",
  'camada.nocart.nota':
    "Turns off the galaxy's observed cartography: real molecular clouds drawn as 3D billboards in the disc.",
  'camada.noco.nota':
    'Turns off only the measured carbon-monoxide clouds — the real dark rifts of the Milky Way in the disc.',
  'camada.noforge.nota':
    "Turns off the stellar forges — mapped star-forming regions, visible in the galaxy's disc.",
  'camada.nonebula.nota':
    "Turns off the nebula's volumetric gas, visible up close inside the galaxy's disc.",
  'camada.nowrap.nota':
    'Turns off the procedural star field that fills the sky around the camera beyond the real catalogue.',
  'camada.nodust.nota':
    "Turns off the interstellar dust with parallax near the camera, visible while crossing the galaxy's disc.",
  'camada.nobh.nota':
    "Turns off the Sagittarius A* black hole, visible only up close, at the galaxy's center.",
  'camada.noorbitass.nota':
    "Turns off the lines of the measured orbits of the stars circling Sgr A✱, visible near the galaxy's centre.",
  'camada.nocat.nota':
    'Turns off the real star catalogue points (HYG), visible near the solar system.',
  'camada.nonomes.nota':
    'Turns off the names written over stars and bodies, across the whole scene.',
  'camada.noclarao.nota':
    'Turns off the strong glare of the featured stars and of the Sun.',
  'camada.nosun.nota':
    'Turns off the whole Sun — body and glare —, visible up close in the solar system.',
  'camada.nomarker.nota':
    'Turns off the "you are here" marker pointing to the Sun in the outside view of the galaxy.',
  'camada.noplan.nota': "Turns off the solar system's planets' photometric points.",
  'camada.noicones.nota':
    "Turns off the solar system's body icons, separate from their text names.",
  'camada.nocorpos.nota':
    'Turns off the 3D globes of bodies seen up close, distinct from the distant photometric points.',
  'camada.noorbitas.nota':
    "Turns off the solar system's orbit lines around the Sun.",
  'camada.nosondas': 'Spacecraft trajectories',
  'camada.nosondas.nota':
    'Turns off the path of the chosen spacecraft: travelled so far, solid; the rest until 2040, faint.',
  'camada.nocometas': 'Comet orbits',
  'camada.nocometas.nota': 'Turns off the orbit of the chosen comet.',
  'camada.nocaudas': 'Comet tails',
  'camada.nocaudas.nota':
    'Turns off the particle comae and tails of comets near the Sun — the heaviest effect in the solar system.',
  'camada.noexoplanetas': 'Exoplanet orbits',
  'camada.noexoplanetas.nota': 'Turns off the orbits and habitable zone of the nearby planetary system.',
  'qualidade.cinema': 'Cinema',
  'qualidade.alta': 'High',
  'qualidade.performance': 'Performance',
  'qualidade.auto': 'Auto',
  'qualidade.quadros': '{fps} frames/s',
  'qualidade.personalizado': '{tier} (Custom)',
  'qualidade.autoMedindo': 'Auto: quality is at {tier}, measuring the frame.',
  'qualidade.medindo': 'Quality {tier}, measuring the frame.',
  'qualidade.autoPousou': 'Auto: the measurement put quality at {tier}, at {quadros}.',
  'qualidade.confere': 'Quality {tier}, and the frame runs at {quadros}.',
  'qualidade.sugere': 'Quality {tier}, at {quadros} — {sugestao} should run better.',

  // ---- the class of a body -----------------------------------------
  'classe.estrela': 'star',
  'classe.planeta': 'planet',
  'classe.planeta anão': 'dwarf planet',
  'classe.lua': 'moon',
  'classe.asteroide': 'asteroid',
  'classe.buraco negro': 'black hole',
  'classe.aglomerado aberto': 'open cluster',
  'classe.nebulosa de emissão': 'emission nebula',
  'classe.galáxia espiral barrada': 'barred spiral galaxy',
  'classe.vista da galáxia': 'view of the galaxy',
  'classe.galáxia anã': 'dwarf galaxy',
  'classe.galáxia satélite': 'satellite galaxy',
  'classe.galáxia espiral': 'spiral galaxy',
  'classe.sonda': 'spacecraft',
  'classe.cometa': 'comet',
  'classe.cometa interestelar': 'interstellar comet',
  'classe.exoplaneta': 'exoplanet',

  // ---- the time machine --------------------------------------------
  'tempo.mes.0': 'January',
  'tempo.mes.1': 'February',
  'tempo.mes.2': 'March',
  'tempo.mes.3': 'April',
  'tempo.mes.4': 'May',
  'tempo.mes.5': 'June',
  'tempo.mes.6': 'July',
  'tempo.mes.7': 'August',
  'tempo.mes.8': 'September',
  'tempo.mes.9': 'October',
  'tempo.mes.10': 'November',
  'tempo.mes.11': 'December',
  'tempo.data': '{mes} {dia}, {ano}, {hh}:{mm}',
  'tempo.instanteIndefinido': 'undefined instant',
  'tempo.segundo': 'second',
  'tempo.segundos': 'seconds',
  'tempo.minuto': 'minute',
  'tempo.minutos': 'minutes',
  'tempo.hora': 'hour',
  'tempo.horas': 'hours',
  'tempo.dia': 'day',
  'tempo.dias': 'days',
  'tempo.anos': 'years',
  'tempo.semEfemeride': 'no ephemeris: the layer is frozen at the portrait',
  'tempo.buscando': 'fetching the ephemeris…',
  'tempo.foraDaJanela': 'outside {anos} TDB: the embedded table stops here',

  // ---- the units the visitor reads ---------------------------------
  'unidade.km': '{n} km',
  'unidade.milKm': '{n} thousand km',
  'unidade.ua': '{n} AU',
  'unidade.anoLuz': '{n} light-year',
  'unidade.anosLuz': '{n} light-years',
  'unidade.milAnosLuz': '{n} thousand light-years',
  'unidade.milhoesAnosLuz': '{n} million light-years',
  'unidade.vezesTerra': '{n}× Earth',

  // ---- what the numbers mean (Lote 4, item 5/§10) ---------------------
  'rotulo.distanciaDaqui': '{nota} from here',

  // ---- the always-on gesture hint ----------------------------------
  'cena.aria': 'Three-dimensional simulation of the journey through the HYG catalog and the Milky Way',
  'cena.sol': 'SUN · {nota}',
  'cena.lente': 'LENS {graus}° · SUN {nota}',
  'dica.toque.olhar': 'touch and drag — look',
  'dica.toque.visitar': 'tap a name — visit',
  'dica.mouse.olhar': 'drag — look',
  'dica.mouse.voar': 'wasd/qe — fly',
  'dica.mouse.rolarEVelocidade': 'z/x — roll · wheel — speed',
  'dica.mouse.visitar': 'click a name — travel to the star',
  'dica.captura.negada': 'this browser did not grant pointer capture',
  'dica.captura.capturado': 'pointer captured — esc releases it',
  'dica.captura.pedir': 'capture the pointer',
  'dica.pausado': 'drag — look around · space — resume the journey',

  // ---- the heading drawn over the scene ----------------------------
  'cena.rotulosIndisponiveis': '2D canvas unavailable for the labels.',

  // ---- ephemeris validity note (see pt.ts): the measured numbers are
  // verbatim; only the prose changes language. --------------------------
  'efemeride.nota.origemDoSistema':
    'origin reference of the solar system',
  'efemeride.nota.vsop87':
    'truncated VSOP87D series, arcsecond level between 2000 BC and 6000 AD',
  'efemeride.nota.plutoMeeus':
    'Meeus\'s Pluto theory (ch. 37), valid from 1885 to 2099',
  'efemeride.nota.elp':
    'truncated ELP/MPP02 (a few arcseconds over millennia)',
  'efemeride.nota.marcianas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 3.6° within ±1 year of the epoch, measured on BOTH sides (Phobos, published mean motion; a short-period resonant moon does not hold up under two-body over ±1 year), no validation outside that range',
  'efemeride.nota.galileanas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 1.6° within ±1 year of the epoch, measured on BOTH sides (Europa), no validation outside that range',
  'efemeride.nota.saturnianas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 5.2° within ±1 year of the epoch, measured on BOTH sides (Mimas, published mean motion; a short-period resonant moon does not hold up under two-body over ±1 year), no validation outside that range',
  'efemeride.nota.uranianas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 1.3° within ±1 year of the epoch, measured on BOTH sides (Miranda), no validation outside that range',
  'efemeride.nota.netunianas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 0.16° at +1 year from the epoch (one side only — there is no fixture before the epoch), no validation outside that range',
  'efemeride.nota.plutonianas':
    'two-body Kepler from the osculating elements of 2025-01-01; worst case 0.01° at +1 year from the epoch (one side only — there is no fixture before the epoch), no validation outside that range',
  'efemeride.nota.asteroides':
    'two-body Kepler from the osculating elements of 2025-01-01; ~0.01° near the epoch, extrapolated to ~1° at the 2000/2050 edges (the only check far from the epoch: 7.4° in 1890)',
  'efemeride.nota.luaDeCatalogo':
    'catalog orbit by Kepler; plane orientation and phase FABRICATED (Ω/ω/M0 = 0) — draws a plausible orbit, never predicts a position',
  'efemeride.anoAC':
    '{ano} BC',
  'efemeride.anoDC':
    '{ano} AD',
  'efemeride.foraDaTabela':
    'Outside {janela}: no embedded table — posicao() throws here. The {modelo} theory would cover {teoria}; regenerate the table to extend the window.',
  'efemeride.comTabela':
    '{modelo}: {nota}. Embedded table {janela} (theory valid {teoria}); measured Hermite interpolation ≤ {erro} AU (manifest).',
  'efemeride.semJanela':
    '{modelo}: {nota}.',
  'efemeride.foraDaJanela':
    'Outside {janela}: osculating elements frozen at 2025-01-01 extrapolated by two-body Kepler — accuracy not characterized here.',
  'efemeride.naJanela':
    '{modelo} (valid {janela}): {nota}.',
  'erro.renderizador': 'Could not create the renderer.',
  'erro.iniciar': 'Could not start the simulation.',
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
    'How far the spin axis of the body leans relative to its orbit. This is what creates seasons.',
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
    'A huge, very luminous star, hundreds of times the size of the Sun, near the end of its life.',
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
    'The explosion that marks the death of a big star. For weeks it can outshine an entire galaxy.',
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
  'glossario.halo.titulo': 'Halo',
  'glossario.halo.texto':
    'The huge, almost empty region that surrounds the galaxy, with scattered old stars and a lot of dark matter.',
  'glossario.halo.formas': 'halo',
  'glossario.paralaxe.titulo': 'Parallax',
  'glossario.paralaxe.texto':
    'The small apparent back-and-forth of a star in the sky as Earth goes around the Sun. The bigger it is, the closer the star. This is how distances are measured.',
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
    'The closest a moon can get to its planet without being torn apart by the planet gravity. Rings usually sit inside it.',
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
    'The stretching of light, which turns redder, when the source moves away or when the light climbs out of very strong gravity.',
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
    'The reference date for which the numbers of an orbit hold. Far from it, the computed position slowly loses accuracy.',
  'glossario.epoca.formas': 'epoch|epochs',
};
