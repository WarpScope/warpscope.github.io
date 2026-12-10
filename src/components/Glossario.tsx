// ============================================================
// OS TERMOS DO GLOSSÁRIO NO TEXTO DO APP (10/12) — `<Glossario texto={...} />`
// é o `TextoComGlossario` (`components/TextoComGlossario.tsx`, onde mora o
// desenho e o comportamento dos termos) na língua de agora do app: troca
// de língua redesenha os termos e as caixas.
// ============================================================
import { useIdioma } from '../hooks/useIdioma';
import { TextoComGlossario } from './TextoComGlossario';

export function Glossario({ texto }: { texto: string }) {
  const idioma = useIdioma();
  return <TextoComGlossario texto={texto} idioma={idioma === 'en' ? 'en' : 'pt'} />;
}
