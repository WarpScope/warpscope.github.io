WarpScope — primeira montagem dos quatro filmes, 18/12/2026

- A rodada anterior terminou. A main e o backup estavam em 2a0041c8, publicado em 17/12 (deploy 50073956147). O histórico abaixo é anterior à publicação.
- Ramo local codex/cinema-warpscope. O dono autorizou implementação em ramo e quer avaliar o app pronto. Sem publicar ou integrar na main.
- Em src/three/cinematic/filme.ts e filmes/cinema.ts estão os cortes galáctico e documental (endereco). Solar e Estelar usam os atos próprios. A entrada pela Terra e o catálogo progressivo continuam ativos.
- Rever em aparelho físico o menu, o trio em retrato, a primeira aparição das superfícies e as transições do documentário. O relógio do indicador da lente foi sincronizado com o dos rótulos. O pico dos envios WebGPU caiu no ensaio com CPU 4×, mas ainda há quadros longos. Reavaliar memória, Safari e cache quente antes de publicar.
- Para gravar movimento, usar scripts/visual/filme-video.mjs sem shot. O modo foto congela a convecção.

## Histórico de 16/12

WarpScope — encerramento da rodada landing + entrada na Terra + chegada no celular (16/12/2026) e o que vem depois

O plano inteiro de antes (550 linhas, com a história de cada rodada) está em `git show 262b859f:PLAN.md`. Aqui fica só o que uma sessão nova precisa.

## Estado
- **No ar:** `git ls-remote origin main` diz só o que foi ENVIADO. Publicado é quando o workflow de deploy desse commit termina com sucesso (`gh run list --workflow=deploy.yml --branch main --limit 1`) e o site público `https://warpscope.github.io/` mostra a versão nova. Última publicação conferida assim: `b18f7c17` (10/12).
- **Candidata à publicação:** a ponta do ramo `landing-aaa`. O código é o de `1bc27479`; os commits depois dele só mexem em documentos. Quantos commits ela tem sobre o que foi enviado: `git rev-list --count origin/main..HEAD` (depois de `git fetch`); em linha reta, sem merge.
- **Cópias fora deste disco:** `origin/backup` guarda a `main` local; `origin/landing-aaa` guarda o ramo (enviado em 16/12, não publica).
- **O que a candidata traz:** landing nova com três momentos editoriais (Órion, Sgr A*, Terra); entrada pela Terra a partir da landing; abertura mais rápida; testes enxugados; chegada no celular (resposta em 0,2 s depois do toque, aviso de rede lenta, pinça, giro do aparelho, dicas); recuperação de queda de conexão (`e613fd83`); ladrilhos da Terra sem engasgo (`834fc983`); catálogo de estrelas jovens que chega depois da capa (`1a852e0a`, "C5"), selo corrigido (`4a8e34b7`), toque preso (`1bc27479`).
- **Só falta para publicar:** o dono avaliar no telefone de verdade e dar a palavra. Roteiro: `docs/ROTEIRO-APARELHOS-CHEGADA.md`.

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

## Próxima rodada (só registrada; sessão de coordenação nova e ramo próprio a partir da versão estável)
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

## Fecho desta rodada — o que falta, em ordem
1. Avaliação do dono no telefone (prévias 4190 = antes da C5, 4191 = candidata; só no Wi‑Fi de casa).
2. Corrigir só o que impedir; integrar `landing-aaa` na `main` local por avanço direto; validação final (`npm run done`, `data:verify`, montagem em pasta à parte, `pacote-smoke`, pacotes da Terra, acessibilidade pertinente); atualizar `origin/backup`.
3. Relatório de liberação e a palavra dele; ele publica; conferir no ar com fotos.
4. Limpeza controlada, com aprovação agrupada: prévias, pacotes temporários, atalhos de pasta, ramos já contidos (`r4-revisao`, depois `landing-aaa`).
