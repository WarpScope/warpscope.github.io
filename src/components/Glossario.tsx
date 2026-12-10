// ============================================================
// OS TERMOS DO GLOSSÁRIO NO TEXTO (10/12) — `<Glossario texto={...} />`
// passa a frase por `partirPorGlossario` (`lib/glossario.ts`) e cada
// termo vira uma palavra clicável que abre a MESMA caixa do "?"
// (`CaixaDaDica`, `components/Ajuda.tsx`) com a explicação simples.
//
// DIFERENTE DO "?": o termo não abre no hover. Clique, toque, Enter ou
// Espaço prendem e soltam, em qualquer ponteiro — inclusive o mouse. O
// pino é o mesmo de todo o app (`useDicaPresa`): prender um termo solta
// qualquer outro termo ou "?", e o toque fora fecha. O Esc fecha também
// fora de um painel que o trate (o convite, os créditos), por isso ele
// é ouvido aqui, em CAPTURA na janela, antes do Esc que fecha o painel.
//
// Sem termo nenhum, devolve o texto puro — nenhum elemento a mais.
// ============================================================
import { Fragment, useEffect, useId, useMemo, useRef } from 'react';
import { useDicaPresa } from '../hooks/useDicaPresa';
import { useIdioma } from '../hooks/useIdioma';
import { partirPorGlossario } from '../lib/glossario';
import type { Pedaco } from '../lib/glossario';
import { t } from '../lib/idioma';
import type { ChaveDeTexto } from '../lib/idioma';
import { CaixaDaDica } from './Ajuda';

export function Glossario({ texto }: { texto: string }) {
  const pedacos = useMemo(() => partirPorGlossario(texto), [texto]);
  if (!pedacos.some((p) => p.tipo === 'termo')) return texto;
  return <TextoComTermos pedacos={pedacos} />;
}

function TextoComTermos({ pedacos }: { pedacos: Pedaco[] }) {
  useIdioma();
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
        id={pedaco.id}
        texto={pedaco.texto}
        idDaCaixa={`termo${prefixo}${pedaco.id}`}
        presa={presa === pedaco.id}
        onAlternar={() => alternar(pedaco.id)}
      />
    )
  );
}

function Termo({
  id,
  texto,
  idDaCaixa,
  presa,
  onAlternar,
}: {
  id: string;
  texto: string;
  idDaCaixa: string;
  presa: boolean;
  onAlternar: () => void;
}) {
  const botaoRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={botaoRef}
        type="button"
        className="hud-termo"
        aria-expanded={presa}
        aria-controls={`hud-dica-${idDaCaixa}`}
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
      <CaixaDaDica id={idDaCaixa} ancora={botaoRef} aberta={presa} presa={presa}>
        <p>
          <strong>{t(`glossario.${id}.titulo` as ChaveDeTexto)}</strong>
        </p>
        <p>{t(`glossario.${id}.texto` as ChaveDeTexto)}</p>
      </CaixaDaDica>
    </>
  );
}
