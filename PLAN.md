WarpScope — rodada dos filmes (reformulação cinematográfica), 18/12/2026

Coordenação única: Claude (Fable), desde 18/12 à tarde. O Codex começou a rodada em 17–18/12 e parou por cota às 14h21 de 18/12, sem nada fora dos commits. A reconstituição das conversas dele (palavras do dono, medições, caminhos das provas) está em `capturas/cinema-1812/codex-reconstituicao.md`.

## Estado
- **No ar:** `2a0041c8`, publicado e conferido em 17/12 (`main` = `origin/main` = `origin/backup`).
- **Ramo de trabalho:** `codex/cinema-warpscope`, copiado ao GitHub com o próprio nome em 18/12. Não publicar nem integrar na `main` sem a palavra do dono.
- **O que o Codex deixou (`5c5a2054`, `30a9a1b9`), a "primeira montagem":** galáctico com abertura nova nas Três Marias e legendas e final trocados (`filmes/cinema.ts` recorta o roteiro antigo); solar com legendas reescritas; estelar 50 s mais curto, abre em Betelgeuse e fecha em Próxima; um quarto filme no menu, "Um endereço no Universo" (`?filme=endereco`), remontado com tomadas dos outros três. Três consertos técnicos: galáxia WebGPU enviada em fatias de ~6 MiB por quadro; índice da busca não é mais reconstruído ao entrar no filme; a linha da lente escreve direto na tela no mesmo quadro dos rótulos (era a causa das duas distâncias do Sol: o canto atualizava 4 vezes por segundo).
- **Conferido pela coordenação em 18/12:** `tsc`, `eslint` e 4.266 testes passam no ramo. Os testes do galáctico ainda montam o filme SEM o corte, então verde não guarda o que toca. Vídeos curtos de antes/depois (tocando, com interface) e pranchas em `capturas/cinema-1812/`.
- **Visto nas pranchas (18/12):** as duas distâncias do Sol batem no ramo em todos os quadros lidos (na `main`, 737,8 × 635,8 UA aos 22 s), por isso não entrou linha no `BACKLOG.md`; o "Endereço" abre bem (Lua, Terra nascendo, Sol); o solar quase não muda nos primeiros 16 s; **o galáctico abre com 13 s de quadro quase vazio** — as Três Marias são três pontos miúdos, sem o halo que o piloto do Codex ganhou na pós-produção, e a legenda cai em cima da nebulosa (`ferramentas/gal-depois-t7.png`); **o estelar abre com defeito** — um rasgo em degrau numa célula de Betelgeuse em 0–2 s (`ferramentas/est-depois-t1.png`), a calota de baixo estourada em branco em 4–10 s, a estrela cortada sob o botão Atlas quando a legenda entra aos 12 s, e sem o cartão de título.

## Palavras do dono nesta rodada (17–18/12, ao Codex)
- "Não tenho nenhum apego aos filmes atuais"; nível "AAA"; "liberdade artística total"; "a gente pode ter quantos filmes a gente quiser"; quer "um filme que fosse quase um resumo de um documentário do Carl Sagan".
- Primeira frente = saúde técnica: travamentos ao abrir Filmes e nos primeiros segundos, e as duas distâncias do Sol; preservar os ganhos da Terra e a C5.
- 18/12 13:51: alterar só em ramo; "Depois a gente avalia o trabalho pronto. Eu quero ver o app".
- Defeitos que ele apontou e esperam conserto ou conferência: plasma parado nos vídeos (era o modo foto do gravador; conferir no app); Saturno fora de quadro ao chegar (consertado em `30a9a1b9`; conferir); no "Endereço", a frase de Próxima "ficou solto" depois de Órion, e a estrela aparece como "um spritezinho… flickering, até desenhar a estrela" (não começado).
- Ele não aprovou nem recusou nenhuma tomada ou roteiro novo.

## Plano, em ordem
1. **Saúde técnica da abertura (decisão dele, vem antes de tomada nova).** Medir em tempo real, CPU 4×, main × ramo, várias execuções: o Codex mediu uma vez só (333→217 ms ao escolher o filme, 367→150 ms, maior tarefa 351→135 ms; `C:\Users\fgfer\.codex\visualizations\2026\12\18\01a28790-fc9e-73f2-b1ae-bce0fb785dcd\`). Achar e consertar os quadros longos que sobraram. Atenção: com quadro longo o relógio do filme anda menos que o de parede; não procurar o defeito pelo segundo do roteiro.
2. **Firmar a primeira montagem.** (a) Próxima no "Endereço": deixar a estrela pronta antes do plano e amarrar a frase; (b) o corte do galáctico pega planos pela posição e legendas pelo texto em português, e as cargas, a dose do Sol e a data do céu seguem o relógio do filme sem corte (só funciona porque 13+5 = 6+6+6): dar nome aos planos e calcular os apoios no corte; (c) testes do galáctico passam a montar o filme que toca; (d) Betelgeuse abre a 1,26 raio, dentro da atmosfera da Forja (1,3): foto e, se preciso, recuo; (e) o "Endereço" pede a galáxia pesada o filme inteiro: medir memória; (f) Saturno sem sombra até a efeméride chegar. (g) abertura do galáctico: as Três Marias precisam ser lidas como estrelas (brilho, lente ou enquadramento; nada de halo pintado por cima) e a legenda sair de cima da nebulosa. Em (d) o rasgo e o estouro em branco já estão fotografados: é defeito, não gosto.
3. **O olho do dono.** Os quatro filmes no app (prévia local e aparelho real), com a lista do que saiu para ele dizer o que volta: a citação de Sagan no fim do galáctico; a abertura no Sol; legendas de ciência do solar (31 Terras, Apollo 8, Voyager 1, "80 vezes mais pesado", idade dos anéis); o Sol no começo e no fim do estelar; o solar ainda anuncia "o Sol entre as estrelas" e o estelar não mostra mais o Sol; a nota do menu do galáctico diz "à Via Láctea vista de fora" e o filme ainda volta à Terra.
4. **A reescrita de verdade (ver a seção seguinte), depois da avaliação dele:** inventário do que o motor já mostra e os roteiros não usam; laboratório de câmera (pilotos deitados e em pé); roteiro e montagem de cada filme; som e acabamento.

## A direção proposta pelo Codex — está na conversa, NÃO nos commits
Texto inteiro: `capturas/cinema-1812/codex/conversa/main_asst.txt` (a devolutiva de 17/12 23:27, "Uma nova direção para o cinema"); pedido do dono: `conversa/pedido-do-dono-1712.txt`; pilotos em vídeo: `capturas/cinema-1812/codex/pilotos-1812/` e `codex/Direcao-WarpScope-1797478058779/`; mapa dos 113 planos e receita dos pilotos: `codex/handoff-1712/`. Originais em `C:\Users\fgfer\.codex\visualizations\2026\12\{11,18}\`.
- **A primeira montagem é um atalho, não a reescrita.** A proposta era "reescrever os três filmes a partir de uma folha em branco"; o que entrou no ramo recorta os filmes antigos: só a travessia das Três Marias e a abertura em Betelgeuse são tomadas novas; o resto são os planos de antes com legenda trocada. As etapas 2 (inventário) e 3 (laboratório de câmera) do plano dele foram puladas.
- **Princípios:** a pergunta nasce da imagem, a legenda vem depois ("Antes da legenda"); câmera quieta e universo em movimento (convecção de Betelgeuse, granulação do Sol, tempestades de Júpiter, partículas dos anéis, estrelas em volta de Sgr A*); tempo sem texto diante da galáxia inteira; cada mundo precisa de razão para entrar (cai a obrigação dos 24 lugares do solar).
- **Galáctica, "O lugar de onde olhamos" (3–4 min):** Três Marias se formam e se desfazem → faixa da Via Láctea, o Sol some entre os pontos → poeira e berçários → Sgr A* → sair do disco, perfil, subir até a espiral → nossa posição → volta ao céu familiar, as Três Marias se recompõem. Ideia a prototipar: no fim o visitante assume a câmera e procura o alinhamento.
- **Solar, "O que a luz toca" (4–6 min):** abre no horizonte da Lua com a Terra surgindo → superfície do Sol → a luz em atmosferas, rochas, oceanos e gelo → virada em Io (energia que não vem do Sol) → a linha de Saturno vira fragmentos de gelo → amanhecer na Terra.
- **Estelar, "O tempo das estrelas" (3–5 min):** abre em Betelgeuse → berçário → aglomerados → Sírius A e B (mesmo sistema, destinos diferentes) → o Sol → Próxima, plano final longo e quase imóvel.
- **Documentário, "Um endereço no Universo" (~3 min):** o filme de apresentação, para quem nunca abriu o app; argumento escrito na devolutiva; narração só depois de a imagem convencer.
- **Motor:** fica. Cinco recursos a tornar reutilizáveis: travessia lateral com assunto em quadro; ocupação do objeto na tela independente da orientação; recuo que começa sem mostrar a borda; transição entre composições correspondentes; reuso de tomada entre filmes.
- **Ressalvas do próprio Codex:** as Três Marias funcionam melhor em pé (deitado, a nebulosa vermelha compete); as distâncias das três estrelas pedem revisão científica; de muito perto as células de Betelgeuse parecem textura de lava; no piloto "A que fica" três discos do mesmo tamanho aparente enganam sobre o tamanho real.
- **Diagnosticado e não escrito:** Próxima pisca porque o motor só monta a estrela quando a câmera se aproxima e o corte pula a aproximação; a ideia era usar os 10 s de Órion para deixá-la pronta. A prévia dele (`127.0.0.1:4220`, pasta `Sala`) pode ainda estar no ar.
- **Pergunta dele ao dono que ficou sem resposta:** qual piloto despertou mais curiosidade (as quatro câmeras de Órion, a abertura nova, Betelgeuse).

Fora do escopo: publicar; integrar na `main`; regenerar `public/data`; apagar qualquer coisa; `src/__tmp_ids.test.ts`. Codex só com o "sim" do dono antes de cada uso. Gravar movimento: `scripts/visual/filme-video.mjs` (o modo foto congela a convecção).

## Histórico de 16/12

WarpScope — encerramento da rodada landing + entrada na Terra + chegada no celular (16/12/2026) e o que vem depois

O plano inteiro de antes (550 linhas, com a história de cada rodada) está em `git show 262b859f:PLAN.md`. Aqui fica só o que uma sessão nova precisa.

## Estado
- **No ar:** `git ls-remote origin main` diz só o que foi ENVIADO. Publicado é quando o workflow de deploy desse commit termina com sucesso (`gh run list --workflow=deploy.yml --branch main --limit 1`) e o site público `https://warpscope.github.io/` mostra a versão nova. Última publicação conferida assim: `2a0041c8` (17/12).
- **Publicada em 17/12 (`2a0041c8`):** a ponta do ramo `landing-aaa` (ramo já apagado, inteiro na `main`). O código é o de `1bc27479`; os commits depois dele só mexem em documentos. Quantos commits ela tem sobre o que foi enviado: `git rev-list --count origin/main..HEAD` (depois de `git fetch`); em linha reta, sem merge.
- **Cópias fora deste disco:** `origin/backup` guarda a `main` local; `origin/landing-aaa` guarda o ramo (enviado em 16/12, não publica).
- **O que essa versão trouxe:** landing nova com três momentos editoriais (Órion, Sgr A*, Terra); entrada pela Terra a partir da landing; abertura mais rápida; testes enxugados; chegada no celular (resposta em 0,2 s depois do toque, aviso de rede lenta, pinça, giro do aparelho, dicas); recuperação de queda de conexão (`e613fd83`); ladrilhos da Terra sem engasgo (`834fc983`); catálogo de estrelas jovens que chega depois da capa (`1a852e0a`, "C5"), selo corrigido (`4a8e34b7`), toque preso (`1bc27479`).
- O dono avaliou no telefone em 17/12, deu a palavra e publicou.

## O que foi validado, e por quem
- Sessão da chegada, no código de `1bc27479`: `npm run done` em clone limpo (4.264 testes, nenhuma falha), pacote de produção montado e `pacote-smoke` aprovado, dados da Terra contados. Telefone simulado no Chrome: 3G 60,9 → 46,8 s até a capa, 4G 22,2 → 19,0–19,3 s; pior quadro da troca do catálogo igual ao da versão de antes.
- Coordenação, 16/12: o pacote servido na prévia 4191 é idêntico, arquivo por arquivo (1.156), a uma montagem nova da ponta do ramo; relevo 2.579 arquivos e nuvens 4.001.
- Codex, direto na prévia 4191 (testes dele, não repetidos aqui): filme iniciado na hora em 3G simulado; 100 mil registros incorporados aos 36,07 s de filme, pior intervalo perto disso 49,9 ms; galáxia inspecionada em vários momentos do filme; perda de contexto gráfico durante a reconstrução, recuperação em Alta por "Tentar novamente" e nova incorporação do catálogo.
- **Nunca provado:** telefone de verdade, iPhone/Safari, Firefox, juiz de acessibilidade nesta rodada.

## Decisões do dono que valem
- 16/12: a C5 fica no código; publicar depende da avaliação dele no aparelho e da palavra expressa. Integrar na `main` local está autorizado assim que ele aprovar no telefone. Sem squash, rebase ou força.
- 16/12: travamentos dos filmes são a primeira etapa técnica da próxima rodada, separados da reformulação cinematográfica. Os ~130 MB depois da troca do catálogo são pressão temporária, não vazamento.
- 16/12: Tritão, o piloto da tabela de controles e o trabalho do Traycer ficam. Apagar ramo, dado ou arquivo de origem incerta pede a palavra dele na hora. `src/__tmp_ids.test.ts` não se versiona, não se apaga, não se edita.
- 16/12, processo: um coordenador por rodada; todo ramo de trabalho copiado ao GitHub no mesmo dia; publicar ao fim de cada ciclo aprovado; aparelho real no meio da rodada; decisões agrupadas, menos recados.
- 15/12: rodada de direção de arte da landing encerrada, sem redesenho novo; título da Terra "De volta para casa." / "Back home.". Os "4 segundos" do preload e a reordenação de downloads foram descartados.
- 14/12: os quatro links da landing levam a `?entrada=terra` (modo leve com `q=performance`); preservar arte, sobrevoo, relógio, poses, lente e enquadramentos da entrada.
- 13/12: relógio "Céu de 08 dez 2026"; chegada limpa, sem órbitas, cometas nem nomes, só nessa chegada.
- 11–12/12: testes não são do dono: menos teste, a coordenação poda e mostra só o resultado. `pacote-smoke` fora do deploy.
- 10/12: inglês é a língua padrão da landing (`?lang` > guardada > inglês). 09/12: lente a 45 % também nos filmes.
- 06/12: realismo físico a coordenação julga contra foto real. Codex só com o "sim" dele antes de cada uso.
- 01/12: visual aprovado não é sagrado, regressão silenciosa sim; na abertura, "detecção nunca decide; medição sugere; o visitante escolhe".

## Próxima rodada, como foi registrada em 16/12 (o plano em vigor está no topo)
Reformulação cinematográfica dos três filmes (roteiro, fotografia, câmera, montagem); o Codex tem estudos e pilotos fora do repositório. Antes de julgar tomada nova, a etapa técnica:
1. Travamento ao abrir Filmes e nos primeiros segundos (processador 4× mais lento: ~260–275 ms ao abrir, ~360–390 ms aos 6,7 s; já existe no ar; o Codex viu 116,7 ms aos 1,85 s, que não é a troca do catálogo).
2. Pico de memória gráfica na reconstrução do mundo.
3. Prioridade do catálogo jovem em rede muito lenta (em 3G entra ~2,4 min depois da capa).
4. Nitidez progressiva das nuvens na chegada.
5. Borda reta ocasional de ladrilho no horizonte.
6. Regravar o vídeo da Terra da landing como laço contínuo; tratar a falha simultânea de vídeo e pôster.

## Aberto — espera o olho ou o aparelho do dono
- Gosto com foto, da chegada: a tela "A Terra ainda não chegou."; a Terra girando sob a câmera quando a hora chega tarde depois de um gesto; o contorno da dica sobre as nuvens; "Buscar" maiúsculo ao lado de "deslize"; a altura do menu Filmes; uma pinça só ainda mostra horizonte (`capturas/chegada-1512/fase4/`).
- Texto do botão "Continuar sem dados opcionais" e posição do link do modo leve. Lado noturno da Terra marrom-oliva na Alta.
- Redes `@warpscope` (cadastro dele); itch.io em rascunho.

## Aberto — técnico, sem dono
- C5: tabela do catálogo baixada vazia deixa o selo em "a caminho" para sempre (não ocorre com o arquivo real); toque preso só tem teste de unidade; "porta não declarada" sai em português no inglês; gesto sem fim adia a troca sem prazo.
- Rede: depois de uma queda, catálogos da galáxia, vizinhas e ar tabelado seguem falhando pela sessão; perda de contexto gráfico só se recupera recarregando; em 3G a Lua é pedida antes de a Terra estar inteira.
- Entrada na Terra: preto de ~0,6 s ao voltar pelo Início; salto de 5° ao girar o aparelho depois de arrastar; trocar de qualidade leva 7–9 s.
- Abertura: a tela Céu trava 2,2–2,6 s com a capa na tela; Performance → Alta congela 2,7–3,7 s.
- Landing: capa baixada duas vezes com língua salva; paradas de teclado sem anel no 1440; F5 no Atlas aberto pelo Início cai no Início.
- Auditoria de 11/12: mapa de poeira velho depois de falha injetada; worker vivo após perda de contexto na carga; o recomeço vai um nível abaixo do pedido.
- `AGENTS.md` tem duas linhas velhas (a armadilha do Chrome no `npm test`; "o dono aprova a lista de testes"): mudar pede a palavra dele.
- Frentes antigas com itens abertos, cada uma na sua seção do plano antigo (`git show 262b859f:PLAN.md`): rodada 4 e juízes; D3D11 e memória; defeitos anotados; provas que faltam; filmes (trechos à espera da escolha dele); anéis; estrelas e Forja; régua dos corpos; Terra "hero" (itens 1c, 2, 3, 4 e o pôr do sol); galáxia de partículas; peso; poeira do Gaia E4–E8; movimento da interface.

## Onde estão as provas (git ignora `capturas/`; cópia única, nunca sobrescrever)
- Chegada e galáxia progressiva: `capturas/chegada-1512/` (`fase4/` matriz, `fase5-rede/` reconexão, `fase8-ladrilhos/`, `fase9-final/` patch C5 e memória, `fase10-integrada/` código final; experimentos descartados guardados como patch em `fase2b/` e `fase6-galaxia/`).
- Landing: `capturas/landing-1214/` (`acabamento/`, `acabamento/final-textos/`, `acabamento/contratos/`). Entrada na Terra: `capturas/entrada-1212/`. Abertura: `capturas/abertura-1212/`. Auditorias: `capturas/auditoria-1112/`, `capturas/auditoria2-1112/`.

## Receitas que não estão no AGENTS.md
- **Nunca `npm run build` aqui:** ele apaga o `dist/`, que guarda a cópia local dos dados da Terra. Montar em pasta nova: `npx vite build --outDir <pasta> --emptyOutDir`, e copiar `dist/data/terra/{alturas,nuvens}` para dentro (2.579 arquivos / 224.034.293 bytes; 4.001 / 110.665.175).
- Verificador do pacote: `DIST=<pasta> node scripts/visual/pacote-smoke.mjs`.
- Prévia como o GitHub Pages: `node capturas/chegada-1512/servidor.mjs <pasta> <endereço> <porta> pages`.
- Atalho de pasta (junction) só se remove com `cmd /c rmdir <atalho>`; apagar recursivo leva o destino junto.
- Tipos de verdade: `npm run typecheck`.
- Publicar: `git push origin main`, pelo dono, no terminal dele. A corrida baixa os dois pacotes da Terra dos anexos do repositório. Depois, conferir no site, não só o verde.

## Fecho da rodada de 16/12 (concluído em 17/12; fica a limpeza do item 4)
1. Avaliação do dono no telefone (prévias 4190 = antes da C5, 4191 = candidata; só no Wi‑Fi de casa).
2. Corrigir só o que impedir; integrar `landing-aaa` na `main` local por avanço direto; validação final (`npm run done`, `data:verify`, montagem em pasta à parte, `pacote-smoke`, pacotes da Terra, acessibilidade pertinente); atualizar `origin/backup`.
3. Relatório de liberação e a palavra dele; ele publica; conferir no ar com fotos.
4. Limpeza controlada, com aprovação agrupada: prévias, pacotes temporários, atalhos de pasta, ramos já contidos (`r4-revisao`, depois `landing-aaa`).
