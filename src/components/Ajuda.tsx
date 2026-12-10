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
// do glossário dividem com o "?" a mesma caixa (`CaixaDaDica`,
// `CaixaDaDica.tsx`, com a regra de abrir e a leitura do DOM da posição).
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
// por trás disto; a leitura do DOM (o retângulo do botão, do painel mais
// próximo e da janela) que ela precisa mora em `CaixaDaDica.tsx`.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { soltarDicaPresa } from '../hooks/useDicaPresa';
import { t } from '../lib/idioma';
import { AberturaDaDica, CaixaDaDica } from './CaixaDaDica';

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

  // Ao PRENDER, a dica que tenha nascido fora da vista (painel rolado)
  // se traz para dentro — mira no BOTÃO, não mais na caixa (que agora
  // paira fixa na janela, e nunca está fora da vista do jeito que uma
  // caixa dentro do painel podia estar).
  useEffect(() => {
    if (presa) botaoRef.current?.scrollIntoView({ block: 'nearest' });
  }, [presa]);

  return (
    <AberturaDaDica presa={presa} atrasoMs={0}>
      {({ aberta, setFoco, eventos }) => (
        <span className="hud-ajuda-caixa">
          <button
            ref={botaoRef}
            type="button"
            className="hud-ajuda"
            aria-label={t('ajustes.ajuda', { rotulo })}
            aria-expanded={aberta}
            aria-controls={`hud-dica-${id}`}
            // só aberta: uma caixa escondida nunca é lida como descrição
            aria-describedby={aberta ? `hud-dica-${id}` : undefined}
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
              // no mouse o "?" não prende, mas clicá-lo com OUTRA caixa presa
              // a solta (o hover deste, já anotado, mostra a dele no lugar) —
              // senão o "?" ficaria mudo até um clique fora
              else soltarDicaPresa();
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
      )}
    </AberturaDaDica>
  );
}
