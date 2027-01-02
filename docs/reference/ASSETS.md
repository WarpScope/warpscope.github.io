# ASSETS — negativos medidos

Fonte única dos vereditos da bancada (`scripts/visual/bancada-assets.html`,
D4). Textura que perdeu fica aqui para não renascer. Resolução é o pixel
contado, nunca o nome do arquivo.

## O brilho e a cor de todo mapa — a régua (R2, 10/10/2026)

Todo `map` de corpo que reflete luz, menos a Terra, sai da cadeia pela
MESMA função, e os níveis por corpo que as seções abaixo contavam (a
graduação das luas de Saturno, o ganho das ilustrações por IA, a tinta de
Ceres, o nível de Europa) não existem mais. A conta mora em
`scripts/data/atlas/regua-dos-mapas.mjs`, os números em
`src/lib/atlas/reguaDosMapas.ts` e a literatura deles em
`MEDIDAS-DOS-CORPOS.md`: a média de G do mapa, ponderada pela área, é p0 —
o albedo geométrico sem o pico de oposição —; a cor são as razões B/G e R/G
medidas (`matiz: 'foto'` guarda a variação de cor da foto e só move a
média; `'tinta'` faz o mapa virar luminância × uma tinta medida); e, onde o
mapa estouraria, o contraste se comprime por γ (`tex' = g·tex^γ`), nunca a
média. **Confessado, uma vez e para todos:** o app desenha o disco em fase
cheia com 2/3 do albedo geométrico, porque as superfícies dele são Lambert
ou Lommel-Seeliger com a textura como albedo; a razão entre dois corpos é
exata.

## Titã — mosaico Cassini não entra

Incumbente da casa: NASA 3D Resources, **720×360**, 49 KB, névoa
laranja. O mosaico Cassini/VIMS (candidato da bancada, ~3,6 MB com
Europa) mostra **emendas de longitude** na esfera (a costura 0/360 do
WRAP) e é monocromático no produto USGS sem crédito redigido no
momento do julgamento. A bancada não promoveu. Fica pendente: crédito
USGS redigido + emendas tratadas.

## Europa — o mosaico USGS entrou, com a cor inferida (item 230)

Incumbente ATÉ o item 230: NASA 3D Resources, **1440×720**, 611 KB, mono
declarado — era o próprio mosaico USGS em cinza, reduzido e com o contraste
esticado (as linhas saíam pretas). O mosaico de mais resolução (USGS
Astrogeology, Voyager–Galileo SSI, **19631×9816**, 500 m, domínio público)
tinha ficado de fora pelas **68 linhas pretas de no-data** sobre a calota
sul: sem preenchimento, o WRAP faria um anel negro no polo. Agora entra, a
**4096×2048**, pela cadeia (`baixa-texturas.mjs`, fonte no cache
`.cache/europa/` com sha256 pinado), e o que a casa faz com ele é:

- redução por média de área só do que tem dado (o vazio não escurece a
  borda) e meia volta (a borda esquerda do mosaico está em 0°E);
- a calota sul sem imagem (borda irregular de −77° a −84°) preenchida
  coluna a coluna com a média da última faixa de 1° com dado, indo à média
  do anel no polo — inventada e confessada; sai acastanhada, porque a
  última faixa é mais escura;
- o nível e a cor média, os da régua (§ no topo), depois da cor inferida —
  o ganho que levava a média à do mapa antigo saiu na R2;
- a **cor inferida do brilho** (`cor-europa.mjs`, receita (a), tom
  meio-termo — a palavra do dono em 07/10/2026, pela prancha do E0): não
  existe mapa global em cor de Europa com licença livre (busca de
  06/10/2026). Dois componentes medidos na foto em cor da Galileo PIA19048
  (hemisfério anti-Júpiter, ~20 % do globo) — a planície de gelo claro,
  quase neutra, e o material escuro avermelhado de manchas, linhas e margens
  de banda (Clark 1998: um componente só) — misturados pela fração que o
  brilho de cada ponto dá; mais o amarelado do hemisfério traseiro (medido:
  +12,6 em b* rumo a 90°E; o PIA00502 dá +12,1) e os polos mais brancos. O
  hemisfério dianteiro (205→352°E) não tem cor em foto nenhuma: lá é
  extrapolação pura. A mistura guiada pelo brilho explica cerca de metade da
  cor real medida (RMS de a*b* 5,9 contra 8,4 da cor constante).

O map.jpg só é gravado com o sha256 do RGB aprovado (`7fdfde13…6f88`, o
candidato `a-meio` do E1 com o nível da régua, R2, 10/10); a prova por hash é
`capturas/europa-japeto/ferramentas/prova-cadeia-europa.mjs`.

## Ceres — o inventado saiu (item 141, 3ª fase)

Incumbente ATÉ 03/09: Solar System Scope `2k_ceres_fictional`,
**2048×1024**, CC BY 4.0 — a fonte **admitia** que o mapa era inventado.
Era a única textura da casa cuja própria origem se declarava ficção, e ela
**perdeu**: no lugar entrou o mosaico global real da Framing Camera da Dawn
(`Ceres_Dawn_FC_DLR_global_20ppd_Oct2015`, DLR via USGS Astrogeology,
7383×3691, 27 MB, domínio público), entregue a **4096×2048**. O que a casa
fez com ele está na seção do relevo, abaixo: giro de 180°, tingimento
uniforme e preenchimento do polo sul. O mapa inventado não volta.

## 2k sem licença no doador (não atravessaram)

O doador servia Júpiter canônico, Urano, Titã incumbente e Europa
ativa **sem linha de licença**. A casa não os copiou. Júpiter
cá é SSS CC BY 4.0 (o `8k_jupiter` mede **4096** px — o nome
mente) e Urano, o Hubble (abaixo). Titã cá é NASA 3D, e Europa o mosaico USGS (acima). O “candidato de Júpiter”
do doador era um mapa **de Io** (NASA 3D Io B).

## Vênus, Urano, Netuno e Jápeto — imagens refeitas (item 230, 01/01/2027)

As contas estão em `capturas/quatro-mundos-0101/ferramentas/`; o resultado de
cada uma é a fonte local em `scripts/data/atlas/fonte/`, e a régua passa por cima.

- **Urano e Netuno** (`uranus-hubble.jpg`, `neptune-hubble.jpg`, 2048×1024): o
  tom por latitude dos mapas globais do Hubble (OPAL, doi:10.17909/T9G593, CC BY
  4.0; F467M, F547M e F657N; Netuno em 31/08/2026, Urano em 19/10/2026). Urano
  ganhou a calota norte clara. Em Netuno saíram as faixas lilás e turquesa, que
  eram do tratamento; a mancha e as nuvens de 1989 são as do SSS, com a cor nova.
- **Vênus** (`venus-nuvens.jpg`, 4096×2048): o mapa do SSS com 45, 55 e 85 % do
  contraste em vermelho, verde e azul. As marcas são do ultravioleta (Coffeen
  1971, doi:10.1017/S0074180900102657).
- **Jápeto** (`iapetus-mosaico.jpg`, 3840×1920): o tom do mosaico de Schenk
  (acima de ~60 px) e o desenho do mosaico da USGS (783 m), deslocado até 55 px
  para cair no lugar do nosso. Some o recorte reto. O relevo não mudou.

## GLB/OBJ — pipeline de malha irregular

`Haumea_1_1000.glb` (NASA), `Pallas_DAMIT_101.obj`,
`Hygiea_DAMIT_4392.obj` (DAMIT CC BY 4.0): licença fecha; a casa não
tem `GLTFLoader`/`OBJLoader`. F7 renderiza elipsoide BODY_AXES + LS.
Pendência **P-F7-MESH**. Vesta saiu dela em 16/10/2026: a forma medida
da Dawn entra como mapa de altura, sem malha (seção do relevo, abaixo).

## Licenças vivas

A autoridade de textura da casa é `public/data/atlas/texturas.json`
(crédito por linha). Sem licença documentada não entra. O inventário
do repositório atlas-orbital não vale aqui.

## Perfil radial do anel de Saturno (item 134)

- `public/data/atlas/anel-saturno-perfil.bin` (8.192 B, 2048 × RGBA8: cor
  da partícula + opacidade) — **modelo de anéis
  de Björn Jónsson** (Voyager PPS + Cassini, via o PDS Ring-Moon Systems
  Node; 13.177 amostras a 5 km, 74.510–140.390 km), reamostrado em 2.048
  caixas sobre 66.900–140.500 km. Trazidos do projeto Saturn do dono
  (https://github.com/fgferre/Saturn, `scripts/bake-rings.mjs`), que os
  credita no `NOTICE` **sem linha de licença**. Uso com crédito ao autor;
  **licença não declarada pelo autor** — a base do PDS é domínio público,
  mas o modelo dele não diz. PENDÊNCIA DESTE ARQUIVO: confirmar com o
  autor (ou refazer os perfis direto do PDS) antes de publicar. Consumidor:
  `world/corpos/gigante.ts` (τ, cor e sombra do anel). O segundo binário
  dele (retro/frente/lado escuro) ficou de fora: normalizado por canal, a
  razão entre as faces se perdeu na assadura. Com ele, o canal `ring` da
  placa deixou de ser pedido por Saturno; o item 137 (04/09/2026) apagou
  o canal e os 8 arquivos de `public/textures/atlas/saturn/ring*`.
- `public/data/atlas/anel-saturno-brilho.bin` (16.384 B, 2048 × RGBA16 LE:
  retro, frente, lado sem luz; A = há dado) — os três perfis de BRILHO do
  mesmo modelo de Björn Jónsson ("A model of Saturn's rings",
  https://bjj.mmedia.is/data/s_rings/index.html), na grade do perfil acima,
  assados por `scripts/data/atlas/anel-brilho.mjs`. Fontes (sha256):
  `backscattered.txt` b7fd2a735626019565195f2107e2dc38d08c839123efe82a46e6f1ef62e2e47f,
  `forwardscattered.txt` 7ca46db8590986e17dd5159a559b4d1f58dd147da0442deb844a604d4924da67,
  `unlitside.txt` b8cf5eb1d5d34292f4b1b89d8ae0ea7c3b4d5077ff65c71f766fbb25e883b850.
  Cada perfil vem normalizado 0–1 pela fonte (a razão entre eles não está
  no dado; o nível sai do shader). É o padrão desde 14/11/2026 (`?anelb=0` devolve o anel de antes). MESMA
  PENDÊNCIA DE LICENÇA do perfil acima: o autor credita, não declara
  licença — confirmar antes de publicar.

## Os mosaicos das seis luas de Saturno (item 138)

O `map` de Mimas, Encélado, Tétis, Dione, Reia e Jápeto era o da NASA 3D
Resources, **1440×720 e MONOCROMÁTICO** (R = G = B medido, R/B = 1,000 nos
seis). Em Jápeto ele levava a dicotomia ao extremo — piso 2/255, desvio 88,8
contra 57,7 do mosaico — e era isso que o dono via como *"totalmente feio"*:
manchas pretas duras sobre branco estourado. Os seis foram trocados pelos
**mosaicos globais Cassini de Paul Schenk (PIA18434–18439,
NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute,
domínio público)**, graduados para cor natural no **projeto Saturn do dono**
(https://github.com/fgferre/Saturn, `public/textures/`) — 3840×1920 a
4096×2048, coloridos (R/B 1,04 a 1,11).

| lua | mosaico (px) | webp cinema | webp alta | webp perf. |
| --- | --- | --- | --- | --- |
| Mimas | 4096×2048 (fonte dele 6356×3178, reamostrada) | 1,03 MB | 0,42 MB | 0,15 MB |
| Encélado | 4096×2048 | 2,81 MB | 0,80 MB | 0,19 MB |
| Tétis | 3840×1920 | 2,66 MB | 0,81 MB | 0,20 MB |
| Dione | 3840×1920 | 2,32 MB | 0,69 MB | 0,16 MB |
| Reia | 4096×2048 | 2,57 MB | 0,77 MB | 0,20 MB |
| Jápeto | 3840×1920 | 1,32 MB | 0,41 MB | 0,11 MB |

Mimas veio 6356 px e foi **reamostrada para 4096** (lanczos3): a 1080 px de
disco em cinema, 4096 já dá 1,9 texel por pixel, e o 6356 custaria 108 MB de
VRAM contra 45 MB — a dose do §"alvo de pixels" existe para isso.

**A MEIA VOLTA (o defeito que a S2 trouxe sem saber).** Os mosaicos dele —
e os mapas de altura/normal assados a partir deles — usam o layout Schenk
(*"east longitude 0..360 left→right"*), com o meridiano sub-Saturno na
EMENDA; o `map` do atlas põe o sub-Saturno no MEIO. O projeto dele resolve
com `tex.offset.x = 0.5` no carregador, e o `bake-moon-relief.mjs` dele
avisa: *"pair with the runtime texture offset of 0.5"*. A S2 trouxe os
mapas de altura/normal **sem essa meia volta**, e o relevo das SEIS luas
ficou no antípoda do albedo. Medida: a bacia de Herschel está no albedo NASA
3D de Mimas em u = 0,194 (o lugar certo: 104° W dá u = 0,211) e o mínimo do
mapa de altura estava em u = 0,695 — meia volta exata. Conserto: os doze
mapas de relevo e os seis mosaicos foram **girados meia volta no próprio
arquivo** (`np.roll` de W/2), não no shader — assim toda a árvore fala UMA
convenção e nenhum corpo precisa de bandeira de layout. Depois do giro o
mínimo da altura de Mimas está em u = 0,197, e as duas Herschel (a do
mosaico e a da altura) coincidem no mesmo x quando as folhas se empilham.

**O NÍVEL E A COR.** Os mosaicos Schenk são de cor realçada em IR/UV: o
detalhe é o melhor que existe, o matiz é exagerado e o nível é baixo. Por
isso entram pela régua (§ no topo) como `tinta`: a luminância do mosaico
vezes a cor medida de cada lua, com a média no albedo medido; em Jápeto o γ
vem da razão medida entre as duas metades. A graduação por lua do projeto
dele (`GRADUACAO_DO_MOSAICO`, ganhos calibrados para outra exposição) saiu
do shader na R2.

**A LATITUDE (14/10/2026, `capturas/latitude/`).** Os seis mosaicos vêm em
latitude **planetográfica** — o ângulo da normal de um elipsoide de dois
eixos, tan φg = (a/c)²·tan φc —, e o app lê toda textura em latitude
**planetocêntrica**: cada feição saía mais perto do polo, até 4,9° em Mimas,
2,6° em Jápeto, 1,9° em Encélado, 1,3° em Tétis, 0,4° em Dione e 0,3° em Reia
(a 45°). As páginas PIA não dizem o sistema; a medida diz. Contra relevo
planetocêntrico, em janelas de sombreado: Mimas (k livre 1,1907; RMS 4,0° →
0,3°) e Tétis (1,0444; 1,0° → 0,26°) pelo mapa de altura do projeto Saturn,
Encélado (1,0675; 1,6° → 0,13°) pelo DEM de Schenk & McKinnon 2024 e pelo SPC
do polo sul (Park et al. 2024), Reia (1,0102; 0,23° → 0,05°) pelo DTM de
Weirich 2025, planetocêntrico pelo rótulo PDS. Contra as crateras do
Gazetteer da IAU — que se rotula planetográfico mas está sobre uma esfera, e se
comporta como planetocêntrico —: Dione (42 crateras, 0,53° → 0,32°) e Jápeto
(20, mediana 2,3° → 1,1°). A cadeia reamostra por área cada mosaico para a
latitude planetocêntrica antes da régua (`paraLatitudePlanetocentrica`), com
k = (a/c)² dos eixos da IAU em cinco e o medido em Reia. Os relevos de
Jápeto e de Reia, que tiram da foto as crateras (e, em Jápeto, o caminho da
crista), leem-na pela mesma função e com o mesmo k (`mapaDeCor.latitude`):
as crateras deles andaram até 34 km em Jápeto (mediana 25) e até 4 km em Reia
(mediana 3), e as bordas do relevo, que ficavam 2,4° para o polo das da cor
em Jápeto, caem nelas (`capturas/latitude/relevos/`).

**As outras fontes.** Lua, Mercúrio, Marte, Ceres e Vesta foram medidos do
mesmo jeito contra a normal do relevo medido de cada um (LOLA, MESSENGER,
MOLA, Dawn): planetocêntricos (k de 0,999 a 1,006). Ganimedes, Calisto,
Tritão, Plutão, Caronte, Umbriel, Titânia e Oberon são esferas na casa, e a
diferença não existe; Europa é quase esfera (0,1° no máximo). Ficam sem
medida, com o que custariam se fossem planetográficos: Io (0,4°), Ariel
(0,3°, a amostra da imagem gerada veio de Schenk 2020) e Miranda (1,8°).

**Os gigantes (15/10/2026, `capturas/latitude/gigantes/`).** O Júpiter do SSS
é o mosaico Cassini PIA07782 retocado, planetocêntrico pela legenda e pela
medida (k = 0,996 ± 0,013: a Mancha Vermelha a 20,2°S, o Oval BA e os ovais
do SSTB); a faixa de 35–50°S foi repintada no SSS, com ovais inventados. O
Saturno do SSS é pintado e a única marca é a calota hexagonal: a borda a
78,2° contra o jato do hexágono (75,2° planetocêntrico, García-Melendo 2011)
dá k = 1,27 ± 0,11, a 2,4σ de planetocêntrico — a cadeia o declara
planetográfico com o k dos eixos (1,229), e a escolha é por evidência, não
prova.

**A longitude da foto de Mimas (15/10/2026,
`capturas/latitude/mimas-longitude/`).** A foto estava 3,86° a oeste do
relevo (938 janelas, uniforme) e ~4° a oeste de 20 crateras do Gazetteer,
que o relevo acerta (0,1°); a cadeia a gira (`giroDeLongitudeGraus: -3.86`; −4,02° desde 17/10/2026,
medido contra o relevo novo).
Causa provável, não conferida: o meridiano antigo da IAU para Mimas.

**A casa lê mesmo em planetocêntrica desde 15/10/2026.** Até então a esfera
unitária escalada nos eixos levava a linha do mapa à latitude paramétrica
(e, no triaxial, a coluna à longitude paramétrica) — até 10° em Fobos, 3°
em Saturno, 2,5° em Mimas e Ceres; `esferaNoPlanetocentrico`
(`orientacaoNaCena.ts`) move os vértices para que cada uv caia na
lat/lon planetocêntrica (fotos antes/depois em `capturas/elipsoide/`).

## Relevo das seis luas de Saturno (item 134, S2)

Dois canais novos por lua — `height` (mapa de altura equiretangular, que
desloca o vértice) e `normal` (mapa de normais, que gira a luz) — em
1024×512, `.png` de fallback e `.webp` **sem perda**. O webp de cor (q88)
foi medido e reprovado para estes dois: no mapa de altura de Mimas erra até
8/255 (= 0,64 km de relevo falso, ~1,6 px de faceta no limbo em close) e no
de normais, 51/255. A regra vive em `scripts/data/atlas/otimiza-texturas.mjs`
(`CANAIS_DE_DADO`) e vale só para fonte PNG — desde 07/10/2026 também a
normal da Terra, que nasce PNG do relevo medido (seção própria, abaixo).

Todos vieram do **projeto Saturn do dono** (https://github.com/fgferre/Saturn,
`public/textures/relief/`) — menos o de Jápeto desde o item 230, o de Reia
desde o PLAN-REIA.md, o de Encélado desde a R4 da régua e os de Mimas, Tétis
e Dione desde 17/10/2026, que nascem nesta casa (parágrafos no fim desta
seção) —,
que os assou a partir dos modelos abaixo; as
escalas de deslocamento (`span`/`bias` como fração do raio) vêm do
`relief.json` dele e moram em `RELEVO_DA_LUA` (`world/corpos/rochoso.ts`).

| lua | topografia | licença | webp (altura + normal) |
| --- | --- | --- | --- |
| Mimas | **relevo MEDIDO, assado nesta casa** (17/10/2026) — modelo de forma SPC da Cassini (Weirich, Gaskell, Palmer & Domingue 2025, NASA PDS SBN, doi 10.26033/y8wv-r303); altura em 1024 px, normal em 4096 (parágrafo abaixo) | domínio público, **citação obrigatória** | 122 + 4156 KB |
| Tétis | **relevo MEDIDO, assado nesta casa** (17/10/2026) — modelo de forma SPC da Cassini (Weirich, Gaskell, Palmer & Domingue 2025, NASA PDS SBN, doi 10.26033/hpv0-eh61) com 4 modelos regionais de 235–405 m; altura em 1024 px, normal em 4096 (parágrafo abaixo) | domínio público, **citação obrigatória** | 183 + 5570 KB |
| Encélado | **DEM medido, assado nesta casa** (R4) — DEM global 200 m, Schenk & McKinnon 2024, USGS Astropedia; altura em 1024 px, normal em 4096 (parágrafo abaixo) | domínio público, **citação obrigatória**: *Icarus* 408, 115827, doi 10.1016/j.icarus.2023.115827 | a medir ao regenerar (o do Saturn tinha 296 + 728 KB) |
| Dione | **relevo MEDIDO, assado nesta casa** (17/10/2026) — modelo de forma SPC da Cassini (Weirich, Gaskell, Palmer & Domingue 2025, NASA PDS SBN, doi 10.26033/bxx6-g543) com 4 modelos regionais de 235–405 m; altura em 1024 px, normal em 4096 (parágrafo abaixo) | domínio público, **citação obrigatória** | 221 + 5460 KB |
| Reia | **relevo MEDIDO, completado** (PLAN-REIA.md) — modelo de forma SPC da Cassini (Weirich, Gaskell, Palmer & Domingue 2025, NASA PDS SBN, doi 10.26033/tqxb-q714) acima de ~30 km; abaixo, crateras onde a foto as mostra, com perfis ESTIMADOS (parágrafo abaixo) | dado NASA PDS, **citação obrigatória**; montagem: código do autor | a medir ao regenerar (o sintético tinha 108 + 232 KB) |
| Jápeto | **relevo INVENTADO ancorado no medido** (item 230) — não existe DTM público de Jápeto; gerado nesta casa: crista e crateras no lugar medido, perfis e profundidades inventados (parágrafo abaixo) | código do autor; posições do Gazetteer da IAU e mosaico Cassini, domínio público | 55 + 135 KB |

Total baixado pelo visitante: **3,43 MB** em webp (7,90 MB em disco com o
`.png` de fallback, medido no item 230). O `NOTICE` do projeto dele é a fonte destas linhas e
declara os dois sintéticos com todas as letras: *"Rhea and Iapetus have no
public DTM as of 2026; their relief is synthetic"* — o de Jápeto saiu no item 230,
e o de Reia no PLAN-REIA.md (o DTM de Reia saiu no PDS em 2025: a frase dele
já estava velha para ela).

**Reia e Jápeto entraram por decisão DELE (02/09, S2b):** *"queremos o
relevo sobressaído, sabemos que Reia não é uma esfera, ela é acidentada"*.
O relevo das duas **não era medida** — era campo de crateras gerado por código
no projeto Saturn dele —, e era isso que a ficha imprimia na seção *a imagem*,
na linha `relevo`. As amplitudes eram as dele (`relief.json`: 2,6 % do raio
nas duas), sem corte: o `span`/`bias` do projeto era o piso, não o teto. Os
dois foram refeitos nesta casa (parágrafos abaixo).

**Jápeto refeito nesta casa (item 230, 07/10/2026, PLAN-EUROPA-JAPETO.md).**
O sintético do Saturn punha a crista no antípoda (350°E→134°E; a real vai de
114 a 307°E) e só chegava a +7 km. O relevo agora sai de
`scripts/data/atlas/relevo-japeto.mjs`, pela cadeia (`baixa-texturas.mjs`,
`relevoJapeto`), e ainda **não é medida** — não existe DTM público. O que é
MEDIDO: a crista nas longitudes do Gazetteer da IAU (Carcassone, Toledo e
Tortelosa Montes e seis montes isolados) e no caminho em latitude que a linha
clara do mosaico Cassini mostra, com a altura das sondas — até 20 km no ponto
mais alto (Porco et al. 2005; Giese et al. 2008); as 55 crateras com nome
que cabem na grade (das 58 do catálogo), no lugar e no diâmetro do
Gazetteer; e as demais crateras onde o próprio mosaico Cassini as mostra
(`crateras-pela-foto.mjs`, lugar e diâmetro pela imagem). O que é
INVENTADO: o perfil da crista por trecho (sorteado com as frequências de
Lopez Garcia et al. 2014), a altura ao longo dela, o abaulado embaixo, a
profundidade e a forma de cada cratera (uma lei de profundidade pelo
diâmetro, ancorada nos 10,5 km de Falsaron, White et al. 2013) e o chão liso
entre elas. Altura em 8 bits de −14 a +22 km (141 m por degrau; escala
0,0483 e viés −0,0188 em `RELEVO_DA_LUA`), normal do mesmo campo; o
portão da cadeia aprova o conjunto — altura, normal e esses números — por
sha256, e o `parametros.json` do candidato em
`capturas/latitude/relevos/japeto/b-20km/` (o B da J1c,
`capturas/europa-japeto/j1c/b-20km/`, refeito com a foto na latitude da
casa) lista cada escolha.

**Reia refeita nesta casa (PLAN-REIA.md, 07/10/2026).** O sintético do
Saturn não acertava nem Mamaldi nem Tirawa — nenhuma das crateras com nome
estava no lugar —, e Reia TEM modelo de forma público. O relevo agora sai de
`scripts/data/atlas/relevo-reia.mjs`, pela cadeia (`baixa-texturas.mjs`,
`relevoReia`). O que é MEDIDO: a forma de Reia nas escalas acima de ~30 km,
pelo modelo de forma SPC da Cassini (Weirich, Gaskell, Palmer & Domingue
2025, NASA PDS Small Bodies Node, doi 10.26033/tqxb-q714 — dado PDS/NASA,
citação obrigatória; 2,15 km por pixel, incerteza de 2 a 4 km) menos o
elipsoide do app: as bacias (Tirawa, Mamaldi, Powehiwehi), as crateras com
profundidade a partir de ~30 km e os vales largos do terreno claro (Avaiki,
Galunlati); e o LUGAR e o DIÂMETRO das crateras menores, onde o mosaico
Cassini de Schenk as mostra (`crateras-pela-foto.mjs`, a mesma detecção de
Jápeto). O que é ESTIMADO: a profundidade dessas crateras menores — pela
lei de Aponte-Hernández et al. 2021 (profundidade de 0,11 do diâmetro até
12 km e de 0,08 de 12 a 30 km, médias de 509 crateras num modelo de Reia) —,
a borda erguida e o desgaste, escolhidos como em Jápeto. Abaixo de 10 km a
cratera entra inteira (o modelo medido não a vê); de 10 a 30 km entra só a
parte da profundidade que o modelo ainda não mostra, nunca por cima do que
ele já tem; nada de 30 km para cima é carimbado. As escarpas finas do
terreno claro NÃO são inventadas: estão só na cor. Exceções cartográficas
assumidas, registradas no `parametros.json`: o rótulo do DTM diz 359,15° de
largura e os dados cobrem 360° exatos; a latitude planetocêntrica fica como
vem (≤ 0,2° da planetográfica); e o relevo em km ÷ o raio equatorial erra
até 0,34 % do próprio relevo. Altura em 8 bits de −7 a +6 km (51 m por
degrau; escala 0,0170 e viés −0,0092 em `RELEVO_DA_LUA`), normal do mesmo
campo; o portão da cadeia aprova o conjunto — altura, normal e esses números
— por sha256, e os dois canais são gravados juntos. O `parametros.json` do
candidato em `capturas/latitude/relevos/reia/a-1024/` (o A da R2b,
`capturas/reia/r2b/a-1024/`, refeito com a foto na latitude da casa) lista
cada escolha.

**Encélado refeito nesta casa (R4 da régua, 13/10/2026, PLAN-REGUA-UNICA.md).**
O do Saturn era o mesmo DEM reduzido a 1024 px (1,57 km por texel), o que
apagava as listras de tigre (~2 km) e as crateras abaixo de ~5 km. Agora
altura e normal saem de `scripts/data/atlas/gera-normal-de-dem.mjs` direto
do DEM global de 200 m (Schenk & McKinnon 2024, 8049×4025 float32, altura em
km sobre o elipsoide de Thomas 2016 — nada é subtraído; o do app difere dele
em até 0,4 km): a altura em 1024 px com a faixa inteira, −2,73 a +2,34 km em
8 bits (20 m por degrau; escala 0,0198 e viés −0,0106 em `RELEVO_DA_LUA`), e
a normal em 4096 px (0,39 km por texel) pela média de área da grade fina,
com a encosta física (a altura ÷ 1,2 contra o ganho do shader) e sem a trava
de 80° no sul, onde estão as listras. Quanto do detalhe fino o DEM tem de
verdade é a medida de `capturas/r4-encelado/` (a confirmar). O conserto do
DEM (a máscara, as crateras e o traço das listras) lê a foto na latitude da
casa com o MESMO k do mapa de cor (`consertoDoDem.latitude`, 14/10/2026):
a borda da foto contra o SPC do polo sul caiu de 3,1 para 0,8 km RMS, e a
encosta do DEM passou a explicar 12 % do brilho da foto nas ondas de 2–4 km
dos ladrilhos bons (era 0,7 %; `capturas/r4-encelado/latitude/`). As emendas
do terreno das listras (14/10/2026, `capturas/r4-encelado/emendas/`): a borda
do ruído do polo sul se encaixa nos ladrilhos de estéreo pela energia de 1
pixel do DEM; o ladrilho ruim que cruza os 55°S segue preenchido e se apaga em
24 km, e perto de um ladrilho bom mais calmo o preenchido desce à aspereza
dele; e as bordas retas de ladrilho entre dois ladrilhos bons (uma risca de
1–2 pixels e degraus de até ~500 m) são recosturadas numa faixa de ±5 km — a
única mudança no DEM bom, ~6 100 km² (0,8 % da esfera); a reta que a foto
confirma, ou que é vale ou crista, fica como está.

**Mimas, Tétis e Dione refeitas nesta casa (17/10/2026, `capturas/mtd/`).**
O relevo das três vinha do projeto Saturn com dois defeitos: o polo quebrado
(riscos radiais, uma estrela; em Dione era a faixa de ±55° esticada até os
polos) e o achatamento contado duas vezes, no mapa e na figura (Mimas com 34
km de diferença entre o eixo maior e o menor no limbo, contra 16 do modelo;
Tétis 24,2 contra 11,7; Dione 6,7 contra 3,9). Agora tudo sai do modelo de
forma SPC de Weirich, Gaskell, Palmer & Domingue (2025, NASA PDS SBN, ICQ
Q=512; doi 10.26033/y8wv-r303 em Mimas, 10.26033/hpv0-eh61 em Tétis e
10.26033/bxx6-g543 em Dione — domínio público, citação obrigatória), como
**razão sobre o elipsoide do app**: Mimas de 0,9472 a 1,0194 (Herschel no
fundo; escala 0,072251 e viés −0,052826 em `RELEVO_DA_LUA`), Tétis de 0,9812
a 1,0103 e Dione de 0,9910 a 1,0066. Altura em 1024 px, normal em 4096 px sem
o leque do polo e os dois horizontes em 2048 px, assados pelo
`capturas/mtd/<lua>/gera.mjs`. Em Tétis e em Dione entram ainda os 4 modelos
regionais de cada uma (235–405 m), costurados ao global com uma rampa larga:
cobrem 4,8 % de Tétis e 3,9 % de Dione.

**O que é medido e o que não existe**: tudo o que o modelo resolve — Mimas
até ~2,2 km, Tétis ~6 km, Dione ~6,4 km (fora dos regionais). Abaixo disso
o relevo fica **liso**; nada é inventado nem derivado de foto, e por isso o
selo é `medido` nos quatro canais das três. Foram tentados o relevo fino
tirado das fotos (reprovou na validação em Tétis e em Dione e saiu
artificial em Mimas) e não entraram. A foto de cada uma gira pelo
alinhamento medido contra o relevo novo: Mimas −4,02° (era −3,86°), Tétis
0,16° e Dione 0,61°.

## As nove luas esculpidas de Saturno (item 134, S3)

Pã, Dáfnis, Atlas, Prometeu, Pandora, Jano, Epimeteu, Hipérion e Febe
entraram **sem um único byte de imagem**: a forma é malha gerada por código
(`src/three/world/corpos/esculpido.ts`) e a cor é família de regolito em
GLSL. Não há textura, não há mapa de altura, não há download.

O esculpidor e as duas tabelas de dado (razões de eixo + campo de crateras;
cor de base, de fundo de cratera, de borda e de crista) vêm do **projeto
Saturn do dono** (https://github.com/fgferre/Saturn,
`src/scene/irregularMoonGeometry.ts` e `src/materials/moonMaterials.ts`),
trazidos com autorização dele. O material da casa é reescrito — o dele é
`MeshStandardNodeMaterial` do TSL, que esta casa não usa.

| dado | fonte | licença |
| --- | --- | --- |
| Raio médio de cada lua e elementos orbitais (a, e, i, nodo, periastro, M₀, período) | NASA/JPL Solar System Dynamics — *Planetary Satellite Mean Orbital Parameters* (https://ssd.jpl.nasa.gov/sats/elem/), transcritos em `src/data/saturn.ts` do projeto dele | domínio público |
| Elementos de Febe no frame ECLÍPTICO (i = 173,04° ⇒ retrógrada) | JPL SSD, tabela de satélites irregulares (`PHOEBE_ECLIPTIC` dele) | domínio público |
| Razões de eixo e morfologia (crista de acreção dos pastores, cratera profunda de Hipérion, polo sul rebaixado de Epimeteu, escuridão de Febe) | páginas de corpo da NASA/Cassini, ligadas uma a uma no cabeçalho de `esculpido.ts` | domínio público |
| Polo de Saturno usado na mudança de frame e na orientação modelada | IAU/WGCCRE, α₀ = 40,589°, δ₀ = 83,537° (o mesmo do kernel que a casa já carrega) | domínio público |

**O que NÃO é medido, e está confessado na tela** (tabela *a forma*,
abaixo): o campo de crateras é procedural por semente, e o meridiano-primo
das nove era W₀ = 0 arbitrário — numa superfície inventada não há feição
medida em que ancorá-lo (hoje só o de Febe; as sete síncronas de forma
medida seguem a regra da órbita, seção das seis, abaixo). A fase orbital também não é efeméride: os
elementos são MÉDIOS na época J2000 e a propagação é de dois corpos, então
uma lua de 0,575 dia acumula dezenas de graus de longitude em 26 anos. A
órbita, o tamanho, a inclinação e o sentido, sim.

**Hipérion saiu daqui em 23/09/2026:** a forma dela passou a ser MEDIDA
(Cassini), por mapa de altura — ver "Hipérion — a forma medida e os poços
da pintura (22–23/09)", abaixo. **Pã saiu em 08/10/2026**, pelo mesmo
caminho — ver "Pã — a forma medida e o relevo das fotos (08/10)", abaixo —, e
**Dafnis, Atlas, Prometeu, Pandora, Jano e Epimeteu em 17/10/2026** — ver "As
seis pequenas de Saturno — a forma medida (17/10)", abaixo. Só Febe segue
esculpida.

## Fonte dos rótulos 3D (item 109)

- `public/fonts/inter-400.woff` — **Inter** (regular, subconjunto
  latin), de @fontsource/inter 5.0.18 (`files/inter-latin-400-normal.woff`,
  via `npm pack`). Licença **SIL Open Font License 1.1**. Formato woff1
  de propósito: o parser de fontes do troika digere ttf/otf/woff mas
  NÃO woff2 (a variante woff2 deste mesmo pacote travava o `sync` para
  sempre — item 109). Consumidor único: `world/rotulos3d.ts` (o texto
  SDF do troika). Sem ela o troika buscaria glifos num CDN em tempo de
  execução — esta casa é autocontida.

## Fonte da frase de encerramento (item 108)

**A que versão isto se aplica.** Ao encerramento com a citação, que o filme
galáctico usou de 31/08/2026 até o corte de 18/12/2026 (`5c5a2054`). O corte
vigente fecha com frase e crédito da casa ("O céu também conta onde estamos.",
"Posições de catálogo e reconstrução da Via Láctea") e não cita ninguém. O app
ainda sabe encenar a citação (`citacao: true` em `Filme.encerramento`): se um
filme voltar a usá-la, a fonte e a obrigação de crédito abaixo valem inteiras.

Nesse formato, o véu do fim do filme fecha com uma frase que **não é da casa**:

- **"Olhe de novo esse ponto. É aqui. É o nosso lar. Somos nós."** —
  Carl Sagan, *Pale Blue Dot: A Vision of the Human Future in Space*
  (Random House, 1994), do trecho escrito sobre a fotografia da Terra
  feita pela Voyager 1 em 14/02/1990. Tradução da casa do original
  *"Look again at that dot. That's here. That's home. That's us."*
- O texto mora num lugar só: **`src/components/encerramento.ts`**, como
  lista de linhas (o `Hud.tsx` só encena). É lá que se acrescenta linha
  se a citação for estendida à mão.
- O que entra é só ESSA citação curta, e ela entra **atribuída na
  própria tela** — `— Carl Sagan`, com `Pale Blue Dot, 1994` embaixo. O
  parágrafo longo do livro **não entra**: é obra protegida, e citação
  curta com crédito é outra coisa que reprodução. Quem estender a lista
  estende o que a casa cita de outra pessoa, e essa fronteira é aqui.
- Quem trocar a frase troca frase e crédito juntos: frase sem crédito na
  tela é o defeito que esta seção existe para não deixar acontecer, e
  `scripts/visual/filme-smoke.mjs` reprova a tela final sem a linha do
  crédito, na citação e no corte vigente.

## O som do filme `luz` (24/12/2026)

Voz e música geradas por IA com o **OpenAI Sound**, a geração de som do Codex e
do ChatGPT (<https://help.openai.com/en/articles/20001764-generating-sound-in-chatgpt-and-codex>),
a partir de texto escrito para este filme, e depois cortadas, niveladas e mixadas
para ele. Os três são AAC estéreo a 48 kHz, com 299 s:

| arquivo | o que é | sha256 |
|---|---|---|
| `src/assets/voz/guia-luz-en.m4a` | narração em inglês, **voz sintética**, só a voz | `f8983bfd136bf1c9138d6d31ef0f383cdf15ed45c89fb93cedcadad8cda8455f` |
| `src/assets/musica/luz-inteira.m4a` | trilha instrumental, para o filme sem voz | `c5da64717d76457110d9b891b8c3456b612a02d034c5b80056f4fc044e432861` |
| `src/assets/musica/luz-com-voz.m4a` | a mesma trilha, mais baixa sob as falas | `55c2de7f88da6dca7a0265a254321e68ed19166a5fe87e2f8d8e7b75acf2e660` |

**A cauda antes de Plutão (27/12/2026, escolha do dono ouvindo A e B):** a última nota
do original entra aos 231,7 s e ressoa até 237; a mixagem a cortava aos 236. Só o volume
dela mudou, de 231 a 237 s, nas duas trilhas; o resto é igual amostra por amostra. As
versões anteriores estão no git, em `8733f338`. **Ao publicar:** trocar qualquer um destes
arquivos muda o endereço dele, e quem estiver no meio do filme pode ficar sem música até
recarregar; quem já visitou baixa a música de novo.

**Crédito:** "Narração sintética e música geradas por IA com OpenAI Sound; edição e
mixagem do projeto WarpScope". O app avisa "Voz sintética, em inglês" quando ela é
ligada; o aviso fica, porque os termos proíbem apresentar a geração como humana.

**Direitos, só o que está escrito:** pelos Termos de Uso da OpenAI em vigor desde
01/01/2026 (<https://openai.com/policies/row-terms-of-use/>), entre a OpenAI e o
usuário o resultado é do usuário, até onde a lei permite, e pode não ser único. A
página do Sound não traz licença própria para o áudio. O projeto não afirma
exclusividade nem registro de direito autoral, e não oferece estes arquivos sob
licença aberta. Os originais e a receita da mixagem ficam fora do repositório.

## O som do filme `vida` (01/01/2027)

O mesmo caminho, os mesmos direitos e o mesmo crédito do som do filme `luz`, acima:
voz masculina sintética original e trilha de câmara, geradas por IA com o **OpenAI
Sound** e mixadas para este filme. Os três são AAC estéreo a 48 kHz, com 278 s:

| arquivo | o que é | sha256 |
|---|---|---|
| `src/assets/voz/guia-vida-en.m4a` | narração em inglês, **voz sintética**, só a voz | `e5b1565fd36707c2dae50decf527fca369084e75ce041f7b13a6b94d1d934e4c` |
| `src/assets/musica/vida-inteira.m4a` | trilha instrumental, para o filme sem voz | `4669a07810b547180c0c753abde76105a1ecfbc01c487999df5954bce1d0e3d4` |
| `src/assets/musica/vida-com-voz.m4a` | a mesma trilha, mais baixa sob as falas | `994b80b913f356ec579086ddfaf7b2e34d4b867c3d0e301ac281be026ddeb563` |

**54 das 59 falas.** De 141,5 a 160 s (Aldebaran e o futuro do Sol) só há legenda e
música: o Sound recusou gerar esse trecho, e a regra dele é não insistir nem reescrever.

## O relevo da Lua (item 140)

A Lua tinha só o mapa de cor. O relevo dela vinha do **bump por derivada do
albedo** da S2 do item 134: a normal era torcida pelo gradiente da própria
cor, então mancha escura virava buraco e mancha clara virava crista. Nos
mares e nos raios de Tycho isso é o contrário do terreno — o mar é uma
planície LISA e escura, e o raio é poeira clara sobre chão plano. Palavras
do dono: *"não corresponde mais ao que observamos"*.

A fonte do conserto é o **LDEM do LOLA/LRO**, publicado pelo NASA SVS no CGI
Moon Kit (<https://svs.gsfc.nasa.gov/4720>, domínio público). Entrou o
`ldem_16_uint.tif`: 5760×2880, 16 pixels por grau, inteiro sem sinal de 16
bits com o deslocamento que a própria página declara — altura em metros =
`(valor − 20000) × 0,5`, sobre a esfera de referência de 1737,4 km.

`scripts/data/atlas/gera-normal-de-dem.mjs` assa dele um mapa de NORMAIS
equiretangular de 4096×2048 (escada 2048/1024), em **amplitude física**: as
derivadas são metros por metro sobre a esfera (passo leste `R·cos(lat)·dLon`,
passo norte `R·dLat`), **sem ganho nenhum** — inclinação RMS medida 6,9° e
máxima 40,2°. A Lua é o único corpo da casa com relevo assim, e por isso ela
saiu da tabela `BUMP_DO_ALBEDO`: quem tem a normal medida não precisa da
inventada.

O relevo entra **só na iluminação**. Nada desloca vértice: a silhueta segue
sendo a da esfera exata de `BODY_AXES`, e o que o mapa faz é girar a normal
para o Sol desenhar sombra DENTRO da cratera — que é o pedido do dono ("a
lua só aparece a iluminação fazendo como se fosse sombra nas crateras").

O TIFF de origem **não fica na árvore**: são 33 MB de matéria-prima para um
produto de 12,9 MB, e o script o apaga depois de assar.

O alinhamento é conferido por MEDIDA, não por fé: o script correlaciona a
altura com a luminância do mapa de cor (mares baixos e escuros, terras altas
e claras) e recusa a assar abaixo de +0,3. Sem deslocamento nenhum ela dá
**+0,61** — o LDEM e o mapa da Solar System Scope estão na mesma convenção
de longitude, e não há a meia volta que o item 138 achou nas luas de Saturno.

## A Lua medida do globo inteiro, em ladrilhos (25/12/2026)

`data/lua/ladrilhos` (fora do git), níveis 0 a 3 de 45° por ladrilho, 360 px mais
1 de borda, 2.720 ladrilhos de altura e 672 de cor, todos em WebP sem perda, 363 MB. Quem lê é
`src/three/world/corpos/ladrilhosDaLua.ts`; quem gera é
`scripts/data/atlas/lua-ladrilhos.mjs`.

| fonte | uso | sha256 |
|---|---|---|
| [`ldem_64_uint.tif`](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_64_uint.tif), NASA SVS 4720, LOLA/LRO | altura, 64 pixels por grau (474 m no equador) | `0f40bce8b42864deddb6943a38474879e691d5b20647aa5e54c2612b23106499` |
| [`lroc_color_poles_8k.tif`](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_8k.tif), NASA SVS 4720, LROC WAC/LRO, ASU | cor, de 50° S a 50° N | `4af8b0cd4d50c30851359d98e7e72040240dd8d03256b58b345b5b76e9edb4ef` |
| [`ldam_10_float.img`](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/FLOAT_IMG/LDAM_10_FLOAT.IMG), equipe do LOLA (NASA/GSFC, MIT), NASA PDS, LRO-L-LOLA-4-GDR-V1.0, sem linha de licença no rótulo | brilho além de 58°, com passagem de 50° a 58° | `6a14cac07b26e3d2c8576823e20c7f4aa47afb0b65ba55df11cf67e64c7b3761` |

O LDEM traz o ruído das trilhas do laser: listras de norte a sul, de uma coluna
para a outra, e perto dos polos mais colunas do que medidas. O gerador tira só
essa parte (4 a 14 m de média quadrática); nenhum relevo é acrescentado.

**Crédito:** "NASA's Scientific Visualization Studio (CGI Moon Kit, Ernie Wright e
Noah Petro); dados LRO: LOLA (NASA/GSFC, MIT) e LROC WAC (NASA/GSFC/Arizona State
University)". A cor do CGI Moon Kit (<https://svs.gsfc.nasa.gov/4720>) é adaptada do
mosaico WAC normalizado por Hapke, da equipe da LROC. **Uso:** a NASA diz que o
conteúdo dela em geral não tem direito autoral nos Estados Unidos, pede crédito e
proíbe sugerir endosso (<https://www.nasa.gov/nasa-brand-center/images-and-media/>);
nenhuma das três fontes traz licença própria. Os ladrilhos são obra derivada: a NASA
não os revisou nem aprovou.

### O recorte da abertura que ela substituiu (23/12/2026)

**Fora de uso desde 25/12/2026**: o código que o lia saiu, e os arquivos esperam a
autorização do dono para sair também. São
três arquivos em `public/textures/atlas/moon/abertura/`, registrados no
manifesto como corpo `moon/abertura` — nunca `moon`, ou o app os tomaria pelos
mapas da Lua inteira:

| arquivo | o que é | miolo | bordas |
|---|---|---|---|
| `alturas.bin` | 503×487 alturas, inteiros de 16 bits sem sinal, little-endian, sem cabeçalho; km = código / 65535 × 24 − 12 | LDEM do LOLA/LRO a 64 pixels por grau (`ldem_64_uint.tif`) | levadas à esfera da Lua global e, em três lados, 1,5 km abaixo dela, para esconder a emenda |
| `normal.webp` | 4096×2048, sem perda, em amplitude física | o mesmo LDEM | a normal da Lua global (seção acima) |
| `cor.webp` | 2048×1024, sem perda | LDAM do LOLA/LRO a 10 pixels por grau (`ldam_10_float.img`): refletância medida a laser, tingida pelo app | `moon/map.webp`, do Solar System Scope (CC BY 4.0, crédito obrigatório) |

As alturas são as da fonte em 71,9 % dos pontos; no resto há mistura com a Lua
global, de propósito. **Nenhum script do repositório refaz os três arquivos**: a
receita e as fontes ficaram fora da árvore. O gerador do manifesto só os mede e
registra, e o `verify-assets.mjs` confere `alturas.bin` ponto a ponto.

As fontes, pelo sha256:

- `ldem_64_uint.tif`: `0f40bce8b42864deddb6943a38474879e691d5b20647aa5e54c2612b23106499`
- `ldam_10_float.img`: `6a14cac07b26e3d2c8576823e20c7f4aa47afb0b65ba55df11cf67e64c7b3761`

O endereço do LDEM, que faltava aqui, é o da tabela acima: mesmo sha256.

## O relevo de Mercúrio e de Marte (item 141)

A mesma técnica da Lua, nos dois corpos seguintes que têm DEM global,
público e de domínio público. Os dois vinham do **bump por derivada do
albedo**, e em Marte a aproximação era grotesca: 2 % do raio de pico a pico
são 68 km de relevo falso, num planeta cujo Olympus Mons — o mais alto do
Sistema Solar — tem 22 km.

**Mercúrio**: `Mercury MESSENGER Global DEM 665 m v2` do USGS Astrogeology
(<https://astrogeology.usgs.gov/search/map/mercury_messenger_usgs_dem_global_665m_v2>,
domínio público), 23040×11520, inteiro COM sinal de 16 bits. A conversão
está no próprio GeoTIFF e o script a LÊ (`GDALMetadata`: `OFFSET` 0,
`SCALE` 0,5) — altura em metros = `valor × 0,5` sobre a esfera de 2439,4 km
que a geokey do arquivo declara; ele recusa a assar se esses metadados
divergirem da tabela. O arquivo tem 530 MB e **não é baixado**: ele é um
TIFF sem compressão, uma tira por linha e tiras contíguas, então a leitura
é por FAIXAS HTTP — só as linhas que a grade de 4096×2048 usa: 212 MiB
medidos (180 do assamento + 32 da guarda) em vez de 530 MB. Preço declarado: das 5,6 linhas de origem que cabem em cada
linha de saída, a média usa 2 (nas colunas ela é completa); é borrão de
latitude, não deslocamento. Inclinação medida: RMS 2,86°, máxima 56,43°.

**Marte**: `MOLA MEGDR` a 16 pixels por grau (`megt90n000eb.img`, PDS
Geosciences, <https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/>,
domínio público), 5760×2880, inteiro com sinal MSB, **em metros diretos**
sobre o areoide — o rótulo PDS não traz escala nem deslocamento, e o script
baixa esse rótulo e confere dimensões, tipo, bits e raio (3396 km) antes de
assar. Inclinação medida: RMS 1,94°, máxima 30,35°. Marte é liso nesta
régua, e isso é fato, não perda: a 5,2 km por texel o que a luz desenha é a
parede de Valles Marineris e o flanco dos vulcões, não a duna.

**A MEIA VOLTA, medida.** Os dois DEMs nascem com a borda esquerda em
longitude 0° (meridiano central 180°) e as texturas de cor da casa são
centradas em 0° — meia volta de diferença, que é o defeito que o item 138
achou nas luas de Saturno. O giro é feito no dado, e a guarda do gerador o
CONFERE: ela correlaciona a energia de borda (`|∇altura|` contra
`|∇albedo|`) na orientação declarada e na meia volta, e recusa a assar se a
declarada não vencer. Medido: Mercúrio 0,201 contra 0,018, Marte 0,133
contra −0,017, Lua 0,261 contra 0,008. A correlação COM SINAL do item 140
(mar baixo e escuro, terra alta e clara, +0,61) continua valendo **só na
Lua**: em Mercúrio ela é negativa (−0,15) e em Marte fraca (+0,17), porque
lá o albedo é composição e poeira, não forma — exigir sinal seria exigir
uma física que não existe.

**Só na iluminação, como na Lua.** Nada desloca vértice: a silhueta segue a
do elipsoide de `BODY_AXES`, a esfera continua a de 128×64, e os dois saem
da tabela `BUMP_DO_ALBEDO` (`NORMAL_MEDIDA`, em `rochoso.ts`, é a lista de
quem tem a normal medida). Os TIF/IMG de origem não ficam na árvore.

## O relevo de Ceres e de Vesta (item 141, 2ª fase)

Os dois corpos que a sonda **Dawn** mapeou, e os dois primeiros em que a
técnica encontrou um problema que a Lua, Mercúrio e Marte não tinham: o
**elipsoide de `BODY_AXES` deles não é quase-esfera**. Ceres é 487,3×446 e
Vesta 289×280×229, e `normalDoCorpo` já desenha essa figura. Um DEM medido
sobre esfera carrega a figura global inteira — em Vesta são 60 km de
achatamento num raio de 255 km, uma rampa sistemática de ~8° que a geometria
JÁ desenha —, e assá-la no mapa contaria a mesma forma **duas vezes**. Por
isso o gerador subtrai o raio do elipsoide de revolução da casa antes de
derivar (campo `eixosDaCasaKm`), e o que vai para o mapa é o relevo SOBRE a
bola desenhada. Preço declarado: a subtração é axissimétrica (a equatorial é
a média de *a* e *b*), então a diferença entre o elipsoide da casa e o que a
Dawn mediu (Ceres 487,3 aqui contra 482 lá) fica no resíduo. Vesta não paga
mais esse preço desde 16/10/2026: a forma dela é a medida (parágrafo dela,
adiante).

**Ceres**: `Ceres Dawn FC HAMO DTM Global 137m` (DLR, distribuído pelo USGS
Astrogeology, <https://astrogeology.usgs.gov/search/map/ceres_dawn_fc_hamo_dtm_global_137m>,
domínio público), 21600×10800, inteiro COM sinal de 16 bits, 466 MB — lido
por FAIXAS HTTP como o de Mercúrio, **198,41 MB** medidos, sem baixar o
mosaico. A conversão está no próprio GeoTIFF e o script a LÊ (`GDALMetadata`:
`OFFSET` 470000, `SCALE` 1): o texel é a altura sobre a esfera de 470 km que
o rótulo PDS3 e a geokey declaram, e o offset a devolve como RAIO em metros —
que é a forma de que a subtração do elipsoide precisa. Inclinação medida:
**RMS 10,86°, máxima 63,62°** — o maior número da casa, e ele é fato: a 4096
px cada texel de Ceres cobre 0,73 km (contra 2,7 na Lua e 5,2 em Marte), e
nessa régua a parede de cratera aparece inteira.

**A GUARDA DE CERES, e o mapa de cor que ela obrigou a trocar.** Na 2ª fase
o mapa de cor de Ceres era o `2k_ceres_fictional`, invenção declarada pela
própria fonte, e correlacionar topografia medida com invenção não prova nada:
a guarda mediu contra o mosaico REAL da Dawn, baixado só para isso — energia
de borda **0,2124** na orientação declarada contra **−0,0056** na meia volta,
pico agudo em 0° na varredura das 72 defasagens. A correlação COM SINAL dá
**−0,39**, e é assim mesmo: em Ceres o chão claro é o fundo de cratera com
sal (as fáculas de Occator), não a terra alta.

**Na 3ª fase (03/09) esse mesmo mosaico virou o MAPA DE COR** e a exceção
morreu — a guarda de Ceres passou a medir contra o que a tela mostra, como
nos outros quatro. Medido depois da troca, contra o `map.jpg` entregue:
**0,2134** na orientação declarada contra **−0,0029** na meia volta, pico
agudo em 0° na varredura das 72 defasagens (a segunda melhor posição vale
0,068) e correlação com sinal **−0,3843** — os mesmos números da 2ª fase,
agora medidos contra o que a tela mostra. O que a casa faz com o mosaico, e
só isto:

- **giro de 180°** — o GeoTIFF declara meridiano central 180° (geokey 3088)
  com a borda esquerda em 0°E, e as texturas da casa começam em 180°. É o
  MESMO giro que o DTM leva, e é o que faz cratera e relevo caírem juntos.
  Conferido por olho: a cratera **Occator**, com as fáculas de Cerealia, cai
  em 239,3°E / 19,9°N, o que a IAU publica.
- **tingimento uniforme, declarado**: a Framing Camera fotografou no filtro
  claro, então o mosaico é CINZA — não existe cor de Ceres em imagem. O
  cinza vira cor pela régua (§ no topo, `tinta`): a luminância do mosaico
  vezes uma tinta uniforme tirada dos índices de cor publicados (B−V 0,713,
  V−R 0,375), com a média no albedo medido — não mais no brilho que o USGS
  publicou. É pouco de propósito: Ceres é quase neutro, e o marrom vistoso
  do mapa antigo era invenção.
- **preenchimento do polo sul**: a Dawn mapeou Ceres com o polo sul em NOITE
  POLAR, e 3,6 % dos texels do mosaico são vazio preto abaixo de −84°.
  Deixá-los seria a mancha negra no polo que fez esta mesma bancada RECUSAR o
  mosaico de Europa. O buraco é tapado com a média da última faixa de
  latitude que tem dado, e o preenchimento é POLAR: só acima de |80°|. Fora
  dos polos nada é tocado — os 0,04 % de texels escuros que sobram são sombra
  de cratera, que é medida.

Fica declarado o que NÃO foi corrigido: o mosaico não é achatado
fotometricamente, e o brilho médio cai de 145/255 no equador para 84 no polo
norte e 68 no sul — a luz da casa escurece de novo por cima disso.

**Vesta** (desde 16/10/2026 fora do caminho do DEM do USGS, que segue valendo
para Ceres): a forma é o modelo SPC da equipe de gravidade da Dawn
(R. S. Park et al., NASA/JPL, NAIF `dawn_vesta_grv_icq1024_v1`, 12,6 milhões
de placas, ~0,4 km), posto no mapa de altura como a RAZÃO do raio sobre o
elipsoide de `BODY_AXES` (de 0,904 a 1,066: a bacia de Rheasilvia e o pico
central entram no contorno), o caminho de Fobos e Deimos. A normal e os dois
horizontes são a figura desse SPC com o relevo fino do DTM HAMO da DLR
(F. Preusker et al., NASA PDS `DWNVSPG_2`, 64 px/grau, domínio público). A
imagem é o mosaico HAMO F2 (555 nm), corrigido fotometricamente pela DLR
(`DWNVFC2_2`, 74 px/grau), sem sombra assada, com a cor das razões F8/F2 e
F7/F2. A cobertura, por área, está na tabela da confissão: forma medida em
97,9 %; relevo fino medido em 97,4 %; a calota norte, que a Dawn nunca viu
(2,1 %), leva a forma grande do próprio modelo e quatro pedaços de terreno
medido de Vesta, espelhados e longe de feições com nome. Os bytes de origem
são os gerados em `capturas/vesta/etapa2/`.

**OS 150° DE VESTA — medidos na 2ª fase, consertados na 3ª.** Vesta tem dois sistemas de longitude em
circulação — o "Claudia" com que a Dawn operou e o "Claudia Double Prime" que
a IAU aprovou, ~150° apartados. Com a orientação que o rótulo do DEM declara,
**a guarda reprovou**; a varredura das 72 defasagens achou o pico em **150°**
(0,1359 contra 0,062 na declarada, sobre um fundo de 0,046–0,089). Para saber
QUEM está fora, a mesma varredura foi feita entre dois ALBEDOS — o mosaico de
cor da própria USGS (74 px/grau, lido por faixas) contra o `map.jpg` da casa:
pico **também em 150°**, com 0,3118. Os dois produtos da USGS/DLR concordam
entre si, e quem está deslocado é **o mapa de cor que a casa carrega** (o
mosaico embutido no modelo 3D da NASA). Como a casa orienta Vesta pela IAU
(`iauOrientation.ts`, pck00011, W₀ = 285,39°), esse mapa de cor estava 150°
fora do meridiano que o próprio motor usa — defeito ANTERIOR ao item 141. A 2ª
fase alinhou o RELEVO ao mapa de cor (borda esquerda do DEM em 30° = 180 −
150), porque cratera e mancha casando é o que o olho vê, e deixou o conserto
de raiz pendente.

**A 3ª fase fez o conserto de raiz**: o mapa de cor foi girado **−150°** na
aquisição (`baixa-texturas.mjs`, campo `giroDeLongitudeGraus`) e o relevo
voltou ao rótulo do DEM (borda esquerda em 180°, giro 0). Então os dois
estavam na IAU, e a face que o Sol ilumina numa data também era a certa — não
só o casamento entre cratera e mancha. A guarda passou **sem varredura**, com
a varredura confirmando pico em 0°. Rastro em
`capturas/item141-vesta-longitude.txt` (2ª fase) e
`capturas/item141c-guardas.txt` (3ª). Desde 16/10/2026 o giro morreu junto
com o mosaico antigo da NASA: a foto F2 da DLR, o SPC e o DTM já vêm todos na
longitude da IAU ("Claudia Double Prime").

**Só na iluminação, como nos outros** (em Ceres; Vesta deixou de ser assim em
16/10/2026). Nada desloca vértice: a silhueta segue a do elipsoide de
`BODY_AXES`, a esfera continua a de 128×64, e Ceres sai da tabela
`BUMP_DO_ALBEDO` (`NORMAL_MEDIDA`, em `rochoso.ts`, é a lista de quem tem a
normal medida). Vesta segue sem bump do albedo — o mosaico dela é real, mas o
que o bump lia como cratera era em boa parte a mancha de composição da
crosta —, só que saiu de `NORMAL_MEDIDA` para `RELEVO_DA_LUA`: a silhueta é a
da forma medida, não a do elipsoide, e a luz lê a normal e os horizontes
assados dela. Os TIF de origem não ficam na árvore.

## As cinco luas de Urano e Tritão — o hemisfério que a Voyager não viu (item 147)

Os `map` de Miranda, Ariel, Umbriel, Titânia, Oberon e Tritão são os da NASA
3D Resources (1440×720, monocromáticos), e cada um traz um **hemisfério em
preto puro**: a Voyager 2 passou por Urano em janeiro de 1986 com o polo sul
do sistema virado para o Sol e só fotografou o sul das cinco; em Tritão
(agosto de 1989) viu cerca de 40 %. Medido nos mapas crus: **56,8 % (Miranda),
61,1 % (Ariel), 58,7 % (Umbriel), 62,2 % (Titânia), 61,1 % (Oberon) e 79,6 %
(Tritão) dos texels abaixo de 8/255**. A borda do vazio não é uma linha de
latitude — é o terminador do dia da passagem, uma curva dentada que invade as
linhas com dado (6 a 21 % de preto dentro delas).

Era isto que o dono via em 03/09 (*"algo estranho está acontecendo"* com as
luas de Urano): em 2026 o Sol ilumina o **norte** de Urano, e a lua desenhada
com o mapa cru era um disco preto no lado do dia — câmera, luz e textura
conferidos na cena viva, todos certos. O item 116 (Tritão "inteiramente
escuro") tinha a mesma causa.

**O preenchimento** (`preencherVazioSemDado`, `lib-texturas.mjs`, passo
`preencher-vazio` da aquisição): texel sem dado é o que fica abaixo de 12/255
em todo canal, e só é tapado quando pertence a um vazio GRANDE (mais de 35 %
de texels sem dado numa janela de 15×15 à volta) — sombra de cratera, que é
pequena e cercada de dado, fica. O tom é a **média por canal do que foi
fotografado**, sem esticar nem escurecer (a disciplina do mosaico de Ceres):
não se inventa cratera nem se espelha o hemisfério visto. O que não foi
fotografado entra liso e é confessado na ficha (tabela abaixo). Os mapas crus
da NASA 3D seguem no histórico do git (`5da9cc5`).

## Miranda — o mapa redesenhado por IA (item 148)

Depois do tom liso do item 147 o dono quis o hemisfério nunca visto com
terreno (*"eu quero"*). O repositório do Celestia foi medido e **não** o tem
(45–56 % de tom liso nas cinco de Urano, 38 % em Tritão); os mapas pintados
inteiros do `atlas-orbital` não têm origem registrada e o de Tritão traz marca
d'água. O que entrou foi a **imagem que o próprio dono gerou com IA**
(Codex/ChatGPT, 03/09/2026, a partir do `map.jpg` preenchido do 147,
1774×887): `scripts/data/atlas/fonte/miranda-ia.png`, fonte LOCAL da
aquisição (`arquivoLocal`), reencodada em jpg sem giro nem reamostragem.

**É o mapa inteiro, por decisão dele** (*"ficou MUITO próxima da real; não
quero montagem, use a que gerei"*): a IA redesenhou também o hemisfério
fotografado — medido contra o mosaico NASA 3D, a metade sul correlaciona
0,31 e sai 6 % mais escura —, então **nada neste mapa é medida**: o sul segue
o mosaico da Voyager 2, o norte é invenção plausível. A ficha diz isso na
seção "a imagem" e a origem no manifesto credita a NASA/JPL-Caltech pelo
mosaico e o autor pela imagem. O mapa cru da NASA 3D segue no histórico
(`5da9cc5`); a colagem só-no-vazio que chegou a ser escrita (`comporNoVazio`)
foi descartada pela palavra dele e não existe no código.

**As outras cinco (03/09, à noite)** entraram pela mesma porta, com amostras
melhores que a NASA 3D (*"senão vira shit in, shit out"*): Ariel, Umbriel,
Titânia e Oberon a partir dos **mosaicos globais de Paul Schenk (LPI, 2020,
`hdl.handle.net/20.500.11753/1687`; Miranda 6294 px, Ariel 3652, Titânia
1722, Oberon 957, Umbriel 919 — a resolução nativa de cada lua, e Umbriel,
Titânia e Oberon são um quadro só da Voyager, 3 a 5 km/px, o limite físico)**,
e Tritão do **mapa global colorido NASA/JPL-Caltech/LPI de 600 m (PIA18668,
14.138 px)**. Cada amostra teve o vazio tapado com `preencherVazioSemDado`
(tom liso), foi enviada ao ChatGPT na conta dele pelo navegador e a imagem
devolvida (1774×887) é o mapa inteiro, sem montagem. Os mosaicos de Schenk
não trazem linha de licença (o ReadMe pede contato com o autor antes de uso
em análises) — documentado, como os anéis de Saturno; o de Tritão é crédito
NASA/JPL-Caltech/LPI. Os do Celestia foram medidos e descartados: 45–56 % de
tom liso e menos detalhe real que a NASA 3D apesar dos 4096 px. As cinco
fontes moram em `scripts/data/atlas/fonte/<lua>-ia.png`.

## Plutão e Caronte — os mosaicos da New Horizons (item 149)

Incumbentes ATÉ 03/09: os `map` da NASA 3D Resources, **720×360**, sem
detalhe nenhum acima disso. E eram piores do que pequenos: **eram anteriores
ao sobrevoo de 2015**. No de Plutão não existe a Sputnik Planitia, no de
Caronte não existe a Mordor Macula. Medido (régua em
`capturas/item149-orientacao.txt`): contra os mosaicos reais o melhor
coeficiente de correlação é **0,31** (Plutão) e **0,09** (Caronte), com
transformação vencedora absurda — espelho vertical num, rotação de 180° no
outro. Não havia geografia neles: é o `2k_ceres_fictional` de novo, com a
diferença de que estes não confessavam.

No lugar entraram os produtos do sobrevoo de **14 de julho de 2015**:

- **Plutão** — `PIA11707`, o mapa global **em cor** da Ralph/MVIC,
  **5926×2963**, 29 MB, domínio público (NASA/Johns Hopkins APL/SwRI), do
  NASA Photojournal. É o único produto de cor do sobrevoo em cilíndrica
  simples; o mosaico USGS de 300 m, mais fino, é pancromático.
- **Caronte** — `Charon_NewHorizons_Global_Mosaic_300m_Jul2017`,
  **12693×6347** em UM canal, 77 MB, domínio público (NASA/USGS), do USGS
  Astrogeology. **Não existe mapa global em cor de Caronte**: só há vistas
  de disco em cor realçada. Caronte entra em cinza — inventar matiz aqui
  seria voltar ao mapa que saiu. Reamostrado ao teto da casa, **8192 px**.

**A ORIENTAÇÃO saiu da georreferência, não do incumbente** — que, como
acima, não serve de régua. O GeoTIFF do USGS de Plutão declara meridiano
central **180°** (geokey 3088), ou seja borda esquerda em 0°E, e o PIA11707
casa com ele na **identidade, giro 0°, r = 0,981**: mesmo layout. A casa
centra em 0°, então o giro é `180 − 0 = 180`, o mesmo de Ceres. O de Caronte
declara meridiano central **0°** — que JÁ é a convenção da casa —, e por
isso a entrada leva `giroDeLongitudeGraus: 0` explícito: o zero é medido,
não é ausência de exame. Confere por feição nos dois: a Cthulhu Macula
(20–160°E) cai à direita no mapa de Plutão e a Sputnik Planitia (175°E) na
emenda, que é o lugar dela (a Sputnik é quase antípoda do ponto
sub-Caronte); em Caronte o hemisfério nítido, o voltado para Plutão (0°E),
fica no MEIO e o borrado de 40 km/px nas bordas.

**O SUL DOS DOIS NÃO FOI FOTOGRAFADO.** No sobrevoo o polo sul do sistema
estava em noite polar, e os mosaicos deixam a calota em preto puro: medido
nas fontes, **30,2 % do mapa de Plutão** (primeira linha inteiramente vazia
em −55,6°, com dentes que sobem até +19,4°) e **35,0 % do de Caronte**
(linha cheia em −37,4°). O passo `preencherVazio` da aquisição aplica a
receita do item 147 (`preencherVazioSemDado`): tapou **30,3 %** do mapa de
Plutão com o tom médio **135/112/104** e **34,0 %** do de Caronte com
**118/118/118**.

**A COR INVENTADA no sul e no lado de trás (02/10/2026; a rodada do
`PLAN-COR.md`).** O tapa-buraco liso passa a ser só o passo de antes:
`inventaCorDoCorpo` (`cor-inventada.mjs`) refaz a cor do vazio, da faixa
rasante da borda e do lado de trás borrado por transferência de textura
guiada pelo relevo (Efros & Freeman 2001, §3) — pedaços da cor real
fotografada nítida, do mesmo terreno, escolhidos pelo relevo inventado e
com a sombra que ele daria sob o Sol das fotos, sobre um tom que continua o
da borda fotografada; no lado de trás, a foto fica na escala em que a sonda
a resolveu e só o detalhe mais fino é inventado. O relevo que guia é o da
rodada anterior (abaixo), sem mudança. As escolhas dele por foto em 02/10:
Caronte aprovado; Plutão na variante "serena" (o mosqueado de albedo pela
metade, o mesmo grau no lado de trás). O portão é o do relevo: o gerador
(`corInventada` em `baixa-texturas.mjs`) só grava o `map.jpg` cujo RGB — o
que a função devolve, antes do jpg — tem o sha256 aprovado para a chave
`sul:1,borrado:1` (`corInventada.sha256Aprovado`).

**A JANELA DO VAZIO MEDE-SE EM GRAUS, não em texels** — a única mudança de
receita que o 149 trouxe, e ela nasceu de um erro visto na esfera. O padrão
de `preencherVazioSemDado` (raio 7, janela de 15×15) nasceu em mapas de
1440 px, onde 15×15 são 3,8° de longitude; nos mosaicos da New Horizons, de
5926 e 12693 px, os mesmos 15×15 são 0,4°. Com essa janela, qualquer buraco
entre imagens vira "vazio GRANDE" e é tapado com a média GLOBAL do mapa: em
Caronte isso pintou manchas CLARAS de tom 118, com contorno escuro, no meio
do terreno escuro do hemisfério anti-Plutão — pior que o buraco, e visível
na esfera (`capturas/item149-charon-depois.png`, a versão descartada).
Trocada por uma janela de **14° de longitude** (230 px em Plutão, 494 em
Caronte), só a calota polar — o vazio grande na escala do GLOBO —
qualifica, e o buraco pequeno fica como o USGS o publicou: **1,3 % do mapa
de Caronte** continua escuro de propósito. A foto boa é a `-depois-v2`.
**E o preenchimento vem ANTES da reamostragem**: reduzir primeiro deixa, na
borda de cada buraco, um degrau de lanczos que já não conta como "sem dado"
e por isso nunca seria tapado — um fio escuro em volta do remendo.

**O nível e a cor são os da régua** (§ no topo): o preenchimento só muda
onde não havia dado, e depois dele a média de cada mapa vai ao albedo
medido — Caronte, cinza, vira luminância × a tinta medida; Plutão guarda a
cor da foto, com o γ tirado da razão medida entre a Sputnik e a Cthulhu.

Em 2026 o Sol ilumina o **norte** do sistema de Plutão (a obliquidade é de
~120° e a latitude subsolar era +51,6° em 2015, subindo), ou seja o lado
fotografado: a calota lisa fica na noite, ao contrário do que aconteceu com
as luas de Urano no item 147.

**O RELEVO, só na metade medida (01/10/2026).** A normal dos dois vem dos
DEMs de 300 m da New Horizons do USGS Astrogeology
(<https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_dem_300m>
e `…/charon_new_horizons_lorri_mvic_global_dem_300m`; Schenk et al. 2018,
*Icarus* 314, 400 e 315, 124; domínio público, com citação dos autores),
pelo `gera-normal-de-dem.mjs` de Mercúrio: inteiro de 16 bits com sinal,
altura em metros sobre a esfera (1188,3 km; 606 km) sem escala nem
deslocamento, sem-dado −32768, lido por faixas HTTP (24888×12444 em
Plutão, 12693×6347 em Caronte). Os giros são os dos mapas de cor:
meridiano central 180° em Plutão (meia volta), 0° em Caronte (giro 0).
**Os dois DEMs são parciais**: Plutão tem dado em ~45 % do globo (de −50° a
+89°, mas no equador só de 84° a 247°E; acima de +60° em toda longitude),
Caronte em ~44 % (o hemisfério voltado para Plutão, de −42° a +89°). O
vazio não entra na luz como 0 m, porque o degrau desenharia uma parede em
volta do hemisfério medido: o gerador põe a normal LISA no texel sem dado
(também no parcial, que mistura dado e vazio) e nos quatro vizinhos dele,
e o RMS impresso mede só onde há dado. A borda fica seca, sem esfumado.

**O RELEVO INVENTADO na metade sem dado (02/10/2026; a rodada do
`PLAN-RELEVO.md`).** O vazio dos dois DEMs deixou de sair liso.
`inventaRelevoDoCorpo` (`relevo-inventado.mjs`), a MESMA função das
prévias que ele aprovou por foto, monta ali uma colcha de retalhos do
terreno MEDIDO do mesmo tipo (à Efros & Freeman), posta onde o mapa
geológico das fotos da aproximação põe cada terreno — em Plutão o mapa de
Stern et al. 2021 (*Icarus* 356, 113805, Fig. 5); em Caronte, que não tem
mapa de unidades publicado, um mapa que é palpite guiado pelas escarpas e
crateras de Beyer et al. 2021 (*PSJ* 2, 141) — e costurada ao medido por
krigagem banda a banda, sem parede nem linha. As crateras reais do
catálogo de Robbins v2 (Zenodo 8292107) com centro no vazio entram no
lugar e no diâmetro delas (Simonelli com o perfil medido da bacia Burney),
as menores são sorteadas pela lei de tamanhos do lado medido (Ro21,
Zenodo 7753861), e as feições dos artigos (escarpas, fossas, cristas,
lineamentos, crateras candidatas) são traçadas; o sul, quase sem imagem,
leva a unidade mais ao sul do lado medido — palpite. No MEDIDO: o degrau
entre as bordas do arquivo foi tirado, o detalhe fino do dado borrado ou
ruim (preenchimento polar, emendas do mosaico, bordas vistas de lado) foi
refeito sobre a forma medida e, em Plutão, o grão de ruído estéreo da
planície Sputnik foi alisado (só a banda mais fina, só onde é plana). As
escolhas dele (completar o borrado; alisar Sputnik) ficam em
`fonte/<corpo>-lado-de-tras.json`, e o gerador só grava o mapa cujo RGB
decodificado tem o sha256 aprovado (`vazioInventado.sha256Aprovado`): a
prévia aprovada é o que vai para o app, byte a byte. Tudo isso a ficha
confessa, na tabela abaixo.

## Os seis sem foto — ilustrações por IA (item 151)

Hígia, Palas, Haumea, Makemake, Éris e Quaoar: nenhuma sonda os visitou.
Hígia entrava com um **gráfico científico do ESO/VLT** como se fosse mapa
(item 150, errado — metade preta, grade de latitude e barra de cores
desenhadas por cima); os outros cinco eram `superficie: 'procedural'`
(`rochoso.ts`), cor-base lisa + ruído sem feição nenhuma. Pedido dele
(03/09): *"fale os fatos conhecidos se não houver nenhuma textura para
fornecer, explique qual o objeto e suas características para que o
modelo crie o asset"*.

**O pedido ao ChatGPT** (uma conversa por corpo, na conta dele) levou só
os fatos publicados — tamanho, forma, albedo, cor, as poucas crateras
vistas de longe — e pediu explicitamente iluminação uniforme (mapa de
albedo, não foto com sombra de lado) e bordas contínuas. Nenhuma imagem
de referência foi enviada: não existe fotografia de nenhum dos seis, e
mandar uma incumbente inventada (o gráfico do ESO, o cinza procedural)
teria ensinado a IA a copiar erro. Cada imagem voltou em 1774×887, fonte
LOCAL da aquisição (`scripts/data/atlas/fonte/<corpo>-ia.png`).

**O nível e a cor são os da régua** (§ no topo, `tinta`). A IA escolhe
brilho e cor por estética, não por física — o mapa de Hígia saiu cinza
médio, não carvão —, e por isso o mapa vira a luminância dele vezes a tinta
medida do corpo, com a média no albedo medido.

**Nada aqui é medida.** Tamanho, forma (a malha da casa, já triaxial em
Haumea) e a cor média vêm dos fatos publicados; o terreno — cratera,
mancha, textura de superfície — é invenção plausível da IA, sem coordenada
nenhuma que bata com um relevo real. O anel de Haumea e o de Quaoar
continuam desenhados pela casa (não pintados no mapa). A ficha confessa
isso nas duas línguas (tabela abaixo); a origem no manifesto credita a
imagem ao autor (Felipe Ferreira, gerada com IA), sem fingir fonte
fotográfica.

## Hipérion — a forma medida e os poços da pintura (22–23/09)

Hipérion sai da família esculpida (seção acima) para a dos rochosos com
relevo medido — o caminho de Mimas. Forma: Thomas, Joseph & Ansty (2018),
*Saturn Small Moon Shape Models V1.0* (Cassini ISS), NASA PDS4, DOI
10.26033/ewy3-jy61, domínio público — 14.636 vértices, 29.268 facetas.

**A forma inteira é o mapa de ALTURA**, não relevo sobre elipsoide: raio
0,689805 a 1,367691 de 135 km, `escala` 0,677886, `viés` −0,310195
(`RELEVO_DA_LUA.hyperion`); `BODY_AXES.hyperion` continua esfera. As
normais saem do mesmo gerador de DEM da Lua/Marte, `metros = R·ln(r/R)`,
R = 135 km — a conta exata para um relevo que vai de −31 % a +37 % do
raio médio.

**A cor é pintura, não medida**: nenhum mapa de cor global de Hipérion foi
publicado (a rotação caótica complica montá-lo). O dono pintou por IA em
22/09 sobre o relevo medido, com a foto
Cassini PIA07740 só como referência; graduada (polos desesticados, 40 %
menos saturada), com o nível e a cor da régua (§ no topo, `tinta`: a
luminância da pintura vezes a tinta medida, a média no albedo medido). Dois
retoques de cor, invenção sobre a invenção (item
226, 29/09): a flor de raios brancos no texel (900, 333) é coberta pelo
trecho 280 texels a leste, na mesma latitude, e a cor clareia até 35 % com
o declive da forma medida em escala grande sobre o elipsoide ajustado a
ela (σ 4°, de 12° a 30°), o gelo
fresco das encostas da bacia na PIA07740; os poços do relevo não mudam.

**Os poços são da pintura**: as 3.488 manchas escuras dela (DoG em
log-luminância sobre o contraste local) viram cratera nos mapas de ALTURA
e NORMAIS, nunca na geometria — a malha da casa é a esfera de relevo de
sempre (256×128), e os 808 mil triângulos do piloto não entram no app. A
detecção embutida da receita acha 5.175 no limiar padrão, não os 3.488
aprovados, e por isso roda com `--pocos fonte/hyperion-pocos.json`. Os
poços ficam ligados por ora, sem interruptor.

**O espelho**: a casa usa direção = (cos φ·cos λ, sin φ, −cos φ·sin λ),
Greenwich no centro; o piloto usava lon = atan2(z, x) — o espelho de λ. A
receita (`relevo-e-cor-de-hiperion.mjs`) nunca inverte coluna à mão: tudo
sai avaliado POR DIREÇÃO. A orientação segue o síncrono declarado, W₀ = 0
na ponta +X do eixo mais comprido — a rotação real é caótica, e o caos
fica confessado aqui, não no shader.

**O mapa de HORIZONTE (item 226, 29/09)**: a sombra de parede dos poços e
da bacia sai assada, não calculada por quadro. Dois RGB de 8 bits, SEM
alfa, 2048×1024, sem perda (`horizon`, `horizon2`): cada canal é
sen(elevação do horizonte)·255 num de seis azimutes de 60° — `horizon` =
0°, 120°, 240° em R, G, B; `horizon2` = 60°, 180°, 300° (0° = leste, 90° =
norte). O quadro é o de `normalDoMapa`: n radial, t = leste, b = norte, azimute de t
para b. A elevação é o máximo, pelo círculo máximo de cada azimute até
60°, do ângulo sobre o plano tangente em que o relevo tapa o céu, lido do
MESMO raio final da altura e da normal (forma medida + poços), numa grade
de 2048×1024 por bilinear. Sem alfa de propósito: o Safari do iPhone
decodifica imagem com alfa pré-multiplicada e perderia o RGB onde o alfa é
zero (42 % dos texels no primeiro ensaio, em RGBA) — dado nunca vai em
alfa nesta casa. Receita:
`gera-horizonte.mjs`, chamada por `relevo-e-cor-de-hiperion.mjs`.

## O relevo medido da Terra (07/10/2026)

A normal da Terra era a `8k_earth_normal_map` do Solar System Scope: um
mapa ARTÍSTICO, sem medida declarada, com declive RMS de 3,0° (|lat| ≤
80°) — mais de três vezes o do relevo medido na mesma faixa (0,89°). Saiu por decisão
DELE pela prancha `capturas/terra-nuvens/relevo/relevo-prancha.jpg`, junto
com a sombra das montanhas (o horizonte, que só Hipérion tinha).

**A fonte é medida**: ETOPO 2022 v1 da NOAA NCEI, a grade de 60″ da
SUPERFÍCIE (no gelo da Antártida e da Groenlândia, o topo do gelo), 21600 ×
10800 em metros sobre o geoide EGM2008, CC0 — citação: *NOAA National
Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global
Relief Model. https://doi.org/10.25921/fd45-gt74*. O GeoTIFF entra pelo
cache (`.cache/terra/`, sha256 em `FONTES.json`), não pela árvore: são
466 MB de matéria-prima.

**A água é espelho**: do espaço, o que a luz desenha é a superfície, e o
fundo do mar não se vê. Os cinco lagos que o ETOPO traz com o fundo —
Baikal, Superior, Michigan–Huron, Erie e Ontário; os outros grandes lagos já
vêm no nível da água (medido em 07/10 contra 40) — sobem até o nível médio
publicado do espelho; depois, tudo abaixo de 0 m vai a 0 m: o oceano, o
Cáspio (−28 m), o Mar Morto e as depressões secas (Qattara, Turpan,
Danakil), ASSUMIDO — na grade do mapa a diferença não se vê.

**A escala é a real, sem exagero**: cada texel da normal de 8192 px (~4,9
km no equador) guarda a inclinação MÉDIA da sua célula, medida nas células
de ~1,85 km da fonte (item 232, 08/10: a receita antiga reduzia a altura e
depois tirava a diferença central sobre dois texels, o que alisava as
encostas pela metade); as derivadas são em metros por metro sobre o raio
equatorial de 6378,137 km, ganho 1. O horizonte é o de Hipérion (seis
azimutes em dois RGB sem alfa, `gera-horizonte.mjs`) sobre o raio R + h,
com a marcha até 3,1° (345 km) feita sobre as células FINAS, cada uma da
sua própria altura, e guardada como a média dos senos em cada texel de 4096
px (~9,8 km). No app a sombra é PARCIAL (`GLSL_SOMBRA_PARCIAL_DO_RELEVO`,
só a Terra): a dispersão dos horizontes finos dentro da célula cresce com a
média (σ/μ ≈ 0,7, medido), e a fração na sombra sai de uma gama de forma 2.
Medidas e pranchas: `capturas/efeitos-timidos/relevo/`.

Receita: `scripts/data/atlas/relevo-terra.mjs`, pela cadeia
(`baixa-texturas.mjs`, `relevoTerra`). O portão da cadeia aprova o conjunto —
o RGB da normal, os dois do horizonte e os números (o ETOPO, o raio, a
marcha e o que cada lago virou) — por sha256, e os três canais são gravados
juntos. O `parametros.json` dos candidatos em `capturas/efeitos-timidos/relevo/`
lista cada escolha.

## A nuvem fina da Terra (08/12/2026)

De perto (opção "Terra de perto"), as nuvens somam ao mapa de sempre o
detalhe de 1 km da **NASA Blue Marble: Clouds**: as duas metades de
21600 × 21600 px, `cloud.E.2001210.21600x21600.png` e
`cloud.W.2001210.21600x21600.png`, da antiga Visible Earth (imagem 57747),
em `https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/`.

**Crédito** (linha da página da imagem): NASA Goddard Space Flight Center
Image by Reto Stöckli (land surface, shallow water, clouds). Enhancements by
Robert Simmon (ocean color, compositing, 3D globes, animation). Data and
technical support: MODIS Land Group; MODIS Science Data Support Team; MODIS
Atmosphere Group; MODIS Ocean Group.

**Licença, como foi lida em 08/12/2026**: a página da imagem não existe mais
(`visibleearth.nasa.gov/images/57747/blue-marble-clouds` redireciona para a
capa do Earth Observatory desde fevereiro de 2026). Foram lidas as últimas
cópias arquivadas: a da página (Wayback, 09/12/2025), que lista as duas
metades e diz "These images are freely available to educators, scientists,
museums, and the public"; e a da política de uso da Visible Earth (Wayback,
06/12/2025): "Most images published in Visible Earth are freely available
for re-publication or re-use, including commercial purposes, except for
where copyright is indicated" e "We ask that you use the credit statement
attached with each image or else credit Visible Earth; the only mandatory
credit is NASA". As diretrizes gerais da NASA
(`nasa.gov/nasa-brand-center/images-and-media/`) pedem a NASA como fonte e
que o uso não sugira endosso.

**O que vai ao ar**: 4.000 ladrilhos WebP (níveis 5 e 6 do mundo, 516 px com
borda de 2) mais o `indice.json`, 108 MiB. No nível 6 cada ponto é a imagem
da NASA limpa por média de área somada ao mapa de hoje ampliado; o nível 5 é
a média 2×2 do 6. O pacote não entra no git: fica anexado ao repositório
(release `nuvens-terra-v1`, `nuvens-terra-bluemarble-n5-6.tar`, sha256
`5dfc292c95ca965072b039caaa4c97ed6c92ab41b514009ab625b074c5d2099c`), e a
publicação o baixa, confere e extrai em `data/terra/nuvens`. Sem a pasta, as
nuvens leem só o mapa de sempre. A ficha da Terra credita a fonte enquanto a
tela a usa, e o selo confessa a soma.

## Pã — a forma medida e o relevo das fotos (08/10)

Pã sai da família esculpida para a dos rochosos com relevo medido, pelo
caminho do Hipérion (`PLAN-LUAS-PEQUENAS.md`; a versão F do piloto, aprovada
pelo dono em 08/10). Forma: o mesmo pacote de Thomas, Joseph & Ansty (2018),
DOI 10.26033/ewy3-jy61, `pan_30k_plt.tab`, no referencial da IAU (longitude
0 = ponto sub-Saturno). A forma inteira é o mapa de ALTURA, raio 0,740482 a
1,450393 de 14 km (`RELEVO_DA_LUA.pan`), da grade radial 512×256 suavizada
a 1° de arco; `BODY_AXES.pan` continua esfera. O meridiano-primo é W₀ = 180°
sobre a órbita da casa (`iauOrientation.ts`): a ponta comprida aponta para
Saturno.

**O relevo fino é das fotos onde elas veem**: 28 quadros calibrados da
Cassini (PDS Ring-Moon Systems Node, COISS_2111; I/F do CISSCAL) projetados
na forma medida, nas escalas abaixo de ~8°, que o modelo resolve pouco ou
nada, na força medida contra as fotos. Cobrem 40,5 % da superfície: no sobrevoo de 2017 o
resto estava de noite. **Ali o relevo fino é INVENTADO**: retalhos de ~9° do
relevo visto, do mesmo terreno e com a mesma direção de sulcos. Das 14
crateras, 4 são as que as fotos mostram, no lugar e no tamanho medidos; 10
foram postas pela densidade medida onde nenhuma foto vê.

**A cor é pintura, não medida**: nenhum mapa de cor de Pã foi publicado. A
pintura por IA do dono sobre o relevo medido foi calibrada pelo espectro
medido em 4 filtros da Cassini e por Buratti et al. 2019, com o albedo fino
dos mesmos 28 quadros onde há foto. Os horizontes são assados do mesmo raio
final; o shader só deixa o relevo tapar o Sol acima do plano radial
(`horizonte: 'soDoRelevo'`), porque as encostas da aba chegam a 65° dele.
Receita e números: `capturas/luas-pequenas/pa/f/notas.md` e `gera-f.mjs`; os
mapas entram pela cadeia como fonte local (`fonte/pan-*.png`), sem giro e
sem bake.

## As seis pequenas de Saturno — a forma medida (17/10)

Dafnis, Atlas, Prometeu, Pandora, Jano e Epimeteu saem da família esculpida
pela receita de Pã (`PLAN-LUAS-PEQUENAS.md`, etapas E4 e E5). Forma: o mesmo
pacote de Thomas, Joseph & Ansty (2018), DOI 10.26033/ewy3-jy61, um
`<lua>_30k_plt.tab` por lua (~27 mil placas), no referencial da IAU
(longitude 0 = ponto sub-Saturno). A forma inteira é o mapa de ALTURA, como
RAZÃO sobre a esfera de `BODY_AXES` (`RELEVO_DA_LUA`): a grade radial 512×256
suavizada a 1° de arco por direção (sem leque no polo), e a normal e os dois
horizontes saem do mesmo raio. Nesta etapa nada fino é inventado: o que o
modelo não resolve fica liso (o acabamento, abaixo, muda isso em duas delas).
O meridiano-primo sai da regra única das síncronas
(`iauOrientation.ts`, `sincronaNaOrbitaDaCasa`): com o W₀ = 0 de antes, o lado
de 180°E (240°E em Epimeteu) ficava de frente para Saturno.

**O acabamento (17/10)**: as seis saíram do cinza provisório pela receita
de Pã. O claro e escuro do mapa de cor é uma pintura por IA (o pedido em
`capturas/luas-pequenas/<lua>/pedido-ia.md`) misturada às fotos calibradas
da Cassini onde elas veem (em Dafnis e Prometeu, só a pintura), e a cor é a
medida; o relevo fino das fotos entra em Atlas, Pandora e Epimeteu, e nas
duas últimas, onde nenhuma foto vê, ele é INVENTADO por código com retalhos
do relevo das fotos da própria lua; em Dafnis fica só a forma medida (Jano,
Epimeteu e Prometeu ganharam depois o relevo fino v6: crateras marcadas a olho
nas fotos, as demais inventadas). O que cada mapa é, canal por canal, está na
tabela "a imagem", abaixo. **Prometeu**: o nó de anéis do PDS barrou os downloads (HTTP 429); as
fotos vieram cruas do nó PDS Imaging e entram só no relevo, ainda não na cor; o mapa é o tom largo da pintura v2
(albedo puro, sem sombra) com o fino dela atenuado ao contraste que as fotos
mediram em Pandora, e o brilho por hemisfério de Hedman et al. 2020
(`prometheus/acabamento/gera.mjs`). Receita e
números: a forma em `capturas/luas-pequenas/seis/` (`gera.mjs`,
`instala.mjs`, `produtos/<lua>/numeros.json`), o acabamento em
`capturas/luas-pequenas/<lua>/acabamento/`; os mapas entram pela cadeia como
fonte local (`fonte/<lua>-*.png`), sem giro e sem bake.

## A CONFISSÃO NA TELA — este arquivo é lido por máquina

**Não edite as duas tabelas abaixo achando que são prosa.**
`scripts/data/atlas/gera-manifest-texturas.mjs` LÊ esta seção e grava cada
linha em `public/data/atlas/texturas.json`; a ficha do objeto (item 74)
imprime a frase na seção “a imagem”. É por isso que ela mora aqui e não em
código: os vereditos da bancada estão nas seções acima, e uma segunda cópia
deles num arquivo `.mjs` envelheceria calada — que é exatamente o defeito
que este documento existe para não ter. Os parágrafos acima são o veredito
completo; a tabela é a UMA FRASE que cabe na tela.

O gerador **falha** se este título sumir, se uma linha vier malformada, se
citar um `corpo/canal` que não existe em `ORIGENS` ou, na *a forma*, um
corpo que não existe em `scripts/data/atlas/fonte/corpos-fonte.json`. Frase
curta (até ~240 caracteres: o que é medido, o que é inventado ou derivado, e
de quê; a história fica nas seções acima), sem ponto final, sem nome de
script, número de item ou "esta casa" (o `lib-texturas.test.mjs` cobra), na
voz de quem admite — o visitante lê isto ao lado da foto. Nas duas tabelas, a coluna `selo` (`medido`, `derivado` ou
`inventado`, e o gerador falha com outro valor ou sem nenhum) é o tier mais
fraco do que a nota confessa sobre o que se vê naquele canal ou naquela
forma — `inventado` se alguma parte
foi feita por código ou IA onde nada a observou, `derivado` se alguma parte
foi estimada, inferida, preenchida ou tingida a partir de medidas por método
declarado, `medido` nos outros casos (resolução, emenda, topo de nuvem, o
limite do próprio produto medido) —, e a ficha a imprime como o selo da
linha, com `inventado` no tier artístico. **Canal misto** (16/10/2026,
decisão do dono: "mostrar o selo junto com a porcentagem, em todos os
corpos"): a coluna pode trazer as PARTES, `medido 21 · derivado 41 ·
inventado 38` — a porcentagem da ÁREA em cada tier presente, na ordem
medido → derivado → inventado, duas ou três, cada uma acima de zero,
inteira ou com uma casa de vírgula, somando 100 (±1; o gerador falha
fora disso). O selo da linha continua sendo o mais fraco delas, e a ficha
mostra cada parte com o ponto do tier dela. Canal de um tier só se escreve
como antes; a parte se classifica pela mesma regra, área por área.

**As três regras do formato** — quem lê é `lerTabelasDaConfissao`
(`scripts/data/atlas/lib-texturas.mjs`), a mesma função no gerador e no
`data:verify`:

1. Os subtítulos das tabelas **começam** com `a imagem` e `a forma`; o que
   vem depois (o número do item) é livre.
2. Esta seção é a **última do arquivo** — a leitura vai deste título até o
   fim, então um `##` depois dele engoliria as tabelas. Seção nova entra
   **acima**.
3. Editar uma linha aqui não muda a tela sozinha: quem republica é
   `npm run data:texturas`, e o `data:verify` reprova enquanto o manifesto
   não trouxer exatamente estas frases.

As duas listas de corpos **não** estão escritas em código nenhum: quem manda
são as linhas abaixo, e uma quinta linha legítima passa a ser cobrada sem
tocar num `.mjs`.

### a imagem (item 19)

| corpo/canal | selo | nota |
| --- | --- | --- |
| ceres/map | derivado | mosaico real da Dawn, mas fotografado no filtro claro: a cor é um tingimento uniforme do app, e o polo sul, que a sonda pegou em noite polar, foi preenchido com a média da faixa de latitude vizinha |
| pluto/map | inventado | mapa em cor real da New Horizons; os 30 % nunca fotografados (o polo sul, em noite polar) levam cor INVENTADA por código; no lado de trás, visto de longe, o detalhe fino também é inventado; a sombra das fotos saiu onde o relevo medido a explica |
| charon/map | inventado | mosaico real da New Horizons, sem cor: não existe mapa global em cor de Caronte; o terço sul, em noite polar, leva cor INVENTADA por código, e o detalhe fino do lado de trás também é inventado; a sombra das fotos saiu onde o relevo medido a explica |
| titan/map | medido | 720×360, só a névoa laranja: o mosaico Cassini de mais resolução mostra emendas de longitude na esfera e não entrou |
| europa/map | derivado | mosaico real da Voyager e da Galileo, em cinza: não existe mapa global em cor de Europa, e a cor é INFERIDA do brilho pelo app, com os tons medidos numa foto em cor da Galileo de um só hemisfério; a calota sul sem imagem leva o tom da faixa vizinha |
| venus/map | derivado | é o topo de nuvens, não o chão; as marcas são as que aparecem no ultravioleta, com menos contraste e em tom creme: a olho nu as nuvens são quase lisas; só a cor média é medida |
| uranus/map | derivado | o tom de cada latitude vem dos mapas do Hubble de outubro de 2026, em três cores; o Hubble só vê o norte, e o sul repete o último tom medido |
| neptune/map | derivado | o tom de cada latitude vem dos mapas do Hubble de agosto de 2026; a grande mancha escura e as nuvens são um desenho das que a Voyager viu em 1989 e que já sumiram; acima de 47° norte o tom é repetido |
| iapetus/map | derivado | foto em cinza, tingida com a cor medida: os tons largos vêm do mosaico da Cassini de Paul Schenk, com a diferença entre os dois lados esticada até a medida, e o desenho fino, do mosaico da USGS, com o contraste ajustado pelo app |
| mars/map | medido 97,6 · derivado 2,4 | foto da Viking com a cor média do planeta medida; no gelo e nas manchas mais neutras (2,4 % da área) o vermelho foi reposto por uma conta do app, para o gelo sair branco como na foto; o tom exato do gelo não foi medido |
| enceladus/height | medido 94,4 · derivado 0,6 · inventado 5 | relevo medido: 82 % pelo DEM de 200 m (Schenk & McKinnon 2024) e 2 % pelo modelo de 100 m do polo sul (Park et al. 2024); 5 % inventado com pedaços dele; 10 % alisado; 0,6 % derivado das fotos |
| enceladus/normal | medido 94,4 · derivado 0,6 · inventado 5 | relevo medido: 82 % pelo DEM de 200 m (Schenk & McKinnon 2024) e 2 % pelo modelo de 100 m do polo sul (Park et al. 2024); 5 % inventado com pedaços dele; 10 % alisado; 0,6 % derivado das fotos |
| mimas/height | medido | medido pelo modelo de forma da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e fica liso: aparece a bacia de Herschel, não as crateras pequenas |
| mimas/normal | medido | medido pelo modelo de forma da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e fica liso: aparece a bacia de Herschel, não as crateras pequenas |
| mimas/horizon | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e não faz sombra |
| mimas/horizon2 | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025); o que é menor que ~2,2 km não está no modelo e não faz sombra |
| tethys/height | medido | medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 4,8 % da superfície; no resto, o que é menor que ~6 km não está no modelo e fica liso |
| tethys/normal | medido | medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 4,8 % da superfície; no resto, o que é menor que ~6 km não está no modelo e fica liso |
| tethys/horizon | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 4,8 % da superfície; no resto, o que é menor que ~6 km não faz sombra |
| tethys/horizon2 | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 4,8 % da superfície; no resto, o que é menor que ~6 km não faz sombra |
| dione/height | medido | medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não está no modelo e fica liso |
| dione/normal | medido | medido pelo modelo de forma da Cassini (SPC, 2025), com 4 modelos regionais de 235–405 m em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não está no modelo e fica liso |
| dione/horizon | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não faz sombra |
| dione/horizon2 | medido | a sombra, em seis azimutes, é assada da forma medida pelo modelo da Cassini (SPC, 2025) e de 4 modelos regionais em 3,9 % da superfície; no resto, o que é menor que ~6,4 km não faz sombra |
| rhea/height | derivado | relevo MEDIDO pela Cassini nas escalas acima de ~30 km; as crateras menores estão onde a foto da Cassini as mostra, mas a profundidade, a borda e o desgaste delas são ESTIMADOS por uma regra pelo tamanho; as escarpas finas estão só na cor, não no relevo |
| rhea/normal | derivado | relevo MEDIDO pela Cassini nas escalas acima de ~30 km; as crateras menores estão onde a foto da Cassini as mostra, mas a profundidade, a borda e o desgaste delas são ESTIMADOS por uma regra pelo tamanho; as escarpas finas estão só na cor, não no relevo |
| iapetus/height | inventado | não existe mapa de altura medido de Jápeto: o relevo é INVENTADO pelo app, ancorado no medido — a crista, de até 20 km, e as crateras estão onde o catálogo da IAU e as fotos da Cassini mostram; o perfil da crista, a profundidade das crateras e o chão liso são inventados |
| iapetus/normal | inventado | não existe mapa de altura medido de Jápeto: o relevo é INVENTADO pelo app, ancorado no medido — a crista, de até 20 km, e as crateras estão onde o catálogo da IAU e as fotos da Cassini mostram; o perfil da crista, a profundidade das crateras e o chão liso são inventados |
| hyperion/map | inventado | não existe mapa de cor de Hipérion publicado (ela gira de modo caótico): o mapa é uma pintura por IA generativa sobre o relevo medido, com uma mancha em estrela apagada e as encostas íngremes clareadas pelo app — nada na cor é medida |
| hyperion/height | inventado | a forma é medida pela Cassini, mas os 3.488 poços cavados nela não são: saem das manchas escuras da pintura por IA |
| hyperion/horizon | inventado | a sombra, em seis azimutes, é assada da forma medida pela Cassini, mas a dos 3.488 poços não é medida: eles saem das manchas escuras da pintura por IA |
| hyperion/horizon2 | inventado | a sombra, em seis azimutes, é assada da forma medida pela Cassini, mas a dos 3.488 poços não é medida: eles saem das manchas escuras da pintura por IA |
| pan/map | inventado | não existe mapa de cor de Pã publicado: a cor é uma pintura por IA generativa, calibrada pelo espectro medido pela Cassini; o claro e escuro vem de 28 fotos da Cassini nos 40,5 % da superfície que elas veem — no resto, é o da pintura |
| pan/height | derivado 40,5 · inventado 59,5 | a forma é medida pela Cassini; o relevo fino vem de 28 fotos, que cobrem 40,5 % da superfície, e no resto, que nenhuma foto viu de dia, é INVENTADO por código; das 14 crateras, só 4 são reais — as outras 10 foram postas pela densidade medida |
| pan/normal | derivado 40,5 · inventado 59,5 | a forma é medida pela Cassini; o relevo fino vem de 28 fotos, que cobrem 40,5 % da superfície, e no resto, que nenhuma foto viu de dia, é INVENTADO por código; das 14 crateras, só 4 são reais — as outras 10 foram postas pela densidade medida |
| pan/horizon | derivado 40,5 · inventado 59,5 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que só é medido pelas fotos em 40,5 % da superfície: no resto ele é INVENTADO, e 10 das 14 crateras foram postas pela densidade medida |
| pan/horizon2 | derivado 40,5 · inventado 59,5 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que só é medido pelas fotos em 40,5 % da superfície: no resto ele é INVENTADO, e 10 das 14 crateras foram postas pela densidade medida |
| daphnis/map | inventado | não existe mapa de cor de Dafnis publicado: o claro e escuro é uma pintura por IA generativa, quase uniforme, com as cristas um pouco mais claras onde o relevo medido as põe; a cor é a medida pela Cassini para o corpo inteiro |
| daphnis/height | medido | a forma inteira, medida pelo modelo de Thomas, Joseph & Ansty (Cassini, ~27 mil placas), suavizada a 1° de arco: o relevo mais fino que o modelo fica liso, sem nada inventado |
| daphnis/normal | medido | a forma inteira, medida pelo modelo de Thomas, Joseph & Ansty (Cassini, ~27 mil placas), suavizada a 1° de arco: o relevo mais fino que o modelo fica liso, sem nada inventado |
| daphnis/horizon | medido | a sombra, em seis azimutes, é assada da forma medida pela Cassini (Thomas, Joseph & Ansty), suavizada a 1° de arco: o relevo mais fino que o modelo não faz sombra |
| daphnis/horizon2 | medido | a sombra, em seis azimutes, é assada da forma medida pela Cassini (Thomas, Joseph & Ansty), suavizada a 1° de arco: o relevo mais fino que o modelo não faz sombra |
| atlas/map | inventado | não existe mapa de cor de Atlas publicado: a cor é uma pintura por IA generativa, com a cor medida pela Cassini; o claro e escuro fino vem de 14 fotos da Cassini nos 38,3 % da superfície que elas veem — no resto, é o da pintura |
| atlas/height | medido 61,7 · derivado 38,3 | a forma é medida pela Cassini; o relevo fino vem de 14 fotos, que cobrem 38,3 % da superfície; no resto fica só a forma medida, lisa, sem relevo nem cratera inventados |
| atlas/normal | medido 61,7 · derivado 38,3 | a forma é medida pela Cassini; o relevo fino vem de 14 fotos, que cobrem 38,3 % da superfície; no resto fica só a forma medida, lisa, sem relevo nem cratera inventados |
| atlas/horizon | medido 61,7 · derivado 38,3 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 38,3 % da superfície; no resto, só a forma medida faz sombra |
| atlas/horizon2 | medido 61,7 · derivado 38,3 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 38,3 % da superfície; no resto, só a forma medida faz sombra |
| prometheus/map | inventado | não existe mapa de cor de Prometeu publicado: o claro e escuro é uma pintura por IA generativa, o tom largo com o detalhe fino bem atenuado; a cor e o brilho de cada hemisfério são os medidos pela Cassini; as fotos da Cassini ainda não entram na cor |
| prometheus/height | medido 61 · derivado 4 · inventado 35 | forma medida pela Cassini (Thomas, Joseph & Ansty); 137 crateras, 2 vales e 1 escarpa marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Prometeu |
| prometheus/normal | medido 61 · derivado 4 · inventado 35 | forma medida pela Cassini (Thomas, Joseph & Ansty); 137 crateras, 2 vales e 1 escarpa marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Prometeu |
| prometheus/horizon | medido 61 · derivado 4 · inventado 35 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| prometheus/horizon2 | medido 61 · derivado 4 · inventado 35 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| pandora/map | inventado | não existe mapa de cor de Pandora publicado: a cor e o brilho de cada hemisfério são os medidos pela Cassini; o tom largo é uma pintura por IA generativa e o claro e escuro fino vem de 26 fotos da Cassini nos 49,1 % da superfície que elas veem |
| pandora/height | derivado 49,1 · inventado 50,9 | a forma é medida pela Cassini; o relevo fino vem de 26 fotos nos 49,1 % da superfície que elas veem e, no resto, é INVENTADO por código, copiando em retalhos o relevo das fotos de Pandora; nenhuma cratera foi posta |
| pandora/normal | derivado 49,1 · inventado 50,9 | a forma é medida pela Cassini; o relevo fino vem de 26 fotos nos 49,1 % da superfície que elas veem e, no resto, é INVENTADO por código, copiando em retalhos o relevo das fotos de Pandora; nenhuma cratera foi posta |
| pandora/horizon | derivado 49,1 · inventado 50,9 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 49,1 % da superfície; no resto, ele é INVENTADO com retalhos do relevo das fotos de Pandora |
| pandora/horizon2 | derivado 49,1 · inventado 50,9 | a sombra, em seis azimutes, é assada da forma medida pela Cassini e do relevo fino, que vem das fotos em 49,1 % da superfície; no resto, ele é INVENTADO com retalhos do relevo das fotos de Pandora |
| janus/map | derivado | não existe mapa de cor de Jano publicado: a cor é a medida pela Cassini; o claro e escuro largo vem de 6 fotos da Cassini nos 26,6 % da superfície que elas veem e, no resto, de uma pintura por IA generativa, só no tom largo; o brilho de cada hemisfério é o medido |
| janus/height | medido 30 · derivado 3 · inventado 67 | forma medida pela Cassini (Thomas, Joseph & Ansty); 150 crateras marcadas a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Jano |
| janus/normal | medido 30 · derivado 3 · inventado 67 | forma medida pela Cassini (Thomas, Joseph & Ansty); 150 crateras marcadas a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Jano |
| janus/horizon | medido 30 · derivado 3 · inventado 67 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| janus/horizon2 | medido 30 · derivado 3 · inventado 67 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| epimetheus/map | derivado | não existe mapa de cor de Epimeteu publicado: a cor é a medida pela Cassini; o claro e escuro largo vem de 5 fotos da Cassini nos 34 % da superfície que elas veem e, no resto, de uma pintura por IA generativa, só no tom largo; o brilho de cada hemisfério é o medido |
| epimetheus/height | medido 32 · derivado 7 · inventado 61 | forma medida pela Cassini (Thomas, Joseph & Ansty); 305 crateras e 5 sulcos marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Epimeteu |
| epimetheus/normal | medido 32 · derivado 7 · inventado 61 | forma medida pela Cassini (Thomas, Joseph & Ansty); 305 crateras e 5 sulcos marcados a olho nas fotos da Cassini entram no lugar; as demais são inventadas com a contagem e o desgaste medidos em Epimeteu |
| epimetheus/horizon | medido 32 · derivado 7 · inventado 61 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| epimetheus/horizon2 | medido 32 · derivado 7 · inventado 61 | a sombra, em seis azimutes, é assada do relevo acima (forma medida, crateras das fotos e inventadas), sem as covas menores que um texel |
| phobos/map | derivado | a foto do Viking (mosaico global da USGS, 40 pixels por grau), em cinza, cobre 99,6 % do corpo; a cor é tingida pelo app a partir do albedo e das razões de cor medidos |
| phobos/height | medido | a forma inteira, medida pelo modelo de Gaskell (3,1 milhões de placas, NASA PDS); o relevo fino não mora aqui, mora na luz |
| phobos/normal | medido 21 · derivado 41 · inventado 38 | relevo fino (35–140 m), por área: 21 % medido (Gaskell), 41 % derivado das fotos do Viking (crateras e poços), 38 % inventado com as estatísticas de Fobos; os sulcos estão só na imagem, sem relevo |
| phobos/horizon | medido 21 · derivado 41 · inventado 38 | a sombra, em seis azimutes, é assada da forma medida (Gaskell) e do relevo fino, que por área é 21 % medido, 41 % derivado das fotos do Viking e 38 % inventado com as estatísticas de Fobos |
| phobos/horizon2 | medido 21 · derivado 41 · inventado 38 | a sombra, em seis azimutes, é assada da forma medida (Gaskell) e do relevo fino, que por área é 21 % medido, 41 % derivado das fotos do Viking e 38 % inventado com as estatísticas de Fobos |
| deimos/map | derivado 14 · inventado 86 | 14 % é foto nítida do Viking, 79 % é foto vista só de longe com o detalhe fino pintado por IA a partir de números medidos, 7 % (a faixa nunca vista de perto) é pintura por IA; a cor segue as medidas |
| deimos/height | medido 90 · derivado 10 | a forma, medida pelo modelo de Thomas (Viking, grade de 5°), suavizada a 2° e com ~10 % interpolado entre as medidas; o relevo fino não mora aqui, mora na luz |
| deimos/normal | derivado 13 · inventado 87 | relevo fino (20–80 m), por área: 0 % medido, 13 % derivado da foto nítida do Viking, 87 % inventado com a densidade de crateras de Deimos e a profundidade das de Fobos, pois Deimos não tem relevo fino medido |
| deimos/horizon | derivado 13 · inventado 87 | a sombra, em seis azimutes, é assada da forma medida (Thomas) e do relevo fino, que por área é 13 % derivado da foto nítida e 87 % inventado, com a profundidade das crateras vinda de Fobos |
| deimos/horizon2 | derivado 13 · inventado 87 | a sombra, em seis azimutes, é assada da forma medida (Thomas) e do relevo fino, que por área é 13 % derivado da foto nítida e 87 % inventado, com a profundidade das crateras vinda de Fobos |
| vesta/map | medido 95,2 · derivado 2,3 · inventado 2,5 | foto da Dawn corrigida pela DLR, sem sombra assada: a luz vem da forma e do relevo medidos, conferida contra fotos da Dawn; o inventado é terreno medido posto na calota norte e pintura por IA em fundos de cratera em sombra |
| vesta/height | medido 97,9 · derivado 2,1 | a forma inteira, medida pelo modelo da equipe de gravidade da Dawn (Park et al., NASA) em 97,9 % da área; na calota norte, nunca vista (2,1 %), é a forma grande do próprio modelo, sem foto; o relevo fino não mora aqui, mora na luz |
| vesta/normal | medido 97,4 · derivado 0,4 · inventado 2,1 | relevo fino (mapa de altura da DLR, 64 pixels por grau), por área: 97,4 % medido (Preusker et al.), 0,4 % liso nos fundos de cratera em sombra (só a forma), 2,1 % inventado: terreno medido de Vesta posto na calota norte nunca vista, a medida é real e o lugar não |
| vesta/horizon | medido 97,4 · derivado 0,4 · inventado 2,1 | a sombra, em seis azimutes, é assada da forma medida (Dawn) e do relevo fino, que por área é 97,4 % medido (DLR), 0,4 % liso nos fundos de cratera em sombra e 2,1 % inventado: terreno medido de Vesta posto na calota norte nunca vista |
| vesta/horizon2 | medido 97,4 · derivado 0,4 · inventado 2,1 | a sombra, em seis azimutes, é assada da forma medida (Dawn) e do relevo fino, que por área é 97,4 % medido (DLR), 0,4 % liso nos fundos de cratera em sombra e 2,1 % inventado: terreno medido de Vesta posto na calota norte nunca vista |
| earth/normal | medido | relevo MEDIDO pelo ETOPO 2022 da NOAA, na escala real e sem exagero (no gelo polar, o topo do gelo); cada texel de ~4,9 km guarda a inclinação média medida a ~1,85 km; a água é um espelho, e as depressões secas abaixo do mar ficam no nível do mar |
| earth/horizon | derivado | a sombra das montanhas, em seis azimutes, é assada do mesmo relevo MEDIDO (ETOPO 2022 da NOAA) na escala real, sem exagero, com o horizonte medido sobre as células de ~1,85 km da fonte e guardado como a média de cada texel de 4096 px (~9,8 km); a sombra é PARCIAL, a fração da célula que fica na sombra, por uma lei tirada dos próprios dados (a dispersão dos horizontes finos cresce com a média); a água é um espelho, como na normal: o oceano, o Cáspio, o Mar Morto e as depressões secas no nível do mar, e os cinco lagos com fundo no nível da água |
| earth/horizon2 | derivado | a sombra das montanhas, em seis azimutes, é assada do mesmo relevo MEDIDO (ETOPO 2022 da NOAA) na escala real, sem exagero, com o horizonte medido sobre as células de ~1,85 km da fonte e guardado como a média de cada texel de 4096 px (~9,8 km); a sombra é PARCIAL, a fração da célula que fica na sombra, por uma lei tirada dos próprios dados (a dispersão dos horizontes finos cresce com a média); a água é um espelho, como na normal: o oceano, o Cáspio, o Mar Morto e as depressões secas no nível do mar, e os cinco lagos com fundo no nível da água |
| moon/normal | medido | topografia real do LRO reamostrada para 4096 px: cada texel cobre ~2,7 km, então o que a luz desenha é a cratera, não a pedra dentro dela |
| mercury/normal | medido | topografia real da MESSENGER reamostrada de 665 m para 4096 px: cada texel cobre ~3,7 km, e a média de latitude usou 2 das 5,6 linhas de origem |
| mars/normal | medido | topografia real do MOLA a 16 pixels por grau: cada texel cobre ~5,2 km, então o que a luz desenha é o vulcão e o cânion, nunca a duna |
| ceres/normal | medido | topografia real da Dawn reamostrada de 137 m para 4096 px: cada texel cobre 0,73 km, o mais fino do app, e a média de latitude usou 2 das 5,3 linhas de origem |
| pluto/normal | inventado | topografia real da New Horizons em menos da metade do globo, o hemisfério do sobrevoo e a calota norte; o resto é relevo INVENTADO por código, com pedaços do terreno medido postos pelo mapa geológico e as crateras do catálogo no lugar; o sul é palpite |
| charon/normal | inventado | topografia real da New Horizons só no hemisfério voltado para Plutão, menos da metade do globo; o resto é relevo INVENTADO por código, com pedaços do terreno medido postos por um mapa de terrenos que é palpite e as crateras do catálogo no lugar; o sul é palpite |
| miranda/map | inventado | o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida |
| ariel/map | inventado | o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida |
| umbriel/map | inventado | o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida |
| titania/map | inventado | o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida |
| oberon/map | inventado | o mapa inteiro é um redesenho por IA generativa: o sul segue o mosaico da Voyager 2 (1986), o norte, nunca visto, é inventado — nada aqui é medida |
| triton/map | inventado | o mapa inteiro é um redesenho por IA generativa: a parte fotografada segue o mapa da Voyager 2 (1989), o resto, nunca visto, é inventado — nada aqui é medida |
| hygiea/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |
| pallas/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |
| haumea/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |
| makemake/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |
| eris/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |
| quaoar/map | inventado | não existe foto da superfície: o mapa é uma ilustração por IA generativa a partir dos fatos conhecidos (tamanho, albedo, cor, crateras vistas de longe) — nada aqui é medida |

### a forma (item 20)

Três famílias. Primeiro, os três corpos cujo modelo de forma IRREGULAR
existe publicado e **não** é carregado: a casa não tem
`GLTFLoader`/`OBJLoader` (pendência **P-F7-MESH**, acima) e desenha o
elipsoide de `BODY_AXES`. Depois, a lua de Saturno da S3 que segue
esculpida (Febe), o caso oposto — tem malha, e a malha é INVENTADA a partir das
dimensões publicadas (item 134/S3, seção acima); Hipérion, Pã, Dafnis, Atlas,
Prometeu, Pandora, Jano e Epimeteu saíram (forma medida, tabela de cima). Por fim, Fobos, Deimos e Vesta, que têm a forma MEDIDA por
mapa de altura (modelos de Gaskell, de Thomas e o da equipe de gravidade da
Dawn, sobre o elipsoide) e ficam aqui porque a nota diz a proporção: `medido`
se toda a forma é medida, em partes (`medido 90 · derivado 10`) se parte é
interpolada entre medidas ou vem sem foto. O selo segue a regra da tabela de cima: o corpo
redondo de verdade, desenhado pelo elipsoide dos eixos medidos, é `medido`; o
elipsoide ou a esfera no lugar de uma forma irregular medida que a casa ainda
não carrega é `derivado` (um ajuste das medidas, não a forma); a malha
esculpida, com crateras procedurais, é `inventado`. Corpo sem linha aqui é o
elipsoide dos eixos medidos, `medido`.

| corpo | selo | nota |
| --- | --- | --- |
| pallas | derivado | esfera do raio médio, sem malha: a forma irregular do DAMIT existe publicada e o app ainda não a carrega |
| hygiea | derivado | esfera do raio médio, sem malha: a forma irregular do DAMIT existe publicada e o app ainda não a carrega |
| haumea | derivado | elipsoide, sem malha: a forma irregular medida por ocultação existe publicada e o app ainda não a carrega |
| phobos | medido | 100 % medida pelo modelo de forma de Gaskell (3,1 milhões de placas, NASA PDS), posto sobre o elipsoide da IAU |
| deimos | medido 90 · derivado 10 | ~90 % medida pelo modelo de forma de Thomas (Viking; grade de 5°, suavizada a 2°) e ~10 % interpolada entre as medidas |
| vesta | medido 97,9 · derivado 2,1 | modelo de forma da equipe de gravidade da Dawn (Park et al., NASA, 12,6 milhões de placas, ~0,4 km): 97,9 % da área tem foto; na calota norte, nunca vista (2,1 %), vale a forma grande do próprio modelo, sem foto |
| phoebe | inventado | geometria esculpida por código a partir das dimensões Cassini — não é medida ponto a ponto: as crateras são procedurais |
