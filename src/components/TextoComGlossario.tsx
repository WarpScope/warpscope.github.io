// ============================================================
// OS TERMOS DO GLOSSÁRIO NO TEXTO (10/12) — `<TextoComGlossario texto={...}
// idioma="pt" />` passa a frase por `partirPorGlossario` (`lib/glossario.ts`)
// e cada termo vira uma palavra clicável que abre a MESMA caixa do "?"
// (`CaixaDaDica`, `components/CaixaDaDica.tsx`) com a explicação simples.
// A língua chega de quem chama, e o verbete sai direto do dicionário do
// glossário (`verbeteDoGlossario`): este arquivo não conhece a língua do
// app, para servir também a página de apresentação (`src/sobre/`), que tem
// a própria. No app, quem chama é `Glossario.tsx`.
//
// COMO O "?" (`AberturaDaDica`, CaixaDaDica.tsx), o termo abre no hover do mouse (depois
// de uma intenção curta, ~90 ms) e no foco do teclado, e fecha ao sair.
// DIFERENTE DO "?": clique, toque, Enter ou Espaço prendem e soltam, em
// qualquer ponteiro — inclusive o mouse (o termo fica aberto depois que o
// mouse sai). O pino é o mesmo de todo o app (`useDicaPresa`): prender um
// termo solta qualquer outro termo ou "?", e o toque fora fecha. O título
// vai na serifa dos painéis (`.hud-dica-titulo`). O Esc fecha também
// fora de um painel que o trate (o convite, os créditos), por isso ele
// é ouvido aqui, em CAPTURA na janela, antes do Esc que fecha o painel.
//
// Sem termo nenhum, devolve o texto puro — nenhum elemento a mais.
// ============================================================
import { Fragment, useEffect, useId, useMemo, useRef } from 'react';
import { useDicaPresa } from '../hooks/useDicaPresa';
import { partirPorGlossario, verbeteDoGlossario } from '../lib/glossario';
import type { Pedaco } from '../lib/glossario';
import { AberturaDaDica, CaixaDaDica } from './CaixaDaDica';

/** a intenção do hover: o mouse que só passa pelo parágrafo não acende nada */
const INTENCAO_DO_HOVER_MS = 90;

type IdiomaDoGlossario = 'pt' | 'en';

export function TextoComGlossario({ texto, idioma }: { texto: string; idioma: IdiomaDoGlossario }) {
  const pedacos = useMemo(() => partirPorGlossario(texto), [texto]);
  if (!pedacos.some((p) => p.tipo === 'termo')) return texto;
  return <TextoComTermos pedacos={pedacos} idioma={idioma} />;
}

function TextoComTermos({ pedacos, idioma }: { pedacos: Pedaco[]; idioma: IdiomaDoGlossario }) {
  const prefixo = useId();
  const { presa, alternar, limpar } = useDicaPresa();

  useEffect(() => {
    if (presa == null) return undefined;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      evento.stopPropagation();
      limpar();
    };
    window.addEventListener('keydown', aoTeclar, true);
    return () => window.removeEventListener('keydown', aoTeclar, true);
  }, [presa, limpar]);

  // o texto trocou (outro alvo na mesma linha da ficha) e o termo preso
  // saiu dele: solta o pino, senão o Esc acima seguiria preso a nada
  useEffect(() => {
    if (presa != null && !pedacos.some((p) => p.tipo === 'termo' && p.id === presa)) limpar();
  }, [presa, pedacos, limpar]);

  return pedacos.map((pedaco, i) =>
    pedaco.tipo === 'texto' ? (
      <Fragment key={i}>{pedaco.texto}</Fragment>
    ) : (
      <Termo
        key={i}
        texto={pedaco.texto}
        verbete={verbeteDoGlossario(pedaco.id, idioma)}
        idDaCaixa={`termo${prefixo}${pedaco.id}`}
        presa={presa === pedaco.id}
        onAlternar={() => alternar(pedaco.id)}
      />
    )
  );
}

function Termo({
  texto,
  verbete,
  idDaCaixa,
  presa,
  onAlternar,
}: {
  texto: string;
  verbete: { titulo: string; texto: string } | null;
  idDaCaixa: string;
  presa: boolean;
  onAlternar: () => void;
}) {
  const botaoRef = useRef<HTMLButtonElement>(null);
  return (
    <AberturaDaDica presa={presa} atrasoMs={INTENCAO_DO_HOVER_MS}>
      {({ aberta, eventos }) => (
        <>
          <button
            ref={botaoRef}
            type="button"
            className="hud-termo"
            aria-expanded={aberta}
            aria-controls={`hud-dica-${idDaCaixa}`}
            // só aberta: uma caixa escondida nunca é lida como descrição
            aria-describedby={aberta ? `hud-dica-${idDaCaixa}` : undefined}
            {...eventos}
            // o mouse não leva o foco (a mesma régua do convite, `Spotlight.tsx`):
            // um termo focado engoliria o WASD do voo; o teclado não perde nada
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={(evento) => {
              // não chega à linha/painel que tenha clique próprio
              evento.stopPropagation();
              onAlternar();
            }}
          >
            {texto}
          </button>
          <CaixaDaDica
            id={idDaCaixa}
            ancora={botaoRef}
            aberta={aberta}
            presa={presa}
            titulo={<strong>{verbete?.titulo}</strong>}
          >
            <p>{verbete?.texto}</p>
          </CaixaDaDica>
        </>
      )}
    </AberturaDaDica>
  );
}
