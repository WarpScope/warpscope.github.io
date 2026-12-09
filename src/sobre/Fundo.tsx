import Estrelas from './Estrelas';
import './fundo.css';

/** Um clima de luz por capítulo; o `neutro` vale para a capa e para os capítulos sem cor própria. */
const CLIMAS = ['neutro', 'sol', 'terra', 'saturno', 'mundos', 'estrelas', 'galaxia'] as const;

/**
 * O fundo da página inteira, atrás de tudo: a luz de cada capítulo (`capitulo` é o `id` da seção
 * na tela, `null` na capa) e um céu fundo de micro-estrelas. Cada clima é uma camada própria e
 * o CSS acende a do capítulo em `data-capitulo`: gradiente não faz transição, opacidade faz.
 */
export default function Fundo({ capitulo }: { capitulo: string | null }) {
  return (
    <div className="fundo-pagina" data-capitulo={capitulo ?? 'capa'} aria-hidden="true">
      {CLIMAS.map((c) => <div key={c} className={`clima clima-${c}`} />)}
      <Estrelas />
    </div>
  );
}
