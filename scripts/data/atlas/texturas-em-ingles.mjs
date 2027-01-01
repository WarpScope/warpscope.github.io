// ============================================================
// O INGLÊS DAS CONFISSÕES DA IMAGEM (item 130/F4).
//
// A ficha do objeto imprime, na seção "a imagem", cinco frases que não
// nascem em código de tela: a FONTE do mapa, a LICENÇA, a ATRIBUIÇÃO, o
// DEFEITO medido ("o defeito" / "o relevo admite") e a FORMA. Todas
// viajam no manifesto `public/data/atlas/texturas.json`, escritas em
// pt-BR — a fonte delas é a tabela `ORIGENS` do
// `gera-manifest-texturas.mjs` (fonte/licença/atribuição) e o
// `docs/reference/ASSETS.md` (defeito e forma). O app inteiro fala duas
// línguas desde a F1; estas frases eram o que faltava.
//
// O PORTUGUÊS É A CHAVE, e isto é o cadeado, não um detalhe de estilo.
// O `ASSETS.md` é documento pt-BR da casa e continua sendo a fonte única
// do veredito — traduzi-lo lá dentro criaria a segunda tabela que
// envelhece calada. Aqui a tradução pendura-se no TEXTO português: quem
// reescrever uma nota no `ASSETS.md`, ou uma fonte no `ORIGENS`, muda a
// chave, `emIngles` não acha o par e `npm run data:texturas` FALHA na
// hora. É o mesmo molde das legendas do filme (F3), pelo mesmo motivo.
//
// A VARIANTE É AMERICANA (color, center, catalog), como a `idioma/en.ts`
// e pelo mesmo motivo: é a variante da prosa original do dono e a da
// NASA, que é quem assina quase toda atribuição desta lista. Os NOMES
// PRÓPRIOS não se traduzem — NASA, USGS, DLR, PDS, PIA…, os nomes de
// arquivo do Solar System Scope, os nomes dos autores — e as licenças
// vão pelo nome oficial (CC BY 4.0 não vira nada; "domínio público" é
// "public domain", que é como a NASA a chama).
//
// Corpos e canais NÃO aparecem aqui: a chave é a frase, então uma
// entrada nova em `ORIGENS` que repita uma frase já traduzida não
// precisa de linha nenhuma neste arquivo.
// ============================================================

/** pt-BR → inglês americano. A chave é o texto português, literal. */
export const EM_INGLES = new Map([
  // ---- licenças (nome oficial; CC BY não se traduz) -----------------
  ['CC BY 4.0', 'CC BY 4.0'],
  ['NASA images and media usage guidelines', 'NASA images and media usage guidelines'],
  ['NASA 3D Resources (uso livre)', 'NASA 3D Resources (free to use)'],
  ['domínio público (NASA)', 'public domain (NASA)'],
  ['domínio público (NASA PDS)', 'public domain (NASA PDS)'],
  ['domínio público (NASA/USGS)', 'public domain (NASA/USGS)'],
  ['domínio público (NASA/DLR/USGS)', 'public domain (NASA/DLR/USGS)'],
  [
    'domínio público (NASA/JPL-Caltech/SSI/LPI)',
    'public domain (NASA/JPL-Caltech/SSI/LPI)',
  ],
  [
    'domínio público (NASA/JPL-Caltech/SSI/LPI/USGS)',
    'public domain (NASA/JPL-Caltech/SSI/LPI/USGS)',
  ],
  ['domínio público, com citação obrigatória', 'public domain, citation required'],
  [
    'dado NASA PDS, com citação obrigatória; montagem: código do autor (Felipe Ferreira)',
    "NASA PDS data, citation required; assembly: the author's own code (Felipe Ferreira)",
  ],
  [
    'código do autor (Felipe Ferreira); posições do Gazetteer da IAU e mosaico Cassini em domínio público',
    "the author's own code (Felipe Ferreira); IAU Gazetteer positions and Cassini mosaic in the public domain",
  ],
  [
    'CC BY 4.0 nas bordas (Solar System Scope); no resto, dado NASA PDS, sem linha de licença no rótulo do arquivo',
    'CC BY 4.0 at the edges (Solar System Scope); elsewhere, NASA PDS data, with no license line in the file label',
  ],
  // a marca da política do dono (hoje zero entradas; o verify cobra zero)
  ['nao-resolvida', 'unresolved'],

  // ---- a Lua local da abertura do filme "Luz" -----------------------
  [
    'LDEM do LOLA/LRO a 64 pixels por grau (ldem_64_uint.tif, NASA) — ALTURAS do leque de terreno da abertura do filme "Luz", com as bordas levadas à esfera da Lua global',
    'LOLA/LRO LDEM at 64 pixels per degree (ldem_64_uint.tif, NASA) — HEIGHTS of the terrain fan in the opening of the film "Luz", with the edges brought to the sphere of the global Moon',
  ],
  [
    'LDEM do LOLA/LRO a 64 pixels por grau (ldem_64_uint.tif, NASA) — mapa de NORMAIS do leque de terreno da abertura do filme "Luz", em amplitude física, com as bordas levadas à normal da Lua global',
    'LOLA/LRO LDEM at 64 pixels per degree (ldem_64_uint.tif, NASA) — NORMAL map of the terrain fan in the opening of the film "Luz", at physical amplitude, with the edges brought to the normal map of the global Moon',
  ],
  [
    'LDAM do LOLA/LRO a 10 pixels por grau (ldam_10_float.img, NASA PDS Geosciences) — refletância medida a laser, tingida pelo app, no leque de terreno da abertura do filme "Luz", com as bordas levadas ao mapa da Lua do Solar System Scope (8k_moon)',
    'LOLA/LRO LDAM at 10 pixels per degree (ldam_10_float.img, NASA PDS Geosciences) — laser-measured reflectance, tinted by the app, on the terrain fan in the opening of the film "Luz", with the edges brought to the Solar System Scope Moon map (8k_moon)',
  ],
  [
    'Topografia: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center. Recorte e emenda com a Lua global pelo app.',
    'Topography: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center. Cropped and blended into the global Moon by the app.',
  ],
  [
    'Topografia: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center; nas bordas, a normal da Lua global (NASA/Goddard Space Flight Center Scientific Visualization Studio). Mapa assado pelo app.',
    'Topography: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center; at the edges, the normal map of the global Moon (NASA/Goddard Space Flight Center Scientific Visualization Studio). Map baked by the app.',
  ],
  [
    'Refletância: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center, NASA PDS LRO-L-LOLA-4-GDR-V1.0. Bordas: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0, reamostrado e misturado pelo app.',
    'Reflectance: LOLA (Lunar Reconnaissance Orbiter), NASA/Goddard Space Flight Center, NASA PDS LRO-L-LOLA-4-GDR-V1.0. Edges: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0, resampled and blended by the app.',
  ],

  // ---- fontes: Solar System Scope ----------------------------------
  ['Solar System Scope — 8k_earth_daymap', 'Solar System Scope — 8k_earth_daymap'],
  ['Solar System Scope — 8k_earth_clouds', 'Solar System Scope — 8k_earth_clouds'],
  ['Solar System Scope — 8k_earth_nightmap', 'Solar System Scope — 8k_earth_nightmap'],
  ['Solar System Scope — 8k_mercury', 'Solar System Scope — 8k_mercury'],
  ['Solar System Scope — 8k_mars', 'Solar System Scope — 8k_mars'],
  ['Solar System Scope — 8k_moon', 'Solar System Scope — 8k_moon'],
  ['Solar System Scope — 8k_jupiter', 'Solar System Scope — 8k_jupiter'],
  ['Solar System Scope — 8k_saturn', 'Solar System Scope — 8k_saturn'],
  [
    'Solar System Scope — 4k_venus_atmosphere (topo de nuvens), com o contraste reduzido e a cor creme do visível',
    'Solar System Scope — 4k_venus_atmosphere (cloud tops), with reduced contrast and the cream color of visible light',
  ],
  [
    'Hubble, programa OPAL — mapas globais de Urano de 19/10/2026 (F467M, F547M e F657N), o tom por latitude',
    'Hubble, OPAL program — global maps of Uranus from October 19, 2026 (F467M, F547M, and F657N), the tone by latitude',
  ],
  [
    'Hubble, programa OPAL — mapas globais de Netuno de 31/08/2026 (F467M, F547M e F657N), o tom por latitude; manchas e nuvens de 1989 do Solar System Scope (2k_neptune)',
    'Hubble, OPAL program — global maps of Neptune from August 31, 2026 (F467M, F547M, and F657N), the tone by latitude; 1989 spots and clouds from Solar System Scope (2k_neptune)',
  ],
  [
    'Solar System Scope — 8k_earth_specular_map.tif via Wayback Machine, INVERTIDO (negate) para roughness — o SSS pinta oceano claro (=reflexivo) e o roughnessMap espera 0=espelho',
    'Solar System Scope — 8k_earth_specular_map.tif via the Wayback Machine, INVERTED (negate) into roughness — SSS paints the ocean light (= reflective) and roughnessMap expects 0 = mirror',
  ],

  // ---- fontes: NASA 3D Resources -----------------------------------
  ['NASA 3D Resources — Io (B)', 'NASA 3D Resources — Io (B)'],
  ['NASA 3D Resources — Miranda', 'NASA 3D Resources — Miranda'],
  // item 148 — Miranda redesenhada por IA pelo dono
  [
    'Reconstrução por IA generativa do autor sobre o mosaico Voyager 2 de Ariel (Schenk, LPI 2020)',
    "The author's generative-AI reconstruction over the Voyager 2 mosaic of Ariel (Schenk, LPI 2020)",
  ],
  [
    'Reconstrução por IA generativa do autor sobre o mosaico Voyager 2 de Umbriel (Schenk, LPI 2020)',
    "The author's generative-AI reconstruction over the Voyager 2 mosaic of Umbriel (Schenk, LPI 2020)",
  ],
  [
    'Reconstrução por IA generativa do autor sobre o mosaico Voyager 2 de Titânia (Schenk, LPI 2020)',
    "The author's generative-AI reconstruction over the Voyager 2 mosaic of Titania (Schenk, LPI 2020)",
  ],
  [
    'Reconstrução por IA generativa do autor sobre o mosaico Voyager 2 de Oberon (Schenk, LPI 2020)',
    "The author's generative-AI reconstruction over the Voyager 2 mosaic of Oberon (Schenk, LPI 2020)",
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA sobre o mosaico de Paul Schenk (LPI, sem linha de licença; uso com crédito)',
    "the author's image (Felipe Ferreira), generated with AI over Paul Schenk's mosaic (LPI, no licence line; use with credit)",
  ],
  [
    'Textura: mosaico Voyager 2 de Paul Schenk (Lunar and Planetary Institute, 2020; NASA/JPL) redesenhado por IA generativa pelo autor, com o hemisfério norte inventado — não é medida.',
    "Texture: Paul Schenk's Voyager 2 mosaic (Lunar and Planetary Institute, 2020; NASA/JPL) redrawn by generative AI by the author, with the northern hemisphere invented — not a measurement.",
  ],
  [
    'Reconstrução por IA generativa do autor sobre o mapa global de Tritão da Voyager 2 (NASA/JPL-Caltech/LPI, 600 m)',
    "The author's generative-AI reconstruction over the Voyager 2 global map of Triton (NASA/JPL-Caltech/LPI, 600 m)",
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA sobre o mapa NASA/JPL-Caltech/LPI (uso livre)',
    "the author's image (Felipe Ferreira), generated with AI over the NASA/JPL-Caltech/LPI map (free to use)",
  ],
  [
    'Textura: mapa global de Tritão (NASA/JPL-Caltech/Lunar and Planetary Institute, Voyager 2) redesenhado por IA generativa pelo autor, com a parte nunca vista inventada — não é medida.',
    'Texture: the global map of Triton (NASA/JPL-Caltech/Lunar and Planetary Institute, Voyager 2) redrawn by generative AI by the author, with the never-seen part invented — not a measurement.',
  ],
  [
    'o mapa inteiro é um redesenho por IA generativa: a parte fotografada segue o mapa da Voyager 2 (1989), o resto, nunca visto, é inventado — nada aqui é medida',
    'the whole map is a generative-AI redraw: the photographed part follows the Voyager 2 map (1989), the rest, never seen, is invented — nothing here is a measurement',
  ],
  [
    'Reconstrução por IA generativa do autor sobre o mapa NASA 3D Resources — Miranda',
    "The author's generative-AI reconstruction over the NASA 3D Resources map — Miranda",
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA sobre NASA 3D Resources (uso livre)',
    "the author's image (Felipe Ferreira), generated with AI over NASA 3D Resources (free to use)",
  ],
  [
    'Textura: mosaico Voyager 2 (NASA 3D Resources — NASA/JPL-Caltech) redesenhado por IA generativa pelo autor, com o hemisfério norte inventado — não é medida.',
    'Texture: the Voyager 2 mosaic (NASA 3D Resources — NASA/JPL-Caltech) redrawn by generative AI by the author, with the northern hemisphere invented — not a measurement.',
  ],
  ['NASA 3D Resources — Ariel', 'NASA 3D Resources — Ariel'],
  ['NASA 3D Resources — Umbriel', 'NASA 3D Resources — Umbriel'],
  ['NASA 3D Resources — Oberon', 'NASA 3D Resources — Oberon'],
  ['NASA 3D Resources — Calisto', 'NASA 3D Resources — Callisto'],
  ['NASA 3D Resources — Ganimedes', 'NASA 3D Resources — Ganymede'],
  ['NASA 3D Resources — Titânia', 'NASA 3D Resources — Titania'],
  ['NASA 3D Resources — Tritão', 'NASA 3D Resources — Triton'],
  // ---- o defeito: Plutão e Caronte (item 149; a cor inventada, PLAN-COR.md) ----
  [
    'mapa em cor real da New Horizons; os 30 % nunca fotografados (o polo sul, em noite polar) levam cor INVENTADA por código; no lado de trás, visto de longe, o detalhe fino também é inventado; a sombra das fotos saiu onde o relevo medido a explica',
    "real-color New Horizons map; the 30 % never imaged (the south pole, in polar night) carry color INVENTED by code; on the far side, seen from afar, the fine detail is invented too; the images' shading was removed where the measured relief explains it",
  ],
  [
    'mosaico real da New Horizons, sem cor: não existe mapa global em cor de Caronte; o terço sul, em noite polar, leva cor INVENTADA por código, e o detalhe fino do lado de trás também é inventado; a sombra das fotos saiu onde o relevo medido a explica',
    "real New Horizons mosaic, without color: no global color map of Charon exists; the southern third, in polar night, carries color INVENTED by code, and the fine detail of the far side is invented too; the images' shading was removed where the measured relief explains it",
  ],

  // ---- fontes: New Horizons (item 149) ------------------------------
  [
    'New Horizons Ralph/MVIC — mapa global em cor de Plutão (PIA11707, 5926×2963)',
    'New Horizons Ralph/MVIC — global color map of Pluto (PIA11707, 5926×2963)',
  ],
  [
    'New Horizons LORRI+MVIC — mosaico global de Caronte a 300 m (USGS Astrogeology, 12693×6347)',
    'New Horizons LORRI+MVIC — global mosaic of Charon at 300 m (USGS Astrogeology, 12693×6347)',
  ],
  [
    'Imagens: Ralph/MVIC da New Horizons no sobrevoo de 14 de julho de 2015 (NASA/Johns Hopkins APL/Southwest Research Institute). Giro de longitude e preenchimento do sul sem dado pelo app.',
    'Images: New Horizons Ralph/MVIC on the July 14, 2015 flyby (NASA/Johns Hopkins APL/Southwest Research Institute). Longitude rotation and filling of the south with no data done by the app.',
  ],
  [
    'Imagens: LORRI e Ralph/MVIC da New Horizons (NASA/Johns Hopkins APL/Southwest Research Institute); mosaico do USGS Astrogeology Science Center. Reamostragem para 8192 px e preenchimento do sul sem dado pelo app.',
    'Images: New Horizons LORRI and Ralph/MVIC (NASA/Johns Hopkins APL/Southwest Research Institute); mosaic by the USGS Astrogeology Science Center. Resampling to 8192 px and filling of the south with no data done by the app.',
  ],
  [
    'Mosaico global do Viking de Fobos (P. Stooke, controle da DLR) — USGS, 40 px/grau, registrado na forma medida',
    'Global Viking mosaic of Phobos (P. Stooke, DLR control) — USGS, 40 px/degree, registered to the measured shape',
  ],
  [
    'Fotos: Viking Orbiter (NASA/JPL), mosaico de P. Stooke com o controle da DLR (USGS Astrogeology Science Center). Registro na forma, redução e cor pela régua do app (Felipe Ferreira).',
    'Images: Viking Orbiter (NASA/JPL), mosaic by P. Stooke with DLR control (USGS Astrogeology Science Center). Registration to the shape, reduction and color by the yardstick of the app (Felipe Ferreira).',
  ],
  [
    'Modelo de forma de Fobos (Gaskell, SPC, 3,1 milhões de placas) — NASA PDS — mapa de ALTURA',
    'Phobos shape model (Gaskell, SPC, 3.1 million plates) — NASA PDS — HEIGHT map',
  ],
  [
    'Modelo de forma de Fobos (Gaskell, SPC, 3,1 milhões de placas) — NASA PDS — mapa de NORMAIS derivado da altura',
    'Phobos shape model (Gaskell, SPC, 3.1 million plates) — NASA PDS — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma de Fobos (Gaskell, SPC, 3,1 milhões de placas) — NASA PDS — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'Phobos shape model (Gaskell, SPC, 3.1 million plates) — NASA PDS — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Forma: R. Gaskell, Gaskell Phobos Shape Model V1.0 (NASA PDS Small Bodies Node, urn:nasa:pds:gaskell.phobos.shape-model). Mapa equiretangular assado pelo app (Felipe Ferreira).',
    'Shape: R. Gaskell, Gaskell Phobos Shape Model V1.0 (NASA PDS Small Bodies Node, urn:nasa:pds:gaskell.phobos.shape-model). Equirectangular map baked by the app (Felipe Ferreira).',
  ],
  [
    'Mosaico global do Viking de Deimos, com inserções da HiRISE (P. Stooke) — NASA PDS, 20 px/grau',
    'Global Viking mosaic of Deimos, with HiRISE insets (P. Stooke) — NASA PDS, 20 px/degree',
  ],
  [
    'Fotos: Viking Orbiter (NASA/JPL) e MRO HiRISE (NASA/JPL/Universidade do Arizona), mosaico de P. Stooke (NASA PDS Small Bodies Node). Redução e cor pela régua do app (Felipe Ferreira).',
    'Images: Viking Orbiter (NASA/JPL) and MRO HiRISE (NASA/JPL/University of Arizona), mosaic by P. Stooke (NASA PDS Small Bodies Node). Reduction and color by the yardstick of the app (Felipe Ferreira).',
  ],
  [
    'Modelo de forma de Deimos (Thomas 1993, Viking, grade de 5°) — NASA PDS / ESA SPICE — mapa de ALTURA',
    'Deimos shape model (Thomas 1993, Viking, 5° grid) — NASA PDS / ESA SPICE — HEIGHT map',
  ],
  [
    'Modelo de forma de Deimos (Thomas 1993, Viking, grade de 5°) — NASA PDS / ESA SPICE — mapa de NORMAIS derivado da altura',
    'Deimos shape model (Thomas 1993, Viking, 5° grid) — NASA PDS / ESA SPICE — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma de Deimos (Thomas 1993, Viking, grade de 5°) — NASA PDS / ESA SPICE — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'Deimos shape model (Thomas 1993, Viking, 5° grid) — NASA PDS / ESA SPICE — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Forma: P. Thomas (Viking), Small Body Shape Models (NASA PDS Small Bodies Node), no modelo de placas DEIMOS_K005_THO_V02 do SPICE da Mars Express (ESA). Mapa equiretangular assado pelo app (Felipe Ferreira), suavizado a 2° de arco.',
    'Shape: P. Thomas (Viking), Small Body Shape Models (NASA PDS Small Bodies Node), in the DEIMOS_K005_THO_V02 plate model of the Mars Express SPICE (ESA). Equirectangular map baked by the app (Felipe Ferreira), smoothed at 2° of arc.',
  ],
  [
    'NASA 3D Resources — Titã (720×360, só a névoa; o mosaico Cassini ainda não entrou)',
    'NASA 3D Resources — Titan (720×360, haze only; the Cassini mosaic is not in yet)',
  ],

  // ---- Europa (item 230, PLAN-EUROPA-JAPETO.md): o mosaico USGS de 500 m
  // e a cor inferida do brilho — fonte, atribuição e o defeito
  [
    'Voyager e Galileo SSI — mosaico global de Europa a 500 m (USGS Astrogeology, 19631×9816, em cinza), com a cor inferida pelo app a partir da foto em cor da Galileo PIA19048',
    'Voyager and Galileo SSI — global mosaic of Europa at 500 m (USGS Astrogeology, 19631×9816, grayscale), with the color inferred by the app from the Galileo color image PIA19048',
  ],
  [
    'Imagens: Voyager e Galileo SSI (NASA/JPL-Caltech); mosaico do USGS Astrogeology Science Center. Cor de referência: PIA19048 (NASA/JPL-Caltech/SETI Institute) e PIA00502 (NASA/JPL/DLR). Redução para 4096 px, giro de longitude, preenchimento do sul sem dado e cor inferida do brilho pelo app.',
    'Images: Voyager and Galileo SSI (NASA/JPL-Caltech); mosaic by the USGS Astrogeology Science Center. Reference color: PIA19048 (NASA/JPL-Caltech/SETI Institute) and PIA00502 (NASA/JPL/DLR). Reduction to 4096 px, longitude rotation, filling of the south with no data, and color inferred from the brightness, done by the app.',
  ],
  [
    'mosaico real da Voyager e da Galileo, em cinza: não existe mapa global em cor de Europa, e a cor é INFERIDA do brilho pelo app, com os tons medidos numa foto em cor da Galileo de um só hemisfério; a calota sul sem imagem leva o tom da faixa vizinha',
    'real Voyager and Galileo mosaic, in gray: no global color map of Europa exists, and the color is INFERRED from the brightness by the app, with the tones measured in a Galileo color image of one hemisphere only; the south cap with no images takes the tone of the neighboring band',
  ],

  // ---- fontes: mosaicos Cassini graduados no projeto Saturn ---------
  [
    'Mosaico global Cassini de Mimas (Paul Schenk, PIA18437) — cor realçada IR/UV, graduada para cor natural no projeto Saturn',
    'Cassini global mosaic of Mimas (Paul Schenk, PIA18437) — IR/UV enhanced color, graded to natural color in the Saturn project',
  ],
  [
    'Mosaico global Cassini de Encélado (Paul Schenk, PIA18435) — cor realçada IR/UV, graduada para cor natural no projeto Saturn',
    'Cassini global mosaic of Enceladus (Paul Schenk, PIA18435) — IR/UV enhanced color, graded to natural color in the Saturn project',
  ],
  [
    'Mosaico global Cassini de Tétis (Paul Schenk, PIA18439) — cor realçada IR/UV, graduada para cor natural no projeto Saturn',
    'Cassini global mosaic of Tethys (Paul Schenk, PIA18439) — IR/UV enhanced color, graded to natural color in the Saturn project',
  ],
  [
    'Mosaico global Cassini de Dione (Paul Schenk, PIA18434) — cor realçada IR/UV, graduada para cor natural no projeto Saturn',
    'Cassini global mosaic of Dione (Paul Schenk, PIA18434) — IR/UV enhanced color, graded to natural color in the Saturn project',
  ],
  [
    'Mosaico global Cassini de Reia (Paul Schenk, PIA18438) — cor realçada IR/UV, graduada para cor natural no projeto Saturn',
    'Cassini global mosaic of Rhea (Paul Schenk, PIA18438) — IR/UV enhanced color, graded to natural color in the Saturn project',
  ],
  [
    'Mosaicos globais de Jápeto: o tom da Cassini (Paul Schenk, PIA18436) e o desenho do Cassini/Voyager da USGS (783 m), encaixado nele pelo app',
    'Global mosaics of Iapetus: the tone from Cassini (Paul Schenk, PIA18436) and the detail from the USGS Cassini/Voyager mosaic (783 m), fitted onto it by the app',
  ],

  // ---- fontes: Ceres e Vesta ----------------------------------------
  [
    'Mosaico HAMO da Dawn no filtro F2 (555 nm), corrigido fotometricamente pela DLR, com a cor das razões F8/F2 e F7/F2 — NASA PDS, 74 px/grau',
    'Dawn HAMO mosaic in the F2 filter (555 nm), photometrically corrected by the DLR, with the color of the F8/F2 and F7/F2 ratios — NASA PDS, 74 px/degree',
  ],
  [
    'Imagens: Framing Camera da Dawn (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA); mosaicos corrigidos do DLR Institute of Planetary Research (NASA PDS Small Bodies Node, DWNVFC2_2). Buracos de sombra tapados pela vizinhança, redução e cor pela régua do app (Felipe Ferreira).',
    'Images: Dawn Framing Camera (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA); corrected mosaics by the DLR Institute of Planetary Research (NASA PDS Small Bodies Node, DWNVFC2_2). Shadow holes filled from their surroundings, reduction and color by the yardstick of the app (Felipe Ferreira).',
  ],
  [
    'Modelo de forma de Vesta (SPC da equipe de gravidade da Dawn, 12,6 milhões de placas) — NASA NAIF — mapa de ALTURA',
    'Vesta shape model (SPC by the Dawn gravity team, 12.6 million plates) — NASA NAIF — HEIGHT map',
  ],
  [
    'Modelo de forma de Vesta (SPC da equipe de gravidade da Dawn, 12,6 milhões de placas) — NASA NAIF — mapa de NORMAIS: a figura do SPC com o relevo fino do DTM da DLR (64 px/grau)',
    'Vesta shape model (SPC by the Dawn gravity team, 12.6 million plates) — NASA NAIF — NORMAL map: the SPC figure with the fine relief of the DLR DTM (64 px/degree)',
  ],
  [
    'Modelo de forma de Vesta (SPC da equipe de gravidade da Dawn, 12,6 milhões de placas) — NASA NAIF — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'Vesta shape model (SPC by the Dawn gravity team, 12.6 million plates) — NASA NAIF — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Forma: R. S. Park et al., modelo SPC de Vesta da equipe de gravidade da Dawn (NASA/JPL, NAIF dawn_vesta_grv_icq1024_v1). Relevo fino: DTM HAMO de F. Preusker et al. (DLR, NASA PDS DWNVSPG_2). Mapa equiretangular assado pelo app (Felipe Ferreira).',
    'Shape: R. S. Park et al., SPC model of Vesta by the Dawn gravity team (NASA/JPL, NAIF dawn_vesta_grv_icq1024_v1). Fine relief: HAMO DTM by F. Preusker et al. (DLR, NASA PDS DWNVSPG_2). Equirectangular map baked by the app (Felipe Ferreira).',
  ],
  [
    'Dawn FC — mosaico global de Ceres a 20 px/grau (DLR, via USGS Astrogeology)',
    'Dawn FC — global mosaic of Ceres at 20 px/degree (DLR, via USGS Astrogeology)',
  ],

  // ---- fontes: Hipérion (item 134/S3 → relevo medido, 23/09/2026) ---
  [
    'Pintura por IA generativa do autor sobre o relevo medido de Hipérion, com a foto Cassini PIA07740 só como referência — não existe mapa de cor medido de Hipérion',
    "The author's generative-AI painting over the measured relief of Hyperion, with the Cassini photo PIA07740 only as a reference — there is no measured color map of Hyperion",
  ],
  [
    'Modelo de forma de Hipérion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de ALTURA, com os poços tirados da pintura por IA',
    'Shape model of Hyperion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — HEIGHT map, with the pits taken from the AI painting',
  ],
  [
    'Modelo de forma de Hipérion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de NORMAIS derivado da altura, com os poços tirados da pintura por IA',
    'Shape model of Hyperion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — NORMAL map derived from the height, with the pits taken from the AI painting',
  ],
  [
    'Modelo de forma de Hipérion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB), com os poços tirados da pintura por IA',
    'Shape model of Hyperion (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — HORIZON map (baked relief shadow, six azimuths in RGB), with the pits taken from the AI painting',
  ],
  [
    'domínio público (NASA PDS); os poços: imagem do autor (Felipe Ferreira), gerada com IA',
    "public domain (NASA PDS); the pits: the author's image (Felipe Ferreira), generated with AI",
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Mapa equiretangular assado pelo app (Felipe Ferreira), com os poços da pintura por IA do autor.',
    "Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Equirectangular map baked by the app (Felipe Ferreira), with the pits from the author's AI painting.",
  ],

  // ---- fontes: Pã (08/10/2026, PLAN-LUAS-PEQUENAS.md → relevo medido) ---
  [
    'Pintura por IA generativa do autor sobre o relevo medido de Pã, com o albedo fino de 28 fotos calibradas da Cassini onde elas veem e a cor calibrada pelo espectro medido em 4 filtros da Cassini e por Buratti et al. 2019 — não existe mapa de cor medido de Pã',
    "The author's generative-AI painting over the measured relief of Pan, with the fine albedo of 28 calibrated Cassini images where they see and the color calibrated to the spectrum measured in 4 Cassini filters and by Buratti et al. 2019 — there is no measured color map of Pan",
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA; fotos da Cassini em domínio público (NASA)',
    "the author's image (Felipe Ferreira), generated with AI; Cassini images in the public domain (NASA)",
  ],
  [
    'Pintura: imagem do autor (Felipe Ferreira), gerada com IA. Albedo fino e cor: fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2111) e Buratti et al. 2019 (Science). Montagem pelo app.',
    "Painting: the author's image (Felipe Ferreira), generated with AI. Fine albedo and color: calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2111) and Buratti et al. 2019 (Science). Assembled by the app.",
  ],
  [
    'Modelo de forma de Pã (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de ALTURA, com o relevo fino de 28 fotos calibradas da Cassini e as 4 crateras que elas mostram',
    'Shape model of Pan (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — HEIGHT map, with the fine relief of 28 calibrated Cassini images and the 4 craters they show',
  ],
  [
    'Modelo de forma de Pã (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de NORMAIS derivado da altura, com o relevo fino de 28 fotos calibradas da Cassini e as 4 crateras que elas mostram',
    'Shape model of Pan (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — NORMAL map derived from the height, with the fine relief of 28 calibrated Cassini images and the 4 craters they show',
  ],
  [
    'Modelo de forma de Pã (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB), com o relevo fino de 28 fotos calibradas da Cassini e as 4 crateras que elas mostram',
    'Shape model of Pan (Thomas, Joseph & Ansty 2018, Cassini) — NASA PDS — HORIZON map (baked relief shadow, six azimuths in RGB), with the fine relief of 28 calibrated Cassini images and the 4 craters they show',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino e crateras: fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2111). Mapa equiretangular assado pelo app (Felipe Ferreira); onde nenhuma foto vê, o relevo fino é inventado por código.',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief and craters: calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2111). Equirectangular map baked by the app (Felipe Ferreira); where no image sees, the fine relief is invented by code.',
  ],

  // ---- fontes: Atlas (17/10/2026, o acabamento pela receita de Pã)
  [
    'Pintura por IA generativa do autor sobre o relevo medido de Atlas, sem a sombra que o pintor copiou da planta, com o albedo fino de 14 fotos calibradas da Cassini onde elas veem e a cor medida em três filtros da Cassini (azul, verde e vermelho) — não existe mapa de cor medido de Atlas',
    'Generative-AI painting by the author over the measured relief of Atlas, without the shading the painter copied from the guide, with the fine albedo of 14 calibrated Cassini images where they see and the color measured in three Cassini filters (blue, green and red) — there is no measured color map of Atlas',
  ],
  [
    'Pintura: imagem do autor (Felipe Ferreira), gerada com IA. Albedo fino e cor: fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2112) e Buratti et al. 2019 (Science). Montagem pelo app.',
    'Painting: image by the author (Felipe Ferreira), made with AI. Fine albedo and color: calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2112) and Buratti et al. 2019 (Science). Assembled by the app.',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino: 14 fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2112). Mapa equiretangular assado pelo app (Felipe Ferreira), suavizado a 1° de arco; onde nenhuma foto vê, fica só a forma medida.',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief: 14 calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2112). Equirectangular map baked by the app (Felipe Ferreira), smoothed to 1° of arc; where no image sees, only the measured shape remains.',
  ],
  // ---- fontes: Dafnis, Jano e Epimeteu, e o relevo fino de Atlas, Epimeteu e
  // Pandora nas entradas por lua (17/10/2026, o acabamento pela receita de Pã)
  [
    'Pintura por IA generativa do autor sobre o relevo medido de Dafnis, quase uniforme, com as cristas levadas para onde o relevo medido as põe e tingida pela cor do corpo inteiro medida pela Cassini — não existe mapa de cor medido de Dafnis',
    'Generative-AI painting by the author over the measured relief of Daphnis, nearly uniform, with the ridges moved to where the measured relief puts them and tinted by the whole-body color measured by Cassini — there is no measured color map of Daphnis',
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA; a cor: valores medidos publicados (Cassini, NASA)',
    'image by the author (Felipe Ferreira), made with AI; the color: published measured values (Cassini, NASA)',
  ],
  [
    'Pintura: imagem do autor (Felipe Ferreira), gerada com IA. Cor do corpo inteiro: Buratti et al. 2019 (Science), fotos da Cassini ISS. Montagem pelo app.',
    'Painting: image by the author (Felipe Ferreira), made with AI. Whole-body color: Buratti et al. 2019 (Science), Cassini ISS images. Assembled by the app.',
  ],
  [
    'Cor medida pela Cassini, com o claro e escuro largo de 6 fotos calibradas da Cassini onde elas veem e, no resto, o de uma pintura por IA generativa do autor, só no tom largo, e o brilho medido de cada hemisfério — não existe mapa de cor medido de Jano',
    'Color measured by Cassini, with the broad light and dark of 6 calibrated Cassini images where they see and, elsewhere, that of a generative-AI painting by the author, only in the broad tone, and the measured brightness of each hemisphere — there is no measured color map of Janus',
  ],
  [
    'Cor medida pela Cassini, com o claro e escuro largo de 5 fotos calibradas da Cassini onde elas veem e, no resto, o de uma pintura por IA generativa do autor, só no tom largo, e o brilho medido de cada hemisfério — não existe mapa de cor medido de Epimeteu',
    'Color measured by Cassini, with the broad light and dark of 5 calibrated Cassini images where they see and, elsewhere, that of a generative-AI painting by the author, only in the broad tone, and the measured brightness of each hemisphere — there is no measured color map of Epimetheus',
  ],
  [
    'Tom largo: fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node) e pintura por IA do autor (Felipe Ferreira). Cor: Cassini VIMS (Filacchione et al. 2013); brilho por hemisfério: Hedman et al. 2020. Montagem pelo app.',
    'Broad tone: calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node) and an AI painting by the author (Felipe Ferreira). Color: Cassini VIMS (Filacchione et al. 2013); brightness per hemisphere: Hedman et al. 2020. Assembled by the app.',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino: crateras marcadas a olho em 9 fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node); as demais são inventadas por código, com a contagem e o desgaste das crateras medidos em Jano. Mapa equiretangular assado pelo app (Felipe Ferreira).',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief: craters marked by eye on 9 calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node); the rest are invented by code, with the crater count and wear measured on Janus. Equirectangular map baked by the app (Felipe Ferreira).',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino: crateras e 5 sulcos marcados a olho em 5 fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node); as demais crateras são inventadas por código, com a contagem e o desgaste medidos em Epimeteu. Mapa equiretangular assado pelo app (Felipe Ferreira).',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief: craters and 5 grooves marked by eye on 5 calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node); the other craters are invented by code, with the crater count and wear measured on Epimetheus. Equirectangular map baked by the app (Felipe Ferreira).',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino: crateras, 2 vales e 1 escarpa marcados a olho em 6 fotos cruas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Imaging Node), calibradas pelo app; as demais crateras são inventadas por código, com a contagem e o desgaste medidos em Prometeu. Mapa equiretangular assado pelo app (Felipe Ferreira).',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief: craters, 2 valleys and 1 scarp marked by eye on 6 raw Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Imaging Node), calibrated by the app; the other craters are invented by code, with the crater count and wear measured on Prometheus. Equirectangular map baked by the app (Felipe Ferreira).',
  ],
  // ---- fontes: Pandora (17/10/2026, o acabamento pela receita de Pã): o tom
  // largo da pintura, o claro e escuro fino e a cor das fotos, o relevo fino
  // das fotos onde elas veem e inventado por código no resto
  [
    'Pintura por IA generativa do autor, só no tom largo, com o claro e escuro fino de 26 fotos calibradas da Cassini onde elas veem, a cor medida pelas fotos da Cassini em sete filtros (do ultravioleta ao infravermelho) e o brilho medido de cada hemisfério — não existe mapa de cor medido de Pandora',
    'Generative-AI painting by the author, only in the broad tone, with the fine light and dark detail of 26 calibrated Cassini images where they see, the color measured by the Cassini images in seven filters (from ultraviolet to infrared) and the measured brightness of each hemisphere — there is no measured color map of Pandora',
  ],
  [
    'Pintura: imagem do autor (Felipe Ferreira), gerada com IA. Claro e escuro fino e cor: fotos calibradas da Cassini ISS (I/F do CISSCAL; NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2015 e COISS_2109); brilho por hemisfério: Hedman et al. 2020. Montagem pelo app.',
    'Painting: image by the author (Felipe Ferreira), made with AI. Fine light and dark detail and color: calibrated Cassini ISS images (CISSCAL I/F; NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2015 and COISS_2109); brightness per hemisphere: Hedman et al. 2020. Assembled by the app.',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Relevo fino: 26 fotos calibradas da Cassini ISS (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2015 e COISS_2109). Mapa equiretangular assado pelo app (Felipe Ferreira); onde nenhuma foto vê, o relevo fino é inventado por código.',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Fine relief: 26 calibrated Cassini ISS images (NASA/JPL-Caltech/Space Science Institute; PDS Ring-Moon Systems Node, COISS_2015 and COISS_2109). Equirectangular map baked by the app (Felipe Ferreira); where no image sees, the fine relief is invented by code.',
  ],
  ...[14, 5, 26, 9, 6].flatMap((n) => [
    [
      `Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de ALTURA, com o relevo fino de ${n} fotos calibradas da Cassini onde elas veem`,
      `Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — HEIGHT map, with the fine relief of ${n} calibrated Cassini images where they see`,
    ],
    [
      `Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de NORMAIS derivado da altura, com o relevo fino de ${n} fotos calibradas da Cassini onde elas veem`,
      `Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — NORMAL map derived from the height, with the fine relief of ${n} calibrated Cassini images where they see`,
    ],
    [
      `Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB), com o relevo fino de ${n} fotos calibradas da Cassini onde elas veem`,
      `Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — HORIZON map (baked relief shadow, six azimuths in RGB), with the fine relief of ${n} calibrated Cassini images where they see`,
    ],
  ]),

  // ---- fontes: Prometeu (17/10/2026, o acabamento sem as fotos da Cassini):
  // a pintura, a cor e o brilho por hemisfério medidos
  [
    'Pintura por IA generativa do autor, pedida a partir dos números medidos: o tom largo e, bem atenuado, o detalhe fino, com a cor do corpo inteiro medida pela Cassini e o brilho medido de cada hemisfério — não existe mapa de cor medido de Prometeu',
    'Generative-AI painting by the author, requested from the measured numbers: the broad tone and, strongly toned down, the fine detail, with the whole-body color measured by Cassini and the measured brightness of each hemisphere — there is no measured color map of Prometheus',
  ],
  [
    'Pintura: imagem do autor (Felipe Ferreira), gerada com IA (ChatGPT). Cor do corpo inteiro: Cassini VIMS (Filacchione et al. 2013); brilho por hemisfério: Hedman et al. 2020. Montagem pelo app.',
    'Painting: image by the author (Felipe Ferreira), made with AI (ChatGPT). Whole-body color: Cassini VIMS (Filacchione et al. 2013); brightness per hemisphere: Hedman et al. 2020. Assembled by the app.',
  ],
  // ---- fontes: das seis de Saturno (17/10/2026, PLAN-LUAS-PEQUENAS.md → a
  // forma medida) — sem o nome: a forma sem relevo fino, a de Dafnis
  [
    'Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de ALTURA',
    'Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — HEIGHT map',
  ],
  [
    'Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de NORMAIS derivado da altura',
    'Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma de Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'Shape model by Thomas, Joseph & Ansty (2018, Cassini) — NASA PDS — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Forma: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Mapa equiretangular assado pelo app (Felipe Ferreira), suavizado a 1° de arco.',
    'Shape: P. Thomas, J. Joseph & T. Ansty, Saturn Small Moon Shape Models V1.0 (NASA PDS, DOI 10.26033/ewy3-jy61). Equirectangular map baked by the app (Felipe Ferreira), smoothed to 1° of arc.',
  ],

  // ---- o relevo medido da Terra (07/10/2026): ETOPO 2022 da NOAA -----
  [
    'ETOPO 2022 (NOAA NCEI), grade de 60″ da superfície — altura medida, reduzida por média de área pelo app, com a água no nível do espelho — mapa de NORMAIS',
    'ETOPO 2022 (NOAA NCEI), 60″ surface grid — measured height, area-averaged by the app, with the water at the level of its surface — NORMAL map',
  ],
  [
    'ETOPO 2022 (NOAA NCEI), grade de 60″ da superfície — altura medida, reduzida por média de área pelo app, com a água no nível do espelho — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'ETOPO 2022 (NOAA NCEI), 60″ surface grid — measured height, area-averaged by the app, with the water at the level of its surface — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  ['CC0 1.0 (domínio público)', 'CC0 1.0 (public domain)'],
  [
    'Relevo: NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. https://doi.org/10.25921/fd45-gt74 — a grade de 60″ da superfície. Mapa assado pelo app.',
    'Relief: NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. https://doi.org/10.25921/fd45-gt74 — the 60″ surface grid. Map baked by the app.',
  ],

  // ---- fontes: os seis sem foto de superfície, ilustrados por IA
  // (item 151) — Hígia, Palas, Haumea, Makemake, Éris e Quaoar.
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Hígia',
    "The author's generative-AI illustration from the known facts — there is no photo of Hygiea's surface",
  ],
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Palas',
    "The author's generative-AI illustration from the known facts — there is no photo of Pallas's surface",
  ],
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Haumea',
    "The author's generative-AI illustration from the known facts — there is no photo of Haumea's surface",
  ],
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Makemake',
    "The author's generative-AI illustration from the known facts — there is no photo of Makemake's surface",
  ],
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Éris',
    "The author's generative-AI illustration from the known facts — there is no photo of Eris's surface",
  ],
  [
    'Ilustração por IA generativa do autor a partir dos fatos conhecidos — não há foto da superfície de Quaoar',
    "The author's generative-AI illustration from the known facts — there is no photo of Quaoar's surface",
  ],
  [
    'imagem do autor (Felipe Ferreira), gerada com IA',
    "the author's image (Felipe Ferreira), generated with AI",
  ],

  // ---- fontes: relevo (altura e normais) ---------------------------
  [
    'Modelo de forma SPC de Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — mapa de ALTURA',
    'SPC shape model of Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — HEIGHT map',
  ],
  [
    'Modelo de forma SPC de Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — mapa de NORMAIS derivado da altura',
    'SPC shape model of Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma SPC de Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'SPC shape model of Mimas — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Modelo de forma SPC de Tétis — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de ALTURA',
    'SPC shape model of Tethys — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — HEIGHT map',
  ],
  [
    'Modelo de forma SPC de Tétis — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de NORMAIS derivado da altura',
    'SPC shape model of Tethys — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma SPC de Tétis — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'SPC shape model of Tethys — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'Modelo de forma SPC de Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de ALTURA',
    'SPC shape model of Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — HEIGHT map',
  ],
  [
    'Modelo de forma SPC de Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de NORMAIS derivado da altura',
    'SPC shape model of Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — NORMAL map derived from the height',
  ],
  [
    'Modelo de forma SPC de Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), com 4 modelos regionais de 235–405 m — mapa de HORIZONTE (sombra de relevo assada, seis azimutes em RGB)',
    'SPC shape model of Dione — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN), with 4 regional models of 235–405 m — HORIZON map (baked relief shadow, six azimuths in RGB)',
  ],
  [
    'DEM global de Encélado a 200 m — Schenk & McKinnon 2024 (USGS Astropedia) — mapa de ALTURA',
    'Global DEM of Enceladus at 200 m — Schenk & McKinnon 2024 (USGS Astropedia) — HEIGHT map',
  ],
  [
    'DEM global de Encélado a 200 m — Schenk & McKinnon 2024 (USGS Astropedia) — mapa de NORMAIS derivado da altura',
    'Global DEM of Enceladus at 200 m — Schenk & McKinnon 2024 (USGS Astropedia) — NORMAL map derived from the height',
  ],
  // PLAN-REIA.md: o relevo de Reia é o modelo medido da Cassini, completado nesta casa
  [
    'Modelo de forma SPC de Reia — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — completado pelo app com as crateras menores do mosaico Cassini e a lei de Aponte-Hernández et al. 2021 — mapa de ALTURA',
    'SPC shape model of Rhea — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — completed by the app with the smaller craters from the Cassini mosaic and the Aponte-Hernández et al. 2021 law — HEIGHT map',
  ],
  [
    'Modelo de forma SPC de Reia — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — completado pelo app com as crateras menores do mosaico Cassini e a lei de Aponte-Hernández et al. 2021 — mapa de NORMAIS derivado da altura',
    'SPC shape model of Rhea — Weirich, Gaskell, Palmer & Domingue 2025 (NASA PDS SBN) — completed by the app with the smaller craters from the Cassini mosaic and the Aponte-Hernández et al. 2021 law — NORMAL map derived from the height',
  ],
  // item 230: o relevo de Jápeto nasce nesta casa, inventado e ancorado no medido
  [
    'Relevo de Jápeto gerado pelo app a partir do Gazetteer da IAU, Porco 2005, Giese 2008, Lopez Garcia 2014 e do mosaico Cassini (não existe DTM público) — mapa de ALTURA',
    'Relief of Iapetus generated by the app from the IAU Gazetteer, Porco 2005, Giese 2008, Lopez Garcia 2014, and the Cassini mosaic (no public DTM exists) — HEIGHT map',
  ],
  [
    'Relevo de Jápeto gerado pelo app a partir do Gazetteer da IAU, Porco 2005, Giese 2008, Lopez Garcia 2014 e do mosaico Cassini (não existe DTM público) — mapa de NORMAIS derivado da altura',
    'Relief of Iapetus generated by the app from the IAU Gazetteer, Porco 2005, Giese 2008, Lopez Garcia 2014, and the Cassini mosaic (no public DTM exists) — NORMAL map derived from the height',
  ],
  [
    'LDEM do LOLA/LRO a 16 pixels por grau (CGI Moon Kit, NASA SVS) — mapa de NORMAIS derivado da altura, em amplitude física',
    'LOLA/LRO LDEM at 16 pixels per degree (CGI Moon Kit, NASA SVS) — NORMAL map derived from the height, at physical amplitude',
  ],
  [
    'MESSENGER Global DEM 665 m v2 (USGS Astrogeology) — mapa de NORMAIS derivado da altura, em amplitude física',
    'MESSENGER Global DEM 665 m v2 (USGS Astrogeology) — NORMAL map derived from the height, at physical amplitude',
  ],
  [
    'MOLA MEGDR a 16 pixels por grau (megt90n000eb, PDS Geosciences) — mapa de NORMAIS derivado da altura, em amplitude física',
    'MOLA MEGDR at 16 pixels per degree (megt90n000eb, PDS Geosciences) — NORMAL map derived from the height, at physical amplitude',
  ],
  [
    'Dawn FC HAMO DTM global 137 m (DLR, via USGS Astrogeology) — mapa de NORMAIS derivado da altura, em amplitude física',
    'Dawn FC HAMO global DTM 137 m (DLR, via USGS Astrogeology) — NORMAL map derived from the height, at physical amplitude',
  ],
  [
    'New Horizons LORRI+MVIC — DEM global de Plutão a 300 m (USGS Astrogeology) — mapa de NORMAIS derivado da altura, em amplitude física',
    'New Horizons LORRI+MVIC — global DEM of Pluto at 300 m (USGS Astrogeology) — NORMAL map derived from the height, at physical amplitude',
  ],
  [
    'New Horizons LORRI+MVIC — DEM global de Caronte a 300 m (USGS Astrogeology) — mapa de NORMAIS derivado da altura, em amplitude física',
    'New Horizons LORRI+MVIC — global DEM of Charon at 300 m (USGS Astrogeology) — NORMAL map derived from the height, at physical amplitude',
  ],

  // ---- atribuições (o crédito redigido que a licença exige) --------
  [
    'Texturas: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0.',
    'Textures: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0.',
  ],
  [
    'Texturas: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0. Contraste e cor alterados pelo app.',
    'Textures: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0. Contrast and color changed by the app.',
  ],
  [
    'Mapas do Hubble: NASA, ESA, A. A. Simon e M. H. Wong, programa OPAL (doi:10.17909/T9G593), CC BY 4.0, com o tom tirado deles pelo app.',
    'Hubble maps: NASA, ESA, A. A. Simon, and M. H. Wong, OPAL program (doi:10.17909/T9G593), CC BY 4.0, with the tone taken from them by the app.',
  ],
  [
    'Mapas do Hubble: NASA, ESA, A. A. Simon e M. H. Wong, programa OPAL (doi:10.17909/T9G593), CC BY 4.0, com o tom tirado deles pelo app. Manchas e nuvens: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0, com a cor alterada pelo app.',
    'Hubble maps: NASA, ESA, A. A. Simon, and M. H. Wong, OPAL program (doi:10.17909/T9G593), CC BY 4.0, with the tone taken from them by the app. Spots and clouds: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0, with the color changed by the app.',
  ],
  [
    'Textura: NASA 3D Resources — NASA/JPL-Caltech.',
    'Texture: NASA 3D Resources — NASA/JPL-Caltech.',
  ],
  [
    'Imagens: Framing Camera da Dawn (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA); mosaico do DLR Institute of Planetary Research, distribuído pelo USGS Astrogeology. Giro de longitude, tingimento uniforme e preenchimento do polo sul pelo app.',
    'Images: Dawn Framing Camera (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA); mosaic by the DLR Institute of Planetary Research, distributed by USGS Astrogeology. Longitude rotation, uniform tinting and south-pole infill done by the app.',
  ],
  [
    'Mosaico: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18437). Graduação de cor: projeto Saturn (Felipe Ferreira).',
    'Mosaic: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18437). Color grading: Saturn project (Felipe Ferreira).',
  ],
  [
    'Mosaico: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18435). Graduação de cor: projeto Saturn (Felipe Ferreira).',
    'Mosaic: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18435). Color grading: Saturn project (Felipe Ferreira).',
  ],
  [
    'Mosaico: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18439). Graduação de cor: projeto Saturn (Felipe Ferreira).',
    'Mosaic: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18439). Color grading: Saturn project (Felipe Ferreira).',
  ],
  [
    'Mosaico: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18434). Graduação de cor: projeto Saturn (Felipe Ferreira).',
    'Mosaic: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18434). Color grading: Saturn project (Felipe Ferreira).',
  ],
  [
    'Mosaico: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18438). Graduação de cor: projeto Saturn (Felipe Ferreira).',
    'Mosaic: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18438). Color grading: Saturn project (Felipe Ferreira).',
  ],
  [
    'Mosaicos: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18436) e USGS Astrogeology (Cassini/Voyager). Junção e cor: Felipe Ferreira.',
    'Mosaics: NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk, PIA18436) and USGS Astrogeology (Cassini/Voyager). Blending and color: Felipe Ferreira.',
  ],
  [
    'Topografia: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Mimas SPC Shape Model and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/y8wv-r303. Mapa equiretangular assado pelo app (Felipe Ferreira), como razão sobre o elipsoide do app.',
    "Topography: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Mimas SPC Shape Model and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/y8wv-r303. Equirectangular map baked by the app (Felipe Ferreira), as a ratio over the app's ellipsoid.",
  ],
  [
    'Topografia: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Tethys SPC Shape Models and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/hpv0-eh61, com os 4 modelos regionais do mesmo pacote. Mapa equiretangular assado pelo app (Felipe Ferreira), como razão sobre o elipsoide do app.',
    "Topography: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Tethys SPC Shape Models and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/hpv0-eh61, with the 4 regional models from the same package. Equirectangular map baked by the app (Felipe Ferreira), as a ratio over the app's ellipsoid.",
  ],
  [
    'Topografia: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Dione SPC Shape Models and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/bxx6-g543, com os 4 modelos regionais do mesmo pacote. Mapa equiretangular assado pelo app (Felipe Ferreira), como razão sobre o elipsoide do app.',
    "Topography: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Dione SPC Shape Models and Assessment Products V1.0, NASA PDS Small Bodies Node, doi 10.26033/bxx6-g543, with the 4 regional models from the same package. Equirectangular map baked by the app (Felipe Ferreira), as a ratio over the app's ellipsoid.",
  ],
  [
    'Topografia: Schenk & McKinnon 2024, Icarus 408, 115827, doi 10.1016/j.icarus.2023.115827, distribuída pelo USGS Astrogeology (Astropedia). Mapa assado pelo app.',
    'Topography: Schenk & McKinnon 2024, Icarus 408, 115827, doi 10.1016/j.icarus.2023.115827, distributed by USGS Astrogeology (Astropedia). Map baked by the app.',
  ],
  [
    'Topografia: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Rhea shape model and maps, Cassini ISS SPC, NASA PDS Small Bodies Node, doi 10.26033/tqxb-q714. Crateras menores que ~30 km: lugar e diâmetro pelo mosaico global Cassini de Paul Schenk (PIA18438, NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute); profundidade ESTIMADA pela lei de Aponte-Hernández et al. 2021. Montagem pelo app.',
    'Topography: Weirich, J. R., Gaskell, R. W., Palmer, E. E. & Domingue, D. L. (2025), Rhea shape model and maps, Cassini ISS SPC, NASA PDS Small Bodies Node, doi 10.26033/tqxb-q714. Craters smaller than ~30 km: position and diameter from the Cassini global mosaic by Paul Schenk (PIA18438, NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute); depth ESTIMATED from the Aponte-Hernández et al. 2021 law. Assembled by the app.',
  ],
  [
    'Crista e crateras com nome: Gazetteer of Planetary Nomenclature (IAU/USGS). Altura da crista: Porco et al. 2005 e Giese et al. 2008; perfis: Lopez Garcia et al. 2014; profundidade das crateras ancorada em White et al. 2013. Caminho da crista e crateras sem nome: mosaico global Cassini de Paul Schenk (PIA18436, NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute). Relevo gerado pelo app — não é medida.',
    'Ridge and named craters: Gazetteer of Planetary Nomenclature (IAU/USGS). Ridge height: Porco et al. 2005 and Giese et al. 2008; profiles: Lopez Garcia et al. 2014; crater depth anchored on White et al. 2013. Ridge path and unnamed craters: Cassini global mosaic by Paul Schenk (PIA18436, NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute). Relief generated by the app — not a measurement.',
  ],
  [
    'Topografia: NASA/Goddard Space Flight Center Scientific Visualization Studio, a partir do LOLA (Lunar Reconnaissance Orbiter). Mapa de normais assado pelo app.',
    'Topography: NASA/Goddard Space Flight Center Scientific Visualization Studio, from LOLA (Lunar Reconnaissance Orbiter). Normal map baked by the app.',
  ],
  [
    'Topografia: USGS Astrogeology Science Center, a partir das imagens estéreo da MDIS (MESSENGER, NASA/JHUAPL/Carnegie). Mapa de normais assado pelo app.',
    'Topography: USGS Astrogeology Science Center, from the MDIS stereo imaging (MESSENGER, NASA/JHUAPL/Carnegie). Normal map baked by the app.',
  ],
  [
    'Topografia: MGS MOLA Science Team (D. E. Smith, NASA/GSFC), MEGDR v2. Mapa de normais assado pelo app.',
    'Topography: MGS MOLA Science Team (D. E. Smith, NASA/GSFC), MEGDR v2. Normal map baked by the app.',
  ],
  [
    'Topografia: DLR Institute of Planetary Research, a partir das imagens da Framing Camera (Dawn, NASA/JPL-Caltech/UCLA/MPS/DLR/IDA), distribuída pelo USGS Astrogeology. Mapa de normais assado pelo app.',
    'Topography: DLR Institute of Planetary Research, from the Framing Camera imaging (Dawn, NASA/JPL-Caltech/UCLA/MPS/DLR/IDA), distributed by USGS Astrogeology. Normal map baked by the app.',
  ],
  [
    'Topografia: Schenk et al. 2018, Icarus 314, 400, a partir das imagens LORRI e Ralph/MVIC da equipe New Horizons (NASA/JHUAPL/SwRI/LPI), distribuída pelo USGS Astrogeology Science Center. Mapa de normais assado pelo app.',
    'Topography: Schenk et al. 2018, Icarus 314, 400, from the LORRI and Ralph/MVIC imaging of the New Horizons Team (NASA/JHUAPL/SwRI/LPI), distributed by the USGS Astrogeology Science Center. Normal map baked by the app.',
  ],
  [
    'Topografia: Schenk et al. 2018, Icarus 315, 124, a partir das imagens LORRI e Ralph/MVIC da equipe New Horizons (NASA/JHUAPL/SwRI/LPI), distribuída pelo USGS Astrogeology Science Center. Mapa de normais assado pelo app.',
    'Topography: Schenk et al. 2018, Icarus 315, 124, from the LORRI and Ralph/MVIC imaging of the New Horizons Team (NASA/JHUAPL/SwRI/LPI), distributed by the USGS Astrogeology Science Center. Normal map baked by the app.',
  ],

  // ---- "o defeito" e "o relevo admite" (tabela `a imagem` do ASSETS)
  // A vírgula decimal do português vira PONTO aqui: "2,7 km" é "2.7 km".
  // o relevo medido da Terra (07/10/2026)
  [
    'relevo MEDIDO pelo ETOPO 2022 da NOAA, na escala real e sem exagero (no gelo polar, o topo do gelo); cada texel de ~4,9 km guarda a inclinação média medida a ~1,85 km; a água é um espelho, e as depressões secas abaixo do mar ficam no nível do mar',
    "relief MEASURED by NOAA's ETOPO 2022, at real scale and with no exaggeration (on the polar ice, the top of the ice); each ~4.9 km texel holds the mean slope measured at ~1.85 km; the water is a mirror, and the dry depressions below sea level sit at sea level",
  ],
  [
    'a sombra das montanhas, em seis azimutes, é assada do mesmo relevo MEDIDO (ETOPO 2022 da NOAA) na escala real, sem exagero, com o horizonte medido sobre as células de ~1,85 km da fonte e guardado como a média de cada texel de 4096 px (~9,8 km); a sombra é PARCIAL, a fração da célula que fica na sombra, por uma lei tirada dos próprios dados (a dispersão dos horizontes finos cresce com a média); a água é um espelho, como na normal: o oceano, o Cáspio, o Mar Morto e as depressões secas no nível do mar, e os cinco lagos com fundo no nível da água',
    "the mountain shadow, in six azimuths, is baked from the same MEASURED relief (NOAA's ETOPO 2022) at real scale, with no exaggeration, with the horizon measured on the source's ~1.85 km cells and stored as the mean of each 4096 px texel (~9.8 km); the shadow is PARTIAL, the fraction of the cell in shadow, by a law drawn from the data itself (the spread of the fine horizons grows with their mean); the water is a mirror, as in the normal map: the ocean, the Caspian, the Dead Sea, and the dry depressions at sea level, and the five lakes with beds at their water level",
  ],
  [
    'mosaico real da Dawn, mas fotografado no filtro claro: a cor é um tingimento uniforme do app, e o polo sul, que a sonda pegou em noite polar, foi preenchido com a média da faixa de latitude vizinha',
    'a real Dawn mosaic, but shot through the clear filter: the color is a uniform tint applied by the app, and the south pole, which the spacecraft caught in polar night, was filled in with the average of the neighboring latitude band',
  ],
  [
    '720×360, só a névoa laranja: o mosaico Cassini de mais resolução mostra emendas de longitude na esfera e não entrou',
    '720×360, the orange haze and nothing else: the higher-resolution Cassini mosaic shows longitude seams on the sphere and did not make it in',
  ],
  // item 147 — as cinco de Urano (uma frase só) e Tritão
  [
    'o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida',
    'the whole map is a generative-AI redraw: the south follows the Voyager 2 mosaic (1986), the north, never seen, is invented — nothing here is a measurement',
  ],
  [
    'só o hemisfério sul foi fotografado (Voyager 2, 1986): o norte, nunca visto, entra liso, no tom médio do que a sonda viu',
    'only the southern hemisphere was photographed (Voyager 2, 1986): the north, never seen, comes in flat, in the mean tone of what the probe saw',
  ],
  [
    'a Voyager 2 fotografou cerca de 40 % de Tritão (1989): o resto, nunca visto, entra liso, no tom médio do que a sonda viu',
    'Voyager 2 photographed about 40 % of Triton (1989): the rest, never seen, comes in flat, in the mean tone of what the probe saw',
  ],
  // item 151 — os seis sem foto de superfície (uma frase só)
  [
    'não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida',
    'there is no photo of the surface: the map is a generative-AI illustration from the known facts (size, albedo, color, craters seen from afar) — nothing here is a measurement',
  ],
  [
    'é o topo de nuvens, não o chão; as marcas são as que aparecem no ultravioleta, com menos contraste e em tom creme: a olho nu as nuvens são quase lisas; só a cor média é medida',
    'this is the cloud tops, not the ground; the markings are the ones seen in ultraviolet, with less contrast and in a cream tone: to the eye the clouds are almost smooth; only the mean color is measured',
  ],
  // 01/01/2027 — Urano e Netuno pelo Hubble; Jápeto com os dois mosaicos
  [
    'o tom de cada latitude vem dos mapas do Hubble de outubro de 2026, em três cores; o Hubble só vê o norte, e o sul repete o último tom medido',
    'the tone at each latitude comes from Hubble maps taken in October 2026, in three colors; Hubble only sees the north, and the south repeats the last measured tone',
  ],
  [
    'o tom de cada latitude vem dos mapas do Hubble de agosto de 2026; a grande mancha escura e as nuvens são um desenho das que a Voyager viu em 1989 e que já sumiram; acima de 47° norte o tom é repetido',
    'the tone at each latitude comes from Hubble maps taken in August 2026; the great dark spot and the clouds are a drawing of those Voyager saw in 1989, now gone; above 47° north the tone is repeated',
  ],
  [
    'foto em cinza, tingida com a cor medida: os tons largos vêm do mosaico da Cassini de Paul Schenk, com a diferença entre os dois lados esticada até a medida, e o desenho fino, do mosaico da USGS, com o contraste ajustado pelo app',
    'gray photograph, tinted with the measured color: the broad tones come from Paul Schenk’s Cassini mosaic, with the difference between the two sides stretched to the measured one, and the fine detail from the USGS mosaic, with contrast adjusted by the app',
  ],
  // 31/12/2026 — o gelo de Marte com o piso do vermelho da régua
  [
    'foto da Viking com a cor média do planeta medida; no gelo e nas manchas mais neutras (2,4 % da área) o vermelho foi reposto por uma conta do app, para o gelo sair branco como na foto; o tom exato do gelo não foi medido',
    "Viking photo with the planet's measured mean color; on the ice and the most neutral patches (2.4 % of the area) the red was restored by a calculation in the app, so the ice comes out white as in the photo; the exact tone of the ice has not been measured",
  ],
  // 13/10/2026 — Encélado com o relevo assado do DEM de 200 m e o polo sul do SPC de 100 m (R4)
  [
    'relevo medido: 82 % pelo DEM de 200 m (Schenk & McKinnon 2024) e 2 % pelo modelo de 100 m do polo sul (Park et al. 2024); 5 % inventado com pedaços dele; 10 % alisado; 0,6 % derivado das fotos',
    'relief measured: 82 % by the 200 m DEM (Schenk & McKinnon 2024), 2 % by the 100 m south pole model (Park et al. 2024); 5 % invented from pieces of it; 10 % smoothed; 0.6 % derived from photos',
  ],
  // 17/10/2026 — Mimas, Tétis e Dione: o SPC de 2025 assado em casa (a mesma frase na altura e na normal, outra nos dois horizontes)
  [
    'medido pelo modelo de forma da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e fica liso: aparece a bacia de Herschel, não as crateras pequenas',
    'measured by the Cassini shape model (SPC, 2025); anything smaller than ~2.2 km is not in the model and stays smooth: the Herschel basin shows, the small craters do not',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e não faz sombra',
    'the shadow, in six azimuths, is baked from the shape measured by the Cassini model (SPC, 2025); anything smaller than ~2.2 km is not in the model and casts no shadow',
  ],
  [
    'medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 4,8 % da superfície; no resto, o que é menor que ~6 km não está no modelo e fica liso',
    'measured by the Cassini shape model (SPC, 2025), with 4 regional models of 235–405 m on 4.8% of the surface; elsewhere, anything smaller than ~6 km is not in the model and stays smooth',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 4,8 % da superfície; no resto, o que é menor que ~6 km não faz sombra',
    'the shadow, in six azimuths, is baked from the shape measured by the Cassini model (SPC, 2025) and from 4 regional models on 4.8% of the surface; elsewhere, anything smaller than ~6 km casts no shadow',
  ],
  [
    'medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não está no modelo e fica liso',
    'measured by the Cassini shape model (SPC, 2025), with 4 regional models of 235–405 m on 3.9% of the surface; elsewhere, anything smaller than ~6.4 km is not in the model and stays smooth',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não faz sombra',
    'the shadow, in six azimuths, is baked from the shape measured by the Cassini model (SPC, 2025) and from 4 regional models on 3.9% of the surface; elsewhere, anything smaller than ~6.4 km casts no shadow',
  ],
  [
    'relevo MEDIDO pela Cassini nas escalas acima de ~30 km; as crateras menores estão onde a foto da Cassini as mostra, mas a profundidade, a borda e o desgaste delas são ESTIMADOS por uma regra pelo tamanho; as escarpas finas estão só na cor, não no relevo',
    'relief MEASURED by Cassini at scales above ~30 km; the smaller craters sit where the Cassini image shows them, but their depth, rim, and wear are ESTIMATED by a rule from their size; the fine scarps are only in the color, not in the relief',
  ],
  [
    'não existe mapa de altura medido de Jápeto: o relevo é INVENTADO pelo app, ancorado no medido — a crista, de até 20 km, e as crateras estão onde o catálogo da IAU e as fotos da Cassini mostram; o perfil da crista, a profundidade das crateras e o chão liso são inventados',
    'no measured height map of Iapetus exists: the relief is INVENTED by the app, anchored on measurements — the ridge, up to 20 km high, and the craters sit where the IAU catalog and the Cassini images show them; the ridge profile, the crater depths, and the smooth ground are invented',
  ],
  // item 134/S3 → relevo medido de Hipérion (23/09/2026)
  [
    'não existe mapa de cor de Hipérion publicado (ela gira de modo caótico): o mapa é uma pintura por IA generativa sobre o relevo medido, com uma mancha em estrela apagada e as encostas íngremes clareadas pelo app — nada na cor é medida',
    'there is no published color map of Hyperion (it spins chaotically): the map is a generative-AI painting over the measured relief, with one star-shaped blotch erased and the steep slopes brightened by the app — nothing in the color is a measurement',
  ],
  [
    'a forma é medida pela Cassini, mas os 3.488 poços cavados nela não são: saem das manchas escuras da pintura por IA',
    'the shape is measured by Cassini, but the 3,488 pits carved into it are not: they come from the dark spots of the AI painting',
  ],
  // item 226 — o horizonte de Hipérion (a mesma frase nos dois canais)
  [
    'a sombra, em seis azimutes, é assada da forma medida pela Cassini, mas a dos 3.488 poços não é medida: eles saem das manchas escuras da pintura por IA',
    'the shadow, in six azimuths, is baked from the shape measured by Cassini, but that of the 3,488 pits is not measured: they come from the dark spots of the AI painting',
  ],
  // 08/10/2026 — Pã: forma medida, relevo fino das fotos onde elas veem e
  // inventado no resto (a mesma frase na altura e na normal)
  [
    'não existe mapa de cor de Pã publicado: a cor é uma pintura por IA generativa, calibrada pelo espectro medido pela Cassini; o claro e escuro vem de 28 fotos da Cassini nos 40,5 % da superfície que elas veem — no resto, é o da pintura',
    "there is no published color map of Pan: the color is a generative-AI painting, calibrated to the spectrum measured by Cassini; the light and dark detail comes from 28 Cassini images on the 40.5% of the surface they see — elsewhere, it is the painting's",
  ],
  [
    'a forma é medida pela Cassini; o relevo fino vem de 28 fotos, que cobrem 40,5 % da superfície, e no resto, que nenhuma foto viu de dia, é INVENTADO por código; das 14 crateras, só 4 são reais — as outras 10 foram postas pela densidade medida',
    'the shape is measured by Cassini; the fine relief comes from 28 images, which cover 40.5% of the surface, and on the rest, which no image saw in daylight, it is INVENTED by code; of the 14 craters, only 4 are real — the other 10 were placed at the measured density',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que só é medido pelas fotos em 40,5 % da superfície: no resto ele é INVENTADO, e 10 das 14 crateras foram postas pela densidade medida',
    'the shadow, in six azimuths, is baked from the shape measured by Cassini and from the fine relief, which is measured by the images on only 40.5% of the surface: on the rest it is INVENTED, and 10 of the 14 craters were placed at the measured density',
  ],
  // 17/10/2026 — Prometeu: a pintura por IA (o tom largo e o fino atenuado),
  // a cor e o brilho por hemisfério medidos, sem as fotos da Cassini
  [
    'não existe mapa de cor de Prometeu publicado: o claro e escuro é uma pintura por IA generativa, o tom largo com o detalhe fino bem atenuado; a cor e o brilho de cada hemisfério são os medidos pela Cassini; as fotos da Cassini ainda não entram na cor',
    'there is no published color map of Prometheus: the light and dark is a generative-AI painting, the broad tone with the fine detail strongly toned down; the color and the brightness of each hemisphere are the ones measured by Cassini; the Cassini images do not yet enter the color',
  ],
  // 17/10/2026 — Dafnis (e Prometeu e Jano, até o relevo fino v6): a forma
  // medida inteira
  [
    'a forma inteira, medida pelo modelo de Thomas, Joseph & Ansty (Cassini, ~27 mil placas), suavizada a 1° de arco: o relevo mais fino que o modelo fica liso, sem nada inventado',
    'the whole shape, measured by the Thomas, Joseph & Ansty model (Cassini, ~27 thousand plates), smoothed to 1° of arc: relief finer than the model stays smooth, with nothing invented',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pela Cassini (Thomas, Joseph & Ansty), suavizada a 1° de arco: o relevo mais fino que o modelo não faz sombra',
    'the shadow, in six azimuths, is baked from the shape measured by Cassini (Thomas, Joseph & Ansty), smoothed to 1° of arc: relief finer than the model casts no shadow',
  ],
  // 17/10/2026 — Dafnis: a pintura por IA quase uniforme, as cristas no lugar
  // medido, a cor do corpo inteiro
  [
    'não existe mapa de cor de Dafnis publicado: o claro e escuro é uma pintura por IA generativa, quase uniforme, com as cristas um pouco mais claras onde o relevo medido as põe; a cor é a medida pela Cassini para o corpo inteiro',
    'there is no published color map of Daphnis: the light and dark is a generative-AI painting, nearly uniform, with the ridges slightly brighter where the measured relief puts them; the color is the one Cassini measured for the whole body',
  ],
  // 17/10/2026 — Atlas: a pintura por IA com a cor medida, o relevo fino das
  // fotos onde elas veem e só a forma medida no resto
  [
    'não existe mapa de cor de Atlas publicado: a cor é uma pintura por IA generativa, com a cor medida pela Cassini; o claro e escuro fino vem de 14 fotos da Cassini nos 38,3 % da superfície que elas veem — no resto, é o da pintura',
    "there is no published color map of Atlas: the color is a generative-AI painting, with the color measured by Cassini; the fine light and dark detail comes from 14 Cassini images on the 38.3% of the surface they see — elsewhere, it is the painting's",
  ],
  [
    'a forma é medida pela Cassini; o relevo fino vem de 14 fotos, que cobrem 38,3 % da superfície; no resto fica só a forma medida, lisa, sem relevo nem cratera inventados',
    'the shape is measured by Cassini; the fine relief comes from 14 images, which cover 38.3% of the surface; elsewhere only the measured shape remains, smooth, with no invented relief or crater',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 38,3 % da superfície; no resto, só a forma medida faz sombra',
    'the shadow, in six azimuths, is baked from the shape measured by Cassini and from the fine relief, which comes from the images on 38.3% of the surface; elsewhere, only the measured shape casts shadow',
  ],
  // 17/10/2026 — Jano e Epimeteu: a cor medida com o tom largo das fotos e da
  // pintura; o relevo fino das duas (e o de Prometeu) vem mais abaixo, no v6
  [
    'não existe mapa de cor de Jano publicado: a cor é a medida pela Cassini; o claro e escuro largo vem de 6 fotos da Cassini nos 26,6 % da superfície que elas veem e, no resto, de uma pintura por IA generativa, só no tom largo; o brilho de cada hemisfério é o medido',
    'there is no published color map of Janus: the color is the one measured by Cassini; the broad light and dark comes from 6 Cassini images on the 26.6% of the surface they see and, elsewhere, from a generative-AI painting, only in the broad tone; the brightness of each hemisphere is the measured one',
  ],
  [
    'não existe mapa de cor de Epimeteu publicado: a cor é a medida pela Cassini; o claro e escuro largo vem de 5 fotos da Cassini nos 34 % da superfície que elas veem e, no resto, de uma pintura por IA generativa, só no tom largo; o brilho de cada hemisfério é o medido',
    'there is no published color map of Epimetheus: the color is the one measured by Cassini; the broad light and dark comes from 5 Cassini images on the 34% of the surface they see and, elsewhere, from a generative-AI painting, only in the broad tone; the brightness of each hemisphere is the measured one',
  ],
  // 17/10/2026 — Jano, Epimeteu e Prometeu, o relevo fino v6: a forma medida,
  // as crateras marcadas a olho nas fotos e as demais inventadas com a
  // contagem e o desgaste medidos na própria lua
  [
    'forma medida pela Cassini (Thomas, Joseph & Ansty); 150 crateras marcadas a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Jano',
    'shape measured by Cassini (Thomas, Joseph & Ansty); 150 craters marked by eye on the Cassini images go in their place; the rest are invented with the crater count and wear measured on Janus',
  ],
  [
    'forma medida pela Cassini (Thomas, Joseph & Ansty); 305 crateras e 5 sulcos marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Epimeteu',
    'shape measured by Cassini (Thomas, Joseph & Ansty); 305 craters and 5 grooves marked by eye on the Cassini images go in their place; the rest are invented with the crater count and wear measured on Epimetheus',
  ],
  [
    'forma medida pela Cassini (Thomas, Joseph & Ansty); 137 crateras, 2 vales e 1 escarpa marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Prometeu',
    'shape measured by Cassini (Thomas, Joseph & Ansty); 137 craters, 2 valleys and 1 scarp marked by eye on the Cassini images go in their place; the rest are invented with the crater count and wear measured on Prometheus',
  ],
  [
    'a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel',
    'the shadow, in six azimuths, is baked from the relief above (measured shape, craters from the images and invented ones), without the pits smaller than one texel',
  ],
  // 17/10/2026 — Pandora: a cor e os hemisférios medidos, o tom largo da
  // pintura, o relevo fino das fotos onde elas veem e inventado no resto
  // (retalhos do relevo das fotos dela, a receita de Pã), sem cratera posta
  [
    'não existe mapa de cor de Pandora publicado: a cor e o brilho de cada hemisfério são os medidos pela Cassini; o tom largo é uma pintura por IA generativa e o claro e escuro fino vem de 26 fotos da Cassini nos 49,1 % da superfície que elas veem',
    'there is no published color map of Pandora: the color and the brightness of each hemisphere are the ones measured by Cassini; the broad tone is a generative-AI painting and the fine light and dark detail comes from 26 Cassini images on the 49.1% of the surface they see',
  ],
  [
    'a forma é medida pela Cassini; o relevo fino vem de 26 fotos nos 49,1 % da superfície que elas veem e, no resto, é INVENTADO por código, copiando em retalhos o relevo das fotos de Pandora; nenhuma cratera foi posta',
    'the shape is measured by Cassini; the fine relief comes from 26 images on the 49.1% of the surface they see and, elsewhere, is INVENTED by code, copying in patches the relief of the Pandora images; no crater was placed',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 49,1 % da superfície; no resto, ele é INVENTADO com retalhos do relevo das fotos de Pandora',
    'the shadow, in six azimuths, is baked from the shape measured by Cassini and from the fine relief, which comes from the images on 49.1% of the surface; elsewhere, it is INVENTED with patches of the relief from the Pandora images',
  ],
  // 16/10/2026 — Fobos e Deimos: forma medida (a altura), relevo fino medido
  // só em parte (a normal e os dois horizontes)
  [
    'a forma inteira, medida pelo modelo de Gaskell (3,1 milhões de placas, NASA PDS); o relevo fino não mora aqui, mora na luz',
    'the whole shape, measured by the Gaskell model (3.1 million plates, NASA PDS); the fine relief does not live here, it lives in the lighting',
  ],
  [
    'a forma, medida pelo modelo de Thomas (Viking, grade de 5°), suavizada a 2° e com ~10 % interpolado entre as medidas; o relevo fino não mora aqui, mora na luz',
    'the shape, measured by the Thomas model (Viking, 5° grid), smoothed to 2° with ~10% interpolated between measurements; the fine relief does not live here, it lives in the lighting',
  ],
  [
    'a foto do Viking (mosaico global da USGS, 40 pixels por grau), em cinza, cobre 99,6 % do corpo; a cor é tingida pelo app a partir do albedo e das razões de cor medidos',
    'the Viking photograph (USGS global mosaic, 40 pixels per degree), in gray, covers 99.6% of the body; the color is tinted by the app from the measured albedo and color ratios',
  ],
  [
    'relevo fino (35–140 m), por área: 21 % medido (Gaskell), 41 % derivado das fotos do Viking (crateras e poços), 38 % inventado com as estatísticas de Fobos; os sulcos estão só na imagem, sem relevo',
    "fine relief (35–140 m), by area: 21% measured (Gaskell), 41% derived from the Viking images (craters and pits), 38% invented with Phobos's own statistics; the grooves are only in the image, not in the relief",
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida (Gaskell) e do relevo fino, que por área é 21 % medido, 41 % derivado das fotos do Viking e 38 % inventado com as estatísticas de Fobos',
    "the shadow, in six azimuths, is baked from the measured shape (Gaskell) and the fine relief, which by area is 21% measured, 41% derived from the Viking images and 38% invented with Phobos's own statistics",
  ],
  [
    '14 % é foto nítida do Viking, 79 % é foto vista só de longe com o detalhe fino pintado por IA a partir de números medidos, 7 % (a faixa nunca vista de perto) é pintura por IA; a cor segue as medidas',
    '14% is a sharp Viking photograph, 79% is a photograph seen only from afar with the fine detail painted by AI from measured numbers, 7% (the strip never seen up close) is an AI painting; the color follows the measurements',
  ],
  [
    'relevo fino (20–80 m), por área: 0 % medido, 13 % derivado da foto nítida do Viking, 87 % inventado com a densidade de crateras de Deimos e a profundidade das de Fobos, pois Deimos não tem relevo fino medido',
    "fine relief (20–80 m), by area: 0% measured, 13% derived from the sharp Viking photograph, 87% invented with Deimos's crater density and the depth of Phobos's craters, since Deimos has no measured fine relief",
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida (Thomas) e do relevo fino, que por área é 13 % derivado da foto nítida e 87 % inventado, com a profundidade das crateras vinda de Fobos',
    'the shadow, in six azimuths, is baked from the measured shape (Thomas) and the fine relief, which by area is 13% derived from the sharp photograph and 87% invented, with the crater depth taken from Phobos',
  ],
  [
    'topografia real do LRO reamostrada para 4096 px: cada texel cobre ~2,7 km, então o que a luz desenha é a cratera, não a pedra dentro dela',
    'real LRO topography resampled to 4096 px: each texel covers ~2.7 km, so what the light draws is the crater, not the rock inside it',
  ],
  [
    'topografia real da MESSENGER reamostrada de 665 m para 4096 px: cada texel cobre ~3,7 km, e a média de latitude usou 2 das 5,6 linhas de origem',
    'real MESSENGER topography resampled from 665 m to 4096 px: each texel covers ~3.7 km, and the latitude average used 2 of the 5.6 source rows',
  ],
  [
    'topografia real do MOLA a 16 pixels por grau: cada texel cobre ~5,2 km, então o que a luz desenha é o vulcão e o cânion, nunca a duna',
    'real MOLA topography at 16 pixels per degree: each texel covers ~5.2 km, so what the light draws is the volcano and the canyon, never the dune',
  ],
  [
    'topografia real da Dawn reamostrada de 137 m para 4096 px: cada texel cobre 0,73 km, o mais fino do app, e a média de latitude usou 2 das 5,3 linhas de origem',
    'real Dawn topography resampled from 137 m to 4096 px: each texel covers 0.73 km, the finest in the app, and the latitude average used 2 of the 5.3 source rows',
  ],
  // 01–02/10/2026 — o relevo da New Horizons: medido em menos da metade do
  // globo, inventado por código no resto (PLAN-RELEVO.md)
  [
    'topografia real da New Horizons em menos da metade do globo, o hemisfério do sobrevoo e a calota norte; o resto é relevo INVENTADO por código, com pedaços do terreno medido postos pelo mapa geológico e as crateras do catálogo no lugar; o sul é palpite',
    'real New Horizons topography on less than half the globe, the flyby hemisphere and the north cap; the rest is relief INVENTED by code, with pieces of measured terrain placed by the geological map and the catalog craters in place; the south is a guess',
  ],
  [
    'topografia real da New Horizons só no hemisfério voltado para Plutão, menos da metade do globo; o resto é relevo INVENTADO por código, com pedaços do terreno medido postos por um mapa de terrenos que é palpite e as crateras do catálogo no lugar; o sul é palpite',
    'real New Horizons topography only on the Pluto-facing hemisphere, less than half the globe; the rest is relief INVENTED by code, with pieces of measured terrain placed by a terrain map that is a guess and the catalog craters in place; the south is a guess',
  ],

  // ---- "a forma" (tabela `a forma` do ASSETS) ----------------------
  [
    'esfera do raio médio, sem malha: a forma irregular do DAMIT existe publicada e o app ainda não a carrega',
    'a sphere of the mean radius, no mesh: the irregular shape from DAMIT is published, and the app does not load it yet',
  ],
  [
    'elipsoide, sem malha: a forma irregular medida por ocultação existe publicada e o app ainda não a carrega',
    'an ellipsoid, no mesh: the irregular shape measured by occultation is published, and the app does not load it yet',
  ],
  [
    'geometria esculpida por código a partir das dimensões Cassini — não é medida ponto a ponto: as crateras são procedurais',
    'geometry sculpted by code from the Cassini dimensions — not measured point by point: the craters are procedural',
  ],
  // 16/10/2026 — Fobos e Deimos saem do elipsoide: a forma é medida, e a
  // nota diz a proporção
  [
    '100 % medida pelo modelo de forma de Gaskell (3,1 milhões de placas, NASA PDS), posto sobre o elipsoide da IAU',
    '100% measured by the Gaskell shape model (3.1 million plates, NASA PDS), laid over the IAU ellipsoid',
  ],
  [
    '~90 % medida pelo modelo de forma de Thomas (Viking; grade de 5°, suavizada a 2°) e ~10 % interpolada entre as medidas',
    '~90% measured by the Thomas shape model (Viking; 5° grid, smoothed to 2°) and ~10% interpolated between measurements',
  ],
  // 16/10/2026 — Vesta sai do elipsoide: forma medida (SPC da Dawn), relevo fino
  // do DTM da DLR e foto F2 corrigida, cada canal com as partes
  [
    'modelo de forma da equipe de gravidade da Dawn (Park et al., NASA, 12,6 milhões de placas, ~0,4 km): 97,9 % da área tem foto; na calota norte, nunca vista (2,1 %), vale a forma grande do próprio modelo, sem foto',
    'shape model of the Dawn gravity team (Park et al., NASA, 12.6 million plates, ~0.4 km): 97.9% of the area has photographs; on the north cap, never seen (2.1%), the large shape of the model itself holds, with no photograph',
  ],
  [
    'a forma inteira, medida pelo modelo da equipe de gravidade da Dawn (Park et al., NASA) em 97,9 % da área; na calota norte, nunca vista (2,1 %), é a forma grande do próprio modelo, sem foto; o relevo fino não mora aqui, mora na luz',
    'the whole shape, measured by the model of the Dawn gravity team (Park et al., NASA) over 97.9% of the area; on the north cap, never seen (2.1%), it is the large shape of the model itself, with no photograph; the fine relief does not live here, it lives in the lighting',
  ],
  [
    'foto da Dawn corrigida pela DLR, sem sombra assada: a luz vem da forma e do relevo medidos, conferida contra fotos da Dawn; o inventado é terreno medido posto na calota norte e pintura por IA em fundos de cratera em sombra',
    'Dawn photograph corrected by the DLR, with no baked shadow: the light comes from the measured shape and relief, checked against Dawn photographs; the invented part is measured terrain placed on the north cap and AI painting in shadowed crater floors',
  ],
  [
    'relevo fino (mapa de altura da DLR, 64 pixels por grau), por área: 97,4 % medido (Preusker et al.), 0,4 % liso nos fundos de cratera em sombra (só a forma), 2,1 % inventado: terreno medido de Vesta posto na calota norte nunca vista, a medida é real e o lugar não',
    'fine relief (DLR height map, 64 pixels per degree), by area: 97.4% measured (Preusker et al.), 0.4% smooth in the floors of craters in shadow (shape only), 2.1% invented: measured terrain from Vesta placed on the never-seen north cap, the measurement is real and the place is not',
  ],
  [
    'a sombra, em seis azimutes, é assada da forma medida (Dawn) e do relevo fino, que por área é 97,4 % medido (DLR), 0,4 % liso nos fundos de cratera em sombra e 2,1 % inventado: terreno medido de Vesta posto na calota norte nunca vista',
    'the shadow, in six azimuths, is baked from the measured shape (Dawn) and the fine relief, which by area is 97.4% measured (DLR), 0.4% smooth in the floors of craters in shadow and 2.1% invented: measured terrain from Vesta placed on the never-seen north cap',
  ],
]);

/**
 * O PAR BILÍNGUE de uma frase da confissão. Falta de tradução LANÇA: a
 * alternativa seria emitir o português no campo inglês, e uma ficha em
 * inglês com uma linha em português é pior do que não publicar.
 *
 * `onde` entra só para a mensagem apontar a tabela que precisa da linha.
 */
export function bilingue(texto, onde) {
  if (texto === null || texto === undefined) return texto;
  const en = EM_INGLES.get(texto);
  if (en === undefined) {
    throw new Error(
      `scripts/data/atlas/texturas-em-ingles.mjs: sem inglês para ${onde} — ` +
        `"${texto}". O português é a CHAVE: frase nova (ou reescrita) precisa ` +
        'da linha correspondente aqui.'
    );
  }
  return { pt: texto, en };
}
