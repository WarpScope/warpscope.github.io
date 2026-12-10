// ============================================================
// O "?" DE AJUDA — átomo extraído do redesenho do painel de Ajustes
// (05/09) para servir também a gaveta de Camadas (06/09, pedido do
// dono: "aplica o mesmo padrão no painel de Camadas"). Um botão, uma
// dica que aparece no hover/foco e, só no TOQUE, fixa no clique — e
// agora só há UM lugar que sabe desenhar isso, não dois.
//
// O ESTADO (qual dica está presa) continua morando em quem chama —
// `useDicaPresa` — porque fixar uma tem de apagar a de cima. Desde 10/12
// o pino é um só no app inteiro (cada painel é um dono dele), e os termos
// do glossário dividem com o "?" a mesma caixa (`CaixaDaDica`, abaixo).
//
// A DICA FLUTUA (primeira leva do relatório de UI (09/09), pedido do
// dono: "flutuar por cima, nunca
// empurrar o layout") — antes ela media espaço na LINHA (um bloco que
// abria embaixo do rótulo, `flex-wrap`); agora é `createPortal` direto
// em `document.body`, `position: fixed`, sempre por cima de tudo. Fica
// SEMPRE MONTADA, com o atributo `hidden` quando fechada — não some do
// DOM — porque o `aria-controls` do botão tem de continuar apontando
// para um id que existe (regra do axe); quem esconde e mostra é o
// `hidden`, nunca `display` (ver o comentário de `.hud-dica`,
// 08-ajustes.css).
//
// ABERTA = hover (só mouse — toque não deixa hover preso) OU foco OU
// presa. O CLIQUE SÓ ALTERNA `presa` NO TOQUE (design do dono, 09/09,
// `hoverCapaz` abaixo — `matchMedia('(hover: hover)')`, uma vez por
// componente): em quem tem mouse ele é NO-OP além do foco padrão do
// `<button>` — a caixa já mostra por `foco`. Antes o clique prendia em
// QUALQUER dispositivo, e era o bug relatado pelo dono: a dica presa por
// mouse nunca soltava sozinha (cada linha do painel solta
// `stopPropagation()` no próprio clique, e o "clique fora fecha" do
// diálogo nunca a alcançava). No toque, o clique segue alternando
// `presa` e SEMPRE solta o `foco` local: sem isso, o segundo toque/Enter
// de quem chegou pelo teclado não fechava de verdade — o foco continuava
// no botão e reabria a caixa sozinha. O Esc (via `aoTeclarEsc`, em quem
// chama) solta a dica pelo `presa` — só existe pino a soltar no toque;
// em quem tem mouse o Esc vai direto fechar o painel, sem estágio do
// meio. O ajuste de estado logo no corpo do componente, amarrado a
// `presa`, solta hover/foco junto sempre que `presa` cai — por Esc, por
// outro "?" tomar o lugar, ou pelo toque fora (um `pointerdown` em
// CAPTURA no `document`, `hooks/useDicaPresa.ts`, imune ao
// `stopPropagation()` da bolha) — para a caixa sumir de vez mesmo com o
// dedo/mouse ainda em cima do botão (só reaparece ao sair e voltar).
//
// A POSIÇÃO é `posicionarDica` (`hooks/useDicaPresa.ts`), a conta pura
// por trás disto; aqui só mora a leitura do DOM (o retângulo do botão,
// do painel mais próximo e da janela) que ela precisa.
// ============================================================
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { posicionarDica, soltarDicaPresa } from '../hooks/useDicaPresa';
import { t } from '../lib/idioma';
import { escalaDaUi } from '../lib/uiScale';

// A CAIXA DA VEZ (10/12) — uma VISÍVEL no app inteiro, mesmo entre caixas
// abertas por hover/foco (que não passam pelo pino): a última que abriu
// é a da vez; um "?" focado pelo teclado se esconde quando um termo abre
// sob o mouse, e volta se ainda estiver focado quando o termo fechar
// (`null` = ninguém da vez, cada caixa aberta mostra a si mesma).
let caixaDaVez: string | null = null;
const ouvintesDaVez = new Set<() => void>();
function trocarCaixaDaVez(nova: string | null) {
  if (caixaDaVez === nova) return;
  caixaDaVez = nova;
  for (const ouvinte of ouvintesDaVez) ouvinte();
}
function assinarCaixaDaVez(ouvinte: () => void) {
  ouvintesDaVez.add(ouvinte);
  return () => {
    ouvintesDaVez.delete(ouvinte);
  };
}

/**
 * A CAIXA DA DICA — o portal, a posição e o `hidden`, num lugar só: o "?"
 * abaixo e os termos do glossário (`components/Glossario.tsx`, 10/12)
 * desenham a MESMA caixa. Quem decide `aberta`/`presa` é quem chama; a
 * âncora é o botão que a abriu. `titulo` (o termo do glossário) entra
 * antes do texto, que mora em `.hud-dica-corpo` (o que sobe na entrada);
 * `data-lado` diz se a caixa caiu abaixo ou acima da âncora, para a
 * cortina dourada (08-ajustes.css) saber de onde desenrola.
 */
export function CaixaDaDica({
  id,
  ancora,
  aberta: abertaPedida,
  presa,
  titulo,
  children,
}: {
  /** sufixo do `id` da caixa — o mesmo que o `aria-controls` do botão aponta */
  id: string;
  ancora: RefObject<HTMLElement | null>;
  aberta: boolean;
  presa: boolean;
  titulo?: ReactNode;
  children: ReactNode;
}) {
  const dicaRef = useRef<HTMLDivElement>(null);
  const eu = useId();
  const daVez = useSyncExternalStore(
    assinarCaixaDaVez,
    () => caixaDaVez === null || caixaDaVez === eu,
    () => true
  );
  const aberta = abertaPedida && daVez;

  // UMA CAIXA POR VEZ: abrir por hover ou foco solta a presa de qualquer
  // outro dono (um termo preso não divide a tela com um "?" sob o mouse)
  useEffect(() => {
    if (abertaPedida && !presa) soltarDicaPresa();
  }, [abertaPedida, presa]);

  // ...e quem abre por último é a da vez — layout effect, para a troca
  // acontecer antes da pintura (nunca um quadro com duas caixas)
  useLayoutEffect(() => {
    if (!abertaPedida) return undefined;
    trocarCaixaDaVez(eu);
    return () => {
      if (caixaDaVez === eu) trocarCaixaDaVez(null);
    };
  }, [abertaPedida, eu]);

  // A POSIÇÃO — layout effect: corre ANTES da pintura, senão a caixa
  // pisca um quadro no canto errado (`top`/`left` de nascença são 0/0).
  useLayoutEffect(() => {
    if (!aberta) return;
    const botao = ancora.current;
    const caixa = dicaRef.current;
    if (!botao || !caixa) return;
    const posicionar = () => {
      const ancoraRet = botao.getBoundingClientRect();
      const painel = botao.closest('.hud-dialogo');
      const limite = painel
        ? painel.getBoundingClientRect()
        : {
            top: 0,
            left: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
            width: window.innerWidth,
            height: window.innerHeight,
          };
      const janela = { largura: window.innerWidth, altura: window.innerHeight };
      const pxPorRem = 16 * escalaDaUi();
      // 1ª passada: só a LARGURA (não depende da altura) — aplicada
      // ANTES de medir, senão a caixa "larga demais" mediria uma altura
      // que a quebra de linha de verdade, na largura final, nunca tem.
      caixa.style.width =
        `${posicionarDica({ ancora: ancoraRet, limite, caixa: { largura: 0, altura: 0 }, janela, pxPorRem }).largura}px`;
      // 2ª passada: agora a altura medida é a de verdade.
      const { top, left, largura } = posicionarDica({
        ancora: ancoraRet,
        limite,
        caixa: { largura: caixa.offsetWidth, altura: caixa.offsetHeight },
        janela,
        pxPorRem,
      });
      caixa.style.top = `${top}px`;
      caixa.style.left = `${left}px`;
      caixa.style.width = `${largura}px`;
      caixa.dataset.lado = top < ancoraRet.top ? 'acima' : 'abaixo';
    };
    posicionar();
    window.addEventListener('resize', posicionar);
    window.addEventListener('scroll', posicionar, true);
    return () => {
      window.removeEventListener('resize', posicionar);
      window.removeEventListener('scroll', posicionar, true);
    };
  }, [aberta, ancora]);

  return createPortal(
    <div
      ref={dicaRef}
      id={`hud-dica-${id}`}
      role="tooltip"
      hidden={!aberta}
      className={'hud-dica' + (presa ? ' presa' : '')}
    >
      {titulo != null && <p className="hud-dica-titulo">{titulo}</p>}
      <div className="hud-dica-corpo">{children}</div>
    </div>,
    document.body
  );
}

/**
 * ABERTA = hover (só mouse) OU foco OU presa — a regra do "?" e dos termos
 * do glossário, num lugar só (os termos a usam por `<AberturaDaDica>`,
 * abaixo: este arquivo só exporta componentes, regra do fast refresh). `atrasoMs` é a intenção do hover: o termo
 * espera um pouco (varrer um parágrafo com o mouse não pisca caixas); o
 * "?" abre na hora. Sair fecha na hora (a caixa não recebe ponteiro).
 */
function useAberturaDaDica(presa: boolean, atrasoMs = 0) {
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const espera = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(espera.current), []);
  // `presa` CAINDO solta hover/foco JUNTO (Esc, outro "?" tomando o
  // pino, ou o clique fora que o painel já trata) — senão a caixa
  // reapareceria sozinha por hover velho. É o ajuste de estado a partir
  // de uma PROP que o próprio React recomenda fazer DURANTE A
  // renderização, não num `useEffect` (evita o "cascading render" de um
  // `setState` dentro de efeito, e o `eslint-plugin-react-hooks` cobra
  // isso): compara com a `presa` do passe anterior e, se ela caiu,
  // zera as duas no mesmo passe — nunca um quadro com a caixa aberta à
  // toa.
  const [presaAnterior, setPresaAnterior] = useState(presa);
  if (presa !== presaAnterior) {
    setPresaAnterior(presa);
    if (!presa) {
      setHover(false);
      setFoco(false);
    }
  }
  const aberta = hover || foco || presa;
  const eventos = {
    onPointerEnter: (evento: PointerEvent<HTMLElement>) => {
      if (evento.pointerType !== 'mouse') return;
      const acender = () => setHover(true);
      window.clearTimeout(espera.current);
      if (atrasoMs > 0) espera.current = window.setTimeout(acender, atrasoMs);
      else acender();
    },
    onPointerLeave: (evento: PointerEvent<HTMLElement>) => {
      if (evento.pointerType !== 'mouse') return;
      window.clearTimeout(espera.current);
      setHover(false);
    },
    onFocus: () => setFoco(true),
    onBlur: () => setFoco(false),
  };
  return { aberta, setFoco, eventos };
}

/** O termo do glossário (`Glossario.tsx`) abre pela MESMA regra do "?":
 *  este componente só entrega `aberta` e os eventos ao botão de quem chama. */
export function AberturaDaDica({
  presa,
  atrasoMs,
  children,
}: {
  presa: boolean;
  atrasoMs: number;
  children: (abertura: Pick<ReturnType<typeof useAberturaDaDica>, 'aberta' | 'eventos'>) => ReactNode;
}) {
  const { aberta, eventos } = useAberturaDaDica(presa, atrasoMs);
  return children({ aberta, eventos });
}

export function Ajuda({
  id,
  rotulo,
  texto,
  presa,
  onAlternar,
}: {
  /** sufixo do `aria-controls`/`id` da dica — único dentro do painel */
  id: string;
  /** o que o botão anuncia no `aria-label` ("ajuda sobre {rotulo}") */
  rotulo: string;
  texto: ReactNode;
  presa: boolean;
  onAlternar: () => void;
}) {
  const botaoRef = useRef<HTMLButtonElement>(null);
  // O DISPOSITIVO TEM MOUSE? — lido com OUVINTE (o mesmo de `useCelular`):
  // plugar um mouse num tablet, ou um híbrido trocar de modo, muda a
  // resposta no meio da sessão (medido 12/09 com toque emulado ligado
  // depois da montagem: o "?" ficava surdo ao dedo). Só o clique SEM
  // ponteiro (Enter/Espaço) olha para isto; um clique de ponteiro
  // decide pelo próprio ponteiro, abaixo.
  const [hoverCapaz, setHoverCapaz] = useState(
    () => window.matchMedia?.('(hover: hover)').matches ?? true
  );
  useEffect(() => {
    const consulta = window.matchMedia?.('(hover: hover)');
    if (!consulta) return undefined;
    const aoMudar = () => setHoverCapaz(consulta.matches);
    consulta.addEventListener('change', aoMudar);
    return () => consulta.removeEventListener('change', aoMudar);
  }, []);
  // O PONTEIRO DO CLIQUE DE AGORA — `pointerdown` chega antes do `click`
  // com o tipo de verdade (mouse, toque, caneta); o teclado não passa por
  // aqui e deixa `null`. É a INTERAÇÃO EFETIVA, não a capacidade do
  // aparelho: num híbrido o dedo prende e o mouse mostra pelo hover, no
  // mesmo aparelho e na mesma sessão.
  const ponteiroDoClique = useRef<string | null>(null);
  const { aberta, setFoco, eventos } = useAberturaDaDica(presa);

  // Ao PRENDER, a dica que tenha nascido fora da vista (painel rolado)
  // se traz para dentro — mira no BOTÃO, não mais na caixa (que agora
  // paira fixa na janela, e nunca está fora da vista do jeito que uma
  // caixa dentro do painel podia estar).
  useEffect(() => {
    if (presa) botaoRef.current?.scrollIntoView({ block: 'nearest' });
  }, [presa]);

  return (
    <span className="hud-ajuda-caixa">
      <button
        ref={botaoRef}
        type="button"
        className="hud-ajuda"
        aria-label={t('ajustes.ajuda', { rotulo })}
        aria-expanded={aberta}
        aria-controls={`hud-dica-${id}`}
        {...eventos}
        onPointerDown={(evento) => {
          ponteiroDoClique.current = evento.pointerType;
        }}
        onClick={(evento) => {
          // o clique NÃO pode borbulhar até o "clique fora fecha" do
          // painel (e, na gaveta, evita o efeito colateral de um botão
          // dentro do `<label>` também alternar a caixa de seleção)
          evento.stopPropagation();
          // SÓ NO TOQUE o clique prende (design do dono, 09/09): em quem
          // tem mouse a caixa mostra pelo hover e pelo foco do TECLADO, e
          // prender por clique era o bug relatado (a dica presa por mouse
          // nunca soltava sozinha). "Toque" é o ponteiro DESTE clique
          // (dedo ou caneta, nunca o mouse); sem ponteiro — o teclado —
          // vale a capacidade do aparelho, viva.
          const ponteiro = ponteiroDoClique.current;
          ponteiroDoClique.current = null;
          if (ponteiro ? ponteiro !== 'mouse' : !hoverCapaz) onAlternar();
          // EM QUALQUER APARELHO o clique solta o foco como motivo de
          // mostrar: na mesa o clique deixa o botão focado, e sem isto a
          // caixa seguiria aberta depois que o mouse saísse — a mesma
          // "presa" de antes, por outra porta; no toque, sem isto um
          // segundo toque não fechava de verdade (o foco reabria a caixa
          // por `aberta = hover || foco || presa`).
          setFoco(false);
        }}
      >
        {/* `<span>` (C2 do plano de motion): a pressão da casa afunda o
            filho (`> *`), e o "?" solto não tinha caixa própria. */}
        <span>?</span>
      </button>
      <CaixaDaDica id={id} ancora={botaoRef} aberta={aberta} presa={presa}>
        {texto}
      </CaixaDaDica>
    </span>
  );
}
