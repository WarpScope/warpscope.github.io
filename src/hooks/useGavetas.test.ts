// Serve: chão — as quatro gavetas abrem uma de cada vez, o ⚙ Ajustes e a ficha resistem à troca de fase, e arrastar a folha 64 px para baixo fecha
// ============================================================
// AS QUATRO GAVETAS — as regras, não o React (item 62, 23/08).
//
// O runner da casa é `node`, sem DOM: um hook não se monta aqui, e é
// por isso que as quatro decisões do enum são funções PURAS
// (`aoAlternar`, `aoFechar`, `aoTravessar`, `aoFocar`). O que se pina é
// o que uma corrida de navegador não acusaria como regressão: as três
// EXCEÇÕES escritas — o ⚙ Ajustes que resiste à fase e à seleção, o
// fechar que é "feche-me" e não "feche o que estiver aberto", e a
// ficha que obedece à seleção — são cláusulas de uma linha, e cada uma
// nasceu de um defeito medido. Apagar qualquer uma delas continua
// passando em todos os juízes de tela; só reaparece no dia em que o
// visitante perder o painel que tinha aberto.
//
// A quinta prova é a do ARQUIVO: os dois efeitos (seleção→ficha e
// travessia→fecha) saem do `App.tsx` e moram aqui. Enquanto um deles
// voltar para lá, há duas casas para a mesma regra.
// ============================================================
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Gaveta } from './useGavetas';
import {
  ARRASTO_QUE_FECHA_PX,
  aoAbrirFicha,
  aoAlternar,
  aoFechar,
  aoFocar,
  aoTravessar,
  arrastoFecha,
  deslocamentoDaFolha,
  destinoDoArrasto,
  gavetaQueSai,
} from './useGavetas';
// a zona morta do dedo vem da peça que o arrasto realmente usa: o gesto
// que o dono aprovou é a SOMA dos dois números, e ela só se mede juntando
import { limiarDeClique } from '../three/arrastoDePonteiro';

const APP = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const HOOK = readFileSync(new URL('./useGavetas.ts', import.meta.url), 'utf8');

/** as quatro do enum, escritas uma vez para os laços abaixo */
const TODAS: Gaveta[] = ['camadas', 'busca', 'ajustes', 'ficha', 'tempo', 'creditos'];

describe('1. abrir é ESCOLHER — uma de cada vez, por construção', () => {
  it('a alça abre a dela e fecha a que estiver aberta', () => {
    for (const antes of [null, ...TODAS]) {
      for (const qual of TODAS) {
        const depois = aoAlternar(antes, qual);
        expect(depois, `${antes} → ${qual}`).toBe(antes === qual ? null : qual);
      }
    }
  });

  it('a MESMA alça fecha — o gatilho é um interruptor', () => {
    for (const qual of TODAS) expect(aoAlternar(qual, qual)).toBeNull();
  });
});

describe('2. fechar é "FECHE-ME", nunca "feche o que estiver aberto"', () => {
  it('o ✕ de uma gaveta não mexe na gaveta de outra', () => {
    // o caso REAL: a paleta fecha no tique SEGUINTE ao Enter, e nesse
    // meio-tempo a escolha já abriu a FICHA do alvo — um `null` cru
    // fecharia a ficha que acabou de nascer
    expect(aoFechar('ficha', 'busca')).toBe('ficha');
    for (const aberta of TODAS) {
      for (const qual of TODAS) {
        expect(aoFechar(aberta, qual), `${aberta} recebe ✕ de ${qual}`).toBe(
          aberta === qual ? null : aberta
        );
      }
    }
  });
});

describe('3. a travessia de modo fecha as DUAS que tinham o defeito', () => {
  it('a busca, as camadas e o tempo fecham — renasciam sozinhos ao voltar', () => {
    expect(aoTravessar('busca')).toBeNull();
    expect(aoTravessar('camadas')).toBeNull();
    // a máquina do tempo é do telefone, e só a fase que a hospeda a tem
    expect(aoTravessar('tempo')).toBeNull();
  });

  it('o ⚙ Ajustes e a FICHA resistem — nenhum dos dois é painel de fase', () => {
    // o `?ajustes=1` abre o painel sobre a tela de TÍTULO, onde fase
    // nenhuma o hospeda: fechá-lo por fase mataria a porta
    expect(aoTravessar('ajustes')).toBe('ajustes');
    // a ficha obedece à SELEÇÃO: se ainda há corpo em foco quando o modo
    // volta, a ficha dele é a resposta certa
    expect(aoTravessar('ficha')).toBe('ficha');
    expect(aoTravessar(null)).toBeNull();
  });
});

describe('4. há seleção ⇒ há ficha (item 74)', () => {
  it('um alvo NOVO abre a ficha dele, venha de onde vier', () => {
    expect(aoFocar(null, 'marte')).toBe('ficha');
    expect(aoFocar('camadas', 'marte')).toBe('ficha');
    expect(aoFocar('busca', 'titan')).toBe('ficha');
  });

  it('soltar a seleção fecha a ficha — e só a ficha', () => {
    expect(aoFocar('ficha', null)).toBeNull();
    expect(aoFocar('camadas', null)).toBe('camadas');
    expect(aoFocar(null, null)).toBeNull();
  });

  it('o ⚙ Ajustes resiste à seleção — o link ?ajustes=1&foco= é a razão', () => {
    // sem esta cláusula, uma configuração inteira num endereço perdia o
    // painel no instante em que o foco chegava
    expect(aoFocar('ajustes', 'hd48915')).toBe('ajustes');
    expect(aoFocar('ajustes', null)).toBe('ajustes');
    // os Créditos, abertos de dentro dele, resistem pela mesma razão
    expect(aoFocar('creditos', 'hd48915')).toBe('creditos');
  });
});

describe('5. os dois efeitos são do HOOK, e não do App', () => {
  it('a seleção→ficha e a travessia→fecha moram em useGavetas', () => {
    expect(HOOK).toContain('const alvo = escada.alvo ? chaveDoAlvo(escada.alvo) : null;');
    expect(HOOK).toContain('setGaveta((atual) => aoFocar(atual, alvo))');
    expect(HOOK).toContain('setGaveta(aoTravessar)');
  });

  it('o App só CONSOME o enum — nenhuma regra dele sobrou lá', () => {
    expect(APP).toContain('useGavetas(escada, phase, celular)');
    for (const regra of ['aoFocar', 'aoTravessar', 'aoAlternar', 'aoFechar']) {
      expect(APP, `${regra} voltou para o App`).not.toContain(regra);
    }
  });
});

describe('6. a QUARTA saída: arrastar a folha para baixo (item 62, 23/08)', () => {
  it('desce o bastante e mais para baixo do que para o lado ⇒ fecha', () => {
    // OS NÚMEROS SÃO LITERAIS, e isso é o dente (apertado em 24/08,
    // depois de o auditor sabotar a constante para 8 e os dezesseis
    // vereditos deste arquivo passarem verdes). Escrever o limiar em
    // função de si mesmo — `arrastoFecha(0, ARRASTO_QUE_FECHA_PX)` — não
    // mede número nenhum: prova só que a função lê a própria constante,
    // e segue verde com ela valendo 8 ou 800. O que o dono aprovou foi
    // um GESTO, e gesto se mede em pixels de tela.
    expect(arrastoFecha(0, 47)).toBe(false);
    expect(arrastoFecha(0, 48)).toBe(true);
    expect(arrastoFecha(10, 200)).toBe(true);
    // ...e a constante é o mesmo 48, escrito uma vez só
    expect(ARRASTO_QUE_FECHA_PX).toBe(48);
  });

  it('o que o DEDO anda são 64 px — a zona morta é comida antes', () => {
    // `arrastoFecha` recebe o que `mover` devolve, e `mover` já
    // DESCARTOU a zona morta do toque. O número que o polegar sente é a
    // soma dos dois, e é ele que o comentário da constante promete: 16
    // (zona morta do dedo) + 48 = 64 px, 7,6% da altura num aparelho de
    // 844. Sem esta conta, mexer na zona morta mudaria o gesto do dono
    // sem quebrar nada.
    const zonaMorta = limiarDeClique('touch');
    expect(zonaMorta).toBe(16);
    expect(zonaMorta + ARRASTO_QUE_FECHA_PX).toBe(64);
    // um dedo que desce 63 px NÃO fecha; 64 fecha
    expect(arrastoFecha(0, 63 - zonaMorta)).toBe(false);
    expect(arrastoFecha(0, 64 - zonaMorta)).toBe(true);
  });

  it('subir NUNCA fecha — a folha sai por baixo, não por cima', () => {
    expect(arrastoFecha(0, -200)).toBe(false);
    expect(arrastoFecha(0, 0)).toBe(false);
  });

  it('gesto que anda mais para o LADO não fecha — é rolar, ou um controle', () => {
    // a folha de Ajustes tem deslizantes e a fileira de alças rola em X:
    // descer 60 px enquanto anda 200 é qualquer coisa menos "fecha"
    expect(arrastoFecha(200, 60)).toBe(false);
    expect(arrastoFecha(-200, 60)).toBe(false);
    // ...e o empate também não fecha: quem fecha é o vertical DOMINANTE
    expect(arrastoFecha(60, 60)).toBe(false);
  });

  it('a mecânica é a da casa: o ArrastoDePonteiro, e nenhuma outra', () => {
    // o item 62 decidiu isto por escrito ("reusando o ArrastoDePonteiro"),
    // e o que o dedo anda de verdade são os 48 px MAIS a zona morta do
    // toque, que a classe come antes do primeiro passo
    expect(HOOK).toContain("import { ArrastoDePonteiro } from '../three/arrastoDePonteiro'");
    expect(HOOK).toContain('arrasto.mover(comoPonteiro(dedo), performance.now())');
    // e a decisão de desenho que o item deixou em aberto: só arma com a
    // rolagem NO TOPO, senão o mesmo gesto seria "rola" e "fecha"
    expect(HOOK).toContain('folha.scrollTop > 0');
  });

  it('escuta TOQUE, e não ponteiro — o navegador cancela o ponteiro', () => {
    // MEDIDO a 390×844 com dedo sintético: numa folha rolável o Chrome
    // manda `pointercancel` ~30 px depois do primeiro toque e assume a
    // rolagem; os `touchmove` do MESMO gesto continuam chegando. Escutar
    // ponteiro aqui é escutar um fluxo que morre antes do limiar.
    // O `touchstart` ganhou `{ passive: true }` em 24/08 e o parêntese de
    // fecho saiu daqui — mas tirar a pontuação sem pôr FRONTEIRA abriu um
    // buraco estreito: `comecar` virou PREFIXO, e um ouvinte ligado a um
    // `comecarNada` qualquer passava verde. A borda de palavra (`\b`)
    // cobra o nome inteiro e continua aceitando as opções depois dele.
    expect(HOOK).toMatch(/folha\.addEventListener\('touchstart', comecar\b/);
    // e este NUNCA precisou ceder: o fonte tem o parêntese, então o dente
    // fica exato. Afrouxar o que não quebrou é perder medida de graça.
    expect(HOOK).toContain("window.addEventListener('touchmove', mover)");
    expect(HOOK).not.toContain("addEventListener('pointermove'");
    // ...e o mouse fica de fora de graça: `touchstart` não existe para ele
    expect(HOOK).not.toContain("addEventListener('pointerdown'");
  });

  it('fecha "a mim", como as outras três saídas', () => {
    expect(HOOK).toContain('setGaveta((atual) => aoFechar(atual, gaveta))');
  });
});

describe('7. a ficha no celular: compacta/expandida (PLAN-UI.md §7, item 225)', () => {
  it('ABRIR — de outra gaveta, ou de nenhuma — sempre volta a compacta', () => {
    // a tabela do §7: "seleção de alvo com ficha fechada" e "alça Ficha
    // na barra" são a MESMA transição vista daqui — qualquer coisa que
    // não seja 'ficha' virando 'ficha'
    for (const anterior of [null, 'busca', 'camadas', 'ajustes', 'tempo'] as const) {
      expect(aoAbrirFicha(anterior, 'ficha', true), `${anterior} → ficha`).toBe(false);
      expect(aoAbrirFicha(anterior, 'ficha', false), `${anterior} → ficha`).toBe(false);
    }
  });

  it('TROCA DE ALVO com a ficha JÁ aberta — mantém o estado dos dois lados', () => {
    // §7: "troca de alvo com ficha aberta: compacta/expandida → mantém
    // o estado (conteúdo troca)" — `aoFocar` já mantinha `atual` em
    // 'ficha'; esta é a MESMA transição ('ficha' → 'ficha')
    expect(aoAbrirFicha('ficha', 'ficha', true)).toBe(true);
    expect(aoAbrirFicha('ficha', 'ficha', false)).toBe(false);
  });

  it('fechar ou trocar para outra gaveta não força nada — não é o que a regra decide', () => {
    expect(aoAbrirFicha('ficha', null, true)).toBe(true);
    expect(aoAbrirFicha('ficha', 'busca', false)).toBe(false);
  });

  it('o estado e as duas portas são do HOOK, expostas em Gavetas', () => {
    expect(HOOK).toContain('fichaExpandida,');
    expect(HOOK).toContain('alternarFichaExpandida,');
    expect(HOOK).toContain('definirFichaExpandida,');
    // §7: "rotação do aparelho / mesa → celular: zera quando `celular` muda"
    // — reação SEPARADA de `aoAbrirFicha`, porque `celular` não é `Gaveta`
    expect(HOOK).toContain('setFichaExpandida(false)');
  });

  it('o arrasto para baixo na EXPANDIDA recolhe — o mesmo gesto, outro efeito (Lote 5)', () => {
    // §7: "'Recolher', arrasto para baixo no topo da rolagem → compacta"
    // — o MESMO limiar da saída de sempre, só que quando a ficha está
    // EXPANDIDA o gesto recolhe em vez de fechar a gaveta
    expect(destinoDoArrasto(0, 48, 'expandida', false)).toBe('recolher');
    expect(destinoDoArrasto(0, 47, 'expandida', false)).toBe('voltar');
    expect(destinoDoArrasto(0, 48, 'compacta', false)).toBe('fechar');
  });

  it('o gesto SOBREVIVE à troca de estado que ele mesmo causa (C4)', () => {
    // expandir no meio do arrasto muda `fichaExpandida`; se o efeito do
    // gesto dependesse dela, o React desligaria os ouvintes no meio do
    // dedo e o arrasto morreria — o estado é lido por ref, na hora
    expect(HOOK).toMatch(/\}, \[celular, gaveta\]\);/);
    expect(HOOK).toContain('fichaExpandidaRef.current');
  });
});

describe('7b. a folha guiada pela alça: expandir para cima (C4 do plano de motion)', () => {
  it('só a ALÇA da COMPACTA expande, com o mesmo limiar da saída, espelhado', () => {
    // os números são literais pela mesma razão da seção 6: o gesto se
    // mede em pixels de tela, e o limiar novo é o de sempre para cima
    expect(destinoDoArrasto(0, -48, 'compacta', true)).toBe('expandir');
    expect(destinoDoArrasto(0, -47, 'compacta', true)).toBe('voltar');
    // mais para o lado do que para cima não é expandir
    expect(destinoDoArrasto(-200, -60, 'compacta', true)).toBe('voltar');
    // no CORPO da folha, subir é rolar ou nada — nunca expandir
    expect(destinoDoArrasto(0, -200, 'compacta', false)).toBe('voltar');
    // a expandida já está no topo; as outras gavetas não têm estado
    expect(destinoDoArrasto(0, -200, 'expandida', true)).toBe('voltar');
    expect(destinoDoArrasto(0, -200, null, true)).toBe('voltar');
  });

  it('pela alça, descer continua fechando (compacta e outras) e recolhendo (expandida)', () => {
    expect(destinoDoArrasto(0, 48, 'compacta', true)).toBe('fechar');
    expect(destinoDoArrasto(0, 48, null, true)).toBe('fechar');
    expect(destinoDoArrasto(0, 48, 'expandida', true)).toBe('recolher');
  });

  it('o dedo é seguido SEM curva: o deslocamento é conta, não animação', () => {
    // sem expansão: só para baixo, como sempre
    expect(deslocamentoDaFolha(30, null)).toBe(30);
    expect(deslocamentoDaFolha(-30, null)).toBe(0);
    // expandindo: a folha já tem a altura da expandida (he) e aparece com
    // a da compacta (hc) mais o que o dedo subiu — nunca além do topo
    expect(deslocamentoDaFolha(-60, { hc: 160, he: 400 })).toBe(180);
    expect(deslocamentoDaFolha(-500, { hc: 160, he: 400 })).toBe(0);
    // e o dedo que volta para baixo do começo leva a folha junto
    expect(deslocamentoDaFolha(20, { hc: 160, he: 400 })).toBe(260);
    // antes de a expandida pintar (a altura dela ainda não existe), a
    // compacta fica parada no lugar
    expect(deslocamentoDaFolha(-60, { hc: 160, he: null })).toBe(0);
  });
});

describe('8. a folha segue o dedo — o arrasto desenha, o SOLTAR decide (fix, 09/09)', () => {
  it('o MOVER só desenha (o deslocamento da conta pura, nunca uma decisão)', () => {
    expect(HOOK).toContain('folha.style.transform = `translateY(${deslocamentoDaFolha(dy, expansao)}px)`;');
  });

  it('a decisão saiu do MEIO do arrasto — fechar ali faria a folha sumir debaixo do dedo', () => {
    // a linha antiga (`mover` fechando sozinho) não pode sobrar…
    expect(HOOK).not.toContain('if (!arrastoFecha(dx, dy)) return;');
    // …e o SOLTAR decide com `destinoDoArrasto`, que usa o MESMO limiar
    expect(HOOK).toContain('destinoDoArrasto(dx, dy, fichaNoComeco, pelaAlca)');
  });

  it('a animação em curso é PARADA só quando o arrasto de verdade começa', () => {
    // uma animação WAAPI ativa (a entrada, ou uma saída revertendo) vence
    // estilo em linha enquanto corre — o mesmo motivo que a versão em CSS
    // tinha para desligar `animation` antes de escrever `transform` aqui;
    // `cancelar` (movimentoDaGaveta.ts) é quem para essa animação agora
    expect(HOOK).toContain('cancelar(folha);');
  });

  it('a folha que não fecha (ou só recolhe a ficha) volta ao repouso por WAAPI', () => {
    // limpa o inline que ela própria escreveu e anima do deslocamento
    // atual até o repouso — nem `translateY(0)` cru, nem temporizador
    expect(HOOK).toContain("folha.style.transform = '';");
    expect(HOOK).toMatch(/ir\(folha, de, REPOUSO,/);
  });

  it('a volta ao lugar usa a MESMA leitura de preferência da saída — não um segundo relógio', () => {
    // um único lugar lê a media query (`semMovimento`, mais acima neste
    // arquivo): duplicar o `matchMedia` aqui seria o segundo relógio que
    // o plano de motion proíbe
    expect(HOOK.match(/prefers-reduced-motion: reduce/g)?.length).toBe(1);
    expect(HOOK).toContain('semMovimento() ? 0 : duracao');
  });

  it('`touchcancel` e o segundo dedo RETORNAM, nunca fecham', () => {
    // um gesto abortado (pelo sistema, ou pela pinça) não é "solte e
    // confirme" — as duas saídas chamam `voltar()`, nunca `aoFechar`
    expect(HOOK).toContain("window.addEventListener('touchcancel', abortar);");
    expect(HOOK).not.toContain("window.addEventListener('touchcancel', soltar);");
  });
});

describe('9. a saída da folha é INTERROMPÍVEL (plano de motion, M1)', () => {
  it('quem sai andando é a gaveta que FECHA DE VERDADE — nos dois arranjos', () => {
    expect(gavetaQueSai('ficha', null, false)).toBe('ficha');
    // trocar de gaveta não é sair: o conteúdo troca no mesmo lugar
    expect(gavetaQueSai('ficha', 'busca', false)).toBe(null);
    // abrir a primeira também não
    expect(gavetaQueSai(null, 'busca', false)).toBe(null);
  });

  it('sem movimento a desenhar, a gaveta desmonta no MESMO commit', () => {
    // era aqui que o `?shot=1` fotografava um painel que já tinha fechado:
    // o CSS zera a animação, mas o nó ficava parado na tela esperando
    expect(gavetaQueSai('ficha', null, true)).toBe(null);
  });

  it('a duração e a curva da saída são PERGUNTADAS aos tokens — nunca um segundo relógio', () => {
    // a saída virou uma animação WAAPI (`ir`, movimentoDaGaveta.ts): a
    // duração/curva vêm de `--t-folha`/`--curva-folha`, os MESMOS tokens
    // que o CSS já declarava — copiar o número para cá seria o segundo
    // relógio que o plano de motion proíbe
    expect(HOOK).toContain("lerTokens(raiz, '--t-folha', '--curva-folha')");
  });

  it('as duas situações que zeram a saída são lidas na HORA da troca', () => {
    expect(HOOK).toContain("'(prefers-reduced-motion: reduce)'");
    expect(HOOK).toContain(
      "new URLSearchParams(window.location.search).has('shot')"
    );
  });

  it('reabrir antes do fim tira o `inert` — sem isso a folha volta viva e invisível', () => {
    expect(HOOK).toContain("if (no?.isConnected) no.removeAttribute('inert');");
  });

  it('a saída lê o transform ATUAL do nó, nunca um repouso presumido', () => {
    // é isso que faz reabrir no meio do caminho reverter sem pular
    // (aceite do C1): a próxima intenção parte de onde a saída estava
    expect(HOOK).toMatch(/ir\(\s*no,\s*'atual',/);
  });

  it('o `inert` é posto ANTES de ler o transform em curso', () => {
    const efeito = HOOK.slice(HOOK.indexOf('if (!saindo) return;'));
    expect(efeito.indexOf("setAttribute('inert'")).toBeLessThan(efeito.indexOf('ir('));
  });

  it('o cleanup da saída NÃO cancela a própria animação — é `ir` quem a sucede', () => {
    // cancelar aqui apagaria a posição que uma reabertura precisa herdar;
    // só o `inert` é desfeito à mão nesta limpeza
    const cleanup = HOOK.slice(
      HOOK.indexOf('return () => {', HOOK.indexOf('if (!saindo) return;')),
      HOOK.indexOf('[saindo]);')
    );
    expect(cleanup).not.toContain('cancelar(no)');
  });
});
