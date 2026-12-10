# Pendências — o que está quebrado e o que falta

Lista viva do que está aberto, nas palavras do dono. Leia só a seção O BASTÃO e o item da vez; o resto, por `grep`.
Item resolvido sai da lista e vira commit; a história de cada número fica no git (`git log --all --grep="(NNN)"`).
Número é identidade, não posição: item novo entra no fim da sua seção. **Próximo número livre: 234.**

## O BASTÃO — onde a rodada parou (01/12) — UMA TAREFA POR CONVERSA; A FILA ESTÁ NO TOPO DO `PLAN.md`

**No ar:** `origin/main` = `e6fd6ec3`, em `https://warpscope.github.io/` (publicado em 10/12 às 14:44 UTC pelo dono: o inglês como
língua padrão da apresentação, português em `sobre/pt.html`; corrida verde, conferido no ar por foto e pelas entradas,
`capturas/landing-0812/v8-noar/`). Antes dele, `24c819dd` (10/12 às 14:23 UTC: a capa da apresentação diz o que o app é). Antes dele, `cbeb6e2b`
(10/12 às 05:03 UTC: o nome novo, WarpScope, no endereço novo; conferido no ar por foto e pelo percurso de entrada,
`capturas/renome-warpscope/no-ar-*`; o endereço antigo só encaminha). Antes dele, `eeb31853` (09/12 às 09:42 UTC, acabamentos da página de apresentação) e `fe3d4009` (09/12 às 04:50 UTC: a fresta do limbo noturno e a lente de
cinema a 45 % com a barra "Sujeira da lente"; conferido no ar por foto, `vol27-noar-*` — registro e o que ficou para ele ver
na primeira linha da fila do `PLAN.md`). Antes dele, `a66ff321` (09/12 às 02:11 UTC, no terminal dele: as 147 mudanças desde
`6518d519`, com a Terra de perto completa — relevo, nuvem fina, atmosfera completa e nuvens com volume ligadas na Cinema). A
corrida do GitHub passou inteira, incluídos os dois passos de pacote, que rodaram pela primeira vez. Conferido no ar por foto
(`capturas/terra-hero-0212/vol24-noar-*`): Terra de perto no Himalaia e no Rio, selo e ficha em PT e EN, padrões por
qualidade, Betelgeuse, o Sol e a abertura; o registro inteiro está no topo da fila do `PLAN.md`. Não conferidos no ar:
Safari, Firefox, os filmes e o iPhone — o iPhone ele vai testar (as duas opções nunca foram medidas num telefone). A cópia vai por
`git push origin main:backup`; push no `main` publica o site.

**Da publicação de 09/12, para quem pegar o bastão:** o primeiro envio (`8d57a207`) parou no GitHub em `npm run build` por um
erro de tipos na lente e não publicou; o segundo (`fe3d4009`) saiu. A checagem de tipos de verdade é `npm run typecheck`;
`npx tsc --noEmit -p .` não olha arquivo nenhum neste projeto. Decidido por ele: a lente fica a 45 % também nos dois filmes ("Fica a 45%",
vendo o anel de cor grande no quadro do filme solar, `vol27-noar-filme-solar.png`). Visto e não consertado, já era assim: na Alta o lado noturno da
Terra de perto fica marrom-oliva com as nuvens acesas.

**Pronto para publicar, à espera da palavra dele (09/12):** a página de apresentação (`bdb0359a`: o endereço puro do site
cai em `sobre/`), os links do Atlas que guardam o lado e o ponto do anel (`13a0873a`, `?cam=` e `?anel=`) e o caminho de volta
do app (`c2415c63`: o nome no canto do Atlas e "Sobre o projeto" nos Ajustes) estão no `main` local e no backup, com
`npm run done` verde. Ele chegou a dizer "Vamos publicar", mas a segunda revisão do Gemini que colou depois pedia parar antes;
publicar é `git push origin main` no terminal dele. Da revisão ficou de fora: refazer a foto S22 com as fontes abertas na ficha
e dar link a ela (o app não tem endereço que abra a ficha).

**Diretriz dele (01/12), nas palavras dele:** "Eu não tenho apego a 'visuais aprovados' como se fossem intocáveis.
[...] Eu quero que o visual evolua sempre que ficar mais bonito, mais claro ou com melhor iluminação e observabilidade
para a proposta do app — mantendo o nosso rigor científico. É exatamente para isso que criamos o Selo de Honestidade.
[...] O que não queremos é regressão acidental silenciosa; melhoria visual ou limpeza estrutural que mude pixel para
melhor (ou que peça apenas olhar uma foto nova e aprovar) é bem-vinda." E: "Eu pedi a auditoria porque quero melhorar
o app E o ambiente de desenvolvimento por IA — não engavetar tudo em 'Não fazer agora'." Simplificar o código e os
portões de teste "para errarmos menos nas próximas rodadas é objetivo real do projeto, não 'perfumaria'".

**Auditoria do Gemini de 01/12:** conferida por leitura e virada em fila na primeira seção do `PLAN.md`, em três fases:
1 defeitos e vitórias rápidas (começa pela ficha de sonda, cometa e exoplaneta, com o 67P); 2 portões e ambiente de
testes; 3 simplificações estruturais em fatias (`AlvoEmFoco` e a tabela única dos controles). Separado, só o que pede
o aparelho dele ou decisão de produto. Cada tarefa é uma conversa curta que ele abre. A primeira triagem (01/12) tinha
engavetado a fase 3 e parte da 2 como "sem dor medida"; ele corrigiu no mesmo dia.

**Decidido por ele em 01/12 ("Sim, registre", sobre as cinco recomendações):** juntar o ramo `r4-revisao` antes de
tudo (não é retomar a rodada 4; o ramo não se apaga sem a palavra dele); tirar as imagens duplicadas da publicação só
depois de o conserto do Safari ser visto no iPhone dele; o teto do `censo` fica em 37,5 min e ele corta com uma tabela
na mão; separar os testes com o `done` rodando tudo; a regra da abertura não muda. Falta dele: uma sessão no iPhone
depois do 1.2.

**Mudança de rotina pedida por ele em 01/12:** "eu não quero ter que ficar toda hora mandando prompt, eu não quero
que o trabalho pare, eu vou estar longe do computador"; e, sobre abrir coordenador novo: "tenho medo de um coordenador
Fable não estar vendo tudo [...] será que não rola a gente fazer daqui mesmo, você me passa uma prompt de compactação
e continuamos daqui?". Combinado: a conversa principal coordena, compactada entre as ondas; o desenho está na linha
"Como a fila anda", no topo do `PLAN.md`. **Partida dada por ele em 01/12:** "Pode começar a onda 1 daqui. Autorizo mudar a regra escrita para a coordenação
ficar nesta conversa, e autorizo juntar ao principal do computador o que passar nos testes. Siga para a onda 2 sem
me esperar. Pare se a cota semanal passar de 75%. Não publique e não apague nada."; e depois: "sempre coordenando
uma sessão mais eficaz e apropriada quando possível, com o nível certo de esforço e modelo". Primeira onda: item 0
(juntar o `r4-revisao`), 1.1 (a ficha, com o 67P) e 1.2 (Safari). **Onda 1 fechada em 01/12, no principal do
computador, NÃO publicada** (`1ea6e267`, `ec0ca59a`, `c67072b5`; `done` verde com 4.355 testes; fotos em
`capturas/fila-0112/`; cota semanal em 50 % depois dela). Falta dele: olhar no iPhone, depois de publicar, com
`?fps=1` no fim do endereço. **Onda 2 fechada em 01/12, local, NÃO publicada** (`60d5ec0e` Selo e Partículas, `a529a80c` faxina, `25df66f5`
`test:tocados`; `done` verde, 193 arquivos de teste). **Onda 3 fechada em 01/12, local, NÃO publicada** (`10ff4ca6` congelamento Cinema → Alta: 6,1 s → 0,3 s;
`b1786f54` lint em todo o código; `ac70eec2` censo; `done` verde). Para ele ler: a tabela dos juízes em
`capturas/fila-0112/2.3-tabela-dos-juizes.md`. **Fase 2 fechada em 01/12, local, NÃO publicada** (`1b742c68` `test:app` e
`test:dados`; `c54af13d` `chrome.mjs` sem erro na importação e sem foto da capa; `done` verde, 194 arquivos de teste).
Para ele decidir: tirar do `AGENTS.md` a armadilha do Chrome, que deixou de existir.
**Fase 3: o desenho está escrito no `PLAN.md`** ("Desenho da fase 3": o contrato do `AlvoEmFoco`, a forma da tabela dos
controles, as fatias). Ordem: os dois pilotos primeiro, uma sessão por vez — 3.1a (inventário do foco, só leitura),
3.1b (cometa de ponta a ponta), 3.2a ("Partículas" na tabela); o resto se decide com os números deles.
Feitas em 01/12, locais: 3.1a (inventário, que corrigiu o desenho), 3.1b1 (`991ca1d8`, o encanamento: a escada publica o alvo)
e 3.1b2 (`ec33814c`, o cometa achado pelo alvo; a lista da busca ainda mostra "Halley", decisão que ficou para o fecho).
O piloto 3.2a ("Partículas" na tabela) foi feito e NÃO juntado: ramo `piloto-3.2a-tabela-controles`, motivo e números no item 3.2 do `PLAN.md`.
Feita também a 3.1c (`1b996258`, sonda e exoplaneta pelo alvo, por ajudante).
Feita também a 3.1e (`6ef4616f`, lugar pelo alvo, por ajudante; `sagittarius-a` e `sgr-a` ficam os dois, cada um no seu papel).
Feitas também: 3.1f (corpo: não precisou de código), 3.1g (`8afd76e3`, estrela pelo alvo) e 3.1h1 (`6f7ae5f1`, o nome viaja no estado da escada; o aviso à parte e o estado `foco` do app saíram).
Feita a 3.1h2 (`1c255210`, o rótulo do Sgr A✱ olha o id do lugar; `a5073870`, a lista da busca mostra "1P/Halley", única mudança visível da frente). A frente 3.1 está FECHADA; o que ficou sem conferir está no fim do item 3.1 do `PLAN.md`.
**Relato do dono (01/12, noite), usando o servidor de desenvolvimento (5173) enquanto o juiz `a11y` rodava na mesma placa:** "quando eu clico em qualquer estrela e dou aproximar, acontece uma travada longa. Às vezes ele vai caminhando para a estrela muito lentamente, super travado. De repente destrava e fica rápido"; e a busca, no Atlas, "não está aparecendo nada" onde antes havia os cartões com fotos. BUSCA: no build de produção ela abre com os cartões (visto pela coordenação e por ele); a leitura descartou corrida de carregamento (a lista de corpos é de constantes, `escada.ts:2014-2039`); a causa do painel vazio no dev NÃO foi achada. TRAVADA: medida com a placa livre (Chrome sem tela, 60 quadros/s parado), build local e site no ar (`7bdafcca`) iguais número a número — a travada LONGA não se repetiu, mas há três paradas de ~0,5–0,7 s, todas anteriores aos 49 commits: (1) ~0,7 s no meio da 1ª viagem a cada estrela, some ao voltar à mesma (montagem do programa de GPU do corpo: `getProgramInfoLog` dentro do render); (2) ~0,6 s depois de TODA chegada, inclusive repetida (`seguirCamadaWebgpu` → `motor.acrescentarPacote`, a camada de partículas remontada); (3) ~0,5 s no começo da 1ª viagem da página, origem não achada. O corpo da estrela aparece de salto, não por aproximação. VISTO JUNTO, igual no ar: em inglês o rótulo e o anel de Urano somem do Atlas (`?atlas=1&jd=EPOCA`); em português aparecem. A faixa preta no topo da abertura é o letterbox da fase `intro` (`fases.ts:226`), igual no ar. Fotos em `capturas/fila-0112/` (`pub-*`, `trav-*`, `urano-*`, `noar-*`, `sgr-*`). Nada disso foi consertado: são frentes novas e pedem a palavra dele.
**Frente aberta pelo dono em 02/12 ("O que eu achei e não consertei — vamos resolver por favor"), FECHADA no mesmo dia: oito commits de tarefa, `npm run done` verde (196 arquivos, 4406 testes), tudo em `origin/backup`, NADA publicado.**
- FEITO: nome do cometa na cena (`10a39eca`); Urano e estilo do Sol em inglês (`78ce08a8`); corpo da estrela montado em segundo plano (`51e3243c`; maior quadro da viagem 583–950 → 17 ms); conta de brilho por vértice das achatadas (`a0d95d50`; escolha de Altair/Achernar 350 → 33 ms); POUSO da câmera nos "Aproximar" de estrela e do Sol (`8d59fb97`; faixa do filtro de 3 para 16–22 quadros, viagem ~1,2 → 1,9–2,2 s); galáxia principal empacotada no trabalhador (`c15baa7e`; quadro de 700–750 → 117–167 ms); e, da auditoria do Gemini de 02/12 conferida no código: tabelas da integral de Planck + cache por estrela (`32e6b0f6`) e planejamento do LOD da galáxia com a geometria uma vez por quadro (`88453383`; 4,0 → 0,8 ms por quadro em Altair). Memo, galáxia, Planck e LOD têm prova de saída idêntica bit a bit.
- PEDE O OLHO DO DONO (não é defeito medido): o freio do pouso corta a velocidade pela metade em 3 quadros na emenda (disco a 1/40 da altura); se ler como freada, levar a emenda mais cedo (`FRACAO_DA_EMENDA` em `atlasRig.ts`). A viagem ficou ~1 s mais longa de propósito.
- RECUSADO da auditoria do Gemini, com motivo: (a) colapsar as 1.057 temperaturas das achatadas em 65 anéis — depois das tabelas custa ~5 ms uma vez por estrela e mudaria o último bit; (b) trocar `semDesenhar` (`stellarBody.ts`) por opção explícita em `createActivity`/`createChromo` — mexe em dois arquivos do motor doado sem ganho visível, e o remendo atual cobre também os desenhos indiretos. As duas propostas estruturais dele estão no `PLAN.md` (seções Estrelas e Galáxia de partículas), marcadas NÃO conferidas.
- MEDIDO E NÃO CONSERTADO (cada um pede decisão): `MotorDaGalaxia.criar` (233 ms) + espera do `requestDevice` (~0,5 s) a cada saída do sistema solar; o quadro de 117–167 ms na entrada da camada (sonda da ponte 55 ms + dois envios à placa no mesmo tique; segurar um quadro cada baixaria a ~55 ms); `prepararPiramide` da nebulosa, 350–580 ms uns 0,5 s depois de escolher Fomalhaut; "Aproximar do Sol" (duplo clique no rótulo) com dois quadros de 483 ms (aos 0,42 s) e 233 ms (aos 1,32 s) em produção — SEM medida de antes e sem causa provada (candidatas: `prepararPiramide` da nebulosa para o primeiro, montagem do corpo do Sol para o segundo); o de 233 ms cai perto da emenda do pouso e, como a rampa anda pelo tempo, pode virar um pulo de distância dentro da faixa do filtro: o pouso do Sol só foi medido liso no servidor de dev (16 quadros na faixa), NÃO em produção — para saber se já existia, apontar a mesma régua para o site no ar (`7bdafcca`); abrir a busca 117–283 ms; primeira viagem da página monta 5 programas da lente (150 ms); em Altair a bisseção do LOD chega ao piso e ainda pede 2,36 M de instâncias, acima do teto; `repartir` (`estrela.ts:606`) ainda faz uma integral de Planck por quadro (agora ~4× mais leve); a camada WebGPU entrou entre 6,1 e 8,7 s conforme a rodada (não isolado; a carga da página variou junto, 16,2–19 s); Peacock sem rótulo no celular em inglês.
- NÃO CONFERIDO: a "travada longa" do relato dele é explicada só por dedução (empacotamento de 0,7 s que vira 3 s com CPU 4× mais lenta), nunca reproduzida; nada desta frente foi visto em Safari/iPhone nem no ar; pouso, pranchas e modo foto foram medidos no servidor de dev (produção não expõe `__director`), as paradas no build de produção.
- Réguas e provas da rodada: `capturas/fila-0212/` (fora do git): `regua-aproximar-v3.mjs`, `regua-pouso.mjs`, `regua-carga.mjs`, `regua-lod.mjs`, `foto-chegada.mjs`, pranchas `pouso-prancha*-Fomalhaut.png`. A `regua-aproximar-v3` erra a DURAÇÃO da viagem com pouso (dá a câmera por parada cedo demais nas estrelas pequenas); a duração certa vem da `regua-pouso`.
**Perguntas do dono depois de olhar o app (02/12, tarde): quatro levantamentos, três pranchas, NADA construído além de um comentário (`a5e623b1`). Cada item abaixo espera a palavra dele.**
- ANEL VERDE (zona habitável): os coeficientes de Kopparapu 2014 foram lidos no artigo e batem (`a5e623b1`). Ele disse "ok" a desenhar o anel de outro jeito quando a estrela está fora de 2.600–7.200 K (Fomalhaut, 8.590 K): falta a foto e fazer.
- ROTAÇÃO DAS ESTRELAS PELO RELÓGIO: ele concordou, mas sem saber de um fato achado depois — hoje o Sol do Atlas gira em taxa ARTÍSTICA (`SOL_ROT_SPEED`, uma volta a cada ~150 s de tela); pela data, em tempo real ele parece parado e só gira com o relógio acelerado. Os planetas giram pela data sem regra para velocidade alta. Perguntar com esse fato antes de fazer.
- ZOOM DO SOL: A LUNETA ESTÁ CONSTRUÍDA (`a5120685`, 02/12 à noite, ele escolheu "Luneta do zoom"), não publicada. No piso de 2 raios do Sol e das estrelas com corpo a roda fecha a lente de 58° a 28° em 7 estalos, câmera parada; planeta, centro galáctico e buraco negro não têm. Provado pela roda de verdade no app, qualidade cinema, HUD ligado (`capturas/sol-de-perto-0212/prancha-3-luneta.png` e os `luneta-*.json`): centro do Sol 0 px de desvio, nenhum pixel estourado no Sol, em Rigil Kentaurus e em Sirius, Terra e centro galáctico em 58° até a parede. ELE APROVOU em 02/12, depois de ver a prancha 3: "luneta ficou otima, vamos juntar" — o batente fica em 28°. Ela já está na `main` local e no backup; PUBLICAR segue sendo comando dele no terminal dele. O que ele viu: no fim da luneta o Sol é só "pelo" (fibrilas), mole, sem a fervura em células — é outro desenho, e a 32° e a 28° sai igual. VISTO E NÃO INVESTIGADO: em Rigil Kentaurus a 28° uma faixa branca granulada (sal e pimenta) ao lado da mancha e os laços em lajotas; não se sabe se a 58° já existe. DECLARADO: o Esc devolve lente e distância num quadro só; a luneta não vai para o link; a estrela S de perto e a estrela escolhida sem corpo não têm luneta. Sair do Atlas (voo livre) devolve os 58° na hora (conserto do mesmo dia: a lente fechada vazava para o voo). SÓ POR TESTE, NÃO VISTO NO APP: descer a roda a partir da vista do sistema inteiro, a anfitriã de exoplanetas, reclicar a mesma estrela no fim da luneta, roda durante a rampa, a saída para o voo livre. A prancha 1 (lente "nenhuma", sem HUD) mostrava fibrilas nítidas; no app de verdade (cinema, lente padrão) saem moles, causa não testada — o batente (28°, 33° ou ~40°, onde a mancha e os laços ainda cabem) é escolha dele pelo olho. Não visto em Safari nem iPhone (lá o gesto é a pinça, não conferida).
- "SÓ O SOL TEM ESSA CARA": não há nada exclusivo do Sol no motor. Prancha 2 (`prancha-2-estrelas.png`): Rigil Kentaurus, Tau Ceti e Ran saem com fervura, manchas e coroa; Sirius sai lisa e Fomalhaut quase (sem dínamo, física). Às gêmeas faltam a região brilhante grande e o laço grande do Sol (causa não investigada). Tau Ceti tem um risco escuro atravessando o disco (defeito, não investigado).
- ALTA ATIVIDADE: no filme é a dose (13% → 100% entre 5 e 29 s); no Atlas a dose é sempre 100% e o ciclo segue a data. Ele quer um botão para ver isso no Sol e em estrelas parecidas; proposta minha: atalhos "máximo/mínimo solar" pela data. Não decidido.
- NUVENS DA TERRA (`capturas/nuvens-0212/prancha-sombra-nuvens-v2.jpg`): a sombra no chão existe e bate com a geometria (9/16/34 km a 52°/33°/15,5° de Sol), mas escurece só 4–12% um chão que já é quase preto: o olho não vê. Leitura minha, não testada: falta nuvem sombreando nuvem (uma casca só). Ele quer volume e mapa melhor: proposta = terceiro modo de nuvem com marcha de raios na casca (estrutural, pede desenho); mapa NASA NEO 21600×21600 por hemisfério visto só em resumo de busca (conferir página e licença; mexe em `public/data`). A referência dele (vista da estação) não está neste PC. Visto de passagem: de perto com Sol baixo o verde da Amazônia vira azul-escuro em `profundidade`.

**Em seguida: NADA sem a palavra do dono.** A fila que ele autorizou em 01/12 (fases 1, 2 e 3 da auditoria) acabou; as outras seções do `PLAN.md` são frentes antigas, e abrir qualquer uma é trabalho novo. Os juízes da 3.1 rodaram em 01/12 à noite, com a palavra dele ("Sim, rode"), pela coordenação: `busca-smoke` tudo verde; `atlas-smoke` tudo verde (202 checagens, mais de 10 min); `a11y` passou 436 checagens e CAIU na parte 3 do celular (`a11y-celular.mjs:462`, "a folha sobe"): ela abre `atlas=1` de propósito sem `shot=1`, com o relógio andando, e `esperarAssentar` (`chrome.mjs:~567`) lança `PrazoSemPronto` aos 180 s porque, com o sinal do app presente, só o `pronto` vale e ele não acende com o relógio andando. Não é da frente do alvo: é do juiz desde a junção do `r4-revisao` (leitura, não medido contra o antes). CONSERTADO na mesma noite: as duas aberturas (partes 3 e 4) fixam a data do céu com `&jd=EPOCA`, como o `atlas-smoke` — o app diz de propósito que captura sem `jd`/`shot`/`t` nunca assenta (`director.ts:~3141`); a regra de espera não mudou. `a11y` rodado de novo até o fim: tudo verde, 609 checagens. SUSPEITOS do mesmo defeito, NÃO conferidos (abrem sem `shot`, `jd` nem `t`): `sonda-motion.mjs:98`, `filme-smoke.mjs:631`, `voo-smoke.mjs:322`. Também em 01/12: os três `.js` de `scripts/data/atlas` entraram no lint (`855a178b`, achado do Gemini). Falta, antes de publicar: olhar o app na versão de publicação (ninguém olhou o todo depois dos 49 commits). O dono disse "Pode seguir" em 01/12. O aplicativo só deixa abrir dez sessões
seguidas sem uma mensagem dele: quando recusar, propor num cartão e avisar. O estado de cada item
está no topo do `PLAN.md`. Medido em 01/12: o resumo automático em 300 mil está valendo nesta conversa.

**Ambiente de trabalho (23/11):** a medição mostrou que o gasto de cada passo é o tamanho da conversa, e que duas
conversas longas levaram 87 % dos tokens de 18 a 23/11. Por isso: uma tarefa por conversa, curta; coordenador que fica
aberto por dias, não. O diagnóstico e o plano estão fora do repositório, em
`C:\Users\fgfer\.claude\plans\plano-ambiente-agentes.md`; as respostas dele (23/11) estão na seção 8. Rodada de
execução é uma conversa que ele abre em Opus; cartão de sessão para coordenar, por padrão, não. Pilotos até 30/11:
resumo em 300 mil (`autoCompactWindow` em `.claude/settings.json`; falta ver se o aplicativo respeita) e ajudante que
para em 120 passos (`maxTurns` em `.claude/agents/worker.md`). Até 07/12: o `PLAN.md` só muda ao passar o bastão
(frase do `AGENTS.md`) e conserto com causa e receita escritas vai para Sonnet (shader, navegador, câmera e conferência
seguem em Opus). Fim do prazo: medir pela seção 6 do plano e manter ou desfazer. `ponytail` e "equipes de agentes"
saíram da configuração global (ele não lembra de ter ligado). Codex e Antigravity: praticamente só auditam.

**Como trabalhar (palavra dele, 22/11):** conferência proporcional à mudança. Mudança pequena = os testes do que foi
tocado e uma foto. Juiz, só o que olha exatamente aquilo. Fila inteira de juízes e revisor só antes de publicar um lote
grande, ou a pedido dele. Ele ficou bravo com uma rodada inteira gasta conferindo ferramenta: *"a gente não pode rodar
o escopo inteiro de testes o tempo todo"*.

**O que está aberto:** `PLAN.md`, um só, na raiz. A rodada 4 da auditoria foi parada por ele; as mudanças de ferramenta
dela ficaram no ramo `r4-revisao`, fora do principal. O próximo corpo da fila é Tritão (ramo `tritao`, *"Sim, na fila"*).

**Nunca visto nas últimas rodadas:** iPhone, Safari, Firefox, Android e os níveis baixos de qualidade.

**Arrumação de 22/11:** uma pasta só (este clone), sem cópias de trabalho. Ramos que valem: `main`, `backup`,
`r4-revisao`, `tritao`. `capturas/` guarda só relatórios, medidas e as páginas de decisão (fotos e vídeos de rodadas
encerradas saíram a pedido dele). Provas, `.cache` e estudos da máquina antiga não vieram: perguntar a ele antes de
concluir que algo se perdeu. A memória do assistente fica no PC, fora deste repositório.

## ALTA — o dono vê e incomoda

**151. Ilustrações por IA para os seis corpos sem foto de superfície**
(pedido dele, 03/09: *"fale os fatos conhecidos se não houver nenhuma
textura para fornecer, explique qual o objeto e suas características para
que o modelo crie o asset"*).
- **Aberto:** o ramo `superficie: 'procedural'` de `rochoso.ts` (dois
  shaders e o interruptor) ficou sem consumidor; remover na próxima passada
  em `rochoso.ts`, com o ajuste de `rochoso.test.ts` na lista do §19.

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

**145. "Porque não deixamos isso como um toggle então... se a pessoa
quiser ela desliga isso, mas como eu não tenho hoje o toggle não consigo
nem entender direito em tempo real qual é o impacto em performance e em
qualidade visual."** (Palavras dele, 03/09, sobre o MSAA do item 144.)
- **Aberto:** próximos controles candidatos (população da galáxia,
  grão) e o orçamento de pixels / Auto aplicando na 1ª visita — decisão
  dele.

**144. "O app está um pouco pesado nessa máquina."** (Palavras dele,
03/09, ao trazer o relatório de desempenho de outra IA.)
- **Aberto, esperando a palavra dele:** (2) MSAA só nas fases com linha de
  órbita (o filme não tem); (4) o orçamento de pixels e o menu de gráficos.
  O MSAA da própria cena ainda custa ~26 ms em 1200×900 Retina.

**114. O censo do sistema solar: todas as luas e os objetos interessantes.**
Pedido do dono em 30/08, palavras dele: *"quero expandir nosso projeto
para ter todos obejtos possiveis de luas e obejtos maiores tb. meteoros
etc. queria ter ao menos os 40 maiores obetos do sistma solar..."* e, na
sequência: *"nao quero as naves mas quero todas as luas e outros objetos
interessantes..."*. Hoje o app tem Sol, planetas e poucas luas. A meta:
**sem naves**; TODAS as luas (o Eyes cataloga 451) e os demais objetos
interessantes — planetas-anões (Plutão, Éris, Ceres...), asteroides e
cometas notáveis; o top-40 por tamanho é o piso, não o teto.
**REQUALIFICADO por ele em 31/08, na reavaliação de prioridades:**
*"estava mais preocupado em aumentar a oferta de objetos do sistema
solar, mas sempre focando em relevância e em objetos que tenhamos
assets para utilizar. Então talvez possamos deixar isso para uma etapa
mais para frente ainda... e focar em outros pontos que já estão na
fila há mais tempo."* — ou seja: o critério é RELEVÂNCIA + ASSETS
DISPONÍVEIS (não completude das 451), e a onda fica para DEPOIS das
estações decididas no item 115. O mapa técnico do mergulho 05 continua
válido quando a onda chegar. A mineração do NASA Eyes de 30/08
(`scratchpad/estudos/nasa-eyes-solar-system/mineracao/`) foi reapontada
para colher exatamente a engenharia disso: como o Eyes registra 724
objetos (catálogo de receitas `EntityUtils`, parentesco dependente do
tempo, política de existência por quadro do `SceneManager`, camadas
contextuais por proximidade) — o mergulho 05 traz o confronto. Obra a
desenhar depois do estudo: catálogo, órbitas e texturas dos 40, sem
quebrar a lei de um universo só.

**52. A conferência do dono no app com o padrão novo da luz.**
A queixa que abriu a rodada da luz era do app com o desenho velho; o
pacote inteiro (compressão na emissão, ombro no bloom, filtro solar
declarado, repartição + clarão de asas) espera a conferência DELE no
app. O pouso de 17/08 aceitou a SOLTURA da estrela — este item é o
pacote da luz por inteiro. *(Veio do bloco da onda da luz, enxuto pelo
item 51.)*

**210. Viagem solar.** Filme próprio de quatro minutos no mesmo motor
declarativo do filme galáctico. Conclui com Terra/Lua, Júpiter/Io,
Saturno/luas e o afastamento final, ciência e unidades revisadas, gate
visual e exibição completa aprovada pelo dono. *(Era a fila ativa do
plano do cinema, arquivado — `git show 923dc20:docs/PLANO-CINEMA.md`.)*

**230. Os assets fracos do Sistema Solar vão para a fila de melhoria.**
Palavras dele, 05/10: *"vamos incluir todos, ainda vamos melhorar esse
asset, se houver mais algum asset que precise ser melhorado também vamos
colocar isso no pipeline"*; em 06/10: *"Priorizar Europa e Jápeto"*.
- **Aberto, na fila:** Urano, Netuno, Ariel, Titã, Vênus e Tritão (próximo
  corpo; ele disse *"Sim, na fila"* a *"Você poderia avaliar se Tritão está
  no padrão bom mesmo?"*; ramo `tritao`, ele decide pela prancha).

## MÉDIA — afeta o produto, não salta aos olhos

**142. Texturas grandes e memória: trazer a técnica de tiles do NASA
Eyes?** Palavras dele, 03/09, ao aprovar a cor real de Ceres e o giro de
Vesta: *"estou preocupado com a questão do manejo de memória e essas
texturas muito grandes. Estamos usando a solução do NASA Eyes para o
manejo de memória de texturas grandes? não deveríamos talvez trazer essas
texturas do NASA Eyes of the Solar System."* Estado medido (item 115,
bloco A): a casa já traz do Eyes o que governa a memória — nível de textura
pela demanda de pixels (escada 1024/2048/4096/8192 por tier + gate de 48
px), só o corpo em foco residente, decodificação fora da thread e DESCARGA
com carência de 15 s (1.083 → 70 MiB residentes no passeio de oito corpos).
O que NÃO foi trazido é a **pirâmide de tiles** (`WMTSTile`/`CMTSTile` +
`TextureLOD` do Eyes): lá o globo nunca carrega um 8k inteiro, só os
ladrilhos em vista no nível pedido — é isso que permite close acima de 4k
sem custo de memória nem de download. Os ARQUIVOS do Eyes não se trazem:
vêm de servidores da NASA (não é dependência nossa) e são os mesmos mosaicos
USGS/NASA que já usamos. O custo hoje não é memória (limitada e medida), é
download por corpo em cinema (mapa 12 MB + normal 9 MB) e o disco do site
(316 MB; a mineração mediu pirâmide estática viável a ~31 MB/corpo no nível
2). Obra GRANDE (carregador de tiles + assamento + testes). **DECISÃO DELE
(03/09): "deixa o 142 na fila depois do 130."**

**144. Dezoito corpos ainda têm o relevo INVENTADO da cor — desfazer, com
relevo real onde houver mapa de altura.** Palavras dele, 03/09, ao encerrar:
*"acabo de perceber outros objetos que estao com o mesmo problema, triton
lua de netuno, parece ser um deles, quais outros? acho que temos que desfazer
isso, mas nao nessa sessao... se tiver mapa de alturas aplicamos o relevo
assim, senao deixamos sem o relevo."*
- **Aberto:** Fobos e Deimos (relevo real por FORMA/malha, PDS); Tritão
  (DEM real em ~40 %, decisão dele: meio globo sem dado ou zerar); zerar o
  bump nos 13 sem dado (Ganimedes, Calisto, as cinco de Urano, Palas, Hígia,
  Haumea, Makemake, Éris, Quaoar). NA FILA, sem obra (ordem dele).

**12.** Nenhuma foto de referência mora entre 1 UA e 40 UA — onde a tela
lava. A régua de luz e as vistas `ua2`…`ua2000` já enxergam a faixa.

**13.** Sagittarius A✱ ainda é 125.884× maior que o real. Segundo
mentiroso de escala. Cadastro em `escala.ts`.

**19. (A METADE DA CONFISSÃO FECHOU em 22/08; a das texturas segue
aberta.)** Titã tem emendas, Europa tem 68 linhas pretas no polo sul,
Ceres é inventado pela fonte, Vênus não tem foto em luz visível.
→ `docs/reference/ASSETS.md`. **O que fechou:** a ficha do objeto agora
DIZ isso na tela, corpo a corpo, junto com a fonte, a licença e o
crédito da imagem — a frase sai do próprio ASSETS.md, lida por máquina.
**O que fica:** as texturas continuam sendo as piores das duas, e
trocá-las é trabalho de bancada (o mosaico Cassini de Titã com as
emendas tratadas, as 68 linhas de Europa preenchidas, o mosaico Dawn de
Ceres com licença fechada).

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
fator 2,39 normalizado). De carona: a extinção do catálogo entra DUAS
vezes (na cor e em metade do alpha) com degrau duro em 3 px, e o
`tau: 0.045` do director deixa o default 0,9 da classe como letra
morta. A UNIFICAÇÃO segue sendo a pauta 1 do NORTE — obra própria, que
muda pixel e volta com foto para o dono a cada mudança.

**116.** (Suspeita a medir, achada em 31/08 fechando o item 84.)
`?foco=tritao` devolvia o disco de Tritão inteiramente escuro.
- **Aberto:** causa achada (o mapa de Tritão era 80 % preto) e preenchida
  junto com o 147, que espera a palavra dele.

**211. Camada de fatos relacionais na ficha do objeto** (idade da luz, o
Sol visto de lá, a Lua conferível hoje à noite). A ficha do objeto já é a
casa dela (`FichaDoObjeto` + `lib/atlas/ficha.ts`); falta o conteúdo em si.

**212. Wikipedia no painel, opt-out persistido.** Falta a 2ª prova:
IndexedDB, CORS no GitHub Pages e opt-out verificável (desligado ⇒ zero
requisições). Se falhar, a linha cai para Renasce.

**213. Orçamento de payload por tier.** Teto de efemérides/texturas e o
recorte da identidade no `sc1` (hoje só as 1.726 nomeadas; as 328k
esperam) — decisão do dono pendente; libera o dado, não a busca.

**214. `arriveDist` com termo angular** (câmera, não luz) — hoje a câmera
pousaria igual em Betelgeuse e em Proxima.

**226. Hipérion com a forma medida e os poços da pintura: as melhorias que
faltam, sem perder desempenho.** Palavras dele, 22/09: *"ficou muito bom, não
achou?"* e *"ok então, mas guarde essas melhorias no pipeline (quero fazê-las
sem perder performance)"*.
- **Aberto — dele:** (a) interruptor dos poços (segundo jogo de mapas, ~5 MB);
  (b) grão mais forte só para o Hipérion se de muito perto a pintura incomodar;
  (c) quanto a encosta clareia (0,35) e se as outras "flores" de raios saem.

**227. Todas as estrelas com a tecnologia do Sol.** Vontade dele, 23/09,
para uma rodada futura: *"o Sol quando aproxima vira uma estrela procedural
(coisa que quero ainda fazer para todas as estrelas, transformar a mesma
tecnologia do Sol para gerar todos os tipos de estrela possíveis... numa
rodada no futuro)"*. Hoje só o Sol ganha corpo quando a câmera chega perto
— granulação, manchas, coroa, flares e proeminências, tudo gerado por
código (`world/stellarBody.ts` e `world/sol/`); as outras estrelas seguem
ponto e brilho, por mais perto que se chegue.
- **O que ele quer:** a mesma tecnologia gerando qualquer estrela a partir
  dos dados dela — temperatura e cor (tipo espectral), raio, luminosidade —
  e cobrindo todos os tipos: anãs vermelhas, estrelas como o Sol, azuis e
  quentes (Rigel), gigantes e supergigantes vermelhas (Betelgeuse,
  Antares), anãs brancas (Sírius B).
- **O que o projeto já prevê, e esta rodada completa:** a lei das estrelas
  (`docs/LEI-DA-ESTRELA.md`, M3) já diz que uma estrela qualquer ganha
  corpo ao ser aproximada (o passo E3, sem uma malha por estrela; o canal
  `aFocus` do item 38 apaga o ponto quando o corpo nasce) e que o brilho de
  todas as estrelas fortes passa para a camada que hoje só desenha o do Sol
  — a mesma que ganhou em 23/09 a pergunta "tem um corpo na frente?". O
  que falta é esse corpo ser a estrela do Sol, ajustada ao tipo de cada uma.
- **Para a rodada:** só a estrela visitada precisa do corpo completo; ponto
  e corpo cedem um ao outro sem somar luz (a dupla-luz que o M3 fecha); a
  cor sai da lei de cor do M3, não de paleta de autor (§5.16 da lei).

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

**131. Aglomerados, nebulosas e nuvens na busca — roadmap futuro, depois
da curadoria do desenho deles.** Palavras dele em 01/09, ao fechar o
129: *"não vamos fazer isso agora. precisamos ver esses objetos com
calma, acho que hoje talvez eles não sejam desenhados corretamente,
teríamos que curar isso. vamos deixar como roadmap futuro."* Fatos
medidos no dia: os arquivos que o app carrega para essas famílias
(`public/data/galaxy/*.bin`, manifesto) guardam só posição e física —
o nome foi descartado na linha de montagem; os catálogos de origem têm
nome nos aglomerados do Gaia (coluna `Cluster`: NGC, Melotte…) e só
código de coordenada nas regiões H II e masers; as nuvens grandes não
têm nome nem na origem; o cache local dos catálogos não existe (baixar
de novo). Dois caminhos quando vier: (1) tabela curta de lugares
famosos (Nebulosa de Órion, Plêiades, Carina, Lagoa, Águia, Aglomerado
Duplo, nuvens de Touro/Ofiúco/Cisne) pelo mesmo mecanismo de `lugar`
do centro galáctico, com foto de chegada em cada um; (2) reexportar os
nomes dos aglomerados num arquivo lateral (base útil para o 114).
**Pré-requisito, ordem dele: olhar com calma como essas famílias são
desenhadas hoje e curar antes de apontar a busca para elas.**

**132. O juiz `atlas-smoke` está desatualizado pela onda 125 — 7 provas
de rótulos reprovam, e uma pode ser defeito de verdade.** Achado em
02/09 ao rodar o juiz no fecho da faxina (com o sim dele). PROVADO que
não é da faxina: o mesmo juiz rodado no código do fecho da onda 125
(`11cdbf0`, worktree) dá as MESMAS 7 falhas mais a do 119
(`capturas/item132-atlas-smoke-antes-11cdbf0.log` vs
`-depois-37d6010.log`). A onda 125 mudou as regras dos rótulos pelo olho
dele (F4 encobrimento, F5 tipografia e ícones, F7 portas) e só rodou a
suíte, não este juiz. O que reprova: (a) o CENSO da abertura e do teto do
zoom — o juiz pina 15 nomes e uma lista exata de estrelas; hoje são 17
(entram Alnair, Sargas, Shaula; sai Fuyue) — provavelmente só re-pinar;
(b) "1 cortado sem vencedor (corpo:uranus)" — a régua do juiz não conhece
as causas novas de corte (encobrimento/portas); verificar se Urano some
por regra nova ou por defeito antes de re-pinar; (c) no CELULAR
(390×844) Plutão não está desenhado sobre o canvas — pode ser a
tipografia de 16 px da F5 tirando vaga; conferir com foto do telefone.
Obra: olhar as três com foto, re-pinar o juiz com número medido e
declaração no commit (§13). Não bloqueia nada: o site publicado é
anterior à onda 125.

**118. A tela de abertura merece ser repensada por inteiro (futuro).**
Palavras dele em 31/08, ao encerrar o item 34: *"acho que ainda temos
grande oportunidade nessa tela de abertura no entanto.. nao acho muito
bonita ainda... talvez tenhamos que repensar no futuro completamente
essa tela de loading, mas por enquanto vamos dar como encerrada."* Fica
registrado como obra futura de produto, sem urgência; quando vier,
começa por propostas visuais para o olho dele (a mineração do Eyes tem
o mecanismo do loading deles mapeado no mergulho 06 — bundle separado,
dados essenciais antes do app, saída em fade).

**122. O quad das nuvens ainda apaga as OUTRAS camadas aditivas que
estão na frente dele (herdado do item 37, 31/08).** O conserto do 37 deu
dois lados ao campo de catálogo, e só a ele. As demais camadas aditivas
seguem inteiras do lado de trás do quad multiplicativo (`renderOrder` 5),
e como nenhuma escreve profundidade, todas continuam sendo multiplicadas
por nuvem que está ATRÁS delas: o **clarão de asas** (`clarao.ts`, ordem
3 — a lente das fontes fortes, que é artefato do instrumento e nasce na
câmera), as **16 heroes** (`heroStars.ts`, ordem 3) e a **poeira local**
(`dust.ts`, ordem 4). As cascas (`wrappedStars.ts`) e as partículas da
galáxia estão do lado CERTO — são o fundo que as nuvens têm de escurecer,
e é delas que vêm as fendas escuras da faixa. Os dez corpos NÃO sofrem: o
grupo é opaco, escreve o único depth da casa e o `depthTest` do quad o
rejeita. **Nada disto está medido** — o que está medido é a ordem no
código. Casa do conserto: as heroes e o clarão são poucos objetos, com
posição conhecida, e o oráculo do 37 (`temNuvemNaFrente`) já responde por
eles um a um — dá para escolher o `renderOrder` de cada quad. A poeira
local é campo de pontos e pede o mesmo canal do campo. **E há o caminho
grande, que segue de pé:** a extinção das nuvens dentro do shader de cada
camada, por um bake direção × distância — o conserto que o 37 recusou
pelo tamanho, e que resolveria todas de uma vez.

**22.** As 6 fotos reais do Sol nunca foram curadas — a bancada nunca as
baixou nem as pôs diante do olho dele. *(A outra metade do item — "35
imagens de referência citadas que não existem" — morreu em 01/09 na
verificação: o `referencias-corpos/LEIA-ME.md` foi limpo em 12/08, dois
dias antes de o item nascer; hoje cita 8 e as 8 existem.)* Trabalho de
bancada com o olho dele, não conserto; conversa com o 12 e o 23.

**23.** A granulação do Sol não é física (45 Mm contra 1 Mm reais) e muda
55% conforme a placa de vídeo.

**24.** A dose da ejeção de massa (1,4) nunca foi calibrada.

**25.** Mergulhar no Sol é impossível abaixo de 1,44 raios solares — o
corte come a superfície.

**26.** O brilho das estrelas é relativo, não absoluto.

**28.** Dívidas internas de cor a re-dosar.

**38.** Canal `aFocus` dormente por desenho — **não apagar.** É o que
apaga o ponto de uma estrela quando ela ganha corpo (passo E3 da lei).
Se a onda do motor terminar sem fiá-lo, aí sim vira peso morto.

**45.** (Herdada do item 44.) A perna retina das réguas não cobre o
`sky-capture` — a medição do céu interno contra o panorama ESO precisa de
decisão própria de resolução quando esse assunto voltar à mesa.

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

**215. Roadmap de conteúdo: sondas, créditos, tours, cinturões,
cometas.** Grade solta de features futuras do Atlas (cometas e cinturões
se sobrepõem em parte ao censo do item 114).

**216. Beat "escala real" animado no filme, nunca toggle.** Falta do
repensar do roteiro do filme.

**217. `starOptics` rotulável com interruptor.** A cruz de 4 spikes está
cravada, sem desligar — é honestidade de instrumento, não fotometria;
falta o rótulo e o interruptor.

**218. Consumir `stellarPhysics.ts` no runtime.** `temperatureFromBV` já
chegou à ficha de estrela; raio, luminosidade e os valores pinados do
resto do arquivo seguem sem consumidor.

**219. `teffK` e `convective` nos 14 vendorizados.** Exige editar o
núcleo do Sol; sem 2ª instância de `StellarBody` enquanto `SUN_RADIUS =
2.2` e `cme.js` capturarem a câmera na criação.

**220. Onda 9 — arquivar o doador.** `atlas-orbital` vira read-only
quando cada linha da matriz de migração tiver destino cumprido ou virar
pendência nomeada (evidência por linha: estava viva no doador? o destino
tem o equivalente? o número foi medido ou estimado? o que atravessou foi
dado/oráculo ou runtime?).

**221. Candidato sem onda: pisar num rochoso.** Céu e câmera são
baratos; o custo inteiro é o terreno (MOLA). Sem gate esperando.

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
