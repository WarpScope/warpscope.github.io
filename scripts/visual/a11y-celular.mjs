// Serve: dono — a perna do celular do a11y: o modo inteiro num aparelho, alças, folha e céu
// Custo: 0,0 min (dentro do a11y.mjs — uma corrida só)
// O JUIZ DO HUD DO CELULAR (item 62) — a perna de aparelho do `a11y.mjs`.
//
//   não se roda sozinho: quem o chama é `scripts/visual/a11y.mjs`
//
// POR QUE UM ARQUIVO. Esta perna nasceu dentro do `a11y.mjs` e o levou de
// 1.810 a 2.517 linhas — 546 delas em `julgarCelular`, com seis partes
// próprias, constantes próprias e um medidor próprio. Isso é um juiz
// dentro de um juiz, e o §11 do AGENTS diz o que fazer com um arquivo que
// acumulou assuntos: dividir na primeira mudança que o tocar, MOVENDO e
// não reescrevendo. As seis partes, os dois aparelhos, a leitura de tela
// e o vestir/despir do aparelho vieram inteiros, linha a linha.
//
// AS FERRAMENTAS COMUNS ENTRAM PELA PORTA (`conferir`, `medirCobertura` e
// o `PIN`), em vez de serem importadas de volta do `a11y.mjs`. O motivo é
// mecânico e não de gosto: o corpo do `a11y.mjs` RODA O JUIZ INTEIRO —
// importar dele criaria um ciclo cuja outra ponta é uma sessão de Chrome,
// e quem abrisse este arquivo direto rodaria o juiz completo sem pedir.
// `medirCobertura` e o `bate()` continuam existindo em UM lugar só, que
// era a condição da divisão.
//
// O CENSO CONTINUA UM, porque a corrida continua uma: os vereditos da
// perna do celular — contados NA CORRIDA, que é onde eles existem —
// somam-se aos do resto no mesmo `a11y`, e o preço
// (4,5 min desde a F5 do item 113) é o da sessão única — dividir a
// CHAMADA em duas custaria dois boots de Chrome para medir a mesma coisa.
import { dorme, esperarPor, passosDoConvite } from './chrome.mjs';

/** os aparelhos que este juiz abre — o comum e o pequeno */
const APARELHOS = [[390, 844], [320, 568]];

/** a fileira do pé, na ordem do mockup; a ficha é a quinta — SEMPRE na
 * fileira, e apagada (`disabled`, sem `data-abre-dialogo`, logo `null`)
 * enquanto não há seleção (Lote 9, pedido do dono: "no celular, a alça
 * Ficha fica esmaecida sem alvo, como na mesa") */
const ALCAS_COM_SELECAO = ['busca', 'camadas', 'tempo', 'ajustes', 'ficha'];
const ALCAS_SEM_SELECAO = [...ALCAS_COM_SELECAO.slice(0, -1), null];

/**
 * O QUE A TELA DO TELEFONE DIZ DE SI — uma leitura só, porque as
 * promessas são geométricas e têm de ser medidas no MESMO instante.
 */
const MEDIR_CELULAR = `(() => {
  const W = innerWidth, H = innerHeight;
  const cx = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  };
  const bate = (p, q) => Boolean(p && q && p.x < q.x + q.w && q.x < p.x + p.w
    && p.y < q.y + q.h && q.y < p.y + p.h);
  const fileira = document.querySelector('.atlas-alcas');
  const botoes = fileira ? [...fileira.querySelectorAll(':scope > .hud-btn')] : [];
  const alcas = botoes.map((b) => {
    const r = b.getBoundingClientRect();
    return {
      nome: b.getAttribute('data-abre-dialogo'),
      apagada: b.disabled,
      rotulo: b.textContent.trim(),
      topo: Math.round(r.top),
      alto: r.height,
    };
  });
  const linhas = new Set(alcas.map((a) => a.topo));
  const selo = cx('.atlas-selo');
  const caixaDaFileira = cx('.atlas-alcas');
  const seletor = document.querySelector('.controls-bar select');
  // A BARRA DE CIMA, e não um botão pelo NOME (item 61, 23/08). Ela
  // guardava o literal 'Partir', e o que importa nunca foi o rótulo: é a
  // BARRA que tem de estar encostada no topo, porque é a altura dela que
  // é o topo declarado do retângulo útil. Desde o item 61 ela pode
  // ter três botões (contexto + chips Ver o filme · Voo livre · Retomar,
  // Lote 4), e o último só existe com filme guardado — cobrar um nome
  // era cobrar uma composição, e a composição mudou.
  const barra = document.querySelector('.controls-bar');
  return {
    W, H,
    alcas,
    linhas: linhas.size,
    fileira: caixaDaFileira,
    // quanto a fileira MEDE por dentro: maior que a caixa = ela rola
    fileiraConteudo: fileira ? fileira.scrollWidth : null,
    // a alça ABERTA está visível dentro da fileira? (a fileira rola, e a
    // ficha — que abre sozinha — é a quinta, que nasce fora do quadro)
    alcaAbertaVisivel: (() => {
      const b = fileira && fileira.querySelector('[aria-expanded="true"]');
      if (!b || !caixaDaFileira) return null;
      const r = b.getBoundingClientRect();
      return r.left >= caixaDaFileira.x - 0.5
        && r.right <= caixaDaFileira.x + caixaDaFileira.w + 0.5;
    })(),
    dentro: Boolean(caixaDaFileira && caixaDaFileira.x >= -0.5
      && caixaDaFileira.x + caixaDaFileira.w <= W + 0.5
      && caixaDaFileira.y + caixaDaFileira.h <= H + 0.5),
    selo,
    cobreSelo: bate(caixaDaFileira, selo),
    // o relógio PERMANENTE do rodapé (o da mesa); o de dentro da gaveta é outro
    tempoNoRodape: cx('.atlas-rodape .relogio'),
    seletorVisivel: Boolean(seletor && seletor.getClientRects().length > 0),
    // A BARRA ENCOSTA NO TOPO DA TELA (item 61, 23/08). Era "está dentro
    // da tarja"; a tarja saiu do telefone, e a promessa que sobra é a que
    // sempre importou — que o topo declarado (SAIDA_FRACAO, em
    // retanguloDoAtlas) responda por UMA caixa encostada no alto, e não
    // por uma barra pendurada mais abaixo com céu morto acima dela. O CSS
    // a ancora em top: 0.4vh; 2% da altura é o dobro disso, folga para a
    // fonte de outra máquina.
    barraNoTopo: Boolean(barra && barra.getBoundingClientRect().top <= H * 0.02),
    // AS TARJAS NÃO PINTAM NADA AQUI — a prova direta da decisão do dono.
    // O que se mede é ALTURA e não presença: os dois nós continuam no
    // documento (o App.tsx os desenha sempre, e é a fatia 6 que os apaga
    // com display: none), e o que a decisão promete é que eles não comam
    // um pixel de tela. Somar as duas alturas responde às duas coisas de
    // uma vez — sumiram, e sumiram INTEIRAS.
    tarjaPx: ['.letterbox.top', '.letterbox.bottom']
      .reduce((soma, sel) => {
        const e = document.querySelector(sel);
        return soma + (e ? e.getBoundingClientRect().height : 0);
      }, 0),
    // ...e ela é UMA linha: duas cresceriam a base declarada em silêncio
    // só o que está DESENHADO: o seletor de qualidade continua no DOM
    // apagado por CSS (é duplicata do painel), e contá-lo daria uma
    // segunda "linha" no topo da tela que ninguém vê
    barraLinhas: barra
      ? new Set([...barra.querySelectorAll('.hud-btn')]
        .filter((b) => b.getClientRects().length > 0)
        .map((b) => Math.round(b.getBoundingClientRect().top))).size
      : 0,
    barraRotulos: barra
      ? [...barra.querySelectorAll('.hud-btn')]
        .filter((b) => b.getClientRects().length > 0)
        .map((b) => b.textContent.trim())
      : [],
    dialogos: [...document.querySelectorAll('[data-dialogo]')]
      .map((d) => d.getAttribute('data-dialogo')),
    folha: cx('[data-dialogo]'),
    folhaCobreSelo: bate(cx('[data-dialogo]'), selo),
    folhaCobreAlca: bate(cx('[data-dialogo]'), caixaDaFileira),
    folhaPct: (() => {
      const f = cx('[data-dialogo]');
      return f ? (f.w * f.h) / (W * H) * 100 : null;
    })(),
    folhaDentro: (() => {
      const f = cx('[data-dialogo]');
      return Boolean(f && f.x >= -0.5 && f.y >= -0.5 && f.x + f.w <= W + 0.5
        && f.y + f.h <= H + 0.5);
    })(),
  };
})()`;

// ============================================================
// O HUD DO CELULAR (item 62, 23/08) — a perna que NENHUM juiz tinha.
//
// Até aqui a casa media telefone em UM lugar só: `julgarAreaDaFicha`, que
// abre 390 e 320 px para conferir a ÁREA de um diálogo. Nada abria o modo
// inteiro num aparelho, e o pedido do dono é justamente o modo inteiro:
// *"podemos criar alternativas de controle menores e escondidos que
// expandam para celular"*.
//
// A EMULAÇÃO É DE APARELHO, e não de janela estreita: `mobile: true` no
// override de métricas (que é o que faz o `width=device-width` do
// `index.html` valer) e `setTouchEmulationEnabled` com cinco dedos. Uma
// janela de 390 px num Chrome de mesa continua sendo mesa para tudo que
// pergunte por toque, e o item 62 mexe justamente nos alvos de toque.
//
// A CONTA DE NAVEGAÇÕES É DESENHO, não pressa. Trocar o tamanho da tela
// NÃO exige recarregar — quem responde é o `matchMedia` do `useCelular`,
// e medir os dois aparelhos na mesma página é, de quebra, a prova de que
// o ouvinte existe (sem ele o HUD ficaria congelado no tamanho do boot).
// Só o `?ui=` exige navegação, porque a escala é lida da URL no boot.
// ============================================================

/** liga (ou desliga) o aparelho: métricas de celular e dedos de verdade */
async function vestirAparelho(s, w, h) {
  await s.send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: true,
  });
  await s.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
}

async function despirAparelho(s) {
  await s.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await s.send('Emulation.clearDeviceMetricsOverride');
}

/**
 * PARTE 1 — A FILEIRA EXISTE, E É UMA LINHA SÓ.
 *
 * As promessas, e cada uma responde a uma decisão escrita do item 62:
 *  1. QUATRO ALÇAS sem seleção e CINCO com — a ficha só se oferece quando
 *     há alvo, porque botão que não faz nada é pior que botão nenhum;
 *  2. TODAS SE DECLARAM (`data-abre-dialogo`), na ordem do mockup: sem
 *     isso o contrato do `dialogFocus` não as alcança e nenhuma das
 *     quatro promessas de diálogo pode ser cobrada;
 *  3. UMA LINHA SÓ. Duas linhas mudariam a altura da base declarada e
 *     MOVERIAM A CÂMERA no meio da sessão (a lição da `.free-hint`);
 *  4. O ALVO DE TOQUE de cada alça — 44 px no tamanho de fábrica, o
 *     mínimo que as duas plataformas pedem, e ele acompanha o `?ui=`;
 *  5. A FILEIRA NÃO COBRE O SELO, o mesmo `bate()` de `julgarAreaDaFicha`;
 *  6. A MÁQUINA DO TEMPO permanente saiu do rodapé (virou a alça ⏱) e o
 *     `<select>` de qualidade saiu da barra (é duplicata do painel);
 *  7. A BARRA DE CIMA encosta no TOPO da tela — ela é o topo declarado do
 *     retângulo útil, e NÃO HÁ TARJA por baixo dela: as duas faixas de
 *     cinema saíram do telefone em 24/08, por decisão dele em 23/08, e a imagem
 *     passou a ocupar a tela inteira;
 *  8. A DICA está FORA DO FLUXO, que é o que a deixa apagar sem dar pulo.
 */
export async function julgarCelular(s, { conferir, medirCobertura, PIN, trocarUiAoVivo }) {
  const ALVO_DE_TOQUE_PX = 44;

  /**
   * SOBE A ESCADA ATÉ O SISTEMA — o estado "sem seleção" pelo gesto do
   * visitante (F5a do item 113): Esc fecha a folha aberta PRIMEIRO
   * (diálogo come o Esc, contrato do dialogFocus) e depois sobe um
   * degrau por vez; no sistema não há seleção e a ficha não monta.
   */
  const subirAteOSistema = async () => {
    for (let i = 0; i < 6; i++) {
      const chegou = await s.js(
        "window.__director.escadaViva.degrau === 'sistema'"
        + " && !document.querySelector('[data-dialogo]')"
      );
      if (chegou) return;
      await s.teclar('Escape');
      await dorme(200);
      await s.assentar();
    }
  };

  // ---- PARTE 0: O CONVITE, QUE AGORA ABRE NO TELEFONE --------------
  // Até 2026-08-23 o convite do Atlas era PULADO em `pointer: coarse`, e
  // a razão escrita era verdadeira: "o gesto do meio é a RODA, que não
  // existe em tela de toque". Com a PINÇA existindo ela deixou de ser, e
  // o modo passa a se apresentar a quem chega de telefone. Os passos
  // (quatro até bfe3a929, 08/10; hoje lidos de `passosDoConvite.ts`) falam a língua do dedo, e cada um aponta um pedaço REAL da
  // dica do rodapé — que também trocou de gestos.
  //
  // ELE VEM PRIMEIRO de propósito: o convite abre na PRIMEIRA entrada, e
  // as partes 1 a 5 medem o estado de regime. Fechá-lo aqui com o
  // "entendi" grava `conviteAtlasVisto` e tira-o do caminho delas; no
  // fim da função o storage é limpo, porque o juiz do convite de MESA
  // (mais abaixo) precisa de uma primeira entrada de novo.
  await vestirAparelho(s, ...APARELHOS[0]);
  await s.js("window.localStorage.removeItem('viagem-prefs')");
  await s.ir(`atlas=1&${PIN}`);
  await dorme(300);
  const N_PASSOS = passosDoConvite('PASSOS_DO_CONVITE_DO_ATLAS_TOQUE');
  const convite = JSON.parse(await s.js(`JSON.stringify({
    linhas: [...document.querySelectorAll('.convite-texto-troca')].map((n) => n.innerText),
    veu: !!document.querySelector('.spotlight-mascara'),
  })`));
  // desde o convite em UM cartão com todas as linhas, não há passos, conta
  // nem véu: lê-se tudo de uma vez e o "entendi" fecha
  conferir(
    convite.linhas.length === N_PASSOS && !convite.veu,
    `convite no telefone: as ${N_PASSOS} linhas aparecem juntas, sem véu`
  );
  conferir(
    /toque num nome/i.test(convite.linhas[0]) && /duas vezes/i.test(convite.linhas[0])
      && /pinça/i.test(convite.linhas[1]) && /inclinam/i.test(convite.linhas[1]),
    `convite no telefone: os gestos são os do DEDO — "${convite.linhas.join('" · "')}"`
  );
  await s.js(`[...document.querySelectorAll('.convite-linha button')]
    .find((b) => b.textContent.trim() === 'entendi').click()`);
  await dorme(150);
  conferir(
    (await s.js("!!document.querySelector('.spotlight')")) === false,
    'convite no telefone: o "entendi" fecha, e as partes seguintes medem o regime'
  );

  // F5a (item 113): eram SEIS navegações (3 `?ui=` × 2 portas). O
  // aparelho já trocava ao vivo (matchMedia, ver o cabeçalho); agora a
  // ESCALA e a SELEÇÃO também: `focarNoCorpo` é o mesmo pouso do
  // `?foco=` (App.tsx: resolverFoco → escolherAlvo → focarNoCorpo) e o
  // Esc sobe a escada até o sistema, onde não há seleção. O boot-por-URL
  // da família é a primeira célula, com `?ui=` na porta.
  let bootou = false;
  for (const fator of [0.85, 1, 1.4]) {
    for (const [query, esperadas] of [
      ['atlas=1', ALCAS_SEM_SELECAO],
      ['foco=marte', ALCAS_COM_SELECAO],
    ]) {
      const comSelecao = esperadas.at(-1) === 'ficha';
      await vestirAparelho(s, ...APARELHOS[0]);
      if (!bootou) {
        await s.ir(`${query}&ui=${fator}&${PIN}`);
        bootou = true;
      } else {
        await trocarUiAoVivo(s, fator);
        if (comSelecao) {
          await s.js("window.__director.focarNoCorpo('mars')");
          await s.assentar();
        } else {
          await subirAteOSistema();
        }
      }
      for (const [w, h] of APARELHOS) {
        await vestirAparelho(s, w, h);
        await dorme(200);
        const m = await s.js(MEDIR_CELULAR);
        const onde = `${w}×${h}, ui = ${fator}, ${comSelecao ? 'com' : 'sem'} seleção`;
        conferir(
          JSON.stringify(m.alcas.map((a) => a.nome)) === JSON.stringify(esperadas),
          `alças (${onde}): ${m.alcas.length} na fileira, na ordem do mockup`
            + ` — ${m.alcas.map((a) => a.rotulo).join(' · ') || 'NENHUMA'}`
        );
        // A QUINTA SEM ALVO É APAGADA (Lote 9): está na fileira,
        // `disabled`, e por isso NÃO se declara com data-abre-dialogo —
        // não abre nada. As outras quatro, e a ficha com alvo, seguem se
        // declarando; a fileira tem cinco lugares nos dois estados.
        conferir(
          m.alcas.length > 0 && m.alcas.every((a) => a.nome || a.apagada),
          `alças (${onde}): todas se declaram com data-abre-dialogo (menos a apagada)`
        );
        conferir(
          m.alcas.length === 5 && m.alcas[4].apagada === !comSelecao,
          `alças (${onde}): a quinta (Ficha) ${comSelecao ? 'ATIVA com alvo' : 'APAGADA sem alvo'}`
        );
        conferir(
          m.linhas === 1 && m.dentro,
          `alças (${onde}): UMA linha só e dentro da tela — ${m.linhas} linha(s),`
            + ` fileira [${m.fileira ? [m.fileira.x | 0, m.fileira.y | 0, m.fileira.w | 0, m.fileira.h | 0].join(',') : 'ausente'}]`
        );
        const menor = Math.min(...m.alcas.map((a) => a.alto));
        conferir(
          menor >= ALVO_DE_TOQUE_PX * fator - 0.5,
          `alças (${onde}): a menor mede ${menor.toFixed(1)} px de alto ≥ alvo de toque`
            + ` ${(ALVO_DE_TOQUE_PX * fator).toFixed(1)} px`
        );
        conferir(
          m.selo !== null && !m.cobreSelo,
          `alças (${onde}): a fileira NÃO cobre o selo — selo`
            + ` [${m.selo ? [m.selo.x | 0, m.selo.y | 0, m.selo.w | 0, m.selo.h | 0].join(',') : 'ausente'}]`
        );
        conferir(
          m.tempoNoRodape === null || m.tempoNoRodape.h === 0,
          `alças (${onde}): a máquina do tempo saiu do rodapé — ela é a alça ⏱`
        );
        conferir(
          !m.seletorVisivel,
          `alças (${onde}): o <select> de qualidade saiu da barra — é duplicata do painel`
        );
        conferir(
          m.barraNoTopo && m.barraLinhas === 1,
          `alças (${onde}): a barra de cima ENCOSTA no topo e é UMA linha`
            + ` (${m.barraLinhas} linha(s): ${m.barraRotulos.join(' · ') || 'vazia'})`
            + ` — ela é o topo declarado do retângulo útil, e uma segunda`
            + ` linha moveria a câmera calada`
        );
        // A IMAGEM OCUPA A TELA INTEIRA (item 61, decisão do dono em
        // 23/08; o código pousou em 24/08). Esta é a prova que MEDE a
        // mudança: as duas tarjas de
        // cinema saíram do documento no telefone, e com elas os 9% de tela
        // que elas comiam. Na MESA elas ficam — quem as guarda lá é a
        // fatia 2, e o gate de mesa não passa por aqui.
        conferir(
          m.tarjaPx === 0,
          `alças (${onde}): NÃO HÁ TARJA no telefone — a imagem ocupa a tela`
            + ` inteira (${m.tarjaPx.toFixed(1)} px de faixa preta,`
            + ` ${(m.tarjaPx / m.H * 100).toFixed(2)}% da tela; eram 9,00%)`
        );
        // O ESTADO DE SEMPRE CABE INTEIRO. A fileira ROLA de propósito —
        // é a saída certa para a QUINTA alça e para o texto grande —,
        // mas a primeira tela que o visitante vê tem QUATRO alças num
        // aparelho comum no tamanho de fábrica, e ali nada pode nascer
        // cortado pela borda. Medido: eram 414 px de conteúdo em 390 de
        // tela, com o ⚙ Ajustes pela metade.
        if (w === 390 && fator === 1 && esperadas.length === 4) {
          conferir(
            m.fileiraConteudo <= m.fileira.w + 0.5,
            `alças (${onde}): as quatro cabem INTEIRAS — ${m.fileiraConteudo} px de`
              + ` conteúdo em ${m.fileira.w | 0} px de tela, sem rolar`
          );
        }
      }
    }
  }

  // ---- PARTE 2: A FOLHA DE BAIXO -----------------------------------
  // O `@media` converte as CINCO de uma vez, então as cinco são medidas —
  // a Ficha e o painel de Ajustes são as mais altas da casa, e o teto de
  // 48vh existe para elas. As promessas: a folha FLUTUA com 12 px de
  // margem lateral (decisão do dono, 13/09/2026 — era de borda a borda),
  // para ACIMA do selo e ACIMA da alça que a abriu, cabe na janela e não
  // passa de metade da tela (o teto que `julgarAreaDaFicha` já cobra para
  // a ficha, aqui cobrado para as cinco).
  const TETO_DA_FOLHA_PCT = 50;
  // F5a (item 113): um boot-por-URL (`?foco=` e `?ui=` na porta) e os
  // outros dois degraus de texto AO VIVO — a seleção sobrevive, e as
  // cinco folhas continuam abertas uma a uma pelo gesto de sempre.
  let bootouFolha = false;
  for (const fator of [0.85, 1, 1.4]) {
    await vestirAparelho(s, ...APARELHOS[0]);
    if (!bootouFolha) {
      await s.ir(`foco=marte&ui=${fator}&${PIN}`);
      bootouFolha = true;
    } else {
      await trocarUiAoVivo(s, fator);
    }
    for (const [w, h] of APARELHOS) {
      await vestirAparelho(s, w, h);
      await dorme(200);
      for (const nome of ['camadas', 'busca', 'tempo', 'ajustes', 'ficha']) {
        await s.js(`(() => {
          const b = document.querySelector('[data-abre-dialogo="${nome}"]');
          if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
        })()`);
        await dorme(200);
        const m = await s.js(MEDIR_CELULAR);
        const onde = `${nome}, ${w}×${h}, ui = ${fator}`;
        const r = (p) => (p ? `[${p.x | 0},${p.y | 0} ${p.w | 0}×${p.h | 0}]` : 'ausente');
        // UMA GAVETA POR VEZ: abrir a seguinte fecha a anterior, e é o
        // TIPO do estado que garante isso (`useGavetas`) — nunca um
        // `set` esquecido. Com cinco folhas de borda a borda, duas
        // abertas seriam uma pilha de cartões, não um HUD.
        conferir(
          m.dialogos.length === 1 && m.dialogos[0] === nome,
          `folha (${onde}): exatamente UMA aberta — ${m.dialogos.join(', ') || 'nenhuma'}`
        );
        conferir(
          m.folha !== null
            && Math.abs(m.folha.x - 12) < 1
            && Math.abs(m.W - (m.folha.x + m.folha.w) - 12) < 1,
          `folha (${onde}): flutuante — margem de 12 px — ${r(m.folha)} numa tela de ${m.W} px`
        );
        conferir(
          m.folha !== null && !m.folhaCobreSelo && !m.folhaCobreAlca,
          `folha (${onde}): NÃO cobre o selo ${r(m.selo)} nem a fileira ${r(m.fileira)}`
        );
        conferir(
          m.folhaDentro && m.folhaPct <= TETO_DA_FOLHA_PCT,
          `folha (${onde}): cabe na janela e ocupa ${m.folhaPct?.toFixed(1)}% da tela`
            + ` ≤ teto ${TETO_DA_FOLHA_PCT}%`
        );
        // A ALÇA ABERTA ESTÁ NA TELA. A fileira rola, e a ficha — que
        // abre SOZINHA a cada seleção — é a quinta: sem o
        // `scrollIntoView` do `useGavetas`, o visitante escolheria um
        // corpo, a folha subiria, e o botão que a fecha estaria fora do
        // quadro.
        conferir(
          m.alcaAbertaVisivel === true,
          `folha (${onde}): a alça que a abriu está VISÍVEL na fileira`
        );
      }
    }
  }

  // ---- PARTE 3: A FOLHA SOBE ---------------------------------------
  // SEM O PINO, e é a armadilha declarada deste juiz: `PIN` traz
  // `?shot=1`, e a fatia 7 zera TODA transição e TODA animação
  // (`.shot-mode * { animation: none !important }`). Medir a subida com o
  // pino seria medir a folha já parada e chamar isso de movimento. O que
  // fica solto é a ANIMAÇÃO; o relógio do céu vai pinado (`&jd=EPOCA`,
  // como no `atlas-smoke`), porque com ele andando o app nunca dá o
  // `pronto` e a abertura estoura o prazo de 180 s sem medir nada.
  //
  // TRÊS ESTADOS, 0 / 130 / 260 ms: fora da tela, no meio do caminho, e
  // em repouso. A amostragem é DE DENTRO da página (um `rAF` e dois
  // `setTimeout` gravando num vetor), porque medir daqui custaria uma ida
  // e volta de CDP por amostra — 10 a 20 ms de incerteza sobre uma
  // animação de 260.
  await vestirAparelho(s, ...APARELHOS[0]);
  await s.ir('atlas=1&jd=EPOCA');
  await dorme(300);
  await s.js(`(() => {
    window.__folha = [];
    // O RELÓGIO É O DA PRÓPRIA ANIMAÇÃO (getAnimations()[0].currentTime),
    // e não o de parede. Entre o clique e o primeiro quadro animado há um
    // render do React, um paint e o que a cena do Atlas estiver fazendo —
    // medido, isso custou de 0 a 130 ms conforme a carga, e a 18 quadros
    // por segundo (que é o que um aparelho emulado dá) uma grade de
    // parede põe as três amostras em qualquer lugar da animação. Perguntar
    // à animação em que ponto ELA está tira o escalonador da conta.
    const inicio = performance.now();
    const passo = () => {
      const d = document.querySelector('[data-dialogo]');
      if (d) {
        const a = d.getAnimations()[0];
        // A RECEITA É LIDA DA PRÓPRIA ANIMAÇÃO, enquanto ela existe: desde
        // o C1 do plano de motion quem move a folha é a Web Animations API
        // (useGavetas), e não um @keyframes — o estilo computado já não
        // tem animation nenhuma, e depois de terminar ela sai da lista.
        if (a && !window.__receita) {
          const tempo = a.effect.getTiming();
          window.__receita = { dur: tempo.duration, curva: tempo.easing };
        }
        const r = d.getBoundingClientRect();
        window.__folha.push([a ? Math.round(Number(a.currentTime)) : null,
          Math.round(r.top), Math.round(r.height)]);
      }
      if (performance.now() - inicio < 900) requestAnimationFrame(passo);
      else window.__folhaFim = true;
    };
    window.__folhaFim = false;
    window.__receita = null;
    document.querySelector('[data-abre-dialogo="camadas"]').click();
    requestAnimationFrame(passo);
    return true;
  })()`);
  // espera por ESTADO (item 76): o amostrador declara o próprio fim —
  // era um dorme(1400) por cima de uma varredura de 900 ms
  await esperarPor(s, 'window.__folhaFim === true', 5000);
  const subida = (await s.js('window.__folha')).filter((a) => a[0] !== null);
  const receita = await s.js('window.__receita');
  conferir(
    receita !== null && receita.dur === 260
      && receita.curva === 'cubic-bezier(0.22, 1, 0.36, 1)',
    `folha sobe: 260 ms com a curva da casa — ${receita?.dur} ms ${receita?.curva}`
  );
  /** a amostra cujo relógio DA ANIMAÇÃO está mais perto de `ms` */
  const em = (ms) => subida.reduce(
    (a, b) => (Math.abs(b[0] - ms) < Math.abs(a[0] - ms) ? b : a),
    subida[0]
  );
  const inicio = em(0);
  const meio = em(130);
  const fim = subida.find((a) => a[0] >= 260) ?? subida[subida.length - 1];
  const repouso = subida[subida.length - 1];
  const alto = repouso ? repouso[2] : 0;
  conferir(
    subida.length >= 8,
    `folha sobe: ${subida.length} amostras com o relógio da animação —`
      + ` a varredura mediu de verdade`
  );
  conferir(
    Boolean(inicio && repouso) && inicio[0] <= 60
      && inicio[1] >= repouso[1] + 0.7 * alto,
    `folha sobe: aos ${inicio?.[0]} ms ela está FORA da tela — topo ${inicio?.[1]} px`
      + ` contra ${repouso?.[1]} em repouso (altura ${alto})`
  );
  conferir(
    Boolean(meio) && meio[1] > repouso[1] + 1 && meio[1] < inicio[1] - 1,
    `folha sobe: aos ${meio?.[0]} ms ela está NO MEIO do caminho — topo ${meio?.[1]}`
      + ` px entre ${repouso?.[1]} e ${inicio?.[1]}`
  );
  conferir(
    Boolean(fim && repouso) && Math.abs(fim[1] - repouso[1]) <= 3,
    `folha sobe: aos ${fim?.[0]} ms ela já chegou — topo ${fim?.[1]} px contra`
      + ` ${repouso?.[1]} em repouso`
  );

  // ---- PARTE 4: AS QUATRO SAÍDAS -----------------------------------
  // A folha fecha pela PRÓPRIA ALÇA (o gatilho já é um interruptor), pelo
  // Esc (que vem de graça do `dialogFocus`), pelo TOQUE NO CÉU e — desde
  // 23/08, por decisão do dono — pelo ARRASTO PARA BAIXO. Sem pino,
  // porque a saída também é animada, e é ela que obriga o hook a existir:
  // o nó desmonta, e CSS nenhum anima um nó que já não está lá.
  await vestirAparelho(s, ...APARELHOS[0]);
  await s.ir('atlas=1&jd=EPOCA');
  await dorme(300);

  // a) A ALÇA — e a folha DESCE antes de sumir, com o nó segurado por
  //    `inert`: sem toque, sem foco, fora da árvore de quem ouve a tela
  await s.js(`(() => {
    window.__saida = [];
    document.querySelector('[data-abre-dialogo="camadas"]').click();
    setTimeout(() => {
      const t0 = performance.now();
      document.querySelector('[data-abre-dialogo="camadas"]').click();
      const passo = () => {
        const d = document.querySelector('[data-dialogo]');
        window.__saida.push([Math.round(performance.now() - t0),
          d ? Math.round(d.getBoundingClientRect().top) : null,
          d ? d.hasAttribute('inert') : null]);
        if (performance.now() - t0 < 700) requestAnimationFrame(passo);
        else window.__saidaFim = true;
      };
      requestAnimationFrame(passo);
    }, 500);
    window.__saidaFim = false;
    return true;
  })()`);
  // espera por ESTADO: o amostrador declara o próprio fim — era um
  // dorme(1600) por cima de 500 ms de espera + 700 ms de varredura
  await esperarPor(s, 'window.__saidaFim === true', 5000);
  const saida = await s.js('window.__saida');
  const descendo = saida.filter((a) => a[1] !== null);
  const sumiu = saida.filter((a) => a[1] === null);
  conferir(
    descendo.length >= 3 && descendo.every((a) => a[2] === true),
    `saída pela alça: o nó fica ${descendo.length} quadro(s) DESCENDO, todo o tempo`
      + ` com \`inert\` — sem toque, sem foco, fora da árvore de quem ouve`
  );
  conferir(
    descendo.length > 0 && sumiu.length > 0
      && descendo[descendo.length - 1][1] > descendo[0][1] + 20
      && sumiu[0][0] >= 200 && sumiu[0][0] <= 500,
    `saída pela alça: desce de ${descendo[0]?.[1]} a ${descendo[descendo.length - 1]?.[1]} px`
      + ` e some aos ${sumiu[0]?.[0]} ms (260 ms, a curva da casa)`
  );

  // b) O Esc — o mesmo `dialogFocus` de sempre, agora com a saída pela frente
  await s.js(`document.querySelector('[data-abre-dialogo="camadas"]').click()`);
  await dorme(250);
  const comEsc = await s.js(`document.querySelectorAll('[data-dialogo]').length`);
  await s.teclar('Escape');
  await dorme(500);
  const semEsc = await s.js(`document.querySelectorAll('[data-dialogo]').length`);
  conferir(
    comEsc === 1 && semEsc === 0,
    `saída pelo Esc: ${comEsc} folha aberta → ${semEsc} depois do Esc`
  );

  // c) O TOQUE NO CÉU — e a prova é de DOIS lados, porque um lado só não
  //    distingue "a regra funciona" de "o dedo caiu no vazio": o MESMO
  //    pixel, com a folha aberta, FECHA e não escolhe; sem folha aberta,
  //    ESCOLHE.
  //
  //    O ALVO É A ÂNCORA DE UM RÓTULO DESENHADO, e não o primeiro pixel
  //    com tinta do canvas. A varredura de pixel media o CANTO de uma
  //    letra — que pode ficar meia palavra longe do ponto contra o qual
  //    o hit-test compara (`alvoNoPonto`, raio de ~6% da tela) — e por
  //    isso reprovava sozinha sempre que a câmera mudava de
  //    enquadramento: a 390 px, com o retângulo útil do telefone, o
  //    rótulo mais alto da tela passou a ser outro e o canto dele caiu
  //    fora do raio. A âncora é o ponto que o produto usa, e as duas
  //    condições do hit-test (desenhado, opacidade ≥ 0,15) entram na
  //    escolha em vez de ficarem implícitas.
  //
  //    E O PONTO TEM DE SER CÉU DE VERDADE: a folha sobe até 48vh e a
  //    fileira ocupa o pé, então um rótulo perfeitamente desenhado pode
  //    estar ATRÁS deles — e aí o toque acerta o painel, não o canvas.
  //    Quem responde isso é `elementFromPoint`, com a folha JÁ ABERTA,
  //    que é o estado do primeiro dos três toques.
  //
  //    OS DOIS ESTADOS SÃO DOIS, e a escolha do ponto tem de respeitar
  //    isso — conserto de 24/08 (item 82). O candidato saía da lista de
  //    rótulos DESENHADOS com a folha JÁ ABERTA, e essa é a pergunta
  //    errada: com a folha aberta o retângulo dela é área reservada, e
  //    todo rótulo que encosta nela cede o lugar (item 56). O que o
  //    teste precisa é de um ponto que ESCOLHE com a folha fechada
  //    (segundo e terceiro toques) e que seja CÉU com a folha aberta
  //    (primeiro toque) — duas perguntas, dois estados. Então a lista se
  //    colhe ANTES de abrir, e a folha só decide se o ponto está livre.
  //
  //    E O DEDO NÃO PRECISA CAIR NO PIXEL DO NOME: o hit-test compara
  //    contra a âncora com um RAIO de ~6% da tela (`alvoNoPonto`), que a
  //    390×844 são ~23 px na horizontal e ~50 na vertical. Por isso cada
  //    âncora entra na lista com dois pontos ACIMA dela — bem dentro do
  //    raio, e é assim que um polegar de verdade acerta um nome que está
  //    encostado no topo de um painel. Sem isso, a prova exigia que
  //    houvesse um nome inteiro no céu livre acima da folha, e enquanto a
  //    tela carregava vinte nomes sempre havia; com a régua de
  //    relevância do item 82 a conta baixou, os nomes que restam se
  //    agrupam no sistema, e a folha de camadas (405 px de altura, topo
  //    a 327) cobre todos eles.
  const candidatosNoCeu = await s.js(`(() => JSON.stringify(
    window.__director.rotulos.alvos
      .filter((l) => l.desenhado === true && l.opacity >= 0.15)
      .flatMap((l) => [0, 20, 40].map((acima) => ({
        x: Math.round(l.x * innerWidth),
        y: Math.round(l.y * innerHeight) - acima,
        nome: l.name,
      })))
      .filter((l) => l.x > 0 && l.y > 0 && l.x < innerWidth - 1 && l.y < innerHeight - 1)
  ))()`);
  await s.js(`document.querySelector('[data-abre-dialogo="camadas"]').click()`);
  await dorme(300);
  const tinta = await s.js(`(() => {
    for (const l of ${candidatosNoCeu}) {
      const alvo = document.elementFromPoint(l.x, l.y);
      if (alvo && alvo.classList.contains('scene-canvas')) return l;
    }
    return null;
  })()`);
  if (!tinta) {
    conferir(false, 'toque no céu: nenhum rótulo desenhado sobre o canvas para tocar');
  } else {
    await s.clicar(tinta.x, tinta.y);
    // espera por ESTADO: a folha fecha (animada + desmonta); o "não
    // escolhe" é lido em seguida — se ela nunca fechar, o estouro deixa
    // a leitura reprovar
    await esperarPor(s, "document.querySelectorAll('[data-dialogo]').length === 0");
    // e o PRÓXIMO toque só sai depois da janela do TOQUE DUPLO: medido
    // em 30/08, sem esta separação os dois toques deste bloco caíam na
    // janela do duplo e viravam "voar" — o gesto errado. É espera de
    // SEMÂNTICA do gesto (dois toques SEPARADOS), não de estado.
    await dorme(400);
    const depoisDoToque = await s.js(`(() => ({
      folhas: document.querySelectorAll('[data-dialogo]').length,
      // O MARCADOR DA SELEÇÃO é a ALÇA DA FICHA, e não
      // escada.focoCorpoId: aquele campo só existe para corpo do
      // sistema solar, e metade dos nomes clicáveis do Atlas é ESTRELA
      // — a ficha delas abre pelo degrau, com o corpoId nulo. A alça é
      // o que o visitante vê, e ela nasce exatamente quando há alvo.
      alvo: (document.querySelector('[data-abre-dialogo="ficha"]') || {}).textContent || null,
    }))()`);
    conferir(
      depoisDoToque.folhas === 0 && depoisDoToque.alvo === null,
      `toque no céu com a folha aberta: FECHA e NÃO escolhe —`
        + ` ${depoisDoToque.folhas} folha(s), alvo ${depoisDoToque.alvo ?? 'nenhum'}`
    );
    await s.clicar(tinta.x, tinta.y);
    await s.assentar();
    const semFolha = await s.js(`(() => ({
      folhas: [...document.querySelectorAll('[data-dialogo]')]
        .map((d) => d.getAttribute('data-dialogo')),
      // O MARCADOR DA SELEÇÃO é a ALÇA DA FICHA, e não
      // escada.focoCorpoId: aquele campo só existe para corpo do
      // sistema solar, e metade dos nomes clicáveis do Atlas é ESTRELA
      // — a ficha delas abre pelo degrau, com o corpoId nulo. A alça é
      // o que o visitante vê, e ela nasce exatamente quando há alvo.
      alvo: (document.querySelector('[data-abre-dialogo="ficha"]') || {}).textContent || null,
    }))()`);
    conferir(
      semFolha.alvo !== null,
      `toque no céu SEM folha aberta: continua escolhendo ("${tinta.nome}") — alvo`
        + ` ${semFolha.alvo ?? 'nenhum'}`
    );
    // …e a FICHA é a exceção: ela é o painel da SELEÇÃO, não uma folha
    // que o visitante abriu. Sem esta cláusula o clique num nome
    // deixaria de escolher em quase todo instante do Atlas.
    conferir(
      semFolha.folhas.length === 1 && semFolha.folhas[0] === 'ficha',
      `toque no céu: a escolha abriu a FICHA do alvo, e ela é a EXCEÇÃO da`
        + ` regra — folhas: ${semFolha.folhas.join(', ') || 'nenhuma'}`
    );
    const antes = semFolha.alvo;
    await s.clicar(tinta.x, tinta.y);
    await s.assentar();
    const comFicha = await s.js(`(() => ({
      folhas: document.querySelectorAll('[data-dialogo]').length,
      // O MARCADOR DA SELEÇÃO é a ALÇA DA FICHA, e não
      // escada.focoCorpoId: aquele campo só existe para corpo do
      // sistema solar, e metade dos nomes clicáveis do Atlas é ESTRELA
      // — a ficha delas abre pelo degrau, com o corpoId nulo. A alça é
      // o que o visitante vê, e ela nasce exatamente quando há alvo.
      alvo: (document.querySelector('[data-abre-dialogo="ficha"]') || {}).textContent || null,
    }))()`);
    conferir(
      comFicha.folhas === 1 && comFicha.alvo !== null,
      `toque no céu com a FICHA aberta: ela NÃO fecha e o gesto continua`
        + ` escolhendo (era "${antes}", ficou "${comFicha.alvo}")`
    );
  }

  // d) O ARRASTO PARA BAIXO — a QUARTA saída (item 62, decisão do dono em
  //    23/08). É DEDO DE VERDADE: `Input.dispatchTouchEvent`, e não o
  //    `s.clicar` das outras provas, porque o gesto só arma em
  //    `pointerType === 'touch'` — com mouse, na mesma largura, arrastar
  //    sobre a folha é selecionar texto. Um teste que dispensasse o dedo
  //    provaria uma regra que o produto não tem.
  //
  //    E A PROVA É DE DOIS LADOS, como a do toque no céu: um arrasto CURTO
  //    (dentro da zona morta mais o limiar) tem de deixar a folha aberta,
  //    senão "fecha" seria só "encostou". O limiar é 48 px devolvidos por
  //    `mover`, e a zona morta do dedo come 16 antes do primeiro passo.
  const arrastarNaFolha = async (percurso, passos = 12) => {
    const r = await s.js(`(() => {
      const f = document.querySelector('[data-dialogo]');
      if (!f) return null;
      const b = f.getBoundingClientRect();
      return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + 12) };
    })()`);
    if (!r) return;
    await s.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }],
    });
    for (let n = 1; n <= passos; n++) {
      await s.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: r.x, y: r.y + Math.round((percurso * n) / passos) }],
      });
    }
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    // a ESPERA é de quem chama (F5b do item 113): o fecho espera o
    // ESTADO "folha sumiu"; as provas NEGATIVAS ("fica aberta") seguem
    // com dorme — para "NADA acontece" não há predicado, e esperar é o
    // que fortalece a prova (a doutrina do esperarPor, chrome.mjs)
  };
  await s.js(`document.querySelector('[data-abre-dialogo="camadas"]').click()`);
  await dorme(300);
  await arrastarNaFolha(45, 3);
  await dorme(600); // prova NEGATIVA: "encostar não é fechar" — sem predicado de nada-aconteceu
  const depoisDoCurto = await s.js(`document.querySelectorAll('[data-dialogo]').length`);
  conferir(
    depoisDoCurto === 1,
    `arrasto CURTO (45 px) na folha: ela FICA aberta —`
      + ` ${depoisDoCurto} folha(s). Encostar não é fechar`
  );
  await arrastarNaFolha(180);
  // espera por ESTADO: a folha desce animada (~260 ms) e DESMONTA — o
  // estouro deixa a leitura de baixo reprovar, que é o veredito certo
  await esperarPor(s, "document.querySelectorAll('[data-dialogo]').length === 0");
  const depoisDoArrasto = await s.js(`document.querySelectorAll('[data-dialogo]').length`);
  conferir(
    depoisDoArrasto === 0,
    `saída pelo ARRASTO PARA BAIXO (180 px de dedo): ${depoisDoCurto} folha aberta →`
      + ` ${depoisDoArrasto} — a QUARTA saída, com o ArrastoDePonteiro da casa`
  );
  // …e SUBIR não fecha: a folha sai por baixo, nunca por cima.
  await s.js(`document.querySelector('[data-abre-dialogo="camadas"]').click()`);
  await dorme(300);
  await arrastarNaFolha(-180);
  await dorme(600); // prova NEGATIVA: subir não fecha — sem predicado de nada-aconteceu
  const depoisDeSubir = await s.js(`document.querySelectorAll('[data-dialogo]').length`);
  conferir(
    depoisDeSubir === 1,
    `arrasto para CIMA (180 px) na folha: ela FICA aberta — ${depoisDeSubir} folha(s)`
  );
  await s.teclar('Escape');
  await dorme(400);

  // ---- A QUEBRA: o CSS e o TypeScript viram celular no MESMO pixel ----
  // `LARGURA_DO_CELULAR_PX` é 760, e o `@media` repete o literal porque
  // media query não lê `var()`. O lado do TypeScript é a PRESENÇA da
  // fileira (quem a desenha é o `useCelular`); o lado do CSS é o teto de
  // tela dos diálogos, que a fatia 9 aperta a 48svh. Ele é a MESMA
  // variável que governa a altura da folha — até 23/08 a fatia 9 escrevia
  // um `max-height` literal ao lado dela, e o que esta prova lia era o
  // 52vh da fatia 6, que no telefone não governava nada. Os dois têm de
  // virar no mesmo pixel: uma faixa em que um diz celular e o outro diz
  // mesa é a fileira no pé com a barra de controles inteira em cima.
  const TETO_DE_TELA_DO_CELULAR = '48svh';
  await s.ir(`atlas=1&${PIN}`);
  for (const [largura, esperado] of [[760, true], [761, false]]) {
    await vestirAparelho(s, largura, 844);
    await dorme(200);
    const q = await s.js(`(() => ({
      fileira: Boolean(document.querySelector('.atlas-alcas')),
      teto: getComputedStyle(document.querySelector('.hud-root'))
        .getPropertyValue('--teto-dialogo-tela').trim(),
    }))()`);
    const tetoDeCelular = q.teto === TETO_DE_TELA_DO_CELULAR;
    conferir(
      q.fileira === esperado && tetoDeCelular === esperado,
      `a quebra de 760 px (janela de ${largura}): TypeScript diz`
        + ` ${q.fileira ? 'celular' : 'mesa'} e o CSS diz`
        + ` ${tetoDeCelular ? 'celular' : 'mesa'} (--teto-dialogo-tela: ${q.teto})`
    );
  }

  // ---- PARTE 5: O CÉU ----------------------------------------------
  // A SEGUNDA FAIXA DECLARADA. Até 2026-08-23 o retângulo útil tinha uma
  // só (`LARGURA_UTIL_MINIMA_PX`, 768 px para cima) e o telefone era
  // registro: a câmera recuava pela base de MESA — o selo grande, a
  // máquina do tempo e os dois degraus dela, todos disparados numa tela
  // de 390 px — por um rodapé que a fatia 9 já tinha desmontado. Agora o
  // ramo do celular tem TRÊS frações próprias — as mesmas três que
  // `retanguloDoAtlas` declara ("AS TRÊS FRAÇÕES SÃO MEDIDAS") —, e elas
  // são COBRADAS aqui, nos seis cantos da faixa: dois aparelhos × três
  // `?ui=`. (Eram quatro até 24/08, quando a tarja de cima saiu do
  // telefone e levou a fração dela junto.)
  //
  // O QUE ESTA PROVA MEDE, e o que ela NÃO mede: ela cobra declarado ≥
  // medido, que é a promessa de que nada do alvo cai atrás do HUD. O
  // ganho de céu é o outro lado — `medirCobertura` imprime os dois
  // números em cada canto, e a meta do item 62 (≥ 75% a 390, ≥ 70% a
  // 320) é conferida logo abaixo, no tamanho de fábrica.
  //
  // A META NÃO SUBIU quando as tarjas saíram do telefone (24/08), e é
  // decisão declarada: elas moveram esta régua 0,8 ponto a 390 e ZERO a
  // 320, porque moravam dentro de faixas que outras peças já definiam.
  // Subir a meta para raspar os 81,0% medidos seria pinar a altura da
  // DICA DOS GESTOS — que é texto, e muda de máquina para máquina — em
  // nome de uma obra que não foi essa. Quem pina a obra é a prova da
  // IMAGEM, logo abaixo, e ela é exata: zero pixel de tarja.
  const META_DO_CEU = { 390: 75, 320: 70 };
  // F5a (item 113): eram SEIS navegações para variar `?ui=` e aparelho —
  // um boot-por-URL na primeira célula e o resto AO VIVO.
  let bootouCeu = false;
  for (const fator of [0.85, 1, 1.4]) {
    for (const [w, h] of APARELHOS) {
      await vestirAparelho(s, w, h);
      if (!bootouCeu) {
        await s.ir(`atlas=1&ui=${fator}&${PIN}`);
        bootouCeu = true;
      } else {
        await trocarUiAoVivo(s, fator);
      }
      await dorme(200);
      await medirCobertura(s, `celular ${w}×${h}, ui = ${fator}`, true, fator);
    }
  }
  // A META, no TAMANHO DE FÁBRICA e com a dica NA TELA — ou seja, o pior
  // instante do pior estado, contando até o que a declaração não paga.
  // Foi assim que os 42% e os 18% de antes foram medidos (item 62), e
  // comparar de outro jeito seria trocar a régua no meio da conta.
  // F5a: UM boot (que traz a dica de volta à tela — ela é marca de
  // documento novo e apaga no primeiro arrasto); o aparelho pequeno
  // entra ao vivo, sem gesto no meio, então a dica segue na tela.
  let bootouMeta = false;
  for (const [w, h] of APARELHOS) {
    await vestirAparelho(s, w, h);
    if (!bootouMeta) {
      await s.ir(`atlas=1&${PIN}`);
      bootouMeta = true;
    }
    await dorme(200);
    const c = await s.js(`(() => {
      const H = innerHeight;
      const cx = (sel) => {
        const e = document.querySelector(sel);
        if (!e) return 0;
        const b = e.getBoundingClientRect();
        return b.height === 0 ? 0 : b;
      };
      // O SELO MUDOU DE CANTO (item C1, relatório de UI de 09/09): ele
      // saiu do PÉ da tela — onde entrava em base, acima da fileira —
      // e desceu para logo abaixo da barra de cima, então agora é o
      // TOPO quem o mede. O free-hint saiu de vez da Atlas (item A1.3):
      // não é mais nem topo nem base, então some sozinho da lista pelo
      // mesmo filter(Boolean) que já cobre qualquer seletor ausente.
      const topo = Math.max(...['.controls-bar', '.atlas-selo', '.letterbox.top']
        .map(cx).filter(Boolean).map((b) => b.bottom / H));
      const base = Math.max(...['.atlas-alcas', '.letterbox.bottom']
        .map(cx).filter(Boolean).map((b) => (H - b.top) / H));
      return { pct: (1 - topo - base) * 100, util: window.__director.retanguloUtil };
    })()`);
    conferir(
      c.pct >= META_DO_CEU[w],
      `o CÉU a ${w}×${h}: ${c.pct.toFixed(1)}% da tela livre de HUD ≥ meta`
        + ` ${META_DO_CEU[w]}% (declarado à câmera:`
        + ` ${((1 - c.util.topo - c.util.base) * 100).toFixed(1)}%)`
    );
    // A IMAGEM OCUPA A TELA INTEIRA — e esta é a régua que MEDE a decisão
    // do dono de 23/08, porque a de cima não mede. O "céu livre de HUD"
    // toma a FAIXA inteira de cada borda, e as tarjas moravam DENTRO de
    // faixas que outras peças já definiam (embaixo a dica dos gestos; a
    // 320 px, em cima, a própria barra): tirá-las moveu aquele número de
    // 80,2% para 81,0% a 390 e de 72,0% para 72,0% a 320 — quase nada,
    // enquanto 9% da tela deixavam de ser pintados de PRETO. O que mudou
    // é PINTURA, então a régua é pintura: quanto da tela as duas faixas
    // opacas cobrem. Era 9,00% nos dois aparelhos (4,5vh + 4,5vh); é zero.
    const img = await s.js(`(() => {
      const H = innerHeight;
      const preta = ['.letterbox.top', '.letterbox.bottom'].reduce((soma, sel) => {
        const e = document.querySelector(sel);
        return soma + (e ? e.getBoundingClientRect().height : 0);
      }, 0);
      return { pct: (1 - preta / H) * 100, px: preta };
    })()`);
    conferir(
      img.pct === 100,
      `a IMAGEM a ${w}×${h}: ocupa ${img.pct.toFixed(1)}% da tela —`
        + ` ${img.px.toFixed(1)} px de tarja preta (eram 9,00% da tela até 24/08)`
    );
  }
  // A FRESTA de 761 a 767 px — o que sobra entre as duas faixas
  // declaradas. Ali o `@media` ainda diz mesa (é `max-width: 760px`) e a
  // janela já é estreita demais para a declaração de mesa não pagar os
  // três degraus. Continua REGISTRO, e continua nomeada.
  await vestirAparelho(s, 764, 844);
  await s.ir(`atlas=1&${PIN}`);
  await dorme(200);
  await medirCobertura(s, 'a FRESTA entre as duas faixas (761–767)', false);
  // o convite de MESA precisa de uma primeira entrada, e a parte 0
  // gravou `conviteAtlasVisto` neste perfil
  await s.js("window.localStorage.removeItem('viagem-prefs')");

  // ---- PARTE 6: A GAVETA DO TEMPO POR DENTRO (pedido do dono, 08/09) --
  // As partes 1 e 2 só medem a folha por FORA (moldura, cobertura); por
  // dentro, nunca — a gaveta podia perder um controle e nenhum juiz
  // veria. Desde 20/11 a folha é o relógio do Atlas com o painel sempre
  // aberto: conta o instante escrito e os seis controles dele (▶/⏸, a
  // régua de velocidade, Recuar/Avançar, Voltar ao presente quando não
  // está ao vivo, Retrato de 2026) e cobra o Esc que o contrato genérico
  // do `dialogFocus` só roda em tela de mesa — nunca em aparelho, aqui.
  // A folha é aberta PAUSADA, que é o estado em que os seis existem.
  await vestirAparelho(s, ...APARELHOS[0]);
  await s.ir(`atlas=1&${PIN}`);
  await s.js('window.__director.voltarAEpoca()');
  await s.js(`(() => {
    const b = document.querySelector('[data-abre-dialogo="tempo"]');
    b.focus();
    b.click();
  })()`);
  await dorme(200);
  const gaveta = await s.js(`(() => {
    const d = document.querySelector('[data-dialogo="tempo"]');
    if (!d) return null;
    const tem = (sel) => d.querySelectorAll(sel).length;
    return {
      data: (d.querySelector('.relogio-hora time') || {}).textContent || '',
      controles: {
        tocar: tem('.relogio-play'),
        regua: tem('input[type=range]'),
        sentido: tem('.relogio-sentido button'),
        presente: tem('.relogio-agora'),
        retrato: tem('.relogio-epoca'),
      },
    };
  })()`);
  conferir(
    Boolean(gaveta) && gaveta.data.trim().length > 0
      && JSON.stringify(gaveta.controles)
        === JSON.stringify({ tocar: 1, regua: 1, sentido: 2, presente: 1, retrato: 1 }),
    'celular · gaveta do tempo: instante + ▶/⏸, régua, Recuar/Avançar, presente e retrato'
      + ` — instante "${gaveta && gaveta.data.trim()}", ${JSON.stringify(gaveta && gaveta.controles)}`
  );
  await s.teclar('Escape');
  // ESPERA MEDIDA e não `dorme` fixo: o fechamento e a devolução do foco
  // vêm do MESMO `dialogFocus`, mas depois de uma corrida longa (esta
  // gaveta é a PARTE 6, ao final de centenas de navegações) 150 ms fixos
  // já flutuaram numa corrida — o poll espera o sinal de verdade.
  await esperarPor(s, "!document.querySelector('[data-dialogo=\"tempo\"]')", 3000);
  await dorme(100);
  const depoisDoEsc = await s.js(`(() => {
    const d = document.querySelector('[data-dialogo="tempo"]');
    const g = document.querySelector('[data-abre-dialogo="tempo"]');
    return { fechou: !d || d.getClientRects().length === 0, devolveu: document.activeElement === g };
  })()`);
  conferir(
    depoisDoEsc.fechou && depoisDoEsc.devolveu,
    'celular · gaveta do tempo: Esc fecha a folha e o foco volta à alça'
  );

  await despirAparelho(s);
}
