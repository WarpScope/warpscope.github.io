import { useRef, type ReactNode } from 'react';
import { useBotao } from './botoes';
import './capa.css';

type Props = { tipo: 'primario' | 'secundario'; href: string; children: ReactNode };

/** Os botões-link da página (topo, capa e convite do fim), todos com os mesmos efeitos de `useBotao`. */
export default function Botao({ tipo, href, children }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  useBotao(ref, tipo === 'primario' ? 'cheias' : 'discretas');
  return <a ref={ref} className={`botao ${tipo}`} href={href}>{children}</a>;
}
