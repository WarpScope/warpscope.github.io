// ============================================================
// A TABELA pt-BR — a língua da casa, e a FONTE das chaves.
//
// Cada valor aqui é, letra por letra, o texto que estava escrito no
// componente antes do item 130: a tabela nasceu de mudança de ENDEREÇO,
// não de redação. Chave nova nasce aqui primeiro; `en.ts` é tipado
// contra este objeto, então uma tradução que falte não compila.
//
// `{param}` é o buraco que `t()` preenche. Nome de parâmetro é palavra
// do assunto (`{nome}`, `{total}`), nunca posição — a ordem das palavras
// muda de língua para língua, e é exatamente essa mudança que uma tabela
// posicional perderia.
//
// O QUE NÃO ESTÁ AQUI, e é decisão: a prosa das fichas dos corpos
// (`public/data/atlas/corpos.json`) e as legendas do filme
// (`three/cinematic/roteiros/*.json`) moram no DADO, e as fases 2 e 3 do
// item 130 as traduzem lá. Texto de auditoria — o `cadastroDeRepresentacoes`,
// a `razao` de cada entrada de `escala.ts`, os rótulos das portas de
// depuração da URL — nunca chega ao visitante e continua só em pt.
// ============================================================

export const PT = {
  // ---- o app -------------------------------------------------------
  'app.titulo': 'WarpScope — Viagem pela Via Láctea',
  'hud.nome': 'WarpScope',
  // a `<meta name="description">` do `index.html` — estática em pt-BR
  // para quem lê a página sem JS (buscador, prévia de link); o
  // `main.tsx` a reescreve quando a língua se resolve.
  'app.descricao':
    'Uma viagem cinematográfica por 18.543 estrelas do catálogo HYG e pela Via Láctea completa.',

  // ---- a tela de carregamento e os véus (`components/Hud.tsx`) ------
  'hud.kicker': 'HYG · VIA LÁCTEA · TEMPO REAL',
  'hud.etapaAnuncio': 'Etapa {i} de {total} — {rotulo}',
  'hud.progressoCarregamento': 'Progresso do carregamento',
  // o que as cenas da tela de carga desenham (`components/telaDeCarga/`):
  // os nomes das constelações do céu, a pílula do Sol na galáxia e o
  // contador de estrelas do céu (os números chegam já no milhar da língua)
  'hud.carga.cruzeiro': 'Cruzeiro do Sul',
  'hud.carga.escorpiao': 'Escorpião',
  'hud.carga.sagitario': 'Sagitário',
  'hud.carga.voceEstaAqui': 'o Sol · você está aqui',
  'hud.carga.contador': '{n} de {total} estrelas',
  'hud.falhaEmVoo': 'FALHA DURANTE A VIAGEM',
  'hud.falhaNoBoot': 'FALHA DE INICIALIZAÇÃO',
  'hud.falhaEmVooTitulo': 'A viagem parou',
  'hud.falhaNoBootTitulo': 'A viagem não pôde começar',
  'hud.falhaEmVooNota': 'a cena deixou de ser desenhada — recarregue para começar de novo',
  'hud.falhaNoBootNota': 'a cartografia parou na etapa {i}/{total} — {rotulo}',
  'hud.falhaMaisLeve': 'ao tentar de novo, a viagem recomeça com imagens mais leves',
  'hud.tentarNovamente': 'Tentar novamente',
  'hud.falhaDetalhes': 'Detalhes técnicos',
  'hud.fatalTick': 'A Viagem parou de desenhar: ',
  'hud.semWebgl2':
    'Este navegador só tem WebGL 1, e a Viagem precisa de WebGL 2 para desenhar a galáxia. Atualize o navegador (ou ative a aceleração de hardware) e tente de novo.',
  'hud.semWebgl':
    'Este navegador está sem WebGL utilizável — a Viagem precisa dele para desenhar a galáxia. Atualize o navegador ou ative a aceleração de hardware e tente de novo.',
  'hud.fatalContexto':
    'A placa de vídeo desistiu de desenhar a Viagem — o navegador tirou o contexto 3D desta página.',
  'hud.abertura.explorar': 'Explorar',
  'hud.abertura.assistir': 'Assistir',
  'hud.abertura.linha1': 'do Sol às supergigantes de Órion, ao coração da galáxia — e de volta',
  'hud.abertura.linha2':
    '328.749 estrelas de catálogo · Via Láctea volumétrica reconstruída em tempo real',
  'hud.porta.explorarNota': 'você pilota a câmera, sem roteiro nem relógio',
  'hud.porta.voo': 'Voo livre',
  'hud.porta.atlas': 'Explorar o Atlas',
  'hud.porta.atlasNota': 'o céu de hoje: visite os planetas e corra o tempo',
  'hud.duracaoCom': '{min} min {seg} s',
  'hud.duracaoMin': '{min} min',
  // OS FILMES DA ESCOLHA — o nome e a nota de cada um, lidos pela capa, pelo
  // "Mais" e pelo Atlas (`Filme.titulo`/`nota`, `cinematic/filme.ts`).
  // A nota do solar diz até onde o filme chega HOJE; muda com o roteiro novo.
  'hud.filme.galactico.titulo': 'Viagem galáctica',
  'hud.filme.galactico.nota': 'do Sol ao centro da Via Láctea — e de volta',
  'hud.filme.solar.titulo': 'Viagem solar',
  'hud.filme.solar.nota': 'do Sol a Saturno, até a Terra virar um ponto',
  'hud.filme.estelar.titulo': 'Viagem estelar',
  'hud.filme.estelar.nota': 'a vida de uma estrela, contada pelas vizinhas do Sol',
  'hud.fim.deVoltaACasa': 'de volta a casa',
  // A TELA FINAL DE CADA FILME (`Filme.encerramento`, `cinematic/filme.ts`): o
  // galáctico guarda a citação no roteiro do fim e só a nota do rodapé é chave
  // (abaixo); o solar diz uma linha e um crédito próprios. PROVISÓRIOS — a linha
  // da tese do filme e a procedência dos dados, até o roteiro novo fechar.
  'hud.fim.rodape':
    'estrelas nomeadas em posições reais · Via Láctea reconstruída a partir de dados científicos',
  'hud.fim.solar.linha': 'Um fogo só. Cada mundo faz uma coisa diferente com ele.',
  'hud.fim.solar.credito':
    'posições reais de janeiro de 2026 · mapas das sondas, reconstruídos',
  'hud.fim.estelar.linha': 'Toda estrela é um lugar.',
  'hud.fim.estelar.credito': 'estrelas, aglomerados e nebulosa em posições reais · superfícies pelas medidas de cada estrela',
  'hud.fim.reviver': 'Reviver a viagem',
  'hud.fim.ficarAqui': 'Ficar neste céu',
  'hud.progressoDaViagem': 'Progresso da viagem',
  'hud.capituloDeTotal': '{n} de {total} — {texto}',
  'hud.capitulos': '{total} capítulos',

  // ---- as etapas do carregamento (`three/director.ts`) --------------
  'etapa.catalogs': 'recebendo os catálogos…',
  'etapa.stars': 'acordando 328.749 estrelas…',
  'etapa.dust': 'assando a poeira do disco…',
  'etapa.structure': 'acoplando braços e warp…',
  'etapa.galaxy': 'semeando o disco galáctico…',
  'etapa.layers': 'revelando as lâminas do disco…',
  'etapa.shaders': 'compilando os shaders…',

  // ---- a barra de controles (`components/BarraOuAlcas.tsx`) ---------
  // OS GLIFOS SAÍRAM (Lote 4, item 2): as chaves abaixo hospedam texto
  // puro desde que `<Icone>` (SVG) assumiu o desenho ao lado — a mesma
  // troca que o Lote 2b já tinha feito em Busca/Camadas/Tempo. Ficam
  // glifo+texto só os botões do FILME (`barra.reviver`, `barra.retomar`,
  // `barra.pausar`), fora do escopo deste lote.
  'barra.ajustes': 'Ajustes',
  'barra.ajustesAria': 'Ajustes de renderização',
  'barra.reviver': '↻ Reviver',
  'barra.entrarNoAtlas': 'Entrar no Atlas',
  // O VOO LIVRE TEM VOLTA (item 2): botão que fica ao lado do ↻ Reviver
  // na barra do voo livre e chama o MESMO `entrarNoAtlas` da porta da
  // abertura e do "Entrar no Atlas" do pausar-e-olhar.
  'barra.atlas': 'Atlas',
  'barra.atlasAria': 'Voltar ao Atlas',
  // OS FILMES DA ESCOLHA ("Mais" e Atlas): o nome vem do próprio filme
  // (`hud.filme.*.titulo`); aqui só o que o botão diz ao leitor de tela.
  'barra.filmeAria': '{nome} — ver desde o começo',
  'barra.filmeTocandoAria': '{nome} — tocando agora',
  'barra.explorarAtlas': 'Voo livre',
  'barra.explorarAria': 'Sair para o voo livre',
  // "RETOMAR", não mais "Voltar ao filme" (item 2, mockup §3.2: "↩
  // Retomar"). A CHAVE fica — ela nomeia o DESTINO (o filme guardado),
  // não o rótulo. No celular os botões de modo (os filmes, o voo livre e
  // este) são só ícone desde 05/10 — os nomes cortavam a 320 px dentro da
  // linha de 44 px do item 6 —: o nome inteiro vai no `aria-label` e no
  // `title`, e por isso não há chave CURTA.
  'barra.voltarAoFilme': 'Retomar',
  'barra.retomar': 'Retomar',
  'barra.pausar': 'Pausar',
  'barra.retomarAria': 'Retomar a viagem',
  'barra.pausarAria': 'Pausar a viagem',
  'barra.velocidadeAria': 'Velocidade de reprodução',
  'barra.velocidadeDica': '← → pulam de capítulo',
  'barra.verAGalaxia': 'Ir à galáxia',
  'barra.explorar': 'Voo livre',
  // O "MAIS" DO FILME (E1) — os filmes, Camadas, qualidade e Ajustes se
  // recolhem atrás de um gatilho só, fechado a cada carga; o rótulo é
  // curto porque o `aria-label` abaixo já diz o que ele abre.
  'barra.mais': 'Mais',
  'barra.maisFilmes': 'Filmes',
  'barra.maisFerramentas': 'Ferramentas',
  'barra.filmeTocando': 'Em exibição',
  'barra.qualidadeAria': 'Qualidade gráfica',
  'barra.alcasAria': 'Controles do Atlas',
  'barra.reguaAria': 'Ferramentas do Atlas',

  // ---- a marca e a linha de contexto (Lote 4, item 2) ----------------
  // "WarpScope" (o mesmo nome nas duas línguas) — chave nova: até aqui o nome só existia no
  // `<title>` do documento (`app.titulo`), nunca escrito na tela.
  'marca.nome': 'WarpScope',
  'marca.sobre': 'Sobre o projeto (abre em nova aba)',
  'contexto.viaLactea': 'Via Láctea',
  'contexto.grupoLocal': 'Grupo Local',
  'contexto.sistemaSolar': 'Sistema Solar',

  // ---- o painel de ajustes (`components/Ajustes.tsx`) ---------------
  'ajustes.titulo': 'Ajustes',
  'ajustes.grupo.interface': 'Interface',
  'ajustes.grupo.imagem': 'Imagem',
  'ajustes.grupo.desempenho': 'Desempenho',
  'ajustes.grupo.renderizacao': 'Renderização',
  'ajustes.grupo.terra': 'Terra',
  'ajustes.grupo.galaxia': 'Via Láctea',
  'ajustes.grupo.sessao': 'Sessão',
  'ajustes.categorias': 'Categorias de ajustes',
  'ajustes.aria': 'Ajustes da viagem',
  'ajustes.fechar': 'Fechar ajustes',
  // o rótulo do botão "?" de cada linha — a explicação em letra miúda
  // saiu do fluxo e virou dica sob demanda (redesenho do painel, 05/09)
  'ajustes.ajuda': 'Ajuda: {rotulo}',
  'ajustes.idioma': 'Idioma',
  'ajustes.idiomaNota': 'Troca a língua do app agora, sem recarregar nada.',
  'ajustes.tom': 'Curva de tom',
  'ajustes.tomNota':
    'Decide o que acontece com o que passa de 1. Muda croma e faixa dinâmica — é escolha, não medida.',
  'ajustes.tom.aces': 'o tom de antes; desbota os altos',
  'ajustes.tom.agx': 'preserva croma, escurece',
  'ajustes.tom.neutral': 'o padrão; guarda a cor dos corpos',
  'ajustes.tom.linear': 'sem curva — estoura, mostra o cru',
  'ajustes.exposicao': 'Exposição',
  'ajustes.lente': 'Lente',
  'ajustes.lenteNota':
    'Reflexos de uma lente de cinema quando a câmera olha para o Sol. Redonda: reflexos redondos e discretos. Anamórfica: o risco horizontal azul e reflexos ovais. Hollywood (padrão; na qualidade Performance a lente abre desligada): o reflexo de filme, com raios dourados, halo de arco-íris e muitos reflexos. Nenhuma: a imagem de sempre. Nos filmes, cada cena usa a lente do diretor.',
  'ajustes.lente.nenhuma': 'Nenhuma',
  'ajustes.lente.redonda': 'Redonda',
  'ajustes.lente.anamorfica': 'Anamórfica',
  'ajustes.lente.hollywood': 'Hollywood',
  'ajustes.forcaDaLente': 'Força da lente',
  'ajustes.sujeiraDaLente': 'Sujeira da lente',
  'ajustes.qualidade': 'Qualidade',
  'ajustes.qualidadeNota':
    'Troca ao vivo, sem recarregar. A parte pesada — a população da galáxia e o Sol — é refeita em segundo plano e entra de uma vez; até lá a cena continua como está. O auto deixa a medição escolher — e ninguém escolhe por você sem esse clique.',
  'ajustes.avancado': 'Avançado',
  // ROTULO CURTO (polimento 06/09): a linha virou coluna única de
  // 13.5rem para o controle, e "Suavização de bordas" não cabia ao
  // lado do "?" sem quebrar — o "de bordas" já está na dica.
  'ajustes.msaa': 'Anti-aliasing',
  'ajustes.msaaNota':
    'Suaviza as beiras dos corpos e das linhas, e custa quadros. Troque aqui e compare com os quadros/s logo acima — a troca é na hora, sem recarregar. "Automático" devolve a escolha à qualidade.',
  // "Automático" é o primeiro segmento dos controles da gaveta — o estado
  // sem escolha à mão: segue o que o nível de qualidade manda. Era "Preset",
  // em inglês na interface em português (crítica de 13/11; o dono escolheu
  // a palavra em 14/11). Em inglês continua "Preset".
  'ajustes.preset': 'Automático',
  'ajustes.msaaDesligada': 'Off',
  // ROTULO CURTO (polimento 06/09): "(raymarch)" era jargão de motor,
  // não de gosto — some do rótulo e continua na dica de quem quiser.
  'ajustes.nebulosaControle': 'Nebulosa',
  'ajustes.nebulosaNota':
    'O gás da Via Láctea é desenhado passo a passo, e é a parte mais cara do quadro. Menos passos deixam a nuvem mais chapada e mais granulada; mais passos a deixam macia e custam quadros.',
  'ajustes.nebulosa.baixa': 'Baixa',
  'ajustes.nebulosa.media': 'Média',
  'ajustes.nebulosa.alta': 'Alta',
  // ROTULO CURTO (polimento 06/09): "Escala de" era redundante com os
  // próprios segmentos (que já mostram a fração/percentual).
  'ajustes.escalaDeResolucao': 'Resolução',
  'ajustes.escalaDeResolucaoNota':
    'Quantos pixels a cena desenha, em fração da tela. 50% desenha um quarto dos pixels — é a alavanca mais forte daqui, e a que mais borra as beiras. O texto e os controles não mudam de tamanho.',
  'ajustes.gasControle': 'Gás volumétrico',
  'ajustes.gasNota':
    'Como o gás da Via Láctea é calculado: original refaz tudo a cada passo; fino assa a maior parte e mantém dois detalhes finos ao vivo; macio assa tudo e é o mais barato.',
  'ajustes.gas.antigo': 'Original',
  'ajustes.gas.fino': 'Fino',
  'ajustes.gas.macio': 'Macio',
  // A TERRA (rodada das nuvens, 07/10) — ao lado do gás: comparar ao vivo
  // o globo de sempre com o que tem profundidade nas nuvens e no relevo.
  'ajustes.terraControle': 'Terra',
  'ajustes.terraNota':
    'Como o globo da Terra é desenhado: clássica é o de sempre; com profundidade dá às nuvens sombra no chão, relevo pela luz e, em Cinema, o mapa de nuvens em 8k.',
  'ajustes.terra.classica': 'Clássica',
  'ajustes.terra.profundidade': 'Com profundidade',
  // O RELEVO DA TERRA (item 232, decisão do dono 08/10) — logo abaixo da
  // Terra: o realçado é modo DECLARADO, e o número sai do fator da casa.
  'ajustes.relevoControle': 'Relevo da Terra',
  'ajustes.relevoNota':
    'Real desenha as montanhas com as alturas medidas. Realçado multiplica as alturas por {fator}, para o relevo aparecer de longe — é um modo declarado: o selo e a ficha da Terra dizem que está ligado. Só vale na Terra com profundidade.',
  'ajustes.relevo.real': 'Real',
  'ajustes.relevo.realcado': 'Realçado {fator}×',
  // OS LADRILHOS DA TERRA — logo abaixo do relevo: só a Terra com
  // profundidade os usa, e o selo e a ficha dizem quando estão em uso.
  'ajustes.ladrilhosControle': 'Terra de perto',
  'ajustes.ladrilhosNota':
    'Ligado, a Terra de perto baixa da rede, em pedaços, o detalhe fino do chão e as luzes da noite (imagens da NASA) e o relevo em 3D (alturas medidas pela NOAA); a cor de dia continua a do mapa de sempre. Só vale na Terra com profundidade — na clássica não muda nada. Sem rede, fica o mapa de sempre. O selo e a ficha da Terra dizem quando está em uso.',
  'ajustes.ladrilhos.desligado': 'Desligado',
  'ajustes.ladrilhos.ligado': 'Ligado',
  // O AR E AS NUVENS DA TERRA — logo abaixo dos ladrilhos, pelo mesmo
  // motivo; ligados só na qualidade Cinema, e o selo diz quando estão em uso.
  'ajustes.arControle': 'Atmosfera da Terra',
  'ajustes.arNota':
    'Completa desenha o ar da Terra pelas tabelas de Bruneton (2017), com o espalhamento calculado de antemão; é mais pesada para a placa de vídeo. Só vale na Terra com profundidade — na clássica não muda nada. O selo diz quando está em uso.',
  'ajustes.ar.padrao': 'Padrão',
  'ajustes.ar.completa': 'Completa',
  'ajustes.nuvensControle': 'Nuvens da Terra',
  'ajustes.nuvensNota':
    'Com volume, as nuvens ganham espessura: a luz atravessa a camada em vez de bater numa casca fina. É mais pesada para a placa de vídeo. Só vale na Terra com profundidade — na clássica não muda nada. O selo diz quando está em uso.',
  'ajustes.nuvens.planas': 'Planas',
  'ajustes.nuvens.volume': 'Com volume',
  // A POEIRA PERTO DE CASA (pedido do dono, 27/09) — o sexto controle,
  // ao lado do gás: comparar ao vivo o modelo procedural de hoje com o
  // bloco medido pelo Gaia, em três brilhos.
  'ajustes.poeira': 'Poeira perto de casa',
  'ajustes.poeiraNota':
    "Suave, Média e Forte: o bloco medido pelo Gaia (Edenhofer 2024) até 1,2 kpc, em três brilhos; Hoje é o gás inventado atual, para comparar",
  'ajustes.poeira.hoje': 'Hoje',
  'ajustes.poeira.suave': 'Suave',
  'ajustes.poeira.media': 'Média',
  'ajustes.poeira.forte': 'Forte',
  // ROTULO CURTO (polimento 06/09): "da galáxia" é óbvio pela seção
  // (Avançado, ao lado do gás e da nebulosa) e pela dica.
  'ajustes.particulasControle': 'Partículas',
  'ajustes.particulasNota':
    'Quantas das partículas carregadas a cena desenha, com o brilho total compensado: menos pontos, cada um mais forte — o mesmo fluxo, granulação diferente. Vale de dentro da galáxia; de fora, só quando a galáxia é desenhada em WebGL ou Clássica — com a WebGPU a vista de fora não muda.',
  'ajustes.particulas.todas': 'Todas',
  'ajustes.particulas.metade': 'Metade',
  'ajustes.particulas.quarto': '¼',
  'ajustes.galaxiaControle': 'Galáxia',
  'ajustes.galaxiaNota':
    'Como a galáxia vista de fora é desenhada. WebGPU: dezenas de milhões de partículas. WebGL: as mesmas partículas, em menor número (a reserva de quem não tem WebGPU). Clássica: a de antes, com camadas pintadas. Em Automático o app tenta nessa ordem. O sublinhado pontilhado marca a que está desenhando, e a frase embaixo diz por que não é a escolhida.',
  'ajustes.galaxia.webgpu': 'WebGPU',
  'ajustes.galaxiaQueda.subindo': 'Ligando o WebGPU… Enquanto isso, a galáxia é desenhada com WebGL.',
  'ajustes.galaxiaQueda.atrasado':
    'A placa de vídeo está ocupada e o WebGPU ainda não respondeu. A galáxia segue em WebGL e troca sozinha quando ele chegar.',
  'ajustes.galaxiaQueda.semWebgpu': 'Este navegador não oferece WebGPU. A galáxia é desenhada com WebGL.',
  'ajustes.galaxiaQueda.ponte':
    'Este navegador não consegue juntar o WebGPU ao resto da cena. A galáxia é desenhada com WebGL.',
  'ajustes.galaxiaQueda.perdido':
    'A placa de vídeo desligou o WebGPU (costuma acontecer quando ela está ocupada). A galáxia passou para WebGL. Clique em WebGPU para tentar de novo.',
  'ajustes.galaxiaQueda.erro':
    'O WebGPU deu erro na placa de vídeo. A galáxia passou para WebGL. Clique em WebGPU para tentar de novo.',
  'ajustes.galaxiaQueda.outro': 'O motor escolhido não ligou. O botão com sublinhado pontilhado é o que está desenhando.',
  'ajustes.galaxia.particulas': 'WebGL',
  'ajustes.galaxia.classica': 'Clássica',
  // O LABORATÓRIO DA GALÁXIA (13/11/2026): os botões do protótipo WebGPU e
  // os do WebGL, numa seção recolhida dentro de Avançado
  'ajustes.lab.titulo': 'Laboratório da galáxia',
  'ajustes.lab.grupo.webgpu': 'Motor WebGPU · a galáxia vista de fora',
  'ajustes.lab.grupo.webgl': 'Partículas WebGL · de dentro do disco e na passagem',
  'ajustes.lab.bloqueio.classica': 'Desligados: a galáxia Clássica não é feita de partículas.',
  'ajustes.lab.bloqueio.semWebgpu': 'Desligados: quem desenha agora é o WebGL. Para usá-los, escolha WebGPU em Galáxia.',
  'ajustes.lab.bloqueio.teto':
    'Filhas no máximo e Alcance das filhas: desligados, porque com este Teto de pontos não sobra nenhuma filha. Suba o teto para usá-los.',
  'ajustes.lab.aplicando': 'aplicando…',
  'ajustes.lab.voltar': 'Voltar ao padrão',
  'ajustes.lab.todas': 'Todas',
  'ajustes.lab.milhoes': '{n} milhões',
  'ajustes.lab.filhas': 'Filhas por partícula',
  'ajustes.lab.filhasNota':
    'Cada partícula vira várias vizinhas mais fracas, com a mesma luz no total: a galáxia fica mais lisa e mais cheia, e o quadro mais pesado.',
  'ajustes.lab.borrifo': 'Desenho dos pontos',
  'ajustes.lab.borrifo.0': 'Tenda',
  'ajustes.lab.borrifo.1': 'Borrifo',
  'ajustes.lab.borrifoNota':
    'Tenda reparte a luz de cada ponto entre os pixels vizinhos: a imagem fica calma quando a câmera anda. Borrifo joga cada ponto num pixel sorteado: mais leve e mais nítido parado, mas a galáxia "ferve" em movimento.',
  'ajustes.lab.filtro': 'Filtro do grão',
  'ajustes.lab.filtro.1': 'Ligado',
  'ajustes.lab.filtro.0': 'Desligado',
  'ajustes.lab.filtroNota':
    'Um desfoque bem leve antes da cor final: corta pela metade o chuvisco em movimento. Desligado, a galáxia fica mais nítida e mais granulada.',
  'ajustes.lab.lod': 'Detalhe de longe',
  'ajustes.lab.lodNota':
    'Quantas partículas por pixel bastam quando a galáxia está longe. Menos é mais leve e mais granulado; "Todas" desenha todas as partículas sempre. Com 2 sorteios a diferença só aparece bem de longe, e mais em "Todas".',
  'ajustes.lab.fatia': 'Renovação da poeira',
  'ajustes.lab.fatiaNota':
    'De quantos em quantos quadros a sombra da poeira sobre cada partícula é refeita. 1 é o mais exato e o mais pesado; 8 é leve, mas num voo rápido a sombra atrasa um pouco.',
  'ajustes.lab.sorteios': 'Sorteios da galáxia',
  'ajustes.lab.sorteiosNota':
    'Quantas vezes a galáxia é sorteada do modelo, cerca de 4 milhões de partículas cada. Mais sorteios: mais partículas de verdade e imagem mais fina, com mais memória e quadro mais pesado. Leva alguns segundos; a galáxia de antes fica na tela até a nova chegar.',
  'ajustes.lab.lodrho': 'Densidade de pontos',
  'ajustes.lab.lodrhoNota':
    'Quantos pontos por pixel o WebGL tenta pôr na tela. Mais é mais liso e mais pesado. Com o teto de pontos de cada qualidade quem decide é o teto: em Cinema a imagem não muda, em Alta e Performance muda pouco. Com o Teto de pontos mais alto ele age por inteiro.',
  'ajustes.lab.lodk': 'Filhas no máximo',
  'ajustes.lab.lodkNota':
    'Até quantas vizinhas cada partícula pode virar quando a câmera chega perto. 1 desliga as filhas: de perto, pontos soltos. Só aparece com o Teto de pontos mais alto (com o de cada qualidade as filhas já saem primeiro).',
  'ajustes.lab.lodmax': 'Teto de pontos',
  'ajustes.lab.lodmaxNota':
    'O máximo de pontos por quadro, em milhões. Acima dele as filhas somem primeiro e o grão aumenta. Mais alto é mais nítido e mais pesado.',
  'ajustes.lab.lodpiso': 'Maciez dos pontos',
  'ajustes.lab.lodpisoNota':
    'Quanto cada ponto se espalha quando o teto de pontos aperta. Mais alto deixa a galáxia mais lisa e menos arenosa, e o quadro mais pesado.',
  'ajustes.lab.lodesp': 'Alcance das filhas',
  'ajustes.lab.lodespNota':
    'Quão longe da partícula-mãe as filhas caem. Pouco: grumos de luz; muito: um véu mais liso. Só aparece quando há filhas, isto é, com o Teto de pontos mais alto.',
  // ROTULO CURTO (polimento 06/09): com o "{degrau}" (ex.: "· 140%")
  // sempre junto, "Tamanho do texto" só não cabia por ele.
  'ajustes.texto': 'Texto · {degrau}',
  'ajustes.textoNota':
    'Vale para o HUD inteiro — legenda, controles, selo e os nomes das estrelas. Não mexe na cena: dentro do Atlas o enquadramento recua um pouco para o texto maior não cobrir o alvo.',
  // ROTULO CURTO (polimento 06/09): o "Beta ·" some do rótulo — a dica
  // já termina em "experimental".
  'ajustes.rotulos3d': 'Rótulos 3D',
  'ajustes.rotulos3dNota':
    'Os nomes dos corpos viram texto dentro da própria cena, com profundidade — o visual do projeto irmão. Quem aparece continua sendo decidido pelas mesmas regras de sempre, e o anel segue sendo o alvo do clique. Vale no Atlas; experimental.',
  'ajustes.desligados': 'Desligados',
  'ajustes.ligados': 'Ligados',
  'ajustes.convite': 'Convite',
  'ajustes.conviteNota': 'Os três gestos do voo livre, apontados na própria tela.',
  'ajustes.reverConvite': 'Rever o convite',
  'ajustes.copiado': 'Copiado ✓',
  'ajustes.copiarLink': 'Copiar link deste instante',
  'ajustes.sobre': 'Sobre o projeto ↗',
  'ajustes.creditos': 'Créditos',
  'ajustes.apoiar': '♥ Apoiar',
  'ajustes.copiaFalhou': 'Não deu para copiar automaticamente. Copie o endereço:',

  // ---- os créditos (`components/Creditos.tsx`) ----------------------
  'creditos.titulo': 'Créditos',
  'creditos.fechar': 'Fechar créditos',
  'creditos.autoria': 'Um app de Felipe Ferreira e uma tripulação de agentes de IA',
  'creditos.apoio.titulo': '♥ Apoie o WarpScope',
  'creditos.apoio.texto':
    'Gratuito, sem anúncios, nada bloqueado. Se a viagem valeu e você quiser ajudar, escreva para a Pipo Studio Labs e pergunte como. Não desbloqueia nada; só ajuda a próxima versão a existir.',
  // o assunto do e-mail de apoio (`mailto:…?subject=`)
  'creditos.apoio.assunto': 'Apoiando o WarpScope',
  'creditos.dados': 'Dados',
  // as 13 fontes científicas, copiadas por script do rodapé da página de
  // apresentação (c5739c77, `rod.c1`–`rod.c13`); o nome é o mesmo nas duas línguas
  'creditos.fonte1.nome': 'NASA',
  'creditos.fonte1': 'Blue Marble, Black Marble e nuvens MODIS (GIBS/VIIRS); missões Voyager, Galileo e Cassini',
  'creditos.fonte2.nome': 'NOAA',
  'creditos.fonte2': 'ETOPO 2022, modelo global de relevo da Terra',
  'creditos.fonte3.nome': 'ESA / Gaia / DPAC',
  'creditos.fonte3': 'catálogo astrométrico Gaia DR3',
  'creditos.fonte4.nome': 'AT-HYG v4.0 e HYG v4.4',
  'creditos.fonte4': 'catálogo estelar unificado',
  'creditos.fonte5.nome': 'Rezaei Kh. et al. 2024',
  'creditos.fonte5': 'mapa 3D de poeira do APOGEE',
  'creditos.fonte6.nome': 'Miville-Deschênes et al. 2017',
  'creditos.fonte6': 'catálogo de nuvens moleculares de CO',
  'creditos.fonte7.nome': 'Reid et al. 2019 (BeSSeL)',
  'creditos.fonte7': 'paralaxes de masers dos braços espirais',
  'creditos.fonte8.nome': 'Anderson et al. 2014 (WISE)',
  'creditos.fonte8': 'catálogo de regiões H II',
  'creditos.fonte9.nome': 'Edenhofer et al. 2024',
  'creditos.fonte9': 'mapa 3D da poeira local (CC BY 4.0)',
  'creditos.fonte10.nome': 'Thomas, Joseph & Ansty 2018',
  'creditos.fonte10': 'modelos de forma das luas de Saturno (NASA PDS)',
  'creditos.fonte11.nome': 'Paul Schenk (LPI)',
  'creditos.fonte11': 'mosaicos globais das luas geladas',
  'creditos.fonte12.nome': 'Björn Jónsson',
  'creditos.fonte12': 'modelo de brilho dos anéis de Saturno',
  'creditos.fonte13.nome': 'SILSO / SIDC',
  'creditos.fonte13': 'série histórica de manchas e ciclo solar',
  'creditos.letras': 'Letras e ícones',
  'creditos.letras.fontes.nome': 'Fraunces e Inter',
  'creditos.letras.fontes': 'fontes (SIL Open Font License)',
  'creditos.letras.icones.nome': 'Lucide',
  'creditos.letras.icones': 'ícones (ISC)',

  // ---- a gaveta de camadas e o selo (`components/HudDoAtlas.tsx`) ---
  'atlas.camadasAria': 'Camadas da cena',
  'atlas.camadas': 'Camadas',
  'atlas.camadasBotao': 'Camadas',
  'atlas.fecharCamadas': 'Fechar camadas',
  'atlas.camadasAtivas': 'ativas',
  'atlas.familiaConta': '{familia}: {ligadas} de {total} camadas ligadas',
  'atlas.seloAria': 'Selo de honestidade desta vista',
  'atlas.eixoEscala': 'escala',
  'atlas.eixoBrilho': 'brilho',
  'atlas.escalaRealAria': '{estado}: o que domina o quadro está em 1:1',
  'atlas.foraDeEscalaAria':
    '{estado}: o disco do Sol nesta vista é ator. Clique para enquadrar o sistema em escala real',
  'atlas.escalaRealNota': 'o quadro está em 1:1',
  'atlas.escalaDesvioNota': 'clique: enquadrar em escala real',
  'atlas.brilhoRealAria': '{estado}: {exposicao} Clique para voltar à luz assistida.',
  'atlas.brilhoSemAjuste': 'nada foi ajustado nesta vista.',
  'atlas.brilhoDesvioAria': '{estado}.{exposicao} Ajustado: {lista}.{volta}',
  'atlas.voltarAoReal': ' Clique para voltar ao brilho real.',
  'atlas.voltarAAssistida': ' Clique para voltar à luz assistida.',
  'atlas.semAjuste': 'a fotometria da casa, sem ajuste',
  'atlas.cliqueAssistida': '{oQueSeVe} — clique: voltar à luz assistida',
  'atlas.cliqueReal': 'clique: voltar ao real — {oQueSeVe}',
  'atlas.endireitar': 'Endireitar o horizonte',
  'atlas.maquinaDoTempo': 'Máquina do tempo',
  'atlas.tempo': 'Tempo',
  'atlas.fecharTempo': 'Fechar a máquina do tempo',
  // O RELÓGIO DO ATLAS (aprovado em 20/11) — o mostrador, o painel da
  // velocidade e a alça do telefone. A data curta segue a ordem de cada
  // língua ("20 nov 2026" aqui, "Nov 20, 2026" em inglês, como `tempo.data`).
  'relogio.aria': 'Relógio do Atlas',
  'relogio.aoVivo': 'Ao vivo',
  'relogio.pausado': 'Pausado',
  'relogio.avancando': 'Avançando',
  'relogio.recuando': 'Recuando',
  'relogio.retrato': 'Retrato',
  'relogio.carregando': 'Carregando',
  'relogio.limite': 'Limite',
  'relogio.pausar': 'Pausar o tempo',
  'relogio.retomar': 'Retomar do instante pausado',
  'relogio.ajustar': 'Ajustar o tempo',
  'relogio.velocidade': 'Velocidade',
  'relogio.porSegundo': 'no céu por segundo real',
  'relogio.reguaValor': '{taxa} de céu por segundo real',
  'relogio.utc': 'Tempo Universal Coordenado',
  'relogio.recuar': 'Recuar',
  'relogio.avancar': 'Avançar',
  'relogio.presente': 'Voltar ao presente',
  'relogio.retrato2026': 'Retrato de 2026',
  'relogio.dataCurta': '{dia} {mes} {ano}',
  'relogio.diaCurto': '{dia} {mes}',
  'relogio.alca': 'Tempo · {estado}',
  'relogio.alcaTitulo': 'Tempo · {estado} · {instante} UTC',

  // ---- a paleta de busca (`components/PaletaDeBusca.tsx`) -----------
  'busca.titulo': 'Busca',
  'busca.aria': 'Buscar um alvo',
  'busca.botao': 'Buscar',
  'busca.botaoAria': 'Buscar estrela',
  'busca.botaoDica': 'buscar — tecla / (ou Ctrl+K)',
  'busca.fechar': 'Fechar a busca',
  'busca.lista': 'Alvos encontrados',
  'busca.campoCorposEEstrelas': 'Buscar um destino…',
  'busca.campoEstrelas': 'Buscar uma estrela…',
  'busca.campoAria':
    'Nome de um corpo do sistema, ou nome, designação ou catálogo da estrela',
  // A DICA DO "?" (redesenho, pedido do dono: "aplica o mesmo padrão no
  // painel de Busca") — junta o que `busca.campoAria` diz (o que se pode
  // digitar) com os exemplos de nomes e a explicação do UM NOME
  // POR ESTRELA, que saiu da frase do estado vazio para morar só aqui.
  'busca.ajuda':
    'Digite o nome de um corpo do sistema, ou o nome, a designação (gama vel) ou o catálogo (hd 48915) de uma estrela — {exemplos}. O catálogo guarda um nome por estrela, o próprio quando existe.',
  // ENCURTADA (redesenho): a explicação do "um nome por estrela" mudou
  // para `busca.ajuda` — a frase do estado vazio agora é UMA linha. FIXA
  // (item 4b), sem `{alcance}` nem `{exemplos}`: o tamanho do catálogo e
  // as dicas de formato moram só em `busca.ajuda` — aqui só
  // três nomes que qualquer visitante reconhece.
  'busca.vazio': 'Nada com esse nome. Tente Terra, Sírius ou Andrômeda.',
  'busca.contagem':
    '{n} {palavra} · setas escolhem · Enter {verbo}',
  // NO TOQUE (sem mouse) a frase encurta: "setas escolhem" descreve um
  // gesto de teclado que não existe ali — a mesma detecção que já decide
  // quantos resultados cabem (LIMITE_TOQUE, `PaletaDeBusca.tsx`).
  'busca.contagemToque': '{n} {palavra}',
  'busca.resultado': 'resultado',
  'busca.resultados': 'resultados',
  'busca.verboEnquadra': 'enquadra',
  'busca.verboAtlas': 'abre o atlas nele',
  'busca.verboVoa': 'voa até lá',
  'busca.exemploCorpo': 'terra',

  // ---- os cartões de destino da busca vazia (Lote 6, §3.4) ----------
  'busca.filtro.sistema': 'Sistema Solar',
  'busca.filtro.estrelas': 'Estrelas',
  'busca.filtro.galaxia': 'Galáxia',
  'busca.filtrosAria': 'Categoria dos destinos',
  'busca.destinosAria': 'Destinos sugeridos',
  'busca.limpar': 'Limpar busca',
  'busca.destino.earth': 'Nosso ponto de partida',
  'busca.destino.moon': 'A vizinha mais próxima',
  'busca.destino.mars': 'O planeta vermelho, de perto',
  'busca.destino.jupiter': 'O gigante e suas quatro luas',
  'busca.destino.saturn': 'Os anéis, de perto',
  'busca.destino.pluto': 'A borda do sistema',
  'busca.destino.voyager-1': 'O objeto humano mais distante',
  'busca.destino.halley': 'O cometa mais famoso',
  'busca.destino.sirius': 'A estrela mais brilhante do céu',
  'busca.destino.betelgeuse': 'Uma supergigante em Órion',
  'busca.destino.rigil-kentaurus': 'O sistema estelar mais próximo',
  'busca.destino.trappist-1': 'Sete planetas do tamanho da Terra',
  'busca.destino.s2': 'A estrela que dá a volta no buraco negro',
  // SEM promessa de filme (item 129/F5 continua valendo): o clique aqui
  // faz o MESMO que a entrada "lugar" da busca já faz — enquadra o
  // centro galáctico no Atlas, não entra no filme.
  'busca.destino.sagittarius-a': 'O buraco negro no centro da galáxia',
  // os lugares do céu profundo (12/11/2026) — `lugaresDoFilme.ts`
  'busca.destino.via-lactea': 'A galáxia inteira, vista de fora',
  'busca.destino.nosso-lugar': 'Onde o Sol fica no disco',
  'busca.destino.pleiades': 'As Sete Irmãs, de perto',
  'busca.destino.hyades': 'O aglomerado mais próximo do Sol',
  'busca.destino.nebulosa-de-orion': 'Um berçário de estrelas, aceso por dentro',
  'busca.destino.ana-de-sagitario': 'Uma galáxia sendo engolida pela nossa',
  'busca.destino.grande-nuvem-de-magalhaes': 'A maior companheira da nossa galáxia',
  'busca.destino.andromeda': 'A grande espiral vizinha',

  // ---- o convite dos gestos (`components/Spotlight.tsx`) ------------
  'convite.olhar': 'arraste para olhar em volta',
  'convite.voar': 'w a s d para voar · q e para subir e descer',
  'convite.visitar': 'clique num nome para visitar a estrela',
  'convite.atlas.escolherMouse': 'clique num nome para escolher o astro — dois cliques vão até ele',
  'convite.atlas.escolherToque': 'toque num nome para escolher o astro — toque duas vezes para ir até ele',
  'convite.atlas.gestosMouse': 'arraste para girar · a roda aproxima · shift + arrastar inclina a vista',
  'convite.atlas.gestosToque': 'arraste para girar · a pinça aproxima · dois dedos para cima inclinam a vista',
  'convite.atlas.busca': 'ou abra a Busca: destinos prontos, como os anéis de Saturno',
  'convite.conta': '{n} de {total}',
  'convite.pular': 'pular',
  'convite.continuar': 'continuar',
  'convite.entendi': 'entendi',

  // ---- a ficha do objeto (`components/FichaDoObjeto.tsx`) -----------
  'ficha.aria': 'Ficha de {nome}',
  'ficha.aba': 'Ficha',
  'ficha.abaSemAlvo': 'Ficha (escolha um objeto)',
  'ficha.fechar': 'Fechar a ficha',
  'ficha.aproximar': 'Aproximar',
  'ficha.aproximarAria': 'Aproximar: enquadrar {nome} de perto',
  'ficha.sistema': 'Sistema',
  'ficha.sistemaAria': 'Voltar ao enquadramento do sistema solar',
  'ficha.aneis': 'Anéis',
  'ficha.aneisAria': 'Anéis: entrar na camada de gelo dos anéis de {nome}',
  'ficha.relevoDaCor': '◐ Relevo inventado',
  'ficha.relevoDaCorAria':
    'Ligar um relevo inventado a partir da cor da foto de {nome} — não existe mapa de relevo',
  // O "?" do cabeçalho (redesenho, pedido do dono: "aplica o mesmo padrão
  // na ficha dos corpos") — ≤40 palavras, mais a frase
  // do selo em partes (16/10/2026).
  'ficha.ajuda':
    "Cada selo diz de onde vem o número: medido é o número da fonte citada; derivado é calculado a partir de medidos; artístico é ilustração ou invenção declarada. O '×Terra' junto a um valor compara com o dado da Terra. Quando o selo vem em partes, cada porcentagem é da área.",
  // ---- a ficha no celular: compacta/expandida (Lote 5, PLAN-UI.md §7) -
  'ficha.detalhes': 'Detalhes',
  'ficha.detalhesAria': 'Ver os detalhes completos da ficha',
  'ficha.recolher': 'Recolher',
  'ficha.recolherAria': 'Recolher para a ficha resumida',
  'ficha.lerMais': 'Ler mais',
  'ficha.lerMenos': 'Ler menos',
  // ---- a ficha vazia e as falhas de carga (Lote 5, PLAN-UI.md §7/§9) --
  'ficha.vazia': 'Este lugar ainda não tem ficha de dados.',
  'ficha.erroDados':
    'A ficha deste objeto não carregou. Ele continua no céu, com imagem e órbita.',
  'ficha.erroTextura':
    'A textura deste objeto não carregou; ele aparece na cor de base. Os dados abaixo continuam válidos.',
  'ficha.tentarDeNovo': 'Tentar de novo',

  // ---- os títulos de seção e os rótulos de campo (`lib/atlas/ficha.ts`)
  'ficha.secao.agora': 'agora',
  'ficha.secao.fisico': 'físico',
  'ficha.secao.aneis': 'os anéis',
  'ficha.secao.orbita': 'órbita',
  'ficha.secao.ceu': 'no céu',
  'ficha.secao.contexto': 'contexto',
  'ficha.secao.curiosidades': 'curiosidades',
  'ficha.secao.imagem': 'a imagem',
  'ficha.secao.estrela': 'a estrela',
  'ficha.secao.lugar': 'o lugar',
  'ficha.secao.sonda': 'agora',
  'ficha.secao.missao': 'a missão',
  'ficha.secao.cometa': 'agora',
  'ficha.secao.orbitaDoCometa': 'a órbita',
  'ficha.secao.oCometa': 'o cometa',
  'ficha.secao.sistemaPlanetario': 'o sistema planetário',
  'ficha.secao.exoplaneta': 'o planeta',
  'ficha.secao.oQueSeVe': 'o que se vê aqui',
  // A REFERÊNCIA vem depois de um travessão, como nas maquetes m3/m13
  // ("Distância — Sol", "Distance — Sun"): sem preposição nem artigo, o
  // mesmo rótulo serve a Sol, Terra e Saturno nas duas línguas. O "ao
  // {pai}" de antes (Lote 5) acertava o Sol e errava a Terra ("ao
  // Terra"); o inglês "to the {pai}" errava todo planeta ("to the Mars").
  'ficha.campo.distanciaDe': 'Distância — {pai}',
  'ficha.campo.velocidadeOrbital': 'velocidade orbital',
  'ficha.campo.iluminadoDaqui': 'iluminado daqui',
  'ficha.campo.raio': 'raio (equador)',
  'ficha.campo.gravidade': 'gravidade',
  'ficha.campo.escape': 'velocidade de escape',
  'ficha.campo.massa': 'massa',
  'ficha.anel.extensao': 'extensão',
  'ficha.anel.extensaoValor':
    '≈ 280 mil km de ponta a ponta: a borda externa do anel A fica a 136.775 km do centro de Saturno, e o anel F a 140.180 km',
  'ficha.anel.extensaoFonte': 'ocultações de estrelas e de rádio (Voyager e Cassini)',
  'ficha.anel.espessura': 'espessura',
  'ficha.anel.espessuraValor': '≈ 10 m, de 5 a 30 m conforme a região',
  'ficha.anel.pedacos': 'pedaços',
  'ficha.anel.pedacosValor': 'de ~1 cm a ~10 m, de gelo de água',
  'ficha.anel.massaValor': '≈ {massa}, cerca de {fracao} da massa de Mimas',
  'ficha.anel.desenho': 'o desenho',
  'ficha.anel.desenhoValor':
    'a transparência, a cor e o brilho ao longo do raio seguem o modelo de anéis criado por Björn Jónsson a partir de imagens das Voyager e da Cassini',
  // sem o título em inglês nem o endereço (termina em ".is"): a tela em português não leva palavra inglesa (teste da ficha)
  'ficha.anel.desenhoFonte': 'Björn Jónsson, modelo dos anéis de Saturno',
  'ficha.campo.periodo': 'período orbital',
  'ficha.campo.afelioPerielio': 'afélio · periélio',
  'ficha.campo.excentricidade': 'excentricidade',
  'ficha.campo.diaSideral': 'dia sideral',
  // as DUAS PONTAS da órbita numa linha só, e o sentido do giro: os dois
  // eram literal em `ficha.ts` até a varredura do 130 os achar
  'ficha.valor.faixa': '{min} a {max}',
  'ficha.valor.retrogrado': '{dia} (retrógrado)',
  'ficha.campo.modeloEValidade': 'modelo e validade',
  'ficha.campo.elongacao': 'elongação do Sol',
  'ficha.campo.discoIluminado': 'disco iluminado',
  'ficha.campo.oQueE': 'o que é',
  'ficha.campo.emUmaLinha': 'em uma linha',
  'ficha.campo.curiosidade': 'curiosidade',
  'ficha.campo.fato': 'fato',
  'ficha.campo.recorde': 'recorde',
  'ficha.campo.exploracao': 'exploração',
  'ficha.campo.fonte': 'fonte',
  'ficha.campo.licenca': 'licença',
  'ficha.campo.atribuicao': 'atribuição',
  'ficha.campo.fonteDoRelevo': 'fonte do relevo',
  'ficha.campo.relevo': 'relevo',
  'ficha.campo.relevoRealcado': 'relevo realçado',
  // AS FONTES DOS LADRILHOS (Ajustes · Terra de perto), lidas nas páginas
  // delas: as camadas no WMTSCapabilities do GIBS, a frase de reconhecimento
  // em nasa-gibs.github.io/gibs-api-docs e a citação do ETOPO 2022 na NOAA NCEI
  'ficha.campo.ladrilhosDetalhe': 'detalhe do chão',
  'ficha.ladrilhos.detalhe':
    'NASA Blue Marble Next Generation (camada «Blue Marble (MODIS)» do GIBS), ladrilhos de 500 m — dá só o claro e escuro fino; a cor é a do mapa acima',
  'ficha.campo.ladrilhosNoite': 'luzes da noite',
  'ficha.ladrilhos.noite': 'NASA Black Marble (VIIRS, Suomi NPP), 2016, ladrilhos de 500 m servidos pelo GIBS',
  'ficha.campo.ladrilhosRelevo': 'relevo em 3D',
  'ficha.ladrilhos.relevo':
    'NOAA NCEI, ETOPO 2022, grade de 30″ — citação: NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. DOI: 10.25921/fd45-gt74',
  'ficha.campo.ladrilhosNuvens': 'nuvens de perto',
  'ficha.ladrilhos.nuvens':
    'NASA Blue Marble: Clouds (MODIS): imagem do NASA Goddard Space Flight Center, por Reto Stöckli; o detalhe de 1 km é somado ao mapa de nuvens de sempre',
  'ficha.ladrilhos.gibs':
    'Usamos imagens fornecidas pelos serviços do Global Imagery Browse Services (GIBS) da NASA, parte do Earth Science Data and Information System (ESDIS) da NASA.',
  'ficha.relevoRealcado':
    'as alturas aparecem {fator}× maiores que as medidas — nas encostas que pegam luz e na sombra das montanhas; o mar fica plano. O mapa descrito abaixo continua o medido, sem exagero: o realce é só do desenho, e desliga em Ajustes.',
  'ficha.campo.forma': 'forma',
  'ficha.campo.cor': 'cor',
  'ficha.campo.brilho': 'brilho',
  // AS FRASES GERADAS das quatro linhas da imagem (R3, `secaoImagem`):
  // onde a bancada não escreveu nota, a ficha diz o que a régua e os
  // eixos dizem. `{fonte}` é a fonte da tabela da régua, citada depois do
  // travessão e com a vírgula decimal; `{ressalvas}` são as do brilho
  // (a média estimada, o contraste), ditas antes da fonte.
  'ficha.forma.elipsoide': 'elipsoide dos eixos medidos',
  'ficha.forma.elipsoideComAltura':
    'elipsoide dos eixos medidos, deformado pelo mapa de altura do relevo',
  'ficha.relevo.naoSeAplica': 'não se aplica: o que se vê é atmosfera',
  'ficha.relevo.liso':
    'sem mapa de relevo: a esfera é lisa, e as sombras que se veem estão na própria imagem',
  'ficha.relevo.semMapa': 'sem mapa de relevo: o que se vê é a malha feita por código, sem medida',
  'ficha.relevo.semDefeito': 'mapa de relevo medido; a bancada não achou defeito',
  'ficha.cor.foto': 'foto em cor verdadeira, média medida — {fonte}',
  'ficha.cor.tinta': 'desenho da foto em cinza, tingido com a cor medida — {fonte}',
  'ficha.cor.esculpido': 'cor da família de regolito, sem mapa — {fonte}',
  'ficha.cor.foraDaRegua':
    'a cor das fotos, sem nivelar: a Terra composta (superfície, nuvens, mar) fica fora da régua que nivela os outros corpos',
  'ficha.brilho.medido': 'albedo medido p0 = {p0}{ressalvas} — {fonte}',
  'ficha.brilho.picoPorModelo':
    'albedo p0 = {p0}, com o pico de oposição tirado por modelo{ressalvas} — {fonte}',
  'ficha.brilho.estimado': 'albedo p0 = {p0}, estimado a partir das medidas{ressalvas} — {fonte}',
  'ficha.brilho.mediaEstimada': '; a família de regolito chega a ele por uma média estimada',
  'ficha.brilho.gama': '; contraste do mapa ×{gama} para não estourar',
  'ficha.brilho.foraDaRegua':
    'sem albedo-alvo: a Terra composta (superfície, nuvens, mar) fica fora da régua que nivela os outros corpos',
  'ficha.campo.designacao': 'designação',
  'ficha.campo.distancia': 'distância',
  'ficha.campo.magnitude': 'magnitude aparente',
  'ficha.campo.tipoEspectral': 'tipo espectral',
  'ficha.campo.corBV': 'cor B−V',
  'ficha.campo.temperatura': 'temperatura',
  'ficha.campo.catalogos': 'catálogos',
  'ficha.lugar.doSolAoCentro': 'do Sol ao centro',
  'ficha.lugar.tamanho': 'tamanho',
  'ficha.lugar.idade': 'idade',
  'ficha.lugar.membros': 'estrelas',
  'ficha.lugar.orbita': 'volta na galáxia',
  'ficha.lugar.nucleo': 'núcleo',
  'ficha.lugar.noCatalogo': 'no catálogo da casa',
  'ficha.lugar.naCena': 'o que se vê aqui',
  'ficha.lugar.massa': 'massa',
  'ficha.lugar.horizonte': 'horizonte',
  'ficha.lugar.sombra': 'sombra',
  'ficha.lugar.anelEht': 'o que o EHT viu',
  'ficha.lugar.estrelaS2': 'a estrela S2',
  'ficha.lugar.luz': 'a luz que vemos saiu de lá',
  'ficha.lugar.periodo': 'uma volta',
  'ficha.lugar.periastro': 'mais perto do buraco',
  'ficha.lugar.velocidade': 'velocidade',
  'ficha.lugar.desvioParaOVermelho': 'desvio para o vermelho',
  'ficha.lugar.precessao': 'precessão',
  'ficha.lugar.estrela': 'a estrela',
  'ficha.sonda.doSol': 'distância do Sol',
  'ficha.sonda.luz': 'a luz leva, daqui à Terra',
  'ficha.sonda.velocidade': 'velocidade em relação ao Sol',
  'ficha.sonda.lancamento': 'lançamento',
  'ficha.sonda.sobrevoo': 'passagem por {corpo}',
  'ficha.sonda.heliopausa': 'cruzou a heliopausa',
  'ficha.sonda.estado': 'situação em {data}',
  'ficha.sonda.trajetoria': 'a trajetória',
  'ficha.sonda.foraDaJanela': 'nesta data a sonda ainda não tinha sido lançada',
  'ficha.sonda.depoisDaJanela': 'a tabela da casa vai até 2040',
  'ficha.sonda.naCena': 'o que se vê aqui',
  'ficha.sonda.naCena.valor': 'um marcador do tamanho de um instrumento, não a sonda — ela tem poucos metros',
  'ficha.fonte.horizons': 'JPL Horizons, consultado em {data}',
  'ficha.fonte.arquivoDeExoplanetas': 'NASA Exoplanet Archive, consultado em {data}',
  'ficha.exo.zonaPresa': 'a fórmula só vale para estrelas de {a} a {b} K; para esta estrela, a zona desenhada é uma extrapolação',
  'ficha.exo.metodo.transito': 'trânsito',
  'ficha.exo.metodo.velocidadeRadial': 'velocidade radial',
  'ficha.exo.metodo.imagem': 'imagem direta',
  'ficha.exo.planetas': 'planetas conhecidos',
  'ficha.exo.nenhum': 'nenhum confirmado',
  'ficha.exo.comoAchados': 'como foram achados',
  'ficha.exo.zonaHabitavel': 'zona habitável',
  'ficha.exo.historia': 'a história',
  'ficha.exo.sistemaNaCena':
    'as órbitas medidas, em UA e em escala real; a zona habitável (o anel verde) calculada da luz da estrela; a aparência dos planetas não é conhecida',
  'ficha.exo.distancia': 'distância da estrela',
  'ficha.exo.comoMercurio': '{ua} · {k}× a de Mercúrio ao Sol',
  'ficha.exo.comoTerra': '{ua} · {k}× a da Terra ao Sol',
  'ficha.exo.tamanho': 'tamanho (raio)',
  'ficha.exo.massa': 'massa',
  'ficha.exo.terras': '{v} × Terra',
  'ficha.exo.jupiteres': '{v} × Júpiter ({terras} Terras)',
  'ficha.exo.massaMinima': 'no mínimo {v} (só M·sen i é medida)',
  'ficha.exo.temperatura': 'temperatura de equilíbrio',
  'ficha.exo.fonte.equilibrio': 'da luz da estrela e da distância, sem atmosfera e com albedo suposto (NASA Exoplanet Archive)',
  'ficha.exo.zona.dentro': 'dentro',
  'ficha.exo.zona.dentroDaBorda': 'fora: mais perto da estrela que a borda de dentro',
  'ficha.exo.zona.alemDaBorda': 'fora: além da borda de fora',
  'ficha.exo.descoberta': 'descoberta',
  'ficha.exo.situacao': 'situação',
  'ficha.exo.confirmado': 'confirmado',
  'ficha.exo.contestado': 'controverso: o arquivo marca o planeta como contestado',
  'ficha.exo.orbita': 'a órbita',
  'ficha.exo.orbita.valor': 'medida: período, distância e excentricidade, em escala real',
  'ficha.exo.orientacao': 'orientação no espaço',
  'ficha.exo.orientacao.valor': 'inclinação {i}; nodo {nodo}',
  'ficha.exo.medida': '{v}, medida',
  'ficha.exo.convencional': '{v}, convenção (não medida)',
  'ficha.exo.fonte.convencao': 'convenção da casa, por falta de medida',
  'ficha.exo.fase': 'posição na órbita',
  'ficha.exo.fase.transito': 'real: pelo trânsito de {data}',
  'ficha.exo.fase.conjuncao': 'real: pela conjunção de {data}, da velocidade radial',
  'ficha.exo.fase.arbitraria': 'arbitrária: não há instante de conjunção publicado',
  'ficha.exo.zona.naCena': 'o anel verde, calculado da luminosidade e da temperatura da estrela',
  'ficha.exo.aparencia': 'aparência',
  'ficha.exo.aparencia.medida':
    'cor medida: azul-escuro (albedo 0,40 no azul, menos de 0,12 no verde); o vermelho não foi medido',
  'ficha.exo.classe': 'classe',
  'ficha.exo.classe.lava': 'mundo de lava',
  'ficha.exo.classe.rochosoQuente': 'rochoso quente',
  'ficha.exo.classe.rochosoTemperado': 'rochoso temperado',
  'ficha.exo.classe.gelado': 'mundo gelado',
  'ficha.exo.classe.subnetuno': 'sub-Netuno',
  'ficha.exo.classe.giganteQuente': 'gigante gasoso quente',
  'ficha.exo.classe.giganteFrio': 'gigante gasoso',
  'ficha.exo.nuvens.1': 'nuvens de amônia',
  'ficha.exo.nuvens.2': 'nuvens de água',
  'ficha.exo.nuvens.3': 'sem nuvens, azul do espalhamento',
  'ficha.exo.nuvens.4': 'metais alcalinos, quase sem nuvens',
  'ficha.exo.nuvens.5': 'nuvens de silicato',
  'ficha.exo.travado': 'travado por maré: o mesmo lado sempre voltado para a estrela',
  'ficha.exo.fonte.classe': 'decidida pelo raio, a massa, a densidade e a temperatura: {fontes}',
  'ficha.exo.fonte.equilibrioCalculada':
    'calculada aqui, porque o arquivo não a traz: Teff·√(R⋆/2a), da temperatura e do raio da estrela e da distância, sem atmosfera e com albedo zero',
  'ficha.exo.giro': 'giro',
  'ficha.exo.giro.medido': 'uma volta a cada {h} h, do alargamento das linhas do espectro',
  'ficha.exo.giro.terra': 'suposto: uma volta a cada {h} h, o dia da Terra',
  'ficha.exo.giro.netuno': 'suposto: uma volta a cada {h} h, o dia de Netuno',
  'ficha.exo.giro.jupiter': 'suposto: uma volta a cada {h} h, o dia de Júpiter',
  'ficha.exo.fonte.giro': 'o giro deste planeta não foi medido; a cena usa o de um planeta parecido do Sistema Solar',
  'ficha.exo.superficie': 'superfície',
  'ficha.exo.superficie.rochoso':
    'imaginada a partir da classe: planaltos de rocha oxidada, planícies de lava velha, crateras e gelo onde o chão sem atmosfera ficaria abaixo do degelo; brilho realçado para a visita',
  'ficha.exo.superficie.quente':
    'imaginada a partir da classe: rocha nua e escura, de basalto, com planícies de lava velha e crateras, sem gelo (dentro da zona habitável a água se perde); brilho realçado para a visita',
  'ficha.exo.superficie.gelado':
    'imaginada a partir da classe: gelo claro e liso riscado por fraturas como as de Europa, poucas crateras e geada nos polos; brilho realçado para a visita',
  'ficha.exo.superficie.lava':
    'imaginada a partir da classe: crosta escura rachada por fendas de lava onde o chão passaria da fusão da rocha; a cor de cada fenda é a da temperatura dela pela lei de Planck, e o brilho é comprimido para a visita',
  'ficha.exo.superficie.gas':
    'imaginada a partir da classe: faixas, fios e tempestades nas cores da classe de nuvens; brilho realçado para a visita',
  'ficha.exo.superficie.gasMedida': 'imaginada: faixas, fios e tempestades; só a cor é medida',
  'ficha.exo.fonte.imaginada':
    'desenho da casa a partir da classe; nenhum telescópio resolveu o disco. A luz é a da estrela, com o olho meio adaptado à cor dela',
  'ficha.cometa.doSol': 'distância do Sol',
  'ficha.cometa.daTerra': 'distância da Terra',
  'ficha.cometa.velocidade': 'velocidade em relação ao Sol',
  'ficha.cometa.atividade': 'atividade',
  'ficha.cometa.ativo': 'ativo: o gelo sublima, e a coma e as caudas estão acesas',
  'ficha.cometa.inativo': 'inativo: longe demais do Sol para o gelo de água sublimar',
  'ficha.cometa.naCena': 'o que se vê aqui',
  'ficha.cometa.naCena.valor':
    'a posição é medida (elementos do JPL); a coma e as caudas são física calculada aqui, partícula por partícula — poeira empurrada pela luz do Sol, íons levados pelo vento solar, gás que se desfaz —, com brilho realçado; de perto, a luz se adapta à distância (como um olho), a coma junto ao núcleo é a mesma lei somada ao longo da visada, e o relevo do núcleo é ilustrativo (o tamanho e o albedo são medidos); de longe, o núcleo é um marcador',
  'ficha.cometa.naCena.inativo':
    'a posição é medida (elementos do JPL); longe demais do Sol, ele está apagado: sem coma e sem caudas, só o núcleo — de perto, o relevo do núcleo é ilustrativo (o tamanho e o albedo são medidos); de longe, o núcleo é um marcador',
  'ficha.cometa.ultimo': 'último periélio',
  'ficha.cometa.proximo': 'próximo periélio',
  'ficha.cometa.perielio': 'distância no periélio',
  'ficha.cometa.periodo': 'período',
  'ficha.cometa.semVolta': 'não volta: a órbita é uma hipérbole (e = {e})',
  'ficha.cometa.excentricidade': 'excentricidade',
  'ficha.cometa.limite': 'até onde vale',
  'ficha.cometa.limite.valor':
    'cônica osculante de {data}: longe dessa data, Júpiter e os jatos do próprio núcleo mudam a órbita — medido contra o Horizons em 12/11/2026, o erro é de 0,001 a 0,01 UA',
  'ficha.cometa.designacao': 'designação',
  'ficha.cometa.nucleo': 'núcleo',
  'ficha.cometa.descoberta': 'descoberta',
  'ficha.cometa.brilho': 'brilho (M1, K1)',
  'ficha.cometa.fama': 'por que é famoso',
  'ficha.fonte.elementos': 'conta sobre os elementos do JPL Horizons',
  'ficha.fonte.modeloDeAtividade': 'sublimação da água, Marsden et al. (1973)',
  'ficha.fonte.modeloDasCaudas': 'Finson & Probstein (1968); Haser (1957); ganho de brilho da casa',
  'ficha.fonte.daTrajetoria': 'conta sobre a trajetória do Horizons',
  'ficha.fonte.reguaDeEscala': 'regra de escala da casa',
  'ficha.secao.companheira': '{nome} (anã branca)',
  'ficha.secao.companheiraDoPar': '{nome} (a outra estrela do par)',
  'ficha.campo.raioSolar': 'raio',
  'ficha.campo.luminosidade': 'luminosidade',
  'ficha.campo.rotacao': 'rotação',
  'ficha.campo.idade': 'idade',
  'ficha.campo.achatamento': 'achatamento',
  'ficha.campo.raioPolar': 'raio polar',
  'ficha.campo.raioEquatorial': 'raio equatorial',
  'ficha.campo.temperaturaPolo': 'temperatura no polo',
  'ficha.campo.temperaturaEquador': 'temperatura no equador',
  'ficha.campo.inclinacaoDoEixo': 'inclinação do eixo',
  'ficha.campo.bordaDifusa': 'borda',
  'ficha.campo.separacaoMedia': 'separação média',
  'ficha.campo.corEBrilho': 'cor e brilho',
  'ficha.campo.tamanhoNaImagem': 'tamanho',
  'ficha.campo.desenhoDaSuperficie': 'desenho da superfície',
  'ficha.estrela.raioEmKm': '{rsol} R☉ ≈ {km} km',
  'ficha.estrela.massaEmMsol': '{v} M☉',
  'ficha.estrela.luminosidadeEmLsol': '{v} L☉',
  'ficha.estrela.idadeEmGa': '{v} bilhões de anos',
  'ficha.estrela.vistaPeloPolo': '{graus}°: vista quase pelo polo',
  'ficha.estrela.vistaPeloEquador': '{graus}°: vista quase pelo equador',
  'ficha.estrela.inclinacaoEntreEixoESol': '{graus}° entre o eixo e a linha até o Sol',
  'ficha.estrela.achatamentoEmPct': '{v} %',
  'ficha.estrela.achatamentoPeloMenos': 'pelo menos {v} % (inclinação não medida)',
  'ficha.estrela.giroPreso': ' — giro preso em 96 % do crítico',
  'ficha.estrela.bordaDifusa': 'difusa até {raios} raios',
  'ficha.estrela.doTamanhoDaTerra': '≈ {km} km, do tamanho da Terra',
  'ficha.estrela.separacaoEmUa': '{ua} UA',
  'ficha.estrela.corPelaTemperatura': 'pela temperatura (corpo negro)',
  'ficha.estrela.corDeFiltroColorizado': 'filtro estreito colorizado, como o do Sol, deslocado pela temperatura',
  'ficha.estrela.tamanhoPeloRaio': 'o raio da ficha',
  'ficha.campo.veu': 'véu de luz',
  'ficha.campo.granulacao': 'granulação',
  'ficha.campo.vento': 'vento',
  'ficha.campo.formaDoDisco': 'espessura do disco',
  'ficha.campo.discoDeGas': 'disco de gás',
  'ficha.campo.regiaoDaLinha': 'região da linha Hα',
  'ficha.campo.brilhoDoGas': 'brilho do gás',
  'ficha.campo.gasEmVolta': 'gás em volta',
  'ficha.campo.nuvemEmVolta': 'nuvem de poeira',
  'ficha.campo.brilhoDaNuvem': 'brilho da nuvem',
  'ficha.campo.hidrogenioEmVolta': 'hidrogênio em volta',
  'ficha.campo.grandeEscurecimento': 'Grande Escurecimento',
  'ficha.campo.manchaFria': 'mancha fria (modelo)',
  'ficha.campo.escurecimentoNoDesenho': 'escurecimento',
  'ficha.estrela.grandeEscurecimento':
    'o brilho visível, normalmente entre {claro} e {fraco}, caiu a {mag} ± {erro} mag entre {de} e {ate}; nas imagens do visível, o lado escuro teve pico de brilho mais de {razao}× menor que o lado oposto; o diâmetro não mudou',
  'ficha.estrela.manchaFria':
    'o ajuste de mancha fria do artigo, com a fotosfera a {t0} K: {epocas} (±50 K); uma nuvem de poeira na frente da estrela ajusta as imagens igualmente bem, e o artigo não escolhe — propõe que o resfriamento deixou a poeira se formar; o círculo do modelo (raio de 0 a 10 mas, no quadrante sudoeste) cobre no máximo ~22 % de um disco de 42 mas e não chega aos 62, 79 e 43 % que o próprio texto dá: o app segue as imagens',
  'ficha.estrela.epocaDaManchaFria': '{data}, {pct} % do disco aparente a {k} K',
  'ficha.estrela.dataDaEpoca': '{d}/{m}/{a}',
  'ficha.estrela.escurecimentoNoDesenho':
    'pelo relógio do app, de {de} a {ate}: o desenho é o véu de poeira do artigo, na frente do lado escuro {lados} (no céu, do norte para o leste), que gira com a estrela entre as datas; o véu deixa passar {veu} do brilho, derivado da razão medida (o pico do lado escuro mais de {razao}× abaixo do oposto em dez/2019 e jan/2020, em todos os filtros; em março, sem razão medida, a mesma); no desenho, em luz linear, o pico do lado escuro fica {desenho} abaixo; por baixo a estrela é a mesma, as células e a célula quente inclusive; a parcela fria do modelo fica fora do desenho (no contínuo, a lei de Planck e o TiO da Forja dariam {escuros}; pelo instrumento de filtro estreito ela achatava as células); derivados: a direção do lado escuro (o artigo dá o hemisfério e o quadrante), onde a borda corta o disco em cada época (lido nas imagens), as pontas da janela; o ponto de luz no céu não escurece (vem do catálogo)',
  'ficha.estrela.ladoEscuroNaEpoca': 'a {graus}° em {data}',
  'ficha.estrela.escuroNaTemperatura': '{x}× mais escuro a {k}/{t0} K',
  'ficha.campo.bordaDaRegiaoFria': 'borda do véu',
  'ficha.estrela.picoNoDesenho': '{x}× ({data})',
  'ficha.estrela.bordaDaRegiaoFria':
    'larga (~{largura} raio), macia e irregular em escala grande, como a borda de uma nuvem — a poeira não sabe das células: escolha, as imagens não resolvem a borda',
  'ficha.campo.manchaQuente': 'mancha quente',
  'ficha.campo.lugarDaManchaQuente': 'lugar da mancha quente',
  'ficha.estrela.lugarDaManchaQuente': 'a {graus}° do norte para o leste, a {r} raio do centro do disco, em {data}',
  'ficha.estrela.lugarDaManchaQuenteCompativel':
    'a {graus}° do norte para o leste, a {r} raio do centro do disco, em {data}: compatível com as imagens de 2019–2020 (o pico no hemisfério norte), não medido — a mancha medida em 2005 não dura até lá; a estrela gira com ela',
  'ficha.campo.manchaNoVisivel': 'mancha no visível',
  'ficha.estrela.nuvemEmVolta':
    'a pluma maior sai a {pa}° no céu (do norte para o leste) e vai até pelo menos {raios} raios; extensões fracas a {extensoes}; uma casca de poeira incompleta a {de}–{ate} raios, mais forte a {paCasca}°',
  'ficha.estrela.brilhoDaNuvem':
    'visto da Terra, ao longo da pluma maior: {pontos} do centro do disco; o mais perto é um teto (entra a asa do instrumento), e os de fora são do infravermelho próximo; não é desenhada: nesse brilho ela não aparece na tela',
  'ficha.estrela.eNuvem': ' e ',
  'ficha.estrela.pontoDaNuvem': '{pct} % a {raios} raios',
  'ficha.estrela.manchaQuente': '{x}× o brilho médio do disco, a {lambda} µm',
  'ficha.estrela.manchaQuenteTeto':
    'no máximo ~{pct} % acima do brilho médio do disco, a {lambda} µm: um teto, porque parte pode ser artefato da reconstrução da imagem',
  'ficha.estrela.manchaQuenteDeBetelgeuse':
    'sem medida própria: a de Betelgeuse, {x}× o brilho médio a {lambda} µm, levada à temperatura desta estrela',
  'ficha.estrela.manchaNoVisivel': '~{x}× o brilho médio no visível, ~{kelvin} K mais quente (o mesmo calor, pela lei de Planck)',
  'ficha.estrela.hidrogenioEmVolta': 'o Hα é visto até {max} raios, quase todo dentro de {ate}, mais forte perto de {pico}',
  'ficha.estrela.vento': 'perde {mdot} massas do Sol por ano, num vento de ~{v} km/s',
  'ficha.estrela.discoDeGas':
    'some para fora sem borda: 1 % do pico a ~{um} raios do equador e 2 % a ~{dois}; medido de 2013 ao fim de {ate}, e o estado de hoje não foi medido',
  'ficha.estrela.formaDoDisco':
    'meia abertura de ~{graus}° na base, alargando para fora; a densidade cai com a distância à potência {n}, a de um disco viscoso estável',
  'ficha.estrela.ventoDoModelo':
    'perde {mdot} massas do Sol por ano (medido); a velocidade, ~{v} km/s, é a do modelo ajustado, não medida direta',
  'ficha.estrela.regiaoDaLinha': 'o hidrogênio brilha até ~{raios} raios da estrela',
  'ficha.estrela.regiaoDaLinhaDeRigel': 'até ~{raios} raios da estrela, o tamanho medido em Rigel',
  'ficha.estrela.brilhoDoGas': 'a medida de emissão do vento, (Ṁ/v∞)²/R³, vale {x} vez(es) a de Rigel',
  'ficha.estrela.gasEmVolta':
    'mostrado como num filtro estreito do hidrogênio (Hα), que o realça, com o piso de 1 % de um instrumento; o brilho, a forma do halo e a cor trazida para a tela são escolha',
  'ficha.campo.pontoMaisQuente': 'ponto mais quente',
  'ficha.estrela.veu':
    'mais radiante que o Sol: o disco aparece numa exposição mais baixa e a luz que sobra vira um véu em volta dele, como numa câmera — a força e o alcance do véu são escolha',
  'ficha.estrela.veuDaQuente':
    'o disco aparece na exposição que deixa o ponto mais quente logo abaixo do branco, como um instrumento que mede pelo pico; a luz que sobra vira um véu em volta dele, mais longo e azulado, como numa câmera — o nível do pico e a força, o alcance e o azul do véu são escolha',
  'ficha.estrela.granulacaoExtrapolada':
    'a real tem ~{real} % de contraste, invisível; desenhada no piso de {piso} % para a superfície não sair lisa',
  'ficha.estrela.pontaDoPico':
    'a parte mais quente do disco estoura para o branco, como num sensor de câmera — o quanto é escolha',
  'ficha.estrela.superficieLisa':
    'lisa: quente demais para ter granulação visível — a superfície não ferve como a do Sol',
  'ficha.estrela.desenhoInventado':
    'grânulos, células, manchas e erupções: o tamanho da célula segue a lei dos dados ({lei}), mas o desenho exato é inventado',
  'ficha.fonte.daEfemeride': 'da efeméride',
  'ficha.fonte.daCamera': 'do ponto de vista da câmera',
  'ficha.fonte.deGmEDoRaio': 'de GM e do raio',
  'ficha.fonte.deGm': 'de GM (gm_de440) e de G',
  'ficha.fonte.dosElementos': 'dos elementos da casa',
  'ficha.fonte.minEMax': 'mín e máx da órbita',
  'ficha.fonte.rotacaoIau': 'do modelo IAU de rotação',
  'ficha.fonte.geometrico': 'geométrico, de centro a centro',
  'ficha.fonte.editorial': 'texto editorial, sem fonte citada',
  'ficha.fonte.bancada': 'bancada de texturas',
  'ficha.fonte.modoDeclarado': 'modo declarado, em Ajustes',
  'ficha.fonte.larguraPx': '{px} px de largura',
  // uma parte do selo misto da imagem: o tier e a porcentagem da área
  'ficha.parteDoSelo': '{tier} {porcento} %',
  'ficha.fonte.catalogoHyg': 'catálogo HYG/AT-HYG',
  'ficha.fonte.bayerIau': 'Bayer, sigla IAU',
  'ficha.fonte.paralaxe': 'paralaxe Gaia DR3',
  // a estrela de paralaxe imprecisa que recebeu a distância do aglomerado
  'ficha.fonte.distanciaDoAglomerado': 'distância do aglomerado ({aglomerado}), não a da estrela',
  'ficha.aglomerado.pleiades': 'Plêiades',
  'ficha.aglomerado.hyades': 'Híades',
  'ficha.aglomerado.praesepe': 'Presépio, M44',
  'ficha.aglomerado.m7': 'M7',
  'ficha.aglomerado.alfaPersei': 'α Persei',
  'ficha.aglomerado.hPersei': 'h Persei',
  'ficha.aglomerado.chiPersei': 'χ Persei',
  'ficha.aglomerado.trapezio': 'Trapézio de Órion',
  'ficha.fonte.ballesteros': 'de B−V, por Ballesteros',
  'ficha.fonte.sinteseDaLiteratura': 'síntese da literatura',
  'ficha.hora': 'hora',
  'ficha.horas': 'horas',
  'ficha.dia': 'dia',
  'ficha.dias': 'dias',

  // ---- o selo de honestidade (`three/selo.ts`) ----------------------
  'selo.escalaReal': 'ESCALA REAL',
  'selo.foraDeEscala': 'FORA DE ESCALA',
  'selo.brilhoReal': 'BRILHO REAL',
  'selo.brilhoAssistido': 'BRILHO ASSISTIDO',
  'selo.tese': 'o que nesta vista é ajustado e o que é medido',
  'selo.tier.medido': 'medido',
  'selo.tier.medidoOQue': 'catálogo e efeméride',
  'selo.tier.derivado': 'derivado',
  'selo.tier.derivadoOQue': 'cor e temperatura por modelo; a galáxia, partículas sorteadas de um modelo',
  'selo.tier.artistico': 'artístico',
  'selo.tier.artisticoOQue': 'o disco do Sol, o clarão e a cruz de luz das estrelas',
  'selo.cartografiaProcedural': 'cartografia: procedural (os mapas não chegaram)',
  'selo.cartografiaDesligada':
    'cartografia: procedural (os mapas desligados por ?cart=off)',
  'selo.poeiraMedida': 'poeira perto de casa: medida (Gaia, Edenhofer 2024, até 1,2 kpc), com textura fina inventada',
  'selo.poeiraSintetica':
    'poeira perto de casa: volume SINTÉTICO de teste (?poeira=teste), não é o Gaia',
  'selo.poeiraAusente': 'poeira perto de casa: procedural (o bloco não chegou)',
  'selo.poeiraInativa': 'poeira perto de casa: procedural (o gás \'Original\' não lê o bloco)',
  'selo.poeiraCarregando': 'poeira perto de casa: carregando o bloco medido',
  'selo.luzAssistida':
    'cada mundo visitado é exposto para a luz que ELE recebe — uma foto tirada ali, não com o ajuste da Terra. A ordem verdadeira de brilho continua no céu, no ponto de cada corpo.',
  'selo.lanterna':
    'Lanterna de leitura {porcento} %: uma luz fraca na câmera deixa o lado noturno legível.',
  'selo.exposicaoDoReal':
    'tempo de exposição +{passos} passos: a foto do quadro é longa. A luz de cada mundo continua a física — o que abriu foi a chapa, e por isso o céu ao fundo acende mais.',
  'selo.esteGlobo': 'Este globo: {passos} passos de luz sobre a luz física.',
  'selo.desvio.exp': 'exposição escolhida à mão',
  'selo.desvio.tone': 'curva de tom trocada',
  'selo.desvio.lente': 'lente de cinema ligada: reflexos da câmera, não do céu',
  'selo.desvio.doseDoSol': 'o arranque mostra o Sol mais limpo do que a data pede',
  'selo.desvio.luzDoRoteiro': 'a luz está em transição pelo roteiro, entre a assistida e a real',
  'selo.desvio.brilhoDoBuraco':
    'o disco de Sagittarius A✱ tem o tamanho real, mas o brilho é artístico: o gás de verdade quase não brilha',
  'selo.desvio.amostragem': 'amostragem abaixo de cinema',
  'selo.desvio.camada': 'camada desligada: {nome}',
  'selo.desvio.msaa': 'suavização de bordas escolhida à mão',
  'selo.desvio.msaaCom': 'suavização de bordas escolhida à mão: {amostras}',
  'selo.desvio.nebula': 'nebulosa escolhida à mão',
  'selo.desvio.nebulaCom': 'nebulosa escolhida à mão: {nivel}',
  'selo.desvio.escalaDeResolucao': 'escala de resolução escolhida à mão',
  'selo.desvio.escalaDeResolucaoCom': 'escala de resolução escolhida à mão: {fator}',
  'selo.desvio.gas': 'gás volumétrico escolhido à mão',
  'selo.desvio.gasCom': 'gás volumétrico escolhido à mão: {variante}',
  'selo.desvio.terra': 'Terra escolhida à mão',
  'selo.desvio.terraCom': 'Terra escolhida à mão: {variante}',
  'selo.desvio.terraLadrilhos': 'Terra: detalhe fino do chão e luzes noturnas tirados de ladrilhos da NASA (Blue Marble e Black Marble), baixados da rede; a cor de dia continua a do mapa de sempre',
  'selo.desvio.terraRelevoMedido': 'Terra: o chão dos ladrilhos sobe em 3D pela altura medida (NOAA ETOPO 2022, ~1 km), em escala real, sem exagero',
  'selo.desvio.terraNuvemFina': 'Terra: as nuvens de perto usam o detalhe de 1 km da NASA (Blue Marble) somado ao mapa de nuvens de sempre',
  'selo.desvio.terraNuvensVolume': 'Nuvens da Terra em volume. O detalhe fino é inventado só onde o contraste do mapa passa do limiar escolhido. A escultura preserva a cobertura média do mapa e respeita o céu limpo. A altura é deduzida do brilho e a base é escolhida.',
  'selo.desvio.terraArTabelado': 'Ar da Terra tabelado (Bruneton 2017). Chão uniforme na tabela; eclipse num fator por pixel; transmitância em três comprimentos de onda.',
  'selo.desvio.terraArTabeladoFalhou': 'Atmosfera completa da Terra pedida, mas não pôde ser montada neste aparelho: a tela mostra a atmosfera padrão.',
  'selo.desvio.relevo': 'relevo da Terra realçado',
  'selo.desvio.relevoCom': 'relevo da Terra realçado {fator}×',
  'selo.desvio.particulas': 'partículas da galáxia escolhidas à mão',
  'selo.desvio.particulasCom': 'partículas da galáxia escolhidas à mão: {nivel}',
  'selo.desvio.galaxia': 'galáxia escolhida à mão',
  'selo.desvio.galaxiaCom': 'galáxia escolhida à mão: {caminho}',
  'selo.desvio.laboratorio': 'galáxia ajustada à mão',
  'selo.desvio.laboratorioCom': 'galáxia ajustada à mão: {controle} {valor}',
  'selo.desvio.poeira': 'poeira perto de casa escolhida à mão',
  'selo.desvio.poeiraCom': 'poeira perto de casa escolhida à mão: {variante}',
  'selo.desvio.poeiraTeste': 'teste (volume sintético)',

  // ---- a acusação da escala (`three/escala.ts`) ---------------------
  'escala.acusacao': '{nome} está {fator} maior',
  'escala.acusacaoDeBrilho': '{nome} emite {quanto}',
  'escala.brilhoDeAutor': 'brilho de autor',
  'escala.naUnidadeDaCasa': 'na unidade da casa',
  'escala.maisLuz': 'mais',
  'escala.menosLuz': 'menos',
  'escala.vezesLuz': '{vezes}× {lado} luz',
  'escala.magnitudes': '{mag} magnitudes de {lado} luz',
  'escala.raioDeAutor': 'raio de autor',
  'escala.nome.sol': 'Sol',
  'escala.nome.sgr-a': 'Sagittarius A✱',

  // ---- as camadas, as famílias e a qualidade (`three/atlasConfig.ts`)
  'familia.Galáxia': 'Galáxia',
  'familia.Estrelas': 'Estrelas',
  'familia.Sistema solar': 'Sistema solar',
  'camada.nogal': 'Galáxia (tudo)',
  'camada.nodisc': 'Lâminas do disco',
  'camada.nogdust': 'Extinção por partícula',
  'camada.noglow': 'Brilho do bojo',
  'camada.nocart': 'Cartografia observada',
  'camada.noco': 'Nuvens de CO',
  'camada.noforge': 'Forjas estelares',
  'camada.nonebula': 'Nebulosa volumétrica',
  'camada.nowrap': 'Campo envolvente',
  'camada.nodust': 'Poeira próxima',
  'camada.nobh': 'Buraco negro (Sgr A✱)',
  'camada.noorbitass': 'Órbitas das estrelas S',
  'camada.nocat': 'Catálogo HYG',
  'camada.nonomes': 'Nomes na tela',
  'camada.noclarao': 'Clarão das estrelas',
  'camada.nosun': 'Sol',
  'camada.nomarker': 'Marcador do Sol',
  'camada.noplan': 'Planetas',
  'camada.noicones': 'Ícones dos corpos',
  'camada.nocorpos': 'Corpos de perto',
  'camada.noorbitas': 'Linhas de órbita',
  // AS NOTAS (06/09) — o padrão de Ajustes aplicado à gaveta: uma frase
  // factual sob o "?", derivada do que a flag realmente desliga em
  // `director.ts` e nos mundos que ela apaga.
  'camada.nogal.nota':
    'Desliga a galáxia inteira — todas as partículas do disco, o bojo e o marcador do Sol, na vista de fora.',
  'camada.nodisc.nota':
    'Esconde as lâminas volumétricas do disco da galáxia, deixando visíveis só as partículas de estrelas.',
  'camada.nogdust.nota':
    'Desliga o escurecimento de cada partícula da galáxia pela poeira interestelar no caminho da luz até ela.',
  'camada.noglow.nota':
    'Desliga o brilho difuso do bojo galáctico — o halo de luz suave no centro da galáxia.',
  'camada.nocart.nota':
    'Desliga a cartografia observada da galáxia: nuvens moleculares reais desenhadas como cartazes 3D, visíveis no disco.',
  'camada.noco.nota':
    'Desliga só as nuvens de monóxido de carbono medidas — as fendas escuras reais da Via Láctea no disco.',
  'camada.noforge.nota':
    'Desliga as forjas estelares — regiões de formação de estrelas mapeadas, visíveis no disco da galáxia.',
  'camada.nonebula.nota':
    'Desliga o gás volumétrico da nebulosa, visível de perto dentro do disco da galáxia.',
  'camada.nowrap.nota':
    'Desliga a população estelar procedural que preenche o céu ao redor da câmera além do catálogo real.',
  'camada.nodust.nota':
    'Desliga a poeira interestelar com paralaxe perto da câmera, visível ao atravessar o disco da galáxia.',
  'camada.nobh.nota':
    'Desliga o buraco negro Sagitário A*, visível só de perto, no centro da galáxia.',
  'camada.noorbitass.nota':
    'Desliga as linhas das órbitas medidas das estrelas que giram em volta de Sgr A✱, visíveis perto do centro da galáxia.',
  'camada.nocat.nota':
    'Desliga os pontos do catálogo real de estrelas (HYG), visíveis perto do sistema solar.',
  'camada.nonomes.nota':
    'Desliga os nomes escritos sobre estrelas e corpos, em toda a cena.',
  'camada.noclarao.nota':
    'Desliga o clarão de luz forte das estrelas em destaque e do Sol.',
  'camada.nosun.nota':
    'Desliga o Sol inteiro — corpo e clarão —, visível de perto no sistema solar.',
  'camada.nomarker.nota':
    "Desliga o marcador \"você está aqui\" que aponta a posição do Sol na vista de fora da galáxia.",
  'camada.noplan.nota': 'Desliga os pontos fotométricos dos planetas do sistema solar.',
  'camada.noicones.nota':
    'Desliga os ícones dos corpos do sistema solar, separados dos nomes de texto.',
  'camada.nocorpos.nota':
    'Desliga os globos 3D dos corpos vistos de perto, diferentes dos pontos fotométricos distantes.',
  'camada.noorbitas.nota':
    'Desliga as linhas de órbita dos corpos do sistema solar ao redor do Sol.',
  'camada.nosondas': 'Trajetórias das sondas',
  'camada.nosondas.nota':
    'Desliga o caminho da sonda escolhida: o já percorrido, cheio, e o que falta até 2040, fraco.',
  'camada.nocometas': 'Órbitas dos cometas',
  'camada.nocometas.nota': 'Desliga a órbita do cometa escolhido.',
  'camada.nocaudas': 'Caudas dos cometas',
  'camada.nocaudas.nota':
    'Desliga a coma e as caudas de partículas dos cometas perto do Sol — o efeito mais pesado do sistema solar.',
  'camada.noexoplanetas': 'Órbitas dos exoplanetas',
  'camada.noexoplanetas.nota': 'Desliga as órbitas e a zona habitável do sistema planetário por perto.',
  'qualidade.cinema': 'Cinema',
  'qualidade.alta': 'Alta',
  'qualidade.performance': 'Performance',
  'qualidade.auto': 'Auto',
  'qualidade.quadros': '{fps} quadros/s',
  'qualidade.personalizado': '{tier} (Personalizado)',
  'qualidade.autoMedindo': 'Auto: a qualidade está em {tier}, medindo o quadro.',
  'qualidade.medindo': 'Qualidade {tier}, medindo o quadro.',
  'qualidade.autoPousou': 'Auto: a medição pôs a qualidade em {tier}, a {quadros}.',
  'qualidade.confere': 'Qualidade {tier}, e o quadro anda a {quadros}.',
  'qualidade.sugere':
    'Qualidade {tier}, a {quadros} — {sugestao} deve andar melhor.',

  // ---- a classe de um corpo, no vocabulário da legenda --------------
  'classe.estrela': 'estrela',
  'classe.planeta': 'planeta',
  'classe.planeta anão': 'planeta anão',
  'classe.lua': 'lua',
  'classe.asteroide': 'asteroide',
  'classe.buraco negro': 'buraco negro',
  'classe.aglomerado aberto': 'aglomerado aberto',
  'classe.nebulosa de emissão': 'nebulosa de emissão',
  'classe.galáxia espiral barrada': 'galáxia espiral barrada',
  'classe.vista da galáxia': 'vista da galáxia',
  'classe.galáxia anã': 'galáxia anã',
  'classe.galáxia satélite': 'galáxia satélite',
  'classe.galáxia espiral': 'galáxia espiral',
  'classe.sonda': 'sonda',
  'classe.cometa': 'cometa',
  'classe.cometa interestelar': 'cometa interestelar',
  'classe.exoplaneta': 'exoplaneta',

  // ---- a máquina do tempo (`three/tempoDoAtlas.ts`) -----------------
  'tempo.mes.0': 'janeiro',
  'tempo.mes.1': 'fevereiro',
  'tempo.mes.2': 'março',
  'tempo.mes.3': 'abril',
  'tempo.mes.4': 'maio',
  'tempo.mes.5': 'junho',
  'tempo.mes.6': 'julho',
  'tempo.mes.7': 'agosto',
  'tempo.mes.8': 'setembro',
  'tempo.mes.9': 'outubro',
  'tempo.mes.10': 'novembro',
  'tempo.mes.11': 'dezembro',
  /** a ORDEM da data por extenso muda de língua: pt "1 de janeiro de 2026", en "January 1, 2026" */
  'tempo.data': '{dia} de {mes} de {ano}, {hh}:{mm}',
  'tempo.instanteIndefinido': 'instante indefinido',
  'tempo.segundo': 'segundo',
  'tempo.segundos': 'segundos',
  'tempo.minuto': 'minuto',
  'tempo.minutos': 'minutos',
  'tempo.hora': 'hora',
  'tempo.horas': 'horas',
  'tempo.dia': 'dia',
  'tempo.dias': 'dias',
  'tempo.anos': 'anos',
  'tempo.semEfemeride': 'sem efeméride: a camada está congelada no retrato',
  'tempo.buscando': 'buscando a efeméride…',
  'tempo.foraDaJanela': 'fora de {anos} TDB: a tabela embarcada para aqui',

  // ---- as unidades que o visitante lê (`lib/unidades.ts`) -----------
  'unidade.km': '{n} km',
  'unidade.milKm': '{n} mil km',
  'unidade.ua': '{n} UA',
  'unidade.anoLuz': '{n} ano-luz',
  'unidade.anosLuz': '{n} anos-luz',
  'unidade.milAnosLuz': '{n} mil anos-luz',
  'unidade.milhoesAnosLuz': '{n} milhões de anos-luz',
  'unidade.vezesTerra': '{n}× Terra',

  // ---- o significado dos números (Lote 4, item 5/§10) ----------------
  // "35,9 UA DAQUI" — o rótulo na CENA (`LabelCanvas`) diz que a
  // distância é da CÂMERA, não do Sol; a ficha e a busca dizem "do Sol"
  // por chaves próprias, sem passar por aqui.
  'rotulo.distanciaDaqui': '{nota} daqui',

  // ---- a dica de gestos, sempre na tela (`App.tsx`) -----------------
  'cena.aria': 'Simulação tridimensional da viagem pelo catálogo HYG e pela Via Láctea',
  'cena.sol': 'SOL · {nota}',
  'cena.lente': 'LENTE {graus}° · SOL {nota}',
  'dica.toque.olhar': 'toque e arraste — olhar',
  'dica.toque.visitar': 'toque num nome — visitar',
  'dica.mouse.olhar': 'arrastar — olhar',
  'dica.mouse.voar': 'wasd/qe — voar',
  'dica.mouse.rolarEVelocidade': 'z/x — rolar · roda — velocidade',
  'dica.mouse.visitar': 'clique num nome — viajar até a estrela',
  'dica.captura.negada': 'este navegador não devolveu a captura do ponteiro',
  'dica.captura.capturado': 'ponteiro capturado — esc devolve',
  'dica.captura.pedir': 'capturar o ponteiro',
  'dica.pausado': 'arraste — olhar ao redor · espaço — retomar a viagem',

  // ---- o rumo desenhado sobre a cena (`three/director`) -------------
  'cena.rotulosIndisponiveis': 'Canvas 2D indisponível para os rótulos.',

  // ---- a nota de validade da efeméride (`lib/atlas/registroOrbital`,
  // composta em `lib/atlas/efemerides`). A ficha do objeto imprime esta
  // frase inteira na linha "modelo e validade"; até o item 130/F4 ela era
  // o último parágrafo de tela que só falava português. Os NÚMEROS são a
  // MEDIÇÃO herdada do doador (3.6°, 5.2°, 7.4°, as janelas) e não se
  // tocam nem na vírgula decimal — quem muda de língua é a prosa. ------
  'efemeride.nota.origemDoSistema':
    'referência de origem do sistema solar',
  'efemeride.nota.vsop87':
    'série VSOP87D truncada, nível de arcsegundo entre 2000 a.C. e 6000 d.C.',
  'efemeride.nota.plutoMeeus':
    'teoria de Plutão do Meeus (cap. 37), válida de 1885 a 2099',
  'efemeride.nota.elp':
    'ELP/MPP02 truncada (nível de poucos arcsegundos ao longo de milênios)',
  'efemeride.nota.marcianas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 3.6° em ±1 ano da época, medido dos DOIS lados (Fobos, taxa publicada; lua ressonante de período curto não se sustenta em dois corpos por ±1 ano), sem validação fora dessa faixa',
  'efemeride.nota.galileanas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 1.6° em ±1 ano da época, medido dos DOIS lados (Europa), sem validação fora dessa faixa',
  'efemeride.nota.saturnianas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 5.2° em ±1 ano da época, medido dos DOIS lados (Mimas, taxa publicada; lua ressonante de período curto não se sustenta em dois corpos por ±1 ano), sem validação fora dessa faixa',
  'efemeride.nota.uranianas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 1.3° em ±1 ano da época, medido dos DOIS lados (Miranda), sem validação fora dessa faixa',
  'efemeride.nota.netunianas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 0.16° em +1 ano da época (um lado só — não há fixture antes da época), sem validação fora dessa faixa',
  'efemeride.nota.plutonianas':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; pior caso 0.01° em +1 ano da época (um lado só — não há fixture antes da época), sem validação fora dessa faixa',
  'efemeride.nota.asteroides':
    'Kepler de dois corpos a partir dos elementos osculantes de 2025-01-01; ~0.01° perto da época, extrapolado a ~1° nas bordas de 2000/2050 (única conferência longe da época: 7.4° em 1890)',
  'efemeride.nota.luaDeCatalogo':
    'órbita de catálogo por Kepler; orientação do plano e fase FABRICADAS (Ω/ω/M0 = 0) — desenha uma órbita plausível, nunca prevê uma posição',
  'efemeride.anoAC':
    '{ano} a.C.',
  'efemeride.anoDC':
    '{ano} d.C.',
  'efemeride.foraDaTabela':
    'Fora de {janela}: sem tabela embarcada — posicao() lança aqui. A teoria {modelo} cobriria {teoria}; regenere a tabela para estender a janela.',
  'efemeride.comTabela':
    '{modelo}: {nota}. Tabela embarcada {janela} (teoria válida {teoria}); interpolação Hermite medida ≤ {erro} UA (manifesto).',
  'efemeride.semJanela':
    '{modelo}: {nota}.',
  'efemeride.foraDaJanela':
    'Fora de {janela}: elementos osculantes congelados em 2025-01-01 extrapolados por Kepler de dois corpos — acurácia não caracterizada aqui.',
  'efemeride.naJanela':
    '{modelo} (válido {janela}): {nota}.',
  // os dois erros de carga que o visitante pode ver (F4 do 130)
  'erro.renderizador': 'Não foi possível criar o renderizador.',
  'erro.iniciar': 'Não foi possível iniciar a simulação.',
  // glossário: termos que a ficha sublinha e explica (titulo, texto e as formas que aparecem no texto corrido, separadas por |)
  'glossario.albedo.titulo': 'Albedo',
  'glossario.albedo.texto':
    'Quanto da luz que chega um corpo devolve. 0 é carvão, que engole tudo; 1 é um espelho perfeito.',
  'glossario.albedo.formas': 'albedo',
  'glossario.ua.titulo': 'Unidade astronômica (UA)',
  'glossario.ua.texto':
    'A distância média entre a Terra e o Sol: cerca de 150 milhões de km. É a régua usada dentro do Sistema Solar.',
  'glossario.ua.formas': 'UA|unidade astronômica|unidades astronômicas',
  'glossario.magnitudeAparente.titulo': 'Magnitude aparente',
  'glossario.magnitudeAparente.texto':
    'O brilho de um astro visto daqui da Terra. Quanto menor o número, mais brilhante; números negativos são os mais fortes do céu.',
  'glossario.magnitudeAparente.formas': 'magnitude aparente|magnitudes aparentes',
  'glossario.magnitude.titulo': 'Magnitude',
  'glossario.magnitude.texto':
    'A escala de brilho dos astros. Funciona ao contrário: quanto menor o número, mais brilhante. Cada 5 degraus valem 100 vezes mais luz.',
  'glossario.magnitude.formas': 'magnitude|magnitudes',
  'glossario.perielio.titulo': 'Periélio',
  'glossario.perielio.texto':
    'O ponto da órbita em que o corpo passa mais perto do Sol. É também onde ele anda mais depressa.',
  'glossario.perielio.formas': 'periélio|periélios',
  'glossario.afelio.titulo': 'Afélio',
  'glossario.afelio.texto':
    'O ponto da órbita em que o corpo fica mais longe do Sol. É também onde ele anda mais devagar.',
  'glossario.afelio.formas': 'afélio|afélios',
  'glossario.excentricidade.titulo': 'Excentricidade',
  'glossario.excentricidade.texto':
    'O quanto uma órbita é esticada. 0 é um círculo perfeito; perto de 1 é uma elipse muito alongada, como a dos cometas.',
  'glossario.excentricidade.formas': 'excentricidade|excentricidades',
  'glossario.inclinacaoDoEixo.titulo': 'Inclinação do eixo',
  'glossario.inclinacaoDoEixo.texto':
    'O quanto o eixo de rotação do corpo está tombado em relação à sua órbita. É ela que cria as estações do ano.',
  'glossario.inclinacaoDoEixo.formas': 'inclinação do eixo|inclinação axial',
  'glossario.anoLuz.titulo': 'Ano-luz',
  'glossario.anoLuz.texto':
    'A distância que a luz percorre em um ano: cerca de 9,5 trilhões de km. Mede distância, não tempo.',
  'glossario.anoLuz.formas': 'ano-luz|anos-luz',
  'glossario.parsec.titulo': 'Parsec',
  'glossario.parsec.texto':
    'Unidade de distância dos astrônomos: cerca de 3,26 anos-luz. Um kiloparsec são mil parsecs.',
  'glossario.parsec.formas': 'parsec|parsecs|kiloparsec|kiloparsecs',
  'glossario.luminosidade.titulo': 'Luminosidade',
  'glossario.luminosidade.texto':
    'Toda a luz que uma estrela emite por segundo: a potência real dela, não importa de onde se olha. Costuma ser comparada à do Sol (L☉).',
  'glossario.luminosidade.formas': 'luminosidade|luminosidades|L☉',
  'glossario.fotosfera.titulo': 'Fotosfera',
  'glossario.fotosfera.texto':
    'A camada do Sol (ou de outra estrela) de onde a luz escapa para o espaço. É a “superfície” que a gente vê.',
  'glossario.fotosfera.formas': 'fotosfera|fotosferas',
  'glossario.ventoSolar.titulo': 'Vento solar',
  'glossario.ventoSolar.texto':
    'Um fluxo contínuo de partículas carregadas que o Sol sopra em todas as direções, a centenas de km por segundo.',
  'glossario.ventoSolar.formas': 'vento solar',
  'glossario.heliopausa.titulo': 'Heliopausa',
  'glossario.heliopausa.texto':
    'A fronteira onde o vento do Sol perde a força e dá lugar ao gás entre as estrelas. É a borda da bolha do Sol.',
  'glossario.heliopausa.formas': 'heliopausa',
  'glossario.tipoEspectral.titulo': 'Tipo espectral',
  'glossario.tipoEspectral.texto':
    'A classe de uma estrela pela cor e temperatura: O, B, A, F, G, K, M, da mais quente e azul à mais fria e vermelha. O Sol é G.',
  'glossario.tipoEspectral.formas': 'tipo espectral|tipos espectrais|classe espectral',
  'glossario.supergigante.titulo': 'Supergigante',
  'glossario.supergigante.texto':
    'Uma estrela enorme e muito luminosa, com centenas de vezes o tamanho do Sol, perto do fim da vida.',
  'glossario.supergigante.formas': 'supergigante|supergigantes',
  'glossario.anaBranca.titulo': 'Anã branca',
  'glossario.anaBranca.texto':
    'O que sobra de uma estrela como o Sol depois que ela morre: um caroço quente do tamanho da Terra, que esfria devagar.',
  'glossario.anaBranca.formas': 'anã branca|anãs brancas',
  'glossario.buracoNegro.titulo': 'Buraco negro',
  'glossario.buracoNegro.texto':
    'Uma região onde a gravidade é tão forte que nada escapa, nem a luz.',
  'glossario.buracoNegro.formas': 'buraco negro|buracos negros',
  'glossario.supernova.titulo': 'Supernova',
  'glossario.supernova.texto':
    'A explosão que marca a morte de uma estrela grande. Por semanas, pode brilhar mais que uma galáxia inteira.',
  'glossario.supernova.formas': 'supernova|supernovas',
  'glossario.nebulosa.titulo': 'Nebulosa',
  'glossario.nebulosa.texto':
    'Uma nuvem de gás e poeira no espaço. Algumas são berçários de estrelas; outras, restos de estrelas que morreram.',
  'glossario.nebulosa.formas': 'nebulosa|nebulosas',
  'glossario.aglomerado.titulo': 'Aglomerado de estrelas',
  'glossario.aglomerado.texto':
    'Um grupo de estrelas nascidas juntas, da mesma nuvem, e que a gravidade mantém próximas.',
  'glossario.aglomerado.formas': 'aglomerado|aglomerados',
  'glossario.bojo.titulo': 'Bojo',
  'glossario.bojo.texto':
    'O miolo arredondado e cheio de estrelas velhas no centro da galáxia, em volta do qual o disco gira.',
  'glossario.bojo.formas': 'bojo',
  'glossario.halo.titulo': 'Halo',
  'glossario.halo.texto':
    'A região enorme e quase vazia que envolve a galáxia, com estrelas antigas espalhadas e muita matéria escura.',
  'glossario.halo.formas': 'halo',
  'glossario.paralaxe.titulo': 'Paralaxe',
  'glossario.paralaxe.texto':
    'O pequeno vaivém aparente de uma estrela no céu enquanto a Terra dá a volta no Sol. Quanto maior, mais perto ela está. É assim que se medem as distâncias.',
  'glossario.paralaxe.formas': 'paralaxe|paralaxes',
  'glossario.velocidadeRadial.titulo': 'Velocidade radial',
  'glossario.velocidadeRadial.texto':
    'A velocidade com que um astro se aproxima ou se afasta de nós, medida pela mudança na cor da sua luz.',
  'glossario.velocidadeRadial.formas': 'velocidade radial|velocidades radiais',
  'glossario.precessao.titulo': 'Precessão',
  'glossario.precessao.texto':
    'O giro lento do eixo de um corpo, como o bamboleio de um pião. O da Terra leva cerca de 26 mil anos.',
  'glossario.precessao.formas': 'precessão',
  'glossario.periodoOrbital.titulo': 'Período orbital',
  'glossario.periodoOrbital.texto':
    'O tempo que um corpo leva para dar uma volta completa em torno de outro. O da Terra é um ano.',
  'glossario.periodoOrbital.formas': 'período orbital|períodos orbitais',
  'glossario.rotacaoSincrona.titulo': 'Rotação síncrona',
  'glossario.rotacaoSincrona.texto':
    'Quando um corpo gira no mesmo tempo em que dá a volta, e por isso mostra sempre a mesma face, como a Lua para a Terra.',
  'glossario.rotacaoSincrona.formas': 'rotação síncrona|rotação sincronizada',
  'glossario.ressonancia.titulo': 'Ressonância orbital',
  'glossario.ressonancia.texto':
    'Quando dois corpos dão voltas em tempos que combinam (duas voltas de um para cada volta do outro, por exemplo) e os puxões entre eles se repetem sempre no mesmo lugar.',
  'glossario.ressonancia.formas':
    'ressonância orbital|ressonâncias orbitais|ressonância|ressonâncias',
  'glossario.limiteDeRoche.titulo': 'Limite de Roche',
  'glossario.limiteDeRoche.texto':
    'A distância mínima a que uma lua pode chegar do planeta sem ser despedaçada pela gravidade dele. Dentro dele costumam ficar os anéis.',
  'glossario.limiteDeRoche.formas': 'limite de Roche',
  'glossario.retrogrado.titulo': 'Movimento retrógrado',
  'glossario.retrogrado.texto':
    'Que gira ou orbita no sentido contrário ao da maioria dos corpos do sistema.',
  'glossario.retrogrado.formas': 'retrógrado|retrógrada|retrógrados|retrógradas',
  'glossario.velocidadeDeEscape.titulo': 'Velocidade de escape',
  'glossario.velocidadeDeEscape.texto':
    'A velocidade mínima para sair de um corpo sem cair de volta. Na Terra, cerca de 11 km por segundo.',
  'glossario.velocidadeDeEscape.formas': 'velocidade de escape',
  'glossario.magnetosfera.titulo': 'Magnetosfera',
  'glossario.magnetosfera.texto':
    'A bolha em volta de um planeta onde o campo magnético dele manda, desviando as partículas do vento solar.',
  'glossario.magnetosfera.formas': 'magnetosfera|magnetosferas',
  'glossario.criovulcanismo.titulo': 'Criovulcanismo',
  'glossario.criovulcanismo.texto':
    'Vulcanismo de gelo: em vez de lava, o corpo expele água, amônia ou metano, que congelam ao sair.',
  'glossario.criovulcanismo.formas': 'criovulcanismo|criovulcão|criovulcões',
  'glossario.regolito.titulo': 'Regolito',
  'glossario.regolito.texto':
    'A camada solta de pó e pedras quebradas que cobre a superfície de luas e asteroides, feita por bilhões de anos de impactos.',
  'glossario.regolito.formas': 'regolito',
  'glossario.ejecta.titulo': 'Ejecta',
  'glossario.ejecta.texto':
    'O material arremessado para fora quando um impacto abre uma cratera.',
  'glossario.ejecta.formas': 'ejecta',
  'glossario.planetaAnao.titulo': 'Planeta anão',
  'glossario.planetaAnao.texto':
    'Um corpo que orbita o Sol e é redondo pela própria gravidade, mas não limpou a vizinhança da sua órbita. Plutão e Ceres são exemplos.',
  'glossario.planetaAnao.formas': 'planeta anão|planetas anões',
  'glossario.cinturaoDeKuiper.titulo': 'Cinturão de Kuiper',
  'glossario.cinturaoDeKuiper.texto':
    'Um anel de corpos gelados além de Netuno, de onde vêm muitos cometas. Plutão mora lá.',
  'glossario.cinturaoDeKuiper.formas': 'cinturão de Kuiper',
  'glossario.cinturaoDeAsteroides.titulo': 'Cinturão de asteroides',
  'glossario.cinturaoDeAsteroides.texto':
    'A faixa entre Marte e Júpiter onde orbita a maior parte dos asteroides.',
  'glossario.cinturaoDeAsteroides.formas': 'cinturão de asteroides|cinturão principal',
  'glossario.transnetuniano.titulo': 'Objeto transnetuniano',
  'glossario.transnetuniano.texto': 'Qualquer corpo que orbita o Sol mais longe que Netuno.',
  'glossario.transnetuniano.formas':
    'objeto transnetuniano|objetos transnetunianos|transnetuniano|transnetunianos',
  'glossario.centauro.titulo': 'Centauro',
  'glossario.centauro.texto':
    'Um corpo pequeno e gelado que orbita entre Júpiter e Netuno, meio asteroide, meio cometa.',
  'glossario.centauro.formas': 'centauro|centauros',
  'glossario.osculante.titulo': 'Órbita osculante',
  'glossario.osculante.texto':
    'A elipse que o corpo seguiria se, neste instante, só o Sol o puxasse. Como os planetas também puxam, ela vale para uma data e muda aos poucos.',
  'glossario.osculante.formas': 'osculante|osculantes',
  'glossario.efemeride.titulo': 'Efeméride',
  'glossario.efemeride.texto':
    'Uma tabela calculada que diz onde um astro está em cada instante. É com ela que se aponta um telescópio ou uma sonda.',
  'glossario.efemeride.formas': 'efeméride|efemérides',
  'glossario.extincao.titulo': 'Extinção',
  'glossario.extincao.texto':
    'O quanto a poeira no caminho apaga e avermelha a luz de uma estrela antes de ela chegar até nós.',
  'glossario.extincao.formas': 'extinção',
  'glossario.poeiraInterestelar.titulo': 'Poeira interestelar',
  'glossario.poeiraInterestelar.texto':
    'Grãos minúsculos espalhados entre as estrelas. Juntos, formam as faixas escuras que escondem parte da Via Láctea.',
  'glossario.poeiraInterestelar.formas': 'poeira interestelar',
  'glossario.diaSideral.titulo': 'Dia sideral',
  'glossario.diaSideral.texto':
    'O tempo de uma volta completa do corpo em torno de si mesmo, medido pelas estrelas e não pelo Sol.',
  'glossario.diaSideral.formas': 'dia sideral|dias siderais',
  'glossario.elongacao.titulo': 'Elongação',
  'glossario.elongacao.texto':
    'O ângulo, visto daqui, entre o corpo e o Sol no céu. Quanto maior, mais longe do clarão do Sol ele aparece.',
  'glossario.elongacao.formas': 'elongação',
  'glossario.achatamento.titulo': 'Achatamento',
  'glossario.achatamento.texto':
    'O quanto um corpo é amassado nos polos por causa da rotação. 0 é uma esfera perfeita.',
  'glossario.achatamento.formas': 'achatamento',
  'glossario.desvioParaOVermelho.titulo': 'Desvio para o vermelho (redshift)',
  'glossario.desvioParaOVermelho.texto':
    'O esticamento da luz, que fica mais vermelha, quando a fonte se afasta ou quando a luz sai de uma gravidade muito forte.',
  'glossario.desvioParaOVermelho.formas': 'desvio para o vermelho',
  'glossario.zonaHabitavel.titulo': 'Zona habitável',
  'glossario.zonaHabitavel.texto':
    'A faixa de distâncias em volta de uma estrela onde um planeta poderia ter água líquida na superfície.',
  'glossario.zonaHabitavel.formas': 'zona habitável',
  'glossario.temperaturaDeEquilibrio.titulo': 'Temperatura de equilíbrio',
  'glossario.temperaturaDeEquilibrio.texto':
    'A temperatura que o planeta teria só pelo balanço entre a luz que recebe da estrela e o calor que devolve, sem contar o efeito da atmosfera.',
  'glossario.temperaturaDeEquilibrio.formas': 'temperatura de equilíbrio',
  'glossario.granulacao.titulo': 'Granulação',
  'glossario.granulacao.texto':
    'O padrão de grãos na superfície do Sol: topos de bolhas de gás quente que sobem, esfriam e afundam, cada uma do tamanho de um país.',
  'glossario.granulacao.formas': 'granulação',
  'glossario.kelvin.titulo': 'Kelvin (K)',
  'glossario.kelvin.texto':
    'Escala de temperatura que começa no zero absoluto. Para converter: graus Celsius = kelvin − 273.',
  'glossario.kelvin.formas': 'kelvin',
  'glossario.sagitarioA.titulo': 'Sagitário A*',
  'glossario.sagitarioA.texto':
    'O buraco negro gigante no centro da Via Láctea, com cerca de 4 milhões de vezes a massa do Sol.',
  'glossario.sagitarioA.formas': 'Sagitário A*',
  'glossario.epoca.titulo': 'Época (epoch)',
  'glossario.epoca.texto':
    'A data de referência para a qual os números de uma órbita valem. Longe dela, a posição calculada vai perdendo precisão.',
  'glossario.epoca.formas': 'época|épocas',
} as const;
