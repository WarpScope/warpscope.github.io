# Pendências — o que está quebrado e o que falta

Lista viva do que está aberto, nas palavras do dono. Leia só a seção O BASTÃO e o item da vez; o resto, por `grep`.
Item resolvido sai da lista e vira commit; a história de cada número fica no git (`git log --all --grep="(NNN)"`).
Número é identidade, não posição: item novo entra no fim da sua seção. **Próximo número livre: 234.**

## O BASTÃO — a fila e o estado estão no `PLAN.md`

**No ar:** `450bdd3b`, publicado e conferido em 30/12 (PR 19). O estado de cada frente está no `PLAN.md`; publicado é
quando o deploy termina e o site público é conferido. O bastão de antes está em `git show 262b859f:docs/PENDENCIAS.md`.

**Lista enxugada em 31/12, com o "concordo" dele:** saíram os itens já resolvidos e os lembretes que ninguém consulta
(12, 13, 24, 25, 38, 45, 116, 118, 132, 151, 210, 218, 219 e 221); o texto antigo está em `git show dde9e342:docs/PENDENCIAS.md`.

**Dito por ele ao Codex em 17–18/12:** "Não tenho nenhum apego aos filmes atuais". "um filme que fosse quase um resumo
de um documentário do Carl Sagan". "a gente pode ter quantos filmes a gente quiser… Mas você decide. Eu quero que você
tenha liberdade artística total". "esses filmes estão muito mal feitinhos… esses roteiros também são muito fracos".
"A câmera se mexe, mas como se o plasma estivesse travado". "cria um ramo… Depois a gente avalia o trabalho pronto. Eu
quero ver o app". "Logo que a gente chega em Saturno… Eu não tô vendo Saturno". "depois de Orion… 'próxima ainda
brilhará quando o sol se apagar'… Ficou solto"; a estrela aparece primeiro como "um spritezinho… flickering, até
desenhar a estrela".

**Dito por ele ao Claude em 18/12, à tarde:** "eu estava concordando com a direção que o codex estava dando, tá? De
reescrever os filmes, e eu dei total liberdade para ele". Sobre as fotos de antes e depois que recebeu: "Parece que você
está simplesmente voltando para o que o filme era antes".

**Dito por ele em 16/12, no encerramento da rodada:** "Confirmo explicitamente minha aprovação para manter a C5 integrada
no código, condicionando sua publicação à minha avaliação final no aparelho real." "A publicação continua dependendo da
minha autorização expressa, após a avaliação final." "Exclusões definitivas de branches, arquivos de origem incerta ou
dados dependem da minha aprovação no momento adequado." "Concordo em deixar os travamentos dos filmes para a primeira
etapa técnica da próxima rodada." "Concordo em preservar Tritão, o piloto da tabela de controles e o trabalho do Traycer."
"Não precisamos de dois coordenadores trabalhando em paralelo." "O arquivo src/__tmp_ids.test.ts continua fora desta
entrega. Não incluir, apagar ou modificar esse arquivo."

**Dito por ele em 17/12:** "Concluí a avaliação no aparelho real e aprovo a versão candidata para integração na main
local." Depois autorizou, publicou e declarou "a publicação aprovada e concluída".

**Próxima frente, nas palavras dele (16/12):** "uma reformulação cinematográfica profunda dos três filmes do WarpScope";
"A primeira etapa técnica prevista será investigar o desempenho na abertura e nos primeiros segundos dos filmes, antes
de avaliar novas tomadas." Também ficam registrados por ele: pico de memória gráfica; prioridade do catálogo jovem em
redes lentas; nitidez progressiva das nuvens; bordas ocasionais dos ladrilhos; regravação do vídeo da Terra.

**Diretriz dele (01/12), que continua valendo:** "Eu não tenho apego a 'visuais aprovados' como se fossem intocáveis.
[...] Eu quero que o visual evolua sempre que ficar mais bonito, mais claro ou com melhor iluminação e observabilidade
para a proposta do app — mantendo o nosso rigor científico. [...] O que não queremos é regressão acidental silenciosa."
Simplificar o código e os portões de teste "para errarmos menos nas próximas rodadas é objetivo real do projeto, não
'perfumaria'". E, em 11–12/12: testes não são dele; menos teste, e a coordenação decide e poda.

**Falta dele, de rodadas anteriores:** ver no iPhone (nunca testado desde 01/12: Safari, a Terra de perto, os filmes).

**Do bastão antigo continuam abertos (texto inteiro em `git show 262b859f:docs/PENDENCIAS.md`, linhas 86–97):** as quatro
perguntas dele de 02/12 que esperam a palavra dele (anel verde da zona habitável fora de 2.600–7.200 K; rotação das
estrelas pelo relógio; botão de alta atividade do Sol; nuvem sombreando nuvem); o freio do pouso nos "Aproximar", que
pede o olho dele; e a lista "medido e não consertado" de 02/12 (paradas ao sair do sistema solar, ao abrir a busca, ao
aproximar do Sol; Peacock sem rótulo no celular em inglês). Decidir com ele: tirar do `AGENTS.md` a armadilha do Chrome.

## ALTA — o dono vê e incomoda

**150. Hígia entra na esfera com um GRÁFICO como textura** (censo de
03/09).
- **Aberto:** a forma irregular do DAMIT (CC BY, já anotada no ASSETS)
  segue pendente, com o pipeline de malha.

**148. As luas de Urano e Tritão com o hemisfério nunca visto
reconstruído** (decisão dele, 03/09: *"eu quero"*; *"não quero montagem,
use a que gerei"*; *"faça o uso do computador e acesse meu ChatGPT"*).
- **Aberto:** espera a palavra dele sobre o visual dos mapas gerados por IA.

**147. "Precisamos revisar as luas de Urano... algo estranho está
acontecendo."** (Palavras dele, 03/09.)
- **Aberto:** espera a palavra dele. As luas saem cinzas e lisas no lado
  nunca fotografado; se quiser relevo/crateras inventadas ali (o que o
  SpaceEngine faz), é obra nova e decisão dele.

**145. Controles para sentir custo e qualidade ao vivo.** Palavras dele, 03/09: *"Porque não deixamos isso como um
toggle então... se a pessoa quiser ela desliga isso"*. Antisserrilhado, escala, partículas e galáxia já têm controle.
**Falta, e é decisão dele:** controle do grão, e o modo automático já valer na primeira visita.

**144. "O app está um pouco pesado nessa máquina."** (Palavras dele,
03/09, ao trazer o relatório de desempenho de outra IA.)
- **Aberto, esperando a palavra dele:** (2) MSAA só nas fases com linha de
  órbita (o filme não tem); (4) o orçamento de pixels e o menu de gráficos.
  O MSAA da própria cena ainda custa ~26 ms em 1200×900 Retina.

**114. Mais luas e objetos do Sistema Solar.** Palavras dele, 30/08: *"nao quero as naves mas quero todas as luas e
outros objetos interessantes"*; e 31/08: *"sempre focando em relevância e em objetos que tenhamos assets para utilizar...
deixar isso para uma etapa mais para frente"*. Já há muitas luas, planetas-anões, asteroides, cometas e sondas. **Falta:**
escolher os próximos por esse critério; o mapa técnico está em `scratchpad/estudos/nasa-eyes-solar-system/mineracao/`.

**52. A conferência do dono no app com o padrão novo da luz.**
A queixa que abriu a rodada da luz era do app com o desenho velho; o
pacote inteiro (compressão na emissão, ombro no bloom, filtro solar
declarado, repartição + clarão de asas) espera a conferência DELE no
app. O pouso de 17/08 aceitou a SOLTURA da estrela — este item é o
pacote da luz por inteiro. *(Veio do bloco da onda da luz, enxuto pelo
item 51.)*

**230. Os assets fracos do Sistema Solar vão para a fila de melhoria.**
Palavras dele, 05/10: *"vamos incluir todos, ainda vamos melhorar esse
asset, se houver mais algum asset que precise ser melhorado também vamos
colocar isso no pipeline"*; em 06/10: *"Priorizar Europa e Jápeto"*.
- **Aberto, na fila:** Urano, Netuno, Ariel, Titã, Vênus e Tritão (próximo
  corpo; ele disse *"Sim, na fila"* a *"Você poderia avaliar se Tritão está
  no padrão bom mesmo?"*; ramo `tritao`, ele decide pela prancha).

## MÉDIA — afeta o produto, não salta aos olhos

**142. Imagem em ladrilhos nos outros corpos.** Palavras dele, 03/09: *"estou preocupado com a questão do manejo de
memória e essas texturas muito grandes"*; *"deixa o 142 na fila depois do 130."* Terra e Lua já têm. **Falta:** os outros.

**144. Relevo de Tritão.** Palavras dele, 03/09: *"se tiver mapa de alturas aplicamos o relevo assim, senao deixamos sem
o relevo."* Feito nos demais: o relevo inventado pela cor já vem desligado, e Fobos e Deimos usam a forma medida. **Falta,
e é decisão dele:** Tritão só tem alturas medidas em ~40 % do globo; meio globo com relevo ou nenhum.

**19. Titã continua com imagem fraca**, com emendas no mosaico da Cassini. Europa e Ceres já foram tratados, e a Ficha diz
a origem de cada imagem (`docs/reference/ASSETS.md`).

**36. (MEDIDO em 17/08 — o censo completo mora no commit da data.)
SEIS leis de poeira convivem, não quatro.** Às quatro contadas (a
tripla literal do catálogo, as cascas em 0,8 mag/kpc acromático, a
CCM89 das partículas com saturação `?chromsat=`, o forno das forjas —
CCM89 SEM saturação e desligado por padrão) somam-se as nuvens
observadas (CCM89 sem coluna, τ fixo 2,4) e a LUT da faixa (A_V→τ
cinza). Três espaços de conta e três curvas espectrais diferentes; o
catálogo e as partículas — as duas camadas que se tocam na tela —
avermelham DIFERENTE (~33% mais azul comido no catálogo para a mesma
coluna). O NORTE errava dois de quatro e foi corrigido no mesmo
commit: a λ^−2,6 do catálogo NÃO existe (executa-se `exp(−τ·[1.0,
1.65, 2.35])`, que nem se reduz a lei de potência) e o "1,5 mag/kpc no
bake" é âncora declarada pendente no próprio código (executa-se um
fator 2,39 normalizado). De carona: a extinção do catálogo entra DUAS vezes
(na cor e em metade do alpha) com degrau duro em 3 px. A UNIFICAÇÃO segue sendo a pauta 1 do NORTE — obra própria, que
muda pixel e volta com foto para o dono a cada mudança.

**211. Fatos do momento na Ficha.** Falta "o Sol visto de lá" e "a Lua hoje à noite"; a idade da luz existe só em lugares
e sondas. A casa é `FichaDoObjeto` + `lib/atlas/ficha.ts`.

**212. Wikipedia no painel, opt-out persistido.** Falta a 2ª prova:
IndexedDB, CORS no GitHub Pages e opt-out verificável (desligado ⇒ zero
requisições). Se falhar, a linha cai para Renasce.

**213. Orçamento de payload por tier.** Teto de efemérides/texturas e o
recorte da identidade no `sc1` (hoje só as 1.726 nomeadas; as 328k
esperam) — decisão do dono pendente; libera o dado, não a busca.

**214. Distância da chegada pelo tamanho na tela.** O piso já respeita o raio da estrela; o quadro da chegada ainda
depende só da distância ao Sol (`director/escada.ts`).

**226. Hipérion com a forma medida e os poços da pintura: as melhorias que
faltam, sem perder desempenho.** Palavras dele, 22/09: *"ficou muito bom, não
achou?"* e *"ok então, mas guarde essas melhorias no pipeline (quero fazê-las
sem perder performance)"*.
- **Aberto — dele:** (a) interruptor dos poços (segundo jogo de mapas, ~5 MB);
  (b) grão mais forte só para o Hipérion se de muito perto a pintura incomodar;
  (c) quanto a encosta clareia (0,35) e se as outras "flores" de raios saem.

**227. Todas as estrelas com a tecnologia do Sol.** Palavras dele, 23/09: *"transformar a mesma tecnologia do Sol para
gerar todos os tipos de estrela possíveis"*. As estrelas com nome já ganham corpo. **Falta:** as ~328 mil sem nome, que
não têm raio no catálogo; seria estimado e confessado.

**231. O motor dos filmes mostra o tempo correndo e acende as linhas de
órbita, com propósito.** Palavras dele, 07/10, vendo o filme solar novo
(um planeta que some no fim de um ato): *"seria melhor que houvesse uma
transição entre essa época e a outra, de forma que o movimento do astro
fosse mais suave para ele não desaparecer simplesmente... o tempo vá
acelerar ou vá retroceder, de forma gradual, começando do ponto A chegando
no ponto B"*; e sobre as órbitas: *"as linhas de órbita seriam um recurso
que o motor de filmes poderia usar de acordo com sua necessidade... fazer
aparecer suavemente para demonstrar uma órbita, entender que a Lua está
capturada pela Terra... Sem exagero. Indo e voltando, suavemente. De acordo
com a necessidade."* Hoje o filme solar troca de relógio quatro vezes em
rampas fora do quadro (e um degrau no corte do epílogo), e as linhas estão
fora do filme desde a decisão 3 do item 77 (25/08) — que esta palavra
substitui: a linha volta ao filme quando o roteiro pede. O sumiço que ele
viu é provavelmente o salto de Netuno a Plutão (velocidade, não relógio),
em conserto noutra conversa. Combinado: um teste em Júpiter (tempo correndo
com relógio na tela e as órbitas das luas acendendo e apagando), em vídeo
ao lado do filme de hoje.
---

## BAIXA — dívida interna, ninguém vê

**131. Mais aglomerados e nebulosas na busca.** Palavras dele, 01/09: *"precisamos ver esses objetos com calma, acho que
hoje talvez eles não sejam desenhados corretamente, teríamos que curar isso."* Órion, Plêiades e Híades já estão.
**Falta:** Carina, Lagoa, Águia, Touro e afins; antes de cada um, curar o desenho.

**122. Nuvem de trás escurece luz da frente.** O campo de estrelas e as 16 estrelas principais já estão certos. **Falta:**
o clarão das estrelas fortes (`clarao.ts`) e a poeira local (`dust.ts`); nunca medido.

**22.** As 6 fotos reais do Sol nunca foram curadas — a bancada nunca as
baixou nem as pôs diante do olho dele. *(A outra metade do item — "35
imagens de referência citadas que não existem" — morreu em 01/09 na
verificação: o `referencias-corpos/LEIA-ME.md` foi limpo em 12/08, dois
dias antes de o item nascer; hoje cita 8 e as 8 existem.)* Trabalho de
bancada com o olho dele, não conserto; conversa com o 23.

**23.** A granulação do Sol não é física (45 Mm contra 1 Mm reais) e muda
55% conforme a placa de vídeo.

**26.** O brilho das estrelas é relativo, não absoluto.

**28.** Dívidas internas de cor a re-dosar.

**90. Upscaling espacial como feature experimental (beta).** (Decisão do
dono em 24/08, em resposta ao levantamento de desempenho. **Fila futura,
prioridade BAIXA — atrás de tudo que está aberto.**) Palavras dele:
*"vamos colocar isso numa fila futura, baixa prioridade nesse momento, mas
definitivamente um ganho interessante para testar como feature
experimental (podemos colocar um flag de beta independente do modo para
ser acionado como um DLSS faz)"*.

**DLSS NÃO EXISTE NO NAVEGADOR, e isso é fato verificado, não pessimismo:**
ele está preso a hardware NVIDIA mais driver nativo, sem qualquer porta
para a web — e a máquina do dono é um **M1**, que nem NVIDIA tem. O
equivalente da Apple (**MetalFX**) é igualmente só nativo. Quem promete
"DLSS no browser" está vendendo outra coisa.

**O CAMINHO VIÁVEL É O FSR 1 da AMD:** shader **aberto (MIT)**, já
portado para three.js por terceiros. Ele é espacial (não usa vetores de
movimento nem histórico), então cabe num passe de pós: **renderizar a
~70–80% da resolução, ampliar com EASU e afiar com RCAS**. Ganho típico
esperado: **30–50% do tempo de GPU devolvido** — e isso importa porque o
app **é GPU-bound**: **36–42 fps** no M1 em `cinema`/`pixelRatio` 2,0 —
medido em **24/08 com `scripts/visual/gpu-profile.mjs`**, janela
1200×900 *(cifra que NÃO reproduz em 03/09 nem no código de 24/08: 33,4
no Atlas e 12,6 no filme, modo cru — item 144)*. (O mesmo instrumento, na vista das galileanas, deu 22,8 fps:
a faixa depende da vista, e quem citar o número tem de citar qual.)

**A RESSALVA, escrita antes de alguém se animar:** a nossa cena é o
**pior caso** para upscaling espacial — céu de estrelas sub-pixel e
linhas finas, que é exatamente o que EASU borra e RCAS depois exagera. A
fita de 1,25 px do item **83** ajuda (linha com corpo reamostra melhor
que fio de teia), mas não isenta. **Por isso o veredito não é a régua: é
FOTO A/B lado a lado mais fps medido, e o olho do dono.** Se o céu
"chapinhar", não entra — nem como beta.

**A FORMA, decidida por ele:** flag de **beta INDEPENDENTE do modo e do
tier**, acionável como se aciona um DLSS. Não é um quarto degrau de
qualidade. A casa do assunto é a dos tiers (`core/engine.ts`, e o `Auto`
que mede e sugere), porque é lá que já mora quem decide resolução — mas a
chave é própria, e nasce desligada.

**215. Passeios guiados e cinturões desenhados.** Sondas, créditos e cometas já existem.

**216. Beat "escala real" animado no filme, nunca toggle.** Falta do
repensar do roteiro do filme.

**217. Interruptor para os raios das estrelas.** O selo já os cita como efeito de instrumento; falta poder desligá-los.

**220. Onda 9 — arquivar o doador.** `atlas-orbital` vira read-only
quando cada linha da matriz de migração tiver destino cumprido ou virar
pendência nomeada (evidência por linha: estava viva no doador? o destino
tem o equivalente? o número foi medido ou estimado? o que atravessou foi
dado/oráculo ou runtime?).

**222. Encontros estelares como beats do filme** (sub-passo 7b) —
decisão do dono pendente; default: sem decisão, 7b não entra.

---

## O que o dono ainda vai contar

Em 2026-08-13 ele disse: *"muitas coisas estou vendo quebradas no visual
do app nesse momento"* — e essa lista nunca foi escrita. Quando ele
contar, o item entra aqui, com as palavras dele.

Primeira entrega, 2026-08-16: a sequência do afastamento com 10 fotos —
virou o **item 44**. A caixa segue aberta para o resto da lista.

2026-12-09, ideia para versões futuras (não para a página de apresentação): *"a gente pode, para próximas versões, a gente até criar narração, som, para aumentar a dramaticidade desses vídeos"* — narração e som nos filmes.
