// ============================================================
// A CAIXA DA DICA E A REGRA DE ABRIR (10/12) — o que o "?" (`Ajuda.tsx`)
// e os termos do glossário (`TextoComGlossario.tsx`) dividem, num arquivo
// SEM a língua do app: a página de apresentação (`src/sobre/`) desenha os
// mesmos termos com esta mesma caixa, e não pode carregar o dicionário do
// app nem o estado dele. O texto da caixa chega pronto de quem chama.
//
// A caixa é `createPortal` em `document.body` (ver o cabeçalho de
// `Ajuda.tsx`), e por isso só nasce DEPOIS que o componente montou no
// navegador: a página de apresentação é desenhada no Node
// (`renderToString`), onde não há `document`, e a primeira passada do
// navegador tem de ser igual à do servidor (hidratação). No app, que não
// hidrata, a caixa nasce já no primeiro desenho, como sempre.
// ============================================================
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { posicionarDica, soltarDicaPresa, useAlgumaDicaPresa } from '../hooks/useDicaPresa';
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

/** Nada a ouvir: só separa o servidor e a hidratação (`false`) do navegador já montado (`true`). */
const assinarNada = () => () => {};

/**
 * A CAIXA DA DICA — o portal, a posição e o `hidden`, num lugar só: o "?"
 * (`Ajuda.tsx`) e os termos do glossário (`TextoComGlossario.tsx`, 10/12)
 * desenham a MESMA caixa. Quem decide `aberta`/`presa` é quem chama; a
 * âncora é o botão que a abriu. `titulo` (o termo do glossário) entra
 * antes do texto, que mora em `.hud-dica-corpo` (o que sobe na entrada);
 * `data-lado` diz se a caixa caiu abaixo ou acima da âncora, para a
 * cortina dourada (`hud/dica.css`) saber de onde desenrola.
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
  const noNavegador = useSyncExternalStore(assinarNada, () => true, () => false);
  const daVez = useSyncExternalStore(
    assinarCaixaDaVez,
    () => caixaDaVez === null || caixaDaVez === eu,
    () => true
  );
  const aberta = abertaPedida && daVez;

  // UMA CAIXA POR VEZ: com uma presa no app, nenhuma outra chega a pedir
  // (`useAberturaDaDica`); entre as abertas por hover/foco, quem abre por
  // último é a da vez — layout effect, para a troca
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
      // A PALAVRA SUMIU (o <details> dela fechou, ou ela rolou para fora da
      // tela): a presa se solta, a aberta por foco se esconde — nunca uma
      // caixa órfã no canto (o conteúdo do <details> fechado continua medindo onde estava).
      const sumiu = !botao.checkVisibility() || ancoraRet.bottom < 0 || ancoraRet.top > window.innerHeight;
      caixa.style.visibility = sumiu ? 'hidden' : '';
      if (sumiu) {
        if (presa) soltarDicaPresa();
        return;
      }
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
    // `toggle` não sobe pela bolha: a captura o ouve de qualquer <details>
    document.addEventListener('toggle', posicionar, true);
    return () => {
      window.removeEventListener('resize', posicionar);
      window.removeEventListener('scroll', posicionar, true);
      document.removeEventListener('toggle', posicionar, true);
    };
  }, [aberta, presa, ancora, noNavegador]);

  // no servidor e na hidratação, nada: `document` não existe lá, e a
  // caixa nasceria só de um lado (o botão já diz `aria-controls` dela)
  if (!noNavegador) return null;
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
 * do glossário, num lugar só (os dois a usam por `<AberturaDaDica>`,
 * abaixo: este arquivo só exporta componentes, regra do fast refresh). `atrasoMs` é a intenção do hover: o termo
 * espera um pouco (varrer um parágrafo com o mouse não pisca caixas); o
 * "?" abre na hora. Sair fecha na hora (a caixa não recebe ponteiro).
 */
function useAberturaDaDica(presa: boolean, atrasoMs = 0) {
  const [hoverAnotado, setHover] = useState(false);
  const [focoAnotado, setFoco] = useState(false);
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
  // COM UMA PRESA NO APP (de qualquer dono), hover e foco não abrem esta
  // caixa — a presa não sai da tela por um mouse que passa (10/12). Os
  // dois seguem anotados: o "?" focado pelo teclado aparece quando o
  // pino cair por Esc, sem precisar sair e voltar.
  const algumaPresa = useAlgumaDicaPresa();
  const hover = hoverAnotado && !algumaPresa;
  const foco = focoAnotado && !algumaPresa;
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

/** O "?" (`Ajuda.tsx`) e o termo do glossário (`TextoComGlossario.tsx`)
 *  abrem pela MESMA regra: este componente só entrega `aberta`, os
 *  eventos e o `setFoco` (o "?" solta o foco no próprio clique) a quem chama. */
export function AberturaDaDica({
  presa,
  atrasoMs,
  children,
}: {
  presa: boolean;
  atrasoMs: number;
  children: (abertura: ReturnType<typeof useAberturaDaDica>) => ReactNode;
}) {
  return children(useAberturaDaDica(presa, atrasoMs));
}
