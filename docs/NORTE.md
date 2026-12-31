# Norte

Lista das decisões de produto ainda em vigor que não moram no código — o
que virou código sai daqui; o que é narrativa, estado ou plano de etapas
também. Versão completa antes do corte de 04/09/2026: `git show
923dc20:docs/NORTE.md` (e `git show 923dc20:docs/PLANO-ATLAS.md`, `git show
923dc20:docs/PLANO-CINEMA.md`).

O que está aberto e incomoda quem usa mora em
[`docs/PENDENCIAS.md`](PENDENCIAS.md). Como uma estrela é desenhada mora em
[`docs/LEI-DA-ESTRELA.md`](LEI-DA-ESTRELA.md).
## Direção
- Uma Via Láctea volumétrica, cinematográfica e cientificamente
  fundamentada, viajável até qualquer ponto; perto de casa vive o
  **Atlas**, o sistema solar explorável, no mesmo Director. *A jornada te
  leva; o Atlas te deixa ficar.* Um produto só, dois modos — nunca dois
  motores.
- **"Mais que um SpaceEngine"** (dono, 11/08): a galáxia volumétrica
  cientificamente fundamentada é o diferencial; toda escala artística nova
  se declara no selo. Só reabre por decisão do dono, nunca por
  conveniência técnica.
- Unidades contam a história: **UA** no Sistema Solar, **anos-luz** na
  narrativa galáctica, **parsecs** só no canal técnico — nunca aparece
  para o visitante.
- O árbitro visual nunca é captura do próprio app: são as referências em
  `docs/reference/` (alvos em `VISUAL_TARGETS.md`, ledger em `EVOLUCAO.md`).
## A direção desde 12/11/2026
Nesse dia o dono entregou a direção ao assistente (*"esse projeto agora é
seu"*) e repetiu o alvo: **mais que o SpaceEngine, o NASA Eyes e o
Celestia — melhor nos shaders, e no navegador**. Um universo totalmente
navegável; a galáxia é 100 % partículas (estrelas, gás, poeira), viva,
sem camada pintada, sprite ou skybox. Publicar e apagar seguem pedindo a
palavra dele. Os pilares, em ordem; cada um fecha com imagem lado a lado:
1. **A galáxia viva.** De fora, só partículas, com cada tipo desenhado
   como o que é; a meia distância pede dezenas de milhões de partículas,
   e isso é WebGPU só para a galáxia, com o WebGL de reserva
   (`PLAN-GALAXIA.md`). Desde 12/11/2026 é o padrão no filme, no Atlas
   e no voo livre, com a mesma cadeia em toda parte (WebGPU → partículas
   no WebGL → clássica); a clássica fica como opção em Ajustes.
2. **Toda estrela é um lugar.** Hoje só o Sol tem corpo. Qualquer estrela
   do catálogo se visita como corpo, pelo mesmo shader do Sol regido por
   temperatura, raio e tipo (anã vermelha, gigante, supergigante, anã
   branca, binárias) — é onde os shaders da casa ganham dos três.
3. **O céu profundo como destino.** Nebulosas, aglomerados, as Nuvens de
   Magalhães e Andrômeda entram como lugares feitos de partículas e gás,
   com nome na busca — nunca como foto colada.
4. **O sistema solar inteiro.** Anéis de Saturno e os corpos fracos
   (Urano, Netuno, Titã, Vênus), cometas com cauda, cinturões, e as
   sondas com trajetória real — o terreno do NASA Eyes.
5. **Quem chega entende e roda.** O primeiro minuto, o celular e o peso:
   nenhum pilar acima vale se o visitante não chega até ele.
Placar contra os três, pela documentação de cada um (refeito em
13/11/2026; beleza de imagem não julgada). À frente: nada para instalar e
roda no telefone; o selo de honestidade por canal; catálogo real de
estrelas dentro de uma galáxia de partículas, numa viagem só; os filmes.
Fechado entre 12 e 13/11: buraco negro com lente gravitacional e as
estrelas S nas órbitas medidas; cometas com cauda; as Nuvens de Magalhães
e Andrômeda de partículas; exoplanetas em volta de estrelas-lugar
(TRAPPIST-1, Próxima b); a nebulosa de Órion de gás; 14 estrelas com
corpo vivo pelo motor do Sol; os aglomerados com a profundidade certa.
Ausente ou atrás, na ordem em que um visitante sente: pousar e voar baixo
sobre um mundo (SpaceEngine; o dono: *"não me emociona ainda"*, fica na
fila); poucos exoplanetas, e lisos (Eyes on Exoplanets, 5.500+);
asteroides (Eyes on Asteroids, 30.000+); sondas e eventos de missão
(Eyes, 150+; o dono: *"não acho as sondas importantes"*); complementos
do usuário (Celestia); só duas línguas. A regra de marcha desde 13/11,
dele: consolidar e polir antes de abrir frente (*"mais polimento sempre
bom"*). Quando abrir, a ordem é a do que é vitrine de shader: qualquer
estrela do catálogo visitável como corpo, os planetas das outras estrelas
com cara própria, e os anéis vistos de dentro.

## Escala e honestidade
- Regra de escala, testável: quem tapa o que está atrás (escreve
  profundidade) tem raio físico real; quem só brilha por cima pode ter
  tamanho de instrumento — e se declara no selo.
- Proibido: teto de brilho. Proibido: exposição que dependa do que está
  em foco — a pupila adaptativa está reprovada pelo dono (era a causa da
  tela branca). O céu e a galáxia nunca esmaecem. Compressão **fixa** na
  emissão é o contrato (`LEI-DA-ESTRELA.md` §7).
- Dois relógios do Sol, nunca um pendurado no outro: o RÁPIDO é tempo de
  tela (para fora de quadro); o LENTO é a data simulada (calendário,
  nunca acumula). Confundi-los já congelou o Sol duas vezes.
## Luz e estrela
- Ponto (céu) e globo (visita) obedecem leis DIFERENTES, por decisão do
  dono: o ponto segue irradiância pura — é onde a ordem verdadeira de
  brilho se lê; o globo visitado tem exposição própria da visita (Saturno
  visitado fica tão claro quanto a Terra visitada, de propósito). Nunca
  "ganho = 1 seco em toda parte": a lei do ponto continua viva.
- O clarão do Sol é **um número só** no app inteiro (teto 0,07) — não
  volta a distinguir por modo (filme/Atlas/voo livre). Decisão final do
  dono, 24/08, depois de ver a foto e reprovar o tamanho.
- A luz assistida é o mesmo algoritmo do NASA Eyes; o modo `real` mantém
  a penumbra física verdadeira (Saturno mais escuro que a Terra) — quando
  um relatório de terceiro e uma decisão do dono discordam, vence a
  decisão, e a discordância fica escrita nos dois lugares (`luz.ts`).
- Sagittarius A✱ é o Gargantua em toda parte (Atlas, voo livre, filmes):
  de longe, inflado 125.884× por ser composição aprovada — o segundo
  mentiroso de escala, declarado no selo; a regra é só a distância, igual
  em qualquer modo: ele encolhe a partir de 1,4 pc, sem nunca diminuir na
  tela durante a descida, e tem o tamanho real a menos de 2,0 UA (24 RS, a
  vista de perto), com o brilho do disco de autor (o real quase não brilha
  — o selo diz isso de perto). Generalização de comportamento estelar tem
  de aparecer no selo também.
## Atlas e câmera
- O código do atlas-orbital é **especificação do problema, não
  fornecedor da solução**: dados e oráculos (efemérides, IAU, fixtures,
  testes) migram verbatim; ferramentas offline julgadas por oráculo podem
  migrar; runtime e UI renascem. Uma linha de runtime só diz "Migra" com
  duas provas — qualidade medida com o arquivo aberto e revisão de olhos
  frescos na hora da travessia. Reescrever o que um oráculo externo já
  protege adiciona risco sem ganho.
- **O Atlas é o modo único; a viagem (filme) é uma ferramenta dele** —
  decisão do dono, 22-23/08: *"o atlas e a viagem são 2 coisas quase
  concorrentes... para mim o filme é um feature do atlas"*. Não é segundo
  universo. O portal leva a câmera nos dois sentidos e pousa na pose
  exata.
- **A lente é uma só na casa inteira — 58°** (era 35°), decisão do dono
  medida por A/B (25-29/08): brilho e lente por modo são proibidos.
- **A vista de abertura é o sistema inteiro, estilo NASA Eyes** — decisão
  do dono, 29/08. O Atlas herda o look do filme; diferença de desenho
  entre os dois modos é defeito, não estilo.
- Um relógio só (`jd` do Director) governa luz, rotação, nuvens e eclipse;
  dentro do filme o relógio é do filme, no Atlas é do visitante — a
  fronteira é preço declarado, não bug.
## Filme
- Tese: *o universo não mudou; nós mudamos de lugar.* O filme galáctico
  (193 s, 25 planos) vem primeiro; um segundo filme solar de 4 min
  (Terra/Lua, Júpiter/Io, Saturno/luas, afastamento) está na fila — item
  210 do PENDENCIAS.
- A abertura (parede de fogo + hélice exponencial) só muda com nova
  comparação visual e aval do dono — composição já aprovada. Filmes são
  roteiro (JSON) lido por um motor declarativo único, nunca reescrita do
  núcleo do app (`src/three/cinematic/`).
## UI e URL
- Nada no painel recarrega a página; **detecção nunca decide, medição
  sugere, o visitante escolhe**. Sem `?q=` vale o Auto (escolha dele,
  31/12/2026): todos começam em cinema, e a medição só desce onde o aparelho
  não aguenta, sem subir de volta sozinha. A URL espelha a ESCOLHA, nunca o
  tier vivo do Auto.
- Camadas moram na GAVETA, e só nela — não duplicar em Ajustes. Decisão
  do dono, 22/08: *"vários elementos que hj estão em ajustes na verdade
  deveriam ser camadas?"*
- As gavetas do HUD são um enum; uma abre por vez (exceções escritas: o
  Ajustes é o painel da casa, a Ficha segue a seleção, não a fase).
- O celular é uma faixa declarada (`LARGURA_DO_CELULAR_PX`, TypeScript) —
  nunca um número solto repetido em CSS.
- Rede de terceiros (Wikipedia ou qualquer outra) só entra com opt-out
  verificável.
## O que não se repete
- Onze peças do doador, aposentadas — não ressuscitar: HYG 4 tiers
  binários; `StellarFlightTransition`; presets + score aditivo +
  overrides; Exposição manual / Camera FX / LoD do doador; `qualityMode`
  legado; Debug Logging do doador; Colorblind/High Contrast (cor é o
  dado, não filtro); Modo Superfície 1ª pessoa; `.txt` de sessão;
  README/HANDOFF do doador; os dois estudos reprovados na Onda 0.
- Anti-padrões do doador, não copiar: lei física em duas camadas que não
  se conhecem; controle de qualidade cabeado a subsistema inerte;
  subsistema caro cuja saída é constante no caso comum; guarda armada por
  condição que não bate com o pipeline; selo que não cobre todos os
  caminhos que alteram o resultado; cache por relógio de parede para
  tempo de simulação; uma constante com dois papéis; exposição
  fragmentada sem dono; expoente de display calibrado para compensar
  outro parâmetro não co-desenhado. De UI: painel de debug promovido a
  produto; escada de valores à mão; i18n prometida e não cumprida;
  ferramenta de dev no produto; estética sci-fi que não é a da casa.
- Becos sem saída, já medidos e refutados — não repetir: verificador
  automático de prosa (removido pelo dono no mesmo dia); subir contraste
  dos braços da galáxia; desacoplar a fase da poeira da fase da luz; cor
  do disco decidida por raio; pesar H II para subir o púrpura; véu
  aditivo no caminho de extinção; escurecer glow/partículas para o edge;
  halo acima de 0,4 sob `forgetau`; teto de brilho para a tela branca;
  copiar a exposição do projeto irmão; apagar `aFocus` como peso morto.
